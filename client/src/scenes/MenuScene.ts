import Phaser from 'phaser';
import { GAME_VERSION, VIEW_H, levelInfo } from '@shared';
import { C } from '../art/palette';
import { paintLookThumb } from '../art/sprites';
import { ART_INV } from '../art/pixel';
import { Sfx } from '../audio/sfx';
import { loadProfile } from '../profile';
import { currentQuality } from '../quality';
import { exitApp } from '../native';
import { coverRect } from '../ui/backdrop';
import { iconButton } from '../ui/icons';
import { label, panel } from '../ui/theme';
import { centerUiCamera, uiLeft, uiRight, uiWidth } from '../view';

/** Menu art is authored at 2000×1116; the design view is 960×540. */
const ART_W = 2000;
const ART_H = 1116;

/**
 * Minimal home screen: one primary Play tile, host/join, a profile chip and a
 * labelled inventory action. Everything else lives in the separate screens.
 */
export class MenuScene extends Phaser.Scene {
  private chipPortrait?: Phaser.GameObjects.Image;
  private chipName?: Phaser.GameObjects.Text;
  private chipLevel?: Phaser.GameObjects.Text;

  constructor() {
    super('Menu');
  }

  preload(): void {
    if (!this.textures.exists('menu-bg')) this.load.image('menu-bg', 'art/menu-hall.jpg');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(C.void);
    centerUiCamera(this.cameras.main);

    this.drawBackdrop();
    this.drawTopBar();
    this.drawActions();

    this.refreshChip();
    this.events.on(Phaser.Scenes.Events.RESUME, this.onResume, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, this.onResume, this);
    });
    this.cameras.main.fadeIn(220, 11, 14, 20);
  }

  private onResume(): void {
    this.refreshChip();
  }

  /** The chip may have changed while another screen was open. */
  private refreshChip(): void {
    const profile = loadProfile();
    const info = levelInfo(profile.stats.xp);
    this.chipPortrait?.setTexture(paintLookThumb(this, profile.look));
    this.chipName?.setText(profile.name || 'KNIGHT');
    this.chipLevel?.setText(`LV ${info.level}`);
  }

  /** Android back on the root screen closes the app. */
  handleBack(): boolean {
    void exitApp();
    return true;
  }

  /** Full-bleed menu art; the UI stays on the 960-wide design centre. */
  private drawBackdrop(): void {
    if (this.textures.exists('menu-bg')) {
      const src = this.textures.get('menu-bg').getSourceImage() as { width?: number; height?: number };
      const rect = coverRect(src.width ?? ART_W, src.height ?? ART_H, uiWidth(), VIEW_H, 0.5, 0.46);
      this.add
        .image(uiLeft() + rect.x, rect.y, 'menu-bg')
        .setOrigin(0, 0)
        .setDisplaySize(rect.width, rect.height);

      const wash = this.add.graphics();
      wash.fillStyle(C.void, 0.3);
      wash.fillRect(uiLeft(), 0, uiWidth(), VIEW_H);
      wash.fillGradientStyle(C.void, C.void, C.void, C.void, 0.55, 0.55, 0.85, 0.85);
      wash.fillRect(uiLeft(), 0, uiWidth(), VIEW_H);
    }

    const emberCount = currentQuality() === 'low' ? 8 : 16;
    for (let i = 0; i < emberCount; i++) {
      const x = uiLeft() + Math.random() * uiWidth();
      const s = 1 + Math.random() * 1.4;
      const ember = this.add
        .image(x, VIEW_H + 10, 'fx_pixel')
        .setTint(i % 4 === 0 ? C.gold : C.ember)
        .setScale(s * ART_INV)
        .setAlpha(0.22 + Math.random() * 0.35)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: ember,
        y: -10,
        x: x + (Math.random() * 70 - 35),
        alpha: 0,
        duration: 7000 + Math.random() * 5000,
        delay: Math.random() * 4000,
        repeat: -1,
        onRepeat: () => {
          ember.x = uiLeft() + Math.random() * uiWidth();
          ember.alpha = 0.22 + Math.random() * 0.35;
        },
      });
    }
  }

  private drawTopBar(): void {
    label(this, 28, 20, 'MINIKNIGHTS', {
      size: 27,
      color: C.gold,
      bold: true,
      letterSpacing: 4,
      stroke: C.void,
      strokeThickness: 5,
    });
    label(this, 30, 52, `v${GAME_VERSION}`, { size: 9, color: C.steel, letterSpacing: 2 });

    // Player chip: portrait + name + level, opens the profile.
    const chipX = 28;
    const chipY = 74;
    const chipW = 224;
    const chipH = 56;
    panel(this, chipX, chipY, chipW, chipH, C.ink, 0.9);
    const portrait = this.add.graphics();
    portrait.fillStyle(C.void, 0.8);
    portrait.fillCircle(chipX + 30, chipY + chipH / 2, 21);
    portrait.lineStyle(1.5, C.gold, 0.55);
    portrait.strokeCircle(chipX + 30, chipY + chipH / 2, 21);
    this.chipPortrait = this.add
      .image(chipX + 30, chipY + chipH / 2, paintLookThumb(this, loadProfile().look))
      .setDisplaySize(38, 38);
    this.chipName = label(this, chipX + 58, chipY + 10, 'KNIGHT', {
      size: 14,
      color: C.bone,
      bold: true,
    });
    this.chipLevel = label(this, chipX + 58, chipY + 30, 'LV 1', {
      size: 9,
      color: C.gold,
      letterSpacing: 1,
    });
    const chipZone = this.add
      .zone(chipX, chipY, chipW, chipH)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    chipZone.on('pointerdown', () => this.openProfile());

    // Settings stays a compact icon in the top-right corner.
    iconButton(this, uiRight() - 24 - 52, 26, 52, 52, 'gear', () => this.openSettings(), {
      accent: C.silver,
    });

    // Labelled list actions on the left, under the player chip.
    iconButton(this, 28, 146, 224, 62, 'pack', () => this.openInventory(), {
      accent: C.gold,
      label: 'INVENTORY',
      sub: 'SKINS · GEAR · FACES',
      row: true,
      iconSize: 26,
      size: 13,
    });
  }

  private drawActions(): void {
    const x = 600;
    const w = 336;

    iconButton(this, x, 132, w, 122, 'swords', () => this.openMaps(), {
      accent: C.gold,
      label: 'BATTLE ROYALE',
      sub: 'SOLO  ·  LAST KNIGHT STANDING',
      iconSize: 54,
      size: 30,
    });

    const half = (w - 12) / 2;
    iconButton(this, x, 268, half, 86, 'host', () => this.openNet('Host'), {
      accent: C.ice,
      label: 'HOST',
      sub: 'CREATE ROOM',
      iconSize: 28,
      size: 14,
    });
    iconButton(this, x + half + 12, 268, half, 86, 'join', () => this.openNet('Join'), {
      accent: C.leaf,
      label: 'JOIN',
      sub: 'SEE ROOMS',
      iconSize: 28,
      size: 14,
    });
  }

  private openSettings(): void {
    if (this.scene.isActive('Settings')) return;
    Sfx.play('ui_click');
    this.scene.launch('Settings', { from: 'Menu', tab: 'audio' });
  }

  private openProfile(): void {
    if (this.scene.isActive('Profile')) return;
    Sfx.play('ui_click');
    this.scene.launch('Profile', { from: 'Menu' });
  }

  private openInventory(): void {
    if (this.scene.isActive('Inventory')) return;
    Sfx.play('ui_click');
    this.scene.launch('Inventory', { from: 'Menu' });
  }

  private openNet(key: 'Host' | 'Join'): void {
    if (this.scene.isActive(key)) return;
    Sfx.play('ui_click');
    this.scene.launch(key, { from: 'Menu' });
  }

  private openMaps(): void {
    Sfx.play('ui_confirm');
    this.cameras.main.fadeOut(180, 11, 14, 20);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('Maps', { mode: 'solo', from: 'Menu' });
    });
  }
}
