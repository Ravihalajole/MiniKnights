import { describe, expect, it } from 'vitest';
import {
  AVATAR_COLORS,
  AVATAR_HATS,
  AVATAR_PATTERNS,
  CLASSES,
  clampLookToLevel,
  decodeLook,
  encodeLook,
  isColorUnlocked,
  isHatUnlocked,
  isPatternUnlocked,
  isValidLook,
  levelInfo,
  matchXp,
  sanitizeLook,
  suitColor,
  xpForLevel,
  xpForNext,
} from '@shared';

describe('avatar looks', () => {
  it('round-trips every supported colour/pattern/headgear combination', () => {
    for (const color of AVATAR_COLORS) {
      for (const pattern of AVATAR_PATTERNS) {
        for (const hat of AVATAR_HATS) {
          const packed = encodeLook({ color: color.id, pattern: pattern.id, hat: hat.id });
          expect(isValidLook(packed)).toBe(true);
          expect(decodeLook(packed)).toEqual({ color: color.id, pattern: pattern.id, hat: hat.id });
          expect(sanitizeLook(packed)).toBe(packed);
        }
      }
    }
  });

  it('rejects non-integers, negatives and unrelated fields', () => {
    for (const value of [-1, 1.5, 999, NaN, Infinity, '3', null, undefined]) {
      expect(isValidLook(value)).toBe(false);
    }
    expect(sanitizeLook(-4)).toBe(0);
    expect(sanitizeLook(999)).toBeLessThanOrEqual(319);
  });

  it('keeps the class colour for look 0 and bakes chosen colours otherwise', () => {
    expect(suitColor('knight', 0)).toBe(CLASSES.knight.color);
    expect(suitColor('wizard', encodeLook({ color: 2 }))).toBe(AVATAR_COLORS[2]!.color);
  });

  it('strips cosmetics that are above the player level', () => {
    const fancy = encodeLook({ color: 3, pattern: 2, hat: 4 });
    expect(clampLookToLevel(fancy, 1)).toBe(0);
    expect(clampLookToLevel(encodeLook({ color: 3, pattern: 0, hat: 0 }), 1)).toBe(0);
    expect(clampLookToLevel(encodeLook({ color: 3, pattern: 0, hat: 0 }), 2)).toBe(
      encodeLook({ color: 3, pattern: 0, hat: 0 }),
    );
    expect(clampLookToLevel(fancy, 9)).toBe(fancy);
  });

  it('gates cosmetics by player level', () => {
    expect(isColorUnlocked(0, 1)).toBe(true);
    expect(isColorUnlocked(3, 1)).toBe(false);
    expect(isColorUnlocked(3, 2)).toBe(true);
    expect(isPatternUnlocked(3, 6)).toBe(false);
    expect(isPatternUnlocked(3, 7)).toBe(true);
    expect(isHatUnlocked(4, 8)).toBe(false);
    expect(isHatUnlocked(4, 9)).toBe(true);
  });
});

describe('experience curve', () => {
  it('advances levels at the documented thresholds', () => {
    expect(xpForNext(1)).toBe(100);
    expect(xpForLevel(2)).toBe(100);
    expect(xpForLevel(3)).toBe(280);
    expect(levelInfo(0)).toMatchObject({ level: 1, into: 0, need: 100 });
    expect(levelInfo(100)).toMatchObject({ level: 2, into: 0, need: 180 });
    expect(levelInfo(279).level).toBe(2);
    expect(levelInfo(280).level).toBe(3);
  });

  it('caps progress at max level', () => {
    expect(levelInfo(10_000_000).level).toBe(20);
    expect(levelInfo(10_000_000).progress).toBe(1);
  });

  it('rewards matches and caps a single payout', () => {
    expect(matchXp({ mode: 'pvp', won: false, kills: 0, floors: 0 })).toBe(20);
    expect(matchXp({ mode: 'pvp', won: true, kills: 10, floors: 0 })).toBe(260);
    expect(matchXp({ mode: 'coop', won: true, kills: 0, floors: 3 })).toBe(295);
    expect(matchXp({ mode: 'pvp', won: true, kills: 999, floors: 99 })).toBe(450);
  });
});
