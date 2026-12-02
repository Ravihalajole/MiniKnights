import Phaser from 'phaser';
import { GAME_VERSION, VIEW_H, VIEW_W, levelInfo } from '@shared';
import { C, css } from '../art/palette';
import { ensurePlayerLook, paintLookThumb, playerKey } from '../art/sprites';
import { ART_INV } from '../art/pixel';
import { Sfx } from '../audio/sfx';
import { loadProfile } from '../profile';
import { onJoinTarget, takePendingJoin } from '../net/deepLinks';
import { recentHosts } from '../net/NetClient';
import type { JoinTarget } from '../net/joinLink';
import { exitApp } from '../native';
import { coverRect } from '../ui/backdrop';
import { drawIcon, iconButton } from '../ui/icons';
import { label, panel } from '../ui/theme';
import { centerUiCamera, uiLeft, uiRight, uiWidth } from '../view';

/** Menu art is authored at 2000×1116; the design view is 960×540. */
const ART_W = 2000;
const ART_H = 1116;
const HERO_SCALE = 3.35;

/**
 * Minimal home screen: a large knight, one primary Play tile and compact icon
 * actions. Everything else lives in Inventory, Profile and Settings.
 */
export class MenuScene extends Phaser.Scene {
  private showcase?: Phaser.GameObjects.Image;
  private chipPortrait?: Phaser.GameObjects.Image;
  private chipName?: Phaser.GameObjects.Text;
  private chipLevel?: Phaser.GameObjects.Text;
  private rejoinButton?: Phaser.GameObjects.Container;
  private offJoinLink: (() => void) | null = null;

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
    this.drawHero();
    this.drawActions();

    const kb = this.input.keyboard;
    if (kb) {
      kb.on('keydown-ENTER', () => this.start());
      kb.on('keydown-SPACE', () => this.start());
      kb.on('keydown-P', () => this.openProfile());
      kb.on('keydown-I', () => this.openInventory());
      kb.on('keydown-ESC', () => this.openSettings());
      kb.on('keydown-B', () => this.openBestiary());
      kb.on('keydown-H', () => this.openNet('Host'));
      kb.on('keydown-J', () => this.openNet('Join'));
      kb.on('keydown-R', () => this.rejoin());
    }

    this.refreshShowcase();
    this.events.on(Phaser.Scenes.Events.RESUME, this.onResume, this);
    this.offJoinLink = onJoinTarget(() => this.consumeJoinLink());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, this.onResume, this);
      this.offJoinLink?.();
      this.offJoinLink = null;
    });
    this.consumeJoinLink();
    this.cameras.main.fadeIn(220, 11, 14, 20);
  }

  private onResume(): void {
    this.refreshShowcase();
    this.consumeJoinLink();
  }

  /** Leave the link queued while the menu is paused behind another screen. */
  private consumeJoinLink(): void {
    if (!this.scene.isActive()) return;
    const target = takePendingJoin();
    if (target) this.time.delayedCall(0, () => this.openJoinTarget(target));
  }

  private rejoin(): void {
    const last = recentHosts().find((r) => r.host);
    if (last) this.openJoinTarget({ code: last.code, host: last.host });
  }

  private openJoinTarget(target: JoinTarget): void {
    if (!this.scene.isActive()) return;
    Sfx.play('ui_click');
    this.scene.start('Join', { code: target.code, host: target.host, auto: true });
  }

  /** The profile may have changed while another screen was open. */
  private refreshShowcase(): void {
    const profile = loadProfile();
    const info = levelInfo(profile.stats.xp);
    ensurePlayerLook(this, profile.look);
    this.showcase?.setTexture(playerKey('down', 'idle', 0, profile.look));
    this.chipPortrait?.setTexture(paintLookThumb(this, profile.look));
    this.chipName?.setText(profile.name || 'KNIGHT');
    this.chipLevel?.setText(`LV ${info.level}`);
    this.refreshRejoin();
  }

  /** Android back on the root screen closes the app. */
  handleBack(): boolean {
    void exitApp();
    return true;
  }

  /** Full-bleed dungeon art; the UI stays on the 960-wide design centre. */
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

    for (let i = 0; i < 16; i++) {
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

    // Player chip: portrait + callsign + level, opens the profile.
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

    // Right-aligned toolbar.
    const size = 52;
    const gap = 10;
    const right = uiRight() - 24;
    const y = 26;
    iconButton(this, right - size, y, size, size, 'gear', () => this.openSettings(), {
      accent: C.silver,
    });
    iconButton(this, right - size * 2 - gap, y, size, size, 'book', () => this.openBestiary(), {
      accent: C.ice,
    });
    iconButton(this, right - size * 3 - gap * 2, y, size, size, 'pack', () => this.openInventory(), {
      accent: C.gold,
    });
  }

  private drawHero(): void {
    const profile = loadProfile();
    ensurePlayerLook(this, profile.look);

    const cx = 340;
    const baseY = 392;

    const glow = this.add
      .image(cx, baseY - 70, 'fx_glow')
      .setTint(C.gold)
      .setScale(3.4 * ART_INV, 2.2 * ART_INV)
      .setAlpha(0.16)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.26, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const platform = this.add.graphics();
    platform.fillStyle(C.void, 0.55);
    platform.fillEllipse(cx, baseY + 18, 210, 46);
    platform.fillStyle(C.gold, 0.12);
    platform.fillEllipse(cx, baseY + 14, 176, 34);
    platform.lineStyle(1.5, C.gold, 0.5);
    platform.strokeEllipse(cx, baseY + 14, 176, 34);

    this.showcase = this.add
      .image(cx, baseY - 20, playerKey('down', 'idle', 0, profile.look))
      .setOrigin(0.5, 1)
      .setScale(HERO_SCALE)
      .setDepth(3);

    this.tweens.add({
      targets: this.showcase,
      y: baseY - 28,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });

    const info = levelInfo(profile.stats.xp);
    label(this, cx, baseY + 48, profile.name || 'KNIGHT', {
      size: 18,
      color: C.white,
      bold: true,
      align: 'center',
      stroke: C.void,
      strokeThickness: 4,
    }).setOrigin(0.5);
    label(this, cx, baseY + 70, `LEVEL ${info.level}`, {
      size: 10,
      color: C.gold,
      align: 'center',
      letterSpacing: 2,
    }).setOrigin(0.5);
  }

  private drawActions(): void {
    const x = 600;
    const w = 336;

    iconButton(this, x, 132, w, 122, 'swords', () => this.start(), {
      accent: C.gold,
      label: 'PLAY',
      sub: 'ONLINE ARENA  ·  CO-OP DUNGEON',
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
      sub: 'ENTER CODE',
      iconSize: 28,
      size: 14,
    });

    // Rejoin is rebuilt whenever the menu resumes so it reflects recents.
    this.rejoinButton = this.add.container(0, 0);
  }

  private refreshRejoin(): void {
    if (!this.rejoinButton) return;
    this.rejoinButton.removeAll(true);
    const last = recentHosts().find((r) => r.host);
    if (!last) return;
    const x = 600;
    const w = 336;
    const y = 368;
    const bg = this.add.graphics();
    bg.fillStyle(C.void, 0.35);
    bg.fillRoundedRect(x + 2, y + 3, w, 54, 14);
    bg.fillStyle(C.ink, 0.94);
    bg.fillRoundedRect(x, y, w, 54, 14);
    bg.fillStyle(C.leaf, 0.12);
    bg.fillRoundedRect(x + 3, y + 3, w - 6, 48, 11);
    bg.lineStyle(1.5, C.leaf, 0.7);
    bg.strokeRoundedRect(x + 0.75, y + 0.75, w - 1.5, 52.5, 14);
    const icon = this.add.graphics();
    drawIcon(icon, 'refresh', x + 30, y + 27, 22, C.leaf);
    const text = label(this, x + 54, y + 14, `REJOIN ${last.code}`, {
      size: 13,
      color: C.bone,
      bold: true,
      letterSpacing: 1,
    });
    const sub = label(this, x + 54, y + 31, last.host, { size: 8, color: C.steel });
    const zone = this.add
      .zone(x, y, w, 54)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => this.openJoinTarget({ code: last.code, host: last.host }));
    zone.on('pointerover', () => text.setColor(css(C.leaf)));
    zone.on('pointerout', () => text.setColor(css(C.bone)));
    this.rejoinButton.add([bg, icon, text, sub, zone]);
  }

  private open(key: 'Bestiary'): void {
    Sfx.play('ui_click');
    this.scene.start(key);
  }

  private openBestiary(): void {
    this.open('Bestiary');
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
    Sfx.play('ui_click');
    this.scene.start(key);
  }

  private start(): void {
    Sfx.play('ui_confirm');
    this.cameras.main.fadeOut(180, 11, 14, 20);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('Sandbox');
    });
  }
}
