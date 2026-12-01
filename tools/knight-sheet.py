#!/usr/bin/env python3
"""Slice the painted knight reference into the runtime sprite sheet.

The reference in ``art-src/knight-reference.png`` is a 2000x1493 painted
render laid out as four poses per row (idle, walk A, walk B, dash) and three
rows (front, side, back).  This script crops each pose, scales it so the
tallest pose is ``--target-height`` logical pixels, registers the boots on the
``--ground`` line and writes one square cell per pose.

The output is a source asset: it is committed and loaded at boot.  The runtime
never reads the reference image.

Run from the repo root::

    pip install pillow numpy
    python3 tools/knight-sheet.py
    python3 tools/knight-sheet.py --cell 144 --out /tmp/knight-144.png
"""

from __future__ import annotations

import argparse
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


def build(source: Path, out: Path, cell: int, logical: int, ground: int, target_h: float) -> None:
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
    sheet.save(out)
    print(f"saved {out} {sheet.size} pxPerSrc={px_per_src:.5f} ground={ground_px}")
    for row in report:
        print(row)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=ROOT / "art-src/knight-reference.png")
    parser.add_argument("--out", type=Path, default=ROOT / "client/public/art/knight-sheet.png")
    parser.add_argument("--cell", type=int, default=288, help="output cell size in pixels")
    parser.add_argument("--logical", type=int, default=48, help="authoring grid size")
    parser.add_argument("--ground", type=int, default=44, help="boot sole row in logical px")
    parser.add_argument(
        "--target-height",
        type=float,
        default=43.0,
        help="tallest pose height in logical px",
    )
    args = parser.parse_args()
    build(args.source, args.out, args.cell, args.logical, args.ground, args.target_height)


if __name__ == "__main__":
    main()
