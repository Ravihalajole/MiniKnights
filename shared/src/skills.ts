/**
 * Skills are a separate loadout from cosmetics: one base body, one skill slot.
 * Each skill is a small stat modifier plus a cooldown for the ability the
 * runtime arena will bind later. Keeping the numbers here means the server and
 * the client predictor agree without sharing simulation code.
 */

import { BASE_MAX_HP, BASE_SPEED } from './character';

export type SkillId = 'dash' | 'aegis' | 'blink' | 'turret';

export interface SkillDef {
  readonly id: SkillId;
  readonly name: string;
  readonly blurb: string;
  /** Seconds between activations once abilities are wired into combat. */
  readonly cooldown: number;
  /** Icon key rendered by the HUD. */
  readonly icon: 'bolt' | 'shield' | 'sparkle' | 'gear';
  readonly speedMul: number;
  readonly maxHpMul: number;
}

export const SKILLS: readonly SkillDef[] = [
  {
    id: 'dash',
    name: 'Quick Dash',
    blurb: 'Fast on your feet, with a short burst step.',
    cooldown: 4,
    icon: 'bolt',
    speedMul: 1.08,
    maxHpMul: 0.95,
  },
  {
    id: 'aegis',
    name: 'Aegis Ward',
    blurb: 'A steady guard that soaks up punishment.',
    cooldown: 8.5,
    icon: 'shield',
    speedMul: 0.96,
    maxHpMul: 1.2,
  },
  {
    id: 'blink',
    name: 'Phase Blink',
    blurb: 'Glass cannon: fragile, but impossible to pin down.',
    cooldown: 10,
    icon: 'sparkle',
    speedMul: 1.12,
    maxHpMul: 0.85,
  },
  {
    id: 'turret',
    name: 'Mini Turret',
    blurb: 'Balanced kit with a deployable helper.',
    cooldown: 14,
    icon: 'gear',
    speedMul: 1,
    maxHpMul: 1,
  },
];

export const DEFAULT_SKILL = 0;

export function getSkill(index: number): SkillDef {
  const idx = Number.isFinite(index) ? Math.trunc(index) : 0;
  return SKILLS[Math.min(SKILLS.length - 1, Math.max(0, idx))] ?? SKILLS[0]!;
}

export function isSkillIndex(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < SKILLS.length;
}

export function sanitizeSkill(value: unknown): number {
  return isSkillIndex(value) ? value : DEFAULT_SKILL;
}

/** Effective stat line for one base body plus the chosen skill. */
export function skillStats(skill: number): { speed: number; maxHp: number } {
  const def = getSkill(skill);
  return {
    speed: Math.round(BASE_SPEED * def.speedMul),
    maxHp: Math.round(BASE_MAX_HP * def.maxHpMul),
  };
}
