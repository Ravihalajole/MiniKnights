import Phaser from 'phaser';
import {
  SKILLS,
  VIEW_H,
  VIEW_W,
  decodeLook,
  encodeLook,
  levelInfo,
  sanitizeSkill,
  skillStats,
  type LookSlot,
} from '@shared';
import { C, css } from '../art/palette';
import { FRAMES, PLAYER_TEX, paintPlayerPreview } from '../art/sprites';
import { Sfx } from '../audio/sfx';
import { HtmlField } from '../net/HtmlField';
import { session } from '../net/Session';
import { loadProfile, profileLevel, saveProfile } from '../profile';
import { AvatarPicker } from '../ui/AvatarPicker';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiWidth } from '../view';

const RIGHT_X = 360;
/** Portrait art is 288 px; this keeps the old ~130 px on-screen size. */
const PREVIEW_SCALE = (1.35 * 96) / PLAYER_TEX;

/**
 * Player identity screen: callsign, skill loadout, the seven cosmetic slots
 * and lifetime stats. Opened from the menu or the lobby; changes are saved
 * locally and, in a lobby, pushed to the other players immediately.
 */
export class ProfileScene extends Phaser.Scene {
  private from = 'Menu';
  private look = 0;
  private skill = 0;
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
  private skillObjects: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('Profile');
  }

  create(data: { from?: string } = {}): void {
    this.from = data.from ?? 'Menu';
    const saved = loadProfile();
    const selfInRoom = session.net.room?.players.find((p) => p.id === session.net.playerId);
    this.skill = this.from === 'Lobby' && selfInRoom ? selfInRoom.skill : saved.skill;
    this.look = saved.look;
    this.level = profileLevel();
    this.previewKeys = [];
    this.previewFrame = 0;
    this.noticeUntil = 0;
    this.skillObjects = [];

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

    label(this, 48, 372, 'SKILL', { size: 9, color: C.steel, letterSpacing: 1 });
    this.drawSkills();

    const info = levelInfo(loadProfile().stats.xp);
    this.level = info.level;
    label(this, 48, 456, `LEVEL ${info.level}`, {
      size: 13,
      color: C.ice,
      bold: true,
      letterSpacing: 1,
    });
    label(this, 340, 458, info.level >= 20 ? 'MAX' : `${info.into} / ${info.need} XP`, {
      size: 9,
      color: C.silver,
      align: 'right',
    }).setOrigin(1, 0);
    const bar = this.add.graphics();
    bar.fillStyle(C.void, 1);
    bar.fillRoundedRect(48, 476, 268, 9, 4);
    bar.fillStyle(C.ice, 0.9);
    bar.fillRoundedRect(48, 476, Math.max(5, 268 * info.progress), 9, 4);
    bar.lineStyle(1, C.steel, 0.5);
    bar.strokeRoundedRect(48.5, 476.5, 267, 8, 4);
    label(this, 48, 494, 'EARN XP FROM ONLINE MATCHES AND DUNGEON RUNS', {
      size: 8,
      color: C.steel,
    }).setWordWrapWidth(268);
  }

  /** Two-row skill loadout; each chip shows the stat line it produces. */
  private drawSkills(): void {
    for (const obj of this.skillObjects) obj.destroy();
    this.skillObjects = [];
    const gap = 6;
    const w = (268 - gap) / 2;
    const h = 30;
    SKILLS.forEach((skill, i) => {
      const x = 48 + (i % 2) * (w + gap);
      const y = 388 + Math.floor(i / 2) * (h + gap);
      const on = i === this.skill;
      const stats = skillStats(i);
      const g = this.add.graphics();
      g.fillStyle(on ? C.ink : C.void, on ? 1 : 0.55);
      g.fillRoundedRect(x, y, w, h, 7);
      g.lineStyle(on ? 2 : 1, on ? C.gold : C.steel, on ? 1 : 0.4);
      g.strokeRoundedRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, 7);
      this.skillObjects.push(g);
      this.skillObjects.push(
        label(this, x + 8, y + 5, skill.name.toUpperCase(), {
          size: 9,
          color: on ? C.gold : C.bone,
          bold: on,
        }),
      );
      this.skillObjects.push(
        label(this, x + 8, y + 17, `SPD ${stats.speed}  ·  HP ${stats.maxHp}`, {
          size: 7,
          color: on ? C.silver : C.steel,
        }),
      );
      const zone = this.add
        .zone(x, y, w, h)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.setSkill(i));
      this.skillObjects.push(zone);
    });
  }

  private drawStyle(): void {
    label(this, RIGHT_X, 64, 'STYLE', { size: 16, color: C.gold, bold: true, letterSpacing: 3 });
    this.colourLabel = label(this, RIGHT_X, 84, '', { size: 8, color: C.silver, letterSpacing: 1 });

    label(this, RIGHT_X, 306, 'CAREER', { size: 9, color: C.steel, letterSpacing: 1 });
    panel(this, RIGHT_X, 324, 580, 116, C.slate, 0.35);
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
      const y = 336 + Math.floor(i / 3) * 50;
      label(this, x, y, value, { size: 19, color: C.bone, bold: true });
      label(this, x, y + 24, name, { size: 8, color: C.steel, letterSpacing: 1 });
    });

    this.picker = new AvatarPicker(this, RIGHT_X, {
      look: this.look,
      level: this.level,
      onPick: (slot, id) => this.setLook(slot, id),
      onLocked: (name, level) => this.warn(`REACH LEVEL ${level} TO UNLOCK ${name}`),
      onSummary: (text) => this.colourLabel.setText(text),
    });
  }

  private refreshChoices(): void {
    this.picker.update(this.look, this.level);
  }

  private setLook(slot: LookSlot, id: number): void {
    const look = decodeLook(this.look);
    look[slot] = id;
    this.look = encodeLook(look);
    saveProfile({ look: this.look });
    this.refreshPreview();
    this.refreshChoices();
    Sfx.play('ui_click');
    if (this.from === 'Lobby' && session.net.status === 'open') {
      session.net.send({ t: 'profile', look: this.look });
    }
  }

  private setSkill(index: number): void {
    if (index === this.skill) return;
    this.skill = sanitizeSkill(index);
    saveProfile({ skill: this.skill });
    this.drawSkills();
    Sfx.play('ui_click');
    if (this.from === 'Lobby' && session.net.status === 'open') {
      session.net.send({ t: 'profile', skill: this.skill });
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
    for (let frame = 0; frame < FRAMES.idle; frame++) {
      keys.push(paintPlayerPreview(this, this.look, frame));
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
      const msg: { t: 'profile'; name?: string; look: number; skill: number } = {
        t: 'profile',
        look: profile.look,
        skill: profile.skill,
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
