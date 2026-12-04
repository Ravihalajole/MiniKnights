#!/usr/bin/env python3
"""Regenerate the Park's raster art from `client/src/art/park.svg`.

Two outputs, always in sync:

* `client/public/art/park.png` — the flat backdrop (ground, paths, water,
  shadows, highlights and flat ground decor). Standing props are removed so
  they are not painted twice.
* `client/public/art/park_props.png` + `client/src/art/parkProps.ts` — an atlas
  of every standing prop (walls, trees, bushes, lamps, furniture). `ArenaView`
  and `World` re-draw these at each prop's own tile depth, which is what lets a
  knight walk behind a tree or a stone wall.

Needs `cairosvg` and `Pillow` (pip install cairosvg pillow).

Usage: python3 tools/park-art.py
"""

from __future__ import annotations

import io
import re
from pathlib import Path

import cairosvg
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SVG_PATH = ROOT / "client/src/art/park.svg"
PNG_PATH = ROOT / "client/public/art/park.png"
ATLAS_PATH = ROOT / "client/public/art/park_props.png"
TS_PATH = ROOT / "client/src/art/parkProps.ts"

BG_W, BG_H = 2048, 1536
WORLD_W, WORLD_H = 1536, 1152
SCALE = BG_W / WORLD_W
ATLAS_W = 1024
TILE = 32

# Props that stand up from the ground and must be depth sorted against knights.
# Everything else (spikes, pads, fire pits, grass, paths) stays in the backdrop.
STANDING = {
    "stone_wall",
    "stone_wall_corner",
    "tree_round",
    "tree_tall",
    "tree_willow",
    "bush_round",
    "bush_flower",
    "lamp",
    "flowerbed_pink",
    "flowerbed_gold",
    "flowerbed_lilac",
    "bench",
    "chair",
    "picnic_table",
    "bin",
    "signpost",
    "bike_rack",
    "sandbox",
    "gazebo_post",
    "rock_small",
    "rock_large",
    "slide",
    "swing",
    "reeds",
    "lilypad",
    "gate_pillar",
}

PROPS_GROUP = re.compile(r'(<g id="static-props">)(.*?)(</g>\s*<!-- 6\.)', re.S)
USE = re.compile(r'<use href="#(\w+)" transform="([^"]+)"\s*/>')


def render(svg: str, width: int, height: int) -> Image.Image:
    png = cairosvg.svg2png(
        bytestring=svg.encode(),
        output_width=width,
        output_height=height,
        background_color=None,
    )
    return Image.open(io.BytesIO(png)).convert("RGBA")


def main() -> None:
    svg = SVG_PATH.read_text()
    group = PROPS_GROUP.search(svg)
    if not group:
        raise SystemExit("static-props group not found in park.svg")

    uses = list(USE.finditer(group.group(2)))
    standing = [m for m in uses if m.group(1) in STANDING]
    hidden = {id(m) for m in standing}

    # Backdrop: same document with the standing props cut out.
    body = []
    cursor = 0
    for m in uses:
        body.append(group.group(2)[cursor : m.start()])
        if id(m) not in hidden:
            body.append(m.group(0))
        cursor = m.end()
    body.append(group.group(2)[cursor:])
    baked = svg[: group.start(2)] + "".join(body) + svg[group.end(2) :]

    PNG_PATH.parent.mkdir(parents=True, exist_ok=True)
    backdrop = render(baked, BG_W, BG_H)
    backdrop.save(PNG_PATH, optimize=True)
    print(f"wrote {PNG_PATH.relative_to(ROOT)} ({PNG_PATH.stat().st_size} bytes)")

    # Atlas frames. Each prop is rendered alone on a full-size canvas so its
    # transform (including rotation) and bounding box are exact.
    defs = re.search(r"<defs>.*?</defs>", svg, re.S)
    if not defs:
        raise SystemExit("defs not found in park.svg")

    frames = []
    for index, m in enumerate(standing):
        name, transform = m.group(1), m.group(2)
        ax = float(re.search(r"translate\(\s*(-?[\d.]+)", transform).group(1))
        ay = float(re.search(r"translate\(\s*-?[\d.]+[ ,]+(-?[\d.]+)", transform).group(1))
        doc = (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{BG_W}" height="{BG_H}" '
            f'viewBox="0 0 {WORLD_W} {WORLD_H}">{defs.group(0)}'
            f'<use href="#{name}" transform="{transform}"/></svg>'
        )
        img = render(doc, BG_W, BG_H)
        box = img.getbbox()
        if box is None:
            continue
        frames.append(
            {
                "name": name,
                "ax": ax,
                "ay": ay,
                "box": box,
                "img": img.crop(box),
            }
        )

    # The south perimeter is one solid band drawn by the ground layer, so it is
    # not in the prop list. Add it as a single wide frame: a knight walking the
    # bottom edge must disappear behind it.
    strip_top = int((WORLD_H - TILE) * SCALE)
    quarter = BG_W // 4
    for part in range(4):
        x0 = part * quarter
        x1 = x0 + quarter
        strip = backdrop.crop((x0, strip_top, x1, BG_H))
        if strip.getbbox() is None:
            continue
        frames.append(
            {
                "name": f"perimeter_south_{part}",
                "ax": x0 / SCALE,
                "ay": WORLD_H - TILE,
                "box": (x0, strip_top, x1, BG_H),
                "img": strip,
            }
        )

    # Shelf-pack into one texture, tallest first.
    pad = 2
    frames.sort(key=lambda f: -f["img"].height)
    x = pad
    y = pad
    shelf = 0
    for frame in frames:
        w, h = frame["img"].size
        if w + pad * 2 > ATLAS_W:
            raise SystemExit(f"frame {frame['name']} is {w}px wide; raise ATLAS_W")
        if x + w + pad > ATLAS_W:
            x = pad
            y += shelf + pad
            shelf = 0
        frame["atlas"] = (x, y)
        x += w + pad
        shelf = max(shelf, h)
    height = 256
    while height < y + shelf + pad:
        height *= 2
    if height > 1024:
        raise SystemExit(f"atlas too tall ({height}px); widen ATLAS_W")

    atlas = Image.new("RGBA", (ATLAS_W, height), (0, 0, 0, 0))
    for frame in frames:
        atlas.alpha_composite(frame["img"], frame["atlas"])
    atlas.save(ATLAS_PATH, optimize=True)
    print(f"wrote {ATLAS_PATH.relative_to(ROOT)} ({ATLAS_PATH.stat().st_size} bytes)")

    rows = []
    for frame in frames:
        ax, ay = frame["ax"], frame["ay"]
        bx, by = frame["box"][0], frame["box"][1]
        fx, fy = frame["atlas"]
        w, h = frame["img"].size
        depth = (int(round(ay / TILE)) + 1) * TILE
        rows.append(
            f"  ['p{len(rows)}', {round(bx / SCALE, 2)}, {round(by / SCALE, 2)}, "
            f"{depth}, {fx}, {fy}, {w}, {h}, '{frame['name']}'],"
        )

    TS_PATH.write_text(
        "import { GAME_VERSION } from '@shared';\n\n"
        "/**\n"
        " * Generated by `tools/park-art.py` from `client/src/art/park.svg`.\n"
        " *\n"
        " * Depth overlays for the Park's standing art (trees, lamps, bushes, stone\n"
        " * walls). The baked `park.png` sits at depth 0, so a knight walking north of\n"
        " * a tree used to be drawn over its canopy. Each overlay is the same pixels at\n"
        " * the prop's own baseline depth, which lets Phaser sort the knight behind it.\n"
        " *\n"
        " * `park_props.png` is an atlas rasterized from `park.svg` (standing props\n"
        f" * only) at {BG_W} px wide; frames are packed in texture pixels and displayed\n"
        " * at PARK_PROPS_SCALE so they land exactly on the world grid.\n"
        " */\n"
        "export const PARK_PROPS_URL = `art/park_props.png?v=${GAME_VERSION}`;\n"
        "export const PARK_PROPS_SCALE = 1536 / 2048;\n"
        "/** Atlas pixel size (kept in sync with the rasterizer; checked by a test). */\n"
        "export const PARK_PROPS_W = 1024;\n"
        f"export const PARK_PROPS_H = {height};\n\n"
        "/** [frame, worldX, worldY, depth, frameX, frameY, frameW, frameH, source] */\n"
        "export type ParkPropFrame = readonly [\n"
        "  string,\n  number,\n  number,\n  number,\n  number,\n  number,\n  number,\n  number,\n  string,\n];\n\n"
        "export const PARK_PROPS: readonly ParkPropFrame[] = [\n"
        + "\n".join(rows)
        + "\n];\n"
    )
    print(f"wrote {TS_PATH.relative_to(ROOT)} ({len(rows)} frames)")


if __name__ == "__main__":
    main()
