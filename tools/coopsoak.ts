/**
 * Phase 4 soak: bots play complete dungeon runs through a real server with a
 * simulated 100 ms RTT and a 5% retransmit penalty, while the harness compares
 * every client's room state, boss phase, party HP and loot grants tick by tick.
 *
 *   node tools/run.mjs tsx tools/coopsoak.ts [--bots 4] [--minutes 15]
 *     [--port 8092] [--rtt 100] [--loss 5] [--seed 424242] [--no-spawn]
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync, openSync } from 'node:fs';
import { ENT, PROTOCOL_VERSION } from '../shared/src/index.ts';
import { Bot } from './coopbot.ts';
import { beginRun, checkViews, report, state } from './soakcheck.ts';

interface Args {
  bots: number;
  minutes: number;
  port: number;
  rtt: number;
  loss: number;
  seed: number;
  spawn: boolean;
  verbose: boolean;
}

function parseArgs(): Args {
  const argv = process.argv.slice(2);
  const num = (name: string, fallback: number): number => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 ? Number(argv[i + 1]) : fallback;
  };
  return {
    bots: Math.max(2, Math.min(4, num('bots', 4))),
    minutes: Math.max(0.5, num('minutes', 15)),
    port: num('port', 8092),
    rtt: Math.max(0, num('rtt', 100)),
    loss: Math.max(0, Math.min(50, num('loss', 5))),
    seed: num('seed', 424242) >>> 0,
    spawn: !argv.includes('--no-spawn'),
    verbose: argv.includes('--verbose'),
  };
}

const args = parseArgs();
const URL = `ws://127.0.0.1:${args.port}/ws`;
const HEALTH = `http://127.0.0.1:${args.port}/health`;
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

function spawnServer(): ChildProcess {
  mkdirSync('/tmp/opencode', { recursive: true });
  const log = openSync('/tmp/opencode/coop-soak-server.log', 'w');
  return spawn(process.execPath, ['tools/run.mjs', 'tsx', 'server/src/index.ts'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(args.port),
      MK_FAST: '1',
      MK_DUNGEON_SEED: String(args.seed),
      LOG_LEVEL: 'warn',
    },
    stdio: ['ignore', log, log],
    detached: true,
  });
}

async function health(): Promise<boolean> {
  for (let i = 0; i < 80; i++) {
    try {
      const res = await fetch(HEALTH, { signal: AbortSignal.timeout(1000) });
      if (res.ok) return true;
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }
  return false;
}

async function startRun(bots: Bot[]): Promise<void> {
  for (const b of bots) b.clearInbox();
  for (let attempt = 0; attempt < 3; attempt++) {
    for (const b of bots) b.send({ t: 'ready', ready: true });
    await sleep(350);
    bots[0]!.send({ t: 'start' });
    try {
      await bots[0]!.wait((m) => m.t === 'start', 3000);
      state.runs++;
      beginRun();
      return;
    } catch {
      /* someone was not ready yet; retry */
    }
  }
  throw new Error('server refused to start the run');
}

async function waitLobby(bots: Bot[], ms = 6000): Promise<void> {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    if (bots.every((b) => b.roomState === 'lobby')) return;
    await sleep(100);
  }
}

async function waitResult(host: Bot, deadline: number, stallMs: number): Promise<string | null> {
  const start = Date.now();
  while (Date.now() < deadline) {
    const result = host.lastSnap?.run?.result ?? null;
    if (result) return result;
    if (Date.now() - start > stallMs) return null;
    await sleep(100);
  }
  return null;
}

function startProgress(bots: Bot[], host: Bot): NodeJS.Timeout {
  const started = Date.now();
  return setInterval(() => {
    const parts = bots.map((b) => {
      const run = b.lastSnap?.run;
      const me = b.lastSnap?.ents.find((e) => e[0] === b.id && e[1] === ENT.Player);
      if (!run || !me) return `${b.name} -`;
      const foe = b.lastSnap?.ents
        .filter((e) => e[1] === ENT.Enemy)
        .sort(
          (a, c) => Math.hypot(a[2]! - me[2]!, a[3]! - me[3]!) - Math.hypot(c[2]! - me[2]!, c[3]! - me[3]!),
        )[0];
      const near = foe
        ? ` foe t${foe[11]} ${foe[7]}/${foe[8]} @${Math.round(foe[2]!)},${Math.round(foe[3]!)}`
        : '';
      return `${b.name} r${run.roomId}${run.cleared ? 'C' : ''} w${run.wave}/${run.waves} l${run.enemiesLeft} hp${me[7]} @${Math.round(me[2]!)},${Math.round(me[3]!)}${near}`;
    });
    const run = host.lastSnap?.run;
    const boss = run?.boss ? ` boss ${run.boss.hp}/${run.boss.maxHp} p${run.boss.phase}` : '';
    console.log(`[soak] +${Math.round((Date.now() - started) / 1000)}s ${parts.join(' | ')}${boss}`);
  }, 15_000);
}

async function main(): Promise<number> {
  const deadline = Date.now() + args.minutes * 60_000;
  const server = args.spawn ? spawnServer() : null;
  let bots: Bot[] = [];
  let exitCode = 1;
  try {
    if (!(await health())) throw new Error('server did not start');
    bots = Array.from({ length: args.bots }, (_, i) => new Bot(i, URL, args.rtt, args.loss, args.verbose));
    await Promise.all(bots.map((b) => b.open()));
    for (const b of bots) {
      b.send({ t: 'hello', v: PROTOCOL_VERSION, name: b.name, look: 0, skill: b.skill });
      await b.wait((m) => m.t === 'welcome');
    }
    const host = bots[0]!;
    host.send({ t: 'create', mode: 'coop', maxPlayers: args.bots });
    const created = await host.wait((m) => m.t === 'room');
    const code = (created['room'] as { code: string }).code;
    for (const b of bots.slice(1)) {
      b.send({ t: 'join', code });
      await b.wait((m) => m.t === 'room');
    }
    console.log(`[soak] room ${code} · ${args.bots} bots · ${args.minutes} min · ${args.rtt} ms RTT · ${args.loss}% loss`);

    await startRun(bots);
    const timer = setInterval(() => {
      for (const b of bots) b.tick();
    }, 33);
    const checker = setInterval(() => checkViews(bots), 1000);
    const progress = startProgress(bots, host);

    while (Date.now() < deadline) {
      const result = await waitResult(host, deadline, 240_000);
      if (!result) break;
      if (result === 'victory') state.victories++;
      else state.defeats++;
      for (const b of bots) {
        const until = Date.now() + 3000;
        while (Date.now() < until && (b.lastSnap?.run?.result ?? null) !== result) await sleep(50);
        if ((b.lastSnap?.run?.result ?? null) !== result) {
          state.desyncs++;
          console.warn(`[soak] ${b.name} missed result ${result}`);
        }
      }
      if (Date.now() + 4000 > deadline) break;
      await sleep(1200);
      host.send({ t: 'rematch' });
      await waitLobby(bots);
      for (const b of bots) {
        b.lastSnap = null;
        b.history.clear();
      }
      await startRun(bots);
    }
    clearInterval(timer);
    clearInterval(checker);
    clearInterval(progress);
    checkViews(bots);

    const ok = report(bots);
    console.log(ok ? '[soak] PASS' : '[soak] FAIL');
    if (ok) exitCode = 0;
  } catch (err) {
    console.error('[soak] error', err);
  } finally {
    for (const b of bots) b.close();
    if (server) {
      try {
        process.kill(-server.pid!, 'SIGTERM');
      } catch {
        server.kill('SIGTERM');
      }
    }
    await sleep(300);
  }
  return exitCode;
}

process.exit(await main());
