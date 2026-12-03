import {
  DEFAULT_LOOK,
  DEFAULT_LOOK_ID,
  MAX_NAME_LENGTH,
  clampLookToLevel,
  decodeLook,
  encodeLook,
  isValidLook,
  levelInfo,
  matchXp,
  sanitizeSkill,
  type Look,
  type LookSlot,
} from '@shared';
import { loadSettings } from './settings';

export interface ProfileStats {
  /** Finished online matches. */
  matches: number;
  wins: number;
  kills: number;
  deaths: number;
  /** Deepest co-op floor reached. */
  bestFloor: number;
  /** Lifetime XP; level is derived from this. */
  xp: number;
  playMs: number;
}

export interface MatchRecord {
  mode: 'pvp' | 'coop';
  won: boolean;
  kills: number;
  deaths: number;
  floors: number;
  xp: number;
  /** Epoch milliseconds when the match finished. */
  at: number;
}

export interface Profile {
  name: string;
  look: number;
  skill: number;
  stats: ProfileStats;
  /** Newest first, capped at HISTORY_LIMIT. */
  history: MatchRecord[];
}

export interface MatchOutcome {
  mode: 'pvp' | 'coop';
  won: boolean;
  kills: number;
  deaths: number;
  floors: number;
  durationMs: number;
}

export interface MatchReward {
  xp: number;
  levelBefore: number;
  levelAfter: number;
  leveledUp: boolean;
}

const KEY = 'mk.profile.v1';
const LEGACY_NAME_KEY = 'mk.name.v1';
/** One-shot flag for the 0.9.2 move from the old all-zero (pack) default. */
const LOOK_DEFAULT_KEY = 'mk.lookDefault.v1';
/** Marks saves whose packed look uses the mixed-radix layout. */
const LOOK_SCHEMA_V2_KEY = 'mk.lookSchema.v2';
/** Marks saves whose packed look uses the fixed-radix layout. */
const LOOK_SCHEMA_KEY = 'mk.lookSchema.v3';
export const HISTORY_LIMIT = 20;

const EMPTY_STATS: ProfileStats = {
  matches: 0,
  wins: 0,
  kills: 0,
  deaths: 0,
  bestFloor: 0,
  xp: 0,
  playMs: 0,
};

let cache: Profile | null = null;

export function emptyProfile(): Profile {
  // A fresh knight wears no backpack; packed 0 would mean the Utility Pack.
  return { name: '', look: DEFAULT_LOOK_ID, skill: 0, stats: { ...EMPTY_STATS }, history: [] };
}

/** Trim, strip control characters and cap the player name at the server limit. */
export function sanitizeProfileName(value: unknown): string {
  if (typeof value !== 'string') return '';
  const cleaned = value
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Code-point slicing keeps emoji and other surrogate pairs intact.
  return [...cleaned].slice(0, MAX_NAME_LENGTH).join('');
}

function cleanStat(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(1_000_000_000, Math.floor(n));
}

export function sanitizeStats(input: unknown): ProfileStats {
  if (!input || typeof input !== 'object') return { ...EMPTY_STATS };
  const raw = input as Record<string, unknown>;
  return {
    matches: cleanStat(raw['matches']),
    wins: Math.min(cleanStat(raw['wins']), cleanStat(raw['matches'])),
    kills: cleanStat(raw['kills']),
    deaths: cleanStat(raw['deaths']),
    bestFloor: Math.min(99, cleanStat(raw['bestFloor'])),
    xp: cleanStat(raw['xp']),
    playMs: Math.min(999_999_999_999, cleanStat(raw['playMs'])),
  };
}

export function sanitizeHistory(input: unknown): MatchRecord[] {
  if (!Array.isArray(input)) return [];
  const out: MatchRecord[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const mode = item['mode'] === 'coop' ? 'coop' : item['mode'] === 'pvp' ? 'pvp' : null;
    if (mode === null) continue;
    out.push({
      mode,
      won: Boolean(item['won']),
      kills: cleanStat(item['kills']),
      deaths: cleanStat(item['deaths']),
      floors: Math.min(99, cleanStat(item['floors'])),
      xp: cleanStat(item['xp']),
      at: cleanStat(item['at']),
    });
    if (out.length >= HISTORY_LIMIT) break;
  }
  return out;
}

export function sanitizeProfile(input: unknown): Profile {
  const base = emptyProfile();
  if (!input || typeof input !== 'object') return base;
  const raw = input as Record<string, unknown>;
  const look = raw['look'];
  const stats = sanitizeStats(raw['stats']);
  const packed = isValidLook(look)
    ? look
    : typeof look === 'number'
      ? encodeLook(decodeLook(look))
      : DEFAULT_LOOK_ID;
  const devUnlock = loadSettings().devUnlock;
  return {
    name: sanitizeProfileName(raw['name']),
    // A tampered save must not wear cosmetics above its level, unless the
    // hidden developer unlock is on for testing.
    look: devUnlock ? packed : clampLookToLevel(packed, levelInfo(stats.xp).level),
    skill: sanitizeSkill(raw['skill']),
    stats,
    history: sanitizeHistory(raw['history']),
  };
}

/**
 * Decode the pre-mixed-radix packed look (fixed bit fields, including the old
 * held slot) so existing saves keep their knight. Held items no longer exist,
 * so that digit is dropped.
 */
function decodeLegacyLook(value: unknown): Look {
  const raw = typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
  return {
    skin: raw & 0x3f,
    outfit: (raw >>> 6) & 0xf,
    headwear: (raw >>> 10) & 0xf,
    face: (raw >>> 14) & 0x3f,
    back: (raw >>> 20) & 0xf,
    accessory: 0,
    trail: (raw >>> 28) & 0xf,
  };
}

/** Catalog sizes when the short-lived mixed-radix layout was in use. */
const V2_RADICES: readonly (readonly [LookSlot, number])[] = [
  ['skin', 39],
  ['outfit', 6],
  ['headwear', 39],
  ['face', 39],
  ['back', 39],
  ['accessory', 31],
  ['trail', 5],
];

/** Decode a 0.9.3 mixed-radix look so those saves survive the fixed-radix move. */
function decodeV2Look(value: unknown): Look {
  let remaining = typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
  const out: Look = { ...DEFAULT_LOOK };
  for (let i = V2_RADICES.length - 1; i >= 0; i -= 1) {
    const [slot, radix] = V2_RADICES[i]!;
    out[slot] = remaining % radix;
    remaining = Math.floor(remaining / radix);
  }
  return out;
}

export function loadProfile(): Profile {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (!localStorage.getItem(LOOK_SCHEMA_KEY)) {
        if (parsed !== null && typeof parsed === 'object') {
          const record = parsed as Record<string, unknown>;
          // v2 saves carry the short-lived mixed-radix layout; anything older
          // still uses the original fixed bit fields.
          const look = localStorage.getItem(LOOK_SCHEMA_V2_KEY)
            ? decodeV2Look(record['look'])
            : decodeLegacyLook(record['look']);
          record['look'] = encodeLook(look);
        }
        localStorage.setItem(LOOK_SCHEMA_KEY, '1');
      }
      const loaded = sanitizeProfile(parsed);
      if (!localStorage.getItem(LOOK_DEFAULT_KEY)) {
        // Saves written before the bare default existed almost always hold the
        // untouched all-zero look, which the wardrobe drew as a backpack.
        if (loaded.look === 0) loaded.look = DEFAULT_LOOK_ID;
        localStorage.setItem(LOOK_DEFAULT_KEY, '1');
        localStorage.setItem(KEY, JSON.stringify(loaded));
      }
      cache = loaded;
      return cache;
    }
  } catch (err) {
    console.warn('[MK] profile read failed', err);
  }
  // Migrate the pre-profile name so existing players keep it.
  let legacy = '';
  try {
    legacy = sanitizeProfileName(localStorage.getItem(LEGACY_NAME_KEY) ?? '');
    localStorage.setItem(LOOK_SCHEMA_KEY, '1');
  } catch {
    /* storage unavailable */
  }
  cache = { ...emptyProfile(), name: legacy };
  return cache;
}

export function saveProfile(patch: Partial<Profile>): Profile {
  const current = loadProfile();
  const next = sanitizeProfile({
    ...current,
    ...patch,
    stats: patch.stats ? { ...current.stats, ...patch.stats } : current.stats,
  });
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    localStorage.setItem(LOOK_SCHEMA_KEY, '1');
    if (next.name) localStorage.setItem(LEGACY_NAME_KEY, next.name);
  } catch (err) {
    console.warn('[MK] profile write failed', err);
  }
  return next;
}

export function profileLevel(profile: Profile = loadProfile()): number {
  return levelInfo(profile.stats.xp).level;
}

/**
 * Apply one finished match to the saved profile. Callers must guard against
 * recording the same match twice; this function always increments.
 */
export function recordMatch(outcome: MatchOutcome): MatchReward {
  const current = loadProfile();
  const stats = { ...current.stats };
  const before = levelInfo(stats.xp).level;
  const xp = matchXp({
    mode: outcome.mode,
    won: outcome.won,
    kills: outcome.kills,
    floors: outcome.floors,
  });
  stats.matches += 1;
  if (outcome.won) stats.wins += 1;
  stats.kills += Math.max(0, Math.floor(outcome.kills));
  stats.deaths += Math.max(0, Math.floor(outcome.deaths));
  stats.bestFloor = Math.max(stats.bestFloor, Math.max(0, Math.floor(outcome.floors)));
  stats.playMs += Math.max(0, Math.floor(outcome.durationMs));
  stats.xp += xp;
  const record: MatchRecord = {
    mode: outcome.mode,
    won: outcome.won,
    kills: Math.max(0, Math.floor(outcome.kills)),
    deaths: Math.max(0, Math.floor(outcome.deaths)),
    floors: Math.max(0, Math.floor(outcome.floors)),
    xp,
    at: Date.now(),
  };
  const history = [record, ...current.history].slice(0, HISTORY_LIMIT);
  saveProfile({ stats, history });
  const after = levelInfo(stats.xp).level;
  return { xp, levelBefore: before, levelAfter: after, leveledUp: after > before };
}

/** Test-only reset. */
export function resetProfileCache(): void {
  cache = null;
}
