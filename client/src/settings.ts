import type { ControlKey, ControlOffsets } from './input/controlLayout';

export interface Settings {
  muted: boolean;
  volume: number;
  shake: number;
  damageNumbers: boolean;
  autoFire: boolean;
  lowPerf: boolean;
  classId: 'knight' | 'wizard' | 'rogue' | 'engineer';
  /** Touch HUD scale, 0.75–1.3. */
  controlScale: number;
  /** Touch HUD opacity, 0.35–1. */
  controlOpacity: number;
  /** Mirror the joystick and buttons for left-handed play. */
  leftHanded: boolean;
  /** Empty-side drag aims and pushes the camera without firing. */
  aimPad: boolean;
  /** Short vibration pulses on fire, dash and damage. */
  haptics: boolean;
  /** Per-button nudge from its default slot, in design pixels. */
  controlOffsets: ControlOffsets;
}

const KEY = 'mk.settings.v1';
const CONTROL_KEYS: ControlKey[] = ['fire', 'dash', 'swap', 'use'];

const DEFAULTS: Settings = {
  muted: false,
  volume: 0.8,
  shake: 1,
  damageNumbers: true,
  autoFire: false,
  lowPerf: false,
  classId: 'knight',
  controlScale: 1,
  controlOpacity: 0.9,
  leftHanded: false,
  aimPad: true,
  haptics: true,
  controlOffsets: {},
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
  merged.aimPad = Boolean(merged.aimPad);
  merged.haptics = Boolean(merged.haptics);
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
