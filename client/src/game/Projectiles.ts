import Phaser from 'phaser';
import {
  MAX_PROJECTILES,
  PLAYER_RADIUS,
  type ProjectileKind,
  type WeaponDef,
} from '@shared';
import { C } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { Sfx, weaponSfx } from '../audio/sfx';
import { fireLaser } from './Laser';
import type { Juice } from './Juice';
import type { PropSystem } from './Props';
import type { Player } from './Player';
import type { World } from './World';

export interface ProjectileTarget {
  id: number;
  player: Player;
}

export interface ProjectileHooks {
  explode: (x: number, y: number, radius: number, damage: number, source: string) => void;
  grapple: (x: number, y: number, angle: number) => void;
  /** Fired for every knight a bullet damages, for battle-royale kill credit. */
  onPlayerHit?: (targetId: number, killed: boolean, ownerId: number) => void;
}

/** Entity hits share `Shot.hit` with prop ids, so offset them out of that range. */
const PLAYER_HIT_KEY = 100_000;

interface Shot {
  active: boolean;
  img: Phaser.GameObjects.Image;
  def: WeaponDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  pierce: number;
  bounce: number;
  life: number;
  age: number;
  radius: number;
  hit: Set<number>;
  kind: ProjectileKind;
  owner: number;
}

const RADIUS: Record<ProjectileKind, number> = {
  bullet: 3,
  pellet: 3,
  arcane: 5,
  saw: 7,
  grenade: 6,
  laser: 2,
  flame: 8,
  grapple: 3,
};

function textureFor(kind: ProjectileKind): string {
  switch (kind) {
    case 'arcane':
      return 'fx_dot';
    case 'saw':
      return 'fx_dot';
    case 'grenade':
      return 'fx_dot';
    case 'flame':
      return 'fx_smoke';
    case 'grapple':
      return 'fx_spark';
    default:
      return 'fx_bullet';
  }
}

export class Projectiles {
  private scene: Phaser.Scene;
  private shots: Shot[] = [];
  private juice: Juice;
  private hooks: ProjectileHooks;

  constructor(scene: Phaser.Scene, juice: Juice, hooks: ProjectileHooks) {
    this.scene = scene;
    this.juice = juice;
    this.hooks = hooks;
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const img = scene.add.image(0, 0, 'fx_bullet').setScale(ART_INV).setVisible(false).setDepth(22);
      this.shots.push({
        active: false,
        img,
        def: {} as WeaponDef,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        damage: 0,
        pierce: 0,
        bounce: 0,
        life: 0,
        age: 0,
        radius: 3,
        hit: new Set<number>(),
        kind: 'bullet',
        owner: 0,
      });
    }
  }

  get liveCount(): number {
    let n = 0;
    for (const s of this.shots) if (s.active) n++;
    return n;
  }

  fire(def: WeaponDef, x: number, y: number, angles: number[], owner = 0): void {
    for (const angle of angles) this.spawn(def, x, y, angle, owner);
    Sfx.play(weaponSfx(def.id), {
      pan: 0,
      pitch: 0.94 + Math.random() * 0.12,
      volume: def.kind === 'pellet' ? 1 : 0.9,
    });
  }

  private spawn(def: WeaponDef, x: number, y: number, angle: number, owner: number): void {
    const shot = this.shots.find((s) => !s.active);
    if (!shot) return;
    shot.active = true;
    shot.owner = owner;
    shot.def = def;
    shot.kind = def.kind;
    shot.x = x;
    shot.y = y;
    shot.vx = Math.cos(angle) * def.projectileSpeed;
    shot.vy = Math.sin(angle) * def.projectileSpeed;
    shot.damage = def.damage;
    shot.pierce = def.pierce ?? 0;
    shot.bounce = def.bounce ?? 0;
    shot.life = Math.min(2.2, def.range / def.projectileSpeed + 0.05);
    shot.age = 0;
    shot.radius = RADIUS[def.kind];
    shot.hit.clear();
    const scale =
      def.kind === 'saw' ? 1.5 : def.kind === 'grenade' ? 1.2 : def.kind === 'flame' ? 1.1 : 1;
    shot.img
      .setTexture(textureFor(def.kind))
      .setPosition(x, y)
      .setTint(def.kind === 'saw' ? C.silver : def.color)
      .setRotation(angle)
      .setScale(scale * ART_INV)
      .setAlpha(1)
      .setBlendMode(def.kind === 'flame' ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL)
      .setVisible(true);
  }

  update(
    dt: number,
    world: World,
    props: PropSystem,
    targets: readonly ProjectileTarget[] = [],
  ): void {
    for (const s of this.shots) {
      if (!s.active) continue;
      s.life -= dt;
      s.age += dt;
      if (s.life <= 0) {
        this.expire(s, world);
        continue;
      }

      if (s.def.homing && (s.kind === 'arcane' || s.kind === 'grenade')) {
        this.steer(s, props, dt);
      }
      if (s.kind === 'flame') {
        s.vx *= 1 - 2.2 * dt;
        s.vy *= 1 - 2.2 * dt;
        if (Math.random() < 0.6) {
          this.juice.burst(s.x, s.y, 1, C.ember, 30, 0.35, 'fx_smoke', 1.2);
        }
      }
      if (s.kind === 'arcane' && Math.random() < 0.3) {
        this.juice.burst(s.x, s.y, 1, C.arcane, 26, 0.25, 'fx_dot', 0.9);
      }
      if (s.kind === 'grenade') s.img.rotation += 9 * dt;
      if (s.kind === 'saw') s.img.rotation += 22 * dt;

      const speed = Math.hypot(s.vx, s.vy);
      const steps = Math.max(1, Math.ceil((speed * dt) / 6));
      const stepDt = dt / steps;
      let dead = false;
      for (let i = 0; i < steps && !dead; i++) {
        s.x += s.vx * stepDt;
        s.y += s.vy * stepDt;
        s.img.setPosition(s.x, s.y);

        const propId = props.hitTest(s.x, s.y, s.radius);
        if (propId !== null && !s.hit.has(propId)) {
          s.hit.add(propId);
          if (s.kind === 'grapple') {
            this.hooks.grapple(s.x, s.y, Math.atan2(s.vy, s.vx));
            this.juice.ring(s.x, s.y, C.ice, 0.8);
            dead = true;
            break;
          }
          if (s.kind === 'grenade') {
            this.hooks.explode(s.x, s.y, s.def.explodeRadius ?? 70, s.damage, 'player');
            dead = true;
            break;
          }
          props.damage(propId, s.damage, s.x, s.y);
          this.juice.hitStop(s.damage >= 25 ? 30 : 12);
          if (s.pierce <= 0) {
            this.juice.burst(s.x, s.y, 4, s.def.color, 130, 0.25, 'fx_spark', 2);
            dead = true;
            break;
          }
          s.pierce--;
        }

        const duck = world.duckAt(s.x, s.y, s.radius);
        if (duck !== null && !s.hit.has(9000 + duck)) {
          s.hit.add(9000 + duck);
          world.damageDuck(duck, s.damage, s.x, s.y);
          this.juice.hitStop(s.damage >= 20 ? 26 : 10);
          if (s.pierce <= 0) {
            this.juice.burst(s.x, s.y, 4, s.def.color, 120, 0.25, 'fx_spark', 1.8);
            dead = true;
            break;
          }
          s.pierce--;
        }

        // Knights are checked after props and ducks (so cover still works) but
        // before walls, so a body standing against stone can be hit.
        for (const target of targets) {
          if (target.player.dead || target.id === s.owner) continue;
          const key = PLAYER_HIT_KEY + target.id;
          if (s.hit.has(key)) continue;
          if (
            Math.hypot(s.x - target.player.body.x, s.y - target.player.body.y) >
            PLAYER_RADIUS + s.radius
          ) {
            continue;
          }
          s.hit.add(key);
          if (s.kind === 'grenade') {
            this.hooks.explode(s.x, s.y, s.def.explodeRadius ?? 70, s.damage, 'player');
            dead = true;
            break;
          }
          const killed = target.player.takeDamage(s.damage, s.x, s.y);
          this.hooks.onPlayerHit?.(target.id, killed, s.owner);
          this.juice.hitStop(s.damage >= 25 ? 28 : 10);
          this.juice.burst(s.x, s.y, 4, s.def.color, 130, 0.25, 'fx_spark', 2);
          if (s.pierce <= 0) {
            dead = true;
            break;
          }
          s.pierce--;
        }
        if (dead) break;

        if (world.isSolidAt(s.x, s.y)) {
          if (s.kind === 'grenade') {
            this.hooks.explode(s.x, s.y, s.def.explodeRadius ?? 70, s.damage, 'player');
            dead = true;
            break;
          }
          if (s.kind === 'grapple') {
            this.hooks.grapple(s.x, s.y, Math.atan2(s.vy, s.vx));
            dead = true;
            break;
          }
          if (s.bounce > 0) {
            s.bounce--;
            this.bounceOff(s, world);
            this.juice.burst(s.x, s.y, 3, C.silver, 90, 0.2, 'fx_spark', 1.6);
          } else {
            this.juice.burst(s.x, s.y, 4, s.def.color, 110, 0.22, 'fx_spark', 1.8);
            dead = true;
            break;
          }
        }
      }

      if (dead) {
        s.active = false;
        s.img.setVisible(false);
      }
    }
  }

  private steer(s: Shot, props: PropSystem, dt: number): void {
    const best = props.nearest(s.x, s.y, 260);
    if (!best) return;
    const want = Math.atan2(best.y - s.y, best.x - s.x);
    const cur = Math.atan2(s.vy, s.vx);
    const diff = ((want - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    const turn = Math.max(-1, Math.min(1, diff * 8)) * (s.def.homing ?? 0) * dt;
    const speed = Math.hypot(s.vx, s.vy);
    const next = cur + turn;
    s.vx = Math.cos(next) * speed;
    s.vy = Math.sin(next) * speed;
  }

  private bounceOff(s: Shot, world: World): void {
    const probe = 3;
    const hitX = world.isSolidAt(s.x + Math.sign(s.vx) * probe, s.y);
    const hitY = world.isSolidAt(s.x, s.y + Math.sign(s.vy) * probe);
    if (hitX) {
      s.vx = -s.vx;
      s.x += Math.sign(s.vx) * 4;
    }
    if (hitY) {
      s.vy = -s.vy;
      s.y += Math.sign(s.vy) * 4;
    }
    if (!hitX && !hitY) {
      s.vx = -s.vx;
      s.vy = -s.vy;
    }
    s.img.setPosition(s.x, s.y);
  }

  private expire(s: Shot, world: World): void {
    s.active = false;
    s.img.setVisible(false);
    if (s.kind === 'grenade') {
      this.hooks.explode(s.x, s.y, s.def.explodeRadius ?? 70, s.damage, 'player');
      return;
    }
    if (s.kind === 'flame') return;
    this.juice.burst(s.x, s.y, 2, s.def.color, 60, 0.2, 'fx_spark', 1.4);
    void world;
  }

  /** Instant hitscan beam: visual line plus damage along the ray. */
  laser(
    def: WeaponDef,
    x: number,
    y: number,
    angle: number,
    world: World,
    props: PropSystem,
    targets: readonly ProjectileTarget[] = [],
    owner = 0,
  ): void {
    fireLaser(this.scene, this.juice, def, x, y, angle, world, props, targets, owner, (targetId, killed) =>
      this.hooks.onPlayerHit?.(targetId, killed, owner),
    );
  }

  /** True when a live shot is about to cross `x,y`; bots use it to dodge. */
  threatNear(x: number, y: number, radius: number, ignoreOwner = -1): boolean {
    for (const s of this.shots) {
      if (!s.active || s.owner === ignoreOwner) continue;
      const dx = x - s.x;
      const dy = y - s.y;
      if (Math.hypot(dx, dy) > radius) continue;
      if (s.vx * dx + s.vy * dy > 0) return true;
    }
    return false;
  }

  clear(): void {
    for (const s of this.shots) {
      s.active = false;
      s.img.setVisible(false);
    }
  }
}
