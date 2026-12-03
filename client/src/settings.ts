import type { ControlKey, ControlOffsets } from './input/controlLayout';
import { AUTO_FIRE_RANGE, MAX_FIRE_RANGE, MIN_FIRE_RANGE } from './input/touchAim';

export interface Settings {
  muted: boolean;
  volume: number;
  damageNumbers: boolean;
  lowPerf: boolean;
  /** Touch HUD scale, 0.75–1.3. */
  controlScale: number;
  /** Touch HUD opacity, 0.35–1. */
  controlOpacity: number;
  /** Mirror the joystick and buttons for left-handed play. */
  leftHanded: boolean;
  /** Drag distance (design px) where the aim pad starts firing. */
  fireRadius: number;
  /** Slight 5° snap onto a nearby enemy while aiming manually. */
  aimAssist: boolean;
  /** Short vibration pulses on fire, dash and damage. */
  haptics: boolean;
  /** Per-button nudge from its default slot, in design pixels. */
  controlOffsets: ControlOffsets;
  /** Hidden developer option: the DEV panel has been revealed. */
  devRevealed: boolean;
  /** Hidden developer option: ignore cosmetic level locks. */
  devUnlock: boolean;
}

const KEY = 'mk.settings.v1';
const CONTROL_KEYS: ControlKey[] = ['dash', 'swap', 'use'];

const DEFAULTS: Settings = {
  muted: false,
  volume: 0.8,
  damageNumbers: true,
  lowPerf: false,
  controlScale: 1,
  controlOpacity: 0.9,
  leftHanded: false,
  fireRadius: AUTO_FIRE_RANGE,
  aimAssist: true,
  haptics: true,
  controlOffsets: {},
  devRevealed: false,
  devUnlock: false,
};

let cache: Settings | null = null;

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Keep persisted control values inside the ranges the HUD supports. */
export function sanitizeSettings(input: Partial<Settings>): Settings {
  const merged = { ...DEFAULTS, ...input };
  merged.controlScale = clamp(merged.controlScale, 0.75, 1.3);
  merged.controlOpacity = clamp(merged.controlOpacity, 0.35, 1);
  merged.volume = clamp(merged.volume, 0, 1);
  merged.leftHanded = Boolean(merged.leftHanded);
  merged.fireRadius = clamp(merged.fireRadius, MIN_FIRE_RANGE, MAX_FIRE_RANGE);
  merged.aimAssist = Boolean(merged.aimAssist);
  merged.haptics = Boolean(merged.haptics);
  merged.devRevealed = Boolean(merged.devRevealed);
  merged.devUnlock = Boolean(merged.devUnlock);
  merged.controlOffsets = sanitizeOffsets(merged.controlOffsets);
  return merged;
}

function sanitizeOffsets(input: unknown): ControlOffsets {
  const out: ControlOffsets = {};
  if (!input || typeof input !== 'object') return out;
  for (const key of CONTROL_KEYS) {
    const raw = (input as Record<string, unknown>)[key];
    if (!raw || typeof raw !== 'object') continue;
    const ox = Number((raw as { x?: unknown }).x);
    const oy = Number((raw as { y?: unknown }).y);
    if (!Number.isFinite(ox) || !Number.isFinite(oy)) continue;
    const x = Math.round(Math.min(320, Math.max(-320, ox)));
    const y = Math.round(Math.min(320, Math.max(-320, oy)));
    if (x !== 0 || y !== 0) out[key] = { x, y };
  }
  return out;
}

export function loadSettings(): Settings {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Settings>;
      cache = sanitizeSettings(parsed);
      return cache;
    }
  } catch (err) {
    console.warn('[MK] settings read failed', err);
  }
  cache = { ...DEFAULTS, controlOffsets: {} };
  return cache;
}

export function saveSettings(patch: Partial<Settings>): Settings {
  const next = sanitizeSettings({ ...loadSettings(), ...patch });
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (err) {
    console.warn('[MK] settings write failed', err);
  }
  return next;
}
