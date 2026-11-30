import Phaser from 'phaser';
import { createGame } from './config';
import { Sfx } from './audio/sfx';
import { loadSettings } from './settings';
import { initJoinLinks } from './net/deepLinks';
import { session } from './net/Session';
import { installBackHandler } from './back';

declare global {
  interface Window {
    __MK?: { game: Phaser.Game; sfx: typeof Sfx; session: typeof session };
    __MK_HOST__?: string;
  }
}

const parent = document.getElementById('game');
if (!parent) {
  console.error('[MK] #game container missing');
} else {
  const game = createGame('game');
  window.__MK = { game, sfx: Sfx, session };
  installBackHandler(game);
  void initJoinLinks();
  const settings = loadSettings();
  Sfx.setMuted(settings.muted);
  Sfx.setVolume(settings.volume);

  const unlock = (): void => Sfx.unlock();
  // Capture phase: unlock before Phaser's canvas handlers fire their first click sound.
  window.addEventListener('pointerdown', unlock, { passive: true, capture: true });
  window.addEventListener('keydown', unlock, { passive: true, capture: true });
  window.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('error', (event) => {
    console.error('[MK] uncaught error', event.error ?? event.message);
  });
  window.addEventListener('unhandledrejection', (event) => {
    console.error('[MK] unhandled rejection', event.reason);
  });
}
