/**
 * Phase 3/5 load test: N bots create/join one room, ready up, then play for a
 * fixed duration. PvP bots also vote, draft perks and rematch automatically.
 * Starts the server itself unless --no-spawn is passed.
 *
 *   node tools/run.mjs tsx tools/bots.ts [--mode pvp] [--bots 6] [--minutes 10]
 *   node tools/run.mjs tsx tools/bots.ts [--mode coop] [--bots 4] [--seconds 120]
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync, openSync, readFileSync } from 'node:fs';
import { buildArena, isArenaId, PROTOCOL_VERSION, type ArenaId } from '../shared/src/index.ts';
import WebSocket from 'ws';

interface Args {
  bots: number;
  seconds: number;
  port: number;
  spawn: boolean;
  verbose: boolean;
  mode: 'pvp' | 'coop';
  /** PvP arena every bot votes for; ignored in co-op. */
  arena: ArenaId;
}

function parseArgs(): Args {
  const argv = process.argv.slice(2);
  const get = (name: string, fallback: number): number => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 ? Number(argv[i + 1]) : fallback;
  };
  const minutes = get('minutes', 0);
  const modeArg = argv[argv.indexOf('--mode') + 1];
  const arenaArg = argv[argv.indexOf('--arena') + 1];
  return {
    bots: Math.max(2, Math.min(6, get('bots', 6))),
    seconds: minutes > 0 ? minutes * 60 : Math.max(5, get('seconds', 120)),
    port: get('port', 8080),
    spawn: !argv.includes('--no-spawn'),
    verbose: argv.includes('--verbose'),
    mode: modeArg === 'coop' ? 'coop' : 'pvp',
    arena: isArenaId(arenaArg) ? arenaArg : 'ruins',
  };
}

const args = parseArgs();
const URL = `ws://127.0.0.1:${args.port}/ws`;
const HEALTH = `http://127.0.0.1:${args.port}/health`;
const SKILL_COUNT = 4;
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

type Msg = Record<string, unknown> & { t: string };

class Bot {
  readonly index: number;
  readonly name: string;
  readonly skill: number;
  ws: WebSocket;
  id = 0;
  code = '';
  snaps = 0;
  bytes = 0;
  gaps: number[] = [];
  errors = 0;
  connected = false;
  lastSnapAt = 0;
  private inbox: Msg[] = [];
  private waiters: { pred: (m: Msg) => boolean; resolve: (m: Msg) => void }[] = [];
  private seq = 0;
  private timer: NodeJS.Timeout | null = null;
  private roam = 0;
  private nextRoam = 0;
  private firing = false;
  private nextFireFlip = 0;
  private nextDash = 0;
  lastSnap: Msg | null = null;
  lastRoom: { state?: string; players?: { id: number; ready: boolean }[] } | null = null;
  drafts = 0;
  rounds = 0;
  matchEnds = 0;
  private draftOpen = false;
  private lastRound = 0;

  constructor(index: number) {
    this.index = index;
    this.name = `Bot${index + 1}`;
    this.skill = index % SKILL_COUNT;
    this.ws = new WebSocket(URL);
  }

  open(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws.on('open', () => {
        this.connected = true;
        resolve();
      });
      this.ws.on('error', (err) => {
        this.errors++;
        reject(err);
      });
      this.ws.on('close', () => {
        this.connected = false;
      });
      this.ws.on('message', (data) => this.onData(data.toString()));
    });
  }

  private onData(text: string): void {
    let msg: Msg;
    try {
      msg = JSON.parse(text) as Msg;
    } catch {
      this.errors++;
      return;
    }
    if (msg['t'] === 'err') {
      this.errors++;
      if (args.verbose) console.warn(`[${this.name}] err`, msg['code'], msg['message']);
    }
    if (msg['t'] === 'snap') {
      const now = Date.now();
      this.snaps++;
      this.bytes += text.length;
      if (this.lastSnapAt > 0) {
        this.gaps.push(now - this.lastSnapAt);
        if (this.gaps.length > 4000) this.gaps.shift();
      }
      this.lastSnapAt = now;
      this.lastSnap = msg;
      const pvp = msg['pvp'] as { round?: number; draft?: unknown } | undefined;
      if (pvp) {
        const round = pvp.round ?? 0;
        if (round !== this.lastRound) {
          this.lastRound = round;
          this.rounds++;
        }
        const open = Boolean(pvp.draft);
        if (open && !this.draftOpen) this.drafts++;
        this.draftOpen = open;
      }
    }
    if (msg['t'] === 'room' && msg['youId']) this.id = Number(msg['youId']);
    if (msg['t'] === 'room' && msg['room']) {
      this.lastRoom = msg['room'] as { state?: string; players?: { id: number; ready: boolean }[] };
    }
    if (msg['t'] === 'choices' && msg['kind'] === 'perk') {
      // Draft turns are sent only to the picker; take the first card.
      setTimeout(() => this.send({ t: 'choose', index: 0 }), 250);
    }
    if (msg['t'] === 'matchEnd') {
      this.matchEnds++;
      if (msg['winnerId'] === null) {
        // The host accepted a rematch: ready up and vote again for the new lobby.
        setTimeout(() => {
          this.send({ t: 'vote', arenaId: args.arena });
          this.send({ t: 'ready', ready: true });
        }, 300);
      } else if (this.index === 0) {
        setTimeout(() => this.send({ t: 'rematch' }), 1800);
      }
    }
    if (msg['t'] !== 'snap') {
      this.inbox.push(msg);
      if (this.inbox.length > 200) this.inbox.shift();
    }
    for (const w of [...this.waiters]) {
      if (!w.pred(msg)) continue;
      this.waiters.splice(this.waiters.indexOf(w), 1);
      w.resolve(msg);
    }
  }

  send(msg: unknown): void {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  wait(pred: (m: Msg) => boolean, ms = 6000): Promise<Msg> {
    const found = this.inbox.find(pred);
    if (found) return Promise.resolve(found);
    return new Promise((resolve, reject) => {
      const w = { pred, resolve };
      this.waiters.push(w);
      setTimeout(() => {
        const i = this.waiters.indexOf(w);
        if (i >= 0) this.waiters.splice(i, 1);
        reject(new Error(`${this.name} timed out waiting for a frame`));
      }, ms);
    });
  }

  async hello(): Promise<void> {
    this.send({ t: 'hello', v: PROTOCOL_VERSION, name: this.name, look: 0, skill: this.skill });
    const welcome = await this.wait((m) => m['t'] === 'welcome');
    this.id = Number(welcome['playerId']) || this.id;
  }

  startLoop(spawns: { x: number; y: number }[]): void {
    const step = (): void => {
      if (this.ws.readyState !== WebSocket.OPEN) return;
      const now = Date.now();
      if (now >= this.nextRoam) {
        this.roam = Math.floor(Math.random() * spawns.length);
        this.nextRoam = now + 1200 + Math.random() * 1600;
      }
      if (now >= this.nextFireFlip) {
        this.firing = Math.random() < 0.65;
        this.nextFireFlip = now + 350 + Math.random() * 700;
      }
      let mx = 0;
      let my = 0;
      let ax = 1;
      let ay = 0;
      const snap = this.lastSnap as
        | { ents?: number[][]; you?: { alive?: boolean } }
        | null;
      if (snap?.ents) {
        const me = snap.ents.find((e) => e[0] === this.id && e[1] === 1);
        const target = spawns[this.roam] ?? spawns[0]!;
        if (me) {
          mx = Math.sign(target.x - me[2]!) || 0;
          my = Math.sign(target.y - me[3]!) || 0;
          const foes = snap.ents.filter((e) => e[1] === 1 && e[0] !== this.id);
          if (foes.length > 0) {
            const foe = foes[Math.floor(Math.random() * foes.length)]!;
            const dx = foe[2]! - me[2]!;
            const dy = foe[3]! - me[3]!;
            const len = Math.hypot(dx, dy) || 1;
            ax = dx / len;
            ay = dy / len;
          }
        }
      }
      let btn = 32;
      if (this.firing) btn |= 1;
      if (now >= this.nextDash) {
        btn |= 2;
        this.nextDash = now + 2500 + Math.random() * 3500;
      }
      this.seq++;
      this.send({
        t: 'input',
        seq: this.seq,
        mx,
        my,
        ax,
        ay,
        btn,
        dt: 1,
      });
      this.timer = setTimeout(step, 33);
    };
    this.timer = setTimeout(step, 33);
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    try {
      this.ws.close(1000, 'bot done');
    } catch {
      /* ignore */
    }
  }

  p95Gap(): number {
    if (this.gaps.length === 0) return 0;
    const sorted = [...this.gaps].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  }
}

async function waitForHealth(timeoutMs: number): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(HEALTH);
      if (res.ok) return true;
    } catch {
      /* not up yet */
    }
    await sleep(300);
  }
  return false;
}

async function main(): Promise<void> {
  let server: ChildProcess | null = null;
  if (args.spawn) {
    mkdirSync('/tmp/opencode', { recursive: true });
    const log = openSync('/tmp/opencode/mk-bots-server.log', 'w');
    server = spawn(process.execPath, ['tools/run.mjs', 'tsx', 'server/src/index.ts'], {
      env: { ...process.env, PORT: String(args.port), LOG_LEVEL: process.env['LOG_LEVEL'] ?? 'info' },
      stdio: ['ignore', log, log],
      detached: true,
    });
    server.on('exit', (code) => {
      if (code !== 0 && code !== null) console.error(`[bots] server exited with ${code}`);
    });
  }
  if (!(await waitForHealth(12_000))) {
    console.error(`[bots] no server on ${HEALTH}`);
    if (server?.pid) {
      try {
        process.kill(-server.pid, 'SIGTERM');
      } catch {
        server.kill('SIGTERM');
      }
    }
    process.exit(1);
  }

  const bots = Array.from({ length: args.bots }, (_, i) => new Bot(i));
  console.log(`[bots] connecting ${args.bots} bots to ${URL} (${args.mode})`);
  await Promise.all(bots.map((b) => b.open()));
  await Promise.all(bots.map((b) => b.hello()));

  const host = bots[0]!;
  host.send({ t: 'create', mode: args.mode });
  const created = await host.wait((m) => m['t'] === 'room');
  const code = String((created['room'] as { code: string }).code);
  console.log(`[bots] room ${code}`);

  await Promise.all(
    bots.slice(1).map(async (b) => {
      b.send({ t: 'join', code });
      await b.wait((m) => m['t'] === 'room');
    }),
  );
  await host.wait((m) => {
    const room = m['room'] as { players?: unknown[] } | undefined;
    return m['t'] === 'room' && (room?.players?.length ?? 0) === args.bots;
  });
  if (args.mode === 'pvp') {
    // Every bot votes for the chosen arena so the soak exercises it.
    for (const b of bots) b.send({ t: 'vote', arenaId: args.arena });
  }
  for (const b of bots) b.send({ t: 'ready', ready: true });
  await host.wait((m) => {
    const room = m['room'] as { players?: { ready: boolean }[] } | undefined;
    return m['t'] === 'room' && Boolean(room?.players?.every((p) => p.ready));
  });

  // PvP bots rematch themselves; the host restarts once the lobby is ready.
  let autoStart: NodeJS.Timeout | null = null;
  let lastStartAt = 0;
  if (args.mode === 'pvp') {
    autoStart = setInterval(() => {
      const room = host.lastRoom;
      if (!room || room.state !== 'lobby') return;
      const players = room.players ?? [];
      if (players.length < 2 || !players.every((p) => p.ready)) return;
      if (Date.now() - lastStartAt < 3000) return;
      lastStartAt = Date.now();
      host.send({ t: 'start' });
    }, 1000);
  } else {
    host.send({ t: 'start' });
  }
  await Promise.all(bots.map((b) => b.wait((m) => m['t'] === 'start')));

  const spawns = buildArena(args.mode === 'pvp' ? args.arena : 'foundry').spawns;
  for (const b of bots) b.startLoop(spawns);
  console.log(`[bots] match started — running ${args.seconds}s`);

  const started = Date.now();
  let peakRss = 0;
  let earlyRss = 0;
  const progress = setInterval(() => {
    const elapsed = ((Date.now() - started) / 1000).toFixed(0);
    const snaps = bots.reduce((n, b) => n + b.snaps, 0);
    const alive = bots.filter((b) => b.connected).length;
    void fetch(HEALTH)
      .then((r) => r.json() as Promise<{ rssMb?: number }>)
      .then((h) => {
        const rss = h.rssMb ?? 0;
        peakRss = Math.max(peakRss, rss);
        if (earlyRss === 0 && Date.now() - started > 20_000) earlyRss = rss;
        console.log(
          `[bots] ${elapsed}s  connected ${alive}/${args.bots}  snapshots ${snaps}  rss ${rss} MB`,
        );
      })
      .catch(() => console.log(`[bots] ${elapsed}s  connected ${alive}/${args.bots}  snapshots ${snaps}`));
  }, 10_000);

  await sleep(args.seconds * 1000);
  clearInterval(progress);
  if (autoStart) clearInterval(autoStart);

  let failures = 0;
  let maxBandwidth = 0;
  for (const b of bots) {
    const rate = b.snaps / args.seconds;
    const kb = b.bytes / 1024 / Math.max(1, b.snaps);
    const bandwidth = b.bytes / 1024 / Math.max(1, args.seconds);
    maxBandwidth = Math.max(maxBandwidth, bandwidth);
    console.log(
      `[bots] ${b.name.padEnd(6)} snaps ${String(b.snaps).padStart(5)}  ${rate.toFixed(1)}/s  ` +
        `avg ${kb.toFixed(2)} KB  ${bandwidth.toFixed(1)} KB/s  p95 gap ${b.p95Gap()} ms  ` +
        `errors ${b.errors}  connected ${b.connected}`,
    );
    if (b.errors > 0 || b.snaps === 0) failures++;
  }
  const totalSnaps = bots.reduce((n, b) => n + b.snaps, 0);
  const snapHz = args.mode === 'pvp' ? 30 : 15;
  const expected = args.seconds * snapHz * args.bots;
  const ratio = totalSnaps / Math.max(1, expected);
  console.log(`[bots] snapshot delivery ${(ratio * 100).toFixed(1)}% of the ${snapHz} Hz ideal`);
  const rounds = Math.max(...bots.map((b) => b.rounds));
  const draftTurns = bots.reduce((n, b) => n + b.drafts, 0);
  const matchEnds = bots.reduce((n, b) => n + b.matchEnds, 0);
  console.log(
    `[bots] play coverage: ${rounds} rounds entered, ${draftTurns} draft turns, ${matchEnds} matchEnd frames`,
  );

  const health = (await (await fetch(HEALTH)).json()) as Record<string, number>;
  const finalRss = health['rssMb'] ?? 0;
  const growth = earlyRss > 0 ? finalRss - earlyRss : 0;
  console.log(
    `[bots] health tickMs ${health['tickMs']} tickMax ${health['tickMax']} ` +
      `snapBytes ${health['snapBytes']} drops ${health['drops']} rss ${finalRss} MB peak ${peakRss} MB`,
  );
  console.log(
    `[bots] bandwidth peak ${maxBandwidth.toFixed(1)} KB/s per bot  memory growth ${growth.toFixed(1)} MB`,
  );

  let tickP95 = 0;
  if (args.spawn) {
    const log = readFileSync('/tmp/opencode/mk-bots-server.log', 'utf8');
    const values = [...log.matchAll(/tickMs=([0-9.]+)/g)].map((m) => Number(m[1]));
    if (values.length > 0) {
      values.sort((a, b) => a - b);
      tickP95 = values[Math.floor(values.length * 0.95)] ?? 0;
      console.log(`[bots] server tick p95 ${tickP95.toFixed(2)} ms over ${values.length} seconds`);
    }
  }

  for (const b of bots) b.stop();
  await sleep(400);
  if (server?.pid) {
    try {
      process.kill(-server.pid, 'SIGTERM');
    } catch {
      server.kill('SIGTERM');
    }
    console.log('[bots] server log: /tmp/opencode/mk-bots-server.log');
  }
  if (failures > 0 || ratio < 0.8) {
    console.error(`[bots] FAIL — ${failures} bots had errors or no snapshots`);
    process.exit(1);
  }
  if (args.spawn && tickP95 >= 8) {
    console.error(`[bots] FAIL — server tick p95 ${tickP95.toFixed(2)} ms is above 8 ms`);
    process.exit(1);
  }
  if (maxBandwidth > 120) {
    console.error(`[bots] FAIL — ${maxBandwidth.toFixed(1)} KB/s per bot is above 120 KB/s`);
    process.exit(1);
  }
  if (earlyRss > 0 && growth > 20) {
    console.error(`[bots] FAIL — memory grew ${growth.toFixed(1)} MB, above the 20 MB budget`);
    process.exit(1);
  }
  console.log('[bots] PASS');
  process.exit(0);
}

main().catch((err) => {
  console.error('[bots] fatal', err);
  process.exit(1);
});
