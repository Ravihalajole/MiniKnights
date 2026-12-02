import Phaser from 'phaser';
import { MAX_PLAYERS_PVP, VIEW_H, VIEW_W, decodeLook, type Mode } from '@shared';
import { C, css } from '../art/palette';
import { Sfx } from '../audio/sfx';
import { loadProfile } from '../profile';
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
import { HtmlField } from '../net/HtmlField';
import { session } from '../net/Session';
import { drawIcon, iconButton, type IconName } from '../ui/icons';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiWidth } from '../view';

const CARD_X = 32;
const CARD_W = 320;
const FORM_X = 372;
const FORM_W = 556;
const BODY_Y = 92;
const BODY_H = 332;
const PAD = 24;

/**
 * Host setup. A live room summary on the left, one short form on the right and
 * a single create button, matching the inventory screen's layout.
 */
export class HostScene extends Phaser.Scene {
  private skill = 0;
  private look = 0;
  private maxPlayers = 6;
  private mode: Mode = 'coop';
  private nameField!: HtmlField;
  private addressField: HtmlField | null = null;
  private needsServer = false;
  private phoneHosting = false;
  private lanLine = '';
  private busy = false;
  private error!: Phaser.GameObjects.Text;
  private summaryObjects: Phaser.GameObjects.GameObject[] = [];
  private modeObjects: Phaser.GameObjects.GameObject[] = [];
  private slotObjects: Phaser.GameObjects.GameObject[] = [];
  private serverObjects: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('Host');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(C.void);
    centerUiCamera(this.cameras.main);
    this.busy = false;
    this.phoneHosting = false;
    this.skill = loadProfile().skill;
    this.look = loadProfile().look;
    this.maxPlayers = 6;
    this.mode = 'coop';
    this.needsServer = needsServerAddress();

    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.void, 0.94).setInteractive();
    panel(this, 20, 14, 920, 512, C.ink, 0.98);

    label(this, 44, 28, 'HOST A ROOM', {
      size: 24,
      color: C.gold,
      bold: true,
      letterSpacing: 5,
    });
    label(this, 44, 60, 'PLAY WITH FRIENDS ON THE SAME WI-FI', {
      size: 9,
      color: C.steel,
      letterSpacing: 2,
    });
    iconButton(this, VIEW_W - 44 - 46, 26, 46, 46, 'close', () => this.back(), {
      accent: C.silver,
      iconSize: 20,
    });

    this.drawSummaryCard();
    this.drawForm();

    this.error = label(this, CARD_X, 438, '', { size: 10, color: C.ember, bold: true }).setWordWrapWidth(
      CARD_W,
    );
    button(this, CARD_X, 476, CARD_W, 44, 'CREATE ROOM', () => void this.createRoom(), C.gold);

    this.input.keyboard?.on('keydown-ESC', () => this.back());
    this.input.keyboard?.on('keydown-ENTER', () => {
      if (document.activeElement === this.nameField.el) return;
      if (this.addressField && document.activeElement === this.addressField.el) return;
      void this.createRoom();
    });

    if (!this.needsServer) void this.fetchLanAddress();
    this.refresh();
    this.cameras.main.fadeIn(180, 11, 14, 20);
    Sfx.play('ui_click');
  }

  // -------------------------------------------------------------------------
  // Layout
  // -------------------------------------------------------------------------

  private drawSummaryCard(): void {
    panel(this, CARD_X, BODY_Y, CARD_W, BODY_H, C.slate, 0.4);
    label(this, CARD_X + 20, BODY_Y + 14, 'YOUR ROOM', {
      size: 9,
      color: C.steel,
      letterSpacing: 2,
    });
  }

  private drawForm(): void {
    panel(this, FORM_X, BODY_Y, FORM_W, BODY_H, C.slate, 0.28);

    label(this, FORM_X + PAD, BODY_Y + 14, 'MODE', {
      size: 9,
      color: C.steel,
      letterSpacing: 2,
    });
    label(this, FORM_X + PAD, BODY_Y + 106, 'PLAYER SLOTS', {
      size: 9,
      color: C.steel,
      letterSpacing: 2,
    });
    label(this, FORM_X + PAD, BODY_Y + 168, 'CALLSIGN', {
      size: 9,
      color: C.steel,
      letterSpacing: 2,
    });

    this.nameField = new HtmlField(this, FORM_X + PAD, BODY_Y + 186, FORM_W - PAD * 2, 34, {
      maxLength: 12,
      placeholder: 'Your name',
    });
    this.nameField.value = loadPlayerName() || defaultName(decodeLook(this.look).skin);

    if (this.needsServer) {
      this.addressField = new HtmlField(this, FORM_X + PAD, BODY_Y + 250, FORM_W - PAD * 2 - 148, 32, {
        maxLength: 40,
        placeholder: '192.168.1.20:8080',
      });
      this.addressField.value = loadHostAddress();
    }
  }

  /** The left card mirrors the current mode, player count and server state. */
  private refresh(): void {
    this.clear(this.summaryObjects);
    this.clear(this.modeObjects);
    this.clear(this.slotObjects);
    this.refreshServerRow();

    const coop = this.mode === 'coop';
    const accent = coop ? C.leaf : C.ember;
    const icon: IconName = coop ? 'user' : 'swords';
    const name = coop ? 'CO-OP DUNGEON' : 'PVP ARENA';

    const glow = this.add
      .image(CARD_X + CARD_W / 2, BODY_Y + 86, 'fx_glow')
      .setTint(accent)
      .setScale(2.0, 1.5)
      .setAlpha(0.12)
      .setBlendMode(Phaser.BlendModes.ADD);
    const glyph = this.add.graphics();
    drawIcon(glyph, icon, CARD_X + CARD_W / 2, BODY_Y + 82, 46, accent);
    const title = label(this, CARD_X + CARD_W / 2, BODY_Y + 118, name, {
      size: 17,
      color: accent,
      bold: true,
      align: 'center',
      letterSpacing: 1,
    }).setOrigin(0.5);
    const sub = label(
      this,
      CARD_X + CARD_W / 2,
      BODY_Y + 144,
      `${this.maxPlayers} PLAYERS · ${coop ? 'TEAM UP' : 'FREE-FOR-ALL'}`,
      { size: 9, color: C.steel, align: 'center', letterSpacing: 1 },
    ).setOrigin(0.5);
    this.summaryObjects.push(glow, glyph, title, sub);

    const divider = this.add.graphics();
    divider.lineStyle(1, C.steel, 0.25);
    divider.lineBetween(CARD_X + 20, BODY_Y + 166, CARD_X + CARD_W - 20, BODY_Y + 166);
    this.summaryObjects.push(divider);

    const serverTitle = this.needsServer ? 'SERVER' : 'ARENA SERVER';
    const serverState = this.needsServer
      ? this.phoneHosting
        ? 'RUNNING ON THIS PHONE'
        : 'START IT WHEN YOU CREATE'
      : 'RUNNING ON THIS DEVICE';
    const serverColor = this.needsServer && !this.phoneHosting ? C.ember : C.leaf;
    this.summaryObjects.push(
      label(this, CARD_X + 20, BODY_Y + 180, serverTitle, {
        size: 8,
        color: C.steel,
        letterSpacing: 1,
      }),
      label(this, CARD_X + 20, BODY_Y + 196, serverState, {
        size: 10,
        color: serverColor,
        bold: true,
      }),
    );
    const addressText = this.needsServer
      ? this.phoneHosting
        ? this.lanLine || 'THIS PHONE'
        : 'TAP CREATE ROOM TO START IT'
      : this.lanLine || 'CHECKING THE WI-FI ADDRESS…';
    this.summaryObjects.push(
      label(this, CARD_X + 20, BODY_Y + 214, addressText, {
        size: 8,
        color: C.steel,
      }).setWordWrapWidth(CARD_W - 40),
    );

    this.summaryObjects.push(
      label(this, CARD_X + 20, BODY_Y + 258, 'THE ROOM CODE AND QR APPEAR IN THE LOBBY', {
        size: 8,
        color: C.steel,
        letterSpacing: 1,
      }).setWordWrapWidth(CARD_W - 40),
    );

    // Mode tiles.
    const tileW = (FORM_W - PAD * 2 - 12) / 2;
    this.modeTile(FORM_X + PAD, BODY_Y + 32, tileW, 60, 'coop', 'CO-OP', 'TEAM UP · FLOORS', 'user', C.leaf);
    this.modeTile(
      FORM_X + PAD + tileW + 12,
      BODY_Y + 32,
      tileW,
      60,
      'pvp',
      'PVP',
      'FIRST TO 5 ROUNDS',
      'swords',
      C.ember,
    );

    // Player slots.
    const gap = 7;
    const slotW = (FORM_W - PAD * 2 - gap * (MAX_PLAYERS_PVP - 2)) / (MAX_PLAYERS_PVP - 1);
    for (let n = 2; n <= MAX_PLAYERS_PVP; n += 1) {
      const x = FORM_X + PAD + (n - 2) * (slotW + gap);
      const on = n === this.maxPlayers;
      const g = this.add.graphics();
      g.fillStyle(on ? C.ink : C.void, on ? 1 : 0.55);
      g.fillStyle(C.gold, on ? 0.2 : 0.05);
      g.fillRoundedRect(x + 1.5, BODY_Y + 125.5, slotW, 30, 8);
      g.lineStyle(on ? 2 : 1.2, on ? C.gold : C.steel, on ? 1 : 0.4);
      g.strokeRoundedRect(x + 0.75, BODY_Y + 124.75, slotW - 1.5, 30 - 1.5, 8);
      const t = label(this, x + slotW / 2, BODY_Y + 140, `${n}`, {
        size: 13,
        color: on ? C.gold : C.silver,
        bold: true,
        align: 'center',
      }).setOrigin(0.5);
      const zone = this.add
        .zone(x, BODY_Y + 124, slotW, 30)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.setSlots(n));
      this.slotObjects.push(g, t, zone);
    }
  }

  private modeTile(
    x: number,
    y: number,
    w: number,
    h: number,
    id: Mode,
    name: string,
    sub: string,
    icon: IconName,
    accent: number,
  ): void {
    const on = this.mode === id;
    const g = this.add.graphics();
    g.fillStyle(on ? C.ink : C.void, on ? 1 : 0.5);
    g.fillStyle(accent, on ? 0.16 : 0.05);
    g.fillRoundedRect(x + 2, y + 2, w - 4, h - 4, 8);
    g.lineStyle(on ? 2 : 1.2, on ? accent : C.steel, on ? 1 : 0.45);
    g.strokeRoundedRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, 10);
    const ig = this.add.graphics();
    drawIcon(ig, icon, x + 32, y + h / 2, 26, on ? accent : C.steel);
    const t = label(this, x + 58, y + 11, name, {
      size: 13,
      color: on ? accent : C.bone,
      bold: true,
      letterSpacing: 1,
    });
    const s = label(this, x + 58, y + 32, sub, {
      size: 8,
      color: on ? C.silver : C.steel,
      letterSpacing: 1,
    });
    const zone = this.add.zone(x, y, w, h).setOrigin(0, 0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => this.setMode(id));
    this.modeObjects.push(g, ig, t, s, zone);
  }

  /** Address field, run-server button and hint. */
  private refreshServerRow(): void {
    this.clear(this.serverObjects);
    const x = FORM_X + PAD;
    const y = BODY_Y + 230;

    if (this.needsServer) {
      this.serverObjects.push(
        label(this, x, y, 'SERVER ADDRESS', { size: 9, color: C.steel, letterSpacing: 2 }),
        label(this, x, y + 58, this.defaultServerHint(), { size: 8, color: C.steel }).setWordWrapWidth(
          FORM_W - PAD * 2,
        ),
      );
      if (phoneHostSupported()) {
        const b = button(
          this,
          FORM_X + FORM_W - PAD - 136,
          y + 20,
          136,
          32,
          this.phoneHosting ? 'SERVER ON' : 'RUN SERVER',
          () => void this.ensurePhoneServer(),
          this.phoneHosting ? C.leaf : C.gold,
        );
        this.serverObjects.push(b.bg, b.text, b.zone);
      }
      return;
    }

    this.serverObjects.push(
      label(this, x, y, 'ARENA SERVER', { size: 9, color: C.steel, letterSpacing: 2 }),
      label(this, x, y + 20, 'THIS PAGE', { size: 11, color: C.leaf, bold: true }),
      label(this, x + 96, y + 21, '·  NO ADDRESS NEEDED', { size: 8, color: C.steel, letterSpacing: 1 }),
    );
  }

  // -------------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------------

  private setMode(mode: Mode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    Sfx.play('ui_click');
    this.refresh();
  }

  private setSlots(n: number): void {
    if (this.maxPlayers === n) return;
    this.maxPlayers = n;
    Sfx.play('ui_click');
    this.refresh();
  }

  private clear(group: Phaser.GameObjects.GameObject[]): void {
    for (const obj of group) obj.destroy();
    group.length = 0;
  }

  private async fetchLanAddress(): Promise<void> {
    try {
      const res = await fetch('/api/net', { cache: 'no-store' });
      const info = (await res.json()) as { port?: number; lan?: string[] };
      const ip = info.lan?.[0];
      this.lanLine = ip ? `LAN ${ip}:${info.port ?? 8080}` : 'LAN ADDRESS UNAVAILABLE';
    } catch {
      this.lanLine = 'LAN ADDRESS UNAVAILABLE';
    }
    if (this.scene.isActive()) this.refresh();
  }

  private defaultServerHint(): string {
    return phoneHostSupported()
      ? 'Leave blank to host on this phone, or type a computer running npm start.'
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
      this.lanLine = guestHint(host.primary, host.port);
      this.setBusy(false, '');
      this.refresh();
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
    this.error.setColor(css(on ? C.silver : C.ember));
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
      this.setBusy(false, 'ENTER A CALLSIGN FIRST');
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
        this.setBusy(false, 'ENTER THE SERVER ADDRESS, E.G. 192.168.1.20:8080');
        Sfx.play('ui_error');
        return;
      }
    } else {
      // Served by the host itself: connect back to this origin.
      applyHostAddress('');
    }
    savePlayerName(name);
    this.setBusy(true, 'Opening the room…');
    try {
      await session.host(name, this.skill, this.maxPlayers, this.mode);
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
