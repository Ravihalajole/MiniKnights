// base/character.ts

import { getSkin, type Look } from '@shared';
import { getLayerOrder } from './layers';
import { type CharacterPalette, DEFAULT_PALETTE, applySkinToPalette } from './palette';
import type { CoreState, Dir, State } from './pose';
import { GRID_SIZE, GROUND_Y, buildSkeleton } from './skeleton';

export interface DrawCharacterRequest {
  readonly dir: Dir;
  readonly state: State;
  readonly frame: number;
  readonly look: Look;
  readonly palette?: CharacterPalette;
}

export function drawBaseCharacter(
  ctx: CanvasRenderingContext2D,
  req: DrawCharacterRequest
): void {
  const basePalette = req.palette ?? DEFAULT_PALETTE;
  const skin = getSkin(req.look.skin);
  const effectivePalette = applySkinToPalette(basePalette, skin.body, skin.outline);
  const skeleton = buildSkeleton(req.state, req.frame, req.dir);
  const layers = getLayerOrder(req.dir);

  ctx.save();
  for (let i = 0; i < layers.length; i += 1) {
    const drawLayer = layers[i];
    if (drawLayer !== undefined) {
      drawLayer(ctx, skeleton, effectivePalette, req.look, req.dir);
    }
  }
  ctx.restore();
}

const PREVIEW_DIRS: readonly Dir[] = ['down', 'side', 'up'];
const PREVIEW_STATES: readonly CoreState[] = ['idle', 'walk', 'attack', 'dash'];

export function renderPreview(
  canvas: HTMLCanvasElement,
  look: Look,
  palette: CharacterPalette = DEFAULT_PALETTE
): void {
  const ctx = canvas.getContext('2d');
  if (ctx === null) {
    return;
  }

  const cols = PREVIEW_STATES.length;
  const rows = PREVIEW_DIRS.length;
  const cellW = canvas.width / cols;
  const cellH = canvas.height / rows;
  const scale = Math.min(cellW / GRID_SIZE, cellH / GRID_SIZE);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#f2f0eb';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let r = 0; r < rows; r += 1) {
    const dir = PREVIEW_DIRS[r]!;
    for (let c = 0; c < cols; c += 1) {
      const state = PREVIEW_STATES[c]!;
      const cellX = c * cellW;
      const cellY = r * cellH;
      const padX = (cellW - GRID_SIZE * scale) * 0.5;
      const padY = (cellH - GRID_SIZE * scale) * 0.5;

      // Subtle cell frame and ground line guide
      ctx.strokeStyle = 'rgba(43, 39, 46, 0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(cellX + 0.5, cellY + 0.5, cellW - 1, cellH - 1);

      ctx.save();
      ctx.translate(cellX + padX, cellY + padY);
      ctx.scale(scale, scale);

      ctx.strokeStyle = 'rgba(43, 39, 46, 0.14)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(4, GROUND_Y);
      ctx.lineTo(GRID_SIZE - 4, GROUND_Y);
      ctx.stroke();

      drawBaseCharacter(ctx, {
        dir,
        state,
        frame: state === 'walk' ? 1 : 0,
        look,
        palette,
      });

      ctx.restore();
    }
  }
}
