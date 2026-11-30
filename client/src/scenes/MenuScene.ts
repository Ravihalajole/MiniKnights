import Phaser from 'phaser';
import { CLASSES, CLASS_LIST, GAME_LABEL, GAME_VERSION, VIEW_H, VIEW_W, type ClassId } from '@shared';
import { C, css } from '../art/palette';
import { PLAYER_ART_SCALE, ensurePlayerLook, playerKey } from '../art/sprites';
import { Sfx } from '../audio/sfx';
import { loadSettings, saveSettings } from '../settings';
import { loadProfile } from '../profile';
import { onJoinTarget, takePendingJoin } from '../net/deepLinks';
import { recentHosts } from '../net/NetClient';
import type { JoinTarget } from '../net/joinLink';
import { exitApp } from '../native';
import { button, label, panel, textStyle } from '../ui/theme';
import { centerUiCamera, uiLeft, uiRight, uiWidth } from '../view';

const CARD_W = 198;
const CARD_H = 214;
const CARD_Y = 152;
const GAP = 16;

export class MenuScene extends Phaser.Scene {
  private selected = 0;
  private cards: Phaser.GameObjects.Graphics[] = [];
  private cardSprites: Phaser.GameObjects.Image[] = [];
  private cardTexts: Phaser.GameObjects.Text[][] = [];
  private muteText!: Phaser.GameObjects.Text;
  private perfText!: Phaser.GameObjects.Text;
  private startLabel!: Phaser.GameObjects.Text;
  private offJoinLink: (() => void) | null = null;

  constructor() {
    super('Menu');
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
    this.drawCards();
    this.drawFooter();

    const start = button(this, VIEW_W / 2 - 150, 388, 300, 44, 'SOLO SANDBOX', () => this.start(), C.gold);
    this.startLabel = start.text;
    button(this, VIEW_W / 2 - 150, 440, 145, 30, 'HOST LAN  [H]', () => this.openNet('Host'), C.ice);
    button(this, VIEW_W / 2 + 5, 440, 145, 30, 'JOIN LAN  [J]', () => this.openNet('Join'), C.leaf);
    this.drawRecent();

    button(this, 24, VIEW_H - 42, 150, 28, 'ART GALLERY  [G]', () => this.open('Art'), C.blue);
    button(this, 186, VIEW_H - 42, 150, 28, 'AUDIO LAB  [L]', () => this.open('Audio'), C.arcane);
    button(this, 348, VIEW_H - 42, 150, 28, 'BESTIARY  [B]', () => this.open('Bestiary'), C.leaf);
    button(this, 510, VIEW_H - 42, 150, 28, 'CONTROLS  [C]', () => this.openControls(), C.ice);
    button(this, 672, VIEW_H - 42, 150, 28, 'PROFILE  [P]', () => this.openProfile(), C.gold);

    this.muteText = label(this, VIEW_W - 24, 22, '', {
      size: 11,
      color: C.silver,
      align: 'right',
    }).setOrigin(1, 0);
    this.refreshMute();
    this.perfText = label(this, VIEW_W - 24, 40, '', {
      size: 10,
      color: C.silver,
      align: 'right',
    })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });
    this.perfText.on('pointerdown', () => this.togglePerf());
    this.refreshPerf();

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

  /** One tap from the menu back into the last room. */
  private drawRecent(): void {
    const last = recentHosts().find((r) => r.host);
    if (!last) return;
    button(
      this,
      VIEW_W / 2 - 210,
      472,
      420,
      24,
      `REJOIN ${last.code} · ${last.host}`,
      () => this.openJoinTarget({ code: last.code, host: last.host }),
      C.leaf,
    );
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

  private drawBackdrop(): void {
    const g = this.add.graphics();
    g.fillStyle(0x10141d, 1);
    g.fillRect(uiLeft(), 0, uiWidth(), VIEW_H);
    g.fillStyle(0x151a24, 1);
    g.fillRect(uiLeft(), 330, uiWidth(), VIEW_H - 330);
    for (let i = 0; i < 22; i++) {
      const y = 340 + i * 10;
      g.fillStyle(C.ink, 0.5);
      g.fillRect(uiLeft(), y, uiWidth(), 1);
    }
    g.fillStyle(C.void, 0.55);
    g.fillRect(uiLeft(), 470, uiWidth(), 70);

    for (let i = 0; i < 18; i++) {
      const x = uiLeft() + Math.random() * uiWidth();
      const s = 1 + Math.random() * 1.6;
      const ember = this.add
        .image(x, VIEW_H + 10, 'fx_pixel')
        .setTint(i % 4 === 0 ? C.gold : C.ember)
        .setScale(s)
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
      .image(VIEW_W / 2, 90, 'fx_glow')
      .setTint(C.ember)
      .setScale(5, 2.2)
      .setAlpha(0.12)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.2, duration: 1800, yoyo: true, repeat: -1 });
  }

  private drawTitle(): void {
    const shadow = label(this, VIEW_W / 2 + 3, 45 + 3, 'MINIKNIGHTS', {
      size: 46,
      color: C.void,
      bold: true,
      align: 'center',
      letterSpacing: 8,
    }).setOrigin(0.5);
    shadow.setAlpha(0.8);
    const title = label(this, VIEW_W / 2, 45, 'MINIKNIGHTS', {
      size: 46,
      color: C.gold,
      bold: true,
      align: 'center',
      letterSpacing: 8,
      stroke: C.ink,
      strokeThickness: 6,
    }).setOrigin(0.5);
    this.tweens.add({ targets: title, y: 43, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    label(this, VIEW_W / 2, 92, `${GAME_LABEL}  ·  v${GAME_VERSION}`, {
      size: 12,
      color: C.silver,
      align: 'center',
      letterSpacing: 4,
    }).setOrigin(0.5);
  }

  private drawFooter(): void {
    const g = this.add.graphics();
    g.fillStyle(C.void, 0.7);
    g.fillRect(uiLeft(), VIEW_H - 52, uiWidth(), 52);
    g.lineStyle(1, C.steel, 0.35);
    g.lineBetween(uiLeft(), VIEW_H - 52, uiRight(), VIEW_H - 52);
    label(this, 672, VIEW_H - 30, 'H host  ·  J join  ·  C controls', {
      size: 9,
      color: C.steel,
    });
  }

  private drawCards(): void {
    const totalW = CARD_W * 4 + GAP * 3;
    const x0 = (VIEW_W - totalW) / 2;
    const look = loadProfile().look;
    CLASS_LIST.forEach((def, i) => {
      const x = x0 + i * (CARD_W + GAP);
      const bg = this.add.graphics();
      this.cards.push(bg);

      ensurePlayerLook(this, def.id, look);
      this.cardSprites.push(
        this.add
          .image(x + CARD_W / 2, CARD_Y + 62, playerKey(def.id, 'down', 'idle', 0, look))
          .setScale(2.6 / PLAYER_ART_SCALE)
          .setDepth(3),
      );
      const name = label(this, x + CARD_W / 2, CARD_Y + 106, def.name.toUpperCase(), {
        size: 16,
        color: def.color,
        bold: true,
        align: 'center',
        letterSpacing: 2,
      }).setOrigin(0.5, 0);
      const role = label(this, x + CARD_W / 2, CARD_Y + 126, def.role, {
        size: 9,
        color: C.silver,
        align: 'center',
      }).setOrigin(0.5, 0);
      const stats = label(this, x + CARD_W / 2, CARD_Y + 140, `HP ${def.maxHp}   SPD ${def.speed}`, {
        size: 10,
        color: C.bone,
        align: 'center',
      }).setOrigin(0.5, 0);
      const passive = this.add
        .text(x + 12, CARD_Y + 158, def.passive, textStyle({ size: 8, color: C.steel, align: 'left' }))
        .setWordWrapWidth(CARD_W - 24);
      const skill = this.add
        .text(x + 12, CARD_Y + 186, `✦ ${def.skill}`, textStyle({ size: 8, color: C.silver, align: 'left' }))
        .setWordWrapWidth(CARD_W - 24);
      this.cardTexts.push([name, role, stats, passive, skill]);

      const zone = this.add.zone(x, CARD_Y, CARD_W, CARD_H).setOrigin(0, 0).setInteractive({ useHandCursor: true });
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
  }

  private refreshCards(): void {
    const totalW = CARD_W * 4 + GAP * 3;
    const x0 = (VIEW_W - totalW) / 2;
    this.cards.forEach((g, i) => {
      const x = x0 + i * (CARD_W + GAP);
      const def = CLASS_LIST[i];
      if (!def) return;
      const on = i === this.selected;
      g.clear();
      g.fillStyle(C.void, 0.45);
      g.fillRoundedRect(x + 3, CARD_Y + 5, CARD_W, CARD_H, 14);
      g.fillStyle(on ? 0x1d2532 : C.ink, on ? 0.98 : 0.88);
      g.fillRoundedRect(x, CARD_Y, CARD_W, CARD_H, 14);
      g.fillStyle(def.color, on ? 0.12 : 0.04);
      g.fillRoundedRect(x + 5, CARD_Y + 5, CARD_W - 10, CARD_H - 10, 11);
      g.fillStyle(C.white, 0.05);
      g.fillRoundedRect(x + 7, CARD_Y + 7, CARD_W - 14, 34, 10);
      g.lineStyle(on ? 2 : 1, on ? C.gold : C.steel, on ? 1 : 0.45);
      g.strokeRoundedRect(x + 1, CARD_Y + 1, CARD_W - 2, CARD_H - 2, 14);
      if (on) {
        g.fillStyle(C.gold, 1);
        g.fillRoundedRect(x + CARD_W / 2 - 24, CARD_Y - 5, 48, 5, 2.5);
      }
      for (const t of this.cardTexts[i] ?? []) t.setAlpha(on ? 1 : 0.68);
    });
    const def = CLASS_LIST[this.selected];
    if (def) this.startLabel.setText(`SOLO AS ${def.name.toUpperCase()}   [ENTER]`);
    saveSettings({ classId: def?.id ?? 'knight' });
  }

  private move(dir: number): void {
    this.selected = (this.selected + dir + 4) % 4;
    Sfx.play('ui_click');
    this.refreshCards();
  }

  private refreshMute(): void {
    this.muteText.setText(loadSettings().muted ? 'AUDIO MUTED  [M]' : 'AUDIO ON  [M]');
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
    this.perfText.setText(loadSettings().lowPerf ? 'PERF LOW  [F2]' : 'PERF HIGH  [F2]');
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
