import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '@shared';
import { C } from '../art/palette';
import { Sfx } from '../audio/sfx';
import { buzz } from '../haptics';
import { applyTouchSettings } from '../input/TouchControls';
import { loadSettings, saveSettings, type Settings } from '../settings';
import { button, label, panel, textStyle } from '../ui/theme';
import { centerUiCamera, uiWidth } from '../view';

interface Option<T> {
  label: string;
  value: T;
}

/**
 * Touch-control settings overlay. Launched on top of the menu or pause screen;
 * every change is saved immediately and pushed to any live HUD.
 */
export class SettingsScene extends Phaser.Scene {
  private from = 'Menu';

  constructor() {
    super('Settings');
  }

  create(data: { from?: string } = {}): void {
    this.from = data.from ?? 'Menu';
    centerUiCamera(this.cameras.main);
    this.scene.bringToTop();
    this.scene.pause(this.from);

    // Swallow clicks on the dimmed backdrop.
    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.void, 0.72).setInteractive();

    const x = VIEW_W / 2 - 280;
    const y = 34;
    const w = 560;
    const h = 470;
    panel(this, x, y, w, h, C.ink, 0.97);

    label(this, VIEW_W / 2, y + 30, 'CONTROLS', {
      size: 24,
      color: C.gold,
      bold: true,
      align: 'center',
      letterSpacing: 4,
    }).setOrigin(0.5);
    label(this, VIEW_W / 2, y + 56, 'CHANGES APPLY TO THE TOUCH HUD IMMEDIATELY', {
      size: 9,
      color: C.steel,
      align: 'center',
      letterSpacing: 1,
    }).setOrigin(0.5);

    const s = loadSettings();
    const labelX = x + 28;
    const optionsX = x + w - 28 - 3 * 110 - 2 * 8;
    const rowY = [y + 80, y + 136, y + 192, y + 248, y + 304];

    this.row(labelX, rowY[0] as number, 'BUTTON SIZE');
    this.options(
      optionsX,
      rowY[0] as number,
      [
        { label: 'SMALL', value: 0.85 },
        { label: 'MEDIUM', value: 1 },
        { label: 'LARGE', value: 1.18 },
      ],
      s.controlScale,
      (value) => this.set({ controlScale: value }),
    );

    this.row(labelX, rowY[1] as number, 'OPACITY');
    this.options(
      optionsX,
      rowY[1] as number,
      [
        { label: 'FAINT', value: 0.6 },
        { label: 'SOFT', value: 0.8 },
        { label: 'SOLID', value: 1 },
      ],
      s.controlOpacity,
      (value) => this.set({ controlOpacity: value }),
    );

    this.row(labelX, rowY[2] as number, 'THUMB SIDE');
    this.options(
      optionsX,
      rowY[2] as number,
      [
        { label: 'RIGHT', value: false },
        { label: 'LEFT', value: true },
      ],
      s.leftHanded,
      (value) => this.set({ leftHanded: value }),
    );

    this.row(labelX, rowY[3] as number, 'LOOK PAD');
    this.options(
      optionsX,
      rowY[3] as number,
      [
        { label: 'ON', value: true },
        { label: 'OFF', value: false },
      ],
      s.aimPad,
      (value) => this.set({ aimPad: value }),
    );

    this.row(labelX, rowY[4] as number, 'VIBRATION');
    this.options(
      optionsX,
      rowY[4] as number,
      [
        { label: 'ON', value: true },
        { label: 'OFF', value: false },
      ],
      s.haptics,
      (value) => this.set({ haptics: value }),
    );

    label(
      this,
      x + 28,
      y + 350,
      s.aimPad ? 'Empty side drag looks / aims without firing.' : 'Aim pad off: drag FIRE to aim and shoot.',
      { size: 10, color: C.silver },
    );

    button(
      this,
      x + 30,
      y + 414,
      250,
      44,
      'POSITION BUTTONS',
      () => this.openPositions(),
      C.ice,
    );
    button(this, x + w - 30 - 200, y + 414, 200, 44, 'DONE', () => this.close(), C.gold);

    this.input.keyboard?.on('keydown-ESC', () => this.close());
    this.input.keyboard?.on('keydown-BACKSPACE', () => this.close());
    Sfx.play('ui_click');
  }

  private row(x: number, y: number, text: string): void {
    label(this, x, y + 8, text, { size: 13, color: C.bone, bold: true, letterSpacing: 1 });
  }

  private options<T>(
    x: number,
    y: number,
    options: Option<T>[],
    current: T,
    onPick: (value: T) => void,
  ): void {
    const w = 110;
    const h = 34;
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
        .text(
          bx + w / 2,
          y + h / 2,
          opt.label,
          textStyle({ size: 10, color: active ? C.gold : C.silver, bold: true }),
        )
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
    applyTouchSettings();
    if (patch.haptics) buzz(24);
    this.scene.restart({ from: this.from });
  }

  private openPositions(): void {
    if (this.scene.isActive('ControlsEdit')) return;
    Sfx.play('ui_click');
    this.scene.launch('ControlsEdit', { from: 'Settings' });
  }

  private close(): void {
    Sfx.play('ui_confirm');
    this.scene.resume(this.from);
    this.scene.stop();
  }

  /** Android back closes this overlay before touching the scene below. */
  handleBack(): boolean {
    this.close();
    return true;
  }
}
