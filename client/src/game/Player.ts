import Phaser from 'phaser';
import {
  DASH_COOLDOWN,
  DASH_TIME,
  makeBody,
  skillStats,
  stepBody,
  type BodyState,
  type WeaponDef,
} from '@shared';
import type { InputFrame } from '../input/InputRouter';
import { buzz } from '../haptics';
import type { Juice } from './Juice';
import { Loadout, type Slot } from './Loadout';
import { PlayerView } from './PlayerView';

export interface PlayerOptions {
  /** Stable id used by battle-royale bullets and scoring. */
  id?: number;
  /** Battle-royale contenders stay down; the old sandbox respawned. */
  respawns?: boolean;
  /** Bots must not vibrate the human's phone. */
  feedback?: boolean;
  /** Battle-royale armour: scales max HP (and healing) for a longer fight. */
  hpScale?: number;
}

export interface PlayerHooks {
  onShot: (def: WeaponDef, x: number, y: number, angles: number[]) => void;
  onLaser: (def: WeaponDef, x: number, y: number, angle: number) => void;
  onDash: (x: number, y: number, angle: number) => void;
  onDamage: (amount: number, x: number, y: number) => void;
  onDeath: () => void;
  onRespawn: () => void;
  onSwap: (def: WeaponDef) => void;
  onReload: () => void;
}

export class Player {
  readonly id: number;
  readonly look: number;
  readonly skill: number;
  readonly respawns: boolean;
  readonly feedback: boolean;
  readonly hpScale: number;
  readonly body: BodyState;
  readonly spawn: Phaser.Math.Vector2;
  readonly loadout: Loadout;
  readonly view: PlayerView;
  hp: number;
  maxHp: number;
  dead = false;
  hidden = false;
  envSlow = 1;
  aimAngle = 0;
  recoil = 0;
  dashCdMax = DASH_COOLDOWN;
  private respawnTimer = 0;
  private hooks: PlayerHooks;
  private juice: Juice;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    hooks: PlayerHooks,
    juice: Juice,
    look = 0,
    skill = 0,
    opts: PlayerOptions = {},
  ) {
    this.id = opts.id ?? 0;
    this.look = look;
    this.skill = skill;
    this.respawns = opts.respawns ?? true;
    this.feedback = opts.feedback ?? true;
    this.hpScale = opts.hpScale ?? 1;
    this.spawn = new Phaser.Math.Vector2(x, y);
    this.body = makeBody(x, y);
    this.hooks = hooks;
    this.juice = juice;
    this.maxHp = Math.round(skillStats(skill).maxHp * this.hpScale);
    this.hp = this.maxHp;
    this.loadout = new Loadout({ onSwap: hooks.onSwap, onReload: hooks.onReload });
    this.view = new PlayerView(scene, x, y, look);
  }

  get def(): WeaponDef {
    return this.loadout.def;
  }

  get slot(): Slot {
    return this.loadout.slot;
  }

  get slots(): [Slot, Slot] {
    return this.loadout.slots;
  }

  get active(): number {
    return this.loadout.active;
  }

  get cooldown(): number {
    return this.loadout.cooldown;
  }

  get reloadTimer(): number {
    return this.loadout.reloadTimer;
  }

  get reloadTotal(): number {
    return this.loadout.reloadTotal;
  }

  get isDashing(): boolean {
    return this.body.dashTime > 0;
  }

  get isInvulnerable(): boolean {
    return this.body.iframe > 0;
  }

  update(
    dt: number,
    input: InputFrame,
    canOccupy: (x: number, y: number) => boolean,
    scene: Phaser.Scene,
  ): void {
    if (this.dead) {
      if (!this.respawns) return;
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) this.respawn();
      return;
    }

    this.loadout.tick(dt, input, scene);
    this.recoil = Math.max(0, this.recoil - dt * 8);

    const def = this.def;
    const speed = skillStats(this.skill).speed * (input.firing ? (def.moveMul ?? 1) : 1) * this.envSlow;
    const moved = stepBody(
      this.body,
      { mx: input.moveX, my: input.moveY, dash: input.dashPressed },
      dt,
      speed,
      canOccupy,
    );
    if (moved.dashStarted) {
      this.hooks.onDash(this.body.x, this.body.y, this.aimAngle);
      this.juice.dust(this.body.x, this.body.y, 5);
      if (this.feedback) buzz(12, 120);
    }

    this.aimAngle = input.aimAngle;
    if (input.firing) this.tryFire();
    if (this.loadout.burstLeft > 0) {
      this.loadout.burstTimer -= dt;
      if (this.loadout.burstTimer <= 0) {
        this.fireOnce();
        this.loadout.burstLeft--;
        this.loadout.burstTimer = this.def.burstDelay ?? 0.06;
      }
    }

    this.view.update(dt, this);
  }

  private tryFire(): void {
    const L = this.loadout;
    if (L.reloadTimer > 0 || L.swapTimer > 0) return;
    if (L.cooldown > 0 || L.burstLeft > 0) return;
    const def = L.def;
    if (L.slot.ammo <= 0) {
      L.startReload();
      return;
    }
    L.slot.ammo--;
    L.cooldown = 1 / def.fireRate;
    this.recoil = 1;
    if (this.feedback) buzz(7);
    this.fireOnce();
    if (def.burst && def.burst > 1) {
      L.burstLeft = def.burst - 1;
      L.burstTimer = def.burstDelay ?? 0.06;
    }
    if (L.slot.ammo <= 0) L.startReload();
  }

  private fireOnce(): void {
    const def = this.def;
    const muzzleDist = 22;
    const mx = this.body.x + Math.cos(this.aimAngle) * muzzleDist;
    const my = this.body.y + Math.sin(this.aimAngle) * muzzleDist;
    const spread = (def.spread * Math.PI) / 180;
    const angles: number[] = [];
    if (def.pellets > 1) {
      for (let i = 0; i < def.pellets; i++) {
        const t = i / (def.pellets - 1) - 0.5;
        angles.push(this.aimAngle + t * spread + (Math.random() - 0.5) * spread * 0.25);
      }
    } else {
      angles.push(this.aimAngle + (Math.random() - 0.5) * spread);
    }

    if (def.kind === 'laser') this.hooks.onLaser(def, mx, my, this.aimAngle);
    else this.hooks.onShot(def, mx, my, angles);
  }

  takeDamage(amount: number, sourceX: number, sourceY: number, ignoreIframes = false): boolean {
    if (this.dead) return false;
    if (!ignoreIframes && this.body.iframe > 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    if (this.feedback) buzz(18, 90);
    this.juice.damageNumber(this.body.x, this.body.y - 8, amount, 0xe0445c);
    this.hooks.onDamage(amount, sourceX, sourceY);
    this.view.flash();
    if (this.hp <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  heal(amount: number): void {
    const gain = Math.round(amount * this.hpScale);
    this.hp = Math.min(this.maxHp, this.hp + gain);
    this.juice.damageNumber(this.body.x, this.body.y - 10, gain, 0x3be08c);
  }

  refillAmmo(): void {
    this.loadout.refill();
  }

  launch(angle: number): void {
    this.body.dashDirX = Math.cos(angle);
    this.body.dashDirY = Math.sin(angle);
    this.body.dashTime = DASH_TIME;
    this.body.iframe = 0.18;
    this.juice.dust(this.body.x, this.body.y, 6);
  }

  teleportTo(x: number, y: number): void {
    this.body.x = x;
    this.body.y = y;
    this.body.vx = 0;
    this.body.vy = 0;
    this.juice.burst(x, y, 12, 0xb36bff, 160, 0.4, 'fx_spark', 2);
    this.juice.ring(x, y, 0xb36bff, 1);
  }

  private die(): void {
    this.dead = true;
    this.hp = 0;
    this.respawnTimer = this.respawns ? 1.4 : 0;
    this.view.setVisible(false);
    this.juice.burst(this.body.x, this.body.y, 14, 0xe0445c, 220, 0.5, 'fx_spark', 2);
    this.juice.ring(this.body.x, this.body.y, 0xe0445c, 1);
    this.hooks.onDeath();
  }

  private respawn(): void {
    this.dead = false;
    this.hp = this.maxHp;
    this.body.x = this.spawn.x;
    this.body.y = this.spawn.y;
    this.body.vx = 0;
    this.body.vy = 0;
    this.body.dashTime = 0;
    this.body.dashCd = 0;
    this.body.iframe = 1;
    this.loadout.refillMagazines();
    this.view.setVisible(true);
    this.juice.ring(this.body.x, this.body.y, 0x7fe3ff, 1.2);
    this.hooks.onRespawn();
  }
}
