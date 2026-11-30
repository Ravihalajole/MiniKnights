import Phaser from 'phaser';
import { VIEW_H, VIEW_W, isCode, normalizeCode, type ClassId } from '@shared';
import { C, css } from '../art/palette';
import { Sfx } from '../audio/sfx';
import { loadSettings } from '../settings';
import { ClassPicker } from '../net/ClassPicker';
import { HtmlField } from '../net/HtmlField';
import {
  defaultName,
  loadHostAddress,
  loadPlayerName,
  recentHosts,
  saveHostAddress,
  savePlayerName,
} from '../net/NetClient';
import { session } from '../net/Session';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiLeft, uiWidth } from '../view';

function servedByLanHost(): boolean {
  if (!window.location.protocol.startsWith('http')) return false;
  return !['localhost', '127.0.0.1'].includes(window.location.hostname);
}

function normalizeHost(raw: string): string {
  const cleaned = raw.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  if (!cleaned) return '';
  return /:\d+$/.test(cleaned) ? cleaned : `${cleaned}:8080`;
}

export class JoinScene extends Phaser.Scene {
  private classId: ClassId = 'knight';
  private codeField!: HtmlField;
  private nameField!: HtmlField;
  private addressField!: HtmlField;
  private picker!: ClassPicker;
  private error!: Phaser.GameObjects.Text;
  private busy = false;
  private autoCode = '';

  constructor() {
    super('Join');
  }

  create(data: { code?: string } = {}): void {
    this.cameras.main.setBackgroundColor(C.void);
    centerUiCamera(this.cameras.main);
    this.busy = false;
    this.classId = loadSettings().classId;
    const params = new URLSearchParams(window.location.search);
    const fromLink = normalizeCode(data.code ?? params.get('room') ?? '');
    this.autoCode = isCode(fromLink) ? fromLink : '';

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
    label(this, VIEW_W / 2, 84, 'Type the four letters shown on the host screen.', {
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

    label(this, 492, 192, 'HOST ADDRESS (OPTIONAL)', { size: 9, color: C.steel, letterSpacing: 1 });
    this.addressField = new HtmlField(this, 492, 210, 206, 30, {
      maxLength: 40,
      placeholder: '192.168.1.20:8080',
    });
    if (!servedByLanHost()) this.addressField.value = window.__MK_HOST__ ?? loadHostAddress();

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
          Sfx.play('ui_click');
        });
      });
    }
    label(this, VIEW_W / 2, VIEW_H - 18, 'Tip: scanning the host QR code fills the code for you.', {
      size: 10,
      color: C.steel,
      align: 'center',
    }).setOrigin(0.5, 1);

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

    if (this.autoCode) {
      this.time.delayedCall(500, () => {
        if (!this.busy && this.scene.isActive()) void this.join();
      });
    }
    this.cameras.main.fadeIn(200, 11, 14, 20);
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
    const address = normalizeHost(this.addressField.value);
    if (address) window.__MK_HOST__ = address;
    else delete window.__MK_HOST__;
    saveHostAddress(address);
    savePlayerName(name);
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
}
