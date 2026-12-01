#!/usr/bin/env python3
"""Build the in-game Hooded Guardian sprite sheet from the painted source art.

The source sheet (8 columns x 3 rows of 250 px cells) is painted at a much
larger size than the game needs. This script:

  1. drops the magenta fringe left over from background removal,
  2. crops every cell to its opaque bounds,
  3. scales every cell by one shared factor (so the character never changes
     size between directions),
  4. puts the feet on one baseline and the torso over the cell centre,
  5. writes a transparent 8 x 3 grid of 128 px cells.

Run it with Pillow installed:

    python3 tools/guardian_sheet.py

Source: tools/art/guardian-raw.png
Output: client/public/art/guardian-sheet.png
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "art" / "guardian-raw.png"
OUT = ROOT / "client" / "public" / "art" / "guardian-sheet.png"

COLS, ROWS = 8, 3
SRC_CELL = 250
CELL = 128
# Feet sit at this y inside a cell; 128 - 120 = 8 px of head room for the target
# 112 px tall character. The in-game display scale assumes this baseline.
BASELINE = 120
TARGET_H = 112


def magenta(r: int, g: int, b: int) -> bool:
    """True for the saturated pink-purple fringe the cutout left behind.

    The cloak's own purple shadows are desaturated (green stays close to red and
    blue), so they stay well clear of this test.
    """
    return r > 70 and b > 80 and b > r * 0.8 and g < 0.72 * min(r, b) and r > g + 30 and b > g + 30


def clean(img: Image.Image) -> Image.Image:
    img = img.convert("RGBA")
    px = img.load()
    w, h = img.size
    cleared = 0
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a and magenta(r, g, b):
                px[x, y] = (0, 0, 0, 0)
                cleared += 1
    print(f"cleared {cleared} magenta pixels")
    return img


def bbox(img: Image.Image, x0: int, y0: int, size: int) -> tuple[int, int, int, int]:
    px = img.load()
    minx, miny, maxx, maxy = size, size, -1, -1
    for y in range(size):
        for x in range(size):
            if px[x0 + x, y0 + y][3] > 16:
                minx = min(minx, x)
                maxx = max(maxx, x)
                miny = min(miny, y)
                maxy = max(maxy, y)
    if maxx < 0:
        raise SystemExit(f"empty cell at {x0},{y0}")
    return minx, miny, maxx, maxy


def foot_center(img: Image.Image, x0: int, y0: int, box: tuple[int, int, int, int]) -> float:
    """Horizontal centre of the lower body, which stays over the entity point."""
    px = img.load()
    minx, miny, maxx, maxy = box
    band = max(8, (maxy - miny) // 4)
    total = 0.0
    weight = 0.0
    for y in range(maxy - band, maxy + 1):
        for x in range(minx, maxx + 1):
            a = px[x0 + x, y0 + y][3]
            if a:
                total += (x + 0.5) * a
                weight += a
    return total / weight if weight else (minx + maxx + 1) / 2


def premultiplied_resize(tile: Image.Image, size: tuple[int, int]) -> Image.Image:
    """Resize without letting transparent pixels bleed a dark halo in."""
    return tile.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def main() -> None:
    sheet = clean(Image.open(SRC))
    boxes = []
    for row in range(ROWS):
        for col in range(COLS):
            x0, y0 = col * SRC_CELL, row * SRC_CELL
            box = bbox(sheet, x0, y0, SRC_CELL)
            boxes.append((x0, y0, box))

    tallest = max(b[3] - b[1] + 1 for _, _, b in boxes)
    scale = TARGET_H / tallest
    print(f"tallest cell {tallest}px -> scale {scale:.4f}")

    out = Image.new("RGBA", (COLS * CELL, ROWS * CELL), (0, 0, 0, 0))
    for i, (x0, y0, (minx, miny, maxx, maxy)) in enumerate(boxes):
        row, col = divmod(i, COLS)
        tile = sheet.crop((x0 + minx, y0 + miny, x0 + maxx + 1, y0 + maxy + 1))
        w, h = tile.size
        tw, th = max(1, round(w * scale)), max(1, round(h * scale))
        tile = premultiplied_resize(tile, (tw, th))
        if tw > CELL:
            tile = tile.crop(((tw - CELL) // 2, 0, (tw + CELL) // 2, th))
            tw = CELL
        # Keep the lower body over the cell centre, not the widest arm or cape.
        # The offset is clamped to the cell so no frame is ever clipped.
        cx = foot_center(sheet, x0, y0, (minx, miny, maxx, maxy)) * scale
        x = max(0, min(CELL - tw, round(CELL / 2 - cx)))
        y = BASELINE - th
        out.alpha_composite(tile, (col * CELL + x, row * CELL + y))
        print(f"r{row}c{col}: {w}x{h} -> {tw}x{th} at +{x},{y}")

    OUT.parent.mkdir(parents=True, exist_ok=True)
    # Downsampling can re-blend a hint of fringe along the silhouette; a final
    # pass guarantees the shipped sheet is clean.
    out = clean(out)
    out.save(OUT, optimize=True)
    print(f"wrote {OUT} ({out.size[0]}x{out.size[1]})")


if __name__ == "__main__":
    main()
