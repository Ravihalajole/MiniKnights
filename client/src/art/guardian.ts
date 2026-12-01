import Phaser from 'phaser';
import { DIRS, FRAMES, STATES, type AnimState, type Dir } from './sprites';

/**
 * The Hooded Guardian is a painted, universal player skin: every class wears it,
 * so class identity lives in the HUD name and stats instead of the silhouette.
 *
 * The shipped sheet is 8 columns × 3 rows of 128 px cells
 * (`client/public/art/guardian-sheet.png`, built by `tools/guardian_sheet.py`):
 *
 *   row 0 · front      idle A, idle B, walk A–D, attack, dash
 *   row 1 · back       same order
 *   row 2 · side       same order (the source art has no side row yet, so the
 *                      front row is duplicated here; replacing row 2 upgrades
 *                      the skin with no code change)
 *
 * Gameplay textures stay on the historical 64 px cell so every existing display
 * scale keeps working; each frame is downsampled once at boot. The 128 px sheet
 * is still used directly for the large profile portrait.
 */
export const GUARDIAN_SHEET = 'guardian';
export const GUARDIAN_CELL = 128;
export const GUARDIAN_COLS = 8;
export const GUARDIAN_ROWS = 3;
/** Frames per row: idle 2, walk 4, attack 1, dash 1. */
export const GUARDIAN_ROW_FRAMES = 8;
export const GUARDIAN_FRAME_COUNT = GUARDIAN_COLS * GUARDIAN_ROWS;
/** Baked scale-2 textures, matching the procedural 64 px player cell. */
export const GUARDIAN_TEXTURE_SIZE = 64;

const ROW: Record<Dir, number> = { down: 0, up: 1, side: 2 };
const COL: Record<AnimState, number> = { idle: 0, walk: 2, attack: 6, dash: 7 };

/** Frame index inside the sprite sheet, counting left to right, top to bottom. */
export function guardianSheetFrame(dir: Dir, state: AnimState, frame: number): number {
  return ROW[dir] * GUARDIAN_COLS + COL[state] + frame;
}

/** Texture key of the baked 64 px copy used by gameplay and small HUD art. */
export function guardianKey(dir: Dir, state: AnimState, frame: number): string {
  return `g_${dir}_${state}_${frame}`;
}

export function guardianKeys(): string[] {
  const keys: string[] = [];
  for (const dir of DIRS) {
    for (const state of STATES) {
      for (let frame = 0; frame < FRAMES[state]; frame++) keys.push(guardianKey(dir, state, frame));
    }
  }
  return keys;
}

/**
 * Copies every 128 px sheet cell into a 64 px canvas texture. Called once at
 * boot; returns how many frames exist afterwards so the boot screen can report
 * a missing or broken sheet instead of showing blank players. Already-baked
 * frames are reused, which keeps a scene restart cheap.
 */
export function bakeGuardianFrames(scene: Phaser.Scene): number {
  const source = scene.textures.exists(GUARDIAN_SHEET)
    ? (scene.textures.get(GUARDIAN_SHEET).getSourceImage() as CanvasImageSource)
    : null;
  if (!source) return 0;

  for (const dir of DIRS) {
    for (const state of STATES) {
      for (let frame = 0; frame < FRAMES[state]; frame++) {
        const key = guardianKey(dir, state, frame);
        if (scene.textures.exists(key)) continue;
        const texture = scene.textures.createCanvas(key, GUARDIAN_TEXTURE_SIZE, GUARDIAN_TEXTURE_SIZE);
        if (!texture) continue;
        const ctx = texture.getContext();
        const cell = guardianSheetFrame(dir, state, frame);
        const sx = (cell % GUARDIAN_COLS) * GUARDIAN_CELL;
        const sy = Math.floor(cell / GUARDIAN_COLS) * GUARDIAN_CELL;
        ctx.imageSmoothingEnabled = true;
        ctx.clearRect(0, 0, GUARDIAN_TEXTURE_SIZE, GUARDIAN_TEXTURE_SIZE);
        ctx.drawImage(
          source,
          sx,
          sy,
          GUARDIAN_CELL,
          GUARDIAN_CELL,
          0,
          0,
          GUARDIAN_TEXTURE_SIZE,
          GUARDIAN_TEXTURE_SIZE,
        );
        texture.refresh();
      }
    }
  }
  return guardianKeys().filter((key) => scene.textures.exists(key)).length;
}
