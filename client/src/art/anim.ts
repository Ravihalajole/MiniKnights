/**
 * Animation table shared by the player views.
 *
 * The base-character rig lives in `art/base/pose.ts`; this module only holds
 * the state names, frame counts and the display cadence the scenes step them
 * at, so a frame index means the same thing everywhere.
 */

export type Dir = 'down' | 'up' | 'side';
export type AnimState = 'idle' | 'walk' | 'attack' | 'dash';

export const DIRS: Dir[] = ['down', 'up', 'side'];
export const STATES: AnimState[] = ['idle', 'walk', 'attack', 'dash'];

/**
 * Frame counts per state. `art/textures.ts` builds this table into the
 * required texture list, so adding a frame here is enough to make it part of
 * the audit.
 */
export const FRAMES: Record<AnimState, number> = { idle: 4, walk: 8, attack: 1, dash: 1 };

/** Seconds each walk frame is held at a normal walking pace. */
export const WALK_FRAME_TIME = 0.09;
/** Seconds each idle frame is held. */
export const IDLE_FRAME_TIME = 0.5;

/** Seconds per walk frame at the given world speed; idle ignores speed. */
export function frameTime(state: AnimState, speed: number): number {
  if (state === 'walk') {
    const scale = Math.min(1.8, Math.max(0.65, speed / 150));
    return WALK_FRAME_TIME / scale;
  }
  return IDLE_FRAME_TIME;
}
