import Phaser from 'phaser';
import { VIEW_H, VIEW_W, getSkill, type ChoiceItem, type DungeonFloor } from '@shared';
import { C, css } from '../art/palette';
import { PLAYER_ORIGIN_Y, PLAYER_UI_SCALE, ensurePlayerLook, playerKey } from '../art/sprites';
import { TouchControls } from '../input/TouchControls';
import { session } from '../net/Session';
import { button, label, panel } from '../ui/theme';
import { touchHint } from '../ui/hints';
import type { NetGameScene } from './NetGameScene';
import { centerUiCamera, uiWidth } from '../view';

const PARTY_X = 306;
const PARTY_Y = 16;
const ROW = 22;

/** Co-op overlay: party bars, room/wave/gold, minimap, choices and results. */
export class CoopHudScene extends Phaser.Scene {
  private gameScene!: NetGameScene;
  private party!: Phaser.GameObjects.Graphics;
  private partyText: Phaser.GameObjects.Text[] = [];
  private icons: Phaser.GameObjects.Image[] = [];
  private info!: Phaser.GameObjects.Text;
  private objective!: Phaser.GameObjects.Text;
  private bossBar!: Phaser.GameObjects.Graphics;
  private bossText!: Phaser.GameObjects.Text;
  private minimap!: Phaser.GameObjects.Graphics;
  private prompt!: Phaser.GameObjects.Text;
  private downText!: Phaser.GameObjects.Text;
  private downSub!: Phaser.GameObjects.Text;
  private overlay: Phaser.GameObjects.Container | null = null;
  private choiceKey = '';
  private resultShown = false;
  private toastUntil = 0;
  private lastRoom = -1;
  private bossSeen = false;
  private hpBar!: Phaser.GameObjects.Graphics;
  private hpText!: Phaser.GameObjects.Text;
  private ammoText!: Phaser.GameObjects.Text;
  private weaponText!: Phaser.GameObjects.Text;
  private touch!: TouchControls;
  private flash!: Phaser.GameObjects.Rectangle;
  private lastHp = -1;

  constructor() {
    super('CoopHud');
  }

  create(): void {
    // A stopped scene keeps its field values; drop the destroyed rows before
    // building the next run's party list.
    this.partyText = [];
    this.icons = [];
    this.overlay = null;
    this.gameScene = this.scene.get('NetGame') as NetGameScene;
    centerUiCamera(this.cameras.main);
    this.bossSeen = false;
    this.lastRoom = -1;
    this.resultShown = false;
    this.choiceKey = '';
    const skill = getSkill(this.gameScene.skill);
    const look = this.gameScene.look;
    panel(this, 18, 16, 274, 74, C.ink, 0.86);
    ensurePlayerLook(this, look);
    this.add
      .image(46, 52, playerKey('down', 'idle', 0, look))
      .setScale(1.45 * PLAYER_UI_SCALE)
      .setOrigin(0.5, PLAYER_ORIGIN_Y)
      .setDepth(2);
    label(this, 78, 24, skill.name.toUpperCase(), { size: 13, color: C.gold, bold: true, letterSpacing: 1 });
    this.hpText = label(this, 278, 22, '', { size: 9, color: C.bone, align: 'right' }).setOrigin(1, 0);
    this.hpBar = this.add.graphics();
    panel(this, 18, 100, 200, 30, C.ink, 0.7);
    label(this, 32, 108, this.gameScene.roomLabel, { size: 10, color: C.gold, letterSpacing: 1 });
    // The dash button now occupies the old bottom-right corner, so keep the
    // ammo panel just left of it instead of underneath the thumb.
    panel(this, VIEW_W - 360, 448, 180, 66, C.ink, 0.8);
    this.weaponText = label(this, VIEW_W - 348, 456, 'PISTOL', { size: 10, color: C.steel, letterSpacing: 1 });
    this.ammoText = label(this, VIEW_W - 192, 452, '', { size: 24, color: C.bone, align: 'right', bold: true }).setOrigin(1, 0);

    panel(this, PARTY_X, PARTY_Y, 330, 4 * ROW + 10, C.ink, 0.82);
    this.party = this.add.graphics().setDepth(2);
    for (let i = 0; i < 4; i++) {
      this.icons.push(
        this.add
          .image(PARTY_X + 18, PARTY_Y + 16 + i * ROW, 'fx_dot')
          .setScale(1 * PLAYER_UI_SCALE)
          .setDepth(3)
          .setVisible(false),
      );
      this.partyText.push(
        label(this, PARTY_X + 32, PARTY_Y + 8 + i * ROW, '', { size: 9, color: C.bone })
          .setDepth(3)
          .setVisible(false),
      );
    }
    panel(this, PARTY_X, PARTY_Y + 4 * ROW + 16, 330, 46, C.ink, 0.82);
    this.info = label(this, PARTY_X + 10, PARTY_Y + 4 * ROW + 21, '', { size: 9, color: C.gold, letterSpacing: 1 });
    this.objective = label(this, VIEW_W / 2, 104, '', {
      size: 11, color: C.bone, align: 'center', stroke: C.void, strokeThickness: 4,
    }).setOrigin(0.5, 0).setDepth(945);

    this.bossBar = this.add.graphics().setDepth(4);
    this.bossText = label(this, VIEW_W / 2, 166, '', { size: 9, color: C.bone, align: 'center' })
      .setOrigin(0.5, 0)
      .setDepth(5);

    this.minimap = this.add.graphics().setDepth(3);

    this.prompt = label(this, VIEW_W / 2, VIEW_H - 96, '', {
      size: 11, color: C.gold, align: 'center', stroke: C.void, strokeThickness: 4,
    }).setOrigin(0.5).setDepth(946).setVisible(false);

    this.downText = label(this, VIEW_W / 2, VIEW_H / 2 - 30, 'DOWNED', {
      size: 28, color: C.blood, bold: true, align: 'center', stroke: C.void, strokeThickness: 6, letterSpacing: 5,
    }).setOrigin(0.5).setDepth(950).setVisible(false);
    this.downSub = label(this, VIEW_W / 2, VIEW_H / 2 + 8, '', {
      size: 12, color: C.bone, align: 'center', stroke: C.void, strokeThickness: 4,
    }).setOrigin(0.5).setDepth(950).setVisible(false);

    this.flash = this.add
      .rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.blood, 1)
      .setDepth(895)
      .setAlpha(0);

    const leave = label(this, VIEW_W - 260, 52, 'LEAVE RUN', { size: 10, color: C.silver })
      .setDepth(950)
      .setInteractive({ useHandCursor: true });
    leave.on('pointerdown', () => this.gameScene.exitToMenu());
    leave.on('pointerover', () => leave.setColor(css(C.gold)));
    leave.on('pointerout', () => leave.setColor(css(C.silver)));

    this.touch = new TouchControls(this, 'corner');
    this.touch.setIcon('use', 'icon_grab', 'Interact');
    label(this, VIEW_W / 2, VIEW_H - 12, touchHint('GRAB: INTERACT'), {
      size: 9, color: C.silver, align: 'center',
    }).setOrigin(0.5, 1).setAlpha(0.7);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.overlay?.destroy();
      this.touch.destroy();
    });
  }

  private toast(text: string, color: number, ms = 2200): void {
    this.objective.setText(text).setColor(css(color)).setAlpha(1);
    this.toastUntil = this.time.now + ms;
  }

  override update(time: number): void {
    const g = this.gameScene;
    const run = g.run;
    if (!run) return;
    this.localPanel(time);
    if (run.result) {
      if (!this.resultShown) {
        this.resultShown = true;
        this.showResult(run);
      }
    }

    if (this.time.now > this.toastUntil && this.objective.text !== run.objective) {
      this.objective.setText(run.objective).setColor(css(C.bone));
    }

    this.party.clear();
    run.party.forEach((p, i) => {
      const skill = getSkill(g.skillOf(p.id));
      const look = g.netView.lookOf(p.id);
      const y = PARTY_Y + 8 + i * ROW;
      ensurePlayerLook(this, look);
      this.icons[i]?.setTexture(playerKey('down', 'idle', 0, look)).setVisible(true).setTint(C.white);
      const text = this.partyText[i]!;
      text.setVisible(true).setText(`${skill.name.toUpperCase()}  ${p.out ? 'OUT' : p.downed ? `DOWN ${Math.ceil(p.reviveMs / 1000)}s` : `${p.hp}/${p.maxHp}`}`);
      text.setColor(css(p.out ? C.steel : p.downed ? C.blood : C.bone));
      const pct = Phaser.Math.Clamp(p.hp / Math.max(1, p.maxHp), 0, 1);
      this.party.fillStyle(C.void, 0.9);
      this.party.fillRect(PARTY_X + 122, y + 5, 196, 8);
      this.party.fillStyle(p.downed ? C.blood : pct > 0.5 ? C.leaf : pct > 0.25 ? C.gold : C.blood, 1);
      this.party.fillRect(PARTY_X + 123, y + 6, 194 * pct, 6);
      if (p.downed) {
        this.party.fillStyle(C.gold, 0.7);
        this.party.fillRect(PARTY_X + 123, y + 13, 194 * Phaser.Math.Clamp(1 - p.reviveMs / 20000, 0, 1), 2);
        if (p.reviveProgress > 0) {
          this.party.fillStyle(C.leaf, 1);
          this.party.fillRect(PARTY_X + 123, y + 16, 194 * Phaser.Math.Clamp(p.reviveProgress, 0, 1), 2);
        }
      }
    });

    this.info.setText(
      `FLOOR ${run.floor} · ${run.roomName} · ${run.roomType.toUpperCase()}   ${run.wave}/${run.waves}   GOLD ${run.gold}`,
    );

    this.bossBar.clear();
    this.bossText.setVisible(Boolean(run.boss));
    if (run.boss && !this.bossSeen) {
      this.bossSeen = true;
      this.toast('HOLLOW WARDEN', C.lava, 2600);
    }
    if (run.boss) {
      const b = run.boss;
      const pct = Phaser.Math.Clamp(b.hp / Math.max(1, b.maxHp), 0, 1);
      this.bossBar.fillStyle(C.void, 0.92);
      this.bossBar.fillRect(VIEW_W / 2 - 190, 148, 380, 14);
      this.bossBar.fillStyle(b.shield ? C.ice : b.phase === 3 ? C.lava : C.ember, 1);
      this.bossBar.fillRect(VIEW_W / 2 - 189, 149, 378 * pct, 12);
      for (const mark of [0.66, 0.33]) {
        this.bossBar.fillStyle(C.white, 0.6);
        this.bossBar.fillRect(VIEW_W / 2 - 190 + 380 * mark, 146, 1, 18);
      }
      this.bossText.setText(`HOLLOW WARDEN · PHASE ${b.phase}${b.shield ? ' · SHIELDED' : ''}`);
    }

    this.drawMinimap(run.roomId, run.visited ?? [], run.gold, this.gameScene.dungeonFloor());

    const me = run.party.find((p) => p.id === g.playerId);
    const mate = run.party.find((p) => p.id !== g.playerId && p.downed);
    const matePos = mate ? g.downedPos.get(mate.id) : null;
    const canHelp = Boolean(
      matePos && Math.hypot(g.predictor.body.x - matePos.x, g.predictor.body.y - matePos.y) < 70,
    );
    this.prompt.setVisible(false);
    if (me?.downed) {
      this.downText.setVisible(true).setAlpha(0.72 + 0.28 * Math.sin(time * 0.01));
      this.downSub.setVisible(true).setText(`BLEED OUT IN ${Math.ceil((me.reviveMs ?? 0) / 1000)}s · TEAMMATE MUST HOLD INTERACT`);
    } else if (me?.out) {
      this.downText.setVisible(true).setText('SPECTATING');
      this.downSub.setVisible(true).setText('ALL TEAMMATES DOWN = DEFEAT');
    } else {
      this.downText.setVisible(false);
      this.downSub.setVisible(false);
      if (mate && canHelp) {
        this.prompt.setVisible(true).setText('HOLD GRAB TO REVIVE');
      } else if (g.interactHint) {
        this.prompt.setVisible(true).setText(g.interactHint);
      }
    }

    const raw = g.choice;
    const choices = raw && raw.kind !== 'perk'
      ? { kind: raw.kind as 'weapon' | 'shrine', items: raw.items }
      : null;
    const key = choices ? `${choices.kind}:${choices.items.map((i) => i.id).join(',')}` : '';
    if (key && key !== this.choiceKey) {
      this.choiceKey = key;
      this.showChoices(choices!.kind, choices!.items);
    }
    if (!key && this.choiceKey) {
      this.choiceKey = '';
      this.overlay?.destroy();
      this.overlay = null;
    }

    const roomNow = run.roomId;
    if (roomNow !== this.lastRoom) {
      this.lastRoom = roomNow;
      this.toast(run.roomName, C.gold, 2400);
    }
  }

  private localPanel(time: number): void {
    const g = this.gameScene;
    const you = g.you;
    const hpPct = Phaser.Math.Clamp(you.hp / Math.max(1, you.maxHp), 0, 1);
    this.hpBar.clear();
    this.hpBar.fillStyle(C.void, 0.9);
    this.hpBar.fillRect(78, 42, 190, 12);
    this.hpBar.fillStyle(hpPct > 0.6 ? C.leaf : hpPct > 0.3 ? C.gold : C.blood, 1);
    this.hpBar.fillRect(79, 43, Math.max(0, 188 * hpPct), 10);
    this.hpBar.lineStyle(1, C.steel, 0.7);
    this.hpBar.strokeRect(78, 42, 190, 12);
    const dashReady = 1 - Phaser.Math.Clamp(you.dashCd / Math.max(0.01, you.dashMax), 0, 1);
    this.hpBar.fillStyle(C.void, 0.9);
    this.hpBar.fillRect(78, 60, 190, 4);
    this.hpBar.fillStyle(dashReady >= 1 ? C.ice : C.steel, 0.95);
    this.hpBar.fillRect(78, 60, 190 * dashReady, 4);
    this.hpText.setText(`${Math.ceil(you.hp)} / ${you.maxHp}`);

    const weapon = you.weapons[you.active] ?? you.weapons[0];
    if (weapon) {
      const label = weapon.id.replace(/_/g, ' ').toUpperCase();
      if (this.weaponText.text !== label) this.weaponText.setText(label);
      const ammo = weapon.reloading ? 'RELOAD' : `${weapon.ammo}`;
      if (this.ammoText.text !== ammo) {
        this.ammoText.setText(ammo);
        this.ammoText.setColor(css(weapon.reloading ? C.silver : weapon.ammo === 0 ? C.blood : C.bone));
      }
    }
    this.touch.setDashRatio(1 - dashReady);
    if (you.hp < this.lastHp) {
      this.flash.setAlpha(0.22);
      this.tweens.add({ targets: this.flash, alpha: 0, duration: 170 });
    }
    this.lastHp = you.hp;
    void time;
  }

  private drawMinimap(roomId: number, visited: number[], gold: number, floor: DungeonFloor | null): void {
    const g = this.minimap;
    const x = VIEW_W - 138;
    const y = 56;
    g.clear();
    g.fillStyle(C.void, 0.75);
    g.fillRect(x - 6, y - 18, 126, 102);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const id = r * 3 + c;
        const rx = x + c * 38;
        const ry = y + r * 27;
        const seen = visited.includes(id);
        g.fillStyle(seen ? C.stone : C.ink, seen ? 0.85 : 0.45);
        g.fillRect(rx, ry, 34, 23);
        g.lineStyle(id === roomId ? 2 : 1, id === roomId ? C.gold : C.steel, seen ? 0.9 : 0.3);
        g.strokeRect(rx, ry, 34, 23);
        if (!seen) continue;
        const type = floor?.rooms[id]?.type;
        if (type === 'boss') {
          g.fillStyle(C.blood, 0.95);
          g.fillCircle(rx + 17, ry + 11, 4);
        } else if (type === 'treasure') {
          g.fillStyle(C.gold, 0.95);
          g.fillRect(rx + 14, ry + 8, 6, 6);
        } else if (type === 'shrine') {
          g.fillStyle(C.ice, 0.95);
          g.fillCircle(rx + 17, ry + 11, 3);
        } else if (type === 'start') {
          g.fillStyle(C.leaf, 0.9);
          g.fillRect(rx + 15, ry + 9, 4, 4);
        } else if (type === 'gauntlet') {
          g.fillStyle(C.ember, 0.9);
          g.fillRect(rx + 15, ry + 9, 4, 4);
        }
      }
    }
    g.fillStyle(C.gold, 1);
    g.fillRect(x - 4, y - 14, 3, 3);
    void gold;
  }

  private showChoices(kind: 'weapon' | 'shrine', items: ChoiceItem[]): void {
    this.overlay?.destroy();
    const c = this.add.container(0, 0).setDepth(1200);
    const bg = this.add.rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.void, 0.82);
    c.add(bg);
    c.add(
      label(this, VIEW_W / 2, 96, kind === 'weapon' ? 'WEAPON CACHE' : 'BLESSING SHRINE', {
        size: 22, color: C.gold, bold: true, align: 'center', letterSpacing: 4,
      }).setOrigin(0.5),
    );
    c.add(
      label(this, VIEW_W / 2, 124, kind === 'weapon' ? 'PICK ONE · IT REPLACES YOUR ACTIVE WEAPON' : 'ONE BLESSING PER PLAYER · LASTS THIS FLOOR', {
        size: 9, color: C.silver, align: 'center',
      }).setOrigin(0.5),
    );
    items.forEach((item, i) => {
      const x = VIEW_W / 2 - 330 + i * 230;
      const y = 170;
      const g = this.add.graphics();
      g.fillStyle(C.ink, 0.98);
      g.fillRect(x, y, 210, 210);
      g.lineStyle(2, item.color, 0.95);
      g.strokeRect(x, y, 210, 210);
      g.fillStyle(item.color, 0.12);
      g.fillRect(x + 2, y + 2, 206, 52);
      c.add(g);
      c.add(label(this, x + 16, y + 18, item.name.toUpperCase(), { size: 12, color: item.color, bold: true }).setWordWrapWidth(178));
      c.add(label(this, x + 16, y + 66, item.rarity.toUpperCase(), { size: 8, color: C.steel, letterSpacing: 2 }));
      c.add(label(this, x + 16, y + 88, item.desc, { size: 10, color: C.bone }).setWordWrapWidth(178));
      const btn = button(this, x + 16, y + 160, 178, 34, 'TAKE', () => {
        session.net.send({ t: 'choose', index: i });
        this.gameScene.choice = null;
        this.overlay?.destroy();
        this.overlay = null;
        this.choiceKey = '';
      }, item.color);
      c.add(btn.text);
      const zone = this.add.zone(x, y, 210, 210).setOrigin(0, 0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        session.net.send({ t: 'choose', index: i });
        this.gameScene.choice = null;
        this.overlay?.destroy();
        this.overlay = null;
        this.choiceKey = '';
      });
      c.add(zone);
    });
    this.overlay = c;
  }

  private showResult(run: NonNullable<NetGameScene['run']>): void {
    this.overlay?.destroy();
    const win = run.result === 'victory';
    const c = this.add.container(0, 0).setDepth(1300);
    c.add(this.add.rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.void, 0.9));
    c.add(
      label(this, VIEW_W / 2, 86, win ? 'VICTORY' : 'DEFEAT', {
        size: 40, color: win ? C.gold : C.blood, bold: true, align: 'center', letterSpacing: 10, stroke: C.void, strokeThickness: 8,
      }).setOrigin(0.5),
    );
    c.add(
      label(this, VIEW_W / 2, 132, `${run.roomName} · ${(run.elapsedMs / 1000).toFixed(1)}s`, {
        size: 11, color: C.silver, align: 'center',
      }).setOrigin(0.5),
    );
    const stats = run.stats ?? [];
    stats.forEach((s, i) => {
      const y = 178 + i * 34;
      const g = this.add.graphics();
      g.fillStyle(i % 2 === 0 ? C.ink : C.slate, 0.7);
      g.fillRect(220, y, 520, 30);
      c.add(g);
      c.add(label(this, 236, y + 8, s.name, { size: 11, color: C.bone, bold: true }));
      c.add(label(this, 430, y + 8, `${s.damage} DMG`, { size: 10, color: C.ember }));
      c.add(label(this, 540, y + 8, `${s.kills} KILLS`, { size: 10, color: C.leaf }));
      c.add(label(this, 636, y + 8, `${s.revives} REVIVES`, { size: 10, color: C.ice }));
      c.add(label(this, 724, y + 8, `${s.accuracy}% ACC`, { size: 10, color: C.gold, align: 'right' }).setOrigin(1, 0));
    });
    c.add(label(this, VIEW_W / 2, 340, win ? 'THE CORE IS SILENT. THE DEPTHS ARE CLEAR.' : 'ALL KNIGHTS DOWN. THE WARDEN REMAINS.', {
      size: 10, color: C.silver, align: 'center',
    }).setOrigin(0.5));
    const host = session.net.room?.hostId === this.gameScene.playerId;
    if (host) {
      const b = button(this, VIEW_W / 2 - 230, 400, 220, 44, 'RETURN TO LOBBY', () => {
        session.net.send({ t: 'rematch' });
      }, C.gold);
      c.add(b.text);
    }
    const leave = button(this, VIEW_W / 2 + 10, 400, 220, 44, 'LEAVE RUN', () => this.gameScene.exitToMenu(), C.steel);
    c.add(leave.text);
    this.overlay = c;
  }
}
