// base/pose.ts

export type Dir = 'down' | 'up' | 'side';
export type CoreState = 'idle' | 'walk' | 'attack' | 'dash';
export type State = CoreState | 'hurt' | 'celebrate';
export type LiftedFoot = 'none' | 'left' | 'right';

export const STATE_FRAME_COUNTS: Readonly<Record<State, number>> = {
  idle: 4,
  walk: 8,
  attack: 1,
  dash: 1,
  hurt: 1,
  celebrate: 1,
};

export interface PoseSample {
  readonly bodyBobY: number;
  readonly bodyShiftX: number;
  readonly torsoTilt: number;
  readonly headBobY: number;
  readonly headShiftX: number;
  readonly headTilt: number;
  readonly leftFootX: number;
  readonly leftFootLift: number;
  readonly rightFootX: number;
  readonly rightFootLift: number;
  readonly liftedFoot: LiftedFoot;
  readonly leftArmAngle: number;
  readonly rightArmAngle: number;
  readonly leftArmReach: number;
  readonly rightArmReach: number;
  readonly shadowScale: number;
  readonly trailIntensity: number;
}

interface WalkKeyframe {
  readonly bobY: number;
  readonly leftFootX: number;
  readonly leftFootLift: number;
  readonly rightFootX: number;
  readonly rightFootLift: number;
  readonly liftedFoot: LiftedFoot;
  readonly armSwing: number;
}

// 8-frame periodic walk cycle:
// - Frames 0 and 4 are double-contact poses (both feet on y=44).
// - Every frame keeps at least one foot planted at y=44 (lift === 0).
// - No two consecutive frames lift the same foot (including 7 -> 0).
const WALK_CYCLE: readonly WalkKeyframe[] = [
  { bobY: 0.4, leftFootX: -3.2, leftFootLift: 0.0, rightFootX: 3.2, rightFootLift: 0.0, liftedFoot: 'none', armSwing: 0.9 },
  { bobY: -0.7, leftFootX: -1.4, leftFootLift: 2.6, rightFootX: 1.8, rightFootLift: 0.0, liftedFoot: 'left', armSwing: 0.5 },
  { bobY: -0.3, leftFootX: 0.6, leftFootLift: 0.0, rightFootX: 0.2, rightFootLift: 1.9, liftedFoot: 'right', armSwing: -0.1 },
  { bobY: -0.5, leftFootX: 2.4, leftFootLift: 2.1, rightFootX: -1.8, rightFootLift: 0.0, liftedFoot: 'left', armSwing: -0.6 },
  { bobY: 0.4, leftFootX: 3.2, leftFootLift: 0.0, rightFootX: -3.2, rightFootLift: 0.0, liftedFoot: 'none', armSwing: -0.9 },
  { bobY: -0.7, leftFootX: 1.8, leftFootLift: 0.0, rightFootX: -1.4, rightFootLift: 2.6, liftedFoot: 'right', armSwing: -0.5 },
  { bobY: -0.3, leftFootX: 0.2, leftFootLift: 1.9, rightFootX: 0.6, rightFootLift: 0.0, liftedFoot: 'left', armSwing: 0.1 },
  { bobY: -0.5, leftFootX: -1.8, leftFootLift: 0.0, rightFootX: 2.4, rightFootLift: 2.1, liftedFoot: 'right', armSwing: 0.6 },
];

const IDLE_BOB: readonly number[] = [0.0, 0.45, 0.85, 0.45];
const IDLE_ARM: readonly number[] = [0.0, 0.05, 0.09, 0.05];

export function normalizeFrame(state: State, frame: number): number {
  const count = STATE_FRAME_COUNTS[state];
  if (count <= 1 || !Number.isFinite(frame)) {
    return 0;
  }
  const whole = Math.trunc(frame);
  return ((whole % count) + count) % count;
}

export function samplePose(state: State, frame: number, dir: Dir): PoseSample {
  const f = normalizeFrame(state, frame);
  const isSide = dir === 'side';

  if (state === 'idle') {
    const bob = IDLE_BOB[f] ?? 0;
    const arm = IDLE_ARM[f] ?? 0;
    return {
      bodyBobY: bob,
      bodyShiftX: 0,
      torsoTilt: 0,
      headBobY: bob * 1.1,
      headShiftX: 0,
      headTilt: 0,
      leftFootX: 0,
      leftFootLift: 0,
      rightFootX: 0,
      rightFootLift: 0,
      liftedFoot: 'none',
      leftArmAngle: 0.14 + arm,
      rightArmAngle: -0.14 - arm,
      leftArmReach: 0,
      rightArmReach: 0,
      shadowScale: 1 - bob * 0.03,
      trailIntensity: 0.15,
    };
  }

  if (state === 'walk') {
    const kf = WALK_CYCLE[f] ?? WALK_CYCLE[0]!;
    const strideScale = isSide ? 1.15 : 0.42;
    const armAngleBase = isSide ? 0.58 : 0.28;
    return {
      bodyBobY: kf.bobY,
      bodyShiftX: isSide ? 0.4 : kf.armSwing * 0.4,
      torsoTilt: isSide ? 0.07 : kf.armSwing * 0.04,
      headBobY: kf.bobY * 1.15,
      headShiftX: isSide ? 0.6 : kf.armSwing * 0.3,
      headTilt: isSide ? 0.03 : -kf.armSwing * 0.03,
      leftFootX: kf.leftFootX * strideScale,
      leftFootLift: kf.leftFootLift,
      rightFootX: kf.rightFootX * strideScale,
      rightFootLift: kf.rightFootLift,
      liftedFoot: kf.liftedFoot,
      leftArmAngle: 0.12 - kf.armSwing * armAngleBase,
      rightArmAngle: -0.12 - kf.armSwing * armAngleBase,
      leftArmReach: isSide ? -kf.armSwing * 1.4 : 0,
      rightArmReach: isSide ? kf.armSwing * 1.4 : 0,
      shadowScale: 0.96 - Math.max(kf.leftFootLift, kf.rightFootLift) * 0.025,
      trailIntensity: 0.45,
    };
  }

  if (state === 'attack') {
    return {
      bodyBobY: 1.0,
      bodyShiftX: isSide ? 1.6 : 0.4,
      torsoTilt: isSide ? 0.16 : 0.06,
      headBobY: 1.1,
      headShiftX: isSide ? 1.8 : 0.3,
      headTilt: isSide ? 0.05 : 0.02,
      leftFootX: isSide ? -3.4 : -1.4,
      leftFootLift: 0,
      rightFootX: isSide ? 3.2 : 1.4,
      rightFootLift: 0,
      liftedFoot: 'none',
      leftArmAngle: isSide ? 0.72 : 0.55,
      rightArmAngle: isSide ? -1.18 : -1.05,
      leftArmReach: isSide ? -1.5 : -0.6,
      rightArmReach: isSide ? 4.2 : 2.6,
      shadowScale: 1.08,
      trailIntensity: 0.75,
    };
  }

  if (state === 'dash') {
    return {
      bodyBobY: 2.3,
      bodyShiftX: isSide ? 2.6 : 0,
      torsoTilt: isSide ? 0.34 : 0.08,
      headBobY: 2.1,
      headShiftX: isSide ? 3.4 : 0,
      headTilt: isSide ? 0.12 : 0,
      leftFootX: isSide ? -4.5 : -1.2,
      leftFootLift: 1.8,
      rightFootX: isSide ? 3.4 : 1.2,
      rightFootLift: 0,
      liftedFoot: 'left',
      leftArmAngle: isSide ? 1.05 : 0.65,
      rightArmAngle: isSide ? 0.85 : -0.65,
      leftArmReach: isSide ? -2.6 : 0,
      rightArmReach: isSide ? -1.6 : 0,
      shadowScale: 1.16,
      trailIntensity: 1.0,
    };
  }

  if (state === 'hurt') {
    return {
      bodyBobY: 0.8,
      bodyShiftX: isSide ? -2.0 : 0,
      torsoTilt: isSide ? -0.22 : -0.06,
      headBobY: 0.6,
      headShiftX: isSide ? -2.4 : 0,
      headTilt: isSide ? -0.16 : -0.08,
      leftFootX: isSide ? -1.8 : -1.0,
      leftFootLift: 0,
      rightFootX: isSide ? 2.0 : 1.0,
      rightFootLift: 0,
      liftedFoot: 'none',
      leftArmAngle: 1.05,
      rightArmAngle: -1.05,
      leftArmReach: -0.8,
      rightArmReach: 0.8,
      shadowScale: 1.04,
      trailIntensity: 0.2,
    };
  }

  // celebrate
  return {
    bodyBobY: -1.1,
    bodyShiftX: 0,
    torsoTilt: 0,
    headBobY: -1.4,
    headShiftX: 0,
    headTilt: -0.04,
    leftFootX: isSide ? -1.2 : -0.6,
    leftFootLift: 0,
    rightFootX: isSide ? 1.2 : 0.6,
    rightFootLift: 0,
    liftedFoot: 'none',
    leftArmAngle: 2.55,
    rightArmAngle: -2.55,
    leftArmReach: 0.4,
    rightArmReach: 0.4,
    shadowScale: 0.92,
    trailIntensity: 0.8,
  };
}
