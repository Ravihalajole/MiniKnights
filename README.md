# MiniKnights

A LAN multiplayer 2D action game for Android phones. One phone hosts the
authoritative Node server inside the app; every other phone on the same Wi-Fi or
hotspot taps the host's room from the **ROOMS NEARBY** list. There is no PC
server, room code or address to type. Every player controls the same smooth
chibi base body; its outfit, headwear, face, back gear, held item and trail are
layered on top procedurally at boot. FX and UI are generated the same way; all
audio is synthesized with Web Audio, and the home screen uses one painted
backdrop (`client/public/art/menu-hall.jpg`).

- **PvP arena** — first to 5 rounds, no passive perks, crates, hazards, sudden
  death, dash knockback and a slow-motion final kill.
- **Solo battle royale** — a 3-2-1 countdown, then drop into any arena against
  seven AI knights with random looks; everyone starts on the same Rusty Pistol,
  they fight each other and you, and the last knight standing wins. Offline, no
  server or room needed.
- **One body, many looks** — seven cosmetic slots, 107 cosmetics (39 skins and 39 faces) and four skill loadouts.
- **Player profile** — name, skill loadout, XP levels, lifetime stats and recent match
  history. The separate inventory previews every skin, face and accessory, and only equips
  when you press the equip button. Your look is shown in the lobby and in matches.

## Quick start (development)

The shipped product is the Android app; these commands are the browser dev
harness used while working on the game.

```bash
npm ci
npm run dev          # server on :8080 + Vite with HMR
```

Open `http://localhost:5173` in a desktop browser for development. To try the
phone-host flow, build the web client and open `http://<lan-ip>:8080` from a
phone after `npm run build && npm start`; the app build itself embeds the server.

| Command | Purpose |
|---|---|
| `npm run dev` | Server + Vite with HMR |
| `npm run build` | Typecheck + production client in `client/dist` |
| `npm start` | Production server on `0.0.0.0:8080` |
| `npm run verify` | Typecheck + all unit/integration tests |
| `npm run test:server -- --bots 6 --minutes 10` | Headless PvP bot soak |
| `npm run android:apk` | Build + sync + assemble the debug APK |
| `npm run gen:brand` | Regenerate launcher icons and splash screens |

## Layout

```
shared/    pure rules, maps, protocol, movement — one source of truth
server/    authoritative rooms, match simulation, HTTP/WS, bots
client/    Phaser scenes, procedural + bitmap art, input, HUD, netcode
android/   Capacitor shell (committed; build output ignored)
tools/     dev runner, bot soak harness, PNG/brand/sheet generators
docs/      GDD, SRS, architecture, art/audio spec, roadmap
```

## Testing

`npm run verify` runs TypeScript in strict mode and the full Vitest suite:
protocol fuzzing, arena map validation, collision, weapons, weapon matrix,
PvP match flow, room lifecycle, host migration,
reconnect, layered look packing and unlocks, skill stat lines, base-character
drawing, profile persistence/XP, quality tiers and snapshot budgets.

Soak tests drive real WebSocket clients against a real server and report tick
time, bandwidth, drops and memory.

## Android

See **[README_ANDROID_BUILD.md](README_ANDROID_BUILD.md)**. The short version:
push to GitHub, download the `miniknights-debug-apk` artifact from the Android
APK workflow, and install it on the phones. One phone taps **HOST** and creates a
room; other Android phones open **JOIN** and tap the room from the automatic
**ROOMS NEARBY** list. There are no room codes, addresses or PC hosting steps —
one phone is the server.

## Docs

- [Game design](docs/01_GDD.md)
- [Requirements](docs/02_SRS.md)
- [Architecture and networking](docs/03_ARCHITECTURE_AND_NETWORKING.md)
- [Art and audio spec](docs/04_ART_AND_AUDIO_SPEC.md)
- [Implementation roadmap](docs/05_IMPLEMENTATION_ROADMAP.md)

## Status

Phases 1–5 are code-complete: movement, combat, procedural art/audio, PvP
arena, and the networking stack. Phase 6 (Android packaging,
performance, robustness, profile and cosmetics) is in progress at `0.9.0`; this
release replaces the four-class system with one shared base body and 32-bit
layered looks (39 skins, 39 faces), plus a four-skill loadout. The physical multi-device gates need
real phones.
