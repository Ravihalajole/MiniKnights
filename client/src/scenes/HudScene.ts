import Phaser from 'phaser';
import { DASH_COOLDOWN, VIEW_H, VIEW_W, WEAPONS, getSkill } from '@shared';
import { C, css } from '../art/palette';
import { Sfx } from '../audio/sfx';
import { PLAYER_ORIGIN_Y, PLAYER_UI_SCALE, ensurePlayerLook, playerKey } from '../art/sprites';
import { Minimap } from '../game/Minimap';
import { TouchControls } from '../input/TouchControls';
import { button, label, panel, textStyle } from '../ui/theme';
import { touchHint } from '../ui/hints';
import type { SandboxScene } from './SandboxScene';
import { centerUiCamera, uiLeft, uiWidth } from '../view';

export class HudScene extends Phaser.Scene {
  private sandbox!: SandboxScene;
  private hpBar!: Phaser.GameObjects.Graphics;
  private hpText!: Phaser.GameObjects.Text;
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
  private lastHp = 1;
  private lastAmmo = -1;
  private lastWeapon = '';
  private lastSlots = '';
  private lastCounter = '';
  private countdownText!: Phaser.GameObjects.Text;
  private lastCount = -1;
  private resultShown = false;

  constructor() {
    super('Hud');
  }

  create(): void {
    // Stop/launch keeps the scene instance, so per-match state must be reset or
    // a rematch inherits the previous result card and stale bars.
    this.slotTexts = [];
    this.lastHp = 1;
    this.lastAmmo = -1;
    this.lastWeapon = '';
    this.lastSlots = '';
    this.lastCounter = '';
    this.lastCount = -1;
    this.resultShown = false;
    this.sandbox = this.scene.get('Sandbox') as SandboxScene;
    if (!this.sandbox?.player) {
      console.error('[MK] HUD started before sandbox player existed');
      return;
    }
    centerUiCamera(this.cameras.main);
    const skill = getSkill(this.sandbox.skill);
    const look = this.sandbox.look;

    panel(this, 18, 16, 262, 70, C.ink, 0.86);
    ensurePlayerLook(this, look);
    this.add
      .image(46, 50, playerKey('down', 'idle', 0, look))
      .setScale(1.45 * PLAYER_UI_SCALE)
      .setOrigin(0.5, PLAYER_ORIGIN_Y)
      .setDepth(2);
    label(this, 78, 24, skill.name.toUpperCase(), {
      size: 13,
      color: C.gold,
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

    const roster = this.sandbox.battle?.total ?? 0;
    if (roster > 0) {
      const intro = label(this, VIEW_W / 2, 116, `BATTLE ROYALE · ${roster} KNIGHTS`, {
        size: 18,
        color: C.gold,
        bold: true,
        align: 'center',
        letterSpacing: 3,
        stroke: C.void,
        strokeThickness: 4,
      })
        .setOrigin(0.5)
        .setDepth(900);
      this.tweens.add({
        targets: intro,
        alpha: 0,
        delay: 1400,
        duration: 500,
        onComplete: () => intro.destroy(),
      });
    }

    this.countdownText = label(this, VIEW_W / 2, VIEW_H / 2 - 24, '', {
      size: 64,
      color: C.gold,
      bold: true,
      align: 'center',
      letterSpacing: 2,
      stroke: C.void,
      strokeThickness: 7,
    })
      .setOrigin(0.5)
      .setDepth(920)
      .setVisible(false);

    const hint = touchHint('DASH / SWAP / GRAB');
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
    this.deathText = label(this, VIEW_W / 2, VIEW_H / 2 - 40, 'ELIMINATED', {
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

    this.touch = new TouchControls(this);
    this.touch.setEnabled('use', true);

    const menu = this.add
      .text(22, 94, '‹ MENU', textStyle({ size: 10, color: C.silver }))
      .setDepth(950)
      .setInteractive({ useHandCursor: true });
    menu.on('pointerdown', () => this.sandbox.exitToMenu());
    menu.on('pointerover', () => menu.setColor(css(C.gold)));
    menu.on('pointerout', () => menu.setColor(css(C.silver)));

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

    this.minimap.update(
      time,
      p,
      sandbox.world.props,
      sandbox.cameras.main,
      () => sandbox.battle?.rivals() ?? [],
    );

    const low = hpPct < 0.3 ? (0.3 - hpPct) / 0.3 : 0;
    const pulse = 0.75 + 0.25 * Math.sin(time * 0.006);
    this.vignette.setAlpha(low * 0.85 * pulse);

    if (p.hp < this.lastHp) {
      this.flash.setAlpha(0.28);
      this.tweens.add({ targets: this.flash, alpha: 0, duration: 160 });
    }
    this.lastHp = p.hp;

    this.deathText.setVisible(p.dead && !this.resultShown);
    if (p.dead) this.deathText.setAlpha(0.7 + 0.3 * Math.sin(time * 0.01));

    const battle = sandbox.battle;
    if (battle && battle.result === 'playing') {
      const count = Math.ceil(battle.startIn);
      if (count !== this.lastCount) {
        this.lastCount = count;
        this.showCount(count);
      }
    }
    const counter = battle
      ? `ALIVE ${battle.aliveCount} / ${battle.total}   KILLS ${battle.humanKills}`
      : `BROKEN ${sandbox.destroyed}`;
    if (counter !== this.lastCounter) {
      this.lastCounter = counter;
      this.counterText.setText(counter);
    }

    if (battle && battle.result !== 'playing' && !this.resultShown) this.showResult();

    this.touch.setDashRatio(1 - dashReady);
  }

  /** Big 3-2-1-FIGHT overlay for the opening freeze. */
  private showCount(count: number): void {
    const t = this.countdownText;
    const fight = count <= 0;
    this.tweens.killTweensOf(t);
    t.setText(fight ? 'FIGHT!' : String(count))
      .setColor(css(fight ? C.leaf : C.gold))
      .setVisible(true)
      .setAlpha(1)
      .setScale(fight ? 1.15 : 1.35);
    this.tweens.add({ targets: t, scale: 1, duration: 220, ease: 'Cubic.easeOut' });
    Sfx.play(fight ? 'ui_confirm' : 'ui_click', {
      pitch: fight ? 1.1 : 1 + (3 - count) * 0.08,
      volume: fight ? 0.6 : 0.4,
    });
    if (fight) {
      this.tweens.add({
        targets: t,
        alpha: 0,
        delay: 700,
        duration: 400,
        onComplete: () => t.setVisible(false),
      });
    }
  }

  /** End-of-match card: placement, eliminations, rematch and menu. */
  private showResult(): void {
    const battle = this.sandbox.battle;
    if (!battle || this.resultShown) return;
    this.resultShown = true;
    this.deathText.setVisible(false);
    this.touch.setHidden(true);

    const win = battle.result === 'victory';
    const w = 448;
    const h = 222;
    const x = (VIEW_W - w) / 2;
    const y = 148;
    const card = this.add.container(0, 0).setDepth(940);

    const blocker = this.add
      .rectangle(uiLeft(), 0, uiWidth(), VIEW_H, C.void, 0.62)
      .setOrigin(0, 0)
      .setInteractive();

    const sheet = panel(this, x, y, w, h, C.ink, 0.95, win ? C.gold : C.blood);
    const title = label(this, VIEW_W / 2, y + 26, win ? 'VICTORY' : 'ELIMINATED', {
      size: win ? 30 : 26,
      color: win ? C.gold : C.blood,
      bold: true,
      align: 'center',
      letterSpacing: 4,
      stroke: C.void,
      strokeThickness: 4,
    }).setOrigin(0.5, 0);
    const subtitle = label(
      this,
      VIEW_W / 2,
      y + 68,
      win ? 'LAST KNIGHT STANDING' : `PLACED #${battle.placement} OF ${battle.total}`,
      { size: 12, color: C.silver, align: 'center', letterSpacing: 2 },
    ).setOrigin(0.5, 0);
    const stats = label(
      this,
      VIEW_W / 2,
      y + 92,
      `${battle.total} KNIGHTS · ${battle.humanKills} ELIMINATION${battle.humanKills === 1 ? '' : 'S'}`,
      { size: 10, color: C.steel, align: 'center' },
    ).setOrigin(0.5, 0);

    const rematch = button(this, x + 46, y + h - 64, 164, 42, 'REMATCH', () =>
      this.sandbox.restartBattle(),
    );
    const menu = button(
      this,
      x + w - 46 - 164,
      y + h - 64,
      164,
      42,
      'MENU',
      () => this.sandbox.exitToMenu(),
      C.silver,
    );

    card.add([
      blocker,
      sheet,
      title,
      subtitle,
      stats,
      rematch.bg,
      rematch.text,
      rematch.zone,
      menu.bg,
      menu.text,
      menu.zone,
    ]);
  }
}
