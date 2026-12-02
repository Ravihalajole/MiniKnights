// base/skeleton.ts

import { type Dir, type LiftedFoot, type State, normalizeFrame, samplePose } from './pose';

export const GRID_SIZE = 48;
export const GROUND_Y = 44;
export const CENTER_X = 24;

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export interface Skeleton {
  readonly dir: Dir;
  readonly state: State;
  readonly frame: number;
  readonly groundY: number;
  readonly shadowX: number;
  readonly shadowScale: number;
  readonly headCenter: Vec2;
  readonly headRx: number;
  readonly headRy: number;
  readonly headTilt: number;
  readonly torsoTop: Vec2;
  readonly torsoCenter: Vec2;
  readonly torsoBottom: Vec2;
  readonly torsoTopRx: number;
  readonly torsoBellyRx: number;
  readonly torsoBottomRx: number;
  readonly torsoTilt: number;
  readonly leftShoulder: Vec2;
  readonly rightShoulder: Vec2;
  readonly leftHand: Vec2;
  readonly rightHand: Vec2;
  readonly leftArmAngle: number;
  readonly rightArmAngle: number;
  readonly leftHip: Vec2;
  readonly rightHip: Vec2;
  readonly leftFoot: Vec2;
  readonly rightFoot: Vec2;
  readonly liftedFoot: LiftedFoot;
  readonly backAnchor: Vec2;
  readonly trailIntensity: number;
}

export function buildSkeleton(state: State, frame: number, dir: Dir): Skeleton {
  const normFrame = normalizeFrame(state, frame);
  const p = samplePose(state, normFrame, dir);
  const isSide = dir === 'side';

  const baseCenterX = CENTER_X + p.bodyShiftX;

  // Head: ~22 wide (rx=11) x ~20 tall (ry=10), center (24, 14) in front view.
  const headCenterX = baseCenterX + (isSide ? 1.6 : 0) + p.headShiftX;
  const headCenterY = 14 + p.headBobY;
  const headRx = isSide ? 10.6 : 11.0;
  const headRy = 10.0;

  // Torso: rounded barrel y=23..37, ~14 wide (bellyRx=7.2) in front view.
  const torsoTopY = 23 + p.bodyBobY;
  const torsoBottomY = 37 + p.bodyBobY;
  const torsoCenterY = (torsoTopY + torsoBottomY) * 0.5;
  const torsoTopRx = isSide ? 5.6 : 6.1;
  const torsoBellyRx = isSide ? 6.8 : 7.2;
  const torsoBottomRx = isSide ? 5.8 : 6.4;

  // Shoulders: (16, 25) and (32, 25) in front view.
  const leftShoulder: Vec2 = isSide
    ? { x: baseCenterX + 1.2, y: 25.2 + p.bodyBobY }
    : { x: baseCenterX - 8.0, y: 25.0 + p.bodyBobY };
  const rightShoulder: Vec2 = isSide
    ? { x: baseCenterX - 0.8, y: 25.4 + p.bodyBobY }
    : { x: baseCenterX + 8.0, y: 25.0 + p.bodyBobY };

  // Short stubby arms: length ~9, thickness ~4.
  const armLen = 8.4;
  const leftHand: Vec2 = isSide
    ? {
        x: leftShoulder.x + Math.sin(-p.leftArmAngle) * armLen + p.leftArmReach,
        y: leftShoulder.y + Math.cos(p.leftArmAngle) * armLen,
      }
    : {
        x: leftShoulder.x - Math.sin(p.leftArmAngle) * armLen + p.leftArmReach * 0.4,
        y: leftShoulder.y + Math.cos(p.leftArmAngle) * armLen,
      };

  const rightHand: Vec2 = isSide
    ? {
        x: rightShoulder.x + Math.sin(-p.rightArmAngle) * armLen + p.rightArmReach,
        y: rightShoulder.y + Math.cos(p.rightArmAngle) * armLen,
      }
    : {
        x: rightShoulder.x - Math.sin(p.rightArmAngle) * armLen + p.rightArmReach * 0.4,
        y: rightShoulder.y + Math.cos(p.rightArmAngle) * armLen,
      };

  // Hips: (20, 37) and (28, 37) in front view.
  const leftHip: Vec2 = isSide
    ? { x: baseCenterX + 0.6, y: 37.0 + p.bodyBobY }
    : { x: baseCenterX - 4.0, y: 37.0 + p.bodyBobY };
  const rightHip: Vec2 = isSide
    ? { x: baseCenterX - 0.6, y: 37.0 + p.bodyBobY }
    : { x: baseCenterX + 4.0, y: 37.0 + p.bodyBobY };

  // Feet: sole rests at y=44 when planted; lifted foot rises above y=44.
  const leftFoot: Vec2 = isSide
    ? { x: baseCenterX + 0.6 + p.leftFootX, y: GROUND_Y - p.leftFootLift }
    : { x: baseCenterX - 4.0 + p.leftFootX * 0.35, y: GROUND_Y - p.leftFootLift };

  const rightFoot: Vec2 = isSide
    ? { x: baseCenterX - 0.6 + p.rightFootX, y: GROUND_Y - p.rightFootLift }
    : { x: baseCenterX + 4.0 + p.rightFootX * 0.35, y: GROUND_Y - p.rightFootLift };

  // Back accessory mount point.
  const backAnchor: Vec2 = isSide
    ? { x: baseCenterX - 7.4, y: torsoCenterY - 0.5 }
    : { x: baseCenterX, y: torsoCenterY - 0.4 };

  return {
    dir,
    state,
    frame: normFrame,
    groundY: GROUND_Y,
    shadowX: baseCenterX,
    shadowScale: p.shadowScale,
    headCenter: { x: headCenterX, y: headCenterY },
    headRx,
    headRy,
    headTilt: p.headTilt,
    torsoTop: { x: baseCenterX, y: torsoTopY },
    torsoCenter: { x: baseCenterX, y: torsoCenterY },
    torsoBottom: { x: baseCenterX, y: torsoBottomY },
    torsoTopRx,
    torsoBellyRx,
    torsoBottomRx,
    torsoTilt: p.torsoTilt,
    leftShoulder,
    rightShoulder,
    leftHand,
    rightHand,
    leftArmAngle: p.leftArmAngle,
    rightArmAngle: p.rightArmAngle,
    leftHip,
    rightHip,
    leftFoot,
    rightFoot,
    liftedFoot: p.liftedFoot,
    backAnchor,
    trailIntensity: p.trailIntensity,
  };
}
