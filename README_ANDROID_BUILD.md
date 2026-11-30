# MiniKnights — Android build

MiniKnights ships as a Capacitor Android shell around the same web client the
browser runs. The shell adds a landscape fullscreen window, a wake lock, a
native back button and cleartext LAN networking. **The game server is not in the
APK**: one device (a PC, or a phone running the Ubuntu environment) hosts
`npm start`, and every phone connects to it over Wi-Fi or a hotspot.

> **The APK is a client, not a server.** "Create room" asks the game server to
> open a room; it does not start a server on the phone. On the Host screen enter
> the address of the computer running `npm start` (for example
> `192.168.1.20:8080`). It is remembered, so later launches skip the step.

## What you get

- `miniknights-debug.apk` — installable, signed with the standard Android debug
  key. Good for testing on your own devices, not for Play Store upload.
- App id `com.miniknights.game`, version `0.5.2` (versionCode 7).
- Landscape, edge-to-edge fullscreen (status and navigation bars hidden), screen kept
  awake during a match. The canvas matches the phone aspect instead of letterboxing.
- Launcher icon and splash screens generated from `tools/brand.ts`.

## Option A — GitHub Actions (recommended)

You do not need an Android SDK on your phone or PC. Push the repository to
GitHub and let the workflow build the APK:

1. Create a repository and push this folder:
   ```bash
   git init
   git add .
   git commit -m "MiniKnights 0.5.0"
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
`./gradlew assembleDebug`. It installs JDK 21, Android SDK platform 36 and
build-tools 36.0.0, and caches Gradle.

### Cutting a version

Bump the version in **one** place, `shared/src/version.ts`, then update
`versionCode`/`versionName` in `android/app/build.gradle` and `package.json`.
`/health`, the menu and the server all read the shared constant.

## Option B — local build

Prerequisites: Node 22+, JDK 21, Android SDK with platform 36 and build-tools
36.0.0 (`ANDROID_HOME` set).

```bash
npm ci
npm run verify          # typecheck + 121 unit tests
npm run build           # client/dist
npm run cap:sync        # copies dist + plugins into android/
cd android && sh gradlew assembleDebug
```

The APK lands in `android/app/build/outputs/apk/debug/app-debug.apk`.
One-shot equivalent: `npm run android:apk`.

On a machine without a local `node_modules/.bin` (some Android mounts forbid
symlinks) every script goes through `tools/run.mjs`, which falls back to
`/root/mk_deps`. `npm run cap:sync` invokes the Capacitor CLI by path for the
same reason.

## Install and play over a hotspot

1. **Host** on a computer (or the Ubuntu environment on a phone):
   ```bash
   npm start          # listens on 0.0.0.0:8080
   ```
   Note the LAN address printed at boot (`http://192.168.x.x:8080`).
2. Connect every phone to the same Wi-Fi network, or enable the host phone's
   hotspot and connect the others to it.
3. Open MiniKnights → **JOIN** → enter the four-letter room code and the host
   address (`192.168.x.x:8080`). The address is remembered for next time.
4. The host creates a room (PvP arena or co-op dungeon), everyone readies up,
   and the match starts.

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
| App opens to a black screen | Check `adb logcat` for WebGL errors. Phaser falls back to Canvas automatically; compare with `?renderer=canvas` in Chrome on the same phone to isolate the renderer. |
| "Could not reach the host" after CREATE ROOM | The APK has no server of its own. Run `npm start` on a computer on the same Wi-Fi and type its address (`ip:8080`) on the Host screen. |
| "No room with that code" | The code is case-insensitive but must be four letters; confirm the host is still running. |
| Connects in Chrome but not in the APK | Phone and host are on different subnets, or the host firewall blocks TCP 8080. Disable client isolation on the router/hotspot. |
| "Your game is a different version" | Rebuild the APK and reload the browser tab; client and server must be the same commit. |
| Screen dims mid-match | Keep-awake needs the app in the foreground; check battery saver is not killing the app. |
| Back button exits instead of pausing | Only the in-match scene intercepts back. Menus use the platform default. |
| Icon still shows the old artwork | Uninstall/reinstall, or clear the launcher cache; Android caches adaptive icons aggressively. |
| Black bars on the sides or a visible status bar | Builds before 0.5.1 letterboxed 16:9. Uninstall the old app, install 0.5.1+, and the canvas fills the display. |
| Gradle cannot find SDK 36 | Install `platforms;android-36` and `build-tools;36.0.0`, or let the GitHub workflow do it. |

## Release signing (later)

`assembleDebug` is enough for LAN testing. For a release build, create a
keystore, add a `signingConfigs.release` block to `android/app/build.gradle`,
and pass the secrets through GitHub Actions. Keep the keystore out of git
(`*.jks` is already ignored by `android/.gitignore`).
