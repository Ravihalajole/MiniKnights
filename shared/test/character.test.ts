import { describe, expect, it } from 'vitest';
import {
  BASE_MAX_HP,
  BASE_SPEED,
  DEFAULT_LOOK,
  FACES,
  LOOK_SLOTS,
  MAX_LOOK,
  OUTFITS,
  SKILLS,
  clampLookToLevel,
  decodeLook,
  encodeLook,
  getBack,
  getFace,
  getHeadwear,
  getAccessory,
  getOutfit,
  getSkin,
  getTrail,
  SKINS,
  isLookUnlocked,
  isSkillIndex,
  isValidLook,
  levelInfo,
  lookSlotItems,
  matchXp,
  sanitizeLook,
  sanitizeSkill,
  skillStats,
  xpForLevel,
  xpForNext,
} from '@shared';

describe('layered looks', () => {
  it('round-trips every value in every slot', () => {
    for (const { slot } of LOOK_SLOTS) {
      const items = lookSlotItems(slot);
      for (const item of items) {
        const packed = encodeLook({ [slot]: item.id });
        expect(isValidLook(packed)).toBe(true);
        expect(decodeLook(packed)[slot]).toBe(item.id);
        expect(sanitizeLook(packed)).toBe(packed);
      }
    }
  });

  it('round-trips a fully loaded look', () => {
    const fancy = encodeLook({
      skin: 5,
      outfit: 5,
      headwear: 5,
      face: 5,
      back: 4,
      accessory: 6,
      trail: 4,
    });
    expect(isValidLook(fancy)).toBe(true);
    expect(decodeLook(fancy)).toEqual({
      skin: 5,
      outfit: 5,
      headwear: 5,
      face: 5,
      back: 4,
      accessory: 6,
      trail: 4,
    });
    expect(fancy).toBeLessThanOrEqual(MAX_LOOK);
  });

  it('keeps every slot index inside its bit range', () => {
    expect(decodeLook(encodeLook({ skin: 99 })).skin).toBe(lookSlotItems('skin').length - 1);
    expect(decodeLook(encodeLook(DEFAULT_LOOK))).toEqual(DEFAULT_LOOK);
  });

  it('rejects non-integers, negatives and out-of-range values', () => {
    for (const value of [-1, 1.5, MAX_LOOK + 1, NaN, Infinity, '3', null, undefined]) {
      expect(isValidLook(value)).toBe(false);
    }
    expect(sanitizeLook(-4)).toBe(0);
    expect(sanitizeLook(999)).toBeLessThanOrEqual(MAX_LOOK);
  });

  it('starts bare, with the backpack kept as a level-1 choice', () => {
    const back = getBack(DEFAULT_LOOK.back);
    expect(back.kind).toBe('none');
    expect(back.unlockLevel).toBe(1);
    const pack = getBack(0);
    expect(pack.kind).toBe('backpack');
    expect(pack.unlockLevel).toBe(1);
    // The default id is appended, so existing saves keep their cosmetic.
    expect(DEFAULT_LOOK.back).toBe(5);
  });

  it('strips cosmetics that are above the player level', () => {
    const fancy = encodeLook({ skin: 5, outfit: 5, headwear: 5, face: 5, back: 4, accessory: 6, trail: 4 });
    expect(clampLookToLevel(fancy, 1)).toBe(0);
    const bronze = encodeLook({ skin: 1 });
    expect(clampLookToLevel(bronze, 1)).toBe(0);
    expect(clampLookToLevel(bronze, 2)).toBe(bronze);
    expect(clampLookToLevel(fancy, 20)).toBe(fancy);
  });

  it('gates every slot by player level', () => {
    expect(isLookUnlocked('skin', 0, 1)).toBe(true);
    expect(isLookUnlocked('skin', 1, 1)).toBe(false);
    expect(isLookUnlocked('skin', 1, 2)).toBe(true);
    expect(isLookUnlocked('headwear', 4, 12)).toBe(false);
    expect(isLookUnlocked('headwear', 4, 13)).toBe(true);
    expect(isLookUnlocked('accessory', 6, 20)).toBe(true);
  });

  it('ships the six flat skins plus 33 detailed skins', () => {
    expect(SKINS).toHaveLength(39);
    expect(SKINS.filter((skin) => skin.patternId !== undefined)).toHaveLength(33);
    for (const skin of SKINS) expect(skin.name).toBeTruthy();
  });

  it('ships the six built-in outfits plus 35 detailed outfits', () => {
    expect(OUTFITS).toHaveLength(41);
    expect(OUTFITS.filter((outfit) => outfit.patternId !== undefined)).toHaveLength(35);
    for (const outfit of OUTFITS) expect(outfit.name).toBeTruthy();
  });

  it('ships the six built-in faces plus 33 detailed faces', () => {
    expect(FACES).toHaveLength(39);
    expect(FACES.filter((face) => face.patternId !== undefined)).toHaveLength(33);
    for (const face of FACES) expect(face.name).toBeTruthy();
  });

  it('ships the six built-in hats plus 33 detailed hairstyles', () => {
    const hair = lookSlotItems('headwear');
    expect(hair).toHaveLength(39);
    expect(hair.filter((item) => (item as { patternId?: string }).patternId !== undefined)).toHaveLength(33);
    for (const item of hair) expect(item.name).toBeTruthy();
  });

  it('ships the six built-in backs plus 33 detailed backs', () => {
    const backs = lookSlotItems('back');
    expect(backs).toHaveLength(39);
    expect(backs.filter((item) => (item as { patternId?: string }).patternId !== undefined)).toHaveLength(33);
    for (const item of backs) expect(item.name).toBeTruthy();
  });

  it('ships a bare accessory plus 30 detailed accessories', () => {
    const accessories = lookSlotItems('accessory');
    expect(accessories).toHaveLength(31);
    expect(getAccessory(0).patternId).toBeUndefined();
    expect(accessories.filter((item) => (item as { patternId?: string }).patternId !== undefined)).toHaveLength(30);
    for (const item of accessories) expect(item.name).toBeTruthy();
  });

  it('gives every slot a named definition', () => {
    expect(getSkin(0).name).toBeTruthy();
    expect(getOutfit(0).name).toBeTruthy();
    expect(getHeadwear(0).name).toBeTruthy();
    expect(getFace(0).name).toBeTruthy();
    expect(getBack(0).name).toBeTruthy();
    expect(getAccessory(0).name).toBeTruthy();
    expect(getTrail(0).name).toBeTruthy();
    expect(getSkin(999).id).toBe(0);
  });
});

describe('skill loadout', () => {
  it('applies each skill multiplier to the shared base stats', () => {
    SKILLS.forEach((skill, i) => {
      const stats = skillStats(i);
      expect(stats.speed).toBe(Math.round(BASE_SPEED * skill.speedMul));
      expect(stats.maxHp).toBe(Math.round(BASE_MAX_HP * skill.maxHpMul));
    });
  });

  it('sanitises skill indices', () => {
    expect(isSkillIndex(0)).toBe(true);
    expect(isSkillIndex(SKILLS.length)).toBe(false);
    expect(isSkillIndex(-1)).toBe(false);
    expect(sanitizeSkill(999)).toBe(0);
    expect(sanitizeSkill('1')).toBe(0);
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
