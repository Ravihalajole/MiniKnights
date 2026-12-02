import Phaser from 'phaser';
import { VIEW_H, VIEW_W, roomName, type Mode } from '@shared';
import { C } from '../art/palette';
import { Sfx } from '../audio/sfx';
import { loadProfile, sanitizeProfileName } from '../profile';
import { session } from '../net/Session';
import { phoneHostAddress } from '../net/phonehost';
import { phoneHostSupported, startPhoneHost } from '../native';
import { drawIcon, iconButton, type IconButton } from '../ui/icons';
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
 * Host setup. Pick a mode, see the room name and create it. The embedded phone
 * server starts automatically; there are no addresses, codes or slot limits.
 */
export class HostScene extends Phaser.Scene {
  private from = '';
  private skill = 0;
  private name = '';
  private mode: Mode = 'coop';
  private busy = false;
  private hosting = false;
  private error!: Phaser.GameObjects.Text;
  private createBtn!: { text: Phaser.GameObjects.Text };
  private summary: Phaser.GameObjects.GameObject[] = [];
  private coopBtn!: IconButton;
  private pvpBtn!: IconButton;

  constructor() {
    super('Host');
  }

  create(data: { from?: string } = {}): void {
    this.cameras.main.setBackgroundColor(C.void);
    centerUiCamera(this.cameras.main);
    this.scene.bringToTop();
    this.from = data.from ?? '';
    if (this.from && this.scene.isActive(this.from)) this.scene.pause(this.from);

    this.busy = false;
    this.hosting = false;
    this.mode = 'coop';
    const profile = loadProfile();
    this.skill = profile.skill;
    this.name = sanitizeProfileName(profile.name);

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
    iconButton(this, VIEW_W - 44 - 46, 26, 46, 46, 'close', () => this.close(), {
      accent: C.silver,
      iconSize: 20,
    });

    panel(this, CARD_X, BODY_Y, CARD_W, BODY_H, C.slate, 0.4);
    panel(this, FORM_X, BODY_Y, FORM_W, BODY_H, C.slate, 0.28);

    label(this, FORM_X + PAD, BODY_Y + 14, 'MODE', { size: 9, color: C.steel, letterSpacing: 2 });
    const tileW = (FORM_W - PAD * 2 - 12) / 2;
    this.coopBtn = iconButton(this, FORM_X + PAD, BODY_Y + 34, tileW, 88, 'user', () => this.setMode('coop'), {
      accent: C.leaf,
      label: 'CO-OP',
      sub: 'TEAM UP · FLOORS',
      iconSize: 30,
      size: 14,
      active: true,
    });
    this.pvpBtn = iconButton(
      this,
      FORM_X + PAD + tileW + 12,
      BODY_Y + 34,
      tileW,
      88,
      'swords',
      () => this.setMode('pvp'),
      {
        accent: C.ember,
        label: 'PVP',
        sub: 'FREE-FOR-ALL',
        iconSize: 30,
        size: 14,
      },
    );

    label(this, FORM_X + PAD, BODY_Y + 148, 'ROOM NAME', { size: 9, color: C.steel, letterSpacing: 2 });
    label(this, FORM_X + PAD, BODY_Y + 168, roomName(this.name), {
      size: 18,
      color: C.bone,
      bold: true,
    });
    label(this, FORM_X + PAD, BODY_Y + 198, 'FRIENDS ON THE SAME WI-FI WILL SEE IT IN JOIN.', {
      size: 8,
      color: C.steel,
      letterSpacing: 1,
    });
    label(this, FORM_X + PAD, BODY_Y + 222, 'NO CODES · NO ADDRESSES · NO SLOT LIMIT', {
      size: 8,
      color: C.steel,
      letterSpacing: 1,
    });

    this.error = label(this, FORM_X + PAD, BODY_Y + 258, '', {
      size: 9,
      color: C.ember,
      bold: true,
    }).setWordWrapWidth(FORM_W - PAD * 2);

    this.createBtn = button(this, CARD_X, 476, 896, 44, 'CREATE ROOM', () => void this.createRoom(), C.gold);

    this.refreshSummary();
    this.cameras.main.fadeIn(180, 11, 14, 20);
    Sfx.play('ui_click');
  }

  // -------------------------------------------------------------------------
  // Layout
  // -------------------------------------------------------------------------

  private refreshSummary(): void {
    for (const obj of this.summary) obj.destroy();
    this.summary = [];

    const coop = this.mode === 'coop';
    const accent = coop ? C.leaf : C.ember;
    const title = coop ? 'CO-OP DUNGEON' : 'PVP ARENA';
    const icon = coop ? 'user' : 'swords';

    this.summary.push(
      label(this, CARD_X + 20, BODY_Y + 14, 'YOUR ROOM', {
        size: 9,
        color: C.steel,
        letterSpacing: 2,
      }),
      label(this, CARD_X + 20, BODY_Y + 34, roomName(this.name), {
        size: 20,
        color: C.bone,
        bold: true,
      }).setWordWrapWidth(CARD_W - 40),
    );

    const glyph = this.add.graphics();
    drawIcon(glyph, icon, CARD_X + 42, BODY_Y + 112, 34, accent);
    this.summary.push(
      glyph,
      label(this, CARD_X + 74, BODY_Y + 96, title, {
        size: 15,
        color: accent,
        bold: true,
        letterSpacing: 1,
      }),
      label(this, CARD_X + 74, BODY_Y + 118, coop ? 'TEAM UP · FLOORS' : 'FREE-FOR-ALL', {
        size: 8,
        color: C.steel,
        letterSpacing: 1,
      }),
    );

    const divider = this.add.graphics();
    divider.lineStyle(1, C.steel, 0.25);
    divider.lineBetween(CARD_X + 20, BODY_Y + 154, CARD_X + CARD_W - 20, BODY_Y + 154);
    this.summary.push(divider);

    this.summary.push(
      label(this, CARD_X + 20, BODY_Y + 170, 'SERVER', { size: 8, color: C.steel, letterSpacing: 1 }),
      label(this, CARD_X + 20, BODY_Y + 186, this.serverLine(), {
        size: 10,
        color: C.leaf,
        bold: true,
      }),
      label(this, CARD_X + 20, BODY_Y + 212, 'PLAYERS JOIN AS THEY ARRIVE', {
        size: 8,
        color: C.steel,
        letterSpacing: 1,
      }),
      label(this, CARD_X + 20, BODY_Y + 234, 'THE ROOM LIST UPDATES FOR EVERYONE ON THIS WI-FI.', {
        size: 8,
        color: C.steel,
        letterSpacing: 1,
      }).setWordWrapWidth(CARD_W - 40),
    );
  }

  private serverLine(): string {
    if (!phoneHostSupported()) return 'THIS PAGE';
    return this.hosting ? 'RUNNING ON THIS PHONE' : 'STARTS WHEN YOU CREATE';
  }

  private setMode(mode: Mode): void {
    if (this.mode === mode || this.busy) return;
    this.mode = mode;
    this.coopBtn.setActive(mode === 'coop');
    this.pvpBtn.setActive(mode === 'pvp');
    Sfx.play('ui_click');
    this.refreshSummary();
  }

  // -------------------------------------------------------------------------
  // Actions
  // -------------------------------------------------------------------------

  private setBusy(on: boolean, text = ''): void {
    this.busy = on;
    this.error.setText(text);
    this.createBtn.text.setText(on ? 'CREATING…' : 'CREATE ROOM');
  }

  private async createRoom(): Promise<void> {
    if (this.busy) return;
    if (!this.name) {
      this.setBusy(false, 'SET A NAME IN YOUR PROFILE FIRST');
      Sfx.play('ui_error');
      return;
    }

    this.setBusy(true, phoneHostSupported() ? 'Starting the server on this phone…' : 'Opening the room…');
    let server = '';
    if (phoneHostSupported()) {
      try {
        const host = await startPhoneHost();
        server = phoneHostAddress(host.port);
        this.hosting = true;
        this.refreshSummary();
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.warn('[MK] phone host failed', err);
        this.setBusy(false, message);
        Sfx.play('ui_error');
        return;
      }
    }

    this.setBusy(true, 'Opening the room…');
    try {
      await session.host(this.name, this.skill, this.mode, server);
      Sfx.play('ui_confirm');
      this.cameras.main.fadeOut(160, 11, 14, 20);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        if (this.from && this.scene.isPaused(this.from)) this.scene.stop(this.from);
        this.scene.start('Lobby');
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn('[MK] host failed', err);
      this.setBusy(false, message);
      Sfx.play('ui_error');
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

  /** Android back gesture: never trap the player on this screen. */
  handleBack(): boolean {
    this.close();
    return true;
  }
}
