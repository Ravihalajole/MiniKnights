import Phaser from 'phaser';
import {
  AUTO_AIM_CONE,
  AUTO_AIM_RANGE,
  AUTO_AIM_STICKY_MS,
  CLASSES,
  PLAYER_RADIUS,
  buildFoundry,
  isClassId,
  validateMap,
  type ClassId,
  type WeaponDef,
} from '@shared';
import { C } from '../art/palette';
import { Sfx } from '../audio/sfx';
import { Ambient } from '../game/Ambient';
import { CameraRig } from '../game/CameraRig';
import { Juice } from '../game/Juice';
import { Lighting } from '../game/Lighting';
import { Pickups } from '../game/Pickups';
import { Player } from '../game/Player';
import { Projectiles } from '../game/Projectiles';
import { World } from '../game/World';
import { InputRouter } from '../input/InputRouter';
import { qualityConfig } from '../quality';
import { loadSettings, saveSettings } from '../settings';
import { loadProfile } from '../profile';
import type { PlayerHooks } from '../game/Player';

export class SandboxScene extends Phaser.Scene {
  classId: ClassId = 'knight';
  player!: Player;
  world!: World;
  juice!: Juice;
  deaths = 0;
  destroyed = 0;
  startedAt = 0;
  private rig!: CameraRig;
  private lighting!: Lighting;
  private projectiles!: Projectiles;
  private pickups!: Pickups;
  private controls!: InputRouter;
  private ambient!: Ambient;
  private autoTarget: { x: number; y: number } | null = null;
  private autoUntil = 0;
  private leaveGuard = false;

  constructor() {
    super('Sandbox');
  }

  create(data: { classId?: string }): void {
    const stored = this.registry.get('classId') as string | undefined;
    const picked = data.classId ?? stored ?? loadSettings().classId;
    this.classId = isClassId(picked) ? picked : 'knight';
    this.deaths = 0;
    this.destroyed = 0;
    this.startedAt = this.time.now;
    this.leaveGuard = false;

    const map = buildFoundry();
    const check = validateMap(map);
    if (!check.ok) {
      console.error('[MK] map validation failed', check.errors);
      this.add
        .text(40, 40, `MAP INVALID\n${check.errors.join('\n')}`, {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#e0445c',
        })
        .setWordWrapWidth(880);
      return;
    }

    const cam = this.cameras.main;
    this.cameras.main.setBackgroundColor(C.void);
    this.juice = new Juice(this, cam);
    this.lighting = new Lighting(this, map, qualityConfig().quality);
    this.world = new World(this, map, this.juice, this.lighting, {
      onCrateBreak: (x, y) => {
        this.destroyed++;
        const roll = Math.random();
        const kind = roll < 0.45 ? 'ammo' : roll < 0.8 ? 'health' : 'gold';
        this.pickups.spawn(kind, x, y);
      },
      onExplosion: (x, y, radius, damage) => {
        this.destroyed++;
        const d = Math.hypot(this.player.body.x - x, this.player.body.y - y);
        if (d < radius + PLAYER_RADIUS) {
          const falloff = 1 - (d / (radius + PLAYER_RADIUS)) * 0.5;
          this.player.takeDamage(damage * falloff, x, y, false);
        }
      },
    });
    this.projectiles = new Projectiles(this, this.juice, {
      explode: (x, y, radius, damage) => {
        this.world.props.explode(x, y, radius, damage, -1);
      },
      grapple: (x, y, angle) => {
        this.player.launch(angle);
        this.juice.ring(x, y, C.ice, 1);
        Sfx.play('grapple', { pitch: 1.1 });
      },
    });
    this.pickups = new Pickups(this);
    this.rig = new CameraRig(this, cam, map.width * map.tileSize, map.height * map.tileSize);
    this.controls = new InputRouter(this);

    const spawn = map.spawns[0] ?? { x: 112, y: 112 };
    const hooks: PlayerHooks = {
      onShot: (def, x, y, angles) => this.onShot(def, x, y, angles),
      onLaser: (def, x, y, angle) => this.onLaser(def, x, y, angle),
      onDash: (x, y, angle) => this.onDash(x, y, angle),
      onDamage: (amount, x, y) => {
        this.juice.shake(3 + Math.min(6, amount * 0.2));
        this.juice.flash(C.blood, 0.22, 90);
        void x;
        void y;
      },
      onDeath: () => {
        this.deaths++;
        this.juice.shake(12);
        this.juice.flash(C.blood, 0.4, 140);
        this.rig.punch(0.08);
        Sfx.play('crit_kill', { pitch: 0.8 });
      },
      onRespawn: () => {
        this.rig.snapTo(this.player.body.x, this.player.body.y);
        this.juice.ring(this.player.body.x, this.player.body.y, C.ice, 1.2);
      },
      onSwap: () => Sfx.play('ui_click', { pitch: 1.1 }),
      onReload: () => Sfx.play('reload', { pitch: 1 }),
    };
    this.player = new Player(
      this,
      this.classId,
      spawn.x,
      spawn.y,
      hooks,
      this.juice,
      loadSettings().autoFire,
      loadProfile().look,
    );
    this.rig.snapTo(spawn.x, spawn.y);
    this.ambient = new Ambient(this, cam, qualityConfig().ambientParticles);

    this.pickups.spawn('health', spawn.x + 54, spawn.y + 10);
    this.pickups.spawn('ammo', spawn.x - 48, spawn.y + 22);
    this.pickups.spawn('gold', spawn.x + 8, spawn.y - 52);

    this.scene.launch('Hud');
    this.scene.bringToTop('Hud');

    const kb = this.input.keyboard;
    if (kb) {
      kb.on('keydown-ESC', () => this.leave());
      kb.on('keydown-M', () => {
        const next = !loadSettings().muted;
        saveSettings({ muted: next });
        Sfx.setMuted(next);
        Sfx.play('ui_click');
      });
    }
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.lighting.destroy();
      this.world.destroy();
    });
    cam.fadeIn(260, 11, 14, 20);
    console.log(`[MK] sandbox ready — class=${this.classId} map=${map.name} props=${map.props.length}`);
  }

  override update(time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.juice.update(dt);
    this.ambient.update(dt, time);
    if (this.juice.frozen) return;

    const frame = this.controls.read(this.player.body.x, this.player.body.y, this.cameras.main);
    if (!frame.aimActive) {
      const now = this.time.now;
      if (this.autoTarget && now < this.autoUntil) {
        frame.aimAngle = Math.atan2(
          this.autoTarget.y - this.player.body.y,
          this.autoTarget.x - this.player.body.x,
        );
      } else {
        const target = this.world.props.findTarget(
          this.player.body.x,
          this.player.body.y,
          AUTO_AIM_RANGE,
          this.player.aimAngle,
          AUTO_AIM_CONE,
        );
        if (target) {
          this.autoTarget = target;
          this.autoUntil = now + AUTO_AIM_STICKY_MS;
          frame.aimAngle = Math.atan2(
            target.y - this.player.body.y,
            target.x - this.player.body.x,
          );
        } else {
          this.autoTarget = null;
        }
      }
    }

    this.player.update(dt, frame, this.world.canOccupy, this);
    this.world.update(time, dt, this.player, frame.firing);
    this.projectiles.update(dt, this.world, this.world.props, this.player);
    this.pickups.update(dt, this.player, this.juice);

    if (frame.interactPressed && !this.player.dead) {
      const got = this.pickups.collectNearest(
        this.player.body.x,
        this.player.body.y,
        this.player,
        this.juice,
      );
      if (!got) Sfx.play('ui_error', { volume: 0.4 });
    }

    this.rig.update(
      dt,
      this.player.body.x,
      this.player.body.y,
      this.player.body.vx,
      this.player.body.vy,
      this.player.aimAngle,
      frame.aimLook,
    );
    this.lighting.update(time, this.player.body.x, this.player.body.y);
  }

  private onShot(def: WeaponDef, x: number, y: number, angles: number[]): void {
    this.projectiles.fire(def, x, y, angles);
    const angle = angles[0] ?? this.player.aimAngle;
    this.juice.muzzle(x, y, angle, def.glow, def.kind === 'pellet' ? 1.2 : 1);
    this.juice.casing(x, y, angle);
    // Firing stays visually loud through muzzle flash, casings and sound, but
    // never moves the camera. Damage and explosions still shake.
    if (def.kind === 'arcane' || def.kind === 'grenade' || def.kind === 'flame' || def.kind === 'laser') {
      this.lighting.pulse(x, y, 90, def.glow, 150);
    }
  }

  private onLaser(def: WeaponDef, x: number, y: number, angle: number): void {
    this.projectiles.laser(def, x, y, angle, this.world, this.world.props);
  }

  private onDash(x: number, y: number, angle: number): void {
    // The dash cell no longer carries baked speed lines, so the burst is sold
    // with a short ghost trail stepped back along the dash direction.
    const flip = Math.cos(angle) < 0;
    const texture = `p_${this.classId}_side_dash_0`;
    for (let i = 0; i < 3; i++) {
      const back = 6 + i * 7;
      this.time.delayedCall(i * 35, () =>
        this.juice.afterimage(
          texture,
          x - Math.cos(angle) * back,
          y - Math.sin(angle) * back,
          flip,
          0x7fe3ff,
        ),
      );
    }
    this.juice.dust(x, y, 6);
    Sfx.play('dash', { pan: 0, pitch: 0.95 + Math.random() * 0.1 });
  }

  get projectileCount(): number {
    return this.projectiles.liveCount;
  }

  exitToMenu(): void {
    this.leave();
  }

  handleBack(): boolean {
    this.leave();
    return true;
  }

  private leave(): void {
    if (this.leaveGuard) return;
    this.leaveGuard = true;
    this.scene.stop('Hud');
    this.cameras.main.fadeOut(140, 11, 14, 20);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('Menu');
    });
  }

  get classDef(): (typeof CLASSES)[ClassId] {
    return CLASSES[this.classId];
  }
}
