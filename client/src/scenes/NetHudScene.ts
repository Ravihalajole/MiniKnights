import Phaser from 'phaser';
import { VIEW_H, VIEW_W, getSkill } from '@shared';
import { C, css } from '../art/palette';
import { PLAYER_ORIGIN_Y, PLAYER_UI_SCALE, ensurePlayerLook, playerKey } from '../art/sprites';
import { TouchControls } from '../input/TouchControls';
import { session } from '../net/Session';
import { label, panel, textStyle } from '../ui/theme';
import { touchHint } from '../ui/hints';
import type { NetGameScene } from './NetGameScene';
import { centerUiCamera, uiWidth } from '../view';

/** Overlay for the authoritative match: vitals, score, ping and touch controls. */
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
  private roomText!: Phaser.GameObjects.Text;
  private deathText!: Phaser.GameObjects.Text;
  private deathSub!: Phaser.GameObjects.Text;
  private flash!: Phaser.GameObjects.Rectangle;
  private feedTexts: Phaser.GameObjects.Text[] = [];
  private statusText!: Phaser.GameObjects.Text;
  private touch!: TouchControls;
  private weaponName!: Phaser.GameObjects.Text;
  private ammoX = 420;
  private lastHp = -1;
  private lastFeed = '';

  constructor(key = 'NetHud') {
    super(key);
  }

  create(): void {
    // Scenes are reused: the previous match's text objects are destroyed on
    // shutdown, so never keep their references or update() draws into a frame
    // whose canvas has already gone back to the pool.
    this.feedTexts = [];
    this.lastFeed = '';
    this.lastHp = -1;
    this.gameScene = this.scene.get('NetGame') as NetGameScene;
    if (!this.gameScene?.you) {
      console.error('[MK] net HUD started before the match scene');
      return;
    }
    centerUiCamera(this.cameras.main);
    const skill = getSkill(this.gameScene.skill);
    const look = this.gameScene.look;

    panel(this, 18, 16, 274, 74, C.ink, 0.86);
    ensurePlayerLook(this, look);
    this.add
      .image(46, 52, playerKey('down', 'idle', 0, look))
      .setScale(1.45 * PLAYER_UI_SCALE)
      .setOrigin(0.5, PLAYER_ORIGIN_Y)
      .setDepth(2);
    this.nameText = label(this, 78, 24, skill.name.toUpperCase(), {
      size: 13,
      color: C.gold,
      bold: true,
      letterSpacing: 1,
    });
    this.hpText = label(this, 278, 22, '', { size: 9, color: C.bone, align: 'right' }).setOrigin(1, 0);
    this.hpBar = this.add.graphics();
    this.dashBar = this.add.graphics();

    panel(this, 18, 100, 200, 30, C.ink, 0.7);
    this.roomText = label(this, 32, 108, '', { size: 10, color: C.gold, letterSpacing: 1 });
    this.scoreText = label(this, 206, 108, '', { size: 10, color: C.bone, align: 'right' }).setOrigin(1, 0);

    panel(this, 18, 136, 200, 24, C.ink, 0.7);
    this.pingBars = this.add.graphics().setDepth(2);
    this.pingText = label(this, 206, 143, '', { size: 9, color: C.leaf, align: 'right' }).setOrigin(1, 0);

    this.ammoX = 420;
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

    const hint = touchHint('DASH / RELOAD');
    label(this, VIEW_W / 2, VIEW_H - 12, hint, { size: 9, color: C.silver, align: 'center' })
      .setOrigin(0.5, 1)
      .setAlpha(0.7);

    const leave = this.add
      .text(228, 104, 'LEAVE MATCH', textStyle({ size: 10, color: C.silver }))
      .setDepth(950)
      .setInteractive({ useHandCursor: true });
    leave.on('pointerdown', () => this.gameScene.exitToMenu());
    leave.on('pointerover', () => leave.setColor(css(C.gold)));
    leave.on('pointerout', () => leave.setColor(css(C.silver)));

    this.touch = new TouchControls(this);
    this.touch.setEnabled('use', true);
    this.touch.setIcon('use', 'icon_reload', 'Reload');
    this.touch.setVisible('swap', false);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.touch.destroy());
  }

  override update(time: number): void {
    const g = this.gameScene;
    if (!g?.you) return;
    const you = g.you;
    const net = session.net;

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
    const skill = getSkill(g.skill);
    this.nameText.setText(skill.name.toUpperCase());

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
    const room = g.roomLabel;
    if (this.roomText.text !== room) this.roomText.setText(room);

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
      this.pingBars.fillRect(32 + i * 7, 154 - h, 5, h);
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
  }
}
