import Phaser from 'phaser';
import { VIEW_H, VIEW_W, isCode, normalizeCode, type ClassId } from '@shared';
import { C, css } from '../art/palette';
import { Sfx } from '../audio/sfx';
import { loadSettings, saveSettings } from '../settings';
import { ClassPicker } from '../net/ClassPicker';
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
import { normalizeHost } from '../net/address';
import { onJoinTarget, takePendingJoin } from '../net/deepLinks';
import { parseJoinLink, type JoinTarget } from '../net/joinLink';
import { session } from '../net/Session';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiLeft, uiWidth } from '../view';

export class JoinScene extends Phaser.Scene {
  private classId: ClassId = 'knight';
  private codeField!: HtmlField;
  private nameField!: HtmlField;
  private addressField!: HtmlField;
  private picker!: ClassPicker;
  private error!: Phaser.GameObjects.Text;
  private busy = false;
  private autoCode = '';
  private autoHost = '';
  private offJoinLink: (() => void) | null = null;

  constructor() {
    super('Join');
  }

  create(data: { code?: string; host?: string; auto?: boolean } = {}): void {
    this.cameras.main.setBackgroundColor(C.void);
    centerUiCamera(this.cameras.main);
    this.busy = false;
    this.classId = loadSettings().classId;
    const params = new URLSearchParams(window.location.search);
    const queued = data.code || data.host ? null : takePendingJoin();
    const fromLink = normalizeCode(data.code ?? queued?.code ?? params.get('room') ?? '');
    this.autoCode = isCode(fromLink) ? fromLink : '';
    this.autoHost = data.host ?? queued?.host ?? params.get('host') ?? '';
    const auto = Boolean(data.auto || queued || params.has('room'));

    const g = this.add.graphics();
    g.fillStyle(0x10141d, 1);
    g.fillRect(uiLeft(), 0, uiWidth(), VIEW_H);
    for (let y = 0; y < VIEW_H; y += 18) {
      g.fillStyle(C.ink, 0.35);
      g.fillRect(uiLeft(), y, uiWidth(), 1);
    }

    label(this, VIEW_W / 2, 52, 'JOIN A LAN GAME', {
      size: 30,
      color: C.ice,
      bold: true,
      align: 'center',
      letterSpacing: 5,
    }).setOrigin(0.5);
    label(this, VIEW_W / 2, 84, 'Scan the host QR code, or type the four letters below.', {
      size: 11,
      color: C.silver,
      align: 'center',
    }).setOrigin(0.5);

    panel(this, 230, 112, 500, 356, C.ink, 0.9);
    label(this, 262, 130, 'ROOM CODE', { size: 10, color: C.steel, letterSpacing: 2 });
    this.codeField = new HtmlField(this, 262, 148, 210, 58, {
      maxLength: 4,
      upper: true,
      align: 'center',
      placeholder: 'ABCD',
    });
    this.codeField.value = this.autoCode;

    label(this, 492, 130, 'CALLSIGN', { size: 10, color: C.steel, letterSpacing: 2 });
    this.nameField = new HtmlField(this, 492, 148, 206, 36, {
      maxLength: 12,
      placeholder: 'Your name',
    });
    this.nameField.value = loadPlayerName() || defaultName(this.classId);

    const server = needsServerAddress();
    label(this, 492, 192, server ? 'SERVER ADDRESS' : 'HOST (OPTIONAL)', {
      size: 9,
      color: C.steel,
      letterSpacing: 1,
    });
    button(this, 590, 182, 108, 26, 'PASTE LINK', () => void this.pasteLink(), C.ice);
    this.addressField = new HtmlField(this, 492, 210, 206, 30, {
      maxLength: 40,
      placeholder: '192.168.1.20:8080',
    });
    if (server || this.autoHost) {
      this.addressField.value = this.autoHost || window.__MK_HOST__ || loadHostAddress();
    }

    label(this, 262, 226, 'CLASS', { size: 10, color: C.steel, letterSpacing: 2 });
    this.picker = new ClassPicker(this, 262, 244, 436, 36, this.classId, (id) => {
      this.classId = id;
      Sfx.play('ui_click');
    });

    button(this, 262, 304, 436, 46, 'JOIN ROOM', () => void this.join(), C.ice);
    button(this, 262, 360, 436, 34, 'BACK', () => this.back(), C.steel);

    this.error = label(this, 262, 396, '', { size: 10, color: C.blood }).setWordWrapWidth(436);
    const recents = recentHosts();
    if (recents.length > 0) {
      label(this, 262, 436, 'RECENT', { size: 9, color: C.steel, letterSpacing: 1 });
      recents.slice(0, 4).forEach((r, i) => {
        const x = 312 + i * 96;
        const chip = this.add
          .text(x, 436, r.code, {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: css(C.ice),
            backgroundColor: '#151a24',
            padding: { x: 8, y: 3 },
          })
          .setInteractive({ useHandCursor: true });
        chip.on('pointerdown', () => {
          this.codeField.value = r.code;
          if (r.host) this.addressField.value = r.host;
          this.notice(r.host ? `${r.code} · ${r.host}` : r.code, C.silver);
          Sfx.play('ui_click');
        });
      });
    }
    label(this, VIEW_W / 2, VIEW_H - 18, 'Scan the host QR code, tap PASTE LINK, or pick a recent room.', {
      size: 10,
      color: C.steel,
      align: 'center',
    }).setOrigin(0.5, 1);

    this.offJoinLink = onJoinTarget((target) => {
      if (!this.scene.isActive() || this.busy) return;
      takePendingJoin();
      this.applyJoinTarget(target, true);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.offJoinLink?.();
      this.offJoinLink = null;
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

    if (this.autoCode && auto) {
      this.time.delayedCall(500, () => {
        if (!this.busy && this.scene.isActive()) void this.join();
      });
    }
    this.cameras.main.fadeIn(200, 11, 14, 20);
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
    if (target.host) this.addressField.value = target.host;
    this.notice(`JOINING ${target.code}…`, C.ice);
    Sfx.play('ui_click');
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
      this.notice(`ROOM ${code} FILLED — TAP JOIN`, C.silver);
      Sfx.play('ui_click');
      return;
    }
    const host = normalizeHost(text);
    if (host) {
      this.addressField.value = host;
      this.notice(`ADDRESS ${host} FILLED`, C.silver);
      Sfx.play('ui_click');
      return;
    }
    this.notice('NO JOIN LINK OR ROOM CODE IN THE CLIPBOARD', C.blood);
    Sfx.play('ui_error');
  }

  private setBusy(on: boolean, text = ''): void {
    this.busy = on;
    this.error.setColor(css(on ? C.silver : C.blood));
    this.error.setText(text);
    if (on) {
      this.codeField.el.blur();
      this.nameField.el.blur();
      this.addressField.el.blur();
    }
  }

  private async join(): Promise<void> {
    if (this.busy) return;
    const code = normalizeCode(this.codeField.value);
    if (!isCode(code)) {
      this.setBusy(false, 'A room code is four letters, like ABCD.');
      Sfx.play('ui_error');
      return;
    }
    const name = this.nameField.value.slice(0, 12);
    if (name.length < 1) {
      this.setBusy(false, 'Enter a callsign first.');
      Sfx.play('ui_error');
      return;
    }
    this.codeField.value = code;
    const address = applyHostAddress(this.addressField.value);
    if (needsServerAddress() && !address) {
      this.setBusy(false, 'Enter the server address, e.g. 192.168.1.20:8080.');
      Sfx.play('ui_error');
      return;
    }
    savePlayerName(name);
    saveSettings({ classId: this.classId });
    this.setBusy(true, 'Knocking on the door…');
    try {
      await session.join(name, this.classId, code);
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
