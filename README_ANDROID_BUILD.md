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
- App id `com.miniknights.game`, version `0.9.0` (versionCode 25), arm64 only.
- Landscape, edge-to-edge fullscreen (status and navigation bars hidden), screen
  kept awake during a match. The canvas matches the phone aspect instead of
  letterboxing.
- **Host on this phone**: the Node server runs inside the app, guests connect to
  `ws://<host-ip>:8080`.
- Touch controls: left thumb moves (right in left-handed mode). Touch the empty
  right side to drop a floating aim ring; drag inside it to aim, and push past
  the ring to fire automatically. Pull back inside to stop firing without
  losing the aim. `CONTROLS` on the menu (or pause) adjusts button size,
  opacity, thumb side, fire-ring radius, the 5° aim assist and vibration.
  `POSITION BUTTONS` opens a drag editor for each button, with `RESET`.
- Smooth chibi crewmate art: rounded bodies, glossy visors, lit concrete walls
  with contact shadows and rounded UI. Textures are supersampled and shown with
  anti-aliasing rather than as pixel art. Launcher icon and splash screens come
  from `tools/brand.ts`.

The embedded server is the same `server/src` code as `npm start`, bundled to
`client/dist/nodejs/index.js` by `npm run build:mobile`. One source of truth;
`npm start` remains only as a development harness.

## Hosting: one phone, no extra hardware

| Who hosts | Guests do |
|---|---|
| **One Android phone** | Open **JOIN** and tap the room in **ROOMS NEARBY**. No address, no code. |

### Hosting on the phone

1. Open **HOST**.
2. Pick **CO-OP** or **PVP** and tap **CREATE ROOM**. The app boots the embedded
   server for you; there is no address field or server button.
3. Keep the app open while you host. Android freezes backgrounded processes, so
   the match would stall if you switch away.

The room is named after your profile (`Ace's Room`) and appears automatically on
every other phone on the same Wi-Fi or hotspot. There is no slot limit and no
room code to read out.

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
2. Open MiniKnights on the host → **HOST** → pick a mode → **CREATE ROOM**.
3. On the other phones → **JOIN** → tap the host's room in **ROOMS NEARBY**.
4. Everyone readies up and the match starts.

There is no address field, room code or PC server step. The host phone runs the
authoritative server in the app; guests only need to be on the same network.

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
| "Could not reach the host" after CREATE ROOM | Make sure both phones are on the same Wi-Fi or hotspot, then tap **REFRESH LIST** on the Join screen. The host must keep MiniKnights in the foreground. |
| "The phone server did not start in time" | Builds before 0.6.1 waited for a bridge message name the plugin never delivers. Install 0.6.1+; if it still happens, port 8080 is taken or the runtime failed to boot — restart the app and check `adb logcat`. |
| Hosting stops when I switch apps | Expected: Android freezes background processes. Keep the game in the foreground while hosting. |
| Guests cannot reach the hosting phone | Same Wi-Fi/hotspot, and "client isolation"/"AP isolation" must be off on the hotspot. Some carriers block phone-to-phone traffic on their hotspots. |
| The host's room never appears | Both phones must be on the same Wi-Fi/hotspot, "client isolation"/"AP isolation" must be off, and the host must stay in the foreground so its UDP beacon keeps broadcasting. |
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
