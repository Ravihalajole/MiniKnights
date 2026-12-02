/**
 * Render four detailed skins across every direction and animation state.
 *
 *   node tools/run.mjs tsx tools/preview-skin-states.ts [out.png]
 *
 * Uses the same optional `@napi-rs/canvas` binding as preview-skins.ts.
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { decodeLook, encodeLook } from '../shared/src/index.ts';
import { GRID_SIZE, drawBaseCharacter } from '../client/src/art/base/index.ts';

const requireFrom = createRequire(
  process.env.MK_CANVAS_ROOT ? resolve(process.env.MK_CANVAS_ROOT) + '/' : import.meta.url,
);
const { createCanvas } = requireFrom('@napi-rs/canvas') as {
  createCanvas: (w: number, h: number) => {
    getContext: (kind: '2d') => CanvasRenderingContext2D;
    toBuffer: (mime: string) => Buffer;
  };
};

const SCALE = 5;
const PAD = 20;
const LABEL = 26;
const skins = [7, 16, 26, 36];
const dirs = ['down', 'side', 'up'] as const;
const states = ['idle', 'walk', 'attack', 'dash'] as const;
const cell = GRID_SIZE * SCALE;
const canvasW = PAD * 2 + skins.length * (dirs.length * cell + 10);
const canvasH = PAD * 2 + 34 + states.length * (cell + LABEL);
const canvas = createCanvas(canvasW, canvasH);
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#f2f0eb';
ctx.fillRect(0, 0, canvasW, canvasH);

skins.forEach((skinId, s) => {
  const x0 = PAD + s * (dirs.length * cell + 10);
  const look = decodeLook(encodeLook({ skin: skinId }));
  ctx.fillStyle = '#2b272e';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SKIN ${skinId}`, x0, PAD + 4);
  states.forEach((state, r) => {
    dirs.forEach((dir, d) => {
      const x = x0 + d * cell;
      const y = PAD + 34 + r * (cell + LABEL);
      ctx.strokeStyle = 'rgba(43,39,46,0.14)';
      ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(SCALE, SCALE);
      drawBaseCharacter(ctx, { dir, state, frame: state === 'walk' ? 2 : 0, look });
      ctx.restore();
      ctx.fillStyle = '#6b7a91';
      ctx.font = '10px sans-serif';
      ctx.fillText(`${state}/${dir}`, x + 2, y + cell + 12);
    });
  });
});

const out = process.argv[2] ?? '/tmp/opencode/skin-states-sheet.png';
writeFileSync(out, canvas.toBuffer('image/png'));
console.log('wrote', out);
