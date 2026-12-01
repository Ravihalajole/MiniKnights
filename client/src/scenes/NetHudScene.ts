import Phaser from 'phaser';
import { CLASSES, VIEW_H, VIEW_W } from '@shared';
import { C, css } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { PLAYER_UI_SCALE, ensurePlayerLook, playerKey } from '../art/sprites';
import { TouchControls } from '../input/TouchControls';
import { session } from '../net/Session';
import { loadProfile } from '../profile';
import { label, panel, textStyle } from '../ui/theme';
import { touchHint } from '../ui/hints';
import type { NetGameScene } from './NetGameScene';
import { centerUiCamera, uiWidth } from '../view';

/** Overlay for the authoritative match: vitals, score, ping, touch and debug. */
export class NetHudScene extends Phaser.Scene {
  protected gameScene!: NetGameScene;
  private hpBar!: Phaser.GameObjects.Graphics;
  private dashBar!: Phaser.GameObjects.Graphics;
  private reloadBar!: Phaser.GameObjects.Graphics;
  private hpText!: Phaser.GameObjects.Text;
  private ammoText!: Phaser.GameObjects.Text;
  private nameText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private pingText!: Phaser.GameObjects.Text;
  private pingBars!: Phaser.GameObjects.Graphics;
  private codeText!: Phaser.GameObjects.Text;
  private deathText!: Phaser.GameObjects.Text;
  private deathSub!: Phaser.GameObjects.Text;
  private flash!: Phaser.GameObjects.Rectangle;
  private crosshair!: Phaser.GameObjects.Image;
  private feedTexts: Phaser.GameObjects.Text[] = [];
  private debugText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private touch!: TouchControls;
  private weaponName!: Phaser.GameObjects.Text;
  private ammoX = VIEW_W - 168;
  private debug = false;
  private lastHp = -1;
  private lastFeed = '';

  constructor(key = 'NetHud') {
    super(key);
  }

  create(): void {
    this.gameScene = this.scene.get('NetGame') as NetGameScene;
    if (!this.gameScene?.you) {
      console.error('[MK] net HUD started before the match scene');
      return;
    }
    centerUiCamera(this.cameras.main);
    const def = CLASSES[this.gameScene.classId];
    const look = loadProfile().look;
    const coarse = navigator.maxTouchPoints > 0;

    panel(this, 18, 16, 274, 74, C.ink, 0.86);
    ensurePlayerLook(this, def.id, look);
    this.add.image(46, 52, playerKey(def.id, 'down', 'idle', 0, look)).setScale(1.45 * PLAYER_UI_SCALE).setDepth(2);
    this.nameText = label(this, 78, 24, def.name.toUpperCase(), {
      size: 13,
      color: def.color,
      bold: true,
      letterSpacing: 1,
    });
    this.hpText = label(this, 278, 22, '', { size: 9, color: C.bone, align: 'right' }).setOrigin(1, 0);
    this.hpBar = this.add.graphics();
    this.dashBar = this.add.graphics();

    panel(this, 18, 100, 200, 30, C.ink, 0.7);
    this.codeText = label(this, 32, 108, '', { size: 10, color: C.gold, letterSpacing: 1 });
    this.scoreText = label(this, 206, 108, '', { size: 10, color: C.bone, align: 'right' }).setOrigin(1, 0);

    panel(this, VIEW_W - 168, 16, 150, 30, C.ink, 0.7);
    this.pingBars = this.add.graphics().setDepth(2);
    this.pingText = label(this, VIEW_W - 34, 24, '', { size: 10, color: C.leaf, align: 'right' }).setOrigin(1, 0);

    this.ammoX = coarse ? 420 : VIEW_W - 198;
    panel(this, this.ammoX, 448, 180, 66, C.ink, 0.8);
    this.ammoText = label(this, this.ammoX + 168, 452, '', {
      size: 24,
      color: C.bone,
      align: 'right',
      bold: true,
    }).setOrigin(1, 0);
    this.weaponName = label(this, this.ammoX + 12, 456, 'PISTOL', { size: 10, color: C.steel, letterSpacing: 1 });
    this.reloadBar = this.add.graphics();

    for (let i = 0; i < 4; i++) {
      this.feedTexts.push(
        label(this, VIEW_W / 2, 118 + i * 16, '', { size: 10, color: C.bone, align: 'center' })
          .setOrigin(0.5, 0)
          .setDepth(930),
      );
    }

    this.deathText = label(this, VIEW_W / 2, VIEW_H / 2 - 34, 'DOWN', {
      size: 30,
      color: C.blood,
      bold: true,
      align: 'center',
      stroke: C.void,
      strokeThickness: 6,
      letterSpacing: 6,
    })
      .setOrigin(0.5)
      .setDepth(950)
      .setVisible(false);
    this.deathSub = label(this, VIEW_W / 2, VIEW_H / 2 + 4, '', {
      size: 12,
      color: C.bone,
      align: 'center',
    })
      .setOrigin(0.5)
      .setDepth(950)
      .setVisible(false);

    this.flash = this.add
      .rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.blood, 1)
      .setDepth(895)
      .setAlpha(0);
    this.crosshair = this.add
      .image(0, 0, 'fx_ring')
      .setScale(0.2 * ART_INV)
      .setAlpha(0.5)
      .setDepth(920)
      .setVisible(!coarse);

    this.debugText = label(this, 18, 140, '', { size: 9, color: C.leaf })
      .setDepth(960)
      .setVisible(false);
    this.statusText = label(this, VIEW_W / 2, 96, '', {
      size: 11,
      color: C.gold,
      align: 'center',
      stroke: C.void,
      strokeThickness: 4,
    })
      .setOrigin(0.5)
      .setDepth(945)
      .setVisible(false);

    const hint = coarse
      ? touchHint('DASH / RELOAD')
      : 'WASD MOVE · MOUSE AIM · LMB FIRE · SPACE DASH · R RELOAD · ESC LEAVE';
    label(this, VIEW_W / 2, VIEW_H - 12, hint, { size: 9, color: C.silver, align: 'center' })
      .setOrigin(0.5, 1)
      .setAlpha(0.7);

    const leave = this.add
      .text(VIEW_W - 152, 52, coarse ? 'LEAVE MATCH' : 'LEAVE  [ESC]', textStyle({ size: 10, color: C.silver }))
      .setDepth(950)
      .setInteractive({ useHandCursor: true });
    leave.on('pointerdown', () => this.gameScene.exitToMenu());
    leave.on('pointerover', () => leave.setColor(css(C.gold)));
    leave.on('pointerout', () => leave.setColor(css(C.silver)));

    this.touch = new TouchControls(this);
    this.touch.setEnabled('use', true);
    this.touch.setIcon('use', 'icon_reload', 'Reload');
    this.touch.setVisible('swap', false);

    const kb = this.input.keyboard;
    if (kb) {
      kb.on('keydown-BACKTICK', () => {
        this.debug = !this.debug;
        this.debugText.setVisible(this.debug);
      });
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.touch.destroy());
  }

  override update(time: number): void {
    const g = this.gameScene;
    if (!g?.you) return;
    const you = g.you;
    const net = session.net;
    const def = CLASSES[g.classId];

    const hpPct = Phaser.Math.Clamp(you.hp / Math.max(1, you.maxHp), 0, 1);
    const barColor = hpPct > 0.6 ? C.leaf : hpPct > 0.3 ? C.gold : C.blood;
    this.hpBar.clear();
    this.hpBar.fillStyle(C.void, 0.9);
    this.hpBar.fillRect(78, 42, 190, 12);
    this.hpBar.fillStyle(barColor, 1);
    this.hpBar.fillRect(79, 43, Math.max(0, 188 * hpPct), 10);
    this.hpBar.fillStyle(C.white, 0.25);
    this.hpBar.fillRect(79, 43, Math.max(0, 188 * hpPct), 2);
    this.hpBar.lineStyle(1, C.steel, 0.7);
    this.hpBar.strokeRect(78, 42, 190, 12);

    const dashReady = 1 - Phaser.Math.Clamp(you.dashCd / Math.max(0.01, you.dashMax), 0, 1);
    this.dashBar.clear();
    this.dashBar.fillStyle(C.void, 0.9);
    this.dashBar.fillRect(78, 60, 190, 4);
    this.dashBar.fillStyle(dashReady >= 1 ? C.ice : C.steel, 0.95);
    this.dashBar.fillRect(78, 60, 190 * dashReady, 4);

    const hpLabel = `${Math.ceil(you.hp)} / ${you.maxHp}`;
    if (this.hpText.text !== hpLabel) this.hpText.setText(hpLabel);
    this.nameText.setText(def.name.toUpperCase());

    const weapon = you.weapons[you.active] ?? you.weapons[0];
    const ammo = weapon.reloading ? 'RELOAD' : `${weapon.ammo}`;
    if (this.ammoText.text !== ammo) {
      this.ammoText.setText(ammo);
      this.ammoText.setColor(css(weapon.reloading ? C.silver : weapon.ammo === 0 ? C.blood : C.bone));
    }
    const weaponName = weapon.id.replace(/_/g, ' ').toUpperCase();
    if (this.weaponName.text !== weaponName) this.weaponName.setText(weaponName);
    this.reloadBar.clear();
    this.reloadBar.fillStyle(C.void, 0.9);
    this.reloadBar.fillRect(this.ammoX + 12, 500, 156, 4);
    if (weapon.reloading && weapon.reloadMs > 0) {
      const prog = 1 - Phaser.Math.Clamp(weapon.reloadMs / 1100, 0, 1);
      this.reloadBar.fillStyle(C.gold, 1);
      this.reloadBar.fillRect(this.ammoX + 12, 500, 156 * prog, 4);
    } else {
      this.reloadBar.fillStyle(C.steel, 0.8);
      this.reloadBar.fillRect(this.ammoX + 12, 500, 156 * Phaser.Math.Clamp(weapon.ammo / 12, 0, 1), 4);
    }

    const score = `${you.kills} K  ·  ${you.deaths} D`;
    if (this.scoreText.text !== score) this.scoreText.setText(score);
    const code = `ROOM ${g.roomCode}`;
    if (this.codeText.text !== code) this.codeText.setText(code);

    const bars = net.rtt < 80 ? 3 : net.rtt < 160 ? 2 : 1;
    const pingColor = bars === 3 ? C.leaf : bars === 2 ? C.gold : C.blood;
    const ping = `PING ${net.rtt} ms`;
    if (this.pingText.text !== ping) {
      this.pingText.setText(ping);
      this.pingText.setColor(css(pingColor));
    }
    this.pingBars.clear();
    for (let i = 0; i < 3; i++) {
      const h = 3 + i * 4;
      this.pingBars.fillStyle(i < bars ? pingColor : C.steel, i < bars ? 0.95 : 0.25);
      this.pingBars.fillRect(VIEW_W - 152 + i * 7, 38 - h, 5, h);
    }

    this.deathText.setVisible(!you.alive);
    this.deathSub.setVisible(!you.alive);
    if (!you.alive) {
      if (g.pvp) {
        this.deathText.setText('ELIMINATED');
        this.deathSub.setText(
          g.pvp.phase === 'result' || g.pvp.phase === 'draft'
            ? 'SPECTATING · NEXT ROUND SOON'
            : 'SPECTATING · WAIT FOR THE ROUND TO END',
        );
      } else {
        const secs = Math.max(0, you.respawnInMs / 1000).toFixed(1);
        this.deathSub.setText(`RESPAWN IN ${secs}s`);
      }
      this.deathText.setAlpha(0.72 + 0.28 * Math.sin(time * 0.01));
    }

    if (you.hp < this.lastHp) {
      this.flash.setAlpha(0.26);
      this.tweens.add({ targets: this.flash, alpha: 0, duration: 170 });
    }
    this.lastHp = you.hp;

    const feed = g.feed.map((f) => f.text).join('|');
    if (feed !== this.lastFeed) {
      this.lastFeed = feed;
      this.feedTexts.forEach((t, i) => {
        const item = g.feed[i];
        t.setText(item?.text ?? '');
        t.setAlpha(item ? 1 : 0);
      });
    }

    this.statusText.setVisible(g.status.length > 0);
    if (g.status.length > 0) {
      if (this.statusText.text !== g.status) this.statusText.setText(g.status);
      this.statusText.setColor(css(g.statusColor));
    }

    this.touch.setDashRatio(1 - dashReady);
    if (this.debug) {
      this.debugText.setText(
        [
          `FPS ${this.game.loop.actualFps.toFixed(0)}  TICK ${net.lastSnap?.tick ?? 0}`,
          `SNAP ${g.snapCount}  BUF ${g.interpolator.buffered}  ENT ${g.entityCount}`,
          `RTT ${net.rtt}ms  OFFSET ${net.offset}ms  PRED ${g.predError.toFixed(1)}px`,
          `POS ${g.predictor.body.x.toFixed(0)},${g.predictor.body.y.toFixed(0)}  HP ${you.hp}`,
        ].join('\n'),
      );
    }

    if (this.crosshair.visible) {
      const pointer = this.input.activePointer;
      const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.crosshair.setPosition(world.x, world.y);
    }
  }
}
