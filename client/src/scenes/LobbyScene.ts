import Phaser from 'phaser';
import {
  ARENA_IDS,
  ARENA_NAMES,
  CLASSES,
  VIEW_H,
  VIEW_W,
  errorText,
  isArenaId,
  type ClassId,
  type LobbyPlayer,
  type S2C,
} from '@shared';
import { C, css } from '../art/palette';
import { PLAYER_UI_SCALE, ensurePlayerLook, playerKey } from '../art/sprites';
import { Sfx } from '../audio/sfx';
import { drawQr } from '../net/QrView';
import { onJoinTarget, takePendingJoin } from '../net/deepLinks';
import { joinLink, type JoinTarget } from '../net/joinLink';
import { isLoopbackAddress } from '../net/phonehost';
import { session } from '../net/Session';
import { saveSettings } from '../settings';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiLeft, uiWidth } from '../view';

const ROW_H = 38;
const LIST_Y = 148;

export class LobbyScene extends Phaser.Scene {
  private off: (() => void) | null = null;
  private offStatus: (() => void) | null = null;
  private offJoinLink: (() => void) | null = null;
  private list!: Phaser.GameObjects.Container;
  private codeText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private scanLabel!: Phaser.GameObjects.Text;
  private copyBtn: { text: Phaser.GameObjects.Text } | null = null;
  private phoneShare = false;
  private phoneLink = false;
  private readyBtn!: { text: Phaser.GameObjects.Text; setActive: (on: boolean) => void };
  private startBtn!: { text: Phaser.GameObjects.Text; setActive: (on: boolean) => void };
  private shareText!: Phaser.GameObjects.Text;
  private qr: Phaser.GameObjects.Image | null = null;
  private shareUrl = '';
  private leaving = false;
  private starting = false;
  private noticeUntil = 0;
  private mode = 'pvp';
  private classPickerRow: Phaser.GameObjects.GameObject[] = [];
  private arenaRow: Phaser.GameObjects.GameObject[] = [];
  private arenaKey = '';

  constructor() {
    super('Lobby');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(C.void);
    centerUiCamera(this.cameras.main);
    this.leaving = false;
    this.starting = false;
    const net = session.net;
    if (!net.room) {
      console.warn('[MK] lobby opened without a room');
      this.scene.start('Menu');
      return;
    }
    this.mode = net.room.mode;

    const g = this.add.graphics();
    g.fillStyle(0x10141d, 1);
    g.fillRect(uiLeft(), 0, uiWidth(), VIEW_H);
    for (let y = 0; y < VIEW_H; y += 18) {
      g.fillStyle(C.ink, 0.35);
      g.fillRect(uiLeft(), y, uiWidth(), 1);
    }
    g.fillStyle(C.void, 0.5);
    g.fillRect(uiLeft(), 0, uiWidth(), 96);

    label(this, 24, 18, '‹ LEAVE', { size: 11, color: C.silver })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.leave());
    label(this, VIEW_W / 2, 30, 'LAN LOBBY', {
      size: 20,
      color: C.gold,
      bold: true,
      align: 'center',
      letterSpacing: 6,
    }).setOrigin(0.5);
    this.codeText = label(this, VIEW_W / 2, 58, '----', {
      size: 30,
      color: C.bone,
      bold: true,
      align: 'center',
      letterSpacing: 12,
    }).setOrigin(0.5);
    this.hintText = label(this, VIEW_W / 2, 82, '', {
      size: 9,
      color: C.steel,
      align: 'center',
    }).setOrigin(0.5);

    panel(this, 24, 110, 264, 360, C.ink, 0.86);
    this.scanLabel = label(this, 40, 122, 'SCAN TO JOIN', { size: 10, color: C.steel, letterSpacing: 2 });
    this.shareText = label(this, 156, 366, 'building link…', {
      size: 9,
      color: C.silver,
      align: 'center',
    })
      .setOrigin(0.5, 0)
      .setWordWrapWidth(236);
    this.copyBtn = button(this, 40, 404, 232, 28, 'COPY LINK', () => void this.copyLink(), C.ice);
    label(this, 40, 438, 'ARENA VOTE · PVP', { size: 9, color: C.steel, letterSpacing: 1 });

    panel(this, 304, 110, 632, 360, C.ink, 0.86);
    label(this, 320, 122, 'KNIGHTS', { size: 10, color: C.steel, letterSpacing: 2 });
    this.statusText = label(this, 920, 122, '', { size: 9, color: C.leaf, align: 'right' }).setOrigin(1, 0);
    this.list = this.add.container(0, 0);

    button(this, uiWidth() - 190, 12, 160, 28, 'PROFILE', () => this.openProfile(), C.gold);

    this.readyBtn = button(this, 304, 486, 196, 40, 'READY', () => this.toggleReady(), C.leaf);
    this.startBtn = button(this, 516, 486, 196, 40, 'START MATCH', () => this.startMatch(), C.gold);
    button(this, 724, 486, 212, 40, 'LEAVE ROOM', () => this.leave(), C.steel);

    this.off = net.onMessage((msg) => this.onMessage(msg));
    this.offStatus = net.onStatus((status) => this.onStatus(status));
    this.offJoinLink = onJoinTarget(() => this.consumeJoinLink());
    this.events.on(Phaser.Scenes.Events.RESUME, this.consumeJoinLink, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.off?.();
      this.offStatus?.();
      this.offJoinLink?.();
      this.events.off(Phaser.Scenes.Events.RESUME, this.consumeJoinLink, this);
      this.qr?.destroy();
    });

    this.refresh();
    void this.loadShare(net.room.code);
    this.cameras.main.fadeIn(200, 11, 14, 20);
  }

  private onMessage(msg: S2C): void {
    if (this.leaving) return;
    if (msg.t === 'room') {
      if (msg.room.state === 'playing') {
        this.beginMatch();
        return;
      }
      this.mode = msg.room.mode;
      this.refresh();
    } else if (msg.t === 'start') {
      this.beginMatch();
    } else if (msg.t === 'kick') {
      this.leaving = true;
      this.setNotice('REMOVED', C.blood, 4000);
      this.hintText.setText(msg.reason);
      Sfx.play('ui_error');
      this.time.delayedCall(1400, () => this.scene.start('Menu'));
    } else if (msg.t === 'err') {
      this.setNotice(errorText(msg.code), C.blood, 3200);
      Sfx.play('ui_error');
    }
  }

  private onStatus(status: string): void {
    if (status === 'reconnecting') this.setNotice('RECONNECTING…', C.gold, 60_000);
    else if (status === 'failed') this.setNotice('CONNECTION LOST', C.blood, 60_000);
    else if (status === 'open') this.setNotice('ONLINE', C.leaf, 1400);
  }

  private setNotice(text: string, color: number, ms: number): void {
    this.statusText.setColor(css(color));
    this.statusText.setText(text);
    this.noticeUntil = this.time.now + ms;
  }

  private beginMatch(): void {
    if (this.starting) return;
    this.starting = true;
    Sfx.play('ui_confirm');
    this.cameras.main.fadeOut(180, 11, 14, 20);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('NetGame'));
  }

  private refresh(): void {
    const room = session.net.room;
    if (!room) return;
    const selfId = session.net.playerId;
    this.codeText.setText(room.code);
    this.hintText.setText(
      room.state === 'playing'
        ? 'MATCH IN PROGRESS'
        : `${room.players.length} / ${room.maxPlayers} SLOTS · ${room.mode === 'coop' ? 'CO-OP DUNGEON' : 'PISTOL PVP'}`,
    );
    this.list.removeAll(true);
    const sorted = [...room.players].sort((a, b) => a.slot - b.slot || a.id - b.id);
    sorted.forEach((p, i) => this.buildRow(p, i, selfId));

    const self = room.players.find((p) => p.id === selfId);
    this.readyBtn.text.setText(self?.ready ? 'NOT READY' : 'READY');
    this.readyBtn.setActive(Boolean(self?.ready));

    const minPlayers = room.mode === 'coop' ? 1 : 2;
    const ready = room.players.length >= minPlayers && room.players.every((p) => !p.connected || p.ready);
    const isHost = selfId === room.hostId;
    const startLabel = room.mode === 'coop' ? 'START RUN' : 'START MATCH';
    this.startBtn.text.setText(isHost ? (ready ? startLabel : 'WAITING FOR READY') : 'HOST STARTS');
    this.startBtn.setActive(isHost && ready && room.state === 'lobby');
    this.refreshClassPicker(room, selfId);
    this.refreshArenas(room, selfId);
  }

  private refreshArenas(room: { mode: string; votes?: { playerId: number; arenaId: string }[] }, selfId: number): void {
    if (room.mode !== 'pvp') {
      for (const obj of this.arenaRow) obj.destroy();
      this.arenaRow = [];
      this.arenaKey = '';
      return;
    }
    const counts = new Map<string, number>();
    for (const v of room.votes ?? []) counts.set(v.arenaId, (counts.get(v.arenaId) ?? 0) + 1);
    const mine = room.votes?.find((v) => v.playerId === selfId)?.arenaId ?? '';
    const key = `${mine}:${ARENA_IDS.map((id) => counts.get(id) ?? 0).join(',')}`;
    if (key === this.arenaKey) return;
    this.arenaKey = key;
    for (const obj of this.arenaRow) obj.destroy();
    this.arenaRow = [];
    ARENA_IDS.forEach((id, i) => {
      const x = 40 + i * 118;
      const y = 450;
      const w = 112;
      const h = 20;
      const on = mine === id;
      const g = this.add.graphics();
      g.fillStyle(on ? 0x1d2532 : C.void, on ? 1 : 0.6);
      g.fillRect(x, y, w, h);
      g.lineStyle(on ? 2 : 1, on ? C.gold : C.steel, on ? 1 : 0.4);
      g.strokeRect(x + 1, y + 1, w - 2, h - 2);
      const t = label(this, x + 8, y + 5, `${ARENA_NAMES[id]} ${counts.get(id) ?? 0}`, {
        size: 9,
        color: on ? C.bone : C.steel,
        bold: on,
      });
      const zone = this.add.zone(x, y, w, h).setOrigin(0, 0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        if (!isArenaId(id)) return;
        session.net.send({ t: 'vote', arenaId: id });
        Sfx.play('ui_click');
      });
      this.arenaRow.push(g, t, zone);
    });
  }

  private buildRow(p: LobbyPlayer, i: number, selfId: number): void {
    const y = LIST_Y + i * ROW_H;
    const def = CLASSES[p.classId];
    const bg = this.add.graphics();
    bg.fillStyle(p.id === selfId ? 0x1d2532 : C.void, p.id === selfId ? 0.95 : 0.55);
    bg.fillRect(320, y, 600, ROW_H - 4);
    bg.fillStyle(def.color, 0.08);
    bg.fillRect(320, y, 5, ROW_H - 4);
    bg.lineStyle(1, p.connected ? C.steel : C.blood, p.connected ? 0.35 : 0.6);
    bg.strokeRect(320.5, y + 0.5, 599, ROW_H - 5);
    this.list.add(bg);

    ensurePlayerLook(this, p.classId, p.look ?? 0);
    this.list.add(
      this.add.image(858, y + 18, playerKey(p.classId, 'down', 'idle', 0, p.look ?? 0)).setScale(0.92 * PLAYER_UI_SCALE),
    );

    const name = `${p.name}${p.id === selfId ? ' (YOU)' : ''}`;
    this.list.add(
      label(this, 338, y + 5, name, { size: 12, color: p.connected ? C.bone : C.steel, bold: true }),
    );
    this.list.add(
      label(this, 338, y + 20, `${def.name.toUpperCase()} · HP ${def.maxHp}`, {
        size: 8,
        color: def.color,
      }),
    );
    if (p.host) {
      this.list.add(label(this, 742, y + 10, 'HOST', { size: 9, color: C.gold, bold: true }));
    }
    this.list.add(
      label(this, 800, y + 10, p.connected ? (p.ready ? 'READY' : 'NOT READY') : 'OFFLINE', {
        size: 10,
        color: p.connected ? (p.ready ? C.leaf : C.steel) : C.blood,
        align: 'right',
      }).setOrigin(1, 0),
    );
    if (p.id !== selfId && session.net.room?.hostId === selfId && p.connected) {
      const kick = this.add
        .text(908, y + 9, '✕', { fontFamily: 'monospace', fontSize: '14px', color: css(C.steel) })
        .setOrigin(0.5, 0)
        .setInteractive({ useHandCursor: true });
      kick.on('pointerover', () => kick.setColor(css(C.blood)));
      kick.on('pointerout', () => kick.setColor(css(C.steel)));
      kick.on('pointerdown', () => {
        session.net.send({ t: 'kick', playerId: p.id });
        Sfx.play('ui_click');
      });
      this.list.add(kick);
    }
  }

  private refreshClassPicker(room: { players: LobbyPlayer[] }, selfId: number): void {
    const self = room.players.find((p) => p.id === selfId);
    if (!self) return;
    const changed = this.classPickerRow.length === 0 || this.registry.get('lobbyClass') !== self.classId;
    if (!changed) return;
    this.registry.set('lobbyClass', self.classId);
    for (const obj of this.classPickerRow) obj.destroy();
    this.classPickerRow = [];
    const x0 = 320;
    const w = 600;
    const gap = 8;
    const cw = (w - gap * 3) / 4;
    const y = 442;
    (Object.keys(CLASSES) as ClassId[]).forEach((id, i) => {
      const def = CLASSES[id];
      const on = id === self.classId;
      const g = this.add.graphics();
      g.fillStyle(on ? 0x1d2532 : C.void, on ? 1 : 0.6);
      g.fillRect(x0 + i * (cw + gap), y, cw, 30);
      g.lineStyle(on ? 2 : 1, on ? C.gold : C.steel, on ? 1 : 0.4);
      g.strokeRect(x0 + i * (cw + gap) + 1, y + 1, cw - 2, 28);
      const t = label(this, x0 + i * (cw + gap) + cw / 2, y + 15, def.name.toUpperCase(), {
        size: 10,
        color: on ? C.bone : def.color,
        bold: on,
        align: 'center',
      }).setOrigin(0.5);
      const zone = this.add
        .zone(x0 + i * (cw + gap), y, cw, 30)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        if (self.classId === id) return;
        session.net.send({ t: 'class', classId: id });
        saveSettings({ classId: id });
        Sfx.play('ui_click');
      });
      this.classPickerRow.push(g, t, zone);
    });
  }

  /** A join link opened while waiting in another lobby switches rooms. */
  private consumeJoinLink(): void {
    if (this.leaving || !this.scene.isActive()) return;
    const target = takePendingJoin();
    if (target) this.goJoinLink(target);
  }

  private goJoinLink(target: JoinTarget): void {
    if (this.leaving || !this.scene.isActive()) return;
    if (session.net.room?.code === target.code) return;
    this.leaving = true;
    session.leave();
    Sfx.play('ui_click');
    this.scene.start('Join', { code: target.code, host: target.host, auto: true });
  }

  private openProfile(): void {
    if (this.scene.isActive('Profile')) return;
    Sfx.play('ui_click');
    this.scene.launch('Profile', { from: 'Lobby' });
  }

  private toggleReady(): void {
    const room = session.net.room;
    const self = room?.players.find((p) => p.id === session.net.playerId);
    if (!self) return;
    session.net.send({ t: 'ready', ready: !self.ready });
    Sfx.play('ui_click');
  }

  private startMatch(): void {
    const room = session.net.room;
    if (!room) return;
    if (session.net.playerId !== room.hostId) {
      this.setNotice('ONLY THE HOST CAN START', C.steel, 2200);
      return;
    }
    session.net.send({ t: 'start' });
    Sfx.play('ui_confirm');
  }

  private async loadShare(code: string): Promise<void> {
    const override = window.__MK_HOST__;
    if (override && isLoopbackAddress(override)) {
      await this.loadPhoneShare(override, code);
      return;
    }
    let host = window.location.host;
    if (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') {
      try {
        const res = await fetch('/api/net', { cache: 'no-store' });
        const info = (await res.json()) as { port?: number; lan?: string[] };
        const ip = info.lan?.[0];
        if (ip) host = `${ip}:${info.port ?? (window.location.port || 8080)}`;
      } catch (err) {
        console.warn('[MK] could not read LAN address', err);
      }
    }
    const proto = window.location.protocol === 'https:' ? 'https:' : 'http:';
    this.shareUrl = `${proto}//${host}${window.location.pathname}?room=${code}`;
    this.shareText.setText(this.shareUrl.replace(/^https?:\/\//, ''));
    this.qr?.destroy();
    this.qr = drawQr(this, this.shareUrl, 156, 240, 200);
  }

  /**
   * Hosting inside the APK: the phone serves game traffic but no web page, so a
   * link would lead nowhere. Show a `miniknights://` link instead — scanning it
   * opens the app with the address and room code already filled in.
   */
  private async loadPhoneShare(address: string, code: string): Promise<void> {
    let shown = address;
    try {
      const res = await fetch(`http://${address}/api/net`, { cache: 'no-store' });
      const info = (await res.json()) as { port?: number; lan?: string[] };
      const ip = info.lan?.[0];
      if (ip) shown = `${ip}:${info.port ?? 8080}`;
    } catch (err) {
      console.warn('[MK] could not read phone host address', err);
    }
    this.phoneShare = true;
    const usable = shown !== '' && !isLoopbackAddress(shown);
    if (!usable) {
      this.shareUrl = shown;
      this.phoneLink = false;
      this.scanLabel.setText('HOST ADDRESS');
      this.copyBtn?.text.setText('COPY ADDRESS');
      this.shareText.setText(`${shown}\nTYPE THIS ON THE OTHER PHONES`);
      this.qr?.destroy();
      this.qr = null;
      return;
    }
    this.shareUrl = joinLink(code, shown);
    this.phoneLink = true;
    this.scanLabel.setText('SCAN TO JOIN');
    this.copyBtn?.text.setText('COPY JOIN LINK');
    this.shareText.setText(`${shown}\nSCAN THE QR OR SEND THE LINK`);
    this.qr?.destroy();
    this.qr = drawQr(this, this.shareUrl, 156, 240, 200);
  }

  private async copyLink(): Promise<void> {
    if (!this.shareUrl) return;
    try {
      await navigator.clipboard.writeText(this.shareUrl);
      this.hintText.setText(
        this.phoneLink
          ? 'JOIN LINK COPIED — SCAN THE QR OR SEND IT'
          : this.phoneShare
            ? 'ADDRESS COPIED — TYPE IT ON THE OTHER PHONES'
            : 'LINK COPIED — SEND IT TO YOUR FRIENDS',
      );
      Sfx.play('ui_confirm');
    } catch (err) {
      console.warn('[MK] clipboard blocked', err);
      this.hintText.setText('COPY BLOCKED — READ THE ADDRESS UNDER THE LABEL');
      Sfx.play('ui_error');
    }
  }

  handleBack(): boolean {
    this.leave();
    return true;
  }

  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    session.leave();
    Sfx.play('ui_click');
    this.scene.start('Menu');
  }

  override update(): void {
    const net = session.net;
    if (this.time.now < this.noticeUntil) return;
    if (net.status === 'open') {
      const text = `RTT ${net.rtt} ms`;
      if (this.statusText.text !== text) {
        this.statusText.setColor(css(net.rtt < 80 ? C.leaf : net.rtt < 160 ? C.gold : C.blood));
        this.statusText.setText(text);
      }
    }
    void VIEW_H;
  }
}
