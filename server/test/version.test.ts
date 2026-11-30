import { readFileSync } from 'node:fs';
import { GAME_LABEL, GAME_PHASE, GAME_VERSION } from '@shared';
import { config } from '../src/config';

describe('version constants', () => {
  it('keeps package.json and the Android build in sync', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
    expect(pkg.version).toBe(GAME_VERSION);

    const gradle = readFileSync('android/app/build.gradle', 'utf8');
    expect(gradle).toContain(`versionName "${GAME_VERSION}"`);
    expect(gradle).toMatch(/versionCode \d+/);
  });

  it('keeps the keyboard from resizing the game canvas', () => {
    const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
    expect(manifest).toContain('android:windowSoftInputMode="adjustNothing"');
    expect(manifest).not.toContain('android:windowSoftInputMode="adjustResize"');
  });

  it('feeds the server /health payload and the menu label', () => {
    expect(config.version).toBe(GAME_VERSION);
    expect(config.phase).toBe(GAME_PHASE);
    expect(GAME_LABEL).toBe(`LAN ARENA · PHASE ${GAME_PHASE}`);
    expect(GAME_LABEL).toContain(`PHASE ${GAME_PHASE}`);
  });
});
