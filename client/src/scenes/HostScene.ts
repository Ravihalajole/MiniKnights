import Phaser from 'phaser';
import { MAX_PLAYERS_PVP, VIEW_H, VIEW_W, type ClassId, type Mode } from '@shared';
import { C, css } from '../art/palette';
import { Sfx } from '../audio/sfx';
import { loadSettings, saveSettings } from '../settings';
import {
  applyHostAddress,
  defaultName,
  loadHostAddress,
  loadPlayerName,
  needsServerAddress,
  savePlayerName,
} from '../net/NetClient';
import { guestHint, isLoopbackAddress, phoneHostAddress } from '../net/phonehost';
import { phoneHostSupported, startPhoneHost } from '../native';
import { ClassPicker } from '../net/ClassPicker';
import { HtmlField } from '../net/HtmlField';
import { session } from '../net/Session';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiLeft, uiWidth } from '../view';

const LEFT = 262;
const WIDTH = 436;

export class HostScene extends Phaser.Scene {
  private classId: ClassId = 'knight';
  private maxPlayers = 6;
  private mode: Mode = 'coop';
  private nameField!: HtmlField;
  private addressField: HtmlField | null = null;
  private serverHint: Phaser.GameObjects.Text | null = null;
  private serverBtn: { text: Phaser.GameObjects.Text; setActive: (on: boolean) => void } | null = null;
  private needsServer = false;
  private phoneHosting = false;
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
    this.classId = loadSettings().classId;
    this.maxPlayers = 6;
    this.needsServer = needsServerAddress();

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

    if (this.needsServer) {
      label(this, VIEW_W / 2, 84, 'Host on this phone, or connect to a computer running npm start.', {
        size: 11,
        color: C.silver,
        align: 'center',
      }).setOrigin(0.5);
    } else {
      label(this, VIEW_W / 2, 84, 'This page is the arena server. Guests join with the room code.', {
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
          address.setText(ip ? `LAN address: ${ip}:${info.port ?? 8080}` : 'LAN address: unavailable');
        })
        .catch(() => address.setText('LAN address: unavailable'));
    }

    // Rows flow from one cursor so the panel fits with or without the server field.
    const panelY = 108;
    const serverRow = this.needsServer ? 62 : 0;
    const yServer = 118;
    const yName = yServer + serverRow;
    const yClass = yName + 56;
    const yMode = yClass + 56;
    const ySlots = yMode + 54;
    const yCreate = ySlots + 54;
    const yBack = yCreate + 48;
    const yErr = yBack + 34;
    panel(this, 230, panelY, 500, yErr + 34 - panelY, C.ink, 0.9);

    if (this.needsServer) {
      label(this, LEFT, yServer, 'SERVER ADDRESS', { size: 10, color: C.steel, letterSpacing: 2 });
      if (phoneHostSupported()) {
        this.serverBtn = button(this, LEFT + WIDTH - 150, yServer - 6, 150, 24, 'RUN SERVER', () => {
          void this.ensurePhoneServer();
        }, C.leaf);
      }
      this.addressField = new HtmlField(this, LEFT, yServer + 18, WIDTH, 28, {
        maxLength: 40,
        placeholder: '192.168.1.20:8080',
      });
      this.addressField.value = loadHostAddress();
      this.serverHint = label(this, LEFT, yServer + 48, this.defaultServerHint(), {
        size: 8,
        color: C.steel,
      }).setWordWrapWidth(WIDTH);
    }

    label(this, LEFT, yName, 'CALLSIGN', { size: 10, color: C.steel, letterSpacing: 2 });
    this.nameField = new HtmlField(this, LEFT, yName + 18, WIDTH, 32, {
      maxLength: 12,
      placeholder: 'Your name',
    });
    this.nameField.value = loadPlayerName() || defaultName(this.classId);

    label(this, LEFT, yClass, 'CLASS', { size: 10, color: C.steel, letterSpacing: 2 });
    this.picker = new ClassPicker(this, LEFT, yClass + 18, WIDTH, 32, this.classId, (id) => {
      this.classId = id;
      Sfx.play('ui_click');
    });

    label(this, LEFT, yMode, 'MODE', { size: 10, color: C.steel, letterSpacing: 2 });
    const coopBtn = button(this, LEFT, yMode + 18, 212, 30, 'CO-OP DUNGEON', () => this.setMode('coop'), C.leaf);
    const pvpBtn = button(this, LEFT + 224, yMode + 18, 212, 30, 'PVP ARENA', () => this.setMode('pvp'), C.ember);
    this.modeBtns = [coopBtn, pvpBtn];

    label(this, LEFT, ySlots, 'PLAYER SLOTS', { size: 10, color: C.steel, letterSpacing: 2 });
    this.countText = label(this, LEFT + 174, ySlots, '', { size: 10, color: C.gold });
    this.slotBtns = [];
    for (let n = 2; n <= MAX_PLAYERS_PVP; n++) {
      const x = LEFT + (n - 2) * 88;
      const b = button(this, x, ySlots + 18, 80, 30, `${n}`, () => {
        this.maxPlayers = n;
        Sfx.play('ui_click');
        this.refreshCount();
      }, C.ice);
      this.slotBtns.push({ n, setActive: b.setActive });
    }

    button(this, LEFT, yCreate, WIDTH, 40, 'CREATE ROOM', () => void this.createRoom(), C.gold);
    button(this, LEFT, yBack, WIDTH, 30, 'BACK', () => this.back(), C.steel);

    this.error = label(this, LEFT, yErr, '', { size: 11, color: C.blood }).setWordWrapWidth(WIDTH);
    label(this, VIEW_W / 2, VIEW_H - 14, 'Guests join from the same Wi-Fi with the 4-letter room code.', {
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

  private defaultServerHint(): string {
    return phoneHostSupported()
      ? 'Leave blank to host on this phone, or run npm start on a computer.'
      : 'Run npm start on that computer. Remembered for next time.';
  }

  /**
   * Boot the authoritative server inside the app, then point this client at it.
   * Reuses an already-running server, so pressing the button twice is harmless.
   */
  private async ensurePhoneServer(): Promise<boolean> {
    if (this.busy) return false;
    this.setBusy(true, 'Starting the arena server on this phone…');
    try {
      const host = await startPhoneHost();
      const address = phoneHostAddress(host.port);
      if (this.addressField) this.addressField.value = address;
      applyHostAddress(address);
      this.phoneHosting = true;
      this.serverBtn?.setActive(true);
      this.serverBtn?.text.setText('SERVER ON');
      this.serverHint?.setText(guestHint(host.primary, host.port));
      this.serverHint?.setColor(css(C.gold));
      this.setBusy(false, '');
      Sfx.play('ui_confirm');
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn('[MK] phone host failed', err);
      this.setBusy(false, message);
      Sfx.play('ui_error');
      return false;
    }
  }

  private setBusy(on: boolean, text = ''): void {
    this.busy = on;
    this.error.setColor(css(on ? C.silver : C.blood));
    this.error.setText(text);
    if (on) {
      this.nameField.el.blur();
      this.addressField?.el.blur();
    }
  }

  private async createRoom(): Promise<void> {
    if (this.busy) return;
    const name = this.nameField.value.slice(0, 12);
    if (name.length < 1) {
      this.setBusy(false, 'Enter a callsign first.');
      Sfx.play('ui_error');
      return;
    }
    if (this.needsServer) {
      const typed = (this.addressField?.value ?? '').trim();
      // Blank or loopback means "host here": boot the embedded server first.
      if ((!typed || isLoopbackAddress(typed)) && !this.phoneHosting) {
        const started = await this.ensurePhoneServer();
        if (!started) return;
      }
      const address = applyHostAddress(this.addressField?.value ?? '');
      if (!address) {
        this.setBusy(false, 'Enter the server address, e.g. 192.168.1.20:8080.');
        Sfx.play('ui_error');
        return;
      }
    } else {
      // Served by the host itself: connect back to this origin.
      applyHostAddress('');
    }
    savePlayerName(name);
    saveSettings({ classId: this.classId });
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

  /** Android back gesture: never trap the player on this screen. */
  handleBack(): boolean {
    this.back();
    return true;
  }
}
