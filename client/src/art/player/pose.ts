/**
 * Animation curves for the player sprites.
 *
 * Poses are expressed in art pixels on the 32×32 grid, so the drawing code
 * never hard-codes an animation. Every state is periodic, which keeps the walk
 * cycle smooth at any movement speed.
 */

export type Dir = 'down' | 'up' | 'side';
export type AnimState = 'idle' | 'walk' | 'attack' | 'dash';

export const DIRS: Dir[] = ['down', 'up', 'side'];
export const STATES: AnimState[] = ['idle', 'walk', 'attack', 'dash'];

/**
 * Frame counts per state. Idle breathes, walk is a full eight-pose cycle with
 * two contacts, attack and dash are single braced poses. `textures.ts` builds
 * this table into the required texture list, so adding a frame here is enough
 * to make it part of the audit.
 */
export const FRAMES: Record<AnimState, number> = { idle: 4, walk: 8, attack: 1, dash: 1 };

/** Seconds each walk frame is held at a normal walking pace. */
export const WALK_FRAME_TIME = 0.09;
/** Seconds each idle frame is held. */
export const IDLE_FRAME_TIME = 0.5;

export interface Pose {
  /** Whole-body vertical offset in pixels; positive moves the figure down. */
  bob: number;
  /** Horizontal body offset in pixels. */
  sway: number;
  /** Forward lean in pixels along the facing direction. */
  lean: number;
  /** Left leg stride, -1 (back) to 1 (forward). */
  legL: number;
  /** Right leg stride, -1 to 1. */
  legR: number;
  /** Left arm swing, -1 to 1. */
  armL: number;
  /** Right arm swing, -1 to 1. */
  armR: number;
  /** 0 = relaxed, 1 = streaming behind at a run. */
  cape: number;
  /** 0..1 breathing swell of the chest. */
  breathe: number;
  /** -1..1 shoulder counter-rotation against the hips. */
  twist: number;
  /** Hands reach along the facing direction: +1 strike, -1 trail behind. */
  reach: number;
  /** Foot lift in pixels for the striding leg (already resolved per side). */
  liftL: number;
  liftR: number;
}

const REST: Pose = {
  bob: 0,
  sway: 0,
  lean: 0,
  legL: 0,
  legR: 0,
  armL: 0,
  armR: 0,
  cape: 0.15,
  breathe: 0,
  twist: 0,
  reach: 0,
  liftL: 0,
  liftR: 0,
};

/**
 * Pose for one frame. The walk uses the classic four contacts per cycle:
 * legs are widest apart at frames 0 and 4, the body dips on contact and rises
 * over the passing leg, and the arms counter-swing against the legs.
 */
export function poseFor(state: AnimState, frame: number): Pose {
  switch (state) {
    case 'idle': {
      const t = (frame / FRAMES.idle) * Math.PI * 2;
      const s = Math.sin(t);
      return {
        ...REST,
        bob: s,
        breathe: (s + 1) / 2,
        armL: s * 0.3,
        armR: -s * 0.3,
        cape: 0.15 + (s + 1) * 0.1,
        twist: s * 0.16,
      };
    }
    case 'walk': {
      const t = (frame / FRAMES.walk) * Math.PI * 2;
      const stride = Math.cos(t);
      const swing = Math.sin(t);
      return {
        ...REST,
        // The pelvis is highest over the passing leg (stride 0), which is what
        // separates a real walk cycle from a four-frame shuffle. `bob` counts
        // downwards, so passing is negative and the contacts sit at zero.
        bob: -Math.abs(swing) * 1.2,
        sway: swing * 0.8,
        lean: 0.8,
        legL: stride,
        legR: -stride,
        armL: -stride * 1.05,
        armR: stride * 1.05,
        cape: 0.45 + Math.abs(swing) * 0.55,
        breathe: 0.3,
        twist: -swing * 0.7,
        // A foot is lifted while it travels forward, not while it is planted.
        liftL: Math.round(Math.max(0, -swing) * 3),
        liftR: Math.round(Math.max(0, swing) * 3),
      };
    }
    case 'attack':
      return {
        ...REST,
        bob: 0,
        lean: 1,
        legL: 0.9,
        legR: -0.75,
        armL: -1,
        armR: 1,
        cape: 0.85,
        twist: 0.55,
        reach: 1.15,
      };
    case 'dash':
      return {
        ...REST,
        bob: 1,
        lean: 2,
        legL: 1,
        legR: -1,
        armL: -1,
        armR: 1,
        cape: 1,
        twist: 0.2,
        reach: -1,
      };
    default:
      return REST;
  }
}

/** Walk/idle frame duration in seconds; faster movement plays the cycle faster. */
export function frameTime(state: AnimState, speed: number): number {
  if (state === 'walk') {
    const scale = Math.min(1.8, Math.max(0.65, speed / 150));
    return WALK_FRAME_TIME / scale;
  }
  return IDLE_FRAME_TIME;
}
