import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Runs a dev tool from the local node_modules if available, otherwise from the
 * fallback dependency folder used on this Android environment (noexec mount).
 * Usage: node tools/run.mjs <tool> [...args]
 */
const tool = process.argv[2];
const args = process.argv.slice(3);

if (!tool) {
  console.error('usage: node tools/run.mjs <vite|tsc|vitest|tsx> [...args]');
  process.exit(1);
}

const candidates = [
  join(process.cwd(), 'node_modules', '.bin', tool),
  join('/root/mk_deps/node_modules', '.bin', tool),
];
const bin = candidates.find((p) => existsSync(p));

if (!bin) {
  console.error(`[MK] Cannot find "${tool}". Run: npm install`);
  process.exit(1);
}

const child = spawn(bin, args, { stdio: 'inherit', env: process.env });
child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
