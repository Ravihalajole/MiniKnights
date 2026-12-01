import Phaser from 'phaser';
import { VIEW_H, VIEW_W, levelInfo, type ClassId } from '@shared';
import { C } from '../art/palette';
import { GUARDIAN_SHEET, guardianSheetFrame } from '../art/guardian';
import { Sfx } from '../audio/sfx';
import { ClassPicker } from '../net/ClassPicker';
import { HtmlField } from '../net/HtmlField';
import { session } from '../net/Session';
import { loadProfile, saveProfile } from '../profile';
import { loadSettings, saveSettings } from '../settings';
import { button, label, panel, textStyle } from '../ui/theme';
import { centerUiCamera, uiWidth } from '../view';

const RIGHT_X = 360;

/**
 * Player identity screen: callsign, class, fixed guardian outfit and lifetime stats.
 * Opened from the menu or the lobby; changes are saved locally and, in a lobby,
 * pushed to the other players immediately.
 */
export class ProfileScene extends Phaser.Scene {
  private from = 'Menu';
  private classId: ClassId = 'knight';
  private nameField!: HtmlField;
  private previewSprite!: Phaser.GameObjects.Image;
  private previewFrame = 0;
  private previewTimer: Phaser.Time.TimerEvent | null = null;

  constructor() {
    super('Profile');
  }

  create(data: { from?: string } = {}): void {
    this.from = data.from ?? 'Menu';
    const selfInRoom = session.net.room?.players.find((p) => p.id === session.net.playerId);
    this.classId = this.from === 'Lobby' && selfInRoom ? selfInRoom.classId : loadSettings().classId;
    this.previewFrame = 0;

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
    button(this, VIEW_W - 44 - 180, 466, 180, 38, 'DONE', () => this.close(), C.gold);

    this.input.keyboard?.on('keydown-ESC', () => this.close());
    this.input.keyboard?.on('keydown-BACKSPACE', () => this.close());
    this.input.keyboard?.on('keydown-ENTER', () => this.close());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.previewTimer?.remove();
      this.previewTimer = null;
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

    // The painted sheet is shown at full 128 px resolution on this screen.
    this.previewSprite = this.add
      .image(182, 266, GUARDIAN_SHEET, guardianSheetFrame('down', 'idle', 0))
      .setOrigin(0.5, 1)
      .setDepth(2);
    this.previewTimer = this.time.addEvent({
      delay: 460,
      loop: true,
      callback: () => {
        this.previewFrame = (this.previewFrame + 1) % 2;
        this.previewSprite.setFrame(guardianSheetFrame('down', 'idle', this.previewFrame));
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
      Sfx.play('ui_click');
    });

    const info = levelInfo(loadProfile().stats.xp);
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
    label(this, RIGHT_X, 64, 'OUTFIT', { size: 16, color: C.gold, bold: true, letterSpacing: 3 });
    label(this, RIGHT_X, 86, 'FIXED SKIN \u00b7 ALL CLASSES', { size: 9, color: C.silver, letterSpacing: 1 });

    panel(this, RIGHT_X, 108, 580, 186, C.slate, 0.35);
    label(this, RIGHT_X + 18, 122, 'HOODED GUARDIAN', {
      size: 17,
      color: C.ice,
      bold: true,
      letterSpacing: 2,
    });
    label(this, RIGHT_X + 18, 148, 'PAINTED CLOAK \u00b7 BRASS CLASP \u00b7 EMBER LAMP', {
      size: 8,
      color: C.steel,
      letterSpacing: 1,
    });
    this.add
      .text(
        RIGHT_X + 18,
        172,
        'The outfit is painted into every frame, so suit colours, patterns and headgear are not customisable. Your class still sets health, speed and kit.',
        textStyle({ size: 9, color: C.steel }),
      )
      .setWordWrapWidth(544);

    // Material chips: the three colours baked into the art.
    const chips: [number, string][] = [
      [0x2f6b6b, 'CLOAK'],
      [0xb0762e, 'BRASS'],
      [0xff8424, 'EMBER'],
    ];
    chips.forEach(([colour, name], i) => {
      const x = RIGHT_X + 18 + i * 96;
      const g = this.add.graphics();
      g.fillStyle(colour, 1);
      g.fillRoundedRect(x, 236, 74, 18, 4);
      g.lineStyle(1, C.steel, 0.4);
      g.strokeRoundedRect(x + 0.5, 236.5, 73, 17, 4);
      label(this, x, 258, name, { size: 7, color: C.steel, letterSpacing: 1 });
    });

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

}
