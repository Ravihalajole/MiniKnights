import Phaser from 'phaser';
import { ARENA, VIEW_H, VIEW_W, type PvpState } from '@shared';
import { C, css } from '../art/palette';
import { PvpRadar, RADAR_MARGIN, RADAR_W } from '../game/PvpRadar';
import { session } from '../net/Session';
import { button, label, panel } from '../ui/theme';
import { NetHudScene } from './NetHudScene';
import { uiRight, uiWidth } from '../view';

/**
 * PvP overlay: round scoreboard, round/sudden-death banners and the
 * end-of-match rematch panel. Base vitals and touch controls come from
 * NetHudScene.
 */
export class PvpHudScene extends NetHudScene {
  private scoreTexts: Phaser.GameObjects.Text[] = [];
  private roundText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private bannerSub!: Phaser.GameObjects.Text;
  private crateText!: Phaser.GameObjects.Text;
  private resultBox: Phaser.GameObjects.Container | null = null;
  private resultFor: number | null = null;
  private radar!: PvpRadar;
  private countdown!: Phaser.GameObjects.Text;
  private fightFlashUntil = 0;
  private lastPhase: PvpState['phase'] = 'intro';

  constructor() {
    super('PvpHud');
  }

  override create(): void {
    this.scoreTexts = [];
    this.resultBox = null;
    super.create();
    this.resultFor = null;
    panel(this, 304, 12, 500, 58, C.ink, 0.78);
    for (let i = 0; i < 6; i++) {
      this.scoreTexts.push(
        label(this, 316 + (i % 3) * 162, 18 + Math.floor(i / 3) * 22, '', {
          size: 10,
          color: C.bone,
        }).setDepth(4),
      );
    }
    this.roundText = label(this, VIEW_W / 2, 76, '', {
      size: 10,
      color: C.gold,
      align: 'center',
      letterSpacing: 1,
    })
      .setOrigin(0.5, 0)
      .setDepth(930);
    this.timerText = label(this, VIEW_W / 2, 92, '', {
      size: 10,
      color: C.silver,
      align: 'center',
    })
      .setOrigin(0.5, 0)
      .setDepth(930);
    this.crateText = label(this, VIEW_W / 2, 106, '', {
      size: 9,
      color: C.steel,
      align: 'center',
    })
      .setOrigin(0.5, 0)
      .setDepth(930);
    this.banner = label(this, VIEW_W / 2, 168, '', {
      size: 30,
      color: C.gold,
      bold: true,
      align: 'center',
      stroke: C.void,
      strokeThickness: 7,
      letterSpacing: 5,
    })
      .setOrigin(0.5)
      .setDepth(940)
      .setVisible(false);
    this.bannerSub = label(this, VIEW_W / 2, 202, '', {
      size: 12,
      color: C.bone,
      align: 'center',
      stroke: C.void,
      strokeThickness: 4,
    })
      .setOrigin(0.5)
      .setDepth(940)
      .setVisible(false);
    this.countdown = label(this, VIEW_W / 2, 250, '', {
      size: 54,
      color: C.gold,
      bold: true,
      align: 'center',
      stroke: C.void,
      strokeThickness: 8,
      letterSpacing: 2,
    })
      .setOrigin(0.5)
      .setDepth(945)
      .setVisible(false);
    this.fightFlashUntil = 0;
    this.lastPhase = 'intro';
    this.radar = new PvpRadar(
      this,
      this.gameScene.currentMap(),
      uiRight() - RADAR_W - RADAR_MARGIN,
      12,
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.radar.destroy());
  }

  override update(time: number): void {
    super.update(time);
    const g = this.gameScene;
    this.updateResult();
    const pvp = g?.pvp;
    if (g) {
      const pose = g.localPose();
      this.radar.update(
        time,
        pose.x,
        pose.y,
        pose.aim,
        g.radarBlips(),
        pvp ? { x: pvp.crate.x, y: pvp.crate.y, ready: pvp.crate.state === 'ready' } : null,
      );
    }
    if (!pvp) return;
    this.updateScores(pvp);
    this.updateBanners(pvp);
    this.updateCountdown(pvp);
  }

  /** 3-2-1 on the intro, then a brief FIGHT! flash as the round opens. */
  private updateCountdown(pvp: PvpState): void {
    const now = this.time.now;
    const c = this.countdown;
    if (pvp.phase === 'intro') {
      const secs = Math.max(1, Math.ceil(pvp.introMs / 1000));
      const frac = Math.min(1, Math.max(0, (pvp.introMs % 1000) / 1000));
      c.setVisible(true)
        .setText(String(secs))
        .setColor(css(C.gold))
        .setScale(1 + 0.18 * frac);
    } else {
      if (this.lastPhase === 'intro' && (pvp.phase === 'fight' || pvp.phase === 'sudden')) {
        this.fightFlashUntil = now + 700;
      }
      if (now < this.fightFlashUntil) {
        c.setVisible(true).setText('FIGHT!').setColor(css(C.ice)).setScale(1);
      } else if (c.visible) {
        c.setVisible(false);
      }
    }
    this.lastPhase = pvp.phase;
  }

  private updateScores(pvp: PvpState): void {
    this.scoreTexts.forEach((t, i) => {
      const p = pvp.players[i];
      if (!p) {
        t.setVisible(false);
        return;
      }
      const pips = '●'.repeat(Math.max(0, Math.min(5, p.score))) + '○'.repeat(Math.max(0, 5 - p.score));
      const self = p.id === this.gameScene.playerId ? '▸ ' : '';
      t.setVisible(true)
        .setText(`${self}${p.name.slice(0, 9)}  ${pips}`)
        .setColor(css(p.out ? C.steel : !p.alive ? C.blood : p.id === this.gameScene.playerId ? C.gold : C.bone))
        .setAlpha(p.out ? 0.45 : 1);
    });
  }

  private updateBanners(pvp: PvpState): void {
    this.roundText.setText(`ROUND ${pvp.round} · ${pvp.alive} ALIVE · FIRST TO 5`);
    if (pvp.phase === 'fight' || pvp.phase === 'sudden') {
      const secs = Math.ceil(pvp.timeLeftMs / 1000);
      this.timerText.setText(pvp.sudden ? 'SUDDEN DEATH' : `SUDDEN DEATH IN ${secs}s`);
      this.timerText.setColor(css(pvp.sudden ? C.blood : secs <= 10 ? C.gold : C.silver));
    } else if (pvp.phase === 'result') {
      this.timerText.setText('ROUND OVER');
      this.timerText.setColor(css(C.gold));
    } else {
      this.timerText.setText('');
    }
    if (pvp.crate.state === 'ready') {
      this.crateText.setText('CRATE READY AT THE CENTRE');
      this.crateText.setColor(css(C.gold));
    } else if (pvp.crate.state === 'tell') {
      this.crateText.setText(`CRATE IN ${Math.ceil(pvp.crate.inMs / 1000)}s`);
      this.crateText.setColor(css(C.steel));
    } else {
      this.crateText.setText('');
    }

    let text = '';
    let sub = '';
    let color: number = C.gold;
    if (pvp.slowmoMs > 0) {
      text = 'FINAL BLOW';
      sub = pvp.finalKill ? `${this.nameOf(pvp.finalKill.killer)} ▸ ${this.nameOf(pvp.finalKill.victim)}` : '';
      color = C.blood;
    } else if (pvp.phase === 'intro') {
      text = `ROUND ${pvp.round}`;
      sub = 'SHIELDS UP';
      color = C.ice;
    } else if (pvp.phase === 'sudden' && pvp.alive > 1) {
      text = 'SUDDEN DEATH';
      sub = 'THE ARENA IS COLLAPSING';
      color = C.blood;
    } else if (pvp.phase === 'result' && pvp.winnerId !== null) {
      text = `${this.nameOf(pvp.winnerId)} TAKES IT`;
      sub = pvp.players.find((p) => p.id === pvp.winnerId)?.score === ARENA.firstTo ? 'MATCH POINT' : 'NEXT ROUND SOON';
      color = C.gold;
    }
    this.banner.setVisible(text.length > 0);
    this.bannerSub.setVisible(sub.length > 0);
    if (text) {
      if (this.banner.text !== text) this.banner.setText(text);
      this.banner.setColor(css(color));
    }
    if (sub && this.bannerSub.text !== sub) this.bannerSub.setText(sub);
  }

  private nameOf(id: number): string {
    return this.gameScene.pvp?.players.find((p) => p.id === id)?.name ?? `P${id}`;
  }

  private updateResult(): void {
    const result = this.gameScene.pvpResult;
    if (!result) {
      this.resultBox?.destroy(true);
      this.resultBox = null;
      this.resultFor = null;
      return;
    }
    if (this.resultFor === result.winnerId) return;
    this.resultFor = result.winnerId;
    this.resultBox?.destroy(true);
    const box = this.add.container(0, 0).setDepth(960);
    box.add(this.add.rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.void, 0.72));
    box.add(panel(this, 262, 148, 500, 312, C.ink, 0.97));
    box.add(
      label(this, VIEW_W / 2, 168, 'MATCH OVER', {
        size: 13,
        color: C.steel,
        align: 'center',
        letterSpacing: 5,
      }).setOrigin(0.5, 0),
    );
    box.add(
      label(this, VIEW_W / 2, 192, `${this.nameOf(result.winnerId ?? -1).toUpperCase()} WINS`, {
        size: 28,
        color: C.gold,
        bold: true,
        align: 'center',
        letterSpacing: 3,
      }).setOrigin(0.5, 0),
    );
    result.stats
      .slice()
      .sort((a, b) => b.kills - a.kills)
      .slice(0, 6)
      .forEach((s, i) => {
        box.add(
          label(this, 300, 246 + i * 20, `${s.name}`, {
            size: 11,
            color: s.id === result.winnerId ? C.gold : C.bone,
          }),
        );
        box.add(
          label(this, 724, 246 + i * 20, `${s.kills} K  ·  ${s.deaths} D`, {
            size: 11,
            color: C.silver,
            align: 'right',
          }).setOrigin(1, 0),
        );
      });
    const host = session.net.room?.hostId === this.gameScene.playerId;
    if (host) {
      const rb = button(this, 300, 402, 180, 38, 'REMATCH', () => this.gameScene.requestRematch(), C.gold);
      box.add(rb.bg);
      box.add(rb.text);
      box.add(rb.zone);
    } else {
      box.add(
        label(this, 300, 414, 'WAITING FOR THE HOST…', { size: 10, color: C.steel }).setOrigin(0, 0.5),
      );
    }
    const lb = button(this, 512, 402, 180, 38, 'LEAVE', () => this.gameScene.exitToMenu(), C.steel);
    box.add(lb.bg);
    box.add(lb.text);
    box.add(lb.zone);
    this.resultBox = box;
  }
}
