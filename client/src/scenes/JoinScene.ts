import Phaser from 'phaser';
import { VIEW_H, VIEW_W, roomName } from '@shared';
import { C, css } from '../art/palette';
import { paintLookThumb } from '../art/sprites';
import { Sfx } from '../audio/sfx';
import { loadProfile, sanitizeProfileName } from '../profile';
import { session } from '../net/Session';
import {
  discoverySupported,
  listRooms,
  startDiscovery,
  stopDiscovery,
  type RoomListing,
} from '../net/rooms';
import { drawIcon, iconButton } from '../ui/icons';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiWidth } from '../view';

const CARD_X = 32;
const CARD_W = 320;
const FORM_X = 372;
const FORM_W = 556;
const BODY_Y = 92;
const BODY_H = 332;
const ROW_Y = 136;
const ROW_H = 56;
const ROW_GAP = 6;

/**
 * Join setup. One tap on a nearby room joins it. There are no codes, names
 * or server addresses: the host phone advertises itself on the same Wi-Fi.
 */
export class JoinScene extends Phaser.Scene {
  private from = '';
  private skill = 0;
  private name = '';
  private look = 0;
  private busy = false;
  private fetching = false;
  private rooms: RoomListing[] = [];
  private rowObjects: Phaser.GameObjects.GameObject[] = [];
  private sig = '';
  private notice!: Phaser.GameObjects.Text;
  private status!: Phaser.GameObjects.Text;
  private refreshBtn!: { text: Phaser.GameObjects.Text };

  constructor() {
    super('Join');
  }

  create(data: { from?: string } = {}): void {
    this.cameras.main.setBackgroundColor(C.void);
    centerUiCamera(this.cameras.main);
    this.scene.bringToTop();
    this.from = data.from ?? '';
    if (this.from && this.scene.isActive(this.from)) this.scene.pause(this.from);

    this.busy = false;
    this.fetching = false;
    this.rooms = [];
    this.rowObjects = [];
    this.sig = '';
    const profile = loadProfile();
    this.skill = profile.skill;
    this.look = profile.look;
    this.name = sanitizeProfileName(profile.name);

    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.void, 0.94).setInteractive();
    panel(this, 20, 14, 920, 512, C.ink, 0.98);

    label(this, 44, 28, 'JOIN A ROOM', {
      size: 24,
      color: C.ice,
      bold: true,
      letterSpacing: 5,
    });
    label(this, 44, 60, 'PICK A FRIEND’S ROOM ON THIS WI-FI', {
      size: 9,
      color: C.steel,
      letterSpacing: 2,
    });
    iconButton(this, VIEW_W - 44 - 46, 26, 46, 46, 'close', () => this.close(), {
      accent: C.silver,
      iconSize: 20,
    });

    this.drawIdentity();
    panel(this, FORM_X, BODY_Y, FORM_W, BODY_H, C.slate, 0.28);
    label(this, FORM_X + 24, BODY_Y + 14, 'ROOMS NEARBY', {
      size: 9,
      color: C.steel,
      letterSpacing: 2,
    });
    this.status = label(this, FORM_X + FORM_W - 24, BODY_Y + 14, 'SCANNING', {
      size: 8,
      color: C.gold,
      align: 'right',
      letterSpacing: 1,
    }).setOrigin(1, 0);

    this.notice = label(this, FORM_X + 24, 438, '', {
      size: 9,
      color: C.ember,
      bold: true,
    }).setWordWrapWidth(FORM_W - 48);

    this.refreshBtn = button(this, FORM_X, 476, FORM_W, 44, 'REFRESH LIST', () => void this.refresh(true), C.ice);

    this.drawRows();
    if (discoverySupported()) void startDiscovery();
    this.refresh(true);
    this.time.addEvent({ delay: 1800, loop: true, callback: () => void this.refresh() });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => void stopDiscovery());

    this.cameras.main.fadeIn(180, 11, 14, 20);
    Sfx.play('ui_click');
  }

  // -------------------------------------------------------------------------
  // Layout
  // -------------------------------------------------------------------------

  private drawIdentity(): void {
    panel(this, CARD_X, BODY_Y, CARD_W, BODY_H, C.slate, 0.4);
    label(this, CARD_X + 20, BODY_Y + 14, 'YOUR KNIGHT', {
      size: 9,
      color: C.steel,
      letterSpacing: 2,
    });

    const portrait = this.add.graphics();
    portrait.fillStyle(C.void, 0.7);
    portrait.fillCircle(CARD_X + CARD_W / 2, BODY_Y + 104, 66);
    portrait.lineStyle(1.5, C.ice, 0.45);
    portrait.strokeCircle(CARD_X + CARD_W / 2, BODY_Y + 104, 66);
    this.add
      .image(CARD_X + CARD_W / 2, BODY_Y + 110, paintLookThumb(this, this.look))
      .setDisplaySize(108, 108);

    label(this, CARD_X + CARD_W / 2, BODY_Y + 186, this.name || 'KNIGHT', {
      size: 20,
      color: C.bone,
      bold: true,
      align: 'center',
    }).setOrigin(0.5);

    const divider = this.add.graphics();
    divider.lineStyle(1, C.steel, 0.25);
    divider.lineBetween(CARD_X + 20, BODY_Y + 220, CARD_X + CARD_W - 20, BODY_Y + 220);

    label(this, CARD_X + 20, BODY_Y + 236, 'NO CODES', {
      size: 12,
      color: C.leaf,
      bold: true,
      letterSpacing: 1,
    });
    label(this, CARD_X + 20, BODY_Y + 256, 'ROOMS APPEAR HERE WHEN A FRIEND HOSTS.', {
      size: 8,
      color: C.steel,
      letterSpacing: 1,
    }).setWordWrapWidth(CARD_W - 40);
    label(this, CARD_X + 20, BODY_Y + 286, 'TAP A ROOM TO JOIN. THE HOST STARTS THE MATCH.', {
      size: 8,
      color: C.steel,
      letterSpacing: 1,
    }).setWordWrapWidth(CARD_W - 40);
    divider.setDepth(0);
  }

  private drawRows(): void {
    for (const obj of this.rowObjects) obj.destroy();
    this.rowObjects = [];

    if (this.rooms.length === 0) {
      this.rowObjects.push(
        label(this, FORM_X + FORM_W / 2, BODY_Y + 128, 'LOOKING FOR ROOMS…', {
          size: 12,
          color: C.bone,
          bold: true,
          align: 'center',
          letterSpacing: 1,
        }).setOrigin(0.5),
        label(
          this,
          FORM_X + FORM_W / 2,
          BODY_Y + 156,
          'Ask a friend to press HOST on the same Wi-Fi or hotspot.',
          { size: 9, color: C.silver, align: 'center' },
        )
          .setOrigin(0.5)
          .setWordWrapWidth(FORM_W - 80),
      );
      return;
    }

    this.rooms.slice(0, 4).forEach((room, i) => this.drawRow(room, i));
  }

  private drawRow(room: RoomListing, index: number): void {
    const x = FORM_X + 24;
    const y = ROW_Y + index * (ROW_H + ROW_GAP);
    const w = FORM_W - 48;
    const h = ROW_H;
    const accent = room.mode === 'coop' ? C.leaf : C.ember;

    const bg = this.add.graphics();
    bg.fillStyle(C.void, 0.55);
    bg.fillStyle(accent, 0.05);
    bg.fillRoundedRect(x + 1.5, y + 1.5, w - 3, h - 3, 9);
    bg.lineStyle(1.2, C.steel, 0.4);
    bg.strokeRoundedRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, 10);

    const icon = this.add.graphics();
    drawIcon(icon, room.mode === 'coop' ? 'user' : 'swords', x + 30, y + h / 2, 24, accent);

    const title = label(this, x + 56, y + 8, roomName(room.hostName), {
      size: 14,
      color: C.bone,
      bold: true,
    });
    const meta = label(
      this,
      x + 56,
      y + 29,
      `${room.mode === 'coop' ? 'CO-OP' : 'PVP'} · ${room.players} PLAYING`,
      { size: 8, color: accent, letterSpacing: 1 },
    );
    const chevron = this.add.graphics();
    drawIcon(chevron, 'right', x + w - 24, y + h / 2, 16, C.steel);

    const zone = this.add.zone(x, y, w, h).setOrigin(0, 0).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(C.void, 0.55);
      bg.fillStyle(accent, 0.14);
      bg.fillRoundedRect(x + 1.5, y + 1.5, w - 3, h - 3, 9);
      bg.lineStyle(2, accent, 0.9);
      bg.strokeRoundedRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, 10);
      title.setColor(css(accent));
    });
    zone.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(C.void, 0.55);
      bg.fillStyle(accent, 0.05);
      bg.fillRoundedRect(x + 1.5, y + 1.5, w - 3, h - 3, 9);
      bg.lineStyle(1.2, C.steel, 0.4);
      bg.strokeRoundedRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, 10);
      title.setColor(css(C.bone));
    });
    zone.on('pointerdown', () => void this.joinRoom(room));

    this.rowObjects.push(bg, icon, title, meta, chevron, zone);
  }

  // -------------------------------------------------------------------------
  // Rooms
  // -------------------------------------------------------------------------

  private async refresh(force = false): Promise<void> {
    if (!this.scene.isActive() || this.fetching || this.busy) return;
    this.fetching = true;
    try {
      const rooms = await listRooms();
      if (!this.scene.isActive()) return;
      rooms.sort((a, b) => b.players - a.players || a.hostName.localeCompare(b.hostName));
      const sig = rooms
        .map((r) => `${r.code}:${r.host}:${r.port}:${r.players}:${r.mode}`)
        .join('|');
      this.status.setText(rooms.length > 0 ? `${rooms.length} OPEN` : 'SCANNING');
      this.status.setColor(css(rooms.length > 0 ? C.leaf : C.gold));
      if (!force && sig === this.sig) return;
      this.sig = sig;
      this.rooms = rooms;
      this.drawRows();
    } finally {
      this.fetching = false;
    }
  }

  private async joinRoom(room: RoomListing): Promise<void> {
    if (this.busy) return;
    if (!this.name) {
      this.notice.setText('SET A NAME IN YOUR PROFILE FIRST');
      this.notice.setColor(css(C.ember));
      Sfx.play('ui_error');
      return;
    }

    this.busy = true;
    this.refreshBtn.text.setText('JOINING…');
    this.notice.setText(`JOINING ${roomName(room.hostName).toUpperCase()}…`);
    this.notice.setColor(css(C.ice));
    Sfx.play('ui_click');

    const server = room.host ? `${room.host}:${room.port}` : '';
    try {
      await session.join(this.name, this.skill, room.code, server);
      Sfx.play('ui_confirm');
      this.cameras.main.fadeOut(160, 11, 14, 20);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        if (this.from && this.scene.isPaused(this.from)) this.scene.stop(this.from);
        this.scene.start('Lobby');
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn('[MK] join failed', err);
      this.busy = false;
      this.refreshBtn.text.setText('REFRESH LIST');
      this.notice.setText(message);
      this.notice.setColor(css(C.ember));
      Sfx.play('ui_error');
      void this.refresh(true);
    }
  }

  private close(): void {
    if (this.busy) return;
    Sfx.play('ui_click');
    session.leave();
    if (this.from && this.scene.isPaused(this.from)) {
      this.scene.resume(this.from);
      this.scene.stop();
    } else {
      this.scene.start('Menu');
    }
  }

  /** Android back gesture: return to the screen underneath. */
  handleBack(): boolean {
    this.close();
    return true;
  }
}
