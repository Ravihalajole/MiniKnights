import Phaser from 'phaser';
import { WEAPONS, WEAPON_LIST, type WeaponDef } from '@shared';
import type { InputFrame } from '../input/InputRouter';

export interface Slot {
  id: string;
  ammo: number;
  reserve: number;
}

export interface LoadoutHooks {
  onSwap: (def: WeaponDef) => void;
  onReload: () => void;
}

const RESERVE = 999;

/** Two weapon slots, ammo, reload, swap and burst timing. */
export class Loadout {
  slots: [Slot, Slot];
  active = 0;
  cooldown = 0;
  reloadTimer = 0;
  reloadTotal = 0;
  swapTimer = 0;
  burstLeft = 0;
  burstTimer = 0;
  private hooks: LoadoutHooks;

  constructor(hooks: LoadoutHooks) {
    this.hooks = hooks;
    this.slots = [
      { id: 'pistol', ammo: WEAPONS['pistol']?.mag ?? 12, reserve: RESERVE },
      { id: 'wrench_shotgun', ammo: WEAPONS['wrench_shotgun']?.mag ?? 6, reserve: RESERVE },
    ];
  }

  get def(): WeaponDef {
    const slot = this.slots[this.active] ?? this.slots[0];
    return WEAPONS[slot.id] ?? (WEAPON_LIST[0] as WeaponDef);
  }

  get slot(): Slot {
    return this.slots[this.active] ?? this.slots[0];
  }

  tick(dt: number, input: InputFrame, scene: Phaser.Scene): void {
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.swapTimer = Math.max(0, this.swapTimer - dt);

    if (input.slotPressed !== null && input.slotPressed !== this.active) this.swapTo(input.slotPressed, scene);
    else if (input.swapPressed) this.swapTo(this.active === 0 ? 1 : 0, scene);
    else if (input.cycleWeaponPressed) this.cycleWeapon(scene);

    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) this.finishReload();
    }
    if (input.reloadPressed && this.reloadTimer <= 0) this.startReload();
  }

  startReload(): void {
    const def = this.def;
    if (this.reloadTimer > 0 || this.slot.ammo >= def.mag) return;
    this.reloadTotal = def.reloadTime;
    this.reloadTimer = def.reloadTime;
    this.burstLeft = 0;
    this.hooks.onReload();
  }

  private finishReload(): void {
    const def = this.def;
    this.slot.ammo = def.mag;
    this.slot.reserve = Math.max(0, this.slot.reserve - def.mag);
  }

  swapTo(slot: number, scene: Phaser.Scene): void {
    if (slot !== 0 && slot !== 1) return;
    this.active = slot;
    this.reloadTimer = 0;
    this.burstLeft = 0;
    this.cooldown = 0.25;
    this.swapTimer = 0.25;
    this.hooks.onSwap(this.def);
    scene.cameras.main.shake(40, 0.001);
  }

  cycleWeapon(scene: Phaser.Scene): void {
    const idx = WEAPON_LIST.findIndex((w) => w.id === this.slots[0].id);
    const next = WEAPON_LIST[(idx + 1) % WEAPON_LIST.length] as WeaponDef;
    this.slots[0] = { id: next.id, ammo: next.mag, reserve: RESERVE };
    this.active = 0;
    this.reloadTimer = 0;
    this.burstLeft = 0;
    this.hooks.onSwap(next);
    scene.cameras.main.shake(40, 0.001);
  }

  refill(): void {
    for (const slot of this.slots) {
      const def = WEAPONS[slot.id];
      if (def) slot.reserve = Math.max(slot.reserve, def.mag * 3);
    }
  }

  refillMagazines(): void {
    for (const slot of this.slots) {
      const def = WEAPONS[slot.id];
      if (def) slot.ammo = def.mag;
    }
  }
}
