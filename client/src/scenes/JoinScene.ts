import Phaser from 'phaser';
import { VIEW_H, VIEW_W, decodeLook, getSkin, isCode, normalizeCode } from '@shared';
import { C, css } from '../art/palette';
import { Sfx } from '../audio/sfx';
import { HtmlField } from '../net/HtmlField';
import {
  applyHostAddress,
  defaultName,
  loadHostAddress,
  loadPlayerName,
  needsServerAddress,
  recentHosts,
  savePlayerName,
} from '../net/NetClient';
import { loadProfile } from '../profile';
import { normalizeHost } from '../net/address';
import { onJoinTarget, takePendingJoin } from '../net/deepLinks';
import {
  discoveredRooms,
  discoverySupported,
  startDiscovery,
  stopDiscovery,
  type DiscoveredRoom,
} from '../net/discovery';
import { parseJoinLink, type JoinTarget } from '../net/joinLink';
import { session } from '../net/Session';
import { iconButton } from '../ui/icons';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiWidth } from '../view';

const CARD_X = 32;
const CARD_W = 320;
const FORM_X = 372;
const FORM_W = 556;
const BODY_Y = 92;
const BODY_H = 332;
const PAD = 24;
const ROW_X = FORM_X + PAD;
const ROW_W = FORM_W - PAD * 2;

/**
 * Join setup. One big room-code field on the left, callsign and nearby rooms on
 * the right, and a single join button. Tapping a room only fills the form so
 * the player always confirms the join themselves.
 */
export class JoinScene extends Phaser.Scene {
  private skill = 0;
  private look = 0;
  private codeField!: HtmlField;
  private nameField!: HtmlField;
  private addressField: HtmlField | null = null;
  private error!: Phaser.GameObjects.Text;
  private busy = false;
  private autoCode = '';
  private autoHost = '';
  private showServer = false;
  private offJoinLink: (() => void) | null = null;
  private roomRows: Phaser.GameObjects.GameObject[] = [];
  private recentObjects: Phaser.GameObjects.GameObject[] = [];
  private roomStatus!: Phaser.GameObjects.Text;
  private roomSig = '';
  private lastRooms: DiscoveredRoom[] = [];
  private selectedCode = '';
  private discoveryReady = false;
  private discoveryFailed = false;
  private roomsBusy = false;

  constructor() {
    super('Join');
  }

  create(data: { code?: string; host?: string; auto?: boolean } = {}): void {
    this.cameras.main.setBackgroundColor(C.void);
    centerUiCamera(this.cameras.main);
    this.busy = false;
    this.roomRows = [];
    this.recentObjects = [];
    this.lastRooms = [];
    this.selectedCode = '';
    this.roomSig = '';
    this.discoveryReady = false;
    this.discoveryFailed = false;
    this.roomsBusy = false;
    this.skill = loadProfile().skill;
    this.look = loadProfile().look;

    const params = new URLSearchParams(window.location.search);
    const queued = data.code || data.host ? null : takePendingJoin();
    const fromLink = normalizeCode(data.code ?? queued?.code ?? params.get('room') ?? '');
    this.autoCode = isCode(fromLink) ? fromLink : '';
    this.autoHost = data.host ?? queued?.host ?? params.get('host') ?? '';
    const auto = Boolean(data.auto || queued || params.has('room'));
    this.showServer = needsServerAddress() || this.autoHost !== '';

    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.void, 0.94).setInteractive();
    panel(this, 20, 14, 920, 512, C.ink, 0.98);

    label(this, 44, 28, 'JOIN A ROOM', {
      size: 24,
      color: C.ice,
      bold: true,
      letterSpacing: 5,
    });
    label(this, 44, 60, 'ENTER THE FOUR-LETTER CODE FROM THE HOST', {
      size: 9,
      color: C.steel,
      letterSpacing: 2,
    });
    iconButton(this, VIEW_W - 44 - 46, 26, 46, 46, 'close', () => this.back(), {
      accent: C.silver,
      iconSize: 20,
    });

    this.drawCodeCard();
    this.drawForm();
    this.drawRecents();

    this.error = label(this, CARD_X, 438, '', { size: 10, color: C.ember, bold: true }).setWordWrapWidth(
      CARD_W,
    );
    button(this, CARD_X, 476, CARD_W, 44, 'JOIN ROOM', () => void this.join(), C.ice);

    this.offJoinLink = onJoinTarget((target) => {
      if (!this.scene.isActive() || this.busy) return;
      takePendingJoin();
      this.applyJoinTarget(target, true);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.offJoinLink?.();
      this.offJoinLink = null;
      void stopDiscovery();
    });

    const kb = this.input.keyboard;
    if (kb) {
      kb.on('keydown-ESC', () => this.back());
      kb.on('keydown-ENTER', () => {
        if (document.activeElement === this.codeField.el || document.activeElement === this.nameField.el) {
          (document.activeElement as HTMLElement).blur();
          return;
        }
        void this.join();
      });
    }

    this.buildRoomBrowser();
    if (this.autoCode && auto) {
      this.time.delayedCall(500, () => {
        if (!this.busy && this.scene.isActive()) void this.join();
      });
    }
    this.cameras.main.fadeIn(180, 11, 14, 20);
    Sfx.play('ui_click');
  }

  // -------------------------------------------------------------------------
  // Layout
  // -------------------------------------------------------------------------

  private drawCodeCard(): void {
    panel(this, CARD_X, BODY_Y, CARD_W, BODY_H, C.slate, 0.4);
    label(this, CARD_X + CARD_W / 2, BODY_Y + 16, 'ROOM CODE', {
      size: 9,
      color: C.steel,
      align: 'center',
      letterSpacing: 2,
    }).setOrigin(0.5);

    this.codeField = new HtmlField(this, CARD_X + 20, BODY_Y + 38, CARD_W - 40, 80, {
      maxLength: 4,
      upper: true,
      align: 'center',
      placeholder: 'ABCD',
    });
    this.codeField.value = this.autoCode;

    label(this, CARD_X + CARD_W / 2, BODY_Y + 126, 'FOUR LETTERS · ASK THE HOST', {
      size: 8,
      color: C.steel,
      align: 'center',
      letterSpacing: 1,
    }).setOrigin(0.5);

    button(this, CARD_X + 20, BODY_Y + 148, CARD_W - 40, 32, 'PASTE JOIN LINK', () => void this.pasteLink(), C.ice);

    label(this, CARD_X + 20, BODY_Y + 194, 'RECENT', { size: 8, color: C.steel, letterSpacing: 1 });

    const look = getSkin(decodeLook(this.look).skin);
    label(this, CARD_X + 20, BODY_Y + 252, `LOOK · ${look.name.toUpperCase()}`, {
      size: 9,
      color: C.gold,
      letterSpacing: 1,
    });
    label(this, CARD_X + 20, BODY_Y + 268, 'CHANGE IT IN THE INVENTORY', {
      size: 8,
      color: C.steel,
      letterSpacing: 1,
    });
  }

  private drawForm(): void {
    panel(this, FORM_X, BODY_Y, FORM_W, BODY_H, C.slate, 0.28);

    label(this, ROW_X, BODY_Y + 14, 'CALLSIGN', { size: 9, color: C.steel, letterSpacing: 2 });
    this.nameField = new HtmlField(this, ROW_X, BODY_Y + 32, ROW_W, 34, {
      maxLength: 12,
      placeholder: 'Your name',
    });
    this.nameField.value = loadPlayerName() || defaultName(decodeLook(this.look).skin);

    if (this.showServer) {
      label(this, ROW_X, BODY_Y + 78, 'SERVER ADDRESS', {
        size: 9,
        color: C.steel,
        letterSpacing: 2,
      });
      this.addressField = new HtmlField(this, ROW_X, BODY_Y + 96, ROW_W, 32, {
        maxLength: 40,
        placeholder: '192.168.1.20:8080',
      });
      this.addressField.value = this.autoHost || window.__MK_HOST__ || loadHostAddress();
      label(this, ROW_X, BODY_Y + 132, 'ASK THE HOST IF YOU ARE NOT ON THE SAME PAGE', {
        size: 8,
        color: C.steel,
        letterSpacing: 1,
      });
    } else {
      label(this, ROW_X, BODY_Y + 78, 'ARENA SERVER', { size: 9, color: C.steel, letterSpacing: 2 });
      label(this, ROW_X, BODY_Y + 96, 'THIS PAGE', { size: 11, color: C.leaf, bold: true });
      label(this, ROW_X + 92, BODY_Y + 97, '·  NO ADDRESS NEEDED', { size: 8, color: C.steel, letterSpacing: 1 });
    }
  }

  private drawRecents(): void {
    for (const obj of this.recentObjects) obj.destroy();
    this.recentObjects = [];
    const recents = recentHosts().slice(0, 4);
    if (recents.length === 0) {
      this.recentObjects.push(
        label(this, CARD_X + 20, BODY_Y + 212, 'NO RECENT ROOMS', { size: 8, color: C.steel }),
      );
      return;
    }
    const gap = 6;
    const w = (CARD_W - 40 - gap * (recents.length - 1)) / recents.length;
    recents.forEach((r, i) => {
      const x = CARD_X + 20 + i * (w + gap);
      const y = BODY_Y + 210;
      const on = r.code === this.selectedCode;
      const g = this.add.graphics();
      g.fillStyle(on ? C.ink : C.void, on ? 1 : 0.55);
      g.fillStyle(C.ice, on ? 0.18 : 0.05);
      g.fillRoundedRect(x + 1.5, y + 1.5, w, 26, 7);
      g.lineStyle(on ? 1.8 : 1, on ? C.ice : C.steel, on ? 1 : 0.4);
      g.strokeRoundedRect(x + 0.5, y + 0.5, w - 1, 25, 7);
      const t = label(this, x + w / 2, y + 13, r.code, {
        size: 10,
        color: on ? C.ice : C.silver,
        bold: true,
        align: 'center',
        letterSpacing: 1,
      }).setOrigin(0.5);
      const zone = this.add
        .zone(x, y, w, 26)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.pickRoom(r.code, r.host));
      this.recentObjects.push(g, t, zone);
    });
  }

  // -------------------------------------------------------------------------
  // Room browser
  // -------------------------------------------------------------------------

  private buildRoomBrowser(): void {
    label(this, ROW_X, BODY_Y + 154, 'ROOMS NEARBY', { size: 9, color: C.steel, letterSpacing: 2 });
    const supported = discoverySupported();
    this.roomStatus = label(this, FORM_X + FORM_W - PAD, BODY_Y + 154, supported ? 'SCANNING' : 'APP ONLY', {
      size: 8,
      color: supported ? C.gold : C.steel,
      align: 'right',
      letterSpacing: 1,
    }).setOrigin(1, 0);

    if (!supported) {
      this.drawRoomRows(
        [],
        'THE ROOM LIST IS IN THE ANDROID APP',
        'Use the code above, or tap PASTE JOIN LINK.',
      );
      return;
    }

    void startDiscovery().then((ok) => {
      this.discoveryReady = ok;
      this.discoveryFailed = !ok;
      if (!this.scene.isActive()) return;
      if (ok) return;
      this.roomStatus.setText('OFF').setColor(css(C.blood));
      this.drawRoomRows(
        [],
        'ROOM LIST UNAVAILABLE',
        'Use the code above, or tap PASTE JOIN LINK.',
      );
    });
    this.time.addEvent({ delay: 1000, loop: true, callback: () => void this.refreshRooms() });
    void this.refreshRooms();
  }

  private async refreshRooms(): Promise<void> {
    if (!this.scene.isActive() || this.roomsBusy || this.discoveryFailed) return;
    this.roomsBusy = true;
    try {
      const rooms = await discoveredRooms();
      if (!this.scene.isActive() || this.discoveryFailed) return;
      if (!this.discoveryReady && rooms.length === 0) return;
      const sorted = rooms
        .slice()
        .sort((a, b) => b.players - a.players || a.code.localeCompare(b.code));
      this.roomStatus.setText(sorted.length > 0 ? `${sorted.length} OPEN` : 'SCANNING');
      this.roomStatus.setColor(css(sorted.length > 0 ? C.leaf : C.gold));
      const sig = sorted
        .map((r) => `${r.code}:${r.host}:${r.port}:${r.players}:${r.mode}`)
        .join('|');
      if (sig === this.roomSig) return;
      this.roomSig = sig;
      this.lastRooms = sorted;
      this.drawRoomRows(sorted);
    } finally {
      this.roomsBusy = false;
    }
  }

  private drawRoomRows(rooms: DiscoveredRoom[], emptyTitle = '', emptyBody = ''): void {
    for (const obj of this.roomRows) obj.destroy();
    this.roomRows = [];
    if (rooms.length === 0) {
      this.roomRows.push(
        label(this, ROW_X + ROW_W / 2, BODY_Y + 210, emptyTitle || 'LOOKING FOR ROOMS…', {
          size: 10,
          color: C.bone,
          align: 'center',
          bold: true,
        })
          .setOrigin(0.5)
          .setWordWrapWidth(ROW_W - 20),
        label(this, ROW_X + ROW_W / 2, BODY_Y + 238, emptyBody || 'Same Wi-Fi or hotspot. Ask the host to create a room.', {
          size: 8,
          color: C.silver,
          align: 'center',
        })
          .setOrigin(0.5)
          .setWordWrapWidth(ROW_W - 40),
      );
      return;
    }
    rooms.slice(0, 3).forEach((room, i) => this.drawRoomRow(room, i));
    if (rooms.length > 3) {
      this.roomRows.push(
        label(this, ROW_X + ROW_W / 2, BODY_Y + 316, `+${rooms.length - 3} MORE`, {
          size: 8,
          color: C.steel,
          align: 'center',
          letterSpacing: 1,
        }).setOrigin(0.5),
      );
    }
  }

  private drawRoomRow(room: DiscoveredRoom, index: number): void {
    const x = ROW_X;
    const y = BODY_Y + 176 + index * 46;
    const w = ROW_W;
    const h = 42;
    const accent = room.mode === 'coop' ? C.leaf : C.ember;
    const on = room.code === this.selectedCode;
    const bg = this.add.graphics();
    bg.fillStyle(on ? C.ink : C.void, on ? 1 : 0.55);
    bg.fillStyle(accent, on ? 0.16 : 0.05);
    bg.fillRoundedRect(x + 1.5, y + 1.5, w - 3, h - 3, 8);
    bg.lineStyle(on ? 2 : 1.2, on ? accent : C.steel, on ? 1 : 0.4);
    bg.strokeRoundedRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, 9);

    const code = label(this, x + 12, y + 5, room.code, {
      size: 16,
      color: on ? accent : C.bone,
      bold: true,
      letterSpacing: 2,
    });
    const mode = label(this, x + 100, y + 8, room.mode === 'coop' ? 'CO-OP' : 'PVP', {
      size: 8,
      color: accent,
      bold: true,
      letterSpacing: 1,
    });
    const count = label(this, x + w - 12, y + 7, `${room.players}/${room.maxPlayers}`, {
      size: 9,
      color: room.players >= room.maxPlayers ? C.blood : C.leaf,
      align: 'right',
    }).setOrigin(1, 0);
    const name = (room.hostName || 'KNIGHT').slice(0, 12);
    const meta = label(this, x + 12, y + 25, `HOST · ${name}`, {
      size: 8,
      color: C.silver,
    });
    const zone = this.add.zone(x, y, w, h).setOrigin(0, 0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => this.pickRoom(room.code, `${room.host}:${room.port}`));
    this.roomRows.push(bg, code, mode, count, meta, zone);
  }

  // -------------------------------------------------------------------------
  // Actions
  // -------------------------------------------------------------------------

  /** Fill the form from a recent room or the nearby list; never join silently. */
  private pickRoom(code: string, host: string): void {
    if (this.busy) return;
    this.codeField.value = code;
    this.autoCode = code;
    if (host) {
      this.autoHost = host;
      if (this.addressField) this.addressField.value = host;
      else applyHostAddress(host);
    }
    this.selectedCode = code;
    this.notice(`ROOM ${code} SELECTED — TAP JOIN`, C.ice);
    Sfx.play('ui_click');
    this.drawRecents();
    if (this.lastRooms.length > 0) this.drawRoomRows(this.lastRooms);
  }

  private notice(text: string, color: number): void {
    this.error.setColor(css(color));
    this.error.setText(text);
  }

  /** A QR/deep link can arrive while this screen is already open. */
  private applyJoinTarget(target: JoinTarget, auto: boolean): void {
    if (!this.scene.isActive() || this.busy) return;
    this.autoCode = target.code;
    this.autoHost = target.host;
    this.codeField.value = target.code;
    if (target.host) {
      if (this.addressField) this.addressField.value = target.host;
      else applyHostAddress(target.host);
    }
    this.selectedCode = target.code;
    this.notice(`JOINING ${target.code}…`, C.ice);
    Sfx.play('ui_click');
    this.drawRecents();
    if (!auto) return;
    this.time.delayedCall(200, () => {
      if (!this.busy && this.scene.isActive()) void this.join();
    });
  }

  /** Paste a join link, address or room code from a chat message. */
  private async pasteLink(): Promise<void> {
    if (this.busy) return;
    let text = '';
    try {
      text = await navigator.clipboard.readText();
    } catch (err) {
      console.warn('[MK] clipboard read blocked', err);
      this.notice('CLIPBOARD BLOCKED — TYPE THE ROOM CODE', C.blood);
      Sfx.play('ui_error');
      return;
    }
    const target = parseJoinLink(text);
    if (target) {
      this.applyJoinTarget(target, true);
      return;
    }
    const code = normalizeCode(text);
    if (isCode(code)) {
      this.codeField.value = code;
      this.autoCode = code;
      this.selectedCode = code;
      this.notice(`ROOM ${code} FILLED — TAP JOIN`, C.silver);
      Sfx.play('ui_click');
      this.drawRecents();
      return;
    }
    const host = normalizeHost(text);
    if (host) {
      this.autoHost = host;
      if (this.addressField) this.addressField.value = host;
      else applyHostAddress(host);
      this.notice(`ADDRESS ${host} FILLED`, C.silver);
      Sfx.play('ui_click');
      return;
    }
    this.notice('NO JOIN LINK OR ROOM CODE IN THE CLIPBOARD', C.blood);
    Sfx.play('ui_error');
  }

  private setBusy(on: boolean, text = ''): void {
    this.busy = on;
    this.error.setColor(css(on ? C.silver : C.ember));
    this.error.setText(text);
    if (on) {
      this.codeField.el.blur();
      this.nameField.el.blur();
      this.addressField?.el.blur();
    }
  }

  private async join(): Promise<void> {
    if (this.busy) return;
    const code = normalizeCode(this.codeField.value);
    if (!isCode(code)) {
      this.setBusy(false, 'A ROOM CODE IS FOUR LETTERS, LIKE ABCD');
      Sfx.play('ui_error');
      return;
    }
    const name = this.nameField.value.slice(0, 12);
    if (name.length < 1) {
      this.setBusy(false, 'ENTER A CALLSIGN FIRST');
      Sfx.play('ui_error');
      return;
    }
    this.codeField.value = code;
    const typed = this.addressField ? this.addressField.value : this.autoHost;
    const address = applyHostAddress(typed);
    if (needsServerAddress() && !address) {
      this.setBusy(false, 'ENTER THE SERVER ADDRESS, E.G. 192.168.1.20:8080');
      Sfx.play('ui_error');
      return;
    }
    savePlayerName(name);
    this.setBusy(true, 'Knocking on the door…');
    try {
      await session.join(name, this.skill, code);
      Sfx.play('ui_confirm');
      this.cameras.main.fadeOut(160, 11, 14, 20);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Lobby'));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn('[MK] join failed', err);
      this.setBusy(false, message);
      Sfx.play('ui_error');
    }
  }

  private back(): void {
    if (this.busy) return;
    Sfx.play('ui_click');
    session.leave();
    this.scene.start('Menu');
  }

  /** Android back gesture: return to the menu without leaving the app. */
  handleBack(): boolean {
    this.back();
    return true;
  }
}
