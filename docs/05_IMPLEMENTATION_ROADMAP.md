# MiniKnights — Implementation Roadmap (Phases 2–6)

| Field | Value |
|---|---|
| Version | 1.0 (Phase 1 baseline) |
| Date | 2026-11-29 |
| Rule | One phase at a time. No phase starts without explicit user approval. |
| Verification | Every step has a Definition of Done (DoD) that is runnable, not "looks fine". |

> **Status note (0.14.0).** This roadmap is a historical build log. Phase 4 (co-op dungeon)
> and the Phase 5 perk draft were removed from the product: MiniKnights now ships one PvP arena
> mode with no enemies, co-op, dungeon or passive perks. Phase 4 entries below are kept only as
> a record of what was built and then deleted; they are not current behavior.

---

## 0. How to read this document

- **Step IDs** (`P2-03`) are stable; commit messages and bug reports reference them.
- **DoD** is a command plus an observable result. If it cannot be observed, it is not done.
- **Gate** = the phase-end checklist the user approves. Code from the next phase may not be
  written before the gate passes.
- Estimated effort assumes one focused developer-AI pair and a mid-range phone for testing.

### Phase gates at a glance

| Phase | Output | Gate |
|---|---|---|
| 1 | 5 design docs | User approves docs |
| 2 | Offline sandbox: art, audio, 48×36 arena, controls, juice | Browser test on PC + phone |
| 3 | LAN server, lobby, QR join, prediction/interpolation | 2 tabs + 2 phones in one lobby |
| 4 | ~~Co-op dungeon run with boss~~ (removed in 0.14.0) | — |
| 5 | PvP first-to-5 with sudden death, slow-mo | Full match over LAN |
| 6 | Optimized build + APK + README | Installed APK plays over hotspot |

---

## PHASE 1 — Documentation (complete on approval)

**Deliverables**

- [x] `docs/01_GDD.md`
- [x] `docs/02_SRS.md`
- [x] `docs/03_ARCHITECTURE_AND_NETWORKING.md`
- [x] `docs/04_ART_AND_AUDIO_SPEC.md`
- [x] `docs/05_IMPLEMENTATION_ROADMAP.md`

**DoD**

```bash
ls docs/            # 5 files present
grep -c "FR-" docs/02_SRS.md    # > 40 requirements
```

- [ ] Weapon count (14), perk count (16), class count (4), tick rate (30/15 Hz) and map size
      (48×36) are identical across all five docs.
- [ ] User says "Proceed to Phase 2".

---

# PHASE 2 — Core Engine, Procedural Art, Offline Sandbox

**Status: COMPLETE — verified 2026-11-29.** `npm run verify` exits 0, `npm run build` succeeds,
and all four scenes render with 155/155 generated textures and no console errors.

**Goal:** a single-player sandbox that already looks and feels like the final game. No networking.

**Deviations from the original plan (environment + scope)**

- One root `package.json` instead of npm workspaces: this project lives on a `noexec` mount that
  forbids symlinks, so workspace linking cannot run. `tools/run.mjs` resolves tsc/vite/vitest from
  `/root/mk_deps` and falls back to local `.bin` elsewhere.
- Weapons use one 44×14 side-view sprite rotated in code instead of 8 baked angles — same read at
  32 px, 14× fewer textures.
- Enemy sprites are deferred to Phase 4 (the sandbox has no enemies yet); every player, prop, tile,
  pickup and FX texture is generated.
- The tile layer is a single 1536×1152 RenderTexture (not chunks) and lighting is a quarter-res
  CanvasTexture lightmap refreshed at 12.5 Hz — identical output on Canvas and WebGL.
- Skills are listed on the class cards but the SKILL button stays disabled until Phase 4.
- `?scene=juice` is folded into `?scene=sandbox`; juice is always on and damage numbers are a
  settings toggle. Camera shake was removed in 0.9.0.

## P2-01 Scaffold

- [x] Root `package.json` (single manifest — see deviations) with `dev`, `build`, `typecheck`,
      `test`, `verify` scripts.
- [x] `tsconfig.base.json` (strict, `noUncheckedIndexedAccess`, ES2022, `@shared` alias).
- [x] `shared` exports `constants.ts`, `types.ts`, `math.ts`, `rng.ts`, `collision.ts`.
- [x] `client` with Vite + Phaser 3.90, `index.html`, 960×540 FIT scale config.
- [x] `server` placeholder with `/health`, static serving and a LAN IP banner (Phase 3 adds `ws`).
- [x] No `lint` script: TypeScript strict + Vitest are the gate (ESLint would need another install).

**DoD**

```bash
npm run typecheck && npm run test
npm run build
npm run dev   # http://127.0.0.1:5173
```

- [x] Blank Phaser canvas at 960×540 with correct letterboxing.
- [x] `npm run verify` exits 0.
- [x] No file > 300 lines (largest: `game/Projectiles.ts`, 288).

## P2-02 Procedural pixel-art core

- [x] `palette.ts` with the 24-color master palette + semantic colors.
- [x] `pixel.ts`: rect, ellipse, line, polygon, noise, dither, shade, outline, radial.
- [x] Deterministic `mulberry32` RNG in `shared/src/rng.ts`; art seeds are fixed constants.
- [x] `textures.ts` registry with the required key list and an audit function.
- [x] `BootScene` generation + audit, error panel on failure, URL scene routing.

**DoD**

```bash
http://127.0.0.1:5173/?scene=menu
```

- [x] Generated textures are audited at boot; skins and faces have offline contact sheets in `art-src/`.
- [x] Audit prints `textures: 155/155 · 0 missing`.
- [x] Fixed seeds: regenerating twice produces identical sprites.

## P2-03 Character & prop sprite generators

- [x] One base body × 3 directions (down/up/side) × idle/walk/attack/dash frames (0.9.0 layered looks).
- [x] Weapon overlay sprites for 14 weapons (single side view, rotated at runtime).
- [ ] Enemies: deferred to Phase 4 (sandbox has no enemies yet).
- [x] Props: crate (3 damage states), barrel, pillar, spike trap (2 states), bush, pads, dummy, chest.
- [x] Tiles: 3 floors, 3 walls, lava, chasm, door, bush, spike, pad, teleport (foundry theme).
- [x] Shadows, glows, muzzle flash, spark, ring, casing, bullet, smoke, vignette.

**DoD**

```bash
http://127.0.0.1:5173/?scene=inventory
```

- [x] Every look animates in 3 directions with no seam or offset jitter (live preview).
- [x] Every prop has an identifiable silhouette at 50% zoom.
- [x] No magenta/black placeholder squares anywhere.

## P2-04 Web Audio synthesizer + 26 SFX

- [x] `synth.ts`: oscillator, noise buffer, envelopes, filter, stereo panner, compressor bus.
- [x] `sfx.ts`: all 26 recipes from `04_ART_AND_AUDIO_SPEC.md` §7.2.
- [x] Voice cap with priority stealing, pitch variance, stereo pan, per-shot volume.
- [x] Unlock on first gesture; mute + volume persisted in `localStorage` (`mk.settings.v1`).
- [x] Mute and volume live in Settings → Audio, with a test sound button.

**DoD**

```bash
http://127.0.0.1:5173/?scene=settings
```

- [x] All 26 sounds play, are distinct, and none clip or click.
- [x] Rapid auditioning never exceeds the voice cap or distorts.
- [x] First tap unlocks the AudioContext (`state: running`) with no console warning.

## P2-05 48×36 sandbox arena

- [x] `shared/src/maps/types.ts` + `tiles.ts` (tile property table).
- [x] `arena_foundry.ts` authored as data: walls, pillars, crates, barrels, spikes, lava, bushes,
      bounce pads, teleporter pair, 6 spawn points.
- [x] `validateMap()`: dimensions, reachability (flood fill), spawn safety, prop overlap.
- [x] Static tile rendering into one RenderTexture; destructibles as sprites.
- [x] Camera follow with deadzone, 96 px look-ahead, lerp, clamped to bounds.
- [x] Mini-map 144×108 in the corner, updates at 10 Hz, shows walls/rooms, props and viewport.
- [x] Darkness lightmap + torch/lava lights + additive glows + player light.
- [x] Ambient embers/dust, lava/bush/teleport animation, spike cycle.

**DoD**

```bash
npm run test -- map
http://127.0.0.1:5173/?scene=sandbox
```

- [x] Map is 1536×1152 px, camera scrolls smoothly in all directions.
- [x] Mini-map shows walls/rooms and the player dot.
- [x] Torches/lava glow; explosions light the room; light never blinds the player.

## P2-06 Player movement, dash, shooting

- [x] `shared/src/sim/movement.ts`: acceleration 2400, friction 1800, class speeds, diagonal
      normalization, wall sliding.
- [x] Dash: 100 px / 0.12 s (pads 150 px), 0.22 s i-frames, 1.4 s cooldown, blocked by walls, afterimages.
- [x] Aim: manual twin-stick only (auto-aim added later, then removed in 0.13.3).
- [x] Firing: data-driven from `shared/src/weapons.ts`; all 14 weapons reachable (T cycles).
- [x] Projectiles: swept collision, pierce/bounce/homing/grenade/flame/grapple/laser, wall FX.
- [x] Reload, weapon swap (0.25 s), ammo HUD.
- [x] Damage: crates 25 HP, barrels 30 HP + 90 px chain explosion, pillars 80 HP.
- [x] Spike trap cycle, lava damage/slow, bush stealth, bounce pad, teleporter.

**DoD**

```bash
http://127.0.0.1:5173/?scene=sandbox
```

- [x] Dash through a projectile takes no damage; dash into a wall stops cleanly.
- [x] Shotgun destroys a crate in 2 shots and drops a pickup.
- [x] Shooting a barrel chain-detonates adjacent barrels and damages the player.

## P2-07 Controls (touch + keyboard/mouse)

- [x] `InputRouter` produces one normalized `InputFrame` regardless of source.
- [x] Floating left thumbstick, deadzone, radius clamp.
- [x] Right-side FIRE (drag to aim), DASH with cooldown ring, SWAP, GRAB (SKILL disabled).
- [x] WASD + mouse + LMB/Space/Q/R/F/T/1/2; keyboard/mouse ignored on coarse pointers.
- [x] Landscape enforcement on web + safe-area insets.
- [x] Settings: mute, volume, damage numbers, auto-fire, low-perf mode, skill.

**DoD**

```bash
npm run dev:client -- --host 0.0.0.0
# phone: http://<pc-ip>:5173/?scene=sandbox
```

- [x] Touch stick appears under the thumb and never overlaps the action buttons.
- [x] On PC, WASD + mouse aim/fire works without the cursor leaving the canvas.
- [x] Rotating the phone does not break HUD layout (portrait shows a rotate prompt).

## P2-08 Game juice

- [x] `Juice.ts`: hit-stop (sim freeze only), damage numbers, casings, dust, afterimages,
      hit sparks, screen flash, death burst.
- [x] Camera kick per weapon and explosion flash.
- [x] Floating damage numbers pooled and color-coded.
- [x] Pickup bob + magnet, low-HP vignette, dash whoosh.
- [x] Settings toggle for damage numbers.

**DoD**

```bash
http://127.0.0.1:5173/?scene=sandbox
```

- [x] A shotgun hit produces flash, hit-stop, damage numbers, casings and sparks.
- [x] Heavy hits keep hit-stop, flash and particles while the camera stays still.
- [x] No effect drops the sandbox below 55 FPS on the test phone.

## P2-09 Performance & stability pass

- [x] Object pools for bullets, particles, numbers and casings.
- [x] Static tile layer baked once; no per-frame tile draws.
- [x] Lighting lightmap at 12.5 Hz, quarter-res, renderer-agnostic.
- [x] FPS/debug overlay (backtick).
- [x] No per-frame allocations in the sandbox steady state (projectile/shot pools reused).

**DoD**

- [x] 60 FPS on PC, ≥55 FPS on the test Android in the sandbox with 40 projectiles.
- [ ] Heap delta over 60 s < 2 MB (not measured on-device yet).
- [x] Console has zero errors/warnings after 5 minutes of play (canvas + WebGL).

## Phase 2 Gate

```bash
npm run verify
npm run dev
# then open the sandbox on PC and phone
```

**3-bullet checklist**

1. The arena scrolls smoothly with a working mini-map, glowing lava/torches and animated props.
2. Movement, dash i-frames, shooting, reload, swap and all trap interactions work on touch and
   keyboard.
3. Kills and explosions feel punchy (shake, hit-stop, numbers, casings) with no missing art or
   silent weapons.

**STOP — wait for "Proceed to Phase 3".**

---

# PHASE 3 — Authoritative LAN Multiplayer & Lobby

**Goal:** two or more devices share one authoritative world with smooth movement.

**Status:** implemented and verified (see the gate below).

**Estimated:** 3–4 sessions.

## P3-01 Server foundation

- [x] `server/src/index.ts`: HTTP + `ws` on one port, `/health`, static `client/dist`.
- [x] `ip.ts`: enumerate IPv4, rank LAN candidates, print all in the banner.
- [x] `logger.ts`: timestamped structured logs, levels via env.
- [x] `connection.ts`: socket wrapper, heartbeat, 120 msg/s token bucket, 16 KiB payload cap.
- [x] `manager.ts`: room registry, 4-char codes (no I/O/0/1), collision-safe generation.
- [x] Graceful shutdown on SIGINT/SIGTERM.

**DoD**

```bash
npm run build && npm run start
curl http://127.0.0.1:8080/health
```

- [x] Health returns `{ok:true,version,rooms,uptime}`.
- [x] Banner prints `http://192.168.x.x:8080` matching the PC's real IP.
- [x] Sending 1,000 malformed frames does not crash the server.

## P3-02 Protocol & validation

- [x] `shared/protocol.ts`: message types, constructors, runtime guards, error codes.
- [x] Snapshot encoder with tuple entities + event list, rounding, interest radius.
- [x] Input validation: finite, clamped, seq monotonic, class/weapon/perk registry checks.
- [x] `server/test/protocol.test.ts` fuzz + size assertions.

**DoD**

```bash
npm run test -- protocol
```

- [x] 1,000 fuzzed frames produce zero uncaught exceptions.
- [x] A 6-player/80-entity snapshot encodes to ≤6 KB.
- [x] Unknown message types return `err UNKNOWN_MESSAGE` and count a strike.

## P3-03 Room lifecycle & lobby

- [x] `room.ts`: IDLE → LOBBY → PLAYING → DISPOSING state machine, 30 Hz loop with accumulator.
- [x] Lobby: join/leave/class/ready/start/kick, host transfer on host leave, caps (4/6).
- [x] Client scenes: Menu, Host (IP + room code + QR), Join (code/address + recent hosts),
      Lobby (6 slots, look/skill display, ready, mode label; co-op arrives in Phase 4).
- [x] QR generation client-side (procedural, no image asset) and deep link `?room=CODE`.
- [x] Reconnect token issued at `welcome`, 20 s window, slot preserved.

**DoD**

```bash
npm run dev   # server 8080 + vite 5173
# two browser tabs: host in one, join with code in the other
```

- [x] Tab 2 joins by code, both see each other's name/class/ready state.
- [x] Starting with an unready player is blocked with a clear message.
- [x] Host leaving transfers host to the next player (lobby only).

## P3-04 Movement sync, prediction, interpolation

- [x] `Predictor.ts`: pending input buffer, replay from the ack, prediction-error readout.
- [x] `Interpolator.ts`: 3-snapshot buffer, 100 ms delay, angle lerp, starvation handling.
- [x] `NetClient.ts`: connect, reconnect with backoff, ping every 1 s, clock offset smoothing.
- [x] Server movement uses shared `stepMovement`; `ack` returns last processed seq.
- [x] Remote players render with name tags, class colors, ping-based quality icon.

**DoD**

```bash
# 2 tabs on the same PC, one with DevTools network throttling 80 ms RTT
```

- [x] Local movement responds instantly; remote movement is smooth, no 15 Hz stepping.
- [x] Forced 5% packet loss: no rubber-banding beyond a 6 px correction.
- [x] Ping indicator matches `ping` round trip within ±10 ms.

## P3-05 Lobby polish & diagnostics

- [x] Host screen: copyable URL, room code, QR, player list, "how to join" line.
- [x] Join errors inline: `NO_ROOM`, `ROOM_FULL`, `IN_PROGRESS`, `VERSION`.
- [x] Debug overlay: tick, snapshots buffered, prediction error, RTT, entity count.
- [x] Server telemetry every second: players, tick ms, snapshot bytes, drops.

**DoD**

- [x] Every error code shows a human sentence, never a raw code alone.
- [x] Overlay reveals buffer starvation before the player notices it.
- [x] Server logs one line per second per active room.

## P3-06 Multiplayer smoke test

- [x] A minimal shared arena (no enemies) where 2–6 players move, dash and shoot each other
      with the pistol, HP synced, respawn after 2 s.
- [x] `tools/bots.ts`: N bots that join, move randomly and fire.

**DoD**

```bash
npm run test:server        # 6 bots, 2 minutes
npm run start              # then 2 tabs + 2 phones
```

- [x] 6 bots for 2 minutes: tick p95 < 8 ms, no disconnect, RSS flat (sampled in `/health`).
- [x] Every client sees the same HP and kill feed (2 tabs + 6 bots in one room).
- [x] A phone joining by QR is in the lobby in <2 s.

## Phase 3 Gate

```bash
npm run build
npm run start          # note the printed LAN URL
# PC: open the URL twice in two tabs
# Phones: scan the QR on the host screen (same Wi-Fi/hotspot)
```

**3-bullet checklist**

1. Both tabs and both phones appear in one lobby with names, classes and ready states.
2. After start, each device controls its own character with no visible input delay, and other
   characters move smoothly.
3. The ping indicator is green/amber appropriately and killing a player updates HP on every screen.

**Verification record (2026-11-29)**

| Check | Result |
|---|---|
| `npm run verify` | 37 tests pass, typecheck clean |
| `npm run build` | `dist/` built, 1.37 MB JS (384 KB gzip) |
| `npm run test:server` (6 bots, 120 s) | 6/6 connected, 15.0 snapshots/s each, 0.84 KB avg, p95 gap 69 ms, tick p95 1.18 ms, 0 errors, RSS 78 MB |
| 4 clients (2 desktop + 2 touch phones) | all 4 in one lobby, all move, same HP at the same tick |
| Two-tab duel | kill, death overlay, respawn, kill feed, leave → `/health` rooms 0 |
| Malformed frames | 1,000 bad frames + 17 KiB frame → close 1008, server alive |
| Touch HUD | stick moves the knight, FIRE spends ammo, RELOAD refills after 1.1 s |

Note: the test phone has no Wi-Fi interface, so the share URL used its only IPv4
(`192.0.0.4`). On a real Wi-Fi/hotspot the banner and QR use the `192.168.x.x` address.

**STOP — wait for "Proceed to Phase 4".**

---

# PHASE 4 — Co-op Dungeon Mode

**Goal:** a complete 15-minute co-op run from start room to boss victory/defeat.

**Status: CODE COMPLETE — automated verification (2026-11-29).** `npm run verify` passes 57 tests,
`npm run build` succeeds, and every P4 system below is exercised by `server/test/coop.test.ts`,
`shared/test/dungeon.test.ts`, a headless 2-bot boss run, and a 15-minute 4-bot entity soak under
100 ms RTT / 5% loss (`npm run soak:coop`). The device gate (2 phones + 1 PC, full run) is the
only remaining sign-off.

**Estimated:** 4–6 sessions.

## P4-01 Dungeon generation

- [x] `shared/maps/dungeon.ts`: 3×3 grid, start edge, boss opposite, guaranteed path, 1–2
      treasure branches, room templates per type.
- [x] Door placement (3 tiles wide), locking doors, room-clear detection.
- [x] Themes: Stone Keep, Ember Depths, Frozen Vault (tiles + props + ambience).
- [x] Validation: every room reachable, spawns walkable, no prop blocks a door.
- [x] Client: room transition, seamless camera follow across the whole floor, mini-map reveal on entry.

**DoD**

```bash
npm run test -- dungeon    # 200 seeds
```

- [x] 200 generated floors pass reachability and door checks.
- [x] Same seed produces the same floor on client and server.
- [x] Mini-map reveals rooms only after entry, with real boss/treasure/shrine markers.

## P4-02 Enemies & waves

- [x] Server AI for Slime (split), Turret, Charger (wind-up/charge/stun), Archer (kite/aim),
      Bomber (fuse), Shielder (front block), Summoner (channel/teleport).
- [x] Wave director: 2–4 waves per room, budget-based composition, spawn markers with 0.6 s
      telegraph, scaling by player count.
- [x] Enemy projectiles, contact damage, status effects (slow, burn).
- [x] Client enemy rendering with animation state from snapshot `state`.

**DoD**

- [x] Each enemy type has a readable tell and counter, documented in `docs/01_GDD.md` §7.
- [x] Wave scaling: 1 player vs 4 players changes HP/count per GDD §2.1.
- [x] Killing the last enemy unlocks doors within 0.5 s on all clients.

## P4-03 Loot, chests, shrines, revives

- [x] Weapon chests with rarity glow, 3-choice card UI, server-authoritative grant.
- [x] Health/ammo/gold drops, magnet pickup, shared gold.
- [x] Blessing shrine: 3 buffs, one per player, persists for the floor.
- [x] Downed state, 20 s bleed-out, 2.5 s revive hold, 50% HP, revive ring UI, all-down defeat.
- [x] Spectator camera on downed players (co-op).

**DoD**

- [x] Two clients: down one, revive it, HP returns to 50% on both screens.
- [x] Chest grants the same weapon to the opener on all clients.
- [x] All players downed → defeat screen with run stats.

## P4-04 Boss: Hollow Warden

- [x] Three phases with the attacks in GDD §7.1, telegraphs, damage windows, shield at 10%.
- [x] Pillar destruction, lava vents, summon adds, laser sweep.
- [x] Boss HP bar with phase markers, intro roar, death sequence + slow-mo.
- [x] Victory screen: damage, revives, accuracy, time; rematch returns to lobby.

**DoD**

- [x] Scripted run reaches phase 3 and kills the boss in <6 minutes with 2 players.
- [x] Each phase transition is visible (roar, shake, color shift) on all clients.
- [x] Defeat path (all downed in boss room) shows the defeat screen.

## P4-05 Co-op HUD & net sync

- [x] Party HP bars with class icons and downed timers.
- [x] Wave counter, room name, floor indicator, shared gold.
- [x] Boss bar, objective toasts, revive prompts.
- [x] Verify enemy/projectile/loot/room state sync under 100 ms RTT and 5% loss.
      (`npm run soak:coop -- --bots 4 --minutes 15`; per-tick comparison of room wave state,
      enemies/bullets in the room, boss HP/phase/shield, party HP, doors, gold and events.)

**DoD**

- [x] 4-player run: no desync in room state or loot ownership after 15 minutes.
      (15 minutes of continuous 4-bot runs: 0 desyncs, 0 loot violations.)
- [x] Downed timers match within 100 ms across clients.
- [x] Reconnecting mid-run restores the player at their last position with current HP.

## Phase 4 Gate

```bash
npm run build && npm run start
# 2 phones + 1 PC, co-op mode, full run
```

**3-bullet checklist**

1. The dungeon has multiple connected rooms, doors lock during waves and unlock when cleared.
2. Enemies use distinct attacks with clear tells; downed teammates can be revived.
3. The boss fight has 3 visible phases and ends in a victory or defeat screen with stats.

**Verification record (2026-11-29)**

| Check | Result |
|---|---|
| `npm run verify` | 57 tests pass, typecheck clean |
| `npm run build` | `client/dist/` built (1.40 MB JS, 396 KB gzip) |
| `npm run test -- dungeon` | 200/200 seeds pass reachability, doors and spawn checks |
| Headless boss run | 2 bots: phases 1 → 2 → 3, boss dead in 10 s, `run.result = victory`, 0 errors |
| Boss phases | phase 1 → 2 at 66%, → 3 at 33%, shield at 10%, victory after death |
| Revive | downed → 20 s bleed-out, hold revive → 50% HP, progress ring synced |
| Shrine | every party member gets one blessing; the shrine stays open until all have |
| Disconnect | expired reconnect window retires the body, so all-down defeat can fire |
| Room flow | doors seal on entry, reopen on clear, reopen if the party is pushed out |
| 4-bot soak (15 min, 100 ms RTT, 5% loss) | 3 runs (1 victory, 1 defeat, 1 in progress), all 9 rooms, boss phases 1–3, 26,395 snapshots, 0 desyncs, 0 loot violations, 0 errors |
| Loot invariants | chest grants only to the opener; each shrine grants once per player per run; run-scoped keys stop cross-run false positives |
| Spawn safety | slime splits and summoner adds are nudged onto walkable floor, so a room can never be left unclearable (`coop.test.ts`) |

**Deviations from the original plan**

- Dungeon themes reuse the foundry tile set with a per-theme tint plus theme names; no separate
  tile art was generated, to keep the texture count and memory flat on the test phone.
- Boss death slow-mo is a client presentation clock (0.32× for 1.2 s, then catch-up); the server
  stays authoritative and the victory state is unchanged.
- Shrine blessings are tracked per player per shrine prop, not globally per floor.
- Treasure/shrine rooms are optional branches off the shortest path; the 3×3 grid keeps every
  room connected, so there are no literal one-door dead ends.
- The soak harness is dev tooling under `tools/` (`coopsoak`, `coopbot`, `botbrain`, `coopnav`,
  `soakcheck`). It simulates 100 ms RTT and a 5% retransmit penalty on the socket, so it verifies
  state convergence and loot ownership, not real Wi-Fi conditions or game balance. Bots use tile
  BFS, focus the boss shield pillars and dodge slam telegraphs; they are not a difficulty test.
- A 15-minute soak spans several 3–5 minute runs because a full run ends at the boss; the gate is
  15 minutes of continuous 4-player play with rematches, not one unbroken 15-minute run.

**STOP — wait for "Proceed to Phase 5".**

---

# PHASE 5 — Chaotic PvP Arena

**Goal:** a complete first-to-5 PvP match with draft, sudden death and slow-mo finish.

**Estimated:** 4–6 sessions.

## P5-01 Arenas

- [x] `arena_foundry.ts` and `arena_ruins.ts` to GDD §6.2/6.3, 48×36, validated.
- [x] Spawn points with 3 s shields, arena vote in lobby, random fallback.
- [x] Center power-crate pedestal, 15 s spawn cycle, 2 s light pillar tell, 12% mimic.
- [x] Trap/barrel/bush/teleporter/bounce layouts tuned for dash-knockback kills.

**DoD**

- [x] Both arenas pass validation and are visually distinct.
- [x] Crates spawn on schedule and announce before spawning.
- [x] Mimic bites, takes 30 HP, and drops a random weapon.

## P5-02 Round & match flow

- [x] First-to-5 rounds, 60 s timer, last-standing win, no respawn in round.
- [x] Round intro (3 s), result banner, scoreboard, match end.
- [x] Elimination order tracking for draft priority.
- [x] Player removal on disconnect; round continues; match can end 1v0.

**DoD**

- [x] A full 5-round match completes and declares the correct winner.
- [x] Scoreboard updates on every client at round end.
- [x] Disconnecting mid-round does not stall the round timer.

## P5-03 Perk draft

> Superseded by P7-02 (0.13.4): the perk pool, the between-round draft and every
> perk effect are removed. Kept here as the Phase 5 implementation record.

- [x] 16 perks implemented server-side with stacking rules and caps.
- [x] Draft UI: 3 cards, rarity border, effect text, 12 s timer, auto-pick.
- [x] Losers pick first (reverse elimination order), simultaneous tiers.
- [x] Perk icons in scoreboard; effects visible (fire trail, bouncing bullets, etc.).

**DoD**

- [x] Draft order matches elimination order in a 4-player test.
- [x] Each of the 16 perks produces its observable effect in a test harness.
- [x] Duplicate picks are prevented; pool exhaustion falls back to a stat perk.

## P5-04 Dash-knockback, traps, sudden death

- [x] Dash shove: 420 impulse, wall-slam bonus 6 dmg, environmental kill credit.
- [x] Spike/lava/chasm kills credit the last attacker (or "environment" if none).
- [x] Sudden Death at 60 s: 3 crumbling rings → lava, 3 monsters at 75 s, damage pulse at 110 s.
- [x] Crumbling tile telegraph (1 s shake) synced to all clients.

**DoD**

- [x] Dashing a player into lava awards the kill to the dasher.
- [x] Crumbling rings remove the same tiles on all clients.
- [x] Sudden Death monsters attack all remaining players.

## P5-05 Slow-mo final kill & presentation

- [x] Detect second-to-last elimination → 1.2 s at 0.25× + 1.35× zoom on the kill.
- [x] Inputs ignored during slow-mo; server still authoritative for the final state.
- [x] Kill banner, white flash, audio pitch shift, then round result.
- [x] PvP HUD: score pips, timer, alive count, perk icons, crate timer.

**DoD**

- [x] The final kill reliably triggers slow-mo on all clients within 100 ms.
- [x] No player can act during the slow-mo.
- [x] HUD shows score, timer, alive count and next crate in both arenas.

## P5-06 PvP balance & net test

- [x] TTK audit: no weapon kills a full-HP player faster than 0.55 s.
- [x] 6-player bot match: tick p95, bandwidth, no desync.
- [x] Perk + weapon interaction matrix smoke test (bouncing + pierce, vampiric + minigun, etc.).

**DoD**

```bash
npm run test:server -- --bots 6 --minutes 10
```

- [x] 10-minute 6-bot match: no crash, memory growth <20 MB, tick p95 <8 ms.
- [x] All perk/weapon combos in the matrix produce damage without errors.
- [x] Bandwidth per client ≤120 KB/s.

## Phase 5 Gate

```bash
npm run build && npm run start
# 3+ devices, play to 5 rounds
```

**3-bullet checklist**

1. Rounds end correctly, scores update, and the round intro counts down on every device.
2. Center crates spawn with a tell, grant power weapons, and mimics sometimes explode.
3. Sudden Death crumbles the arena, and the final kill plays in slow-mo with a zoom.

**Verification record (2026-11-29)**

| Check | Result |
|---|---|
| `npm run verify` | 100 tests pass (13 files), typecheck clean |
| `npm run build` | `dist/` built, 1.42 MB JS (402 KB gzip) |
| `npm run test:server -- --bots 6 --minutes 10` | 6/6 connected for 598 s, 30 snapshots/s each, tick p95 1.70 ms, 0 errors, 0 drops; full first-to-5 match + rematch |
| Arenas | both 48×36 maps validate: walkable spawns, crate pedestal clear, lava/chasm/spikes/bushes/pads/teleporters present |
| Round flow | first-to-5 test plays five rounds and declares the winner; 1v0 finish after a disconnect |
| Draft | reverse elimination order in a 4-player test; auto-pick after 12 s; 16/16 perks have effect tests |
| Dash shove | 420 impulse, 6 wall-slam damage, lava kill credited to the dasher |
| Sudden Death | outer ring telegraphs for 1 s then turns to lava; monsters at 75 s; pulses every 5 s |
| Slow-mo | 1.2 s final-kill freeze, inputs ignored, zoom + flash + pitch-shifted stinger on clients |
| TTK | no base weapon kills a 100 HP player faster than 0.55 s |
| Perk × weapon matrix | every one of the 14 weapons damages a target with every one of the 16 perks |
| Room wiring | arena vote starts the voted map; non-host rematch rejected; votes rejected in progress |

**Deviations from the original plan**

- The perk draft is sequential (one 12 s turn per player in reverse elimination order) instead of
  simultaneous tiers, so each picker gets a full hand and an AFK phone auto-picks instead of
  stalling the whole lobby. Bots take the first card after 250 ms, so soak drafts are fast.
- Slow-mo is a client presentation clock (0.25× for 1.2 s) plus zoom, white flash and a
  pitch-shifted stinger. The server freezes inputs during the freeze and stays authoritative.
- PvP perk display is a row of rarity-coloured letter chips rather than bespoke perk icons, which
  keeps the generated texture count flat; the draft cards carry the full names and effect text.
- Ruins reuses the foundry tile sheet with a jungle tint/theme, like the co-op dungeon themes; no
  new tile art was generated.
- A rematch returns the room to the lobby (scores and perks reset) rather than restarting in place;
  the host starts the next match. The client result panel offers REMATCH to the host only.
- The soak harness is dev tooling (`tools/bots.ts`); it votes for Ruins, auto-picks perks and
  rematches, so it verifies transport, round flow and memory, not PvP balance.
- Physical gate (3+ devices to 5 rounds) is still pending the test hardware.

**STOP — wait for "Proceed to Phase 6".**

---

# PHASE 6 — Optimization, Hardening & Android Packaging

**Goal:** a signed debug APK that installs on two phones and plays over a hotspot.

**Estimated:** 3–5 sessions (Android toolchain may be slow; warn before large downloads).

## P6-01 Performance audit

- [ ] Profile 6-player PvP on the weakest test phone; capture FPS, frame time, memory.
- [ ] Pool audit: zero steady-state allocations in bullets/particles/numbers/casings.
- [x] Lighting degrade path verified (full → reduced → off).
- [ ] Texture atlas consolidation; draw call count ≤120.
- [x] Low-perf mode: disable shadows, cut particles, cheaper lighting.

**DoD**

- [ ] ≥55 FPS average, ≥45 FPS 1% low on the test phone in a 6-player match.
- [ ] Heap delta <2 MB/min after warmup.
- [ ] Low-perf mode still looks intentional, not broken.

## P6-02 Robustness

- [x] Fuzz 1,000 malformed frames; no crash.
- [ ] 60-minute 6-bot soak; no leak, no tick drift >2%.
- [ ] Reconnect after 10 s airplane mode; same slot restored.
- [x] Host migration: if the host leaves the lobby, another player becomes host.
- [x] Error overlays for lost socket, version mismatch, room gone.
- [x] Graceful handling of app background/foreground (socket resume or reconnect).

**DoD**

- [x] Soak report: memory, tick p95, disconnects, errors — all within NFR thresholds.
- [ ] Airplane-mode test restores control in <2 s after network returns.
- [ ] No scenario leaves the user on a blank or frozen screen.

## P6-03 Capacitor setup

- [x] `npm i @capacitor/core @capacitor/cli @capacitor/android`.
- [x] `capacitor.config.ts`: `webDir: client/dist`, appId `com.miniknights.game`, appName
      `MiniKnights`, `android.allowMixedContent: true`.
- [x] `npx cap add android`, `npx cap sync`.
- [x] `AndroidManifest.xml`: `screenOrientation="sensorLandscape"`, fullscreen theme,
      `android:usesCleartextTraffic="true"`, `INTERNET` + `ACCESS_NETWORK_STATE`.
- [x] Network security config allowing cleartext to local subnets (documented).
- [x] Wake lock during gameplay (`@capacitor-community/keep-awake` or Screen Wake Lock API).
- [x] Back button → pause menu, not instant exit.
- [x] Host address screen with recent hosts, stored in WebView storage.

**DoD**

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

- [ ] APK builds without errors and installs on both test phones.
- [ ] App launches landscape, fullscreen, no browser chrome, screen stays awake.
- [ ] App connects to `ws://<pc-ip>:8080/ws` over hotspot.

## P6-04 Android UX polish

- [x] Edge-to-edge fullscreen: system bars hidden, canvas matches the device aspect (960x540
      design, width up to 1600), centred UI, full-bleed overlays.
- [ ] Touch calibration: stick radius and button size scale by screen height.
- [x] Pause on app background; 3-2-1 resume.
- [x] Splash/loading screen generated procedurally (no external image).
- [x] App icon and splash generated by a script into `android/app/src/main/res` (documented).

**DoD**

- [ ] On a 6" and a 6.7" phone, all controls are reachable with thumbs.
- [ ] Backgrounding for 30 s then returning either resumes or shows reconnect, never freezes.
- [ ] Icon appears correctly in the launcher.

## P6-05 Documentation & release

- [x] `README_ANDROID_BUILD.md`: prerequisites, JDK 21, Android SDK, GitHub Actions and local
      build, install, hotspot setup, firewall notes, troubleshooting table.
- [x] `README.md`: project overview, dev commands, architecture map, phase history.
- [ ] In-game "How to Play" and "Host/Join" help panels.
- [x] Version string shown in menu and `/health`.
- [x] Final `npm run verify` + build artifacts list.

**DoD**

- [ ] A non-developer follows the README and installs the APK without asking questions.
- [ ] Two phones on a hotspot complete a PvP match.
- [ ] `npm run verify` passes from a clean clone.

## P6-06 Phone-hosted server (embedded Node)

Requested after the Phase 6 gate: *"can't one phone host, and another join?"*
Until this point the APK shipped only the client, so hosting always needed a
computer running `npm start`.

- [x] `server/src/net/socket.ts`: one `/ws` upgrade + heartbeat wiring, shared by the desktop and
      the phone server.
- [x] `server/src/net/mobileServer.ts` + `server/src/mobile.ts`: the game server without static
      file hosting, plus `/api/net` so the app can display its own LAN address.
- [x] `tools/build-mobile.mjs`: esbuild bundles it into `client/dist/nodejs/index.js` (311 KB).
- [x] `@capawesome/capacitor-nodejs` (Node 24) runs the bundle on a background thread,
      `startMode: 'manual'` so it only boots when the player hosts.
- [x] Host screen: **RUN SERVER**; a blank address auto-hosts on CREATE ROOM; the screen shows
      `Guests: <ip>:8080`.
- [x] Lobby shows the host address (no dead link or QR) when the phone is the server.
- [x] `client/src/net/phonehost.ts`: loopback detection and guest-hint formatting, with tests.
- [x] Server tests: `/api/net`, the hello/welcome handshake, and "no static page served".
- [ ] Two-phone hotspot test: host on the phone, guest joins and plays a PvP match.

**DoD**

- [x] The same `server/src` code runs on the phone and on a PC; no second implementation.
- [x] The bundle runs under plain Node (`PORT=8099 node client/dist/nodejs/index.js` answers
      `/api/net`) and inside the Capacitor runtime.
- [ ] A guest joins a phone-hosted room over a hotspot and finishes a match.

## P6-06a Bridge fix (0.6.1)

The first 0.6.0 build on a phone always ended with *"The phone server did not
start in time"*, although the Node server itself was running. Two defects
stacked:

- The plugin's `channel.send(...)` hard-codes the event name `message`, so the
  listener waiting for `mk-server` never fired. `server/src/mobile.ts` now uses
  `channel.post('mk-server', payload)`, which arrives as
  `{ eventName, args }` and is decoded by `parseServerEvent()`.
- The `/api/net` fallback probe is cross-origin (WebView origin is
  `http://localhost`), so its response was unreadable without CORS headers.
  `mobileServer.ts` now answers `OPTIONS` and sends
  `access-control-allow-origin: *` on `/api/net`, `/health` and 404s.

Both paths are covered by tests (`client/test/phonehost.test.ts`) and by the
standalone bundle check (`PORT=8099 node client/dist/nodejs/index.js`, then
`curl /api/net`). Version `0.6.1`, `versionCode 9`.

## P6-06b Camera follow fix (0.6.2)

Reported after the phone-host fix: *"when I move the character to the top the
camera does not follow properly; the character reaches the top of the screen
even though the map continues above."* Three defects in `CameraRig`:

- **Zoom-aware centring was wrong.** Phaser's `scrollX/scrollY` are unscaled
  world pixels and zoom is applied around the viewport centre, so centring is
  `point - viewport / 2`. The rig subtracted the *zoomed* display size instead,
  parking the hero at 20% from the top-left at `CAM_ZOOM = 1.6`. Fixing it
  moves the hero from 108 px to 270 px from the top on a 540 px canvas.
- **`snapTo()` stored the spawn point as a look-ahead offset.** After spawn or
  respawn the camera aimed at `position + position` and drifted away before
  easing back. `snapTo()` now clears the look offset.
- **Co-op clamped the camera to one room.** Rooms tile the floor and share
  doorways, so the clamp stopped the view at the room wall while the hero kept
  walking into the next room. The rig now clamps to the whole floor for both
  modes; `setRoomBounds()` and the per-room update were removed.
- Dead zone tightened from 120×80 to 96×64 world px so the hero rests closer to
  the centre while moving.

**DoD**

- [x] `client/test/camera.test.ts`: map bounds, centred hero, no `snapTo` drift,
      dead-zone tolerance, upward look-ahead and maximum resting offset.
- [x] `npm run verify` (139 tests) and `npm run build`.
- [ ] On-device: walk to every edge and through a north doorway; the hero stays
      near the centre and the next room is visible ahead.

## P6-06c Keyboard + bush stealth (0.6.3)

Two reports from the first multi-phone PvP session:

- **The canvas shrank while the keyboard was open.** The manifest used
  `windowSoftInputMode="adjustResize"`, so Android shortened the WebView and
  Phaser's `Scale.FIT` re-scaled the whole 960x540 UI to the smaller height.
  Changed to `adjustNothing`: the IME overlays the lower half and the canvas
  keeps its size. All lobby fields sit above y = 240, so they stay visible.
- **Bushes did not hide players in PvP.** `entsFor(viewer)` sent every fighter
  to every client; `PlayerView.hidden` only faded the sandbox player. The
  server now omits a concealed enemy from that viewer's snapshot entirely, so
  the position does not leak. The owner still receives its own ent with
  `ENT_FLAG.Hidden` so the client can fade the sprite. Firing or taking damage
  sets `revealUntil = time + BUSH_REVEAL_TIME` (0.5 s), matching the GDD rustle.

**DoD**

- [x] `server/test/arena.test.ts`: concealed from enemies, visible to owner,
      revealed by a shot, revealed by damage, hidden again after 0.5 s.
- [x] `server/test/version.test.ts`: manifest must use `adjustNothing`.
- [x] `npm run verify` (143 tests).
- [ ] On-device: focus a lobby field with the keyboard open and confirm the HUD
      does not resize; in PvP confirm a bush hides the enemy until they shoot.

## P6-06d Aim-first touch fire + icon buttons (0.6.4)

Two usability reports from phone play:

- **FIRE shot before the thumb aimed.** Pressing the button fired immediately;
  dragging only changed the aim afterwards, so the first bullet flew at the
  old/auto-aim angle. `client/src/input/touchAim.ts` now makes FIRE aim-first:
  pressing never shoots, dragging past a 22 px dead zone sets the angle and
  *then* starts firing, and a tap (press + release without a drag) fires one
  shot. Holding still fires after 180 ms for automatic weapons. The last dragged
  angle is latched for 900 ms after release so the player can line up a shot,
  let go, and tap FIRE without the server snapping the aim away.
- **Text on the on-screen buttons was too small.** `client/src/art/icons.ts`
  generates six tintable 48x48 glyphs (fire/crosshair, dash, swap, grab,
  reload, skill) during the boot asset forge. `TouchControls` draws them in
  place of the old labels; PvP swaps GRAB for the reload glyph, co-op keeps the
  grab glyph for INTERACT. Icons still carry semantic names (`Fire`, `Reload`,
  `Interact`) for future accessibility work.

`InputRouter` advances the latch/hold timers each input frame. `NetGameScene`
now sends `BTN.FIRE` for a tap as well as a held trigger, so a one-shot tap
reaches the authoritative server.

**DoD**

- [x] `client/test/touchAim.test.ts`: press does not fire, dead-zone drag does
      not fire, first drag aims before firing, release stops and latches,
      tap keeps the latched angle, tap without a drag is one shot, hold fires
      after 180 ms, latch expires after 900 ms.
- [x] Boot asset audit includes all six `icon_*` textures.
- [x] `npm run verify` (151 tests).
- [ ] On-device: press FIRE and confirm no bullet leaves until the thumb drags;
      drag toward an enemy and confirm the first bullet follows the thumb; tap
      FIRE after aiming and confirm the shot keeps the aim; confirm the buttons
      show glyphs, not words.

## P6-06e Auto-aim fallback (0.6.5)

The aim-first button made the auto-aim path unclear, and two details worked
against it:

- **The 900 ms latch suppressed auto-aim after every drag.** Releasing FIRE now
  drops manual aim immediately and keeps the last dragged angle only as the
  base facing. A tap or hold then sends no `BTN.AIM_ACTIVE`, so the server's
  auto-aim can lock the nearest target in its 55° / 420 px cone; if nothing is
  in the cone, the shot uses the last manual angle.
- **Sandbox auto-aim searched from the FIRE button.** On touch, the pointer
  angle is the last finger position, so a tap made the fallback aim point at
  the bottom-right button. `chooseAim()` in `touchAim.ts` now keeps the last
  dragged touch angle whenever neither a touch drag nor the desktop pointer is
  active. Auto-aim therefore starts from where the player was last looking.

The on-screen hint now reads `TAP / HOLD: AUTO-AIM · DRAG: MANUAL AIM`.

**DoD**

- [x] `client/test/touchAim.test.ts`: release clears manual aim but keeps the
      angle, a tap after a drag fires without re-enabling manual aim, and
      `chooseAim()` prefers touch > pointer > last touch angle.
- [x] `npm run verify` (154 tests).
- [ ] On-device: tap FIRE near an enemy without dragging and confirm the shot
      locks onto it; drag to aim manually, release, then tap and confirm
      auto-aim resumes from the last facing.

## P6-06f Right-side aim pad + camera look (0.6.6)

> Superseded in part by P7-01 (0.13.3): the drag-magnitude look push,
> `aimLook`/`aimLookStrength()` and the auto-aim fallback described below are
> gone. The aim pad itself and the fixed directional look-ahead remain.

Aiming always pushed the camera in the aim direction, but the only way to aim
on touch was to drag FIRE, which also shot. The empty right side is now an aim
pad:

- **Drag the empty right side** past the 22 px dead zone to aim without
  firing. The camera look-ahead pushes toward the drag, up to
  `CAM_LOOKAHEAD_PUSH_PX` (140 px) on top of the default aim look (~53 px), so
  dragging up reveals more of the map above and so on for every direction.
  Release keeps the last angle as the auto-aim base and the camera eases back.
- **FIRE is unchanged:** tap/hold = auto-aim, drag = aim + fire. Dragging FIRE
  also pushes the camera, so aiming and shooting share the same feel.
- `TouchControls` draws a ring and direction line while the pad is held. The
  action buttons and the minimap take priority over the pad.
- ~~`chooseAim()` returns `look`; `InputRouter` exposes `InputFrame.aimLook`
  and `CameraRig.update(..., look)` scales the extra look-ahead.~~ Removed in
  0.13.3: the lead is fixed, so the pad cannot slide the frame.

**DoD**

- [x] `client/test/touchAim.test.ts`: the pad aims without firing, ignores
      dead-zone drags, keeps the angle after release, yields to a simultaneous
      FIRE drag, and `aimLookStrength()` clamps to 0..1.
- [x] `client/test/camera.test.ts`: a full look push moves the hero further
      from the view edge and stays clamped at `look = 1`.
- [x] `npm run verify`.
- [ ] On-device: drag the right side up/down/left/right and confirm the camera
      reveals that direction without firing; release, then tap FIRE and confirm
      auto-aim starts from the last facing.

## P6-07 Modern art pass + adjustable touch HUD (0.6.7)

Two phone-play requests: the procedural art felt flat, and the touch buttons were
both busy and fixed in place.

**Art.** Characters are now chibi crewmates in the Among Us mould: one rounded
bean body with a gradient belly, a large glass visor with a gloss streak, a
backpack, stubby animated legs and a soft ground shadow. Class identity moved to
headgear and a chest badge (plumed helm, crooked wizard hat, hooded rogue, hard
hat + wrench). The foundry was rebuilt with beveled floor plates, riveted
corners, vents and pipes; props gained rounded silhouettes, metal braces and
highlights; enemies got glossy gradients, clear silhouettes and the same 1 px
outline pass. Panel/button UI is now a rounded sans stack with layered shadows,
pill buttons and a single warm accent.

**Controls.** The disabled skill button is gone, leaving FIRE, DASH, a contextual
ACTION (grab/reload/interact) and SWAP. A new `Settings` overlay, reachable from
the menu (`CONTROLS [C]`) or pause screen, exposes:

- button size: small / medium / large;
- opacity: faint / soft / solid;
- thumb side: right- or left-handed (joystick and cluster mirror together);
- look pad: on/off, for players who prefer the simpler drag-FIRE aim.

Changes save immediately and are pushed to live HUDs through `applyTouchSettings()`.
The on-screen hint follows the selected handedness and look-pad mode.

**DoD**

- [x] `client/test/art.test.ts` forges all audited textures and fails on any
      exception or missing key (172 textures).
- [x] `client/test/controlLayout.test.ts`: default anchors, wide-screen edge
      padding, left-handed mirroring, scale spacing and clamping.
- [x] `client/test/settings.test.ts`: scale/opacity clamps and flag coercion.
- [x] `npm run verify` (174 tests / 25 files), typecheck clean.
- [ ] On-device: confirm the new sprites/tiles read clearly at phone scale and
      the controls screen resizes, fades, mirrors and disables the look pad.

## P6-08 Smooth presentation, legible walls, haptics, button placement (0.6.8)

**Smooth art, not pixel art.** `makeTexture()` now renders every procedural
texture at 2× and box-filters it down before upload, so edges are anti-aliased
without changing a single logical coordinate. The renderer switched from
`pixelArt`/no-AA to linear filtering with anti-aliasing, and player art is
authored at 2× and shown at 1.5× (48 world px instead of 32) so the chibi
crewmates read as smooth vector-like characters. Hats, visors and suit seams
got extra detail; world/keepsakes are unchanged in size.

**Walls now read as walls.** Floors are cool, dark and low-contrast (recessed
treads, drains, vents); walls are warm, lit concrete with a bright top face, a
black base band and stone courses. A baked contact shadow (new
`paintWallShadows()` in `art/tileShade.ts`) falls below and to the right of
every wall in the sandbox, arena and dungeon maps. `tile_wall_shade` /
`tile_wall_shade_side` are part of the asset audit.

**Haptics.** `navigator.vibrate` pulses on fire (7 ms), dash (12 ms) and damage
(18 ms), throttled to one pulse per 55 ms so fast weapons do not buzz
continuously. Players can turn it off in `CONTROLS`; the manifest requests
`android.permission.VIBRATE`. Network shots only buzz when the local player
fired them.

**Button placement.** `POSITION BUTTONS` in the controls screen opens a
full-screen editor with a mock arena and the real HUD buttons. Drag any button
to move it, `RESET` restores the default cluster, `DONE` saves. Offsets are
stored per button, mirrored with the left-handed setting, and clamped fully
on-screen by `buildControlLayout()`.

**DoD**

- [x] `client/test/art.test.ts` forges all 174 audited textures.
- [x] `client/test/controlLayout.test.ts`: default slots, wide screens,
      mirroring, per-button offsets, mirroring offsets, on-screen clamping,
      broken-offset fallback, scale spacing and clamping (11 tests).
- [x] `client/test/tileShade.test.ts`: shadow below/right, walls do not shadow
      walls, dungeon room regions (3 tests).
- [x] `client/test/haptics.test.ts`: pulse, throttle, off setting, unsupported
      navigator (3 tests).
- [x] `client/test/settings.test.ts`: scale/opacity clamps, flag coercion and
      offset sanitising.
- [x] `npm run verify` (185 tests / 27 files), typecheck clean.
- [ ] On-device: compare walls vs floor on the arena and dungeon maps, confirm
      smooth character edges at phone scale, feel fire/dash/damage vibration,
      and drag the four buttons in `CONTROLS → POSITION BUTTONS`.

## P6-09 Light recoil kick in every mode (0.6.9)

The 0.6.8 fire shake felt heavy on a phone, and it only existed in the sandbox:
PvP and co-op drew the muzzle and played the sound but never moved the camera.

- Sandbox non-pellet shake `0.7 → 0.32`, pellet `2.2 → 1.1`, laser `1.4 → 0.6`.
- Camera punches `0.012 / 0.035 / 0.015 → 0.005 / 0.016 / 0.006`.
- Network local `EV.Shot` now applies `juice.shake(0.32)` plus a `rig.punch(0.005)`;
  shots fired by other players still never shake your camera.
- The existing `shake` setting still scales every kick.

**DoD**

- [x] `npm run verify` (185 tests / 27 files), typecheck clean.
- [ ] On-device: fire every weapon class solo, PvP and co-op; confirm the kick is
      light, that teammates' shots do not move the camera, and that vibration
      still fires only for your own shots.

## P6-10 Player profile, avatars and progression (0.7.0)

0.6.x identified a player by callsign and class only. 0.7.0 adds a device-local profile and a
small cosmetic progression layer: suit colours, patterns and headgear that unlock with level
and are visible to everyone in the lobby and in matches.

- `shared/src/cosmetics.ts` packs colour (4 bits), pattern (2 bits) and headgear (3 bits) into
  one look integer, with decode/validate/clamp helpers and a shared unlock table.
- `shared/src/progression.ts` owns the 20-level curve, XP payouts and `levelInfo()`; `matchXp()`
  caps one match so a single run cannot skip tiers.
- Protocol: `hello.look`, a `profile` C2S message (name/class/look, lobby only),
  `LobbyPlayer.look`, and `MatchStart.players[].look`. The server stores the look on
  `PlayerEnt` and relays it; no per-snapshot cost.
- `client/src/profile.ts` persists name/look/XP/stats in `mk.profile.v1`, migrates the old
  `mk.name.v1` callsign, sanitises stats and strips cosmetics above the saved level.
- `client/src/art/sprites.ts` paints the suit colour, pattern and headgear. Default looks keep
  the old texture keys; custom looks are forged lazily (24 frames/class) and reused.
- `ProfileScene` shows an animated preview, callsign, skill loadout and seven cosmetic slots
  selectors with level locks, XP bar, lifetime stats and reset/done actions. It opens from the
  menu (`P`) and from the lobby; lobby edits push a `profile` message immediately.
- PvP `matchEnd` and co-op `run.result` award XP and stats once per match; the match HUD
  announces `+XP · LEVEL n`.
- Menu class cards, lobby rows, HUD portraits, net HUD party icons and remote players all use
  the saved/relayed look.

**DoD**

- [x] `shared/test/cosmetics.test.ts`: every look round-trips, invalid values are rejected,
      class-colour fallback holds, unlock gates and level clamping are covered, and the XP
      curve/payout cap is tested.
- [x] `client/test/profile.test.ts`: legacy name migration, sanitising, persistence, locked
      cosmetics, PvP win level-up and co-op floor/stat accumulation.
- [x] `server/test/protocol.test.ts`: `hello.look` and `profile` validation, name trimming and
      rejection of empty/invalid edits.
- [x] `server/test/room.test.ts`: host/guest looks survive to `MatchStart`, and a lobby profile
      edit updates name/class/look on the room view.
- [x] `client/test/art.test.ts`: lazy custom-look frames and the profile preview texture.
- [x] `npm run verify` (202 tests / 29 files), typecheck clean.
- [x] `npm run build` and `npm run cap:sync` produce the web bundle and Android assets.
- [ ] On-device: save a look on one phone, confirm it in the lobby list and on both phones in
      a PvP/co-op match; earn XP, unlock a pattern/hat, and confirm locked rows cannot be
      equipped. Confirm the name survives an app restart and the preview does not leak memory.

## P6-11 Remove firing camera shake (0.7.1)

The 0.6.9 recoil pass made firing lighter but still moved the camera: a small
`juice.shake()` plus a `CameraRig.punch()` zoom in solo, and the same pair for
local shots in PvP/co-op. On a phone this read as the whole screen twitching
with every shot.

- Sandbox `onShot`: removed the shake and the camera punch for every weapon,
  including pellet shotguns. Muzzle flash, casing, sound and lighting pulses
  remain.
- Sandbox `onLaser`: removed its shake and punch.
- `NetView.events`: local `EV.Shot` keeps the haptic tick but no longer shakes
  the camera; the `onLocalShot` callback was removed.
- `NetGameScene` no longer passes a camera-punch callback.
- Damage, kill, explosion and boss-death shakes are unchanged; the existing
  `SHAKE` setting still scales or disables those.

**DoD**

- [x] `npm run verify` (202 tests / 29 files), typecheck clean.
- [x] `npm run build` and `npm run cap:sync` produce the web bundle and Android assets.
- [ ] On-device: fire every weapon class in sandbox, PvP and co-op; confirm the
      camera does not move or zoom, while getting hit / explosions still shake
      (and `SHAKE 0` removes those too).

## P6-12 One-tap LAN joins (0.7.2)

Typing `192.168.x.x:8080` and a four-letter code was the slowest part of starting
a phone game. The host now publishes a link the guest app can open directly:

- `miniknights://join?code=ABCD&host=192.168.1.20:8080` is registered as an
  Android VIEW intent on `MainActivity`.
- Phone-hosted lobbies draw a QR code for that link. Desktop/browser-hosted
  lobbies keep the HTTP link QR and now remember the address with the room code.
- Cold launch (`App.getLaunchUrl`) and warm links (`appUrlOpen`) both feed the
  same pending-target queue. Menu, Join and Lobby consume it and auto-connect;
  a link that arrives during a match waits for the next menu (2-minute expiry).
- **REJOIN `<CODE>`** on the menu reuses the remembered address and code in one
  tap; the Join screen's recent chips fill both fields, and **PASTE LINK** reads
  a link, address or code from the clipboard as a fallback when scanning is not
  available.
- `mk.recent.v1` entries gained an optional `host`; old code-only entries still
  load, and malformed entries are ignored.

**DoD**

- [x] `npm run verify` (208 tests / 31 files), typecheck clean.
- [x] `npm run build` and `npm run cap:sync` produce the web bundle and Android assets.
- [ ] On-device: host on phone A, scan the lobby QR with phone B's camera, confirm
      the app opens on Join and reaches the lobby without typing.
- [ ] Reopen the app on phone B, tap **REJOIN**, and confirm it returns to a new
      room from the same host address.
- [ ] Send the copied join link through a chat app, copy it on phone B, and use
      **PASTE LINK**; confirm it fills both fields and joins.
- [ ] Confirm a link opened while in a match does not interrupt the match and is
      offered by the menu afterwards.

## P6-13 LAN room browser (0.7.3)

Typing an address and a code still stood between two phones and a match. The
host now advertises joinable lobby rooms and the Join screen lists them, like a
classic LAN game browser:

- The authoritative server sends one UDP beacon per second on port `41234`
  (`shared/src/discovery.ts`). It contains the WebSocket port and the joinable
  rooms: code, mode, player count, capacity and host callsign. Beacons go to the
  global and per-interface directed broadcast addresses, and stop being sent
  when no joinable room exists.
- The Android app registers `LanDiscoveryPlugin`, which listens on `41234`,
  ignores malformed/version-mismatched packets, verifies the code/mode/capacity
  ranges, and trusts the UDP packet source rather than a payload address.
  Rooms expire after 7 seconds without a beacon. A multicast lock improves
  delivery on hotspot/Wi-Fi drivers.
- `JoinScene` shows **ROOMS NEARBY** with code, mode, host and `players/max`.
  Tapping a room fills the address and code and connects immediately. The list
  updates once per second while the screen is open and discovery stops on exit.
- Browsers keep manual/QR joins; the browser shows that the room browser is an
  Android feature. Manual entry, recents, QR links and `PASTE LINK` remain as
  fallbacks if UDP broadcast is blocked by a network.

**DoD**

- [x] `npm run verify` (214 tests / 32 files), typecheck clean.
- [x] `npm run build` and `npm run cap:sync` produce the web bundle and Android assets.
- [ ] On-device: host on phone A over a hotspot, open **JOIN LAN** on phone B and
      confirm the room appears within 2 seconds and tapping it joins with no typing.
- [ ] Confirm the list updates when a third phone joins/leaves and disappears
      when the host leaves the lobby or starts a match.
- [ ] Confirm the same phone can host, leave, then browse/join another host
      (the beacon sender does not hold the listener port).
- [ ] Confirm browser guests still join through the HTTP QR/manual flow, and
      that a network which blocks broadcasts falls back cleanly.

## P6-14 Painted home screen (0.7.4)

The menu previously drew a flat slate backdrop. It now uses the painted dungeon
camp as a full-bleed background and arranges every control around the art so the
campfire stays visible:

- `client/public/art/menu-hall.jpg` (2000×1116) is loaded once as `menu-bg`.
  `client/src/ui/backdrop.ts` computes a cover rectangle, so 16:9, wide phone
  and tall windows all fill without gaps; a 46% vertical focus keeps the fire in
  view and only crops the outer rune wall.
- The 0.9.x rebuild keeps the painted backdrop but reduces the home screen to
  one Play tile, host/join and rejoin actions, a profile chip, a labelled
  inventory action and a settings icon.
- Art, audio and bestiary labs were removed. Cosmetics moved to a dedicated
  inventory with free previews and an explicit equip button; profile, match
  history, host/join and all settings are separate full screens.
- `client/test/backdrop.test.ts` covers the cover maths and verifies the shipped
  asset is a wide JPEG.

**DoD**

- [x] `npm run verify` (220 tests / 33 files), typecheck clean.
- [x] `npm run build` copies `art/menu-hall.jpg` into `client/dist/art/`.
- [ ] On a phone: confirm the art fills the screen with no bars, the campfire is
      visible between the two columns, and the title is readable over the arch.
- [ ] Confirm every menu action is reachable by touch (solo, host, join,
      rejoin when present, profile, four class rows, both toggles and four tools)
      and that no control overlaps another.
- [ ] Confirm rotation/aspect changes and a browser window still fill the
      background without gaps.

## P6-15 Player redesign (0.7.5)

The four player classes were a single bean body recoloured per class, with two
idle and four walk frames. They are now hand-drawn pixel-art sprites on a
shared 48×48 integer grid with chibi proportions and per-class outfits, and the
guardian skin sheet added in 0.7.4 was removed.

- **Art:** `client/src/art/player/` splits into `pixels.ts` (integer 1-px
  primitives), `rig.ts` (skeleton + shared head/boot/hand parts), `pose.ts`
  (animation curves and timings), one module per class, `hats.ts`, `frame.ts`
  and `palette.ts`. No image assets, no anti-aliasing, `NEAREST` sampling.
- **Class identity** is silhouette + materials, not suit colour: the knight is
  rebuilt from the supplied plumed-knight reference — a huge blue great helm
  with a five-barred steel visor and red crest, steel pauldrons and gauntlets,
  a belted tunic with flared tassets and steel-toed sabatons, and no shield —
  plus wizard flared robe and star hat, rogue cat-eared hood with crossed
  daggers, engineer visor, goggles and backpack. Player colour only tints cloth.
  The knight helm and crest are a separate `knight-helm.ts` module.
- **Animation:** idle 4, walk 8, attack 1, dash 1 per direction = 14 frames ×
  3 directions × 4 classes = 168 default textures. Walk has a two-contact
  stride, pelvis lift, per-foot lift, shoulder counter-rotation and arm
  counter-swing; pose curves are periodic so speed only changes the frame time.
- **Cosmetics:** `BARE`, `BEANIE`, `CAP`, `CROWN` are drawn as real hats in every
  direction; patterns draw a chest sash, bandolier or glowing sigil.
- **Proportions:** two heads tall — a wide egg body, a big round head (~40% of
  the height) and stubby limbs with oversized boots. The world draw is 1:1 at
  48 px, so authored pixels are screen pixels.
- **Memory:** frames are stored 1:1 with the 48-px grid (~1.5 MB for all
  defaults, ~1.5 MB per custom look). The profile portrait alone is painted at
  3× (144 px) where it is actually shown large.
- **Removed:** the painted Hooded Guardian sheet and its loader/fallback code
  (`client/public/art/` now holds only `menu-hall.jpg`).

**DoD**

- [x] `npm run verify` (232 tests / 34 files), typecheck clean.
- [x] `client/test/player.test.ts`: frame table, distinct poses, planted foot on
      every walk frame, ground line in all directions, profile leg separation,
      per-class signature materials, five distinct hats, three patterns, and
      scale constants against the 48 px world size.
- [x] Contact sheets (`docs/screenshots/player-*.png`) rendered offline for all
      classes, directions, states, hats and the real 48/32/144 px display sizes,
      then inspected before shipping.
- [ ] On a phone: walk a full circle with each class and confirm the feet do not
      float or slide, the weapon hand stays aligned, and 60 fps holds with four
      players on screen.
- [ ] On a phone: browse every colour, pattern and hat in Profile and confirm
      each hat sits correctly in all three directions and switching is instant.

## P6-16 Higher-resolution renderer and bitmap knight (0.8.0)

> **Superseded in 0.9.0.** The bitmap knight and the four-class rig were replaced by one
> layered base body. `client/public/art/knight-sheet.png`, `tools/knight-sheet.py` and
> `client/test/knightBitmap.test.ts` were deleted; this section is kept as history.

The 1.5× presentation was replaced by an integer 2× backing store, and the
hand-drawn knight was replaced by the supplied bitmap sheet. Layout and
gameplay still use the 960×540 design units.

- **Renderer:** `RENDER_SCALE = 2` in `shared/src/constants.ts`. The canvas is
  created at `VIEW × 2`, UI cameras zoom by 2 and world cameras multiply their
  design zoom by 2, so every logical position keeps its meaning. Procedural
  textures are forged at 2× and world sprites display at `ART_INV` (0.5).
  Render textures for the arena, dungeon rooms and wall shadows are also baked
  at 2×.
- **Knight:** `client/public/art/knight-sheet.png` is a 2880×864, 10×3 grid of
  288×288 cells (`idle · walk 1 … walk 8 · dash` × `front · side · back`).
  `art/player/bitmap.ts` slices a cell into the 48-unit frame, plays eight
  distinct drawn walk frames in every direction and recolours the saturated
  blue armour band to the suit colour while preserving steel, the red crest,
  leather and the outline. The side walk replays the eight stored cells in
  `KNIGHT_SIDE_WALK_ORDER` so the support foot alternates every frame; the
  sheet's drawing order held the same foot up twice and stalled the loop.
  Front and back walk frames are held 1.5× longer because the stride is hidden
  there; an attack facing away from the camera keeps the idle drawing instead
  of the back-view crouch. Hats are disabled for the knight; the great helm is
  part of the bitmap. Chest patterns still overlay.
- **Asset pipeline:** `art-src/knight-2.png` is the generated source. It has a
  baked checker background, so `tools/knight-sheet.py` keys the neutral light
  squares and erodes a pixel, then finds the ten column and three row bands,
  hardens alpha, scales every pose to 43 logical px and registers the soles on
  the 44-unit ground line (the side row already faces right, matching the
  runtime flip for leftward aim).
  Runtime never reads the source or needs Python.
- **Removed:** `art/player/knight.ts` and `knight-helm.ts`, the procedural
  knight fallback, the unused `PLAYER_WORLD_SCALE`, and the old 72 px sheet.
- **Memory and boot:** 168 default frames are 96×96 RGBA (~6.2 MB); the profile
  portrait is 288×288 and the knight forges one portrait instead of four. The
  full-screen `fx_vignette` is forged at 1× with no supersampling, avoiding a
  ~30 MB temporary canvas at boot.
- **Crisp UI:** text is rendered at `RENDER_SCALE`, the QR canvas and minimap
  are forged at the backing density, and the minimap label uses the same
  resolution. HUD crosshair and audio-wave scales were corrected for the
  denser texture size.
- **Docs and sheets:** README, the art spec and the contact sheets were updated
  for 2× storage, the 288 px portrait and the bitmap knight.

**DoD**

- [x] `npm run verify` (236 tests / 35 files), typecheck clean.
- [x] `npm run build` (Vite production build) succeeds.
- [x] `client/test/knightBitmap.test.ts` pins the 10×3 grid, the 288 px cell,
      the eight walk columns and the dash column; `player.test.ts` checks the
      knight draws the sheet once, ignores hats and that memory stays under
      8 MB.
- [x] `docs/screenshots/player-*.png` regenerated from the real frame code at
      world 48 / UI 32 / portrait 288; the hat sheet covers the three classes
      that still have hats.
- [ ] On a phone: confirm text and edges are crisp at 2×, four players hold
      60 fps, and the arena/dungeon render textures do not exhaust memory.
- [ ] On a phone: confirm the knight's walk and dash read at gameplay zoom and
      that every suit colour recolours the armour without tinting steel or the
      red crest.

## Phase 6 Gate

```bash
npm run verify
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
# install app-debug.apk on 2 phones, host on one of them, play over hotspot
```

**3-bullet checklist**

1. The APK installs, opens landscape fullscreen, and stays awake during play.
2. Two phones join the host over a hotspot with the QR/address flow.
3. A full co-op run and a full PvP match play at ≥55 FPS with no disconnects.

**Verification record (2026-11-29)**

| Check | Result |
|---|---|
| `npm run verify` | 128 tests pass (20 files), typecheck clean |
| `npm run build` | 1.44 MB JS (407 KB gzip) + 4 lazy Capacitor chunks |
| `npm run gen:brand` | 15 launcher PNGs (legacy + adaptive foreground, 5 densities) and 11 splash screens |
| `npm run cap:sync` | copies `dist/`, registers the App and Keep Awake plugins |
| Android manifest | landscape sensor, fullscreen theme, cleartext + network security config, INTERNET / ACCESS_NETWORK_STATE / WAKE_LOCK |
| Back button | opens `PauseScene` (RESUME / LEAVE MATCH); ESC does the same on desktop |
| Background | app-state listener pauses the local scene and runs a 3-2-1 resume; keep-awake released on shutdown |
| Host migration | host leaves the lobby → next connected player is promoted; room view marks the new host |
| Reconnect | rebind by token restores the same slot and host id; expired windows retire the player |
| Fuzz | 1,000 malformed frames parsed without throwing |
| Soak | 10-minute 6-bot PvP: tick p95 1.70 ms, 30.6 KB/s per bot, 0 drops, 0 errors, memory −2.8 MB |
| Display | canvas fills the screen: 1200x540 on a 20:9 phone, 960-wide UI centred, bars hidden by `MainActivity` |
| Back gesture | one `backButton` dispatcher walks the active scenes (`handleBack`), so menus navigate and the root menu exits the app |
| Server address | APK Host/Join screens ask for `ip:8080`, persist it and point `wsUrl()` at that machine |
| Phone host | `server/src/mobile.ts` bundled to 311 KB; `/api/net` + hello/welcome verified by tests; same protocol as the PC server |
| Phone host bundle | runs under plain Node (`PORT=8099 node client/dist/nodejs/index.js`) and answers `/api/net` |
| CI | `.github/workflows/android.yml` builds the debug APK on JDK 21 / SDK 36 / NDK 27.3 / CMake 3.22 and uploads the artifact |

**Deviations from the original plan**

- The APK is built by GitHub Actions, not on the phone. The Ubuntu environment has Node and
  JDK 21 but no Android SDK, and Gradle + SDK downloads are slow enough to risk being killed by
  Android. `README_ANDROID_BUILD.md` documents both the CI path and a local build.
- Low-perf lighting repaints every 120 ms (~8 Hz) instead of the planned 15 Hz, which is cheaper
  on weak GPUs; the other low-tier cuts (shadows, casings, torch glow, lava lights, particles)
  follow the plan.
- The design resolution stays 960x540; instead of letterboxing, the canvas grows to the device
  aspect (capped at 1600x540) and only the world uses the extra width. Menus and HUD are centred
  and scaled with a camera zoom, so the 960-wide layouts did not need redesigning.
- Recent host addresses use WebView `localStorage`, not `@capacitor/preferences`. Both persist
  across launches and localStorage also works in the browser build, so the Preferences plugin
  was removed to keep the APK lean.
- The pause menu freezes the local client only. The server stays authoritative and keeps the
  match running, because pausing a live LAN match for one player would desync the others.
- The 60-minute soak and the on-device performance/airplane tests are still pending real
  hardware; the 10-minute soak and the automated reconnect/migration tests cover the code paths.
- Texture atlas consolidation and a measured allocation audit were not attempted yet; the
  procedural texture set is already generated once at boot and shared through the texture cache.
- Phone hosting embeds a Node runtime, so the APK grows by tens of MB and ships only the
  `arm64-v8a` slice. The host must keep the app in the foreground because Android freezes
  backgrounded processes; a foreground service is the follow-up if players need otherwise.
- The embedded runtime can only boot once per app launch (plugin limitation). Leaving a room and
  hosting again is fine because the server stays up; a hard restart of the server needs an app
  restart.
- A phone host is also a player, so it could tamper with its own build. The server stays
  authoritative for every other player; a neutral PC host is still the anti-cheat option for
  competitive matches.

**Remaining before "Project complete":** install the CI artifact on two phones, host on one of
them, play a co-op run and a PvP match over a hotspot, and record FPS, 1% low, heap growth and
airplane-mode recovery on the weakest device.

## P7-01 Manual aim only; your own shots on your own clock (0.13.3)

Two leftover sources of "that is not where I aimed":

- **Auto-aim is gone.** The server still bent a shot onto the nearest enemy in a 55° / 420 px
  cone (and a held burst could keep re-aiming), a 5° assist snapped touch aims, practice and
  co-op had their own copies, and the AIM ASSIST toggle did nothing but hide the truth. Every
  layer is removed. The shot angle is now always the commanded `ax,ay`; a command without
  `BTN.AIM_ACTIVE` keeps the last facing. `resolveAim` no longer re-aims a drained tick, so a
  held trigger cannot fan a burst.
- **Bullets no longer leave from behind a strafing knight.** Bullet snapshots ride the
  interpolated clock, one render buffer behind "now" (83 ms then, 50 ms now), while your own
  knight is predicted at "now".
  Your bullets are now projected forward along their velocity by that same delay
  (`client/src/net/bulletLead.ts`) minus the tick the drawn knight is still smoothing through,
  so the stream comes out of the muzzle. Remote bullets are untouched; their shooter is delayed
  too.
- **Own shot feedback comes from the live knight.** The muzzle flash, 90 ms tracer streak and
  casing were drawn at the position stored in the `Shot` event, which is already a buffer old.
  They now use the predicted pose, so they start at the muzzle. The *angle* still comes from the
  event, because that is the angle the server built the bullet with.
- **The PvP buffer is half a frame shorter.** `PVP_INTERP_DELAY_MS` went from 83 ms to 50 ms:
  one and a half 30 Hz frames, still enough that a future frame is always in hand, and 33 ms
  less lead for every shot at a moving target. A `client/test/interpolator.test.ts` case pins
  the property (the sample time stays strictly behind the newest frame).
- **Hit resolution rewinds to what you actually saw.** The reported `lag` used the nominal
  buffer, so a render clock still catching up (up to a tick) made bullets pass behind a moving
  target. It now uses the real offset between "now" and the frame on screen.
- **The timeline is monotonic.** `snap.time`, `welcome.serverTime` and `pong.serverTime` come
  from `serverMs()` (derived from `performance.now()`), and the client's estimate is built on
  `performance.now()` too, seeded from the welcome frame. A clock step on either phone can no
  longer move the render clock and freeze remote bodies for seconds.
- **A second match no longer loses prediction.** The input `ack` is a high-water mark that only
  grew, and every `NetGameScene` counts its commands from 1. After a rematch (or any second
  scene on the same player slot) the client saw `ack` far above its own `seq`, dropped every
  pending command as already acknowledged and snapped the body to the server position on every
  snapshot — full rubber-banding for the whole match, with no error anywhere. `startMatch` now
  resets `ackSeq`, `lastSeq`, `input` and `inputQueue` per player.
- **The render clock snaps back after a crawl.** A kill slow-motion runs the presentation at
  0.25× for 1.2 s, leaving the clock 0.9 s behind; easing back at 18% took five seconds, all of
  them played against a world older than the host's (lag compensation is capped at 180 ms).
  Anything more than one buffer behind now snaps forward in a single frame.
- **Camera look-ahead no longer grows with the aim drag.** Pushing the thumb from the 22 px dead
  zone to the 60 px fire ring used to slide the frame by up to `CAM_LOOKAHEAD_PUSH_PX` (140 px)
  on top of the default lead, moving the target under the reticle just as you fired. The lead is
  now a fixed 0.55 × `CAM_LOOKAHEAD_PX` in the facing direction. `aimLook` /
  `aimLookStrength()` and the setting went away with it.

**DoD**

- [x] `server/test/arena.test.ts`: a command without `BTN.AIM_ACTIVE` keeps the facing even with
      an enemy inside the old cone, and a held burst without commands does not move the aim.
- [x] `client/test/bulletLead.test.ts`: own bullets lead along their velocity, other players'
      bullets and every non-bullet entity stay put, and a stalled clock is capped.
- [x] `client/test/touchAim.test.ts`: the drag heading is identical at 23 px and 120 px, so
      pushing out to fire cannot bend the shot.
- [x] `server/test/room.test.ts`: a 30-command first match leaves `ackSeq` at 30, and the second
      match starts at 0 so a `seq: 1` command is acked instead of ignored.
- [x] `server/test/clock.test.ts`: `serverMs()` reads like epoch milliseconds, never goes
      backwards, and ignores a moved wall clock.
- [x] `client/test/renderClock.test.ts`: a 0.9 s lag snaps onto the target, a 180 ms lag still
      eases, and a deliberate crawl is allowed while the effect runs.
- [x] `npm run verify` (294 tests).

---

## P7-02 No passive perks in PvP (0.13.4)

The between-round perk draft is removed, together with the 16-perk pool and every effect that
depended on it. A PvP match is now pure base-kit duels:

- **Round flow:** `intro` → `fight`/`sudden` → `result` → next round. The
  `draft` phase, the 12 s pick timer and the reverse-elimination hand are gone; the result
  banner flows straight into the next countdown.
- **No stat snowball.** `Fighter.perks`, `recomputeMaxHp`'s perk terms, `speedOf`/`damageMul`/
  `fireRateMul`/knockback multipliers and the dash cooldown multiplier are deleted. The only
  mid-round power change left is the crate weapon.
- **Perk-only mechanics removed:** fire-dash trails, death grenades, second wind, vampiric
  healing, thorns, phase-shift wall pass, bullet-time slow, bounce/ricochet/lucky-shell
  overrides, ammo magnet and the HUD perk chips.
- **Wire and UI:** `PvpPhase` no longer has `draft`, `PvpState` no longer carries `draft` or
  `perks`, `PvpPlayerState` no longer carries `perks`, and `choices` is co-op-only
  (`weapon`/`shrine`). `EV.Perk` and `ENT.Fire` (used only for fire-dash patches) are gone.
  `PROTOCOL_VERSION` is 15, so 0.13.3 and 0.13.4 clients cannot share a room.
- **Co-op is untouched:** shrine blessings and weapon choices remain; only the PvP passive
  draft was removed.

**DoD**

- [x] `server/test/arena.test.ts`: a full first-to-5 match goes `result` → `intro` with no
      draft phase and no player input between rounds.
- [x] `shared/test/content.test.ts`: the shared content still ships 14 weapons and no perk
      catalog.
- [x] `npm run verify` (274 tests).
- [x] PvP bot soak: no draft turns, rounds and rematches still complete, 0 errors.

---

## Cross-Phase Engineering Rules

1. **No phase skipping.** A failing gate blocks the next phase.
2. **No unverified code.** Every new system gets at least one automated test or a documented
   manual DoD.
3. **No magic numbers.** Gameplay values go to `/shared` with a name and a comment.
4. **No silent errors.** Network and asset failures log with context and surface to the player.
5. **Small files.** Split a module before it reaches ~300 lines.
6. **One source of truth.** Client and server import the same definitions; drift is a bug.
7. **Performance is a feature.** Any effect that costs >2 ms/frame must justify itself or be
   toggleable.
8. **Playable at every gate.** Each phase ends in something the user can actually play.

---

## Appendix A — Command Cheat Sheet

| Command | Purpose |
|---|---|
| `npm run dev` | Server + Vite with HMR |
| `npm run dev:client` | Vite only |
| `npm run dev:server` | Server only |
| `npm run build` | Typecheck + build all |
| `npm run start` | Production server on 8080 |
| `npm run verify` | Typecheck + lint + tests + map validation |
| `npm run test` | Unit tests |
| `npm run test:server` | WS integration + bots |
| `npm run gen:assets` | Export PNGs to /tmp for review (not shipped) |
| `npx cap sync android` | Copy web build into Android project |
| `cd android && ./gradlew assembleDebug` | Build debug APK |

## Appendix B — Known Risks by Phase

| Phase | Risk | Early warning | Mitigation |
|---|---|---|---|
| 2 | Procedural art looks flat | Silhouettes unclear at 50% | Outline pass + palette contrast review |
| 2 | Lighting kills FPS | FPS <50 when 10 lights | Half-res RT, 20 Hz, cap 12 brushes |
| 3 | Rubber-banding | Prediction error >6 px logs | Increase interp delay to 120 ms, tune accel |
| 3 | Phone cannot reach host | QR loads but WS fails | Show IP + firewall hint, test hotspot |
| 4 | Dungeon rooms unreachable | Validation test fails | Regenerate with retry, seed search |
| 4 | Boss desync | HP bar differs | Boss state fully in snapshot, no client logic |
| 5 | Perk interactions explode | Damage NaN/negative | Clamp + unit matrix test |
| 5 | Sudden death unfair | Spawns on players | Spawn markers + 1 s telegraph |
| 6 | Gradle/SDK download slow | Hours on phone | Do Android build on PC, document |
| 6 | Cleartext blocked | WS fails only in APK | Network security config + log |
