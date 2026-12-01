import Phaser from 'phaser';
import { VIEW_H, VIEW_W, decodeLook, encodeLook, levelInfo, type ClassId } from '@shared';
import { C, css } from '../art/palette';
import { FRAMES, PLAYER_TEX, paintPlayerPreview } from '../art/sprites';
import { Sfx } from '../audio/sfx';
import { ClassPicker } from '../net/ClassPicker';
import { HtmlField } from '../net/HtmlField';
import { session } from '../net/Session';
import { loadProfile, profileLevel, saveProfile } from '../profile';
import { loadSettings, saveSettings } from '../settings';
import { AvatarPicker } from '../ui/AvatarPicker';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiWidth } from '../view';

const RIGHT_X = 360;
/** Portrait art is 288 px; this keeps the old ~130 px on-screen size. */
const PREVIEW_SCALE = (1.35 * 96) / PLAYER_TEX;

/**
 * Player identity screen: callsign, class, suit cosmetics and lifetime stats.
 * Opened from the menu or the lobby; changes are saved locally and, in a lobby,
 * pushed to the other players immediately.
 */
export class ProfileScene extends Phaser.Scene {
  private from = 'Menu';
  private classId: ClassId = 'knight';
  private look = 0;
  private level = 1;
  private nameField!: HtmlField;
  private previewSprite!: Phaser.GameObjects.Image;
  private previewKeys: string[] = [];
  private previewFrame = 0;
  private previewTimer: Phaser.Time.TimerEvent | null = null;
  private picker!: AvatarPicker;
  private colourLabel!: Phaser.GameObjects.Text;
  private notice!: Phaser.GameObjects.Text;
  private noticeUntil = 0;

  constructor() {
    super('Profile');
  }

  create(data: { from?: string } = {}): void {
    this.from = data.from ?? 'Menu';
    const selfInRoom = session.net.room?.players.find((p) => p.id === session.net.playerId);
    this.classId = this.from === 'Lobby' && selfInRoom ? selfInRoom.classId : loadSettings().classId;
    this.look = loadProfile().look;
    this.level = profileLevel();
    this.previewKeys = [];
    this.previewFrame = 0;
    this.noticeUntil = 0;

    centerUiCamera(this.cameras.main);
    this.scene.bringToTop();
    this.scene.pause(this.from);

    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.void, 0.9).setInteractive();
    panel(this, 20, 16, 920, 510, C.ink, 0.97);

    label(this, 44, 30, 'PLAYER PROFILE', {
      size: 22,
      color: C.gold,
      bold: true,
      letterSpacing: 5,
    });
    label(this, VIEW_W - 44, 34, 'SAVED ON THIS PHONE', {
      size: 9,
      color: C.steel,
      align: 'right',
      letterSpacing: 1,
    }).setOrigin(1, 0);

    this.drawIdentity();
    this.drawStyle();
    this.notice = label(this, RIGHT_X, 512, '', { size: 9, color: C.ember, bold: true });

    button(this, RIGHT_X, 466, 180, 38, 'RESET LOOK', () => this.resetLook(), C.blood);
    button(this, VIEW_W - 44 - 180, 466, 180, 38, 'DONE', () => this.close(), C.gold);

    this.input.keyboard?.on('keydown-ESC', () => this.close());
    this.input.keyboard?.on('keydown-BACKSPACE', () => this.close());
    this.input.keyboard?.on('keydown-ENTER', () => this.close());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.picker.destroy();
      for (const key of this.previewKeys) this.textures.remove(key);
      this.previewKeys = [];
    });
    Sfx.play('ui_click');
  }

  private drawIdentity(): void {
    panel(this, 36, 64, 292, 238, C.slate, 0.55);
    // Pedestal under the animated preview.
    const g = this.add.graphics();
    g.fillStyle(C.void, 0.5);
    g.fillEllipse(182, 264, 150, 28);
    g.fillStyle(C.steel, 0.22);
    g.fillEllipse(182, 260, 132, 22);
    g.lineStyle(1, C.steel, 0.4);
    g.strokeEllipse(182, 260, 132, 22);

    this.previewSprite = this.add.image(182, 194, 'shadow').setScale(PREVIEW_SCALE).setDepth(2);
    this.refreshPreview();
    this.previewTimer = this.time.addEvent({
      delay: 460,
      loop: true,
      callback: () => {
        if (!this.previewKeys.length) return;
        this.previewFrame = (this.previewFrame + 1) % this.previewKeys.length;
        this.previewSprite.setTexture(this.previewKeys[this.previewFrame]!);
      },
    });

    label(this, 48, 314, 'CALLSIGN', { size: 9, color: C.steel, letterSpacing: 1 });
    this.nameField = new HtmlField(this, 48, 330, 268, 34, {
      maxLength: 12,
      placeholder: 'Your name',
    });
    this.nameField.value = loadProfile().name;
    this.nameField.el.addEventListener('blur', () => this.commitName());

    label(this, 48, 376, 'CLASS', { size: 9, color: C.steel, letterSpacing: 1 });
    new ClassPicker(this, 48, 392, 268, 32, this.classId, (id) => {
      if (id === this.classId) return;
      this.classId = id;
      saveSettings({ classId: id });
      this.refreshPreview();
      this.refreshChoices();
      Sfx.play('ui_click');
    });

    const info = levelInfo(loadProfile().stats.xp);
    this.level = info.level;
    label(this, 48, 436, `LEVEL ${info.level}`, {
      size: 13,
      color: C.ice,
      bold: true,
      letterSpacing: 1,
    });
    label(this, 340, 438, info.level >= 20 ? 'MAX' : `${info.into} / ${info.need} XP`, {
      size: 9,
      color: C.silver,
      align: 'right',
    }).setOrigin(1, 0);
    const bar = this.add.graphics();
    bar.fillStyle(C.void, 1);
    bar.fillRoundedRect(48, 456, 268, 9, 4);
    bar.fillStyle(C.ice, 0.9);
    bar.fillRoundedRect(48, 456, Math.max(5, 268 * info.progress), 9, 4);
    bar.lineStyle(1, C.steel, 0.5);
    bar.strokeRoundedRect(48.5, 456.5, 267, 8, 4);
    label(this, 48, 474, 'EARN XP FROM ONLINE MATCHES AND DUNGEON RUNS', {
      size: 8,
      color: C.steel,
    }).setWordWrapWidth(268);
  }

  private drawStyle(): void {
    label(this, RIGHT_X, 64, 'STYLE', { size: 16, color: C.gold, bold: true, letterSpacing: 3 });
    this.colourLabel = label(this, RIGHT_X, 84, '', { size: 9, color: C.silver, letterSpacing: 1 });

    label(this, RIGHT_X, 182, 'PATTERN', { size: 9, color: C.steel, letterSpacing: 1 });
    label(this, RIGHT_X, 246, 'HEADGEAR', { size: 9, color: C.steel, letterSpacing: 1 });

    label(this, RIGHT_X, 318, 'CAREER', { size: 9, color: C.steel, letterSpacing: 1 });
    panel(this, RIGHT_X, 336, 580, 116, C.slate, 0.35);
    const stats = loadProfile().stats;
    const winRate = stats.matches > 0 ? Math.round((stats.wins / stats.matches) * 100) : 0;
    const cells: [string, string][] = [
      ['MATCHES', String(stats.matches)],
      ['WINS', String(stats.wins)],
      ['KILLS', String(stats.kills)],
      ['DEATHS', String(stats.deaths)],
      ['BEST FLOOR', stats.bestFloor > 0 ? `F${stats.bestFloor}` : '—'],
      ['WIN RATE', stats.matches > 0 ? `${winRate}%` : '—'],
    ];
    cells.forEach(([name, value], i) => {
      const x = RIGHT_X + 20 + (i % 3) * 196;
      const y = 348 + Math.floor(i / 3) * 50;
      label(this, x, y, value, { size: 19, color: C.bone, bold: true });
      label(this, x, y + 24, name, { size: 8, color: C.steel, letterSpacing: 1 });
    });

    this.picker = new AvatarPicker(this, RIGHT_X, {
      classId: this.classId,
      look: this.look,
      level: this.level,
      onPick: (patch) => this.setLook(patch),
      onLocked: (name, level) => this.warn(`REACH LEVEL ${level} TO UNLOCK ${name}`),
      onSummary: (text) => this.colourLabel.setText(text),
    });
  }

  private refreshChoices(): void {
    this.picker.update(this.classId, this.look, this.level);
  }

  private setLook(patch: { color?: number; pattern?: number; hat?: number }): void {
    this.look = encodeLook({ ...decodeLook(this.look), ...patch });
    saveProfile({ look: this.look });
    this.refreshPreview();
    this.refreshChoices();
    Sfx.play('ui_click');
    if (this.from === 'Lobby' && session.net.status === 'open') {
      session.net.send({ t: 'profile', look: this.look });
    }
  }

  private resetLook(): void {
    this.look = 0;
    saveProfile({ look: 0 });
    this.refreshPreview();
    this.refreshChoices();
    Sfx.play('ui_click');
    if (this.from === 'Lobby' && session.net.status === 'open') {
      session.net.send({ t: 'profile', look: 0 });
    }
  }

  private refreshPreview(): void {
    const old = this.previewKeys;
    const keys: string[] = [];
    // The bitmap knight has one idle drawing, so do not forge four identical
    // 288 px portraits for it.
    const frames = this.classId === 'knight' ? 1 : FRAMES.idle;
    for (let frame = 0; frame < frames; frame++) {
      keys.push(paintPlayerPreview(this, this.classId, this.look, frame));
    }
    this.previewKeys = keys;
    this.previewFrame = 0;
    this.previewSprite.setTexture(keys[0]!);
    for (const key of old) {
      if (!keys.includes(key)) this.textures.remove(key);
    }
  }

  private warn(message: string): void {
    this.notice.setText(message);
    this.notice.setColor(css(C.ember));
    this.noticeUntil = this.time.now + 2600;
    Sfx.play('ui_error');
  }

  private commitName(): void {
    saveProfile({ name: this.nameField.value });
  }

  private close(): void {
    this.nameField.el.blur();
    this.commitName();
    const profile = loadProfile();
    if (this.from === 'Lobby' && session.net.status === 'open') {
      const msg: { t: 'profile'; name?: string; classId: ClassId; look: number } = {
        t: 'profile',
        classId: this.classId,
        look: profile.look,
      };
      if (profile.name) msg.name = profile.name;
      session.net.send(msg);
    }
    Sfx.play('ui_confirm');
    this.scene.resume(this.from);
    this.scene.stop();
  }

  /** Android back saves and returns to the screen underneath. */
  handleBack(): boolean {
    this.close();
    return true;
  }

  override update(time: number): void {
    if (this.noticeUntil > 0 && time > this.noticeUntil) {
      this.notice.setText('');
      this.noticeUntil = 0;
    }
  }
}
