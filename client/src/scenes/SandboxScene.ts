import Phaser from 'phaser';
import {
  buildArena,
  getSkill,
  isArenaId,
  validateMap,
  type ArenaId,
  type SkillDef,
  type WeaponDef,
} from '@shared';
import { PARK_BG_URL, PARK_BG_W } from '../art/park';
import { PARK_PROPS_URL } from '../art/parkProps';
import { C } from '../art/palette';
import { playerKey } from '../art/sprites';
import { Sfx } from '../audio/sfx';
import { Ambient } from '../game/Ambient';
import { BR_HP_SCALE, BattleRoyale } from '../game/BattleRoyale';
import { CameraRig } from '../game/CameraRig';
import { Juice } from '../game/Juice';
import { Lighting } from '../game/Lighting';
import { Pickups } from '../game/Pickups';
import { Player } from '../game/Player';
import { Projectiles } from '../game/Projectiles';
import { World } from '../game/World';
import { InputRouter } from '../input/InputRouter';
import { qualityConfig } from '../quality';
import { loadProfile } from '../profile';
import type { PlayerHooks } from '../game/Player';
import type { InputFrame } from '../input/InputRouter';

/** PvP spawns sit in a lane against the top wall; let the camera rise to them. */
const ARENA_TOP_PAD = 52;

const PLAYER_ID = 1;

const IDLE_INPUT: InputFrame = {
  moveX: 0,
  moveY: 0,
  aimAngle: 0,
  aimActive: false,
  firing: false,
  dashPressed: false,
  swapPressed: false,
  reloadPressed: false,
  interactPressed: false,
  interact: false,
};

export class SandboxScene extends Phaser.Scene {
  skill = 0;
  arenaId: ArenaId = 'foundry';
  look = 0;
  player!: Player;
  world!: World;
  juice!: Juice;
  battle!: BattleRoyale;
  deaths = 0;
  destroyed = 0;
  startedAt = 0;
  private rig!: CameraRig;
  private lighting!: Lighting;
  private projectiles!: Projectiles;
  private pickups!: Pickups;
  private controls!: InputRouter;
  private ambient!: Ambient;
  private leaveGuard = false;

  constructor() {
    super('Sandbox');
  }

  init(data: { skill?: number; arenaId?: string }): void {
    this.skill = data.skill ?? loadProfile().skill;
    this.arenaId = isArenaId(data.arenaId) ? data.arenaId : 'foundry';
  }

  preload(): void {
    // Solo battle royale can run on the Park, so it needs the same baked
    // backdrop as PvP. Skip the image when the GPU cannot hold it; World draws
    // the procedural fallback instead.
    if (this.arenaId !== 'park') return;
    const renderer = this.game.renderer as { getMaxTextureSize?: () => number };
    const max = renderer.getMaxTextureSize?.() ?? 4096;
    if (max >= PARK_BG_W) {
      this.load.image('park_bg', PARK_BG_URL);
      this.load.image('park_props', PARK_PROPS_URL);
    } else console.warn(`[MK] park backdrop needs ${PARK_BG_W}px, GPU max is ${max}; using fallback`);
  }

  create(): void {
    this.look = loadProfile().look;
    this.deaths = 0;
    this.destroyed = 0;
    this.startedAt = this.time.now;
    this.leaveGuard = false;

    const map = buildArena(this.arenaId);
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
    // The Park is a bright daytime scene; a darkness overlay only dims it.
    this.lighting =
      map.id === 'park'
        ? new Lighting(this, map, qualityConfig().quality, 'rgba(8, 10, 16, 0)')
        : new Lighting(this, map, qualityConfig().quality);
    this.world = new World(this, map, this.juice, this.lighting, {
      onCrateBreak: (x, y) => {
        this.destroyed++;
        const roll = Math.random();
        const kind = roll < 0.45 ? 'ammo' : roll < 0.8 ? 'health' : 'gold';
        this.pickups.spawn(kind, x, y);
      },
      onExplosion: (x, y, radius, damage) => {
        this.destroyed++;
        this.battle?.damageArea(x, y, radius, damage);
      },
    });
    this.projectiles = new Projectiles(this, this.juice, {
      explode: (x, y, radius, damage) => {
        this.world.props.explode(x, y, radius, damage, -1);
      },
      onPlayerHit: (targetId, killed, ownerId) =>
        this.battle?.notePlayerHit(targetId, killed, ownerId),
      grapple: (x, y, angle) => {
        this.player.launch(angle);
        this.juice.ring(x, y, C.ice, 1);
        Sfx.play('grapple', { pitch: 1.1 });
      },
    });
    this.pickups = new Pickups(this);
    this.rig = new CameraRig(
      this,
      cam,
      map.width * map.tileSize,
      map.height * map.tileSize,
      ARENA_TOP_PAD,
    );
    this.controls = new InputRouter();

    const spawn = map.spawns[0] ?? { x: 112, y: 112 };
    const hooks: PlayerHooks = {
      onShot: (def, x, y, angles) => this.onShot(def, x, y, angles),
      onLaser: (def, x, y, angle) => this.onLaser(def, x, y, angle),
      onDash: (x, y, angle) => this.onDash(x, y, angle),
      onDamage: (amount, x, y) => {
        this.juice.flash(C.blood, 0.22, 90);
        void x;
        void y;
      },
      onDeath: () => {
        this.deaths++;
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
      spawn.x,
      spawn.y,
      hooks,
      this.juice,
      this.look,
      this.skill,
      { id: PLAYER_ID, respawns: false, hpScale: BR_HP_SCALE },
    );
    this.rig.snapTo(spawn.x, spawn.y);
    this.ambient = new Ambient(this, cam, qualityConfig().ambientParticles);

    this.pickups.spawn('health', spawn.x + 54, spawn.y + 10);
    this.pickups.spawn('ammo', spawn.x - 48, spawn.y + 22);
    this.pickups.spawn('gold', spawn.x + 8, spawn.y - 52);

    this.battle = new BattleRoyale({
      scene: this,
      world: this.world,
      juice: this.juice,
      projectiles: this.projectiles,
      player: this.player,
    });

    this.scene.launch('Hud');
    this.scene.bringToTop('Hud');

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.battle.destroy();
      this.lighting.destroy();
      this.world.destroy();
    });
    cam.fadeIn(260, 11, 14, 20);
    console.log(
      `[MK] battle royale ready — skill=${getSkill(this.skill).name} map=${map.name} knights=${this.battle.total}`,
    );
  }

  override update(time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.juice.update(dt);
    this.ambient.update(dt, time);
    if (this.juice.frozen) return;

    // Aim is manual here too: the pad heading is used verbatim and the last
    // facing is kept when the thumb lifts. Solo play teaches the same aim the
    // PvP match expects.
    const running = this.battle.result === 'playing';
    const input = running
      ? this.controls.read(this.player.body.x, this.player.body.y, this.cameras.main)
      : IDLE_INPUT;
    // During the opening countdown the knights may turn to face a rival but
    // may not walk, fire or use a skill.
    const live = running && this.battle.started;
    const frame = live
      ? input
      : { ...IDLE_INPUT, aimAngle: input.aimAngle, aimActive: input.aimActive };

    if (running) {
      this.player.update(dt, frame, this.world.canOccupy, this);
      this.battle.update(dt, time);
      if (live) {
        this.world.update(time, dt, this.player, frame.firing);
        this.battle.checkDeaths();
        this.projectiles.update(dt, this.world, this.world.props, this.battle.targets());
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
      }
    }

    this.rig.update(
      dt,
      this.player.body.x,
      this.player.body.y,
      this.player.body.vx,
      this.player.body.vy,
      this.player.aimAngle,
    );
    this.lighting.update(time, this.player.body.x, this.player.body.y, this.cameras.main);
  }

  private onShot(def: WeaponDef, x: number, y: number, angles: number[]): void {
    this.projectiles.fire(def, x, y, angles, PLAYER_ID);
    const angle = angles[0] ?? this.player.aimAngle;
    this.juice.muzzle(x, y, angle, def.glow, def.kind === 'pellet' ? 1.2 : 1);
    this.juice.casing(x, y, angle);
    // Firing stays visually loud through muzzle flash, casings and sound; the
    // camera stays fixed, and damage and explosions still flash and hit-stop.
    if (def.kind === 'arcane' || def.kind === 'grenade' || def.kind === 'flame' || def.kind === 'laser') {
      this.lighting.pulse(x, y, 90, def.glow, 150);
    }
  }

  private onLaser(def: WeaponDef, x: number, y: number, angle: number): void {
    this.projectiles.laser(
      def,
      x,
      y,
      angle,
      this.world,
      this.world.props,
      this.battle?.targets() ?? [],
      PLAYER_ID,
    );
  }

  private onDash(x: number, y: number, angle: number): void {
    // The dash cell no longer carries baked speed lines, so the burst is sold
    // with a short ghost trail stepped back along the dash direction.
    const flip = Math.cos(angle) < 0;
    const texture = playerKey('side', 'dash', 0, this.look);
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

  /** HUD REMATCH: rebuild the arena and a fresh set of rivals. */
  restartBattle(): void {
    if (this.leaveGuard) return;
    this.leaveGuard = true;
    this.scene.stop('Hud');
    this.scene.restart({ arenaId: this.arenaId });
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

  get skillDef(): SkillDef {
    return getSkill(this.skill);
  }
}
