import { spawn } from 'node:child_process';

const children = [];

function start(label, args) {
  const child = spawn(process.execPath, ['tools/run.mjs', ...args], {
    stdio: 'inherit',
    env: process.env,
  });
  child.on('exit', (code) => {
    if (code && code !== 0) console.error(`[MK] ${label} exited with ${code}`);
  });
  children.push(child);
}

start('server', ['tsx', 'watch', 'server/src/index.ts']);
start('client', ['vite', 'client', '--host', '0.0.0.0']);

function shutdown() {
  for (const child of children) child.kill('SIGTERM');
  setTimeout(() => process.exit(0), 300);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
