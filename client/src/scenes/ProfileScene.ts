import Phaser from 'phaser';
import { SKILLS, VIEW_H, VIEW_W, levelInfo, sanitizeSkill, skillStats } from '@shared';
import { C, css } from '../art/palette';
import { FRAMES, PLAYER_TEX, paintPlayerPreview } from '../art/sprites';
import { Sfx } from '../audio/sfx';
import { HtmlField } from '../net/HtmlField';
import { session } from '../net/Session';
import { loadProfile, profileLevel, saveProfile, type MatchRecord } from '../profile';
import { iconButton } from '../ui/icons';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiWidth } from '../view';

const LEFT_X = 36;
const LEFT_W = 300;
const RIGHT_X = 356;
const RIGHT_W = 572;
const PREVIEW_SCALE = 0.92;

/**
 * Player identity screen: animated character preview, callsign, skill loadout,
 * lifetime stats and recent match history. Cosmetics live in the inventory.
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
    if (this.scene.isActive(this.from)) this.scene.pause(this.from);

    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.void, 0.92).setInteractive();
    panel(this, 20, 14, 920, 512, C.ink, 0.98);

    label(this, 44, 28, 'PROFILE', {
      size: 24,
      color: C.gold,
      bold: true,
      letterSpacing: 5,
    });
    label(this, 44, 60, 'IDENTITY · STATS · MATCH HISTORY', {
      size: 9,
      color: C.steel,
      letterSpacing: 2,
    });
    iconButton(this, VIEW_W - 44 - 46, 26, 46, 46, 'close', () => this.close(), {
      accent: C.silver,
      iconSize: 20,
    });

    this.drawPreview();
    this.drawIdentity();
    this.drawStats();
    this.drawSkills();
    this.drawHistory();

    this.notice = label(this, RIGHT_X, 496, '', { size: 9, color: C.ember, bold: true });

    this.input.keyboard?.on('keydown-ESC', () => this.close());
    this.input.keyboard?.on('keydown-BACKSPACE', () => this.close());
    this.input.keyboard?.on('keydown-ENTER', () => this.close());
    this.events.on(Phaser.Scenes.Events.RESUME, this.onResume, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, this.onResume, this);
      for (const key of this.previewKeys) this.textures.remove(key);
      this.previewKeys = [];
    });
    Sfx.play('ui_click');
  }

  private onResume(): void {
    const look = loadProfile().look;
    if (look !== this.look) {
      this.look = look;
      this.refreshPreview();
    }
  }

  private drawPreview(): void {
    panel(this, LEFT_X, 92, LEFT_W, 322, C.slate, 0.45);

    const glow = this.add
      .image(LEFT_X + LEFT_W / 2, 236, 'fx_glow')
      .setTint(C.gold)
      .setScale(2.2, 1.6)
      .setAlpha(0.12)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.2, duration: 2000, yoyo: true, repeat: -1 });

    const g = this.add.graphics();
    g.fillStyle(C.void, 0.55);
    g.fillEllipse(LEFT_X + LEFT_W / 2, 356, 176, 34);
    g.fillStyle(C.steel, 0.22);
    g.fillEllipse(LEFT_X + LEFT_W / 2, 352, 156, 26);
    g.lineStyle(1, C.steel, 0.45);
    g.strokeEllipse(LEFT_X + LEFT_W / 2, 352, 156, 26);

    this.previewSprite = this.add
      .image(LEFT_X + LEFT_W / 2, 372, 'shadow')
      .setOrigin(0.5, 1)
      .setScale(PREVIEW_SCALE)
      .setDepth(2);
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

    const info = levelInfo(loadProfile().stats.xp);
    this.level = info.level;
    label(this, LEFT_X + 22, 386, `LEVEL ${info.level}`, {
      size: 16,
      color: C.ice,
      bold: true,
      letterSpacing: 1,
    });
    label(this, LEFT_X + LEFT_W - 22, 389, info.level >= 20 ? 'MAX' : `${info.into} / ${info.need} XP`, {
      size: 9,
      color: C.silver,
      align: 'right',
    }).setOrigin(1, 0);
    const bar = this.add.graphics();
    bar.fillStyle(C.void, 1);
    bar.fillRoundedRect(LEFT_X + 22, 410, LEFT_W - 44, 10, 5);
    bar.fillStyle(C.ice, 0.9);
    bar.fillRoundedRect(LEFT_X + 22, 410, Math.max(6, (LEFT_W - 44) * info.progress), 10, 5);
    bar.lineStyle(1, C.steel, 0.5);
    bar.strokeRoundedRect(LEFT_X + 22.5, 410.5, LEFT_W - 45, 9, 5);

    iconButton(this, LEFT_X, 428, LEFT_W, 48, 'pack', () => this.openInventory(), {
      accent: C.gold,
      label: 'CUSTOMIZE',
      iconSize: 20,
      size: 13,
    });
  }

  private drawIdentity(): void {
    label(this, RIGHT_X, 92, 'CALLSIGN', { size: 9, color: C.steel, letterSpacing: 1 });
    this.nameField = new HtmlField(this, RIGHT_X, 110, 300, 38, {
      maxLength: 12,
      placeholder: 'Your name',
    });
    this.nameField.value = loadProfile().name;
    this.nameField.el.addEventListener('blur', () => this.commitName());

    button(this, RIGHT_X + RIGHT_W - 150, 110, 150, 38, 'SAVE NAME', () => {
      this.commitName();
      this.warn('CALLSIGN SAVED');
    }, C.gold);
  }

  private drawStats(): void {
    label(this, RIGHT_X, 168, 'CAREER', { size: 9, color: C.steel, letterSpacing: 1 });
    panel(this, RIGHT_X, 186, RIGHT_W, 96, C.slate, 0.3);
    const stats = loadProfile().stats;
    const winRate = stats.matches > 0 ? Math.round((stats.wins / stats.matches) * 100) : 0;
    const cells: [string, string][] = [
      ['MATCHES', String(stats.matches)],
      ['WINS', String(stats.wins)],
      ['WIN RATE', stats.matches > 0 ? `${winRate}%` : '—'],
      ['KILLS', String(stats.kills)],
      ['DEATHS', String(stats.deaths)],
      ['BEST FLOOR', stats.bestFloor > 0 ? `F${stats.bestFloor}` : '—'],
    ];
    cells.forEach(([name, value], i) => {
      const x = RIGHT_X + 20 + (i % 3) * 188;
      const y = 198 + Math.floor(i / 3) * 42;
      label(this, x, y, value, { size: 19, color: C.bone, bold: true });
      label(this, x, y + 24, name, { size: 8, color: C.steel, letterSpacing: 1 });
    });
  }

  private drawSkills(): void {
    label(this, RIGHT_X, 292, 'SKILL LOADOUT', { size: 9, color: C.steel, letterSpacing: 1 });
    for (const obj of this.skillObjects) obj.destroy();
    this.skillObjects = [];
    const gap = 8;
    const w = (RIGHT_W - gap) / 2;
    const h = 34;
    SKILLS.forEach((skill, i) => {
      const x = RIGHT_X + (i % 2) * (w + gap);
      const y = 310 + Math.floor(i / 2) * (h + gap);
      const on = i === this.skill;
      const stats = skillStats(i);
      const g = this.add.graphics();
      g.fillStyle(on ? C.ink : C.void, on ? 1 : 0.55);
      g.fillRoundedRect(x, y, w, h, 8);
      g.lineStyle(on ? 2 : 1, on ? C.gold : C.steel, on ? 1 : 0.4);
      g.strokeRoundedRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, 8);
      this.skillObjects.push(g);
      this.skillObjects.push(
        label(this, x + 10, y + 5, skill.name.toUpperCase(), {
          size: 10,
          color: on ? C.gold : C.bone,
          bold: on,
        }),
      );
      this.skillObjects.push(
        label(this, x + 10, y + 19, `SPD ${stats.speed}  ·  HP ${stats.maxHp}`, {
          size: 7,
          color: on ? C.silver : C.steel,
        }),
      );
      const zone = this.add.zone(x, y, w, h).setOrigin(0, 0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.setSkill(i));
      this.skillObjects.push(zone);
    });
  }

  private drawHistory(): void {
    label(this, RIGHT_X, 390, 'RECENT MATCHES', { size: 9, color: C.steel, letterSpacing: 1 });
    panel(this, RIGHT_X, 408, RIGHT_W, 104, C.slate, 0.24);

    const history = loadProfile().history;
    if (history.length === 0) {
      label(this, RIGHT_X + 18, 430, 'NO MATCHES YET', { size: 12, color: C.silver, bold: true });
      label(this, RIGHT_X + 18, 450, 'Play a PvP arena or co-op dungeon to start your record.', {
        size: 9,
        color: C.steel,
      });
      return;
    }

    label(this, RIGHT_X + 16, 416, 'MODE', { size: 7, color: C.steel, letterSpacing: 1 });
    label(this, RIGHT_X + 92, 416, 'RESULT', { size: 7, color: C.steel, letterSpacing: 1 });
    label(this, RIGHT_X + 190, 416, 'K / D', { size: 7, color: C.steel, letterSpacing: 1 });
    label(this, RIGHT_X + 280, 416, 'XP', { size: 7, color: C.steel, letterSpacing: 1 });
    label(this, RIGHT_X + RIGHT_W - 16, 416, 'WHEN', {
      size: 7,
      color: C.steel,
      align: 'right',
      letterSpacing: 1,
    }).setOrigin(1, 0);

    history.slice(0, 4).forEach((record, i) => {
      const y = 432 + i * 19;
      if (i > 0) {
        const line = this.add.graphics();
        line.lineStyle(1, C.steel, 0.16);
        line.lineBetween(RIGHT_X + 14, y - 4, RIGHT_X + RIGHT_W - 14, y - 4);
      }
      label(this, RIGHT_X + 16, y, record.mode === 'pvp' ? 'PVP' : 'CO-OP', {
        size: 9,
        color: record.mode === 'pvp' ? C.ice : C.leaf,
        bold: true,
      });
      label(this, RIGHT_X + 92, y, record.won ? 'WIN' : 'LOSS', {
        size: 9,
        color: record.won ? C.leaf : C.blood,
        bold: true,
      });
      label(this, RIGHT_X + 190, y, `${record.kills} / ${record.deaths}`, { size: 9, color: C.bone });
      label(this, RIGHT_X + 280, y, `+${record.xp}`, { size: 9, color: C.gold });
      label(this, RIGHT_X + RIGHT_W - 16, y, shortDate(record), {
        size: 8,
        color: C.steel,
        align: 'right',
      }).setOrigin(1, 0);
    });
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

  private openInventory(): void {
    if (this.scene.isActive('Inventory')) return;
    this.nameField.el.blur();
    this.commitName();
    Sfx.play('ui_click');
    this.scene.launch('Inventory', { from: 'Profile' });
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
    // A paused scene is not `isActive`, so check for pause explicitly.
    if (this.scene.isPaused(this.from)) this.scene.resume(this.from);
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

function shortDate(record: MatchRecord): string {
  if (record.at <= 0) return '—';
  const d = new Date(record.at);
  const month = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][d.getMonth()];
  return `${month} ${d.getDate()}`;
}
