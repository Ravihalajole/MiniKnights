/**
 * Wire protocol shared by the browser client, the server and the bots.
 * Every client message is validated here before the server touches game state.
 */

import { isArenaId } from './arena';
import { DEFAULT_LOOK_ID, isValidLook, SKINS } from './character';
import { LAG_COMP_MAX_MS } from './constants';
import { sanitizeSkill } from './skills';
import { WEAPONS } from './weapons';

export const PROTOCOL_VERSION = 14;
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 4;
export const MAX_NAME_LENGTH = 12;
export const MAX_ENTITIES = 400;

export type Mode = 'coop' | 'pvp';
export type RoomState = 'lobby' | 'playing' | 'results';

export const BTN = {
  FIRE: 1,
  DASH: 2,
  RELOAD: 4,
  SKILL: 8,
  FIRE_EDGE: 16,
  AIM_ACTIVE: 32,
  INTERACT: 64,
  SWAP: 128,
} as const;

export const ENT = {
  Player: 1,
  Bullet: 2,
  Enemy: 3,
  Pickup: 4,
  Prop: 5,
  Explosion: 6,
  Boss: 7,
  Sentry: 8,
  Effect: 9,
  Crate: 10,
  Weapon: 11,
  Invader: 12,
  Fire: 13,
  Duck: 14,
} as const;

/** Ent flag bits. The server owns these; the client must not invent them. */
export const ENT_FLAG = {
  Firing: 1,
  Iframe: 2,
  Shield: 4,
  /** Standing in a bush and not revealed; shown only to the owning player. */
  Hidden: 8,
  Reload: 16,
} as const;

export const EV = {
  Shot: 1,
  Hit: 2,
  Kill: 3,
  Explosion: 4,
  CrateBreak: 5,
  Pickup: 6,
  Dash: 7,
  Reload: 8,
  Respawn: 18,
  Wave: 20,
  Door: 21,
  Down: 22,
  Revive: 23,
  Chest: 24,
  BossPhase: 25,
  Victory: 26,
  Defeat: 27,
  Spawn: 28,
  Slam: 29,
  Laser: 30,
  Lava: 31,
  Loot: 32,
  ShieldBreak: 33,
  RoomClear: 34,
  BossDeath: 35,
  Crate: 36,
  Mimic: 37,
  Crumble: 38,
  Slowmo: 39,
  Fire: 40,
  Pulse: 41,
  Perk: 42,
  Shove: 43,
  Quack: 44,
  DuckDown: 45,
} as const;

/** [id, kind, x, y, vx, vy, rot, hp, maxHp, state, flags, aux] */
export type Ent = [number, number, number, number, number, number, number, number, number, number, number, number];
/** [kind, x, y, a, b, c] */
export type Ev = [number, number, number, number, number, number];

export interface LobbyPlayer {
  id: number;
  name: string;
  /** Packed base-character look; see character.ts. */
  look: number;
  /** Index into SKILLS. */
  skill: number;
  ready: boolean;
  connected: boolean;
  ping: number;
  slot: number;
  host: boolean;
}

export interface RoomView {
  code: string;
  mode: Mode;
  hostId: number;
  state: RoomState;
  mapId: string;
  players: LobbyPlayer[];
  /** PvP lobby: the arena the host has picked (authoritative). */
  hostArenaId?: string;
  /** PvP lobby: current arena vote and every ballot. */
  arenaId?: string;
  votes?: { playerId: number; arenaId: string }[];
}

export interface MatchStart {
  mode: Mode;
  mapId: string;
  seed: number;
  startTick: number;
  players: { id: number; name: string; look: number; skill: number; spawn: { x: number; y: number } }[];
  round: number;
  durationMs: number;
  floor?: number;
  /** PvP only: the voted arena id. */
  arenaId?: string;
}

export interface WeaponState {
  id: string;
  ammo: number;
  reserve: number;
  reloading: boolean;
  reloadMs: number;
  mag?: number;
}

export interface YouState {
  id: number;
  hp: number;
  maxHp: number;
  weapons: [WeaponState, WeaponState];
  active: 0 | 1;
  dashCd: number;
  dashMax: number;
  /**
   * Effective movement speed divided by the skill's base speed. Perks,
   * blessings and hazards change the server's speed, so prediction must apply
   * the same factor or the local body snaps back on every snapshot.
   */
  speedMul?: number;
  alive: boolean;
  respawnInMs: number;
  kills: number;
  deaths: number;
  downed?: boolean;
  reviveMs?: number;
  gold?: number;
}

export interface RunParty {
  id: number;
  hp: number;
  maxHp: number;
  downed: boolean;
  out: boolean;
  reviveMs: number;
  /** 0..1 revive-hold progress, so every client can draw the same ring. */
  reviveProgress: number;
  connected: boolean;
}

export interface RunBoss {
  hp: number;
  maxHp: number;
  phase: number;
  shield: boolean;
}

export interface RunStats {
  id: number;
  name: string;
  damage: number;
  revives: number;
  kills: number;
  accuracy: number;
}

export interface RunState {
  floor: number;
  roomId: number;
  roomName: string;
  roomType: string;
  wave: number;
  waves: number;
  enemiesLeft: number;
  gold: number;
  doorMask: number;
  cleared: boolean;
  party: RunParty[];
  boss: RunBoss | null;
  objective: string;
  result: 'victory' | 'defeat' | null;
  stats: RunStats[] | null;
  elapsedMs: number;
  visited?: number[];
}

export interface ChoiceItem {
  id: string;
  name: string;
  desc: string;
  rarity: string;
  color: number;
  /** Perk draft only: current stacks / cap, for the card footer. */
  stacks?: number;
  maxStacks?: number;
}

export type PvpPhase = 'intro' | 'fight' | 'sudden' | 'result' | 'draft' | 'matchEnd';

export interface PvpPlayerState {
  id: number;
  name: string;
  score: number;
  alive: boolean;
  out: boolean;
  shield: boolean;
  perks: string[];
}

export interface PvpDraftState {
  /** Milliseconds left for the current picker. */
  msLeft: number;
  /** Pick order; index 0 picks first (last eliminated). */
  order: number[];
  /** Index into order of the player picking now. */
  current: number;
  /** Picks already made this draft. */
  picked: number;
}

export interface PvpState {
  arenaId: string;
  round: number;
  phase: PvpPhase;
  /** Milliseconds left in the round-start countdown; 0 outside the intro. */
  introMs: number;
  timeLeftMs: number;
  alive: number;
  sudden: boolean;
  crate: { state: 'idle' | 'tell' | 'ready'; inMs: number; x: number; y: number };
  players: PvpPlayerState[];
  elimination: number[];
  draft: PvpDraftState | null;
  winnerId: number | null;
  slowmoMs: number;
  finalKill: { killer: number; victim: number; x: number; y: number } | null;
}

export type C2S =
  | { t: 'hello'; v: number; name: string; look?: number; skill?: number; token?: string }
  | { t: 'create'; mode: Mode; mapId?: string }
  | { t: 'join'; code: string }
  | { t: 'profile'; name?: string; look?: number; skill?: number }
  | { t: 'ready'; ready: boolean }
  | { t: 'start' }
  | {
      t: 'input';
      seq: number;
      mx: number;
      my: number;
      ax: number;
      ay: number;
      btn: number;
      dt: number;
      /** How far behind the server the shooter's view is, for lag compensation. */
      lag?: number;
    }
  | { t: 'swap'; slot: 0 | 1 }
  | { t: 'ping'; ts: number }
  | { t: 'kick'; playerId: number }
  | { t: 'choose'; index: number }
  | { t: 'vote'; arenaId: string }
  | { t: 'rematch' }
  | { t: 'leave' };

export type S2C =
  | { t: 'welcome'; v: number; playerId: number; token: string; tickRate: number; snapRate: number; serverTime: number; name: string }
  | { t: 'room'; room: RoomView; youId: number }
  | { t: 'start'; match: MatchStart }
  | { t: 'snap'; tick: number; ack: number; time: number; you: YouState; ents: Ent[]; ev: Ev[]; run?: RunState; pvp?: PvpState }
  | { t: 'choices'; kind: 'weapon' | 'shrine' | 'perk'; items: ChoiceItem[] }
  | { t: 'pong'; ts: number; serverTime: number }
  | { t: 'err'; code: string; message: string }
  | { t: 'kick'; reason: string }
  | { t: 'matchEnd'; winnerId: number | null; stats: { id: number; name: string; kills: number; deaths: number }[] };

export const ERROR_TEXT: Record<string, string> = {
  BAD_JSON: 'That message could not be read. Try again.',
  BAD_FIELD: 'The server rejected a malformed message.',
  UNKNOWN_MESSAGE: 'The server did not understand that request.',
  UNKNOWN_TYPE: 'The server did not understand that request.',
  VERSION: 'Your game is a different version than the host. Reload the page.',
  NO_ROOM: 'That room is no longer open. Pick another room from the list.',
  ROOM_FULL: 'That room is full.',
  IN_PROGRESS: 'That match already started. Ask the host to return to the lobby.',
  NOT_HOST: 'Only the host can do that.',
  NOT_READY: 'Everyone must be ready before the match can start.',
  NOT_ENOUGH: 'You need at least two players to start.',
  NOT_IN_ROOM: 'You are not in a room any more.',
  RATE_LIMIT: 'Too many messages were sent. Slow down.',
  TOO_LARGE: 'That message was too large.',
  RECONNECT_EXPIRED: 'The reconnect window closed. Join the room again.',
  INTERNAL: 'The server hit an unexpected error.',
};

export function errorText(code: string): string {
  return ERROR_TEXT[code] ?? 'Something went wrong. Try again.';
}

export function sanitizeName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Slice by code point so an emoji or other surrogate pair is never split.
  const capped = [...cleaned].slice(0, MAX_NAME_LENGTH).join('');
  return capped.length >= 1 ? capped : null;
}

export function fallbackName(seed: number): string {
  const skin = SKINS[Math.abs(Math.trunc(seed)) % SKINS.length] ?? SKINS[0]!;
  return `${skin.name}-${(Math.abs(Math.trunc(seed)) % 90) + 10}`;
}

export function isCode(raw: unknown): raw is string {
  return (
    typeof raw === 'string' &&
    raw.length === CODE_LENGTH &&
    [...raw].every((ch) => CODE_ALPHABET.includes(ch))
  );
}

export function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, CODE_LENGTH);
}

export function isWeaponId(raw: unknown): raw is string {
  return typeof raw === 'string' && Object.prototype.hasOwnProperty.call(WEAPONS, raw);
}

export function isMode(raw: unknown): raw is Mode {
  return raw === 'coop' || raw === 'pvp';
}

function finite(raw: unknown): raw is number {
  return typeof raw === 'number' && Number.isFinite(raw);
}

function clamp01(raw: unknown): number {
  if (!finite(raw)) return 0;
  return Math.max(-1, Math.min(1, raw));
}

function intIn(raw: unknown, min: number, max: number): number | null {
  if (!finite(raw) || !Number.isInteger(raw) || raw < min || raw > max) return null;
  return raw;
}

export type ParseResult =
  | { ok: true; msg: C2S }
  | { ok: false; code: string; message: string; strike: boolean };

function bad(code: string, strike = true): ParseResult {
  return { ok: false, code, message: errorText(code), strike };
}

/** Validate one decoded client frame. Never throws. */
export function parseClientMessage(raw: unknown): ParseResult {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return bad('BAD_FIELD');
  const obj = raw as Record<string, unknown>;
  const t = obj['t'];
  if (typeof t !== 'string') return bad('BAD_FIELD');

  switch (t) {
    case 'hello': {
      if (obj['v'] !== PROTOCOL_VERSION) return bad('VERSION', false);
      const name = sanitizeName(obj['name']);
      if (!name) return bad('BAD_FIELD');
      const look = obj['look'] === undefined ? DEFAULT_LOOK_ID : obj['look'];
      if (!isValidLook(look)) return bad('BAD_FIELD');
      const skill = obj['skill'] === undefined ? 0 : sanitizeSkill(obj['skill']);
      const token = obj['token'];
      if (token !== undefined && (typeof token !== 'string' || token.length > 64)) return bad('BAD_FIELD');
      return { ok: true, msg: { t: 'hello', v: PROTOCOL_VERSION, name, look, skill, token } };
    }
    case 'create': {
      if (!isMode(obj['mode'])) return bad('BAD_FIELD');
      const mapId = obj['mapId'];
      const expected = obj['mode'] === 'coop' ? 'dungeon' : 'foundry';
      if (mapId !== undefined && mapId !== expected) return bad('BAD_FIELD');
      return { ok: true, msg: { t: 'create', mode: obj['mode'], mapId: expected } };
    }
    case 'join': {
      const code = typeof obj['code'] === 'string' ? normalizeCode(obj['code']) : '';
      if (!isCode(code)) return bad('BAD_FIELD');
      return { ok: true, msg: { t: 'join', code } };
    }
    case 'profile': {
      const name = obj['name'];
      const look = obj['look'];
      const skill = obj['skill'];
      if (name === undefined && look === undefined && skill === undefined) return bad('BAD_FIELD');
      const msg: { t: 'profile'; name?: string; look?: number; skill?: number } = { t: 'profile' };
      if (name !== undefined) {
        const clean = sanitizeName(name);
        if (!clean) return bad('BAD_FIELD');
        msg.name = clean;
      }
      if (look !== undefined) {
        if (!isValidLook(look)) return bad('BAD_FIELD');
        msg.look = look;
      }
      if (skill !== undefined) {
        msg.skill = sanitizeSkill(skill);
      }
      return { ok: true, msg };
    }
    case 'ready': {
      if (typeof obj['ready'] !== 'boolean') return bad('BAD_FIELD');
      return { ok: true, msg: { t: 'ready', ready: obj['ready'] } };
    }
    case 'start':
      return { ok: true, msg: { t: 'start' } };
    case 'input': {
      const seq = intIn(obj['seq'], 0, 0x7fffffff);
      const dt = intIn(obj['dt'], 1, 3);
      if (seq === null || dt === null) return bad('BAD_FIELD');
      let btn = 0;
      if (finite(obj['btn'])) btn = Math.max(0, Math.min(255, Math.floor(obj['btn'])));
      // The client reports how stale its view is (half RTT + interpolation
      // buffer). Clamped so a modified client cannot rewind the whole match.
      const lag = finite(obj['lag'])
        ? Math.max(0, Math.min(LAG_COMP_MAX_MS, Math.round(obj['lag'])))
        : 0;
      return {
        ok: true,
        msg: {
          t: 'input',
          seq,
          mx: clamp01(obj['mx']),
          my: clamp01(obj['my']),
          ax: clamp01(obj['ax']),
          ay: clamp01(obj['ay']),
          btn,
          dt,
          lag,
        },
      };
    }
    case 'swap': {
      const slot = intIn(obj['slot'], 0, 1);
      if (slot === null) return bad('BAD_FIELD');
      return { ok: true, msg: { t: 'swap', slot: slot as 0 | 1 } };
    }
    case 'ping': {
      if (!finite(obj['ts'])) return bad('BAD_FIELD');
      return { ok: true, msg: { t: 'ping', ts: obj['ts'] } };
    }
    case 'kick': {
      const playerId = intIn(obj['playerId'], 1, 0x7fffffff);
      if (playerId === null) return bad('BAD_FIELD');
      return { ok: true, msg: { t: 'kick', playerId } };
    }
    case 'choose': {
      const index = intIn(obj['index'], 0, 2);
      if (index === null) return bad('BAD_FIELD');
      return { ok: true, msg: { t: 'choose', index } };
    }
    case 'vote': {
      const arenaId = obj['arenaId'];
      if (!isArenaId(arenaId)) return bad('BAD_FIELD');
      return { ok: true, msg: { t: 'vote', arenaId } };
    }
    case 'rematch':
      return { ok: true, msg: { t: 'rematch' } };
    case 'leave':
      return { ok: true, msg: { t: 'leave' } };
    default:
      return bad('UNKNOWN_MESSAGE');
  }
}

export function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function makeEnt(
  id: number,
  kind: number,
  x: number,
  y: number,
  vx: number,
  vy: number,
  rot: number,
  hp: number,
  maxHp: number,
  state: number,
  flags: number,
  aux: number,
): Ent {
  return [
    id,
    kind,
    round1(x),
    round1(y),
    Math.round(vx),
    Math.round(vy),
    Math.round(rot * 100) / 100,
    Math.round(hp),
    Math.round(maxHp),
    state,
    flags,
    aux,
  ];
}

/** Approximate serialized size, used by the size test and server telemetry. */
export function snapshotBytes(snapshot: { ents: Ent[]; ev: Ev[] }): number {
  return JSON.stringify(snapshot).length;
}
