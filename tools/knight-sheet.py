#!/usr/bin/env python3
"""Slice the painted knight reference into the runtime sprite sheets.

The reference in ``art-src/knight-reference.png`` is a 2000x1493 painted
render laid out as four poses per row (idle, walk A, walk B, dash) and three
rows (front, side, back).  This script crops each pose, scales it so the
tallest pose is ``--target-height`` logical pixels, registers the boots on the
``--ground`` line and writes one square cell per pose.

The supplied side walk only has two contacts, so the script also builds an
8-frame side walk by cutting the side walk-A legs out of the sheet and
swinging them around the hip.  The upper body stays rigid (the supplied arms
are already in a walking pose) and a small pelvis band hides the hip joints.
That strip is written as ``knight-side.png`` and is what the runtime uses for
side walk frames; the main sheet keeps the two source contacts as a fallback.

The front dash is cleaned of its baked speed lines and dust, and the side dash
is replaced by a clean lunge built from the same cutout parts, so dash trails
and dust can be drawn in-game instead of being baked into the sprite.  The back
dash keeps its baked lines because they cross the figure and cannot be erased
without punching holes.

The output is a source asset: it is committed and loaded at boot.  The runtime
never reads the reference image.

Run from the repo root::

    pip install pillow numpy
    python3 tools/knight-sheet.py
    python3 tools/knight-sheet.py --cell 144 --out /tmp/knight-144.png
"""

from __future__ import annotations

import argparse
import math
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]

# Cell origins in the 2000x1493 reference (4 columns, 3 rows).
COL0 = (0, 500, 1000, 1500)
ROW0 = (0, 497, 995)

# Body bounding boxes in absolute source pixels.  The dash boxes exclude the
# speed lines and dust so the figure fills its cell like the other poses.
NORMAL = (
    ((118, 46, 386, 445), (618, 46, 881, 446), (1118, 48, 1381, 449)),
    ((155, 540, 355, 945), (650, 540, 850, 945), (1149, 540, 1349, 952)),
    ((118, 1045, 387, 1445), (617, 1046, 881, 1445), (1112, 1046, 1381, 1447)),
)
DASH = (
    (1612, 63, 1875, 446),
    (1662, 541, 1905, 945),
    (1612, 1039, 1868, 1458),
)
MAX_SRC_H = 420.0  # back dash body height in source pixels

# Side cutout rig, in output-cell pixels (the 288 px sheet).
RIG_TOP = 228  # top of the pelvis band / bottom of the torso
RIG_CUT = 238  # rows below this belong to the two legs
RIG_HIP = (145.0, 230.0)
RIG_NEAR_SPLIT = 146  # near leg starts here
RIG_FAR_SPLIT = 142  # far leg ends here
RIG_STANCE = 5.0  # frames spent planted, out of eight
RIG_BOB = 2.0
RIG_LIFT = 5.0


def build(source: Path, out: Path, cell: int, logical: int, ground: int, target_h: float) -> Image.Image:
    src = Image.open(source).convert("RGBA")
    a = np.array(src)
    # The reference has soft alpha fringes from the render.  Make every edge
    # hard so a downsampled frame does not keep a grey halo.
    a[a[:, :, 3] < 128, 3] = 0
    a[a[:, :, 3] >= 128, 3] = 255
    clean = Image.fromarray(a, "RGBA")

    ground_px = round(ground * cell / logical)
    centre = cell / 2
    px_per_src = (target_h / MAX_SRC_H) * (cell / logical)

    sheet = Image.new("RGBA", (cell * 4, cell * 3), (0, 0, 0, 0))
    report: list[tuple[int, int, int, int, int, int, int, int]] = []
    for row in range(3):
        # Anchor every row on the union of its three normal poses so the
        # figure does not jitter horizontally between idle and walk.
        xs0 = min(NORMAL[row][col][0] - COL0[col] for col in range(3))
        xs1 = max(NORMAL[row][col][2] - COL0[col] for col in range(3))
        anchor = (xs0 + xs1) / 2
        boxes = NORMAL[row] + (DASH[row],)
        for col, (x0, y0, x1, y1) in enumerate(boxes):
            relx0 = x0 - COL0[col]
            width = x1 - x0 + 1
            height = y1 - y0 + 1
            out_w = max(1, round(width * px_per_src))
            out_h = max(1, round(height * px_per_src))
            left = round(centre + (relx0 - anchor) * px_per_src)
            top = round(ground_px - out_h)
            pose = clean.crop((x0, y0, x1 + 1, y1 + 1)).resize(
                (out_w, out_h), Image.LANCZOS
            )
            sheet.paste(pose, (col * cell + left, row * cell + top), pose)
            report.append((row, col, left, top, out_w, out_h, left + out_w, top + out_h))

    out.parent.mkdir(parents=True, exist_ok=True)
    print(f"built {out} {sheet.size} pxPerSrc={px_per_src:.5f} ground={ground_px}")
    for row in report:
        print(row)
    return sheet


def _components(mask: np.ndarray) -> list[list[tuple[int, int]]]:
    """All 8-connected blobs in a boolean mask."""
    h, w = mask.shape
    seen = np.zeros_like(mask, dtype=bool)
    comps: list[list[tuple[int, int]]] = []
    for sy, sx in zip(*np.where(mask)):
        if seen[sy, sx]:
            continue
        q: deque[tuple[int, int]] = deque([(sy, sx)])
        seen[sy, sx] = True
        comp: list[tuple[int, int]] = []
        while q:
            y, x = q.popleft()
            comp.append((y, x))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    ny, nx = y + dy, x + dx
                    if (
                        0 <= ny < h
                        and 0 <= nx < w
                        and mask[ny, nx]
                        and not seen[ny, nx]
                    ):
                        seen[ny, nx] = True
                        q.append((ny, nx))
        comps.append(comp)
    return comps


def _dilate(mask: np.ndarray, radius: int) -> np.ndarray:
    """Grow a boolean mask by ``radius`` pixels (8-connected)."""
    out = mask.copy()
    for _ in range(radius):
        p = np.pad(out, 1)
        out = (
            p[1:-1, 1:-1]
            | p[:-2, 1:-1]
            | p[2:, 1:-1]
            | p[1:-1, :-2]
            | p[1:-1, 2:]
            | p[:-2, :-2]
            | p[:-2, 2:]
            | p[2:, :-2]
            | p[2:, 2:]
        )
    return out


def _run_lengths(mask: np.ndarray, vertical: bool) -> np.ndarray:
    """Length of the straight run of ``mask`` through every pixel."""
    h, w = mask.shape
    out = np.zeros((h, w), dtype=np.int32)
    if vertical:
        for x in range(w):
            y = 0
            while y < h:
                if not mask[y, x]:
                    y += 1
                    continue
                y0 = y
                while y < h and mask[y, x]:
                    y += 1
                out[y0:y, x] = y - y0
    else:
        for y in range(h):
            x = 0
            while x < w:
                if not mask[y, x]:
                    x += 1
                    continue
                x0 = x
                while x < w and mask[y, x]:
                    x += 1
                out[y, x0:x] = x - x0
    return out


def clean_dash_cell(cell: Image.Image) -> Image.Image:
    """Drop baked dust, speed lines and thin motion streaks around a dash.

    The dash figure is the biggest alpha blob, so separate dust puffs go first.
    The remaining speed lines are the light-grey vertical strokes beside the
    torso: they are the only tall (>=7 px), narrow (<=4 px) grey runs outside
    the body's x band, so removing those components and their anti-aliased
    fringe leaves the armour and visor slits untouched.  The side dash is
    rebuilt from the cutout rig instead, so this only touches front and back.
    """
    a = np.array(cell)
    alpha = a[:, :, 3]
    rgb = a[:, :, :3].astype(float) / 255
    mx = rgb.max(axis=2)
    mn = rgb.min(axis=2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    grey = (alpha > 20) & (sat < 0.32) & (mx > 0.35)

    vrun = _run_lengths(grey, vertical=True)
    hrun = _run_lengths(grey, vertical=False)
    thin = grey & (vrun >= 7) & (hrun <= 4)

    lines = np.zeros_like(thin)
    for comp in _components(thin):
        xs = [x for _, x in comp]
        if len(comp) >= 8 and (max(xs) < 92 or min(xs) > 196):
            for y, x in comp:
                lines[y, x] = True

    # Cover the soft anti-aliased fringe that connected the lines to the body.
    a[_dilate(lines, 2), 3] = 0

    # Finally keep only the figure, dropping any leftover detached specks.
    mask = a[:, :, 3] > 20
    biggest = max(_components(mask), key=len)
    keep = np.zeros_like(mask, dtype=bool)
    for y, x in biggest:
        keep[y, x] = True
    a[~keep, 3] = 0
    return Image.fromarray(a, "RGBA")


def _side_cell(sheet: Image.Image, col: int, cell: int) -> np.ndarray:
    return np.array(sheet.crop((col * cell, cell, (col + 1) * cell, 2 * cell)))


def _foot_angle(leg: np.ndarray, hip: tuple[float, float]) -> float:
    ys, xs = np.where(leg[:, :, 3] > 20)
    ymax = int(ys.max())
    foot_x = float(xs[ys >= ymax - 2].mean())
    return math.degrees(math.atan2(foot_x - hip[0], ymax - hip[1]))


def _rotate(arr: np.ndarray, degrees: float, hip: tuple[float, float]) -> np.ndarray:
    image = Image.fromarray(np.ascontiguousarray(arr))
    theta = math.radians(degrees)
    cos, sin = math.cos(theta), math.sin(theta)
    hx, hy = hip
    # PIL's affine maps output pixels back into the source image.
    e = hx - cos * hx - sin * hy
    f = hy + sin * hx - cos * hy
    return np.array(
        image.transform(
            image.size,
            Image.AFFINE,
            (cos, sin, e, -sin, cos, f),
            resample=Image.BICUBIC,
        )
    )


def _shear(arr: np.ndarray, k: float, hip: tuple[float, float]) -> np.ndarray:
    """Lean the upper body forward without moving the hip line."""
    image = Image.fromarray(np.ascontiguousarray(arr))
    return np.array(
        image.transform(
            image.size,
            Image.AFFINE,
            (1, k, -k * hip[1], 0, 1, 0),
            resample=Image.BICUBIC,
        )
    )


def _split_leg(walk: np.ndarray, near: bool, top: int, cut: int) -> np.ndarray:
    leg = np.zeros_like(walk)
    leg[cut:, :, :] = walk[cut:, :, :]
    if near:
        leg[:, :RIG_NEAR_SPLIT, 3] = 0
    else:
        leg[:, RIG_FAR_SPLIT:, 3] = 0
    return leg


def _stance_swing(frame: int, amplitude: float, stance: float) -> tuple[float, float]:
    """Return (leg angle, swing progress 0..1 or -1 while planted)."""
    f = frame % 8
    if f <= stance:
        return amplitude - 2 * amplitude * (f / stance), -1.0
    u = (f - stance) / (8 - stance)
    return -amplitude + 2 * amplitude * u, u


def _compose(
    upper: np.ndarray,
    pelvis: np.ndarray,
    near: np.ndarray,
    far: np.ndarray,
    near_angle: float,
    far_angle: float,
    rest_near: float,
    rest_far: float,
    *,
    body_dy: float = 0.0,
    near_lift: float = 0.0,
    far_lift: float = 0.0,
    lean: float = 0.0,
    pivot: tuple[float, float] = RIG_HIP,
    cell: int = 288,
) -> Image.Image:
    near_img = _rotate(near, near_angle - rest_near, pivot)
    far_img = _rotate(far, far_angle - rest_far, pivot)
    upper_img = _shear(upper, lean, pivot) if lean else upper
    canvas = Image.new("RGBA", (cell, cell), (0, 0, 0, 0))
    canvas.alpha_composite(Image.fromarray(np.ascontiguousarray(far_img)), (0, round(-far_lift)))
    canvas.alpha_composite(Image.fromarray(np.ascontiguousarray(near_img)), (0, round(-near_lift)))
    canvas.alpha_composite(Image.fromarray(np.ascontiguousarray(pelvis)), (0, round(body_dy)))
    canvas.alpha_composite(Image.fromarray(np.ascontiguousarray(upper_img)), (0, round(body_dy)))
    return canvas


def build_side_rig(
    sheet: Image.Image,
    side_out: Path,
    cell: int,
    rig_cell: int,
) -> tuple[list[Image.Image], Image.Image]:
    """Build the 8-frame side walk strip and a clean side dash pose."""
    idle = _side_cell(sheet, 0, cell)
    walk = _side_cell(sheet, 1, cell)

    upper = walk.copy()
    upper[RIG_TOP:, :, 3] = 0
    pelvis = idle.copy()
    pelvis[:RIG_TOP, :, 3] = 0
    pelvis[RIG_CUT + 1 :, :, 3] = 0

    near = _split_leg(walk, True, RIG_TOP, RIG_CUT)
    far = _split_leg(walk, False, RIG_TOP, RIG_CUT)
    rest_near = _foot_angle(near, RIG_HIP)
    rest_far = _foot_angle(far, RIG_HIP)
    amplitude = max(abs(rest_near), abs(rest_far))

    frames: list[Image.Image] = []
    for i in range(8):
        near_angle, near_swing = _stance_swing(i, amplitude, RIG_STANCE)
        far_angle, far_swing = _stance_swing(i + 4, amplitude, RIG_STANCE)
        near_lift = RIG_LIFT * math.sin(math.pi * near_swing) if near_swing >= 0 else 0.0
        far_lift = RIG_LIFT * math.sin(math.pi * far_swing) if far_swing >= 0 else 0.0
        bob = -RIG_BOB * math.cos(4 * math.pi * i / 8)
        frames.append(
            _compose(
                upper,
                pelvis,
                near,
                far,
                near_angle,
                far_angle,
                rest_near,
                rest_far,
                body_dy=bob,
                near_lift=near_lift,
                far_lift=far_lift,
                cell=cell,
            )
        )

    rig = Image.new("RGBA", (rig_cell * 8, rig_cell), (0, 0, 0, 0))
    for i, frame in enumerate(frames):
        rig.alpha_composite(
            frame.resize((rig_cell, rig_cell), Image.LANCZOS),
            (i * rig_cell, 0),
        )
    side_out.parent.mkdir(parents=True, exist_ok=True)
    rig.save(side_out)
    print(f"built {side_out} {rig.size} ({rig_cell} px cells)")

    # A clean lunge for attack/dash: feet planted, body low and leaning in.
    dash = _compose(
        upper,
        pelvis,
        near,
        far,
        amplitude,
        -amplitude,
        rest_near,
        rest_far,
        body_dy=-2.0,
        far_lift=4.0,
        lean=0.07,
        cell=cell,
    )
    return frames, dash


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=ROOT / "art-src/knight-reference.png")
    parser.add_argument("--out", type=Path, default=ROOT / "client/public/art/knight-sheet.png")
    parser.add_argument(
        "--side-out",
        type=Path,
        default=ROOT / "client/public/art/knight-side.png",
        help="8-frame side walk strip",
    )
    parser.add_argument("--cell", type=int, default=288, help="output cell size in pixels")
    parser.add_argument("--rig-cell", type=int, default=144, help="side walk cell size in pixels")
    parser.add_argument("--logical", type=int, default=48, help="authoring grid size")
    parser.add_argument("--ground", type=int, default=44, help="boot sole row in logical px")
    parser.add_argument(
        "--target-height",
        type=float,
        default=43.0,
        help="tallest pose height in logical px",
    )
    args = parser.parse_args()

    sheet = build(args.source, args.out, args.cell, args.logical, args.ground, args.target_height)

    # Remove the baked dust and speed lines from the front dash cell. The back
    # dash's lines cross the figure itself, so erasing them would punch holes;
    # that pose keeps its baked motion lines.
    front_dash = sheet.crop((3 * args.cell, 0, 4 * args.cell, args.cell))
    sheet.paste(clean_dash_cell(front_dash), (3 * args.cell, 0))

    # Build the side walk strip and use its clean lunge for the side dash.
    _, side_dash = build_side_rig(sheet, args.side_out, args.cell, args.rig_cell)
    sheet.paste(side_dash, (3 * args.cell, 1 * args.cell))

    sheet.save(args.out)
    print(f"saved {args.out} {sheet.size}")


if __name__ == "__main__":
    main()
