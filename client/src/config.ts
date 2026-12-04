import Phaser from 'phaser';
import { Capacitor } from '@capacitor/core';
import { RENDER_SCALE, VIEW_H } from '@shared';
import { chooseGameWidth } from './view';
import { BootScene } from './scenes/BootScene';
import { NameScene } from './scenes/NameScene';
import { MenuScene } from './scenes/MenuScene';
import { SandboxScene } from './scenes/SandboxScene';
import { HudScene } from './scenes/HudScene';
import { HostScene } from './scenes/HostScene';
import { JoinScene } from './scenes/JoinScene';
import { LobbyScene } from './scenes/LobbyScene';
import { MapsScene } from './scenes/MapsScene';
import { NetGameScene } from './scenes/NetGameScene';
import { NetHudScene } from './scenes/NetHudScene';
import { PauseScene } from './scenes/PauseScene';
import { PvpHudScene } from './scenes/PvpHudScene';
import { CoopHudScene } from './scenes/CoopHudScene';
import { SettingsScene } from './scenes/SettingsScene';
import { ControlsEditScene } from './scenes/ControlsEditScene';
import { ProfileScene } from './scenes/ProfileScene';
import { InventoryScene } from './scenes/InventoryScene';

export function createGame(parent: string): Phaser.Game {
  const params = new URLSearchParams(window.location.search);
  const forceCanvas = params.get('renderer') === 'canvas';
  // Native fullscreen uses the physical screen aspect, so a status-bar resize
  // cannot leave the canvas letterboxed. Browsers use the window.
  const native = Capacitor.isNativePlatform();
  const rawW = native ? Math.max(window.screen.width, window.screen.height) : window.innerWidth;
  const rawH = native ? Math.min(window.screen.width, window.screen.height) : window.innerHeight;
  const gameW = chooseGameWidth(rawW, rawH);
  // Logical layout stays 960×540; the backing store is denser so the same
  // picture is drawn with RENDER_SCALE× the pixels.
  const canvasW = Math.round(gameW * RENDER_SCALE);
  const canvasH = Math.round(VIEW_H * RENDER_SCALE);
  return new Phaser.Game({
    type: forceCanvas ? Phaser.CANVAS : Phaser.AUTO,
    parent,
    width: canvasW,
    height: canvasH,
    backgroundColor: '#0b0e14',
    // Smooth (non pixel-art) presentation: textures are anti-aliased when forged.
    pixelArt: false,
    roundPixels: true,
    antialias: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: canvasW,
      height: canvasH,
    },
    render: {
      powerPreference: 'high-performance',
      antialias: true,
      pixelArt: false,
    },
    fps: { target: 60, forceSetTimeOut: false },
    input: { activePointers: 5 },
    // All audio is our own Web Audio synth; skip Phaser's AudioContext entirely.
    audio: { noAudio: true },
    scene: [
      BootScene,
      NameScene,
      MenuScene,
      MapsScene,
      SandboxScene,
      HudScene,
      HostScene,
      JoinScene,
      LobbyScene,
      NetGameScene,
      NetHudScene,
      PauseScene,
      PvpHudScene,
      CoopHudScene,
      SettingsScene,
      ControlsEditScene,
      ProfileScene,
      InventoryScene,
    ],
  });
}
