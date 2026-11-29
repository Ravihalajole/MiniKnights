import type { ClassDef, ClassId } from './types';

export const CLASSES: Record<ClassId, ClassDef> = {
  knight: {
    id: 'knight',
    name: 'Knight',
    role: 'Frontline anchor',
    color: 0x4fa3ff,
    accent: 0xf7faff,
    speed: 150,
    maxHp: 140,
    passive: 'Brace: 15% damage reduction after standing still for 0.4 s',
    skill: 'Shield Bash: guard, then shove and damage nearby foes',
  },
  wizard: {
    id: 'wizard',
    name: 'Wizard',
    role: 'Burst and control',
    color: 0xb36bff,
    accent: 0x7fe3ff,
    speed: 145,
    maxHp: 100,
    passive: '+20% projectile range, spells pierce one extra target',
    skill: 'Blink: teleport toward aim and leave an arcane echo',
  },
  rogue: {
    id: 'rogue',
    name: 'Rogue',
    role: 'Flank and assassinate',
    color: 0x3be08c,
    accent: 0x151a24,
    speed: 170,
    maxHp: 105,
    passive: '+25% damage from behind, 0.6 s shorter dash cooldown',
    skill: 'Smoke Bomb: hide allies and speed them up inside the cloud',
  },
  engineer: {
    id: 'engineer',
    name: 'Engineer',
    role: 'Zone control',
    color: 0xffb13b,
    accent: 0x6b7a91,
    speed: 145,
    maxHp: 125,
    passive: '+1 ammo per pickup, 15% faster reload',
    skill: 'Sentry: deploy a turret that inherits your weapon',
  },
};

export const CLASS_LIST: ClassDef[] = Object.values(CLASSES);

export function isClassId(v: unknown): v is ClassId {
  return v === 'knight' || v === 'wizard' || v === 'rogue' || v === 'engineer';
}
