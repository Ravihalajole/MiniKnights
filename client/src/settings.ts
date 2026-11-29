export interface Settings {
  muted: boolean;
  volume: number;
  shake: number;
  damageNumbers: boolean;
  autoFire: boolean;
  lowPerf: boolean;
  classId: 'knight' | 'wizard' | 'rogue' | 'engineer';
}

const KEY = 'mk.settings.v1';

const DEFAULTS: Settings = {
  muted: false,
  volume: 0.8,
  shake: 1,
  damageNumbers: true,
  autoFire: false,
  lowPerf: false,
  classId: 'knight',
};

let cache: Settings | null = null;

export function loadSettings(): Settings {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Settings>;
      cache = { ...DEFAULTS, ...parsed };
      return cache;
    }
  } catch (err) {
    console.warn('[MK] settings read failed', err);
  }
  cache = { ...DEFAULTS };
  return cache;
}

export function saveSettings(patch: Partial<Settings>): Settings {
  const next = { ...loadSettings(), ...patch };
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (err) {
    console.warn('[MK] settings write failed', err);
  }
  return next;
}
