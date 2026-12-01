import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '@shared';
import { C, css } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { SFX_KEYS, Sfx } from '../audio/sfx';
import { loadSettings, saveSettings } from '../settings';
import { label, panel, textStyle } from '../ui/theme';
import { centerUiCamera, uiLeft, uiRight, uiWidth } from '../view';

const COLS = 5;
const CELL_W = 172;
const CELL_H = 56;
const GAP_X = 10;
const GAP_Y = 8;
const X0 = 30;
const Y0 = 110;

export class AudioScene extends Phaser.Scene {
  private selected = 0;
  private playing = -1;
  private cells: Phaser.GameObjects.Graphics[] = [];
  private levels: number[] = [];
  private bars!: Phaser.GameObjects.Graphics;
  private volumeText!: Phaser.GameObjects.Text;
  private muteText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;

  constructor() {
    super('Audio');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(C.void);
    centerUiCamera(this.cameras.main);
    this.levels = new Array(24).fill(0);
    this.drawBackdrop();

    label(this, 24, 16, 'AUDIO LAB', { size: 22, color: C.arcane, bold: true, letterSpacing: 3 });
    label(this, 24, 46, '26 SYNTHESIZED SFX · NO AUDIO FILES · WEB AUDIO', {
      size: 10,
      color: C.silver,
      letterSpacing: 2,
    });
    this.hintText = label(this, 24, 62, 'click a card or use arrow keys + ENTER to audition', {
      size: 9,
      color: C.steel,
    });

    const back = label(this, VIEW_W - 24, VIEW_H - 22, 'MENU  [ESC]', { size: 10, color: C.silver, align: 'right' })
      .setOrigin(1, 1)
      .setInteractive({ useHandCursor: true });
    back.on('pointerdown', () => this.scene.start('Menu'));
    back.on('pointerover', () => back.setColor(css(C.gold)));
    back.on('pointerout', () => back.setColor(css(C.silver)));

    const mute = label(this, VIEW_W - 24, 22, '', { size: 10, color: C.silver, align: 'right' })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });
    this.muteText = mute;
    mute.on('pointerdown', () => this.toggleMute());

    const down = label(this, VIEW_W - 156, 42, 'VOL −', { size: 10, color: C.silver, align: 'right' })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });
    const up = label(this, VIEW_W - 24, 42, 'VOL +', { size: 10, color: C.silver, align: 'right' })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });
    down.on('pointerdown', () => this.changeVolume(-0.1));
    up.on('pointerdown', () => this.changeVolume(0.1));
    down.on('pointerover', () => down.setColor(css(C.gold)));
    down.on('pointerout', () => down.setColor(css(C.silver)));
    up.on('pointerover', () => up.setColor(css(C.gold)));
    up.on('pointerout', () => up.setColor(css(C.silver)));
    this.volumeText = label(this, VIEW_W - 110, 42, '', { size: 10, color: C.gold, align: 'right' }).setOrigin(1, 0);
    this.refreshAudioLabels();

    SFX_KEYS.forEach((key, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const x = X0 + col * (CELL_W + GAP_X);
      const y = Y0 + row * (CELL_H + GAP_Y);
      const bg = this.add.graphics();
      this.cells.push(bg);

      this.add
        .text(x + 12, y + 8, String(i + 1).padStart(2, '0'), textStyle({ size: 9, color: C.steel }))
        .setDepth(2);
      this.add
        .text(x + 12, y + 22, key.replace(/_/g, ' ').toUpperCase(), textStyle({ size: 11, color: C.bone }))
        .setDepth(2);
      this.add
        .text(x + 12, y + 38, 'synth', textStyle({ size: 7, color: C.steel }))
        .setDepth(2);
      const icon = this.add.graphics().setDepth(2);
      icon.fillStyle(C.arcane, 0.8);
      icon.fillTriangle(x + CELL_W - 30, y + 20, x + CELL_W - 30, y + 38, x + CELL_W - 16, y + 29);

      const zone = this.add.zone(x, y, CELL_W, CELL_H).setOrigin(0, 0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        this.selected = i;
        this.play(i);
      });
      zone.on('pointerover', () => {
        this.selected = i;
        this.drawCells();
      });
    });

    this.bars = this.add.graphics().setDepth(3);
    this.drawCells();

    this.input.on('pointerdown', () => Sfx.unlock());
    const kb = this.input.keyboard;
    if (kb) {
      kb.on('keydown-LEFT', () => this.moveSel(-1, 0));
      kb.on('keydown-A', () => this.moveSel(-1, 0));
      kb.on('keydown-RIGHT', () => this.moveSel(1, 0));
      kb.on('keydown-D', () => this.moveSel(1, 0));
      kb.on('keydown-UP', () => this.moveSel(0, -1));
      kb.on('keydown-W', () => this.moveSel(0, -1));
      kb.on('keydown-DOWN', () => this.moveSel(0, 1));
      kb.on('keydown-S', () => this.moveSel(0, 1));
      kb.on('keydown-ENTER', () => this.play(this.selected));
      kb.on('keydown-SPACE', () => this.play(this.selected));
      kb.on('keydown-ESC', () => this.scene.start('Menu'));
      kb.on('keydown-M', () => this.toggleMute());
      kb.on('keydown-PLUS', () => this.changeVolume(0.1));
      kb.on('keydown-MINUS', () => this.changeVolume(-0.1));
    }
  }

  private drawBackdrop(): void {
    const g = this.add.graphics();
    g.fillStyle(0x10141d, 1);
    g.fillRect(uiLeft(), 0, uiWidth(), VIEW_H);
    g.lineStyle(1, C.ink, 0.6);
    for (let y = 96; y < VIEW_H; y += 8) g.lineBetween(uiLeft(), y, uiRight(), y);
    const glow = this.add
      .image(VIEW_W / 2, 40, 'fx_glow')
      .setTint(C.arcane)
      .setScale(6 * ART_INV, 1.2 * ART_INV)
      .setAlpha(0.1)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.18, duration: 1600, yoyo: true, repeat: -1 });
  }

  handleBack(): boolean {
    this.scene.start('Menu');
    return true;
  }

  private drawCells(): void {
    this.cells.forEach((g, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const x = X0 + col * (CELL_W + GAP_X);
      const y = Y0 + row * (CELL_H + GAP_Y);
      const on = i === this.selected;
      const wasPlayed = i === this.playing;
      g.clear();
      g.fillStyle(C.ink, 0.92);
      g.fillRect(x, y, CELL_W, CELL_H);
      g.fillStyle(wasPlayed ? C.arcane : C.void, wasPlayed ? 0.28 : 0.35);
      g.fillRect(x + 2, y + 2, CELL_W - 4, CELL_H - 4);
      g.lineStyle(on ? 2 : 1, on ? C.gold : C.steel, on ? 1 : 0.35);
      g.strokeRect(x + 1, y + 1, CELL_W - 2, CELL_H - 2);
      if (wasPlayed) {
        g.fillStyle(C.arcane, 1);
        g.fillRect(x + 1, y + 1, 3, CELL_H - 2);
      }
    });
  }

  private moveSel(dx: number, dy: number): void {
    const total = SFX_KEYS.length;
    let next = this.selected;
    if (dx !== 0) next = (next + dx + total) % total;
    if (dy !== 0) next = (next + dy * COLS + total) % total;
    this.selected = next;
    Sfx.play('ui_click', { volume: 0.35 });
    this.drawCells();
  }

  private play(i: number): void {
    const key = SFX_KEYS[i];
    if (!key) return;
    this.selected = i;
    this.playing = i;
    Sfx.unlock();
    Sfx.play(key, { priority: true });
    this.levels = this.levels.map(() => Math.random());
    this.drawCells();
    this.hintText.setText(`▶ ${key.replace(/_/g, ' ').toUpperCase()} — synthesized live`);
    this.hintText.setColor(css(C.arcane));
  }

  private toggleMute(): void {
    const next = !loadSettings().muted;
    saveSettings({ muted: next });
    Sfx.setMuted(next);
    if (!next) Sfx.play('ui_confirm');
    this.refreshAudioLabels();
  }

  private changeVolume(delta: number): void {
    const v = Phaser.Math.Clamp(loadSettings().volume + delta, 0, 1);
    saveSettings({ volume: v });
    Sfx.setVolume(v);
    Sfx.play('ui_click', { volume: 0.4 });
    this.refreshAudioLabels();
  }

  private refreshAudioLabels(): void {
    const s = loadSettings();
    this.muteText.setText(s.muted ? 'MUTED  [M]' : 'MUTED OFF  [M]');
    this.muteText.setColor(css(s.muted ? C.blood : C.leaf));
    this.volumeText.setText(`${Math.round(s.volume * 100)}%`);
  }

  override update(_time: number, delta: number): void {
    const decay = Math.exp(-(delta / 1000) * 4.5);
    let any = false;
    for (let i = 0; i < this.levels.length; i++) {
      this.levels[i] = (this.levels[i] ?? 0) * decay;
      if ((this.levels[i] ?? 0) > 0.01) any = true;
    }
    const g = this.bars;
    g.clear();
    const base = 490;
    g.lineStyle(1, C.steel, 0.22);
    g.lineBetween(240, base, 920, base);
    if (!any) return;
    const w = 660 / this.levels.length;
    this.levels.forEach((v, i) => {
      const h = 4 + v * 38;
      g.fillStyle(v > 0.6 ? C.arcane : C.blue, 0.85);
      g.fillRect(242 + i * w, base - h, w - 5, h);
    });
  }
}
