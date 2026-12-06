# MiniKnights — Technical Architecture & Netcode

| Field | Value |
|---|---|
| Version | 1.0 (Phase 1 baseline) |
| Date | 2026-11-29 |
| Engine | Phaser 3.80+ (WebGL, Canvas fallback) |
| Server | Node.js 20+ / `ws` 8+, TypeScript compiled with `tsx` in dev |
| Transport | WebSocket JSON on one port (default 8080), same origin as static client |
| Tick | 30 Hz simulation; 30 Hz PvP snapshots (15 Hz co-op); 50 ms PvP / 100 ms co-op interpolation buffer |

---

## 1. Architecture Overview

```
┌──────────────────────────── PHONE / BROWSER ────────────────────────────┐
│  Client (Phaser 3)                                                       │
│  ┌──────────┐ ┌──────────┐ ┌───────────┐ ┌──────────┐ ┌──────────────┐  │
│  │ NetClient│→│ Predictor│→│ WorldView │→│ Renderer │→│ HUD / Input  │  │
│  └──────────┘ └──────────┘ └───────────┘ └──────────┘ └──────────────┘  │
│        │            ▲             ▲                                     │
│        │            │  shared math │  procedural art + audio            │
│        ▼            └──────────────┘                                     │
│  WebSocket ws://host:8080/ws                                             │
└──────────────────────────────────┬──────────────────────────────────────┘
                                   │ JSON messages
┌──────────────────────────────────▼──────────────────────────────────────┐
│  Host (Node.js)                                                          │
│  HttpServer ── static client/dist, /health, /qr                          │
│  WsServer ──── ConnectionManager ── RoomRegistry                         │
│                                   └── Room (30 Hz fixed loop)            │
│                                        ├─ LobbyState                     │
│                                        ├─ MatchState (authoritative)     │
│                                        ├─ Systems: movement, combat,     │
│                                        │   ai, traps, loot, rounds,      │
│                                        │   perks, boss, suddenDeath      │
│                                        └─ SnapshotEncoder (15 Hz)        │
│  shared/ ←── same constants, types, map data, pure helpers ──→ client    │
└──────────────────────────────────────────────────────────────────────────┘
```

**Key rule:** the server owns truth. The client owns *presentation* and *prediction of its own
avatar only*. Any visual the client invents (muzzle flash, casing, predicted tracer) is
cosmetic and cannot change HP, score, or positions of other entities.

### 1.1 Monorepo layout

```
MiniKnights/
├── package.json                # single manifest (workspaces unusable on this mount; see roadmap)
├── tsconfig.base.json          # strict, ES2022, path aliases
├── .eslintrc.cjs / eslint.config.js
├── docs/                       # these documents
├── shared/
│   ├── package.json
│   ├── src/
│   │   ├── index.ts
│   │   ├── constants.ts        # tick rates, sizes, physics, timeouts
│   │   ├── types.ts            # ids, enums, entity/message types
│   │   ├── protocol.ts         # message constructors + runtime guards
│   │   ├── math.ts             # vec helpers, clamp, rng (mulberry32), angles
│   │   ├── collision.ts        # circle-tile, segment-tile, circle-circle, spatial hash
│   │   ├── character.ts        # one base body + 7-slot look catalog
│   │   ├── skills.ts           # 4 skill loadouts + base stat modifiers
│   │   ├── weapons.ts          # 14 weapons
│   │   ├── perks.ts            # 16 perks
│   │   ├── enemies.ts          # enemy archetypes
│   │   ├── maps/
│   │   │   ├── types.ts        # TileMap, RoomDef, PropDef
│   │   │   ├── tiles.ts        # tile enum + properties
│   │   │   ├── arena_foundry.ts
│   │   │   ├── arena_ruins.ts
│   │   │   ├── dungeon.ts      # deterministic 3×3 generator
│   │   │   └── validate.ts     # reachability, spawn safety, prop sanity
│   │   └── sim/
│   │       ├── movement.ts     # shared step for prediction & authority
│   │       ├── ballistics.ts   # projectile integration helpers
│   │       └── rng.ts
│   └── test/                   # vitest
├── server/
│   ├── package.json
│   ├── src/
│   │   ├── index.ts            # boot: http + ws + ip detect + banner
│   │   ├── config.ts
│   │   ├── http.ts             # static serving, /health
│   │   ├── net/
│   │   │   ├── connection.ts   # socket wrapper, rate limit, heartbeat
│   │   │   ├── discovery.ts    # UDP room beacons (port 41234)
│   │   │   ├── manager.ts      # routing, room registry
│   │   │   └── codec.ts        # snapshot encode, message validation
│   │   ├── room/
│   │   │   ├── room.ts         # lifecycle, loop, arena vote, PvP snapshots
│   │   │   ├── gamematch.ts    # shared match interface (coop + arena adapters)
│   │   │   ├── state.ts        # PlayerEnt and room-level state
│   │   │   ├── input.ts        # input validation/clamping
│   │   │   ├── match.ts        # Phase 3 match container (legacy tests)
│   │   │   ├── arena/          # Phase 5 PvP, one concern per file
│   │   │   │   ├── arenaMatch.ts  # round/match/draft/sudden-death state machine
│   │   │   │   ├── setup.ts       # spawns, shields, fighters, weapon reset
│   │   │   │   ├── combat.ts      # firing, bullets, knockback, props, fire
│   │   │   │   ├── hazards.ts     # crumble, lava/spikes/pads/teleport, invaders
│   │   │   │   ├── crates.ts      # crate tell/ready/mimic, weapon drops
│   │   │   │   ├── draft.ts       # reverse-elimination perk draft
│   │   │   │   ├── perks.ts       # perk math, caps, draft pool
│   │   │   │   └── types.ts       # Fighter/ArenaHost contracts
│   │   │   ├── coop/           # Phase 4 dungeon run (boss, waves, loot)
│   │   │   ├── systems/
│   │   │   │   ├── players.ts
│   │   │   │   ├── projectiles.ts
│   │   │   │   ├── enemies.ts
│   │   │   │   ├── props.ts     # crates, barrels, traps, pads
│   │   │   │   ├── loot.ts
│   │   │   │   └── boss.ts
│   │   │   └── snapshot.ts
│   │   └── util/
│   │       ├── ip.ts           # os.networkInterfaces ranking
│   │       ├── logger.ts
│   │       └── qr.ts
│   └── test/                   # ws integration + bots
├── client/
│   ├── package.json
│   ├── vite.config.ts          # proxy /ws → 8080 in dev
│   ├── index.html
│   ├── public/                 # favicon only (SVG generated inline, no PNG)
│   ├── src/
│   │   ├── main.ts             # Phaser boot + scene registry
│   │   ├── config.ts
│   │   ├── scenes/
│   │   │   ├── BootScene.ts    # asset generation, progress
│   │   │   ├── MenuScene.ts    # minimal home: hero, play, icon actions
│   │   │   ├── ProfileScene.ts # identity, stats, skill, match history
│   │   │   ├── InventoryScene.ts # cosmetic browser, preview, equip
│   │   │   ├── SettingsScene.ts  # audio, graphics, controls
│   │   │   ├── HostScene.ts    # IP, QR, room
│   │   │   ├── JoinScene.ts
│   │   │   ├── LobbyScene.ts
│   │   │   ├── GameScene.ts    # world render + systems wiring
│   │   │   ├── HudScene.ts     # overlay UI
│   │   │   ├── NetGameScene.ts # LAN PvP/co-op match scene (prediction, events, slow-mo)
│   │   │   ├── NetHudScene.ts  # vitals + touch overlay shared by both modes
│   │   │   ├── PvpHudScene.ts  # score pips, round timer, draft cards, results
│   │   │   ├── CoopHudScene.ts # dungeon HUD (floor, blessings, revive)
│   │   │   ├── ResultsScene.ts
│   │   │   └── SandboxScene.ts # Phase 2 offline arena
│   │   ├── art/
│   │   │   ├── palette.ts
│   │   │   ├── pixel.ts        # PixelCanvas helpers
│   │   │   ├── sprites.ts      # player/enemy/prop generators
│   │   │   ├── tiles.ts
│   │   │   ├── icons.ts
│   │   │   ├── fx.ts           # particles, glows, light textures
│   │   │   └── textures.ts     # registry + audit
│   │   ├── audio/
│   │   │   ├── synth.ts        # oscillators/noise/envelopes
│   │   │   ├── sfx.ts          # 26 recipes
│   │   │   └── music.ts
│   │   ├── net/
│   │   │   ├── NetClient.ts    # ws lifecycle, reconnect, ping, recent rooms
│   │   │   ├── joinLink.ts     # miniknights:// link parse/build
│   │   │   ├── deepLinks.ts    # cold/warm app links → pending join
│   │   │   ├── discovery.ts    # native UDP room-browser bridge
│   │   │   ├── protocol.ts     # typed send/receive
│   │   │   ├── Predictor.ts    # local movement + reconciliation
│   │   │   ├── Interpolator.ts # snapshot buffer + render clock
│   │   │   ├── NetView.ts      # player/entity interpolation and events
│   │   │   ├── ArenaEntities.ts# crate, drops, invaders, fire, crumble tell
│   │   │   └── CoopView.ts     # dungeon props/enemies/boss events
│   │   ├── game/
│   │   │   ├── WorldView.ts    # entity view registry (pools)
│   │   │   ├── ArenaView.ts    # arena tiles, props, live tile repaint
│   │   │   ├── CameraRig.ts
│   │   │   ├── Lighting.ts
│   │   │   ├── Juice.ts        # hit-stop, numbers, casings, particles
│   │   │   └── Minimap.ts
│   │   ├── input/
│   │   │   ├── InputRouter.ts  # merges touch + kb/m
│   │   │   ├── TouchControls.ts
│   │   │   └── KeyboardMouse.ts
│   │   └── ui/
│   │       ├── theme.ts
│   │       ├── widgets.ts      # buttons, bars, cards
│   │       └── safeArea.ts
│   └── capacitor.config.ts (Phase 6)
├── android/                    # generated by Capacitor in Phase 6
└── tools/
    ├── gen-assets.ts           # optional PNG export for art review
    ├── bots.ts                 # PvP load-test bots
    ├── coopsoak.ts             # Phase 4 co-op soak entry point (spawn, runs, rematch)
    ├── soakcheck.ts            # per-tick desync + loot/shrine invariant checker
    ├── coopbot.ts              # headless co-op client: socket, latency/loss, snapshots
    ├── botbrain.ts             # co-op bot AI: revive > fight > loot > route
    └── coopnav.ts              # tile BFS, door routing, solid-tile queries
```

### 1.2 Module boundaries

| Layer | May import | Must not import |
|---|---|---|
| `shared` | only `shared` | `client`, `server`, DOM, `fs` |
| `server` | `shared`, node stdlib, `ws` | `client` |
| `client` | `shared`, Phaser, DOM | `server` |
| `client/art` | `shared/constants` | `net`, `game` |
| `server/room/systems` | `shared`, room state | `ws` sockets directly |

`shared` must stay isomorphic: no `window`, `document`, `node:fs`.

---

## 2. Server Architecture

### 2.1 Boot sequence

1. Read env: `PORT` (8080), `HOST` (0.0.0.0), `TICK_RATE` (30), `MAX_ROOMS` (20), `LOG_LEVEL`.
2. Detect LAN IPv4 addresses, rank (192.168.* > 10.* > 172.16–31.* > others; skip VPN/tun).
3. Start HTTP server: static `client/dist` with cache headers, `/health`, SPA fallback to
   `index.html` for unknown non-file routes.
4. Attach `ws` on path `/ws` with `maxPayload: 16 KiB`.
5. Start room registry sweeper (empty rooms disposed after 60 s).
6. Print a banner: local URL, LAN URLs, room code hint, QR (ASCII for terminal).

### 2.2 Room lifecycle

```
        create            all ready + host start
IDLE ──────────► LOBBY ─────────────────────► PLAYING
                   ▲                             │
                   │        match end            │
                   └─────────────────────────────┘
PLAYING ──(all humans gone)──► DISPOSING ──► (registry delete)
```

- `LOBBY`: players join/leave, skill select, look display, ready, mode and map vote.
- `PLAYING`: fixed loop runs; late joiners are rejected (v1) with `MATCH_IN_PROGRESS`.
- Pause: only host; server stops advancing sim but keeps heartbeats; 3-2-1 resume.
- A room has: code, mode, hostId, players map, match state, tick counter, seed, RNG.

### 2.3 Fixed tick loop

Use an accumulator against `performance.now()` (monotonic), never `setInterval` alone.

```ts
const STEP_MS = 1000 / 30;
let acc = 0, last = now();

function frame() {
  const t = now();
  acc += Math.min(t - last, 250); // clamp after tab/app suspend
  last = t;
  let steps = 0;
  while (acc >= STEP_MS && steps < 5) {   // max 5 catch-up steps
    room.tick();                          // fixed dt = 1/30
    acc -= STEP_MS;
    steps++;
  }
  if (steps === 5) acc = 0;               // drop backlog, log a warning
  setTimeout(frame, 1);
}
```

`room.tick()` order is deterministic and documented:

1. Drain validated input queue (one input per player per tick, latest wins, cap queue 4).
2. Update player intent: movement, dash state, aim, fire requests, reload, swap.
3. Step projectiles (swept segment), resolve hits in spawn order.
4. Step enemies/AI and boss; resolve contact damage.
5. Step props (traps, barrels fuses, crumbling tiles), loot, pickups.
6. Resolve explosions (queue, chain reactions with depth cap 6).
7. Apply damage events, deaths, downs/revives, kill credit.
8. Mode logic: waves, room clear, round timer, sudden death, draft transitions.
9. Increment tick; encode a snapshot every tick in PvP (30 Hz) and every 2nd tick in co-op (15 Hz); broadcast.
10. Telemetry sample every 30 ticks.

### 2.4 Snapshot encoding

- Send on even ticks → 15 Hz.
- Entities are tuples, rounded: positions 0.1 px, velocities integer, rotation 0.01 rad.
- Only entities within `interestRadius` (1400 px) of a player are sent to that player, plus all
  players and objective props. This keeps 6-player matches under 6 KB.
- Delta encoding is **not** used in v1 (LAN bandwidth is sufficient); the encoder is isolated so
  it can be added later without protocol changes.

### 2.5 Entity ID allocation

- Players: stable `p1..p6` mapped to numeric 1–6.
- Server-spawned entities: monotonic `uint32` from 1000, never reused within a match.
- Client-side cosmetic entities (casings, particles) have negative/local IDs and never appear on
  the wire.

---

## 3. Client Architecture

### 3.1 Scene flow

```
BootScene (generate art/audio, audit textures)
   → MenuScene → HostScene / JoinScene → LobbyScene → NetGameScene (+ PvpHud / CoopHud)
   → PauseScene (back button / ESC, overlays the live match)
   → SandboxScene (dev only, no network)
```

`NetGameScene` never owns gameplay truth. It owns `NetView` / `ArenaEntities`, `CameraRig`,
`Lighting`, `Juice`, and `InputRouter`; the HUD is a separate scene so pausing the match scene
freezes the world view without tearing down the overlay.

Phone joins can skip manual typing: the host server broadcasts joinable rooms on UDP `41234`,
and the Join screen lists them for tap-to-join. The lobby QR still encodes
`miniknights://join?code=...&host=...`; Android delivers it through `App.getLaunchUrl` or
`appUrlOpen`, `deepLinks.ts` queues it, and Menu/Join/Lobby consume it and auto-connect. The
same queue is left untouched while a match is running. `mk.recent.v1` keeps the last host and
code so the menu can rejoin in one tap.

### 3.2 Render pipeline per frame

1. Sample input (touch/keyboard) → build `InputFrame` (seq++ at 30 Hz).
2. Predict own avatar (shared `stepMovement`) with the same fixed dt.
3. Send input (with last 3 frames for redundancy).
4. Advance render clock; interpolate remote entities at `serverTime - INTERP_DELAY`.
5. Update view sprites, camera look-ahead, lighting RT (20 Hz), minimap (10 Hz).
6. Draw HUD in `HudScene` (separate camera, unaffected by world effects).

### 3.3 Rendering budget

| Item | Budget |
|---|---|
| Draw calls | ≤120 |
| Dynamic lights | ≤24 additive sprites, no per-pixel Light2D pipeline on mobile |
| Particles | ≤120 visible (pool 512) |
| Text objects | ≤30 (pooled bitmap text for damage numbers) |
| Texture atlases | Generated `RenderTexture` sheets, ≤8 textures of 1024² |

---

## 4. WebSocket Protocol

### 4.1 Envelope & versioning

Every message is a JSON object with `t` (type) and, for client→server, optional `n` (nonce).
Protocol version `v = 4` is exchanged in `hello`; mismatches are rejected with `ERR_VERSION`.
One shared base body is used by every player; identity is the packed cosmetic
`look` (seven 4-bit slots) plus a `skill` loadout index.
Server ignores unknown fields. All numbers must be finite and within documented ranges.

### 4.2 Client → Server messages

```ts
type Mode = 'coop' | 'pvp';

type C2S =
  | { t: 'hello';   v: 5; name: string; look?: number; skill?: number; token?: string }
  | { t: 'create';  mode: Mode; mapId?: string }
  | { t: 'join';    code: string }
  | { t: 'profile'; name?: string; look?: number; skill?: number }  // lobby edits
  | { t: 'ready';   ready: boolean }
  | { t: 'start' }
  | { t: 'input';  seq: number; mx: number; my: number; ax: number; ay: number; btn: number; dt: number }
  | { t: 'swap';   slot: 0 | 1 }
  | { t: 'ping';   ts: number }
  | { t: 'kick';   playerId: number }
  | { t: 'choose'; index: number }        // weapon/shrine pickup or perk card
  | { t: 'vote';   arenaId: string }      // PvP lobby arena vote
  | { t: 'rematch' }                      // host only, after matchEnd
  | { t: 'leave' };
```

`input` fields:

| Field | Range | Meaning |
|---|---|---|
| `seq` | 0..2^31 | Monotonic per client, used for ack/reconciliation |
| `mx,my` | −1..1 | Move axis, normalized server-side if length >1 |
| `ax,ay` | −1..1 | Aim axis in world space, applied verbatim when `aimActive` is set; otherwise the last heading is kept |
| `btn` | bitmask | 1 fire, 2 dash, 4 reload, 8 skill, 16 firePressed(edge), 32 aimActive |
| `dt` | 1..3 | Ticks this input covers (for lossy links); server clamps |

### 4.3 Server → Client messages

```ts
type S2C =
  | { t: 'welcome'; v: 5; playerId: number; token: string; tickRate: 30; snapRate: 15; serverTime: number; name: string }
  | { t: 'room';    room: RoomView; youId: number }
  | { t: 'start';   match: MatchStart }
  | { t: 'snap';    tick: number; ack: number; time: number; you: YouState; ents: Ent[]; ev: Ev[];
                    run?: RunState; pvp?: PvpState }
  | { t: 'choices'; kind: 'weapon' | 'shrine' | 'perk'; items: ChoiceItem[] }
  | { t: 'matchEnd'; winnerId: number | null;
                    stats: { id: number; name: string; kills: number; deaths: number }[] }
  | { t: 'pong';    ts: number; serverTime: number }
  | { t: 'err';     code: string; message: string }
  | { t: 'kick';    reason: string };
```

```ts
interface RoomView {
  code: string; mode: Mode; hostId: number; state: 'lobby'|'playing'|'results';
  mapId: string; players: LobbyPlayer[];
  arenaId?: string;                                // PvP: current vote (host tie-break)
  votes?: { playerId: number; arenaId: string }[]; // PvP: every ballot
}
interface LobbyPlayer {
  id: number; name: string; look: number; skill: number; ready: boolean;
  connected: boolean; ping: number; slot: number; host: boolean;
}
interface MatchStart {
  mode: Mode; mapId: string; seed: number; startTick: number;
  players: { id: number; name: string; look: number; skill: number; spawn: {x:number;y:number} }[];
  round: number; durationMs: number; floor?: number; arenaId?: 'foundry'|'ruins';
}
interface YouState {
  id: number; hp: number; maxHp: number; weapons: [WeaponState, WeaponState]; active: 0|1;
  dashCd: number; dashMax: number; alive: boolean; downed: boolean; perks: string[];
}
interface WeaponState { id: string; ammo: number; reserve: number; reloading: boolean; reloadMs: number; mag?: number }
```

PvP state rides in every snapshot (`pvp`): round, phase (`intro`/`fight`/`sudden`/`result`/`draft`),
timer, crate state, per-player score/alive/perks, elimination order, the active draft hand and the
final-kill freeze. The perk draft reuses `choices` with `kind: 'perk'`, sent only to the current
picker, so no card list leaks to players who are not choosing.

### 4.4 Entity tuple

```ts
// [id, kind, x, y, vx, vy, rot, hp, maxHp, state, flags, aux]
type Ent = [number, EntKind, number, number, number, number, number, number, number, number, number, number];

enum EntKind { Player=1, Bullet=2, Enemy=3, Pickup=4, Prop=5, Explosion=6, Boss=7, Sentry=8, Effect=9 }
```

| Index | Name | Notes |
|---|---|---|
| 0 | id | Stable per match |
| 1 | kind | `EntKind` |
| 2,3 | x,y | World px, 0.1 precision |
| 4,5 | vx,vy | px/s, integer |
| 6 | rot | radians, 0.01 precision (aim/projectile direction) |
| 7,8 | hp,maxHp | Omitted/0 for non-damageable |
| 9 | state | Kind-specific enum (e.g. player: 0 idle,1 walk,2 dash,3 downed; trap: 0 down,1 up) |
| 10 | flags | bit 1 firing, 2 invulnerable, 4 hidden, 8 burning, 16 reloading, 32 boss-shielded |
| 11 | aux | Kind-specific: weapon index, projectile type, prop subtype, team, enemy type |

### 4.5 Event tuple (cosmetic, non-authoritative)

```ts
// [kind, x, y, a, b, c]
type Ev = [EvKind, number, number, number, number, number];
enum EvKind {
  Shot=1, Hit=2, Kill=3, Explosion=4, CrateBreak=5, Pickup=6, Dash=7,
  Reload=8, TrapFire=9, BarrelChain=10, RoundStart=11, RoundEnd=12,
  PerkPicked=13, BossPhase=14, SlowMo=15, Revive=16, Down=17, Spawn=18,
  Mimic=19, SuddenDeath=20, Crumbling=21, ShieldBreak=22, Skill=23
}
```

Events are sent once and are safe to drop. The client must never derive HP from events alone.

### 4.6 Validation rules

- `name`: trim, 1–12 visible chars, strip control chars, collapse spaces, fallback `Knight-42`.
- `code`: exactly 4 chars from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no I/O/0/1).
- `look`: must re-encode exactly to the same 32-bit value (every slot in range).
- `skill`: sanitised to a valid `SKILLS` index (falls back to 0).
- `mapId`, `perkId`, `weaponId`: must exist in shared registries.
- `mx,my,ax,ay`: finite, clamped to [−1,1]; zero-length aim allowed.
- `seq`: must be > last processed seq (else ignored, not an error).
- `btn`: unknown bits masked off.
- Rate limit: token bucket 120 msg/s, burst 60; violation → close 1008.
- Unknown `t` → `err UNKNOWN_MESSAGE`, count strikes; 5 strikes → close.

---

## 5. Netcode Design

### 5.1 Simulation contract

Both sides run `stepMovement(state, input, dt)` from `/shared/sim/movement.ts` with `dt = 1/30`.
Constants (accel 2400 px/s², friction 1800 px/s², max speed per class, dash 150 px over 0.18 s,
i-frames 0.22 s) live in `shared/constants.ts`. No client-only tuning.

### 5.2 Client-side prediction

```
pendingInputs: InputFrame[]        // unacked, max 90
onFrame():
  input = sampleInput(); seq++
  predicted = stepMovement(predicted, input, DT)
  send({t:'input', ...input})
  pendingInputs.push(input)
onSnapshot(snap):
  // authoritative position for own player
  serverState = decodeOwnPlayer(snap)
  ack = snap.ack
  drop pendingInputs where seq <= ack
  replay = serverState
  for (input of pendingInputs) replay = stepMovement(replay, input, DT)
  error = distance(predicted, replay)
  if error < 0.5px: predicted = replay (silent)
  else if error < 24px: predicted = lerp(predicted, replay, 0.25)  // smooth correction
  else: predicted = replay; log WARN_PREDICTION_SNAP
```

- Perks, blessings and hazard slows change the authoritative speed. `YouState.speedMul` carries
  the effective factor so the client predicts at the same pace instead of rubber-banding.
- Residual corrections are drawn as a decaying visual offset (`renderX`/`renderY`), so a few
  pixels of reconciliation error glide out over ~50 ms instead of snapping. Corrections larger
  than 40 px (respawn, round reset) still read as a snap.
- Dash, reload and swap are **not** predicted for authority; they are predicted visually and
  confirmed by `YouState`. If rejected (cooldown), the view snaps back with a brief flash.
- Firing is authoritative: bullets are spawned by the server and the muzzle flash, short tracer
  streak and casing play when the `Shot` event arrives (one round trip, one tick on a LAN).
  They are drawn from the **live predicted knight**, not from the position stored in the event,
  because that position is already a render buffer old. The *direction* is the event's angle:
  that is the exact angle the server built the bullet with, whereas the live aim may have moved
  on by the time the snapshot lands.
- Your own bullets are drawn on the predicted clock. The interpolated position is projected
  forward along its velocity by the render delay (minus the part of a tick the drawn knight is
  still smoothing through), so a shot fired while strafing leaves the muzzle instead of trailing
  behind the player. Remote bullets keep the delayed position, since their shooter is delayed too.
  (`client/src/net/bulletLead.ts`.)

### 5.3 Interpolation

```
renderTime = serverTimeEstimate - INTERP_DELAY
// PvP: 50 ms at 30 Hz snapshots. Co-op: 100 ms at 15 Hz snapshots.
find snapshots A,B with A.time <= renderTime <= B.time
alpha = (renderTime - A.time) / (B.time - A.time)
pos = lerp(A.pos, B.pos, alpha)   // for local player use predicted pos instead
rot = lerpAngle(A.rot, B.rot, alpha)
```

- 50 ms is one and a half 30 Hz frames: enough that a future frame is always in hand (so a
  player is never held at its last spot), and the least delay a shooter can be asked to lead a
  strafing target by. Every millisecond here is also a millisecond of lag compensation the
  server has to rewind, so the two are kept as small as the buffer allows. The buffer grows to
  `max(age + 24 ms, base + measured jitter)` up to `INTERP_DELAY_MAX_MS` (160 ms) when frames
  arrive late.

- Buffer 3 snapshots (target). If buffer starves: hold last position and extrapolate ≤100 ms
  using velocity, then freeze (never extrapolate through walls visually).
- `serverTimeEstimate` comes from the ping offset (median of 8), applied to `performance.now()`.
  Both ends time their snapshots from a monotonic clock (`serverMs()` on the server,
  `performance.now()` in the client), so an NTP step on either phone cannot move the timeline
  and freeze every remote body.
- The render clock only moves forward: a re-estimated offset may slow or speed the clock, but
  never drags it backwards, which used to replay snapshots in reverse and look like flicker.
- Easing is capped: if the clock falls more than one buffer (200 ms) behind the target it snaps
  forward instead of easing. Slow-motion and a backgrounded tab both leak real time, and
  recovering 0.9 s at the 18% ease would mean seconds of fighting a world older than the
  server's, where lag compensation can no longer place your shots.
- Teleporting entities (revive, teleporter, respawn) set `flags` bit 64 → snap instead of lerp.

### 5.4 Lag compensation

- Server keeps a 600 ms ring buffer (18 ticks) of player hitboxes and solid prop states.
- A shot rewinds the target to the snapshot time the shooter drew it from:
  `lag = rtt/2 + (serverNow - visualClock)`, clamped to `LAG_COMP_MAX_MS` (180 ms). The client
  reports the *actual* render skew, not the nominal buffer, so a clock still catching up cannot
  make bullets land behind a moving target.
- Projectiles keep the lag they were fired with (`b.lag`) and rewind the target along their
  flight. A shot therefore checks the same world the shooter saw, and a target that runs still
  has to be led.
- Rewind only affects hit tests, never movement or damage dealt to the shooter.

### 5.5 Input buffering & loss

- Client sends one input per fixed 30 Hz step. A frame hitch can emit two or three inputs at
  once, so the server buffers them per player (`inputQueue`) instead of overwriting the last.
- Server consumes exactly one input per simulation tick and acknowledges that seq. Acking on
  receipt would let the client drop an input the server had not stepped yet, which read as the
  local knight snapping backwards on every burst.
- The queue is capped at 8. On overflow the oldest commands are discarded and acknowledged, so
  the client stops replaying them; the next snapshot corrects the missing step.
- Inputs are still drained during intro, draft, result and downed states, so acks stay current
  and the queue cannot accumulate stale movement.
- If no input arrives for 500 ms, the player decelerates to idle; 10 s → disconnect.

### 5.6 Reconciliation of non-movement state

HP, ammo, cooldowns, perks, gold, score: **server only**. Client displays `YouState` directly
with local cosmetic smoothing (HP bar lerps, ammo counts snap). No client-side damage prediction.

### 5.7 Disconnect / reconnect

- Each client receives a `token` (random 128-bit hex) at `welcome`, kept in memory.
- On socket close, client shows overlay and retries every 1 s for 20 s with
  `{t:'hello', token}`.
- Server keeps a disconnected player's slot for 20 s if the match is <90 s old; on reconnect it
  re-binds the socket, resends `start` + full snapshot.
- After 20 s: co-op player becomes a downed ghost and is removed after bleed-out; PvP player is
  eliminated for the round and the match continues.

---

## 6. Simulation Systems

### 6.1 Collision

| Test | Method |
|---|---|
| Circle vs tile grid | Sample tiles in AABB, resolve per-axis (X then Y), radius 11 for players, 9 for enemies |
| Projectile vs tile | Segment vs tile AABB (DDA), earliest hit, reflect if bouncy |
| Circle vs circle | Squared distance, mass-weighted separation for players (no overlap stacking) |
| Explosion | Radius check with line-of-sight tile raycast (walls block) |
| Broadphase | Uniform spatial hash, cell 64 px, rebuilt each tick for entities |

Players collide with: walls, pillars, closed doors, crates, barrels. Players do **not** collide
with each other (soft push only) to avoid door jams. Projectiles collide with players of hostile
faction, enemies, props with `blocksBullets`, and walls.

### 6.2 Map loading

- Maps are plain data: `width`, `height`, `tileSize=32`, `tiles: Uint8Array`, `props[]`,
  `spawns[]`, `rooms[]`, `theme`.
- The client builds a static `RenderTexture` for the whole floor once (chunked into 512² tiles
  for memory) and a collision grid from the same data. Destructible tiles/props are separate
  sprites above the static layer.
- Server builds only the collision grid and prop list — no rendering data.
- `validateMap()` runs in unit tests and at server boot: dimensions, spawn walkability,
  reachability flood fill, door alignment, prop overlap, crate count.

### 6.3 Determinism & RNG

- Server uses `mulberry32(seed)` per match; all random choices (loot, crits, spawn jitter) go
  through it. Seed is sent in `start` for reproducible replays/debug.
- Simulation uses fixed dt; no `Math.random()` in server systems (lint rule bans it outside
  `shared/rng`).
- Float determinism across platforms is not required because only the server simulates; the
  client predicts only its own avatar with the same constants.

### 6.4 Damage pipeline

```
DamageEvent { target, source, amount, type, knockback, flags }
 → immunity/i-frame check
 → armor/shield/perk modifiers (server)
 → apply HP, clamp
 → emit Hit event, spawn damage number data
 → if hp <= 0: death/down, kill credit, on-death perks, loot drop
```

Damage is batched per tick and applied in deterministic order (entity id ascending) so
simultaneous kills resolve consistently.

### 6.5 Anti-cheat posture

Server ignores client positions, damage, cooldowns, and hit claims. Clients only send intent.
Speed/teleport sanity checks log and clamp. No obfuscation (LAN with friends); the goal is
fairness, not hostility.

### 6.6 PvP arena systems

`ArenaMatch` (server) owns the whole match state machine and mutates its own copy of the map:

- **Phases:** `intro` (3 s, spawn shields) → `fight` (60 s) → `sudden` → `result` (2.5 s) →
  `draft` (12 s per picker) → next round. First to 5 round wins takes the match; a disconnect
  ends the current round immediately and can finish the match 1v0.
- **Crates:** one pedestal at the map centre. 2 s tell, 15 s ready, 12% mimic. A normal crate
  drops an epic power weapon; a mimic bites for 30 HP, shocks nearby players and still drops.
- **Dash shove:** a dashing fighter pushes a nearby fighter with 420 impulse. If the victim hits
  a wall inside 0.45 s it takes 6 extra damage; lava/chasm/spike deaths credit the last attacker
  inside a 5 s window.
- **Sudden Death:** at 60 s the outer ring telegraphs for 1 s then turns to lava, ring by ring;
  at 75 s three invaders spawn at the centre; from 110 s a 10-damage pulse hits everyone every
  5 s. The server only sends tile coordinates in events; clients repaint the same tiles.
- **Perk draft:** reverse elimination order (last out picks first, round winner last), three
  unique cards per hand, 12 s auto-pick, stack caps enforced server-side. `choices` is sent only
  to the picker.
- **Final kill:** when one fighter remains, the server freezes inputs for 1.2 s and emits
  `EV.Slowmo`; clients run their presentation clock at 0.25× with a 1.35× zoom, white flash and
  a pitch-shifted stinger, then show the round result.

The client keeps the arena map in `ArenaView` (static tiles, props, in-place `setTile` and
`breakProp`), draws dynamic objects in `ArenaEntities` (crate, weapon drops, invaders, fire,
crumble telegraph) and puts PvP UI in `PvpHudScene` on top of `NetHudScene`.

---

## 7. Error Handling & Diagnostics

| Case | Behavior |
|---|---|
| WS parse error | `err BAD_JSON`, strike; log with socket id |
| Version mismatch | `err VERSION`, close 1002 with readable message |
| Room not found | `err NO_ROOM`, stay on join screen |
| Room full | `err ROOM_FULL`, show slots |
| Match in progress | `err IN_PROGRESS`, offer spectate later (v2) |
| Client exception | Phaser scene error boundary → overlay with "Return to menu" + log |
| Asset generation failure | BootScene catches, shows diagnostic panel, never blank |
| Server tick overrun | Log `TICK_OVERRUN` with ms and entity counts, skip catch-up |
| Socket backpressure | `bufferedAmount > 256 KiB` → drop snapshots for that client, log |

Logging format: `[HH:MM:SS.mmm] LEVEL room=ABCD player=3 event=... msg=...` to stdout. Client
uses `console.warn/error` with a `[MK]` prefix and an in-game debug overlay (3-finger tap).

---

## 8. Configuration

| Key | Default | Where |
|---|---|---|
| `PORT` | 8080 | env |
| `TICK_RATE` | 30 | env/shared |
| `SNAP_RATE` | 15 | shared |
| `INTERP_DELAY_MS` | 100 | shared (co-op) |
| `PVP_INTERP_DELAY_MS` | 50 | shared (PvP) |
| `ROOM_IDLE_TIMEOUT_MS` | 60000 | server |
| `RECONNECT_WINDOW_MS` | 20000 | shared |
| `MAX_MSG_PER_SEC` | 120 | server |
| `VITE_WS_URL` | same-origin `/ws` | client env |

Client override for Capacitor: if `window.__MK_HOST__` is set (from the saved host address in
WebView `localStorage`), connect to `ws://<host>:8080/ws`; otherwise same-origin.

---

## 9. Dev & Build Workflow

```bash
npm install                 # single root manifest (see 05 roadmap, Phase 2 deviations)
npm run dev                 # server (tsx watch) + vite (5173, proxy /ws)
npm run build               # typecheck → client vite build (client/dist)
npm run start               # tsx server, serves client/dist on 8080
npm run verify              # typecheck + unit/map/protocol tests
npm run test:server -- --mode pvp --bots 6 --minutes 10   # PvP soak (Phase 5 gate)
npm run test:server -- --mode coop --bots 4 --seconds 120 # short co-op bot match
npm run soak:coop           # Phase 4 co-op soak (4 bots, 15 min, 100 ms RTT, 5% loss)
npm run gen:brand           # regenerate Android icons + splashes
npm run cap:sync            # copy client/dist + plugins into android/
npm run android:apk         # build + sync + gradlew assembleDebug
```

Dev uses two ports (5173 Vite, 8080 server). Production uses one (8080). Android always uses the
production single-port build.

### 9.1 Android shell

`capacitor.config.ts` wraps `client/dist` with app id `com.miniknights.game`. The native project
is committed under `android/`; copied web assets, Gradle output and generated plugin files are
ignored. `client/src/native.ts` is the only bridge: it lazily imports `@capacitor/app` (lifecycle
and back button) and `@capacitor-community/keep-awake`, and is a no-op on the web.
`client/src/net/discovery.ts` registers the local `LanDiscovery` plugin;
`LanDiscoveryPlugin.java` listens for room beacons on UDP `41234` and is registered in
`MainActivity`. Browsers skip it and keep manual/QR joins.

- `NetGameScene` pauses the local scene when the app backgrounds and runs a 3-2-1 resume; the
  authoritative server keeps simulating.
- One `backButton` listener (`client/src/back.ts`) walks the running scenes from the top down and
  calls the first `handleBack()`. Menus go back one screen, the root menu closes the app, and in a
  match back opens `PauseScene` (RESUME / LEAVE MATCH). This replaced per-scene listeners because
  the App plugin silently swallows back when no JS listener exists.
- The APK carries the authoritative server. `npm run build:mobile` bundles `server/src/mobile.ts`
  (the room manager + `/ws`, without static file hosting) into `client/dist/nodejs/index.js`, and
  the Capacitor Node.js plugin runs it on a background thread when the player taps **RUN SERVER**.
  Guests still connect to `ws://<host-ip>:8080`; the hosting phone connects to `127.0.0.1:8080`.
  `server/src/net/socket.ts` owns the upgrade/heartbeat wiring so the desktop server and the phone
  server cannot drift apart. While at least one joinable lobby exists, `server/src/net/discovery.ts`
  broadcasts the room list on UDP `41234`; guests list it in **ROOMS NEARBY** and tap to join.
- `client/src/net/phonehost.ts` holds the address rules (`isLoopbackAddress`, `phoneHostAddress`,
  `guestHint`) so a typed PC address is never mistaken for "host here".
- A browser page served by the server keeps using its own origin. In the APK the Host and Join
  screens ask for a server address (`ip:8080`) and remember it; a blank field means "host on this
  phone" and boots the embedded server first.
- `MainActivity` draws edge to edge (`WindowCompat.setDecorFitsSystemWindows(false)`) and hides
  the status and navigation bars with `WindowInsetsControllerCompat`; bars come back transiently
  on an edge swipe so the back gesture still works. The bars are hidden again on every focus
  change, which covers the keyboard and resume.
- The manifest requests landscape, fullscreen, cleartext LAN traffic and a wake lock; the
  network security config allows cleartext because the host is a private address.
- The canvas is not locked to 16:9. `client/src/view.ts` picks a width from the device aspect
  (960x540 design, up to 1600 wide) and the gameplay camera uses the extra width. UI scenes keep
  the 960-wide layout centred by scrolling their camera, so menus and HUD never stretch. Touch
  buttons anchor to the real screen edge, and full-bleed backdrops/overlays use `uiLeft()` /
  `uiWidth()` so no strip is left uncovered.
- Launcher icons and splashes are generated by `tools/brand.ts` into the five mipmap densities
  and the portrait/landscape drawable sets.

CI: `.github/workflows/android.yml` installs JDK 21 + SDK 36 + NDK 27.3 + CMake 3.22 (the Node
runtime compiles a JNI shim), runs `npm ci`, `npm run verify`, `npm run build` (client + phone-host
bundle), `npx cap sync android` and `./gradlew assembleDebug`, then uploads
`miniknights-debug.apk` as an artifact. The APK packages only the `arm64-v8a` Node binary.

---

## 10. Testing Strategy

| Test | Tool | Gate |
|---|---|---|
| Math/collision/ballistics unit | Vitest | 90% lines in `shared` |
| Map validation | Vitest | all maps pass reachability |
| Protocol guards | Vitest | fuzz 1,000 frames, zero throws |
| Snapshot size | Vitest | ≤6 KB for 6 players/80 entities |
| Lobby integration | node ws bots | create/join/ready/start/kick |
| Reconnect | bot kill/resume | control restored <2 s |
| Soak (PvP transport) | 6 bots 10 min per phase gate, 60 min in Phase 6 | tick p95 <8 ms, growth <20 MB, ≤120 KB/s |
| PvP arena tests | Vitest on `ArenaMatch` + perk/weapon matrix | rounds, draft, crates, hazards, TTK, 16 perks × 14 weapons |
| PvP flow | node ws bots | vote → start → rounds → draft → matchEnd → rematch |
| Room lifecycle | Vitest | host migration, token rebind, vote/rematch guards |
| Quality tiers | Vitest | `?perf=` override, low tier cheaper lighting/particles, no shadows/casings |
| Co-op soak | 4 bots 15 min, 100 ms RTT, 5% loss | 0 desyncs, 0 loot violations, all rooms, boss phases 1–3 |
| Visual | sandbox scenes | manual checklist per phase |
| Device | 2 phones + PC | phase gates |

---

## 11. Future-Proofing (not v1)

- Binary snapshots (ArrayBuffer) behind the same encoder interface.
- Delta compression and interest management tuning.
- Spectator mode and replays from seed + input log.
- WebRTC data channels for lower latency (server remains authoritative relay).
