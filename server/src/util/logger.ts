type Level = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

const LEVELS: Record<Level, number> = { DEBUG: 10, INFO: 20, WARN: 30, ERROR: 40 };

function threshold(): number {
  const raw = (process.env['LOG_LEVEL'] ?? 'info').toUpperCase();
  return LEVELS[raw as Level] ?? LEVELS.INFO;
}

function stamp(): string {
  const d = new Date();
  const pad = (n: number, w = 2): string => String(n).padStart(w, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;
}

export function log(level: Level, event: string, fields: Record<string, unknown> = {}): void {
  if (LEVELS[level] < threshold()) return;
  const parts = Object.entries(fields)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${typeof v === 'string' ? v : JSON.stringify(v)}`);
  const line = `[${stamp()}] ${level} event=${event}${parts.length ? ' ' + parts.join(' ') : ''}`;
  if (level === 'ERROR') console.error(line);
  else if (level === 'WARN') console.warn(line);
  else console.log(line);
}

export const logger = {
  debug: (event: string, fields?: Record<string, unknown>) => log('DEBUG', event, fields),
  info: (event: string, fields?: Record<string, unknown>) => log('INFO', event, fields),
  warn: (event: string, fields?: Record<string, unknown>) => log('WARN', event, fields),
  error: (event: string, fields?: Record<string, unknown>) => log('ERROR', event, fields),
};
