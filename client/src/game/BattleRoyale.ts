import Phaser from 'phaser';
import {
  LAVA_DPS,
  LAVA_SLOW,
  PLAYER_RADIUS,
  POND_EDGE_COOLDOWN,
  POND_EDGE_DAMAGE,
  POND_EDGE_SLOW,
  SKILLS,
  SPIKE_DAMAGE,
  SPIKE_DOWN_TIME,
  SPIKE_UP_TIME,
  TILE_SIZE,
  Tile,
  WEAPONS,
  isChasmEdge,
} from '@shared';
import { playerKey } from '../art/sprites';
import { Sfx } from '../audio/sfx';
import { C } from '../art/palette';
import { Player, type PlayerHooks } from './Player';
import type { Juice } from './Juice';
import type { Projectiles, ProjectileTarget } from './Projectiles';
import type { World } from './World';
import { BotBrain } from './BotBrain';
import { randomBotName, randomLook } from './botLooks';

/** Player + seven rivals. Enough for a full rotation of duels on a phone. */
export const BOT_COUNT = 7;

/** Freeze the lobby for this long before anyone may move or fire. */
export const BR_INTRO_TIME = 3;

/**
 * Battle-royale armour. A duel at raw PvP HP lasts about a second, which turns
 * eight knights into a mosh pit; tripling HP gives each fight long enough to
 * strafe, reload and use cover, and still ends a match in about a minute.
 */
export const BR_HP_SCALE = 3;

export type BattleResult = 'playing' | 'victory' | 'defeat';

export interface Contender {
  id: number;
  name: string;
  player: Player;
  brain: BotBrain | null;
  alive: boolean;
  /** Final placement, 1 = winner; 0 while still alive. */
  place: number;
  kills: number;
  /** Per-contender environmental cooldowns. */
  lavaIn: number;
  spikeIn: number;
  padIn: number;
  pondIn: number;
}

interface BattleOptions {
  scene: Phaser.Scene;
  world: World;
  juice: Juice;
  projectiles: Projectiles;
  player: Player;
  rng?: () => number;
}

interface BotTag {
  name: Phaser.GameObjects.Text;
  bar: Phaser.GameObjects.Graphics;
}

function spawnAt(map: { spawns: readonly { x: number; y: number }[] }, index: number): { x: number; y: number } {
  return map.spawns[index] ?? { x: 112, y: 112 };
}

function walkableSpawnTile(map: World['map'], tx: number, ty: number): boolean {
  if (tx < 2 || ty < 2 || tx >= map.width - 2 || ty >= map.height - 2) return false;
  const t = map.tiles[ty * map.width + tx] ?? Tile.Wall;
  return t === Tile.Floor || t === Tile.Bush || t === Tile.Pad || t === Tile.Teleport;
}

/**
 * Spread every knight out before the first shot. The authored arena spawns
 * cover six bodies; extra bots get a random open tile that is not on top of
 * someone else or inside a crate.
 */
function planSpawns(
  world: World,
  human: { x: number; y: number },
  count: number,
  rng: () => number,
): { x: number; y: number }[] {
  const used: { x: number; y: number }[] = [human];
  const far = (x: number, y: number, min: number): boolean =>
    used.every((p) => Math.hypot(p.x - x, p.y - y) >= min);

  const authored = world.map.spawns
    .filter((p) => Math.hypot(p.x - human.x, p.y - human.y) > 180)
    .slice()
    .sort(() => rng() - 0.5);
  const out: { x: number; y: number }[] = [];
  for (const p of authored) {
    if (out.length >= count) break;
    if (!far(p.x, p.y, 120) || !world.canOccupy(p.x, p.y)) continue;
    out.push({ x: p.x, y: p.y });
    used.push(p);
  }

  for (let attempt = 0; attempt < 400 && out.length < count; attempt++) {
    const tx = 2 + Math.floor(rng() * (world.map.width - 4));
    const ty = 2 + Math.floor(rng() * (world.map.height - 4));
    if (!walkableSpawnTile(world.map, tx, ty)) continue;
    const x = tx * TILE_SIZE + TILE_SIZE / 2;
    const y = ty * TILE_SIZE + TILE_SIZE / 2;
    if (!far(x, y, 150) || !world.canOccupy(x, y)) continue;
    out.push({ x, y });
    used.push({ x, y });
  }

  // Last resort: relax the spacing rather than fail to field every bot.
  for (let attempt = 0; attempt < 400 && out.length < count; attempt++) {
    const tx = 2 + Math.floor(rng() * (world.map.width - 4));
    const ty = 2 + Math.floor(rng() * (world.map.height - 4));
    if (!walkableSpawnTile(world.map, tx, ty)) continue;
    const x = tx * TILE_SIZE + TILE_SIZE / 2;
    const y = ty * TILE_SIZE + TILE_SIZE / 2;
    if (!world.canOccupy(x, y)) continue;
    out.push({ x, y });
  }
  return out;
}

/**
 * Single-player battle royale: one human plus AI knights, all bound by the
 * same movement, weapons and hazards. Every bullet can hit every knight, so
 * bots genuinely fight each other; the last body standing wins.
 */
export class BattleRoyale {
  readonly contenders: Contender[] = [];
  readonly human: Contender;
  readonly total: number;
  aliveCount: number;
  result: BattleResult = 'playing';
  placement = 0;
  /** Seconds left on the pre-match countdown; 0 once the fight is live. */
  startIn = BR_INTRO_TIME;

  private readonly scene: Phaser.Scene;
  private readonly world: World;
  private readonly juice: Juice;
  private readonly projectiles: Projectiles;
  private readonly rng: () => number;
  private readonly tags = new Map<number, BotTag>();

  constructor(opts: BattleOptions) {
    this.scene = opts.scene;
    this.world = opts.world;
    this.juice = opts.juice;
    this.projectiles = opts.projectiles;
    this.rng = opts.rng ?? Math.random;

    this.human = {
      id: opts.player.id,
      name: 'YOU',
      player: opts.player,
      brain: null,
      alive: true,
      place: 0,
      kills: 0,
      lavaIn: 0,
      spikeIn: 0,
      padIn: 0,
      pondIn: 0,
    };
    this.contenders.push(this.human);
    this.total = BOT_COUNT + 1;
    this.aliveCount = this.total;

    const spawns = planSpawns(
      this.world,
      { x: opts.player.body.x, y: opts.player.body.y },
      BOT_COUNT,
      this.rng,
    );
    const names = new Set<string>();
    for (let i = 0; i < BOT_COUNT; i++) {
      const id = 2 + i;
      const spawn = spawns[i] ?? spawnAt(this.world.map, i);
      const look = randomLook(this.rng);
      const skill = Math.min(SKILLS.length - 1, Math.floor(this.rng() * SKILLS.length));
      const name = randomBotName(names, this.rng);
      names.add(name);

      const contender: Contender = {
        id,
        name,
        player: undefined as unknown as Player,
        brain: null,
        alive: true,
        place: 0,
        kills: 0,
        lavaIn: 0,
        spikeIn: 0,
        padIn: 0,
        pondIn: 0,
      };
      contender.player = new Player(
        this.scene,
        spawn.x,
        spawn.y,
        this.botHooks(id, look),
        this.juice,
        look,
        skill,
        { id, respawns: false, feedback: false, hpScale: BR_HP_SCALE },
      );
      // Everyone drops in on the same Rusty Pistol; better guns are not a
      // spawn advantage for either side.
      const pistol = WEAPONS['pistol'];
      if (pistol) {
        contender.player.loadout.slots[0].id = pistol.id;
        contender.player.loadout.slots[0].ammo = pistol.mag;
      }
      contender.brain = new BotBrain(this.world, contender.player, {
        id,
        rng: this.rng,
        threatNear: (x, y, owner) => this.projectiles.threatNear(x, y, 70, owner),
      });
      this.contenders.push(contender);
      this.makeTag(contender);
    }
  }

  /** Living targets for bullet and laser collision. */
  targets(): ProjectileTarget[] {
    const out: ProjectileTarget[] = [];
    for (const c of this.contenders) {
      if (c.alive && !c.player.dead) out.push({ id: c.id, player: c.player });
    }
    return out;
  }

  /** Living bot positions for the radar. */
  rivals(): { x: number; y: number }[] {
    return this.contenders
      .filter((c) => c.brain !== null && c.alive)
      .map((c) => ({ x: c.player.body.x, y: c.player.body.y }));
  }

  /** False during the opening countdown, when nobody may act. */
  get started(): boolean {
    return this.startIn <= 0;
  }

  update(dt: number, timeMs: number): void {
    if (this.startIn > 0) {
      this.startIn = Math.max(0, this.startIn - dt);
      this.updateTags();
      return;
    }
    if (this.result === 'playing') {
      const targets = this.targets();
      for (const c of this.contenders) {
        if (!c.brain || !c.alive || c.player.dead) continue;
        const frame = c.brain.update(dt, timeMs, targets);
        c.player.update(dt, frame, this.world.canOccupy, this.scene);
        this.applyHazards(c, dt, timeMs);
      }
      this.checkDeaths();
    }
    this.updateTags();
  }

  /** Called by projectile/laser hooks so kill counts are per knight. */
  notePlayerHit(targetId: number, killed: boolean, ownerId: number): void {
    void targetId;
    if (!killed) return;
    const owner = this.contenders.find((c) => c.id === ownerId);
    if (owner) owner.kills++;
  }

  /** Explosions (crates, barrels, grenades) hit every knight in the radius. */
  damageArea(x: number, y: number, radius: number, damage: number): void {
    for (const c of this.contenders) {
      if (!c.alive || c.player.dead) continue;
      const d = Math.hypot(c.player.body.x - x, c.player.body.y - y);
      const reach = radius + PLAYER_RADIUS;
      if (d >= reach) continue;
      const falloff = 1 - (d / reach) * 0.5;
      c.player.takeDamage(damage * falloff, x, y, false);
    }
    this.checkDeaths();
  }

  /** Public so the scene can settle eliminations after local hazards tick. */
  checkDeaths(): void {
    for (const c of this.contenders) {
      if (!c.alive || !c.player.dead) continue;
      c.alive = false;
      c.place = this.aliveCount;
      this.aliveCount--;
      if (c.brain) {
        this.juice.burst(c.player.body.x, c.player.body.y, 8, C.blood, 120, 0.5, 'fx_pixel', 1.6);
      }
      if (c === this.human) {
        this.finish('defeat', c.place);
      } else if (this.human.alive && this.aliveCount === 1) {
        this.human.place = 1;
        this.finish('victory', 1);
      }
    }
  }

  /** Result text for the HUD. */
  get humanKills(): number {
    return this.human.kills;
  }

  private finish(result: BattleResult, place: number): void {
    if (this.result !== 'playing') return;
    this.result = result;
    this.placement = place;
    Sfx.play(result === 'victory' ? 'round_stinger' : 'ui_error', {
      pitch: result === 'victory' ? 1.1 : 0.8,
    });
  }

  private applyHazards(c: Contender, dt: number, timeMs: number): void {
    const p = c.player;
    if (p.dead) return;
    const tile = this.world.tileAtWorld(p.body.x, p.body.y);
    c.lavaIn = Math.max(0, c.lavaIn - dt);
    c.spikeIn = Math.max(0, c.spikeIn - dt);
    c.padIn = Math.max(0, c.padIn - dt);
    c.pondIn = Math.max(0, c.pondIn - dt);
    p.envSlow = 1;

    if (tile === Tile.Lava) {
      p.envSlow = LAVA_SLOW;
      if (c.lavaIn <= 0) {
        c.lavaIn = 0.5;
        p.takeDamage(LAVA_DPS * 0.5, p.body.x, p.body.y - 20, true);
      }
    } else if (tile === Tile.Chasm) {
      const tx = Math.floor(p.body.x / TILE_SIZE);
      const ty = Math.floor(p.body.y / TILE_SIZE);
      const parkRim = this.world.map.id === 'park' && isChasmEdge(this.world.map, tx, ty);
      if (parkRim) {
        // The Park's pond rim is shallow: it slows and stings like it does for
        // the human, instead of killing a bot that clips one tile of it.
        p.envSlow = POND_EDGE_SLOW;
        if (c.pondIn <= 0) {
          c.pondIn = POND_EDGE_COOLDOWN;
          p.takeDamage(POND_EDGE_DAMAGE, p.body.x, p.body.y, true);
        }
      } else {
        p.takeDamage(999, p.body.x, p.body.y, true);
      }
    } else if (tile === Tile.Spike) {
      const tx = Math.floor(p.body.x / TILE_SIZE);
      const ty = Math.floor(p.body.y / TILE_SIZE);
      const offset = ((((tx + ty * this.world.map.width) % 20) + 20) % 20) / 10;
      const cycle = SPIKE_UP_TIME + SPIKE_DOWN_TIME;
      const phase = (((timeMs / 1000 + offset) % cycle) + cycle) % cycle;
      if (phase < SPIKE_UP_TIME && c.spikeIn <= 0) {
        c.spikeIn = 0.6;
        p.takeDamage(SPIKE_DAMAGE, p.body.x, p.body.y, false);
      }
    } else if (tile === Tile.Pad && c.padIn <= 0) {
      c.padIn = 0.4;
      const speed = Math.hypot(p.body.vx, p.body.vy);
      p.launch(speed > 20 ? Math.atan2(p.body.vy, p.body.vx) : p.aimAngle);
    }
  }

  private botHooks(id: number, look: number): PlayerHooks {
    return {
      onShot: (def, x, y, angles) => this.projectiles.fire(def, x, y, angles, id),
      onLaser: (def, x, y, angle) =>
        this.projectiles.laser(
          def,
          x,
          y,
          angle,
          this.world,
          this.world.props,
          this.targets(),
          id,
        ),
      onDash: (x, y, angle) => this.dashTrail(x, y, angle, look),
      onDamage: () => {},
      onDeath: () => {},
      onRespawn: () => {},
      onSwap: () => {},
      onReload: () => {},
    };
  }

  /** Same afterimage the human gets, tinted by that bot's own body. */
  private dashTrail(x: number, y: number, angle: number, look: number): void {
    const flip = Math.cos(angle) < 0;
    const texture = playerKey('side', 'dash', 0, look);
    for (let i = 0; i < 3; i++) {
      const back = 6 + i * 7;
      this.scene.time.delayedCall(i * 35, () =>
        this.juice.afterimage(
          texture,
          x - Math.cos(angle) * back,
          y - Math.sin(angle) * back,
          flip,
          0x7fe3ff,
        ),
      );
    }
  }

  private makeTag(c: Contender): void {
    const name = this.scene.add
      .text(c.player.body.x, c.player.body.y - 52, c.name, {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#e8eef8',
        stroke: '#0b0e14',
        strokeThickness: 2,
        resolution: 2,
      })
      .setOrigin(0.5, 1)
      .setDepth(6000)
      .setAlpha(0);
    const bar = this.scene.add.graphics().setDepth(5999).setVisible(false);
    this.tags.set(c.id, { name, bar });
  }

  private updateTags(): void {
    const cam = this.scene.cameras.main;
    for (const c of this.contenders) {
      if (!c.brain) continue;
      const tag = this.tags.get(c.id);
      if (!tag) continue;
      const p = c.player;
      const show = c.alive && !p.dead && cam.worldView.contains(p.body.x, p.body.y);
      tag.name.setVisible(show);
      tag.bar.setVisible(show);
      if (!show) continue;
      // Clear the tallest hats (about 31 px above the body centre).
      tag.name.setPosition(p.body.x, p.body.y - 52);
      const pct = Phaser.Math.Clamp(p.hp / p.maxHp, 0, 1);
      const g = tag.bar;
      const w = 30;
      g.clear();
      g.fillStyle(C.void, 0.8);
      g.fillRect(p.body.x - w / 2 - 1, p.body.y - 41, w + 2, 5);
      g.fillStyle(pct > 0.5 ? C.leaf : pct > 0.25 ? C.gold : C.blood, 1);
      g.fillRect(p.body.x - w / 2, p.body.y - 40, w * pct, 3);
    }
  }

  destroy(): void {
    for (const tag of this.tags.values()) {
      tag.name.destroy();
      tag.bar.destroy();
    }
    this.tags.clear();
  }
}
