# MiniKnights — Android build

MiniKnights ships as a Capacitor Android shell around the same web client the
browser runs. The shell adds a landscape fullscreen window, a wake lock, a
native back button, cleartext LAN networking **and the authoritative game
server**, so one phone can host a match and the others join it. No computer is
required. A computer (or the Ubuntu environment on a phone) can still host
instead, which is handy for bigger screens and debugging.

## What you get

- `miniknights-debug.apk` — installable, signed with the standard Android debug
  key. Good for testing on your own devices, not for Play Store upload.
- App id `com.miniknights.game`, version `0.7.4` (versionCode 22), arm64 only.
- Landscape, edge-to-edge fullscreen (status and navigation bars hidden), screen
  kept awake during a match. The canvas matches the phone aspect instead of
  letterboxing.
- **Host on this phone**: the Node server runs inside the app, guests connect to
  `ws://<host-ip>:8080`.
- Touch controls: left thumb moves (right in left-handed mode). Drag the empty
  side to look and aim without firing; tap or hold the crosshair button for
  auto-aim; drag it to aim and shoot. `CONTROLS [C]` on the menu (or pause)
  adjusts button size, opacity, thumb side, the look pad and vibration.
  `POSITION BUTTONS` opens a drag editor for each button, with `RESET`.
- Smooth chibi crewmate art: rounded bodies, glossy visors, lit concrete walls
  with contact shadows and rounded UI. Textures are supersampled and shown with
  anti-aliasing rather than as pixel art. Launcher icon and splash screens come
  from `tools/brand.ts`.

The embedded server is the same `server/src` code as `npm start`, bundled to
`client/dist/nodejs/index.js` by `npm run build:mobile`. One source of truth,
two ways to run it.

## Hosting, three ways

| Who hosts | Guests do |
|---|---|
| **This phone** (no extra hardware) | Join screen → server address `192.168.x.x:8080` + the 4-letter code. |
| A computer on the same Wi-Fi | `npm start`, then join with that computer's address. |
| A browser tab on the host computer | Open `http://<pc-ip>:8080`, play in the browser. |

### Hosting on the phone

1. Open **HOST A LAN GAME**.
2. Either tap **RUN SERVER**, or leave the address field blank and tap
   **CREATE ROOM** — the app boots the server for you.
3. The screen shows `Guests: 192.168.x.x:8080`. Read that address and the room
   code out to the other players, or use **COPY ADDRESS** in the lobby.
4. Keep the app open while you host. Android freezes backgrounded processes, so
   the match would stall if you switch away.

The first start takes a second or two (the Node runtime boots). After that the
server stays up for the rest of the app session, so hosting again is instant.

## Option A — GitHub Actions (recommended)

You do not need an Android SDK on your phone or PC. Push the repository to
GitHub and let the workflow build the APK:

1. Create a repository and push this folder:
   ```bash
   git init
   git add .
   git commit -m "MiniKnights 0.6.0"
   git branch -M main
   git remote add origin https://github.com/<you>/MiniKnights.git
   git push -u origin main
   ```
2. Open **Actions → Android APK**. It runs on every push to `main`/`master`,
   on pull requests, and on demand via **Run workflow**.
3. When the job finishes, download the **miniknights-debug-apk** artifact from
   the run summary (kept for 30 days).
4. Install it:
   ```bash
   adb install -r miniknights-debug.apk
   ```
   or copy the file to the phone and open it (allow "install unknown apps").

The workflow (`.github/workflows/android.yml`) runs `npm ci`, `npm run verify`,
`npm run build`, `npx cap sync android`, then
`./gradlew assembleDebug`. It installs JDK 21, Android SDK platform 36,
build-tools 36.0.0, **NDK 27.3.13750724 and CMake 3.22.1** (the Node runtime is
native code), and caches Gradle.

### Cutting a version

Bump the version in **one** place, `shared/src/version.ts`, then update
`versionCode`/`versionName` in `android/app/build.gradle` and `package.json`.
`/health`, the menu, the server and the phone-host bundle all read the same
value.

## Option B — local build

Prerequisites: Node 22+, JDK 21, Android SDK with platform 36, build-tools
36.0.0, NDK 27.3.13750724 and CMake 3.22.1 (`ANDROID_HOME` set).

```bash
npm ci
npm run verify          # typecheck + 128 unit tests
npm run build           # client/dist + the phone-host bundle
npm run cap:sync        # copies dist + plugins into android/
cd android && sh gradlew assembleDebug
```

The APK lands in `android/app/build/outputs/apk/debug/app-debug.apk`.
One-shot equivalent: `npm run android:apk`.

On a machine without a local `node_modules/.bin` (some Android mounts forbid
symlinks) every script goes through `tools/run.mjs`, which falls back to
`/root/mk_deps`. `npm run cap:sync` invokes the Capacitor CLI by path for the
same reason. If the mount also forbids executing files, `tools/build-mobile.mjs`
finds an executable `esbuild` elsewhere instead of failing.

## Install and play over a hotspot

1. Turn on the hotspot on the phone that will host, or put every phone on the
   same Wi-Fi.
2. Open MiniKnights on the host → **HOST A LAN GAME** → **RUN SERVER** (or just
   leave the address blank) → **CREATE ROOM**.
3. On the other phones → **JOIN** → the address shown on the host
   (`192.168.x.x:8080`) and the four-letter room code.
4. Everyone readies up and the match starts.

If a PC hosts instead:

```bash
npm start          # listens on 0.0.0.0:8080
```

Note the LAN address printed at boot (`http://192.168.x.x:8080`) and type it on
the Join screen. The address is remembered for next time.

> The app allows cleartext HTTP/WS because the host is a private LAN address.
> It never contacts the public internet.

## Regenerating branding

```bash
npm run gen:brand
```

`tools/brand.ts` writes the legacy launcher icons, the adaptive foreground for
all five densities, and the portrait/landscape splash screens directly into
`android/app/src/main/res`. No external image tooling is needed; the PNG
encoder lives in `tools/png.ts`.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | The installed build used another key. Uninstall the old app, then install again. |
| `INSTALL_FAILED_NO_MATCHING_ABIS` | This build ships `arm64-v8a` only (it embeds Node). Every phone from the last several years is arm64; a 32-bit-only device is not supported. |
| App opens to a black screen | Check `adb logcat` for WebGL errors. Phaser falls back to Canvas automatically; compare with `?renderer=canvas` in Chrome on the same phone to isolate the renderer. |
| "Could not reach the host" after CREATE ROOM | Tap **RUN SERVER** first, or clear the address field so the app hosts on this phone. If you meant to use a computer, check `npm start` is running and the address is `ip:8080`. |
| "The phone server did not start in time" | Builds before 0.6.1 waited for a bridge message name the plugin never delivers. Install 0.6.1+; if it still happens, port 8080 is taken or the runtime failed to boot — restart the app and check `adb logcat`. |
| Hosting stops when I switch apps | Expected: Android freezes background processes. Keep the game in the foreground while hosting. |
| Guests cannot reach the hosting phone | Same Wi-Fi/hotspot, and "client isolation"/"AP isolation" must be off on the hotspot. Some carriers block phone-to-phone traffic on their hotspots. |
| "No room with that code" | The code is case-insensitive but must be four letters; confirm the host is still running. |
| Connects in Chrome but not in the APK | Phone and host are on different subnets, or the host firewall blocks TCP 8080. Disable client isolation on the router/hotspot. |
| "Your game is a different version" | Rebuild the APK and reload the browser tab; client and server must be the same commit. |
| Screen dims mid-match | Keep-awake needs the app in the foreground; check battery saver is not killing the app. |
| Game or forms shrink when the keyboard opens | Builds before 0.6.3 used `adjustResize`. Install 0.6.3+; the keyboard now overlays the canvas instead of resizing it. |
| Back gesture does nothing | Builds before 0.5.2 had no back handler. Install 0.6.0+; back pauses in a match and goes back one screen in menus. |
| Icon still shows the old artwork | Uninstall/reinstall, or clear the launcher cache; Android caches adaptive icons aggressively. |
| Black bars on the sides or a visible status bar | Builds before 0.5.1 letterboxed 16:9. Uninstall the old app, install 0.6.0+, and the canvas fills the display. |
| Gradle cannot find SDK 36 / NDK | Install `platforms;android-36`, `build-tools;36.0.0`, `ndk;27.3.13750724`, `cmake;3.22.1`, or let the GitHub workflow do it. |

## Release signing (later)

`assembleDebug` is enough for LAN testing. For a release build, create a
keystore, add a `signingConfigs.release` block to `android/app/build.gradle`,
and pass the secrets through GitHub Actions. Keep the keystore out of git
(`*.jks` is already ignored by `android/.gitignore`).
