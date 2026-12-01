import Phaser from 'phaser';
import {
  CLASSES,
  DASH_COOLDOWN,
  VIEW_H,
  VIEW_W,
  WEAPONS,
} from '@shared';
import { C, css } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { PLAYER_UI_SCALE, ensurePlayerLook, playerKey } from '../art/sprites';
import { Minimap } from '../game/Minimap';
import { TouchControls } from '../input/TouchControls';
import { label, panel, textStyle } from '../ui/theme';
import { touchHint } from '../ui/hints';
import type { SandboxScene } from './SandboxScene';
import { loadProfile } from '../profile';
import { centerUiCamera, uiWidth } from '../view';

export class HudScene extends Phaser.Scene {
  private sandbox!: SandboxScene;
  private hpBar!: Phaser.GameObjects.Graphics;
  private hpText!: Phaser.GameObjects.Text;
  private nameText!: Phaser.GameObjects.Text;
  private weaponText!: Phaser.GameObjects.Text;
  private ammoText!: Phaser.GameObjects.Text;
  private slotTexts: Phaser.GameObjects.Text[] = [];
  private reloadBar!: Phaser.GameObjects.Graphics;
  private dashBar!: Phaser.GameObjects.Graphics;
  private minimap!: Minimap;
  private touch!: TouchControls;
  private vignette!: Phaser.GameObjects.Image;
  private flash!: Phaser.GameObjects.Rectangle;
  private deathText!: Phaser.GameObjects.Text;
  private counterText!: Phaser.GameObjects.Text;
  private fpsText!: Phaser.GameObjects.Text;
  private crosshair!: Phaser.GameObjects.Image;
  private debug = false;
  private lastHp = 1;
  private lastAmmo = -1;
  private lastWeapon = '';
  private lastSlots = '';
  private lastCounter = '';

  constructor() {
    super('Hud');
  }

  create(): void {
    this.sandbox = this.scene.get('Sandbox') as SandboxScene;
    if (!this.sandbox?.player) {
      console.error('[MK] HUD started before sandbox player existed');
      return;
    }
    centerUiCamera(this.cameras.main);
    const def = CLASSES[this.sandbox.classId];
    const look = loadProfile().look;
    const coarse = navigator.maxTouchPoints > 0;

    panel(this, 18, 16, 262, 70, C.ink, 0.86);
    ensurePlayerLook(this, def.id, look);
    this.add
      .image(46, 50, playerKey(def.id, 'down', 'idle', 0, look))
      .setScale(1.45 * PLAYER_UI_SCALE)
      .setDepth(2);
    this.nameText = label(this, 78, 24, def.name.toUpperCase(), {
      size: 13,
      color: def.color,
      bold: true,
      letterSpacing: 1,
    });
    this.hpText = label(this, 252, 22, '', { size: 9, color: C.bone, align: 'right' }).setOrigin(1, 0);
    this.hpBar = this.add.graphics();
    this.dashBar = this.add.graphics();

    panel(this, 346, 452, 268, 58, C.ink, 0.8);
    this.weaponText = label(this, 360, 460, '', { size: 12, color: C.gold });
    this.ammoText = label(this, 600, 454, '', { size: 22, color: C.bone, align: 'right', bold: true }).setOrigin(1, 0);
    this.reloadBar = this.add.graphics();
    for (let i = 0; i < 2; i++) {
      this.slotTexts.push(label(this, 360 + i * 126, 486, '', { size: 8, color: C.steel }));
    }

    this.counterText = label(this, VIEW_W - 162, 150, '', { size: 9, color: C.silver });
    this.fpsText = label(this, 18, 112, '', { size: 10, color: C.leaf }).setVisible(false);

    const hint = coarse
      ? touchHint('DASH / SWAP / GRAB')
      : 'WASD MOVE · MOUSE AIM · LMB FIRE · SPACE DASH · Q SWAP · R RELOAD · T CYCLE · F GRAB · ESC MENU';
    const hintText = label(this, VIEW_W / 2, VIEW_H - 14, hint, {
      size: 9,
      color: C.silver,
      align: 'center',
    }).setOrigin(0.5, 1);
    hintText.setAlpha(0.75);
    this.tweens.add({ targets: hintText, alpha: 0.2, delay: 7000, duration: 1200 });

    this.minimap = new Minimap(this, this.sandbox.world.map, VIEW_W - 162, 34);
    this.vignette = this.add
      .image(VIEW_W / 2, VIEW_H / 2, 'fx_vignette')
      .setDisplaySize(uiWidth(), VIEW_H)
      .setDepth(890)
      .setAlpha(0);
    this.flash = this.add
      .rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.blood, 1)
      .setDepth(895)
      .setAlpha(0);
    this.deathText = label(this, VIEW_W / 2, VIEW_H / 2 - 40, 'DOWN — RESPAWNING', {
      size: 22,
      color: C.blood,
      bold: true,
      align: 'center',
      stroke: C.void,
      strokeThickness: 5,
      letterSpacing: 3,
    })
      .setOrigin(0.5)
      .setDepth(910)
      .setVisible(false);

    this.crosshair = this.add
      .image(0, 0, 'fx_ring')
      .setScale(0.2 * ART_INV)
      .setAlpha(0.5)
      .setDepth(920)
      .setVisible(!coarse);

    this.touch = new TouchControls(this);
    this.touch.setEnabled('use', true);

    const menu = this.add
      .text(22, 94, '‹ MENU  [ESC]', textStyle({ size: 10, color: C.silver }))
      .setDepth(950)
      .setInteractive({ useHandCursor: true });
    menu.on('pointerdown', () => this.sandbox.exitToMenu());
    menu.on('pointerover', () => menu.setColor(css(C.gold)));
    menu.on('pointerout', () => menu.setColor(css(C.silver)));

    const kb = this.input.keyboard;
    if (kb) {
      kb.on('keydown', (event: KeyboardEvent) => {
        if (event.key === '`') {
          this.debug = !this.debug;
          this.fpsText.setVisible(this.debug);
        }
      });
    }

    this.lastHp = this.sandbox.player.hp;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.touch.destroy());
  }

  override update(time: number): void {
    const sandbox = this.sandbox;
    const p = sandbox?.player;
    if (!p) return;

    const hpPct = Phaser.Math.Clamp(p.hp / p.maxHp, 0, 1);
    const barColor = hpPct > 0.6 ? C.leaf : hpPct > 0.3 ? C.gold : C.blood;
    this.hpBar.clear();
    this.hpBar.fillStyle(C.void, 0.9);
    this.hpBar.fillRect(78, 42, 180, 12);
    this.hpBar.fillStyle(barColor, 1);
    this.hpBar.fillRect(79, 43, Math.max(0, 178 * hpPct), 10);
    this.hpBar.fillStyle(C.white, 0.25);
    this.hpBar.fillRect(79, 43, Math.max(0, 178 * hpPct), 2);
    this.hpBar.lineStyle(1, C.steel, 0.7);
    this.hpBar.strokeRect(78, 42, 180, 12);

    const dashReady = 1 - Phaser.Math.Clamp(p.body.dashCd / DASH_COOLDOWN, 0, 1);
    this.dashBar.clear();
    this.dashBar.fillStyle(C.void, 0.9);
    this.dashBar.fillRect(78, 60, 180, 4);
    this.dashBar.fillStyle(dashReady >= 1 ? C.ice : C.steel, 0.95);
    this.dashBar.fillRect(78, 60, 180 * dashReady, 4);

    const hpLabel = `${Math.ceil(p.hp)} / ${p.maxHp}`;
    if (this.hpText.text !== hpLabel) this.hpText.setText(hpLabel);

    const def = p.def;
    if (this.lastWeapon !== def.id) {
      this.lastWeapon = def.id;
      this.weaponText.setText(def.name.toUpperCase());
      this.weaponText.setColor(css(def.color));
    }
    const ammo = p.reloadTimer > 0 ? 'RELOAD' : `${p.slot.ammo}`;
    if (this.lastAmmo !== p.slot.ammo || this.ammoText.text !== ammo) {
      this.lastAmmo = p.slot.ammo;
      this.ammoText.setText(ammo);
      this.ammoText.setColor(css(p.reloadTimer > 0 ? C.silver : p.slot.ammo === 0 ? C.blood : C.bone));
    }

    this.reloadBar.clear();
    this.reloadBar.fillStyle(C.void, 0.9);
    this.reloadBar.fillRect(360, 496, 240, 4);
    if (p.reloadTimer > 0 && p.reloadTotal > 0) {
      const prog = 1 - p.reloadTimer / p.reloadTotal;
      this.reloadBar.fillStyle(C.gold, 1);
      this.reloadBar.fillRect(360, 496, 240 * prog, 4);
    } else {
      const mag = def.mag;
      this.reloadBar.fillStyle(C.steel, 0.8);
      this.reloadBar.fillRect(360, 496, 240 * Phaser.Math.Clamp(p.slot.ammo / mag, 0, 1), 4);
    }

    const slots = `${WEAPONS[p.slots[0].id]?.name ?? '?'}|${WEAPONS[p.slots[1].id]?.name ?? '?'}|${p.active}`;
    if (slots !== this.lastSlots) {
      this.lastSlots = slots;
      this.slotTexts.forEach((t, i) => {
        const name = WEAPONS[p.slots[i]?.id ?? '']?.name ?? '—';
        t.setText(`${i + 1}  ${name}`);
        t.setColor(css(p.active === i ? C.gold : C.steel));
      });
    }

    this.minimap.update(time, p, sandbox.world.props, sandbox.cameras.main);

    const low = hpPct < 0.3 ? (0.3 - hpPct) / 0.3 : 0;
    const pulse = 0.75 + 0.25 * Math.sin(time * 0.006);
    this.vignette.setAlpha(low * 0.85 * pulse);

    if (p.hp < this.lastHp) {
      this.flash.setAlpha(0.28);
      this.tweens.add({ targets: this.flash, alpha: 0, duration: 160 });
    }
    this.lastHp = p.hp;

    this.deathText.setVisible(p.dead);
    if (p.dead) this.deathText.setAlpha(0.7 + 0.3 * Math.sin(time * 0.01));

    const counter = `BROKEN ${sandbox.destroyed}   DEATHS ${sandbox.deaths}`;
    if (counter !== this.lastCounter) {
      this.lastCounter = counter;
      this.counterText.setText(counter);
    }

    this.touch.setDashRatio(1 - dashReady);
    if (this.debug) {
      const fps = this.game.loop.actualFps;
      this.fpsText.setText(
        `FPS ${fps.toFixed(0)}  PROJ ${sandbox.projectileCount}  POS ${p.body.x.toFixed(0)},${p.body.y.toFixed(0)}  DASH ${(p.body.dashCd * 1000).toFixed(0)}ms`,
      );
    }

    if (this.crosshair.visible) {
      const pointer = this.input.activePointer;
      const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.crosshair.setPosition(world.x, world.y);
    }
  }
}
