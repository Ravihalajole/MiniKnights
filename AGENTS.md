# AGENTS.md

MiniKnights is a LAN multiplayer 2D action game: an authoritative Node server, a
Phaser web client, and a Capacitor Android shell that can embed the server so one
phone hosts. Single root `package.json` — no workspaces, no lint/format step.

## Commands

- `npm run dev` — server on `:8080` plus Vite on `:5173` (proxies `/ws` and
  `/health`). Open `:5173`; opening it without the server shows a dead game.
- `npm run verify` — `typecheck` then `test`. This is the gate; CI runs it before
  building. `npm run build` = typecheck + client build + phone-host bundle.
- `npm start` — serves the built `client/dist` on `:8080`. It returns HTTP 503
  until `npm run build` has been run.
- `npm test` — all Vitest suites (`shared/test`, `server/test`, `client/test`).
  One file: `npm test -- shared/test/movement.test.ts`.
- `npm run test:server` is **not** the test suite. It is the headless PvP bot
  soak (`--bots N --minutes N`, or `--seconds`). It spawns its own server on
  `:8080`; pass `--no-spawn` to target a running one.
- Call tools through `npm run ...` / `node tools/run.mjs`. This repo can sit on
  a noexec/no-symlink Android mount; the scripts fall back to `/root/mk_deps`,
  and `npm run cap:sync` invokes the Capacitor CLI by path. Do not use
  `npx tsc/vitest/vite` directly.
- `npm run typecheck` covers only `shared/src`, `server/src`, `client/src`
  (root `tsconfig.json`). Tests and `tools/` are not typechecked.
- Android: CI (`.github/workflows/android.yml`) builds and uploads
  `miniknights-debug-apk` on push/PR. Local `npm run android:apk` needs JDK 21,
  SDK 36, NDK 27.3.13750724 and CMake 3.22, and is slow.

## Architecture

- `shared/src` — pure isomorphic rules, maps, content and wire protocol. It must
  never import client/server code, the DOM or Node built-ins. Client prediction
  and the authoritative server both use `shared/src/sim/movement.ts`; do not fork
  movement or gameplay constants into the client.
- `server/src/index.ts` — desktop entry: static client, `/ws`, discovery.
  `server/src/mobile.ts` — APK entry, bundled by `tools/build-mobile.mjs` into
  `client/dist/nodejs/index.js`; `net/mobileServer.ts` serves only `/ws` and
  `/api/*`, no static files. Socket/manager wiring lives in `net/socket.ts` and
  `net/manager.ts`; if you add an HTTP route, add it to both `http.ts` and
  `net/mobileServer.ts`.
- `server/src/room/room.ts` owns lifecycle and the fixed tick. The PvP match
  implements `GameMatch` in `room/arena/`; put match-specific behavior there,
  not in `room.ts`.
- `client/src` is presentation only. `NetGameScene` draws snapshots and predicts
  only the local avatar; client visuals must never change HP, score or other
  entities' positions. Tick and snapshots are both 30 Hz.
- Solo battle royale is client-only: `scenes/SandboxScene.ts` owns the arena and
  `game/BattleRoyale.ts` spawns seven `BotBrain` rivals with real `Player`
  bodies after a three-second `BR_INTRO_TIME` freeze, then tracks eliminations,
  placement and the result card. Bots use the same movement, weapons and hazards
  as the human (`BR_HP_SCALE` armour applies to everyone) and never touch the
  wire protocol.
- Logical design is 960×540 at `RENDER_SCALE=2`, but phones get a wider canvas.
  Use `client/src/view.ts` (`uiLeft`, `uiWidth`, `sideInset`, …) for full-bleed
  UI instead of hardcoding 960.
- `@shared` is aliased separately in `tsconfig.json`, `client/vite.config.mjs`
  and `vitest.config.mjs`; update all three if you add an alias. `tools/*.ts`
  import `../shared/src/index.ts` directly.
- Art and audio are generated at runtime. The only shipped binary asset is
  `client/public/art/menu-hall.jpg`; `art-src/` is reference material and is
  never loaded or shipped. A cosmetic needs a catalog entry in
  `shared/src/character.ts` (bit-packed look) plus layer renderers in
  `client/src/art/base/`; all looks share one base body.

## Project-specific rules

- Bump the version in **three** places: `shared/src/version.ts`, `package.json`,
  and `android/app/build.gradle` (`versionName`; also increment `versionCode`).
  `server/test/version.test.ts` fails otherwise and asserts `GAME_LABEL` too.
- Wire changes require bumping `PROTOCOL_VERSION` in `shared/src/protocol.ts`.
  The server rejects mismatched clients, and every client message must pass the
  guards there before game state sees it.
- Vitest runs in Node (no jsdom). Client tests mock Phaser and use a fake canvas.
  Tests only run from `{shared,server,client}/test/**/*.test.ts`; keep them there.
  Run from the repo root — some tests read `package.json` and the Gradle file.
- `client/dist`, `client/dist/nodejs` and
  `android/app/src/main/assets/public/` are generated; do not hand-edit. Fix the
  source and run `npm run build` / `npm run cap:sync`.
- Debug knobs: server env `MK_ARENA_SEED=<n>`; client URL params
  `?perf=low|high`, `?renderer=canvas`.
- `docs/` is design material and can lag the code. Trust source, config and
  scripts over prose when they disagree. `docs/03_ARCHITECTURE_AND_NETWORKING.md`
  covers netcode; `README_ANDROID_BUILD.md` covers Android/host troubleshooting.
