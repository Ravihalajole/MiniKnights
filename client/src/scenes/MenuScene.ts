import Phaser from 'phaser';
import {
  GAME_LABEL,
  GAME_VERSION,
  VIEW_H,
  VIEW_W,
  decodeLook,
  getBack,
  getFace,
  getHeadwear,
  getHeld,
  getOutfit,
  getSkin,
  getTrail,
  type Look,
} from '@shared';
import { C, css } from '../art/palette';
import { PLAYER_UI_SCALE, ensurePlayerLook, playerKey } from '../art/sprites';
import { ART_INV } from '../art/pixel';
import { Sfx } from '../audio/sfx';
import { loadSettings, saveSettings } from '../settings';
import { loadProfile } from '../profile';
import { onJoinTarget, takePendingJoin } from '../net/deepLinks';
import { recentHosts } from '../net/NetClient';
import type { JoinTarget } from '../net/joinLink';
import { exitApp } from '../native';
import { coverRect } from '../ui/backdrop';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiLeft, uiRight, uiWidth } from '../view';

/** Menu art is authored at 2000×1116; the design view is 960×540. */
const ART_W = 2000;
const ART_H = 1116;
const MARGIN = 24;
const COL_W = 250;
const RIGHT_X = VIEW_W - MARGIN - COL_W;
const BRIEF_Y = 400;
const BRIEF_H = 84;
const BAR_Y = VIEW_H - 40;
const SHOWCASE_SCALE = 4.2 * PLAYER_UI_SCALE;

export class MenuScene extends Phaser.Scene {
  private showcase?: Phaser.GameObjects.Image;
  private slotTexts: Phaser.GameObjects.Text[] = [];
  private muteText!: Phaser.GameObjects.Text;
  private perfText!: Phaser.GameObjects.Text;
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
    this.drawTitle();
    this.drawActions();
    this.drawShowcase();
    this.drawFooter();
    this.drawToggles();

    const kb = this.input.keyboard;
    if (kb) {
      kb.on('keydown-ENTER', () => this.start());
      kb.on('keydown-SPACE', () => this.start());
      kb.on('keydown-M', () => this.toggleMute());
      kb.on('keydown-P', () => this.openProfile());
      kb.on('keydown-F2', () => this.togglePerf());
      kb.on('keydown-G', () => this.open('Art'));
      kb.on('keydown-L', () => this.open('Audio'));
      kb.on('keydown-B', () => this.open('Bestiary'));
      kb.on('keydown-C', () => this.openControls());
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

  /** Leave the link queued while the menu is paused behind Profile. */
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

  /** The profile may have changed while the menu was paused. */
  private refreshShowcase(): void {
    const lookValue = loadProfile().look;
    const look = decodeLook(lookValue);
    ensurePlayerLook(this, lookValue);
    this.showcase?.setTexture(playerKey('down', 'idle', 0, lookValue));
    const names = slotNames(look);
    this.slotTexts.forEach((text, i) => text.setText(names[i] ?? ''));
  }

  /** Android back on the root screen closes the app. */
  handleBack(): boolean {
    void exitApp();
    return true;
  }

  /**
   * Full-bleed dungeon art. Wider phones see a vertical crop that keeps the
   * campfire in view; the UI itself stays on the 960-wide design centre.
   */
  private drawBackdrop(): void {
    if (this.textures.exists('menu-bg')) {
      const src = this.textures.get('menu-bg').getSourceImage() as { width?: number; height?: number };
      const rect = coverRect(src.width ?? ART_W, src.height ?? ART_H, uiWidth(), VIEW_H, 0.5, 0.46);
      this.add
        .image(uiLeft() + rect.x, rect.y, 'menu-bg')
        .setOrigin(0, 0)
        .setDisplaySize(rect.width, rect.height);

      const wash = this.add.graphics();
      wash.fillStyle(C.void, 0.14);
      wash.fillRect(uiLeft(), 0, uiWidth(), VIEW_H);
    }

    for (let i = 0; i < 18; i++) {
      const x = uiLeft() + Math.random() * uiWidth();
      const s = 1 + Math.random() * 1.6;
      const ember = this.add
        .image(x, VIEW_H + 10, 'fx_pixel')
        .setTint(i % 4 === 0 ? C.gold : C.ember)
        .setScale(s * ART_INV)
        .setAlpha(0.25 + Math.random() * 0.4)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: ember,
        y: -10,
        x: x + (Math.random() * 80 - 40),
        alpha: 0,
        duration: 6000 + Math.random() * 5000,
        delay: Math.random() * 4000,
        repeat: -1,
        onRepeat: () => {
          ember.x = uiLeft() + Math.random() * uiWidth();
          ember.alpha = 0.25 + Math.random() * 0.4;
        },
      });
    }

    const glow = this.add
      .image(VIEW_W / 2, 58, 'fx_glow')
      .setTint(C.ember)
      .setScale(5 * ART_INV, 1.7 * ART_INV)
      .setAlpha(0.1)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.17, duration: 1800, yoyo: true, repeat: -1 });
  }

  private drawTitle(): void {
    const scrim = this.add.graphics();
    scrim.fillStyle(C.void, 0.42);
    scrim.fillEllipse(VIEW_W / 2, 62, 660, 124);

    const shadow = label(this, VIEW_W / 2 + 3, 45 + 3, 'MINIKNIGHTS', {
      size: 44,
      color: C.void,
      bold: true,
      align: 'center',
      letterSpacing: 8,
    }).setOrigin(0.5);
    shadow.setAlpha(0.8);
    const title = label(this, VIEW_W / 2, 45, 'MINIKNIGHTS', {
      size: 44,
      color: C.gold,
      bold: true,
      align: 'center',
      letterSpacing: 8,
      stroke: C.ink,
      strokeThickness: 6,
    }).setOrigin(0.5);
    this.tweens.add({ targets: title, y: 43, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    label(this, VIEW_W / 2, 86, `${GAME_LABEL}  ·  v${GAME_VERSION}`, {
      size: 11,
      color: C.silver,
      align: 'center',
      letterSpacing: 4,
    }).setOrigin(0.5);
  }

  /** Left column: play, host/join, rejoin and profile. */
  private drawActions(): void {
    label(this, MARGIN + 8, 148, 'PLAY', { size: 9, color: C.steel, letterSpacing: 2 });
    button(this, MARGIN, 166, COL_W, 50, 'ENTER THE ARENA  [ENTER]', () => this.start(), C.gold);
    button(this, MARGIN, 224, 121, 38, 'HOST  [H]', () => this.openNet('Host'), C.ice);
    button(this, MARGIN + 129, 224, 121, 38, 'JOIN  [J]', () => this.openNet('Join'), C.leaf);

    const last = recentHosts().find((r) => r.host);
    let y = 270;
    if (last) {
      button(
        this,
        MARGIN,
        y,
        COL_W,
        36,
        `REJOIN ${last.code}`,
        () => this.openJoinTarget({ code: last.code, host: last.host }),
        C.leaf,
      );
      y += 42;
    }
    button(this, MARGIN, y, COL_W, 36, 'PROFILE  [P]', () => this.openProfile(), C.gold);
  }

  /** Right column: the one base body wearing the saved cosmetic loadout. */
  private drawShowcase(): void {
    label(this, RIGHT_X + 2, 148, 'YOUR KNIGHT', { size: 9, color: C.steel, letterSpacing: 2 });
    label(this, VIEW_W - MARGIN, 148, 'P TO EDIT', { size: 9, color: C.steel, align: 'right' }).setOrigin(1, 0);

    panel(this, RIGHT_X, 166, COL_W, 170, C.ink, 0.86);
    const look = decodeLook(loadProfile().look);
    ensurePlayerLook(this, loadProfile().look);
    this.showcase = this.add
      .image(RIGHT_X + 70, 252, playerKey('down', 'idle', 0, loadProfile().look))
      .setScale(SHOWCASE_SCALE)
      .setDepth(3);

    const names = slotNames(look);
    this.slotTexts = [];
    for (let i = 0; i < names.length; i += 1) {
      const text = label(this, RIGHT_X + 140, 188 + i * 20, names[i] ?? '', {
        size: 9,
        color: i === 0 ? C.gold : C.silver,
        bold: i === 0,
      });
      this.slotTexts.push(text);
    }

    panel(this, RIGHT_X, BRIEF_Y - 40, COL_W, BRIEF_H + 10, C.ink, 0.86);
    label(this, RIGHT_X + 12, BRIEF_Y - 33, 'ONE BODY, ENDLESS LOOKS', {
      size: 8,
      color: C.steel,
      letterSpacing: 1,
    });
    label(
      this,
      RIGHT_X + 12,
      BRIEF_Y - 18,
      'Every knight shares the same body and stat line. Skins, outfits, headwear, faces, back gear and trails stack on top.',
      { size: 8, color: C.silver },
    )
      .setWordWrapWidth(COL_W - 24)
      .setLineSpacing(2);
    button(this, RIGHT_X, BRIEF_Y + BRIEF_H - 26, COL_W, 30, 'EDIT LOOK  [P]', () => this.openProfile(), C.gold);
  }

  /** Bottom bar: sound/performance toggles, tools and keyboard hints. */
  private drawFooter(): void {
    const g = this.add.graphics();
    g.fillStyle(C.void, 0.82);
    g.fillRect(uiLeft(), BAR_Y, uiWidth(), VIEW_H - BAR_Y);
    g.lineStyle(1, C.steel, 0.35);
    g.lineBetween(uiLeft(), BAR_Y, uiRight(), BAR_Y);

    const tools: Array<{ text: string; run: () => void; color: number }> = [
      { text: 'ART  [G]', run: () => this.open('Art'), color: C.blue },
      { text: 'AUDIO  [L]', run: () => this.open('Audio'), color: C.arcane },
      { text: 'BESTIARY  [B]', run: () => this.open('Bestiary'), color: C.leaf },
      { text: 'CONTROLS  [C]', run: () => this.openControls(), color: C.ice },
    ];
    const w = 114;
    const gap = 8;
    const x0 = (VIEW_W - (w * tools.length + gap * (tools.length - 1))) / 2;
    tools.forEach((tool, i) => {
      button(this, x0 + i * (w + gap), BAR_Y + 7, w, 26, tool.text, tool.run, tool.color);
    });

    label(this, VIEW_W - MARGIN, BAR_Y + 16, 'H host · J join · R rejoin · M mute · F2 perf', {
      size: 8,
      color: C.steel,
      align: 'right',
    }).setOrigin(1, 0);
  }

  private drawToggles(): void {
    const mute = button(this, MARGIN, BAR_Y + 7, 92, 26, '', () => this.toggleMute(), C.leaf);
    this.muteText = mute.text;
    const perf = button(this, MARGIN + 100, BAR_Y + 7, 92, 26, '', () => this.togglePerf(), C.gold);
    this.perfText = perf.text;
    this.refreshMute();
    this.refreshPerf();
  }

  private refreshMute(): void {
    this.muteText.setText(loadSettings().muted ? 'SOUND OFF' : 'SOUND ON');
    this.muteText.setColor(css(loadSettings().muted ? C.steel : C.leaf));
  }

  private toggleMute(): void {
    const next = !loadSettings().muted;
    saveSettings({ muted: next });
    Sfx.setMuted(next);
    if (!next) Sfx.play('ui_confirm');
    this.refreshMute();
  }

  private refreshPerf(): void {
    this.perfText.setText(loadSettings().lowPerf ? 'PERF LOW' : 'PERF HIGH');
    this.perfText.setColor(css(loadSettings().lowPerf ? C.gold : C.steel));
  }

  private togglePerf(): void {
    saveSettings({ lowPerf: !loadSettings().lowPerf });
    Sfx.play('ui_click');
    this.refreshPerf();
  }

  private open(key: 'Art' | 'Audio' | 'Bestiary'): void {
    Sfx.play('ui_click');
    this.scene.start(key);
  }

  private openControls(): void {
    if (this.scene.isActive('Settings')) return;
    Sfx.play('ui_click');
    this.scene.launch('Settings', { from: 'Menu' });
  }

  private openProfile(): void {
    if (this.scene.isActive('Profile')) return;
    Sfx.play('ui_click');
    this.scene.launch('Profile', { from: 'Menu' });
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

/** Short labels for every cosmetic slot, in LOOK_SLOTS order. */
function slotNames(look: Look): string[] {
  return [
    getSkin(look.skin).name.toUpperCase(),
    `OUTFIT  ${getOutfit(look.outfit).name}`,
    `HEAD  ${getHeadwear(look.headwear).name}`,
    `FACE  ${getFace(look.face).name}`,
    `BACK  ${getBack(look.back).name}`,
    `HAND  ${getHeld(look.held).name}`,
    `TRAIL  ${getTrail(look.trail).name}`,
  ];
}
