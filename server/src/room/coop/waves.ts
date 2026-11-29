import {
  ENEMY_DEFS,
  EV,
  composeWave,
  wavesForRoom,
  type DungeonFloor,
  type EnemyType,
  type Ev,
  type Rng,
} from '@shared';
import type { PlayerEnt } from '../state';
import type { Enemy, RoomRun } from './types';

export interface WaveHost {
  readonly time: number;
  readonly floor: DungeonFloor;
  readonly players: PlayerEnt[];
  readonly enemies: Enemy[];
  readonly events: Ev[];
  readonly rng: Rng;
  runs: RoomRun[];
  cleared: boolean[];
  visited: boolean[];
  spawnEnemy(roomId: number, type: EnemyType, x: number, y: number): void;
  startBoss(): void;
  clearRoom(roomId: number): void;
  setRoomLocked(roomId: number, locked: boolean): void;
}

function enemiesInRoom(h: WaveHost, roomId: number): number {
  const room = h.floor.rooms[roomId];
  if (!room) return 0;
  const x0 = room.x * 32;
  const y0 = room.y * 32;
  const x1 = x0 + room.w * 32;
  const y1 = y0 + room.h * 32;
  let n = 0;
  for (const e of h.enemies) {
    if (e.dead) continue;
    if (e.x >= x0 && e.x < x1 && e.y >= y0 && e.y < y1) n++;
  }
  return n;
}

export function activateRoom(h: WaveHost, roomId: number): void {
  const room = h.floor.rooms[roomId];
  if (!room || room.type === 'start' || h.cleared[roomId] || h.runs[roomId]?.active) return;
  h.visited[roomId] = true;
  if (room.type === 'boss') {
    h.runs[roomId]!.active = true;
    h.setRoomLocked(roomId, true);
    h.startBoss();
    h.events.push([EV.Door, room.x * 32, room.y * 32, 1, roomId, 0]);
    return;
  }
  if (room.type === 'shrine') {
    h.runs[roomId]!.active = true;
    h.runs[roomId]!.waves = 0;
    return;
  }
  const run = h.runs[roomId]!;
  run.active = true;
  run.wave = 0;
  run.waves = wavesForRoom(room.type, h.rng);
  run.nextWaveAt = h.time + 0.7;
  run.spawns = [];
  h.setRoomLocked(roomId, true);
  h.events.push([EV.Door, room.x * 32, room.y * 32, 1, roomId, 0]);
  if (room.type === 'treasure') {
    run.waves = 1;
    run.wave = 1;
    for (const off of [-80, 80]) {
      const cx = (room.x + room.w / 2) * 32 + off;
      const cy = (room.y + room.h / 2) * 32;
      h.spawnEnemy(roomId, 'turret', cx, cy);
    }
  }
}

export function stepWaves(h: WaveHost): void {
  for (const room of h.floor.rooms) {
    const run = h.runs[room.id];
    if (!run || !run.active) continue;

    for (let i = run.spawns.length - 1; i >= 0; i--) {
      const s = run.spawns[i]!;
      if (h.time < s.at) continue;
      h.spawnEnemy(room.id, s.type, s.x, s.y);
      run.spawns.splice(i, 1);
    }

    if (room.type === 'boss') continue;

    if (room.type === 'shrine') continue;

    if (room.type === 'treasure') {
      if (enemiesInRoom(h, room.id) === 0 && run.spawns.length === 0) h.clearRoom(room.id);
      continue;
    }

    // Waves are sequential: the next one only starts once the room is clear,
    // otherwise a slow party gets three waves dumped on it at once.
    if (
      run.wave < run.waves &&
      run.spawns.length === 0 &&
      enemiesInRoom(h, room.id) === 0 &&
      h.time >= run.nextWaveAt
    ) {
      run.wave++;
      run.nextWaveAt = h.time + 1.6;
      const comp = composeWave(
        h.floor.seed ?? 1,
        h.floor.floor,
        room.id,
        run.wave,
        h.players.length,
      );
      const spawns = room.spawns;
      for (let i = 0; i < comp.length; i++) {
        const spot = spawns[(i * 3 + run.wave + room.id) % spawns.length] ?? spawns[0]!;
        const jitter = i % 2 === 0 ? -10 : 10;
        run.spawns.push({
          type: comp[i] as EnemyType,
          x: spot.x + jitter,
          y: spot.y,
          at: h.time + 0.15 * (i % 3),
        });
      }
      h.events.push([EV.Wave, room.x * 32 + room.w * 16, room.y * 32 + 40, run.wave, run.waves, 0]);
    }

    if (
      run.wave >= run.waves &&
      run.spawns.length === 0 &&
      enemiesInRoom(h, room.id) === 0
    ) {
      h.clearRoom(room.id);
    }
  }
}

/** How many enemies the HUD should show for one room (including telegraphs). */
export function pendingInRoom(h: WaveHost, roomId: number): number {
  const run = h.runs[roomId];
  return enemiesInRoom(h, roomId) + (run ? run.spawns.length : 0);
}

export function roomEnemyCost(type: EnemyType): number {
  return ENEMY_DEFS[type].cost;
}
