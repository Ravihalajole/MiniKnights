import type { DungeonCollision, DungeonFloor, EnemyType, Ev, Rng, WeaponDef } from '@shared';
import type { PlayerEnt } from '../state';

export interface Enemy {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  aim: number;
  state: number;
  cd: number;
  hitCd: number;
  phase: number;
  spawnAt: number;
  slowUntil: number;
  burnUntil: number;
  burnTick: number;
  stunUntil: number;
  facing: number;
  minion: boolean;
  dead: boolean;
}

export interface Bullet {
  id: number;
  owner: number;
  hostile: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  damage: number;
  radius: number;
  pierce: number;
  hit: Set<number>;
  weaponId: string;
}

export interface Pickup {
  id: number;
  kind: number;
  x: number;
  y: number;
  amount: number;
  weaponId?: string;
}

export interface Boss {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  phase: number;
  state: number;
  aim: number;
  cd: number;
  slamAt: number;
  slamX: number;
  slamY: number;
  slamCount: number;
  laserAt: number;
  laserAngle: number;
  laserT: number;
  summonAt: number;
  throwAt: number;
  lavaAt: number;
  ventAt: number;
  ventTiles: number[];
  coreUntil: number;
  shieldUntil: number;
  exposed: number[];
  broken: number;
  introAt: number;
  deadAt: number;
  addAt: number;
  laserHits: Map<number, number>;
  lavaHits: Map<number, number>;
}

export interface RoomRun {
  cleared: boolean;
  active: boolean;
  wave: number;
  waves: number;
  nextWaveAt: number;
  spawns: { type: EnemyType; x: number; y: number; at: number }[];
}

export interface CoopWorld {
  readonly time: number;
  readonly floor: DungeonFloor;
  readonly collision: DungeonCollision;
  readonly players: PlayerEnt[];
  readonly enemies: Enemy[];
  readonly bullets: Bullet[];
  readonly pickups: Pickup[];
  readonly events: Ev[];
  readonly rng: Rng;
  nextId(): number;
  nearestPlayer(x: number, y: number, maxDist?: number): PlayerEnt | null;
  roomAt(x: number, y: number): number | null;
  dropLoot(e: Enemy): void;
  collectPickup(p: PlayerEnt, pickup: Pickup): void;
  addGold(amount: number): void;
  addEnemy(type: EnemyType, x: number, y: number, opts?: { minion?: boolean; hpMul?: number }): Enemy;
  damagePlayer(p: PlayerEnt, amount: number, x: number, y: number, sourceId: number): void;
  damageEnemy(e: Enemy, amount: number, sx: number, sy: number, sourceId: number): void;
  enemyShoot(e: Enemy, angle: number, speed: number, damage: number, radius?: number): void;
  /** Boss module writes this back so CoopMatch can lock the arena. */
  boss: Boss | null;
  bossRoom: number;
  bossPillars: Map<number, { hp: number; maxHp: number }>;
  bossShoot(x: number, y: number, angle: number, speed: number, damage: number, radius: number): void;
  addBossAdd(type: EnemyType, x: number, y: number): void;
}

export interface ChestState {
  propId: number;
  roomId: number;
  opened: boolean;
  pending: number | null;
  choices: WeaponDef[];
}

export interface ChoiceState {
  kind: 'weapon' | 'shrine';
  items: { id: string; name: string; desc: string; rarity: string; color: number }[];
  propId: number;
}
