import { loadSettings } from '../settings';

/** One-line touch hint that follows the player's handedness. */
export function touchHint(extra?: string): string {
  const s = loadSettings();
  const move = s.leftHanded ? 'RIGHT: MOVE' : 'LEFT: MOVE';
  const aim = s.leftHanded
    ? 'LEFT: AIM · DRAG OUT: FIRE'
    : 'RIGHT: AIM · DRAG OUT: FIRE';
  const parts = [move, aim];
  if (extra) parts.push(extra);
  return parts.join('  ·  ');
}
