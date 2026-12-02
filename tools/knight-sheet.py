#!/usr/bin/env python3
"""Slice the generated knight sheet into the runtime sprite sheet.

The source in ``art-src/knight-1.png`` is a transparent 10x3 sheet:

    columns   idle · walk 1 … walk 8 · dash
    rows      front (down) · side · back (up)

The figures are separated by transparent gutters, so the script finds the
column and row bands from the alpha projection instead of assuming an even
grid.  Each figure is cropped to its own bounding box, scaled by one factor so
every pose keeps the same size, anchored on its upper body and registered on
the ground line.  The side row already faces right like the rest of the game
art, so it is used as drawn; ``--flip-row`` can mirror a source row that was
generated facing the other way.

The output is committed and loaded at boot; the runtime only slices it.  The
reference sheet is a build-time source and is never shipped.

Run from the repo root::

    pip install pillow numpy
    python3 tools/knight-sheet.py
    python3 tools/knight-sheet.py --source art-src/knight-1.png --cell 192
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]

# Layout of the generated sheet.
COLS = 10
ROWS = 3
WALK_FIRST = 1
WALK_LAST = 8
DASH_COL = 9

# How many opaque pixels a column/row needs before it counts as content.
CONTENT_MIN = 4


def _runs(projection: np.ndarray, minimum: int) -> list[tuple[int, int]]:
    """Contiguous bands where the projection is at least ``minimum``."""
    runs: list[tuple[int, int]] = []
    start: int | None = None
    for i, value in enumerate(projection):
        on = int(value) >= minimum
        if on and start is None:
            start = i
        elif not on and start is not None:
            runs.append((start, i - 1))
            start = None
    if start is not None:
        runs.append((start, len(projection) - 1))
    return runs


def _upper_anchor(mask: np.ndarray) -> float:
    """Horizontal centre of the top 45% of a figure (helm and torso).

    Using the upper body instead of the whole bbox keeps the character from
    sliding sideways when an arm or leg swings out.
    """
    ys, xs = np.where(mask)
    height = ys.max() - ys.min() + 1
    top = ys <= ys.min() + height * 0.45
    return float(xs[top].mean()) if top.any() else float(xs.mean())


def build(
    source: Path,
    out: Path,
    cell: int,
    logical: int,
    ground: int,
    target_h: float,
    flip_row: int,
) -> Image.Image:
    image = Image.open(source).convert("RGBA")
    a = np.array(image)
    if int(a[:, :, 3].max()) == 0:
        raise SystemExit(f"{source} has no transparency; use the RGBA sheet")
    # The render has soft alpha fringes.  Make every edge hard so the
    # downsampled frame keeps a clean contour instead of a grey halo.
    a[a[:, :, 3] < 128, 3] = 0
    a[a[:, :, 3] >= 128, 3] = 255
    image = Image.fromarray(a, "RGBA")
    mask = a[:, :, 3] > 20

    col_runs = _runs(mask.sum(axis=0), CONTENT_MIN)
    row_runs = _runs(mask.sum(axis=1), CONTENT_MIN)
    if len(col_runs) != COLS or len(row_runs) != ROWS:
        raise SystemExit(
            f"expected {COLS}x{ROWS} figures, found {len(col_runs)}x{len(row_runs)}"
        )

    boxes: list[tuple[int, int, int, int]] = []
    for y0, y1 in row_runs:
        for x0, x1 in col_runs:
            sub = mask[y0 : y1 + 1, x0 : x1 + 1]
            ys, xs = np.where(sub)
            if len(xs) == 0:
                raise SystemExit(f"empty cell at column band {x0}..{x1}")
            boxes.append((x0 + xs.min(), y0 + ys.min(), x0 + xs.max(), y0 + ys.max()))

    ground_px = round(ground / logical * cell)
    target_px = round(target_h / logical * cell)
    tallest = max(y1 - y0 + 1 for _, y0, _, y1 in boxes)
    scale = target_px / tallest

    sheet = Image.new("RGBA", (cell * COLS, cell * ROWS), (0, 0, 0, 0))
    for index, (x0, y0, x1, y1) in enumerate(boxes):
        row, col = divmod(index, COLS)
        crop = image.crop((x0, y0, x1 + 1, y1 + 1))
        w, h = crop.size
        scaled = crop.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
        anchor = _upper_anchor(np.array(crop)[:, :, 3] > 20)
        if row == flip_row:
            scaled = scaled.transpose(Image.FLIP_LEFT_RIGHT)
            anchor = w - 1 - anchor
        left = col * cell + round(cell / 2 - anchor * scale)
        top = row * cell + ground_px - scaled.height
        sheet.alpha_composite(scaled, (left, top))
        print(f"  r{row} c{col}: {w}x{h} -> {scaled.width}x{scaled.height} at {left},{top}")

    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out)
    print(
        f"built {out} {sheet.size} cell={cell} scale={scale:.4f} "
        f"ground={ground_px} tallest={tallest}"
    )
    return sheet


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--source", type=Path, default=ROOT / "art-src/knight-1.png", help="10x3 RGBA sheet"
    )
    parser.add_argument(
        "--out", type=Path, default=ROOT / "client/public/art/knight-sheet.png"
    )
    parser.add_argument("--cell", type=int, default=288, help="output cell size in pixels")
    parser.add_argument("--logical", type=int, default=48, help="authoring grid size")
    parser.add_argument("--ground", type=int, default=44, help="boot sole row in logical px")
    parser.add_argument(
        "--target-height", type=float, default=43.0, help="tallest pose height in logical px"
    )
    parser.add_argument(
        "--flip-row",
        type=int,
        default=-1,
        help="row to mirror horizontally (-1 keeps the source orientation)",
    )
    args = parser.parse_args()
    build(
        args.source,
        args.out,
        args.cell,
        args.logical,
        args.ground,
        args.target_height,
        args.flip_row,
    )


if __name__ == "__main__":
    main()
