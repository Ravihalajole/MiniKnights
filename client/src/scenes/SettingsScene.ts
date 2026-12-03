import Phaser from 'phaser';
import { GAME_VERSION, VIEW_H, VIEW_W } from '@shared';
import { C } from '../art/palette';
import { Sfx } from '../audio/sfx';
import { buzz } from '../haptics';
import { applyTouchSettings } from '../input/TouchControls';
import { saveProfile } from '../profile';
import { loadSettings, saveSettings, type Settings } from '../settings';
import { iconButton } from '../ui/icons';
import { button, label, panel, textStyle } from '../ui/theme';
import { centerUiCamera, uiWidth } from '../view';

type Tab = 'audio' | 'graphics' | 'controls' | 'about';

const TABS: Array<{ id: Tab; name: string }> = [
  { id: 'audio', name: 'AUDIO' },
  { id: 'graphics', name: 'GRAPHICS' },
  { id: 'controls', name: 'CONTROLS' },
  { id: 'about', name: 'ABOUT' },
];

const CONTENT_X = 264;
const CONTENT_W = 640;

interface Option<T> {
  label: string;
  value: T;
}

/**
 * Full-screen settings. Grouped into audio, graphics/performance and controls,
 * with a small about tab. Launched from the menu or pause; the caller scene is
 * paused and resumed on close.
 */
export class SettingsScene extends Phaser.Scene {
  private from = 'Menu';
  private tab: Tab = 'audio';
  private devTaps = 0;

  constructor() {
    super('Settings');
  }

  create(data: { from?: string; tab?: Tab } = {}): void {
    this.from = data.from ?? 'Menu';
    this.tab = data.tab ?? this.tab;
    centerUiCamera(this.cameras.main);
    this.scene.bringToTop();
    if (this.scene.isActive(this.from)) this.scene.pause(this.from);

    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.void, 0.94).setInteractive();
    panel(this, 20, 14, 920, 512, C.ink, 0.98);

    label(this, 44, 28, 'SETTINGS', {
      size: 24,
      color: C.gold,
      bold: true,
      letterSpacing: 5,
    });
    label(this, 44, 60, 'SOUND · GRAPHICS · CONTROLS', {
      size: 9,
      color: C.steel,
      letterSpacing: 2,
    });

    iconButton(this, VIEW_W - 44 - 46, 26, 46, 46, 'close', () => this.close(), {
      accent: C.silver,
      iconSize: 20,
    });

    this.drawTabs();
    this.drawContent();

    Sfx.play('ui_click');
  }

  private drawTabs(): void {
    const x = 40;
    const y = 96;
    const w = 200;
    const h = 56;
    const gap = 8;
    TABS.forEach((tab, i) => {
      const ty = y + i * (h + gap);
      const on = tab.id === this.tab;
      const g = this.add.graphics();
      g.fillStyle(on ? C.slate : C.void, on ? 0.9 : 0.4);
      g.fillRoundedRect(x, ty, w, h, 12);
      g.fillStyle(on ? C.gold : C.steel, on ? 0.16 : 0.06);
      g.fillRoundedRect(x + 3, ty + 3, w - 6, h - 6, 9);
      g.lineStyle(on ? 2 : 1.2, on ? C.gold : C.steel, on ? 1 : 0.4);
      g.strokeRoundedRect(x + 0.75, ty + 0.75, w - 1.5, h - 1.5, 12);
      label(this, x + 20, ty + h / 2 - 8, tab.name, {
        size: 14,
        color: on ? C.gold : C.bone,
        bold: on,
        letterSpacing: 1,
      });
      const zone = this.add.zone(x, ty, w, h).setOrigin(0, 0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        if (this.tab === tab.id) return;
        Sfx.play('ui_click');
        this.tab = tab.id;
        this.scene.restart({ from: this.from, tab: this.tab });
      });
    });
  }

  private drawContent(): void {
    const x = CONTENT_X;
    const y = 96;
    const w = CONTENT_W;
    const h = 390;
    panel(this, x, y, w, h, C.slate, 0.35);

    switch (this.tab) {
      case 'audio':
        this.drawAudio(x, y);
        break;
      case 'graphics':
        this.drawGraphics(x, y);
        break;
      case 'controls':
        this.drawControls(x, y);
        break;
      case 'about':
        this.drawAbout(x, y);
        break;
    }
  }

  private drawAudio(x: number, y: number): void {
    const s = loadSettings();
    label(this, x + 24, y + 18, 'AUDIO', { size: 18, color: C.gold, bold: true, letterSpacing: 3 });

    this.row(x + 24, y + 62, 'SOUND');
    this.options(x + 250, y + 62, [
      { label: 'ON', value: false },
      { label: 'MUTED', value: true },
    ], s.muted, (value) => this.set({ muted: value }));

    this.row(x + 24, y + 122, 'VOLUME');
    this.options(x + 250, y + 122, [
      { label: '20%', value: 0.2 },
      { label: '40%', value: 0.4 },
      { label: '60%', value: 0.6 },
      { label: '80%', value: 0.8 },
      { label: '100%', value: 1 },
    ], s.volume, (value) => this.set({ volume: value }));

    button(this, x + 24, y + 190, 220, 44, 'PLAY TEST SOUND', () => {
      Sfx.play('ui_confirm');
      buzz(20);
    }, C.ice);

    label(
      this,
      x + 24,
      y + 262,
      'All sound is synthesized on the phone; there are no audio files to download.',
      { size: 10, color: C.steel },
    ).setWordWrapWidth(w(x) - 48);
  }

  private drawGraphics(x: number, y: number): void {
    const s = loadSettings();
    label(this, x + 24, y + 18, 'GRAPHICS & PERFORMANCE', {
      size: 18,
      color: C.gold,
      bold: true,
      letterSpacing: 2,
    });

    this.row(x + 24, y + 62, 'QUALITY');
    this.options(x + 250, y + 62, [
      { label: 'HIGH', value: false },
      { label: 'LOW', value: true },
    ], s.lowPerf, (value) => this.set({ lowPerf: value }));

    this.row(x + 24, y + 122, 'DAMAGE NUMBERS');
    this.options(x + 250, y + 122, [
      { label: 'ON', value: true },
      { label: 'OFF', value: false },
    ], s.damageNumbers, (value) => this.set({ damageNumbers: value }));

    label(
      this,
      x + 24,
      y + 196,
      s.lowPerf
        ? 'LOW: fewer particles, no torch glow, simpler shadows. Best for older phones.'
        : 'HIGH: full lighting, particles, shadows and shell casings.',
      { size: 10, color: s.lowPerf ? C.gold : C.silver },
    ).setWordWrapWidth(w(x) - 48);

    label(
      this,
      x + 24,
      y + 238,
      'Quality is applied the next time a match or lobby starts.',
      { size: 9, color: C.steel },
    ).setWordWrapWidth(w(x) - 48);
  }

  private drawControls(x: number, y: number): void {
    const s = loadSettings();
    label(this, x + 24, y + 18, 'CONTROLS', { size: 18, color: C.gold, bold: true, letterSpacing: 3 });

    this.row(x + 24, y + 50, 'BUTTON SIZE');
    this.options(x + 250, y + 50, [
      { label: 'S', value: 0.85 },
      { label: 'M', value: 1 },
      { label: 'L', value: 1.18 },
    ], s.controlScale, (value) => this.set({ controlScale: value }));

    this.row(x + 24, y + 92, 'OPACITY');
    this.options(x + 250, y + 92, [
      { label: 'FAINT', value: 0.6 },
      { label: 'SOFT', value: 0.8 },
      { label: 'SOLID', value: 1 },
    ], s.controlOpacity, (value) => this.set({ controlOpacity: value }));

    this.row(x + 24, y + 134, 'THUMB SIDE');
    this.options(x + 250, y + 134, [
      { label: 'RIGHT', value: false },
      { label: 'LEFT', value: true },
    ], s.leftHanded, (value) => this.set({ leftHanded: value }));

    this.row(x + 24, y + 176, 'FIRE RADIUS');
    this.options(x + 250, y + 176, [
      { label: 'TIGHT', value: 44 },
      { label: 'SMALL', value: 52 },
      { label: 'NORMAL', value: 60 },
      { label: 'WIDE', value: 72 },
      { label: 'MAX', value: 88 },
    ], s.fireRadius, (value) => this.set({ fireRadius: value }));

    this.row(x + 24, y + 218, 'AIM ASSIST');
    this.options(x + 250, y + 218, [
      { label: 'ON', value: true },
      { label: 'OFF', value: false },
    ], s.aimAssist, (value) => this.set({ aimAssist: value }));

    this.row(x + 24, y + 260, 'VIBRATION');
    this.options(x + 250, y + 260, [
      { label: 'ON', value: true },
      { label: 'OFF', value: false },
    ], s.haptics, (value) => this.set({ haptics: value }));

    button(this, x + 24, y + 302, 220, 40, 'POSITION BUTTONS', () => this.openPositions(), C.ice);

    label(
      this,
      x + 24,
      y + 352,
      'TOUCH THE EMPTY SIDE TO AIM · PUSH PAST THE RING TO FIRE.',
      { size: 9, color: C.steel },
    ).setWordWrapWidth(w(x) - 48);
  }

  private drawAbout(x: number, y: number): void {
    const s = loadSettings();
    label(this, x + 24, y + 18, 'ABOUT', { size: 18, color: C.gold, bold: true, letterSpacing: 3 });
    const version = label(this, x + 24, y + 58, `MINIKNIGHTS  v${GAME_VERSION}`, {
      size: 16,
      color: C.bone,
      bold: true,
    });
    // Hidden developer reveal: tap the version line seven times.
    version.setInteractive({ useHandCursor: true });
    version.on('pointerdown', () => {
      this.devTaps += 1;
      if (this.devTaps < 7) return;
      this.devTaps = 0;
      Sfx.play('ui_confirm');
      saveSettings({ devRevealed: true });
      this.scene.restart({ from: this.from, tab: this.tab });
    });
    label(this, x + 24, y + 86, 'One body, many looks.', { size: 11, color: C.silver });

    const lines = [
      'One shared chibi body. Identity comes from seven cosmetic slots:',
      'skin, outfit, headwear, face, back, accessory and trail.',
      '',
      'Skins and faces can be previewed for free. Equip them by reaching',
      'their unlock level, then pressing EQUIP in the inventory.',
      '',
      'Art, audio and animation are generated procedurally on the phone.',
    ];
    lines.forEach((line, i) => {
      label(this, x + 24, y + 128 + i * 20, line, { size: 10, color: i === 0 ? C.silver : C.steel });
    });

    if (s.devRevealed) {
      this.row(x + 24, y + 282, 'DEVELOPER');
      this.options(x + 250, y + 282, [
        { label: 'OFF', value: false },
        { label: 'ON', value: true },
      ], s.devUnlock, (value) => this.set({ devUnlock: value }));
      label(
        this,
        x + 24,
        y + 326,
        'UNLOCK ALL: every cosmetic can be equipped regardless of level.',
        { size: 9, color: s.devUnlock ? C.gold : C.steel },
      ).setWordWrapWidth(w(x) - 48);
    }

    label(this, x + 24, y + 366, 'SAVED ON THIS PHONE', {
      size: 9,
      color: C.steel,
      letterSpacing: 1,
    });
  }

  private row(x: number, y: number, text: string): void {
    label(this, x, y + 9, text, { size: 13, color: C.bone, bold: true, letterSpacing: 1 });
  }

  private options<T>(
    x: number,
    y: number,
    options: Option<T>[],
    current: T,
    onPick: (value: T) => void,
  ): void {
    const w = options.length > 3 ? 68 : 104;
    const h = 36;
    const gap = 8;
    options.forEach((opt, i) => {
      const bx = x + i * (w + gap);
      const active = opt.value === current;
      const g = this.add.graphics();
      g.fillStyle(C.void, 0.35);
      g.fillRoundedRect(bx + 1.5, y + 2.5, w, h, 10);
      g.fillStyle(active ? C.gold : C.slate, active ? 0.22 : 0.55);
      g.fillRoundedRect(bx, y, w, h, 10);
      g.lineStyle(active ? 2 : 1.5, active ? C.gold : C.steel, active ? 1 : 0.55);
      g.strokeRoundedRect(bx + 0.75, y + 0.75, w - 1.5, h - 1.5, 10);
      this.add
        .text(bx + w / 2, y + h / 2, opt.label, textStyle({ size: 11, color: active ? C.gold : C.silver, bold: true }))
        .setOrigin(0.5);
      const zone = this.add.zone(bx, y, w, h).setOrigin(0, 0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        if (active) return;
        Sfx.play('ui_click');
        onPick(opt.value);
      });
    });
  }

  private set(patch: Partial<Settings>): void {
    saveSettings(patch);
    // Turning the developer unlock off drops any above-level cosmetics again.
    if (patch.devUnlock === false) saveProfile({});
    applyTouchSettings();
    if (patch.muted === false) Sfx.setMuted(false);
    if (patch.volume !== undefined) Sfx.setVolume(patch.volume);
    if (patch.haptics) buzz(24);
    this.scene.restart({ from: this.from, tab: this.tab });
  }

  private openPositions(): void {
    if (this.scene.isActive('ControlsEdit')) return;
    Sfx.play('ui_click');
    this.scene.launch('ControlsEdit', { from: 'Settings' });
  }

  private close(): void {
    Sfx.play('ui_confirm');
    // A paused scene is not `isActive`, so check for pause explicitly.
    if (this.scene.isPaused(this.from)) this.scene.resume(this.from);
    this.scene.stop();
  }

  /** Android back closes this screen before touching the scene below. */
  handleBack(): boolean {
    this.close();
    return true;
  }
}

function w(x: number): number {
  return CONTENT_W + CONTENT_X - x;
}
