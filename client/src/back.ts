import type Phaser from 'phaser';
import { exitApp, watchNative } from './native';

/** A scene that can consume the Android back gesture. */
export interface BackTarget {
  handleBack?(): boolean;
}

/**
 * Walk the running scenes from the top down; the first one that handles back
 * wins. If nobody does (root menu), the app closes, as Android expects.
 */
export function dispatchBack(scenes: readonly BackTarget[], exit: () => void): void {
  for (let i = scenes.length - 1; i >= 0; i--) {
    const scene = scenes[i];
    if (scene?.handleBack?.()) return;
  }
  exit();
}

/**
 * One listener for the whole app. The App plugin otherwise swallows back when
 * the WebView cannot go back, which is why the gesture did nothing in menus.
 */
export function installBackHandler(game: Phaser.Game): void {
  void watchNative({
    onBackground: () => {},
    onForeground: () => {},
    onBack: () => {
      const scenes = game.scene.getScenes(true) as unknown as BackTarget[];
      dispatchBack(scenes, () => void exitApp());
    },
  });
}
