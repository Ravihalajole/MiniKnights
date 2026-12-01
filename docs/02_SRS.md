# MiniKnights — Software Requirements Specification (SRS)

| Field | Value |
|---|---|
| Version | 1.0 (Phase 1 baseline) |
| Date | 2026-11-29 |
| Standard | Adapted IEEE 830 structure |
| Related docs | `01_GDD.md`, `03_ARCHITECTURE_AND_NETWORKING.md`, `05_IMPLEMENTATION_ROADMAP.md` |

Requirement IDs are stable and referenced by the roadmap. **MUST** = release blocking.
**SHOULD** = expected, may slip with a written note. **MAY** = optional.

---

## 1. Introduction

### 1.1 Purpose

Define the functional and non-functional requirements for MiniKnights: a LAN-only, 2D top-down
action game for Android (Capacitor) and desktop browsers, with an authoritative Node.js game
server, two modes (co-op dungeon, PvP arena), procedurally generated pixel art, and synthesized
audio.

### 1.2 Scope

**In scope**

- Host/join over local Wi-Fi or phone hotspot, no internet required after install.
- Co-op dungeon raid for 1–4 players and PvP arena for 2–6 players on one server.
- Touch controls (Android) and keyboard/mouse (desktop) with identical gameplay rules.
- Procedural sprite/tile generation and Web Audio SFX at runtime.
- Android APK packaging via Capacitor with landscape fullscreen.

**Out of scope (v1)**

- Internet/relay multiplayer, accounts, cloud persistence, matchmaking, anti-cheat beyond
  server authority, monetization, gamepad input, iOS packaging.

### 1.3 Definitions

| Term | Meaning |
|---|---|
| Tick | One fixed simulation step on the server (1/30 s) |
| Snapshot | Serialized world state sent server→client (15 Hz) |
| Room | A server-side lobby/match instance identified by a 4-char code |
| Host | The player whose device runs the Node server (or a PC) |
| Downed | Co-op state at 0 HP, revivable, not yet eliminated |
| i-frames | Invulnerability window during dash |
| TTK | Time to kill a full-HP target |
| DoD | Definition of Done (verification test) |

---

## 2. Overall Description

### 2.1 Product perspective

A monorepo with three packages: `client` (Phaser 3 + Vite, also the Capacitor web root),
`server` (Node + `ws`, authoritative simulation, static file host), `shared` (types, constants,
weapons, perks, maps, pure simulation helpers). One machine runs the server; all devices connect
over LAN via `ws://<ip>:8080/ws` and load the client from `http://<ip>:8080`.

### 2.2 User classes

| User | Needs |
|---|---|
| Player on phone | Instant join by QR, readable HUD, thumb-friendly controls, stable 60 FPS |
| Player on PC | Same game with mouse precision, easy dev testing |
| Host | Clear IP/room code, ability to start/kick, visible connection quality |
| Developer | Hot reload, deterministic sim, clear logs, small modules |

### 2.3 Operating environment

- **Client:** Android 8.0+ WebView (Chrome 90+), landscape, 720p–1440p, 2–8 GB RAM;
  desktop Chrome/Firefox/Edge current.
- **Server:** Node.js 20+ on Windows/macOS/Linux or Android via Termux (best-effort); single
  process, ≤200 MB RSS for 6 players.
- **Network:** same subnet, 2.4/5 GHz Wi-Fi or phone hotspot; no internet dependency. Expected
  RTT 3–40 ms; must remain playable up to 120 ms.

### 2.4 Design constraints

- Web technologies only; no native game engine.
- No binary art/audio assets: everything generated from code at boot (fonts may be system fonts
  or procedurally drawn bitmap glyphs).
- Server authoritative for all gameplay-affecting state.
- All shared gameplay numbers live in `/shared`; client and server import the same constants.
- Modules ≤ ~300 lines; no circular imports between `shared → client/server`.

### 2.5 Assumptions

- Players are on the same LAN and can reach the host's IP (hotspot client isolation disabled).
- Host device stays awake and on the network during a match.
- Android WebView supports WebGL2 (fallback to Canvas renderer allowed at reduced effects).

---

## 3. Functional Requirements

### 3.1 App lifecycle & boot (FR-BOOT)

| ID | Requirement | Acceptance |
|---|---|---|
| FR-BOOT-01 | The client MUST boot to the main menu in <3 s on a mid-range phone (cold WebView, cached build). | Measured via `performance.now()` marker logged to console |
| FR-BOOT-02 | The client MUST generate all textures and audio before showing the menu, with a progress bar. | No texture key missing warnings; menu only after `assetsReady` |
| FR-BOOT-03 | If WebGL is unavailable the client MUST fall back to Canvas renderer and disable dynamic lighting, logging a clear warning. | Forced `Phaser.CANVAS` boot still playable |
| FR-BOOT-04 | The app MUST lock to landscape and stay awake during gameplay on Android. | Rotation ignored; screen does not dim in a 10 min test |
| FR-BOOT-05 | A fatal boot error MUST show a readable error panel with a copyable diagnostic string, never a blank screen. | Simulated asset failure shows panel |

### 3.2 Networking & lobby (FR-NET)

| ID | Requirement | Acceptance |
|---|---|---|
| FR-NET-01 | Server MUST auto-detect and display all non-internal IPv4 addresses and select the most likely LAN IP. | Host screen shows e.g. `192.168.1.24:8080` |
| FR-NET-02 | Host lobby MUST show the room code and a scannable QR. Browser-hosted lobbies encode `http://<ip>:8080/?room=<CODE>`; phone-hosted lobbies encode `miniknights://join?code=<CODE>&host=<ip>:<port>`. | Scanning opens the join screen/app with the address and code prefilled |
| FR-NET-03 | Client MUST join a room by code, shared link or QR deep link within 2 s on LAN, and MUST offer one-tap rejoin of the last room. | Join succeeds; invalid code shows inline error; rejoin remembers host and code |
| FR-NET-04 | Lobby MUST support username (1–12 chars, profanity-free fallback), class select, ready toggle, mode select (co-op/PvP), and start by host. | 4 clients ready → host starts; non-host cannot start |
| FR-NET-05 | Server MUST enforce mode player caps: co-op 1–4, PvP 2–6; extra joins get a clear rejection. | 5th co-op join rejected with message |
| FR-NET-06 | Server MUST run at a fixed 30 Hz tick and send snapshots at 15 Hz. | Server telemetry logs actual Hz within ±2 |
| FR-NET-07 | Client MUST send inputs at 30 Hz with the last 3 inputs redundantly for loss tolerance. | Packet loss simulation at 10% still moves smoothly |
| FR-NET-08 | Client MUST predict local movement/dash and reconcile against server `ack` without visible snapping. | Max correction < 6 px visually; logged corrections |
| FR-NET-09 | Remote entities MUST be interpolated with a 100 ms buffer; no teleporting at 15 Hz snapshots. | Smooth motion at 15 Hz snapshot rate |
| FR-NET-10 | Client MUST display live ping (RTT) and connection quality (Good <60 ms, Fair <120 ms, Poor ≥120 ms). | Values update every 1 s |
| FR-NET-11 | On disconnect, the client MUST show a reconnect overlay and attempt reconnection for 20 s with the same player slot if the match is <90 s old. | Wi-Fi toggle test: reconnect restores control |
| FR-NET-12 | Server MUST drop a player after 10 s without input heartbeats and mark them disconnected; co-op continues, PvP round continues. | Kill client process; server logs timeout |
| FR-NET-13 | Server MUST reject malformed JSON, unknown message types, and out-of-range inputs without crashing. | Fuzz script sends 1,000 bad frames; server stays up |
| FR-NET-14 | Server MUST rate-limit inbound messages to 120/s per socket and close abusive sockets. | Flood test closes socket with code 1008 |
| FR-NET-15 | Host MUST be able to kick a player from the lobby and return them to the menu with a reason. | Kicked client shows reason |
| FR-NET-16 | Server MUST advertise joinable lobby rooms over UDP (port 41234) and the Android client MUST list nearby rooms for tap-to-join. | Room appears within 2 s; tapping joins without typing; list expires stale rooms within 7 s |

### 3.3 Shared gameplay (FR-GAME)

| ID | Requirement | Acceptance |
|---|---|---|
| FR-GAME-01 | Player movement MUST be 8-directional with acceleration/friction, at class-defined speed, on both input schemes. | Same distance covered on touch and keyboard |
| FR-GAME-02 | Dash MUST travel ~150 px over 0.18 s, grant 0.22 s i-frames, cost a 1.4 s cooldown, and be blocked by walls. | Dash through a bullet takes no damage |
| FR-GAME-03 | Firing MUST support auto-aim (nearest target in cone) and manual twin-stick aim; desktop uses mouse. | Auto-aim locks; manual overrides |
| FR-GAME-04 | Weapons MUST implement all stats in `01_GDD.md` §4 and be data-driven from `/shared/weapons.ts`. | Stat table test harness passes for all 14 |
| FR-GAME-05 | Weapon swap MUST take 0.25 s and cancel reload; reload MUST be interruptible by dash. | Observed state transitions |
| FR-GAME-06 | Projectiles MUST collide with walls, solid props, players/enemies per faction, and be despawned on lifetime/range expiry. | No projectile passes a wall |
| FR-GAME-07 | Explosions MUST apply radial falloff damage, knockback, screen shake, and chain-detonate barrels within 90 px. | Barrel chain test destroys 3 barrels |
| FR-GAME-08 | Destructible crates MUST drop health or ammo and play a break effect. | 10/10 crates drop loot |
| FR-GAME-09 | Spike traps, lava, chasms, bushes, bounce pads, teleporters MUST behave per GDD §6.1. | Per-object test in sandbox |
| FR-GAME-10 | Downed/revive MUST work in co-op: 20 s bleed-out, 2.5 s hold revive, 50% HP on revive. | Two-client revive test |
| FR-GAME-11 | PvP rounds MUST be first-to-5 with perk draft between rounds, losers picking first. | Full 5-round match test |
| FR-GAME-12 | Sudden Death MUST start at 60 s: lava crumbles, monsters invade, damage pulse at 110 s. | Timer-driven test with accelerated clock |
| FR-GAME-13 | Final kill MUST trigger 1.2 s slow-mo + 1.35× zoom, then results. | Visual verification, inputs ignored |
| FR-GAME-14 | Co-op boss MUST have 3 phases with the mechanics in GDD §7.1 and a defeat/victory screen. | Scripted boss run |

### 3.4 Procedural art & audio (FR-ASSET)

| ID | Requirement | Acceptance |
|---|---|---|
| FR-ASSET-01 | All sprites/tiles/icons MUST be generated at runtime into Phaser textures from deterministic pixel matrices. | Texture audit lists 100% of required keys |
| FR-ASSET-02 | No network requests for images or audio; no `<img>`/`<audio>` tags. | DevTools network tab shows only JS/CSS/WS |
| FR-ASSET-03 | Player classes MUST have idle (2), walk (4), attack (3), dash (2), downed (1) frames per 4 directions, or a rotation-based equivalent. | Animation preview scene shows all states |
| FR-ASSET-04 | 26 SFX MUST exist and play through a single synthesized audio bus with a master limiter. | SFX test scene triggers each |
| FR-ASSET-05 | Audio MUST unlock on first user gesture and respect a mute toggle persisted in `localStorage`. | Autoplay warning absent; mute persists |
| FR-ASSET-06 | Dynamic lighting MUST degrade gracefully: full (WebGL), simplified (Canvas), off (low-perf mode). | Toggle in settings changes mode live |

### 3.5 HUD, controls & UX (FR-UI)

| ID | Requirement | Acceptance |
|---|---|---|
| FR-UI-01 | Touch controls MUST use a floating left stick and right-side action buttons with ≥44 dp targets. | Usability check on 6" phone |
| FR-UI-02 | UI MUST respect safe-area insets and scale with screen height (single `uiScale`). | Notch devices show no clipped HUD |
| FR-UI-03 | HUD MUST show party HP / scoreboard, mini-map, ammo, dash cooldown, ping, wave or timer. | All elements visible in both modes |
| FR-UI-04 | Pause MUST be host-controlled in multiplayer with a 3-2-1 resume countdown. | Non-host pause requests notify host |
| FR-UI-05 | Settings MUST include shake intensity, damage numbers, auto-fire, mute, and low-perf mode, persisted locally. | Values survive app restart |
| FR-UI-06 | All interactive UI MUST have pressed/hover/disabled states and be operable with mouse and touch. | Manual pass |
| FR-UI-07 | The profile MUST persist callsign, class, suit colour, pattern, headgear, XP and lifetime stats on the device, and survive an app restart. | `profile.test.ts`; relaunch check |
| FR-UI-08 | Avatar cosmetics MUST unlock by profile level, and a locked item MUST never be equipped from a tampered save. | Look packing/unlock tests |
| FR-UI-09 | A player's look MUST be relayed to the lobby and to every `MatchStart`, so remote avatars match on all phones. | Protocol + room tests; two-phone check |
| FR-UI-10 | XP MUST be awarded once per finished online match or co-op run, and shown as a level/XP reward. | Profile reward tests; on-device match check |
| FR-UI-11 | The main menu MUST draw the painted dungeon-camp background full-bleed and arrange controls in side columns, keeping the campfire and title unclipped. | `backdrop.test.ts`; no gaps at 16:9/wide aspects; all actions tap-reachable |
| FR-UI-12 | Player characters MUST render from the painted 24-frame Hooded Guardian sheet on every class and surface (world, HUD, lobby, roster, profile), at one shared feet baseline. | `guardian.test.ts`; on-device pass |

> **0.7.5 note on FR-UI-07/08/09:** the painted guardian has a fixed outfit, so suit
> colour, pattern and headgear are still saved, validated, packed and relayed, but
> they are no longer drawn. The cosmetics pickers are parked with the procedural
> look art; the profile shows an outfit card instead.

### 3.6 Packaging & deployment (FR-PKG)

| ID | Requirement | Acceptance |
|---|---|---|
| FR-PKG-01 | The server MUST serve the built client and WebSocket on a single port (default 8080). | One URL works on phone |
| FR-PKG-02 | Capacitor Android build MUST be landscape, fullscreen, and allow cleartext LAN traffic. | APK installs and connects to `ws://192.168.x.x:8080` |
| FR-PKG-03 | The app MUST let the user type/scan a host address and remember the last 3 hosts. | Rejoin in 2 taps |
| FR-PKG-04 | A beginner README MUST document JDK/Android Studio setup, `npx cap sync`, APK build, install, and hosting. | A non-developer can follow it |
| FR-PKG-05 | App MUST recover from WebView pause/resume without losing the socket silently (reconnect overlay). | Background 30 s then resume |

---

## 4. Non-Functional Requirements

### 4.1 Performance (NFR-PERF)

| ID | Requirement | Measurement |
|---|---|---|
| NFR-PERF-01 | ≥55 FPS average, ≥45 FPS 1% low, on a mid-range Android (Snapdragon 6-series, 4 GB) in a 6-player PvP match with 60 projectiles. | In-game FPS overlay, 3 min sample |
| NFR-PERF-02 | Frame time budget: sim ≤4 ms, render ≤10 ms, GC pause ≤4 ms. | `performance` markers |
| NFR-PERF-03 | Object pools MUST cover bullets (256), particles (512), damage numbers (48), casings (64), with zero runtime allocations in steady state. | Heap snapshot delta over 60 s <2 MB |
| NFR-PERF-04 | Cold boot to menu ≤3 s on mid-range; texture generation ≤900 ms. | Boot timing log |
| NFR-PERF-05 | Memory ≤250 MB WebView RSS in a 6-player match. | `adb shell dumpsys meminfo` |
| NFR-PERF-06 | Server tick CPU ≤8 ms at p95 for 6 players; ≤40 MB heap growth per 10 min. | Server telemetry |

### 4.2 Latency & networking (NFR-NET)

| ID | Requirement |
|---|---|
| NFR-NET-01 | Input-to-visible-response ≤50 ms on LAN (local prediction), ≤120 ms end-to-end at 95th percentile. |
| NFR-NET-02 | Snapshot size ≤6 KB at 6 players / 80 entities; bandwidth ≤120 KB/s per client. |
| NFR-NET-03 | Server must tolerate 5% packet loss and 30 ms jitter without gameplay divergence. |
| NFR-NET-04 | No client may influence another client's authoritative state except through validated inputs. |
| NFR-NET-05 | Reconnect within 20 s restores the same player entity and score where the match state allows. |

### 4.3 Reliability (NFR-REL)

| ID | Requirement |
|---|---|
| NFR-REL-01 | Server must not crash on any malformed input; all socket handlers wrapped with typed error reporting. |
| NFR-REL-02 | A single client exception must not stall the match; client shows a recoverable error overlay. |
| NFR-REL-03 | Match state must survive a client disconnect (co-op continues; PvP continues with the player removed). |
| NFR-REL-04 | Server logs include timestamp, room, player, event type, and error stack for every fault. |
| NFR-REL-05 | 60-minute soak test with 6 bots shows no memory leak >50 MB and no tick drift >2%. |

### 4.4 Usability & accessibility (NFR-UX)

| ID | Requirement |
|---|---|
| NFR-UX-01 | New player reaches gameplay in ≤45 s from app open (host or join). |
| NFR-UX-02 | All text ≥14 px at 720p logical scale, contrast ratio ≥4.5:1 on HUD backgrounds. |
| NFR-UX-03 | Colorblind-safe palette plus shape-coded team outlines; no information conveyed by color alone. |
| NFR-UX-04 | Screen shake, slow-mo, and damage numbers individually disableable. |
| NFR-UX-05 | Touch targets ≥44×44 dp with ≥8 dp spacing. |

### 4.5 Maintainability (NFR-MNT)

| ID | Requirement |
|---|---|
| NFR-MNT-01 | TypeScript strict mode; no `any` in `shared`; ESLint clean on CI script. |
| NFR-MNT-02 | Files ≤~300 lines; one responsibility per module. |
| NFR-MNT-03 | Shared gameplay constants only in `/shared`; no duplicated magic numbers between client/server. |
| NFR-MNT-04 | Every message type validated by a runtime schema guard before use. |
| NFR-MNT-05 | `npm run verify` runs typecheck + lint + unit tests + map validation in <60 s. |

### 4.6 Security (NFR-SEC)

| ID | Requirement |
|---|---|
| NFR-SEC-01 | Server validates all numeric inputs (finite, clamped) and rejects unknown fields/actions. |
| NFR-SEC-02 | No `eval`, no dynamic code from network data, no HTML injection from usernames (text-only rendering). |
| NFR-SEC-03 | WebSocket origin check is permissive on LAN but logs unexpected origins; no auth tokens stored. |
| NFR-SEC-04 | Cleartext HTTP/WS is intentional for LAN; documented, scoped to local network use. |

### 4.7 Portability (NFR-PORT)

| ID | Requirement |
|---|---|
| NFR-PORT-01 | Runs on Chrome/Edge/Firefox desktop and Android WebView 90+. |
| NFR-PORT-02 | Server runs on Node 20+ on Windows, macOS, Linux (Termux best-effort). |
| NFR-PORT-03 | No dependency on external CDNs or fonts at runtime. |

---

## 5. External Interface Requirements

### 5.1 UI surfaces

1. **Boot/loading** — progress bar, generated asset count, error panel.
2. **Main menu** — Host LAN, Join LAN, Settings, How to Play.
3. **Host screen** — IP list, port, room code, QR, player list, mode toggle, start.
4. **Join screen** — code/address entry, recent hosts, QR hint, connection status.
5. **Lobby** — 6 slots, class picker, ready state, chat-free emotes (4), host controls.
6. **Game HUD** — per mode.
7. **Results** — stats table, rematch/return.
8. **Settings** — audio, effects, performance, controls.

### 5.2 Network interfaces

- `GET /` → built client (`index.html` + hashed assets).
- `GET /health` → `{ ok, version, rooms, uptime }`.
- `WS /ws` → JSON protocol defined in `03_ARCHITECTURE_AND_NETWORKING.md` §4.
- `GET /qr?text=...` MAY return a PNG QR for debugging (client renders its own QR otherwise).

### 5.3 Storage

- `localStorage` keys: `mk.settings.v1`, `mk.recentHosts.v1`, `mk.lastName.v1`.
- No cookies, no server-side persistence.

---

## 6. Data Requirements

| Data | Owner | Persistence |
|---|---|---|
| Weapon/perk/class definitions | `/shared` | Code constants |
| Map layouts | `/shared/maps` | Code, deterministic generation from seed |
| Match state | Server memory | Ephemeral |
| Player settings/name/recent hosts | Client | `localStorage` |
| Telemetry logs | Server | stdout / optional file |

---

## 7. Verification Strategy

| Level | Method | Gate |
|---|---|---|
| Unit | Vitest on `/shared` math, collision, weapon stats, message guards, map validation | `npm run test` |
| Integration | Headless WS bots driving server through lobby → match → disconnect | `npm run test:server` |
| Visual | Sandbox scenes: asset gallery, lighting demo, juice demo | Manual checklist |
| Device | 2 phones + 1 PC on hotspot; FPS/ping overlay | Phase gates |
| Soak | 6 bots, 60 min, memory/tick metrics | Phase 6 |
| Fuzz | 1,000 malformed frames | Phase 6 |

---

## 8. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Android WebView performance with lighting | Low FPS | Half-res light RT at 20 Hz, additive glows fallback, low-perf mode |
| Wi-Fi jitter on hotspot | Rubber-banding | 100 ms interpolation, input redundancy, prediction, visible ping |
| Server on phone (Termux) restrictions | Hosting friction | Primary path: host on PC; phone hosting documented as optional |
| Cleartext HTTP blocked | Cannot join | Capacitor network security config + documented fallback |
| Procedural art looks flat | Quality | Palette discipline, outline pass, shading pass, animation review per phase |
| Scope creep (6 phases) | Delay | Phase gates, explicit non-goals, no feature without a DoD test |

---

## 9. Requirement → Phase Traceability

| Phase | Requirement groups |
|---|---|
| 2 | FR-BOOT, FR-GAME-01..09, FR-ASSET, FR-UI-01..03, NFR-PERF-02/04 |
| 3 | FR-NET-01..15, NFR-NET, NFR-REL-01/03 |
| 4 | FR-GAME-10/14, co-op content, NFR-REL-02 |
| 5 | FR-GAME-11..13, PvP content |
| 6 | FR-PKG, NFR-PERF-01/03/05/06, NFR-REL-05, NFR-UX |

---

## 10. Acceptance of This Document

Phase 1 is complete when all five documents exist, are internally consistent (same weapon counts,
tick rates, map sizes, class stats), and the user approves. No engine code is written before that
approval.
