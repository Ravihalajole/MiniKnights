import { describe, expect, it } from 'vitest';
import {
  ACCESSORIES,
  BACKS,
  FACES,
  HEADWEAR,
  OUTFITS,
  SKINS,
  TRAILS,
  decodeLook,
  isValidLook,
} from '@shared';
import { BOT_NAMES, BOT_WEAPONS, randomBotName, randomLook, randomWeapon } from '../src/game/botLooks';

describe('battle-royale bot cosmetics', () => {
  it('rolls looks that are valid packed values from every catalog', () => {
    for (let i = 0; i < 300; i++) {
      const value = randomLook();
      expect(isValidLook(value)).toBe(true);
      const look = decodeLook(value);
      expect(look.skin).toBeLessThan(SKINS.length);
      expect(look.outfit).toBeLessThan(OUTFITS.length);
      expect(look.headwear).toBeLessThan(HEADWEAR.length);
      expect(look.face).toBeLessThan(FACES.length);
      expect(look.back).toBeLessThan(BACKS.length);
      expect(look.accessory).toBeLessThan(ACCESSORIES.length);
      expect(look.trail).toBeLessThan(TRAILS.length);
    }
  });

  it('keeps every bot weapon inside the balanced pool', () => {
    for (let i = 0; i < 100; i++) expect(BOT_WEAPONS).toContain(randomWeapon());
  });

  it('never hands two bots the same name until the pool runs out', () => {
    const used = new Set<string>();
    for (let i = 0; i < BOT_NAMES.length; i++) {
      const name = randomBotName(used);
      expect(used.has(name)).toBe(false);
      used.add(name);
    }
    expect(used.size).toBe(BOT_NAMES.length);
    expect(randomBotName(used)).toMatch(/^KNIGHT /);
  });
});
