/**
 * Render every skin in the catalog to one contact sheet.
 *
 *   node tools/run.mjs tsx tools/preview-skins.ts [out.png]
 *
 * `@napi-rs/canvas` is an optional dev dependency, not part of the game. Point
 * `MK_CANVAS_ROOT` at a folder that has it installed if it is not in the local
 * `node_modules`:
 *
 *   MK_CANVAS_ROOT=/tmp/opencode/skin-preview node tools/run.mjs tsx tools/preview-skins.ts
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SKINS, decodeLook, encodeLook } from '../shared/src/index.ts';
import { GRID_SIZE, drawBaseCharacter } from '../client/src/art/base/index.ts';

const requireFrom = createRequire(
  process.env.MK_CANVAS_ROOT ? resolve(process.env.MK_CANVAS_ROOT) + '/' : import.meta.url,
);
const { createCanvas } = requireFrom('@napi-rs/canvas') as {
  createCanvas: (w: number, h: number) => {
    width: number;
    height: number;
    getContext: (kind: '2d') => CanvasRenderingContext2D;
    toBuffer: (mime: string) => Buffer;
  };
};

const SCALE = 4;
const PAD = 22;
const LABEL = 30;
const COLS = 5;
const DIRS = ['down', 'side'] as const;
const CELL_W = GRID_SIZE * SCALE * DIRS.length + 18;
const CELL_H = GRID_SIZE * SCALE + LABEL;
const ROWS = Math.ceil(SKINS.length / COLS);

const canvas = createCanvas(PAD * 2 + COLS * CELL_W, PAD * 2 + ROWS * CELL_H + 44);
const ctx = canvas.getContext('2d');

ctx.fillStyle = '#f2f0eb';
ctx.fillRect(0, 0, canvas.width, canvas.height);

ctx.fillStyle = '#2b272e';
ctx.font = 'bold 22px sans-serif';
ctx.textAlign = 'left';
ctx.fillText(`MINIKNIGHTS · ${SKINS.length} SKINS`, PAD, PAD + 4);

SKINS.forEach((skin, index) => {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  const x = PAD + col * CELL_W;
  const y = PAD + 44 + row * CELL_H;
  const look = decodeLook(encodeLook({ skin: skin.id }));

  ctx.fillStyle = '#2b272e';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  const label = `${String(index).padStart(2, '0')}  ${skin.name}`;
  ctx.fillText(label.length > 30 ? `${label.slice(0, 29)}…` : label, x, y + 20);

  DIRS.forEach((dir, i) => {
    const cellX = x + i * GRID_SIZE * SCALE;
    const cellY = y + LABEL;
    ctx.strokeStyle = 'rgba(43,39,46,0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cellX + 0.5, cellY + 0.5, GRID_SIZE * SCALE - 1, GRID_SIZE * SCALE - 1);
    ctx.save();
    ctx.translate(cellX, cellY);
    ctx.scale(SCALE, SCALE);
    drawBaseCharacter(ctx, { dir, state: 'idle', frame: 0, look });
    ctx.restore();
  });
});

const out = process.argv[2] ?? 'art-src/skin-catalog-sheet.png';
writeFileSync(out, canvas.toBuffer('image/png'));
console.log(`wrote ${out} (${canvas.width}×${canvas.height})`);
