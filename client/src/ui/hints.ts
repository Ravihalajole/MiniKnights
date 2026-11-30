import { loadSettings } from '../settings';

/** One-line touch hint that follows the player's handedness and aim-pad choice. */
export function touchHint(extra?: string): string {
  const s = loadSettings();
  const move = s.leftHanded ? 'RIGHT: MOVE' : 'LEFT: MOVE';
  const look = s.leftHanded ? 'LEFT DRAG: LOOK / AIM' : 'RIGHT DRAG: LOOK / AIM';
  const parts = [move];
  if (s.aimPad) parts.push(look);
  parts.push('TAP FIRE: AUTO-AIM');
  if (!s.aimPad) parts.push('DRAG FIRE: AIM + SHOOT');
  if (extra) parts.push(extra);
  return parts.join('  ·  ');
}
