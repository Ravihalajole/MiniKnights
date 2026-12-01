import Phaser from 'phaser';
import {
  CLASS_LIST,
  GAME_LABEL,
  GAME_VERSION,
  VIEW_H,
  VIEW_W,
  type ClassDef,
  type ClassId,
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
const ROSTER_Y = 166;
const ROW_H = 54;
const ROW_GAP = 4;
const BRIEF_Y = 400;
const BRIEF_H = 84;
const BAR_Y = VIEW_H - 40;
const PORTRAIT_SCALE = 1.32 * PLAYER_UI_SCALE;

export class MenuScene extends Phaser.Scene {
  private selected = 0;
  private cards: Phaser.GameObjects.Graphics[] = [];
  private cardSprites: Phaser.GameObjects.Image[] = [];
  private cardTexts: Phaser.GameObjects.Text[][] = [];
  private passiveText!: Phaser.GameObjects.Text;
  private skillText!: Phaser.GameObjects.Text;
  private muteText!: Phaser.GameObjects.Text;
  private perfText!: Phaser.GameObjects.Text;
  private startLabel!: Phaser.GameObjects.Text;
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
    this.selected = Math.max(
      0,
      CLASS_LIST.findIndex((c) => c.id === loadSettings().classId),
    );
    this.cards = [];
    this.cardSprites = [];
    this.cardTexts = [];

    this.drawBackdrop();
    this.drawTitle();
    this.drawActions();
    this.drawRoster();
    this.drawFooter();
    this.drawToggles();

    const kb = this.input.keyboard;
    if (kb) {
      kb.on('keydown-A', () => this.move(-1));
      kb.on('keydown-LEFT', () => this.move(-1));
      kb.on('keydown-D', () => this.move(1));
      kb.on('keydown-RIGHT', () => this.move(1));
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
      for (let i = 0; i < 4; i++) {
        kb.on(`keydown-${['ONE', 'TWO', 'THREE', 'FOUR'][i]}`, () => {
          this.selected = i;
          this.refreshCards();
        });
      }
    }

    this.refreshCards();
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
    this.refreshCardLooks();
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
  private refreshCardLooks(): void {
    const look = loadProfile().look;
    this.cardSprites.forEach((sprite, i) => {
      const def = CLASS_LIST[i];
      if (!def) return;
      ensurePlayerLook(this, def.id, look);
      sprite.setTexture(playerKey(def.id, 'down', 'idle', 0, look));
    });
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

      // Very light wash: keeps gold text readable without flattening the art.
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
    // Soft shadow behind the wordmark so it reads over the arch and runes.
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
    const start = button(this, MARGIN, 166, COL_W, 50, '', () => this.start(), C.gold);
    this.startLabel = start.text;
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

  /** Right column: a compact class roster plus the selected class brief. */
  private drawRoster(): void {
    label(this, RIGHT_X + 2, 148, 'CHOOSE YOUR KNIGHT', { size: 9, color: C.steel, letterSpacing: 2 });
    label(this, VIEW_W - MARGIN, 148, '1–4', { size: 9, color: C.steel, align: 'right' }).setOrigin(1, 0);

    const look = loadProfile().look;
    CLASS_LIST.forEach((def, i) => {
      const x = RIGHT_X;
      const y = ROSTER_Y + i * (ROW_H + ROW_GAP);
      const bg = this.add.graphics();
      this.cards.push(bg);

      ensurePlayerLook(this, def.id, look);
      this.cardSprites.push(
        this.add
          .image(x + 28, y + ROW_H / 2, playerKey(def.id, 'down', 'idle', 0, look))
          .setScale(PORTRAIT_SCALE)
          .setDepth(3),
      );
      const name = label(this, x + 52, y + 6, def.name.toUpperCase(), {
        size: 13,
        color: def.color,
        bold: true,
        letterSpacing: 1,
      });
      const role = label(this, x + 52, y + 24, def.role, { size: 8, color: C.silver });
      const stats = label(this, x + 52, y + 37, `HP ${def.maxHp}   ·   SPD ${def.speed}`, {
        size: 8,
        color: C.bone,
      });
      this.cardTexts.push([name, role, stats]);

      const zone = this.add.zone(x, y, COL_W, ROW_H).setOrigin(0, 0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        if (this.selected === i) {
          Sfx.play('ui_confirm');
          this.start();
        } else {
          this.selected = i;
          Sfx.play('ui_click');
          this.refreshCards();
        }
      });
    });

    panel(this, RIGHT_X, BRIEF_Y, COL_W, BRIEF_H, C.ink, 0.86);
    label(this, RIGHT_X + 12, BRIEF_Y + 7, 'CLASS BRIEF', {
      size: 8,
      color: C.steel,
      letterSpacing: 1,
    });
    this.passiveText = label(this, RIGHT_X + 12, BRIEF_Y + 21, '', {
      size: 8,
      color: C.silver,
    })
      .setWordWrapWidth(COL_W - 24)
      .setLineSpacing(2);
    this.skillText = label(this, RIGHT_X + 12, BRIEF_Y + 21, '', {
      size: 8,
      color: C.arcane,
    })
      .setWordWrapWidth(COL_W - 24)
      .setLineSpacing(2);
  }

  private updateBrief(def: ClassDef): void {
    this.passiveText.setText(`PASSIVE  ${def.passive}`);
    this.skillText.setText(`SKILL  ${def.skill}`);
    this.skillText.setY(this.passiveText.y + this.passiveText.height + 4);
  }

  private refreshCards(): void {
    this.cards.forEach((g, i) => {
      const def = CLASS_LIST[i];
      if (!def) return;
      const x = RIGHT_X;
      const y = ROSTER_Y + i * (ROW_H + ROW_GAP);
      const on = i === this.selected;
      g.clear();
      g.fillStyle(C.void, 0.42);
      g.fillRoundedRect(x + 2, y + 3, COL_W, ROW_H, 11);
      g.fillStyle(on ? 0x1d2532 : C.ink, on ? 0.97 : 0.84);
      g.fillRoundedRect(x, y, COL_W, ROW_H, 11);
      g.fillStyle(def.color, on ? 0.16 : 0.05);
      g.fillRoundedRect(x + 3, y + 3, COL_W - 6, ROW_H - 6, 9);
      g.fillStyle(on ? C.gold : def.color, on ? 1 : 0.45);
      g.fillRoundedRect(x + 3, y + 9, 4, ROW_H - 18, 2);
      g.lineStyle(on ? 2 : 1, on ? C.gold : def.color, on ? 1 : 0.4);
      g.strokeRoundedRect(x + 0.75, y + 0.75, COL_W - 1.5, ROW_H - 1.5, 11);
      g.fillStyle(on ? C.gold : C.steel, on ? 1 : 0.3);
      g.fillCircle(x + COL_W - 16, y + ROW_H / 2, on ? 4.5 : 3);
      for (const t of this.cardTexts[i] ?? []) t.setAlpha(on ? 1 : 0.7);
    });

    const def = CLASS_LIST[this.selected];
    if (def) {
      this.startLabel.setText(`SOLO AS ${def.name.toUpperCase()}  [ENTER]`);
      this.updateBrief(def);
    }
    saveSettings({ classId: def?.id ?? 'knight' });
  }

  private move(dir: number): void {
    this.selected = (this.selected + dir + 4) % 4;
    Sfx.play('ui_click');
    this.refreshCards();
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
    this.registry.set('classId', this.selectedClass());
    this.scene.start(key);
  }

  private selectedClass(): ClassId {
    return CLASS_LIST[this.selected]?.id ?? 'knight';
  }

  private start(): void {
    const def = CLASS_LIST[this.selected];
    if (!def) return;
    const id: ClassId = def.id;
    saveSettings({ classId: id });
    this.registry.set('classId', id);
    Sfx.play('ui_confirm');
    this.cameras.main.fadeOut(180, 11, 14, 20);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('Sandbox', { classId: id });
    });
  }
}
