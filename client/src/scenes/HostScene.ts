import Phaser from 'phaser';
import { MAX_PLAYERS_PVP, VIEW_H, VIEW_W, type ClassId, type Mode } from '@shared';
import { C, css } from '../art/palette';
import { Sfx } from '../audio/sfx';
import { loadSettings } from '../settings';
import { defaultName, loadPlayerName, savePlayerName } from '../net/NetClient';
import { ClassPicker } from '../net/ClassPicker';
import { HtmlField } from '../net/HtmlField';
import { session } from '../net/Session';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiLeft, uiWidth } from '../view';

export class HostScene extends Phaser.Scene {
  private classId: ClassId = 'knight';
  private maxPlayers = 6;
  private mode: Mode = 'coop';
  private nameField!: HtmlField;
  private picker!: ClassPicker;
  private countText!: Phaser.GameObjects.Text;
  private error!: Phaser.GameObjects.Text;
  private slotBtns: { n: number; setActive: (on: boolean) => void }[] = [];
  private modeBtns: { setActive: (on: boolean) => void }[] = [];
  private busy = false;

  constructor() {
    super('Host');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(C.void);
    centerUiCamera(this.cameras.main);
    this.busy = false;
    delete window.__MK_HOST__;
    this.classId = loadSettings().classId;
    this.maxPlayers = 6;

    const g = this.add.graphics();
    g.fillStyle(0x10141d, 1);
    g.fillRect(uiLeft(), 0, uiWidth(), VIEW_H);
    for (let y = 0; y < VIEW_H; y += 18) {
      g.fillStyle(C.ink, 0.35);
      g.fillRect(uiLeft(), y, uiWidth(), 1);
    }

    label(this, VIEW_W / 2, 52, 'HOST A LAN GAME', {
      size: 30,
      color: C.gold,
      bold: true,
      align: 'center',
      letterSpacing: 5,
    }).setOrigin(0.5);
    label(this, VIEW_W / 2, 84, 'The phone that runs this page becomes the arena server.', {
      size: 11,
      color: C.silver,
      align: 'center',
    }).setOrigin(0.5);
    const address = label(this, VIEW_W / 2, 100, 'LAN address: checking…', {
      size: 9,
      color: C.steel,
      align: 'center',
    }).setOrigin(0.5);
    void fetch('/api/net', { cache: 'no-store' })
      .then((r) => r.json() as Promise<{ port?: number; lan?: string[] }>)
      .then((info) => {
        const ip = info.lan?.[0];
        address.setText(ip ? `LAN address: ${ip}:${info.port ?? 8080}` : 'LAN address: unavailable — use this page in the phone browser');
      })
      .catch(() => address.setText('LAN address: unavailable — use this page in the phone browser'));

    panel(this, 230, 112, 500, 344, C.ink, 0.9);
    label(this, 262, 130, 'CALLSIGN', { size: 10, color: C.steel, letterSpacing: 2 });
    this.nameField = new HtmlField(this, 262, 148, 436, 36, {
      maxLength: 12,
      placeholder: 'Your name',
    });
    this.nameField.value = loadPlayerName() || defaultName(this.classId);

    label(this, 262, 198, 'CLASS', { size: 10, color: C.steel, letterSpacing: 2 });
    this.picker = new ClassPicker(this, 262, 216, 436, 36, this.classId, (id) => {
      this.classId = id;
      Sfx.play('ui_click');
    });

    label(this, 262, 266, 'MODE', { size: 10, color: C.steel, letterSpacing: 2 });
    const coopBtn = button(this, 262, 284, 212, 32, 'CO-OP DUNGEON', () => this.setMode('coop'), C.leaf);
    const pvpBtn = button(this, 486, 284, 212, 32, 'PVP ARENA', () => this.setMode('pvp'), C.ember);
    this.modeBtns = [coopBtn, pvpBtn];

    label(this, 262, 322, 'PLAYER SLOTS', { size: 10, color: C.steel, letterSpacing: 2 });
    this.countText = label(this, 436, 322, '', { size: 10, color: C.gold });
    this.slotBtns = [];
    for (let n = 2; n <= MAX_PLAYERS_PVP; n++) {
      const x = 262 + (n - 2) * 88;
      const b = button(this, x, 340, 80, 32, `${n}`, () => {
        this.maxPlayers = n;
        Sfx.play('ui_click');
        this.refreshCount();
      }, C.ice);
      this.slotBtns.push({ n, setActive: b.setActive });
    }

    button(this, 262, 382, 436, 40, 'CREATE ROOM', () => void this.createRoom(), C.gold);
    button(this, 262, 430, 436, 26, 'BACK', () => this.back(), C.steel);

    this.error = label(this, 262, 462, '', { size: 11, color: C.blood }).setWordWrapWidth(436);
    label(this, VIEW_W / 2, VIEW_H - 18, 'Guests join from the same Wi-Fi with the 4-letter room code.', {
      size: 10,
      color: C.steel,
      align: 'center',
    }).setOrigin(0.5, 1);

    const kb = this.input.keyboard;
    if (kb) {
      kb.on('keydown-ESC', () => this.back());
      kb.on('keydown-ENTER', () => {
        if (document.activeElement === this.nameField.el) return;
        void this.createRoom();
      });
    }

    this.refreshCount();
    this.cameras.main.fadeIn(200, 11, 14, 20);
  }

  private refreshCount(): void {
    this.countText.setText(`${this.maxPlayers} KNIGHTS · ${this.mode === 'coop' ? 'CO-OP' : 'PVP'}`);
    for (const b of this.slotBtns) b.setActive(b.n === this.maxPlayers);
    this.modeBtns?.[0]?.setActive(this.mode === 'coop');
    this.modeBtns?.[1]?.setActive(this.mode === 'pvp');
  }

  private setMode(mode: Mode): void {
    this.mode = mode;
    Sfx.play('ui_click');
    this.refreshCount();
  }

  private setBusy(on: boolean, text = ''): void {
    this.busy = on;
    this.error.setColor(css(on ? C.silver : C.blood));
    this.error.setText(text);
    if (on) this.nameField.el.blur();
  }

  private async createRoom(): Promise<void> {
    if (this.busy) return;
    const name = this.nameField.value.slice(0, 12);
    if (name.length < 1) {
      this.setBusy(false, 'Enter a callsign first.');
      Sfx.play('ui_error');
      return;
    }
    savePlayerName(name);
    this.setBusy(true, 'Opening the room…');
    try {
      await session.host(name, this.classId, this.maxPlayers, this.mode);
      Sfx.play('ui_confirm');
      this.cameras.main.fadeOut(160, 11, 14, 20);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Lobby'));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn('[MK] host failed', err);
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
