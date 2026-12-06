import Phaser from 'phaser';
import {
  BTN,
  DT,
  ENT,
  ENT_FLAG,
  EV,
  INTERP_DELAY_MS,
  PVP_INTERP_DELAY_MS,
  RENDER_SCALE,
  Tile,
  VIEW_H,
  buildArena,
  buildDungeon,
  roomName,
  skillStats,
  type ChoiceItem,
  type DungeonFloor,
  type Ent,
  type Ev,
  type MapDef,
  type PvpState,
  type RunState,
  type S2C,
  type YouState,
} from '@shared';
import { PARK_BG_URL, PARK_BG_W } from '../art/park';
import { PARK_PROPS_URL } from '../art/parkProps';
import { C } from '../art/palette';
import { loadProfile, recordMatch } from '../profile';
import { Sfx } from '../audio/sfx';
import { Ambient } from '../game/Ambient';
import { ArenaView } from '../game/ArenaView';
import { CameraRig } from '../game/CameraRig';
import { DungeonView } from '../game/DungeonView';
import { Juice } from '../game/Juice';
import { Lighting } from '../game/Lighting';
import type { RadarBlip } from '../game/PvpRadar';
import { InputRouter } from '../input/InputRouter';
import { ArenaEntities } from '../net/ArenaEntities';
import { Interpolator } from '../net/Interpolator';
import { enqueueEventBatch, takeDueEventBatches, type TimedEventBatch } from '../net/eventClock';
import { leadOwnBullets } from '../net/bulletLead';
import { CoopView } from '../net/CoopView';
import { NetView } from '../net/NetView';
import { Predictor } from '../net/Predictor';
import { incomingAngle } from '../net/damageDirection';
import { advanceRenderClock } from '../net/renderClock';
import { session } from '../net/Session';
import { setHighPerf } from '../net/netPerf';
import { keepAwake, watchNative } from '../native';
import { qualityConfig, type QualityConfig } from '../quality';
import { gameWidth } from '../view';
import { label } from '../ui/theme';

export interface KillFeedItem {
  text: string;
  until: number;
}

/** How long a shot (or a hit) keeps an enemy dot on the PvP radar. */
const RADAR_REVEAL_MS = 3500;
/** Knights this close are always on the radar, shooter or not. */
const RADAR_NEAR_RANGE = 260;
/** Arena camera may rise this far above the map, clear of the top HUD. */
const ARENA_TOP_PAD = 52;

const EMPTY_YOU: YouState = {
  id: 0,
  hp: 100,
  maxHp: 100,
  weapons: [
    { id: 'pistol', ammo: 12, reserve: -1, reloading: false, reloadMs: 0 },
    { id: 'pistol', ammo: 12, reserve: -1, reloading: false, reloadMs: 0 },
  ],
  active: 0,
  dashCd: 0,
  dashMax: 1.4,
  alive: true,
  respawnInMs: 0,
  kills: 0,
  deaths: 0,
};

export class NetGameScene extends Phaser.Scene {
  net = session.net;
  match = session.net.match;
  you: YouState = EMPTY_YOU;
  predictor!: Predictor;
  interpolator = new Interpolator();
  netView!: NetView;
  feed: KillFeedItem[] = [];
  /** Red arcs around the local knight pointing back at recent shooters. */
  private hitMarks: { angle: number; until: number }[] = [];
  private hitMarkG!: Phaser.GameObjects.Graphics;
  /** When each enemy last made noise; the radar only shows those for a moment. */
  private fireReveal = new Map<number, number>();
  snapCount = 0;
  entityCount = 0;
  predError = 0;
  playerId = 0;
  skill = 0;
  look = 0;
  run: RunState | null = null;
  pvp: PvpState | null = null;
  pvpResult: { winnerId: number | null; stats: { id: number; name: string; kills: number; deaths: number }[] } | null = null;
  choice: { kind: 'weapon' | 'shrine' | 'perk'; items: ChoiceItem[] } | null = null;
  matePos: { x: number; y: number } | null = null;
  spectatePos: { x: number; y: number } | null = null;
  downedPos = new Map<number, { x: number; y: number }>();
  private revivePct = new Map<number, number>();
  interactHint = '';
  coop = false;
  private map: MapDef = buildArena('foundry');
  /** Latest interpolated entities, shared with the HUD radar. */
  private sampled = new Map<number, Ent>();
  /** Snapshot events waiting for the render clock to catch up to their tick. */
  private eventQueue: TimedEventBatch<Ev>[] = [];
  private dungeon: DungeonView | null = null;
  private coopView: CoopView | null = null;
  private arenaEntities: ArenaEntities | null = null;
  private arena!: ArenaView;
  private lighting: Lighting | null = null;
  private quality!: QualityConfig;
  private juice!: Juice;
  private rig!: CameraRig;
  private controls!: InputRouter;
  private ambient!: Ambient;
  private off: (() => void) | null = null;
  private offStatus: (() => void) | null = null;
  private seq = 0;
  private acc = 0;
  private lastRound = 0;
  private aim = 0;
  private exiting = false;
  private outcomeRecorded = false;
  private matchStartedAt = Date.now();
  private bestFloor = 1;
  private fatal = false;
  /** Edge buttons are repeated for a few frames so a dropped input cannot swallow them. */
  private dashUntil = 0;
  private reloadUntil = 0;
  /** Boss-death slow motion: presentation clock slows, then catches up. */
  private slowUntil = 0;
  private visualClock = 0;
  /** Hysteresis for the local walk frame so it cannot strobe at the threshold. */
  private localMoving = false;
  status = '';
  statusColor: number = C.gold;
  private statusUntil = 0;
  private pausedForBackground = false;
  private resumeTimer: number | null = null;
  private nativeOff: (() => void) | null = null;

  constructor() {
    super('NetGame');
  }

  preload(): void {
    // The park backdrop is a normal image asset. It used to be a runtime SVG
    // raster, which some Android WebViews decoded to an empty (black) texture.
    // Skip the load entirely when the GPU cannot hold the bitmap; ArenaView
    // then draws the procedural backdrop instead.
    if (session.net.match?.arenaId === 'park') {
      const renderer = this.game.renderer as { getMaxTextureSize?: () => number };
      const max = renderer.getMaxTextureSize?.() ?? 4096;
      if (max >= PARK_BG_W) {
        this.load.image('park_bg', PARK_BG_URL);
        this.load.image('park_props', PARK_PROPS_URL);
      } else console.warn(`[MK] park backdrop needs ${PARK_BG_W}px, GPU max is ${max}; using fallback`);
    }
  }

  create(): void {
    this.cameras.main.setBackgroundColor(C.void);
    this.exiting = false;
    // A pause overlay belongs to the previous match; a fresh scene must not
    // start underneath a stale dimmer.
    this.scene.stop('Pause');
    this.outcomeRecorded = false;
    this.matchStartedAt = Date.now();
    this.bestFloor = 1;
    this.fatal = false;
    this.feed = [];
    this.snapCount = 0;
    this.predError = 0;
    this.acc = 0;
    this.seq = 0;
    this.lastRound = 0;
    this.net = session.net;
    this.match = this.net.match;
    // The scene instance survives a restart: never sample the previous match's
    // snapshots or keep its one-shot input edges.
    this.interpolator = new Interpolator();
    this.eventQueue = [];
    this.dashUntil = 0;
    this.reloadUntil = 0;
    this.bestFloor = this.match?.floor ?? 1;
    this.playerId = this.net.playerId;
    this.you = this.net.lastSnap?.you ?? { ...EMPTY_YOU, id: this.playerId };
    this.run = this.net.lastSnap?.run ?? null;
    this.pvp = this.net.lastSnap?.pvp ?? null;
    this.pvpResult = null;
    this.choice = null;
    this.matePos = null;
    this.spectatePos = null;
    this.downedPos.clear();
    this.slowUntil = 0;
    this.localMoving = false;
    this.coop = this.match?.mode === 'coop';
    this.visualClock =
      session.serverNow() - (this.coop ? INTERP_DELAY_MS : PVP_INTERP_DELAY_MS);
    this.interactHint = '';

    if (!this.match) {
      this.showFatal('The match data never arrived. Return to the lobby and start again.');
      return;
    }
    if (this.coop) {
      const seed = this.match.seed >>> 0;
      this.map = buildDungeon(seed, this.match.floor ?? 1);
    } else {
      this.map = buildArena(this.match.arenaId ?? 'foundry');
    }
    const mine = this.match.players.find((p) => p.id === this.playerId);
    this.skill = mine?.skill ?? session.skill;
    this.look = mine?.look ?? loadProfile().look;
    const spawn = mine?.spawn ?? this.map.spawns[0] ?? { x: 112, y: 112 };

    const cam = this.cameras.main;
    this.quality = qualityConfig();
    this.juice = new Juice(this, cam);
    // The Park is a bright daytime scene with no torches. A darkness overlay
    // only dims it, and skipping it also avoids a lightmap repaint every 80 ms.
    this.lighting =
      this.map.id === 'park'
        ? null
        : new Lighting(this, this.map, this.quality.quality);
    this.rig = new CameraRig(
      this,
      cam,
      this.map.width * this.map.tileSize,
      this.map.height * this.map.tileSize,
      // PvP spawns sit in a lane against the top wall; the dungeon never does.
      this.coop ? 0 : ARENA_TOP_PAD,
    );
    this.rig.snapTo(spawn.x, spawn.y);
    this.controls = new InputRouter();
    this.netView = new NetView(this, this.match, this.quality.shadows);
    this.hitMarks = [];
    this.hitMarkG = this.add.graphics().setDepth(905);
    this.fireReveal.clear();
    this.ambient = new Ambient(this, cam, this.quality.ambientParticles);
    if (this.coop) {
      const floor = this.map as DungeonFloor;
      this.dungeon = new DungeonView(this, floor);
      this.coopView = new CoopView(this, floor, this.dungeon);
    } else {
      this.arena = new ArenaView(this, this.map);
      this.arenaEntities = new ArenaEntities(this);
    }
    this.predictor = new Predictor(this.map, spawn.x, spawn.y, skillStats(this.skill).speed);
    this.aim = 0;

    this.setStatus('', C.gold, 1);

    this.off = this.net.onMessage((msg) => this.onMessage(msg));
    this.offStatus = this.net.onStatus((status) => this.onStatus(status));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.off?.();
      this.offStatus?.();
      document.removeEventListener('visibilitychange', this.onVisibility);
      this.nativeOff?.();
      this.nativeOff = null;
      void keepAwake(false);
      setHighPerf(false);
      if (this.resumeTimer !== null) window.clearTimeout(this.resumeTimer);
      this.netView?.destroy();
      this.arenaEntities?.destroy();
      this.coopView?.destroy();
      this.dungeon?.destroy();
      this.lighting?.destroy();
    });
    document.addEventListener('visibilitychange', this.onVisibility);
    this.pausedForBackground = false;
    void keepAwake(true);
    setHighPerf(true);
    void watchNative({
      onBackground: () => this.pauseForBackground(),
      onForeground: () => this.resumeFromBackground(),
    }).then((off) => {
      if (this.scene.isActive()) this.nativeOff = off;
      else off();
    });

    this.scene.launch(this.coop ? 'CoopHud' : 'PvpHud');
    this.cameras.main.fadeIn(220, 11, 14, 20);
    Sfx.play('ui_confirm');
  }

  private onMessage(msg: S2C): void {
    if (msg.t === 'snap') {
      this.snapCount++;
      this.you = msg.you;
      if (msg.pvp) {
        // A new round rebuilds every crate and barrel on the server; prediction
        // must put those solid rects back or it will walk through them.
        if (msg.pvp.round !== this.lastRound) {
          this.lastRound = msg.pvp.round;
          this.predictor.restoreProps();
          this.arena.restoreProps();
        }
        this.pvp = msg.pvp;
      }
      this.interpolator.push(msg, session.serverNow());
      if (this.coop) {
        this.run = msg.run ?? this.run;
        if (msg.run) {
          this.bestFloor = Math.max(this.bestFloor, msg.run.floor);
          if (msg.run.result && !this.outcomeRecorded) this.recordCoop(msg.run);
        }
        if (msg.run && msg.run.doorMask !== this.predictor.lockedMask) {
          this.predictor.setLockedMask(msg.run.doorMask);
          this.dungeon?.setDoorMask(msg.run.doorMask);
        }
      }
      const local = msg.ents.find((e) => e[0] === this.playerId && e[1] === ENT.Player);
      if (local) {
        this.predError = Math.hypot(this.predictor.body.x - local[2], this.predictor.body.y - local[3]);
        // Apply the server's speed factor before replaying, so perks, blessings
        // and hazard slows predict at the same pace as the authoritative body.
        this.predictor.setSpeedMul(msg.you.speedMul);
        this.predictor.reconcile(
          local[2],
          local[3],
          local[4],
          local[5],
          msg.ack,
          msg.you.dashCd,
          local[9] === 2,
          msg.you.alive,
        );
      }
      this.entityCount = msg.ents.length;
      // Your own muzzle flash is feedback for the shot you just pressed, so it
      // plays now. Everything else waits until the interpolated clock reaches
      // this tick, otherwise effects appear a buffer ahead of the bodies and
      // bullets that caused them.
      const immediate: Ev[] = [];
      const delayed: Ev[] = [];
      for (const e of msg.ev) {
        if (e[0] === EV.Shot && e[4] === this.playerId) immediate.push(e);
        else delayed.push(e);
      }
      if (immediate.length > 0) this.handleEvents(immediate);
      enqueueEventBatch(this.eventQueue, msg.time, delayed);
    } else if (msg.t === 'kick') {
      this.setStatus(msg.reason, C.blood);
      this.time.delayedCall(1200, () => this.exitToMenu());
    } else if (msg.t === 'choices') {
      this.choice = { kind: msg.kind, items: msg.items };
    } else if (msg.t === 'err') {
      this.setStatus(msg.message, C.blood, 4000);
    } else if (msg.t === 'matchEnd') {
      if (this.coop) {
        // Normally the final snapshot (run.result) already recorded this; keep
        // the matchEnd path as a fallback so a dropped snapshot cannot lose XP.
        if (!this.outcomeRecorded && this.run?.result) this.recordCoop(this.run);
        this.backToLobby();
      } else {
        if (!this.outcomeRecorded) this.recordPvp(msg.winnerId, msg.stats);
        if (msg.winnerId === null) this.backToLobby();
        else this.pvpResult = { winnerId: msg.winnerId, stats: msg.stats };
      }
    }
  }

  private handleEvents(evs: Ev[]): void {
    // Your own muzzle and tracer are drawn from the live knight, not from the
    // position the server had when the shot was resolved: by then the render
    // clock is a buffer behind and a strafing shot would flash behind you.
    this.netView.events(evs, this.playerId, this.juice, this.localPose());
    this.arenaEntities?.events(evs, this.playerId, this.juice);
    this.coopView?.events(evs, this.playerId, this.juice);
    for (const e of evs) {
      if (e[0] === EV.Shot && e[4] !== this.playerId) {
        this.fireReveal.set(e[4], this.time.now);
      }
      if (e[0] === EV.Hit && e[4] === this.playerId && e[3] > 0) {
        const srcId = e[5];
        let sx = e[1];
        let sy = e[2];
        if (srcId > 0 && srcId !== this.playerId) {
          this.fireReveal.set(srcId, this.time.now);
          const src = this.sampled.get(srcId) ?? this.interpolator.sampleAt(this.visualClock).get(srcId);
          if (src && src[1] === ENT.Player) {
            sx = src[2];
            sy = src[3];
          }
        }
        const angle = incomingAngle(sx, sy, this.predictor.renderX, this.predictor.renderY);
        if (angle !== null) {
          this.hitMarks.push({ angle, until: this.time.now + 900 });
          if (this.hitMarks.length > 6) this.hitMarks.shift();
        }
      }
      if (e[0] === EV.BossDeath && this.coop) {
        this.slowUntil = this.time.now + 1200;
        this.rig.focusZoom(1.35, 1500);
        this.juice.flash(C.white, 0.55, 450);
      }
      if (e[0] === EV.Slowmo && !this.coop) {
        this.slowUntil = this.time.now + 1200;
        this.rig.focusZoom(1.35, 1500);
        this.juice.flash(C.white, 0.5, 380);
        // Pitch-shifted stinger sells the time drop.
        Sfx.play('round_stinger', { pitch: 0.5 });
        Sfx.play('explosion', { pitch: 0.4, volume: 0.5 });
      }
      if (e[0] === EV.Crumble && e[3] === 1) {
        this.arena.setTile(e[1], e[2], Tile.Lava);
      }
      if ((e[0] === EV.CrateBreak || e[0] === EV.Explosion) && e[4] > 0) {
        this.arena.breakProp(e[4]);
        this.predictor.breakProp(e[4]);
      }
      if (e[0] !== EV.Kill) continue;
      const killer = this.netView.nameOf(e[3]);
      const victim = this.netView.nameOf(e[4]);
      this.feed.unshift({ text: `${killer} ▸ ${victim}`, until: this.time.now + 4500 });
      if (this.feed.length > 4) this.feed.length = 4;
    }
  }

  private onStatus(status: string): void {
    if (status === 'reconnecting') {
      this.setStatus('RECONNECTING TO HOST…', C.gold);
    } else if (status === 'failed') {
      this.setStatus('CONNECTION LOST', C.blood);
      this.time.delayedCall(1600, () => this.exitToMenu());
    } else if (status === 'open') {
      this.setStatus('', C.gold, 1);
    }
  }

  /** Backgrounding freezes the client (inputs stop) and returning runs a 3-2-1. */
  private onVisibility = (): void => {
    if (document.hidden) this.pauseForBackground();
    else this.resumeFromBackground();
  };

  private pauseForBackground(): void {
    if (this.resumeTimer !== null) {
      window.clearTimeout(this.resumeTimer);
      this.resumeTimer = null;
    }
    if (!this.scene.isActive() || this.pausedForBackground) return;
    this.pausedForBackground = true;
    this.status = 'PAUSED';
    this.statusColor = C.steel;
    this.statusUntil = 0;
    this.scene.pause();
  }

  private resumeFromBackground(): void {
    if (this.pausedForBackground) this.resumeCountdown(3);
  }

  /** Android back / ESC: freeze the local view; the host keeps simulating. */
  /** Android back opens the local pause overlay. */
  handleBack(): boolean {
    this.openPause();
    return true;
  }

  private openPause(): void {
    if (this.exiting || this.pausedForBackground || this.scene.isPaused()) return;
    if (this.scene.isActive('Pause')) return;
    const hud = this.coop ? 'CoopHud' : 'PvpHud';
    this.scene.launch('Pause', { game: 'NetGame', hud });
    this.scene.pause(hud);
    this.scene.pause();
  }

  private resumeCountdown(n: number): void {
    if (this.resumeTimer !== null) return;
    if (n > 0) {
      this.status = `RESUMING IN ${n}…`;
      this.statusColor = C.gold;
      this.statusUntil = 0;
      this.resumeTimer = window.setTimeout(() => {
        this.resumeTimer = null;
        this.resumeCountdown(n - 1);
      }, 1000);
      return;
    }
    this.pausedForBackground = false;
    this.scene.resume();
    this.setStatus('', C.gold, 1);
    Sfx.unlock();
  }

  setStatus(text: string, color: number = C.gold, ms = 0): void {
    this.status = text;
    this.statusColor = color;
    this.statusUntil = ms > 0 ? this.time.now + ms : 0;
  }

  override update(time: number, delta: number): void {
    if (this.fatal || !this.match || !this.predictor) return;
    const dt = Math.min(delta / 1000, 0.05);
    const cam = this.cameras.main;
    const body = this.predictor.body;
    const frame = this.controls.read(body.x, body.y, cam);

    // Boss-death slow motion: the presentation clock lags the server, then
    // catches up smoothly so remote bodies (and the boss) visibly crawl.
    const slow = this.time.now < this.slowUntil;
    const serverNowTarget = session.serverNow();
    const delay = this.interpolator.delayFor(
      this.coop ? INTERP_DELAY_MS : PVP_INTERP_DELAY_MS,
    );
    // Track the sample time directly, so a growing adaptive delay does not
    // yank the render target forward. The clock eases toward it and never
    // rewinds; see advanceRenderClock.
    const desired = serverNowTarget - delay;
    this.visualClock = advanceRenderClock(
      this.visualClock,
      desired,
      delta,
      slow ? 0.25 : 1,
      // While the effect runs, let the clock genuinely crawl (that is the
      // effect). The moment it ends the clock snaps back onto the target, so
      // the next second is not played against a stale world.
      slow ? Infinity : undefined,
    );
    const ents = this.interpolator.sampleAt(this.visualClock);
    this.sampled = ents;
    const due = takeDueEventBatches(this.eventQueue, this.visualClock);
    if (due.length > 0) this.handleEvents(due);

    // Aim is manual only: take the pad heading verbatim while the thumb is
    // outside the dead zone, otherwise keep the last facing. No snap assist and
    // no server-side re-aim, so the muzzle, the reticle and the bullet can never
    // disagree.
    if (frame.aimActive) this.aim = frame.aimAngle;

    let btn = 0;
    if (frame.firing) btn |= BTN.FIRE;
    if (frame.dashPressed) this.dashUntil = this.time.now + 120;
    if (this.coop) {
      if (frame.interact) btn |= BTN.INTERACT;
      if (frame.reloadPressed) this.reloadUntil = this.time.now + 180;
      if (frame.swapPressed) this.net.send({ t: 'swap', slot: this.you.active === 0 ? 1 : 0 });
    } else if (frame.reloadPressed || frame.interactPressed) {
      this.reloadUntil = this.time.now + 180;
    }
    if (this.time.now < this.dashUntil) btn |= BTN.DASH;
    if (this.time.now < this.reloadUntil) btn |= BTN.RELOAD;
    if (frame.aimActive) btn |= BTN.AIM_ACTIVE;
    const ax = Math.cos(this.aim);
    const ay = Math.sin(this.aim);

    // Round intro, draft, result and the kill slow-motion all freeze the
    // authoritative body. Predicting through them made the local knight walk
    // away from the server and snap back when the fight resumed.
    const locked = this.inputLocked();
    const moveX = locked ? 0 : frame.moveX;
    const moveY = locked ? 0 : frame.moveY;
    if (locked) {
      btn = 0;
      this.predictor.clearPending();
    }

    this.acc += dt;
    let steps = 0;
    // The server rewinds targets by this much when resolving a shot, so the
    // bullet checks the world the shooter actually saw: half the round trip
    // plus the *real* offset between "now" and the frame on screen. Using the
    // nominal delay here instead would miss by however far the render clock is
    // still catching up (up to a tick), and shots aimed at a moving target
    // would land behind it.
    const lagMs = Math.round(
      session.net.rtt / 2 + Math.max(0, serverNowTarget - this.visualClock),
    );
    while (this.acc >= DT && steps < 4) {
      this.acc -= DT;
      steps++;
      this.seq++;
      if (!locked) this.predictor.apply({ seq: this.seq, mx: moveX, my: moveY, btn });
      this.net.send({
        t: 'input',
        seq: this.seq,
        mx: moveX,
        my: moveY,
        ax,
        ay,
        btn,
        dt: 1,
        lag: lagMs,
      });
    }
    if (steps === 4) this.acc = 0;
    this.predictor.afterSteps(steps);
    this.predictor.setRenderAlpha(this.acc / DT);
    this.predictor.decayVisual(dt);

    // Your bullets come off the delayed render clock while your knight is
    // drawn at "now", so strafing made every shot look like it left from
    // behind you. Move them onto your clock, minus the part of a tick the
    // drawn knight itself is still smoothing through.
    leadOwnBullets(ents, this.playerId, serverNowTarget - this.visualClock - (DT - this.acc) * 1000);

    const local = (ents.get(this.playerId) ?? this.fallbackEnt()).slice() as Ent;
    const b = this.predictor.body;
    const rx = this.predictor.renderX;
    const ry = this.predictor.renderY;
    local[2] = rx;
    local[3] = ry;
    local[4] = b.vx;
    local[5] = b.vy;
    local[6] = this.aim;
    local[7] = this.you.hp;
    local[8] = this.you.maxHp;
    const speedNow = Math.hypot(b.vx, b.vy);
    if (speedNow > 24) this.localMoving = true;
    else if (speedNow < 8) this.localMoving = false;
    local[9] = !this.you.alive ? 3 : b.dashTime > 0 ? 2 : this.localMoving ? 1 : 0;
    ents.set(this.playerId, local);

    const revivePct = this.revivePct;
    revivePct.clear();
    if (this.coop && this.run) {
      for (const mate of this.run.party) {
        if (mate.downed) revivePct.set(mate.id, mate.reviveProgress);
      }
    }
    this.netView.sync(ents, this.playerId, dt, revivePct);
    this.drawHitMarks(rx, ry);
    if (this.coop) {
      this.matePos = null;
      this.spectatePos = null;
      this.downedPos.clear();
      for (const [id, e] of ents) {
        if (id === this.playerId || e[1] !== ENT.Player) continue;
        if (e[9] === 4) {
          this.matePos = { x: e[2], y: e[3] };
          this.downedPos.set(id, { x: e[2], y: e[3] });
        } else if (e[9] <= 2 && !this.spectatePos) {
          this.spectatePos = { x: e[2], y: e[3] };
        }
      }
      const follow = this.you.downed || !this.you.alive
        ? (this.spectatePos ?? this.matePos)
        : null;
      if (follow) this.rig.update(dt, follow.x, follow.y, 0, 0, this.aim);
      else this.rig.update(dt, rx, ry, b.vx, b.vy, this.aim);
      this.interactHint = this.hintAt(b.x, b.y);
      this.coopView?.sync(ents, dt, time);
      this.coopView?.update(time);
      this.dungeon?.update(time, this.run?.roomId ?? 0);
    } else {
      this.rig.update(dt, rx, ry, b.vx, b.vy, this.aim);
      this.arena.update(time);
      this.arenaEntities?.sync(ents, dt);
    }
    this.lighting?.update(time, rx, ry, this.cameras.main);
    this.ambient.update(dt, time);
    this.juice.update(dt);

    if (this.feed.length > 0) this.feed = this.feed.filter((f) => f.until > this.time.now);
    if (this.statusUntil > 0 && this.time.now >= this.statusUntil) this.setStatus('', C.gold, 1);
  }

  /** True while the authoritative body cannot move, so prediction must hold still. */
  private inputLocked(): boolean {
    if (this.coop) return this.run?.result != null;
    const pvp = this.pvp;
    if (!pvp) return false;
    if (pvp.phase !== 'fight' && pvp.phase !== 'sudden') return true;
    return pvp.slowmoMs > 0;
  }

  skillOf(id: number): number {
    return this.netView.skillOf(id);
  }

  /** The host's room name, e.g. "Ace's Room". Never an invite code. */
  get roomLabel(): string {
    const room = this.net?.room;
    const host = room?.players.find((p) => p.id === room.hostId);
    return roomName(host?.name ?? '');
  }

  choosePerk(index: number): void {
    if (!this.pvp?.draft || this.pvp.draft.order[this.pvp.draft.current] !== this.playerId) return;
    this.net.send({ t: 'choose', index });
    Sfx.play('ui_confirm');
  }

  requestRematch(): void {
    this.net.send({ t: 'rematch' });
    Sfx.play('ui_click');
  }

  /** The generated floor, for HUD minimap markers. */
  dungeonFloor(): DungeonFloor | null {
    return this.coop ? (this.map as DungeonFloor) : null;
  }

  /** Arena map for the PvP radar. */
  currentMap(): MapDef {
    return this.map;
  }

  /** Where the local knight is drawn right now. */
  localPose(): { x: number; y: number; aim: number } {
    return { x: this.predictor.renderX, y: this.predictor.renderY, aim: this.aim };
  }

  /**
   * Visible players for the radar. Knights close by are always drawn; distant
   * ones only for a moment after they fire, so a far shooter cannot be tracked
   * across the arena for free.
   */
  radarBlips(): RadarBlip[] {
    const out: RadarBlip[] = [];
    const now = this.time.now;
    const px = this.predictor.renderX;
    const py = this.predictor.renderY;
    for (const [id, e] of this.sampled) {
      if (id === this.playerId || e[1] !== ENT.Player) continue;
      if (e[10] & ENT_FLAG.Hidden) continue;
      const dist = Math.hypot(e[2] - px, e[3] - py);
      const shotAt = this.fireReveal.get(id);
      if (shotAt !== undefined && now - shotAt > RADAR_REVEAL_MS) {
        this.fireReveal.delete(id);
      }
      const firing = shotAt !== undefined && now - shotAt <= RADAR_REVEAL_MS;
      if (dist > RADAR_NEAR_RANGE && !firing) continue;
      out.push({ x: e[2], y: e[3], aim: e[6], alive: e[7] > 0 && e[9] !== 3 });
    }
    return out;
  }

  /** Paint the shot-direction ring around the local knight. */
  private drawHitMarks(x: number, y: number): void {
    const g = this.hitMarkG;
    if (!g) return;
    const now = this.time.now;
    this.hitMarks = this.hitMarks.filter((m) => m.until > now);
    g.clear();
    for (const m of this.hitMarks) {
      const fade = Phaser.Math.Clamp((m.until - now) / 550, 0, 1);
      const a = m.angle;
      g.lineStyle(6, C.blood, 0.55 * fade);
      g.beginPath();
      g.arc(x, y, 46, a - 0.42, a + 0.42, false);
      g.strokePath();
      g.lineStyle(2, C.ember, 0.8 * fade);
      g.beginPath();
      g.arc(x, y, 46, a - 0.42, a + 0.42, false);
      g.strokePath();
      const px = x + Math.cos(a) * 34;
      const py = y + Math.sin(a) * 34;
      const nx = Math.cos(a + Math.PI / 2);
      const ny = Math.sin(a + Math.PI / 2);
      g.fillStyle(C.ember, 0.9 * fade);
      g.fillTriangle(
        px + Math.cos(a) * 8,
        py + Math.sin(a) * 8,
        px + nx * 6,
        py + ny * 6,
        px - nx * 6,
        py - ny * 6,
      );
    }
  }

  private hintAt(x: number, y: number): string {
    if (!this.coop || !this.run) return '';
    const floor = this.map as DungeonFloor;
    for (const prop of floor.props) {
      if (prop.kind !== 'chest' && prop.kind !== 'shrine') continue;
      if (Math.hypot(x - (prop.x + prop.w / 2), y - (prop.y + prop.h / 2)) > 58) continue;
      if (prop.kind === 'shrine') return 'HOLD GRAB FOR A BLESSING';
      return 'HOLD GRAB TO OPEN THE CACHE';
    }
    return '';
  }

  private fallbackEnt(): Ent {
    const b = this.predictor.body;
    const speed = Math.hypot(b.vx, b.vy);
    return [
      this.playerId,
      ENT.Player,
      this.predictor.renderX,
      this.predictor.renderY,
      b.vx,
      b.vy,
      this.aim,
      this.you.hp,
      this.you.maxHp,
      speed > 12 ? 1 : 0,
      0,
      0,
    ];
  }

  private showFatal(message: string): void {
    // The match camera is zoomed and follows the player, so park it before
    // drawing a world-space overlay that covers the full canvas. The update
    // loop must stop too, or CameraRig would move it again next frame.
    this.fatal = true;
    const cam = this.cameras.main;
    cam.stopFollow();
    cam.setZoom(RENDER_SCALE);
    cam.centerOn(gameWidth() / 2, VIEW_H / 2);
    const w = gameWidth();
    this.add.rectangle(w / 2, VIEW_H / 2, w, VIEW_H, C.void, 0.92).setDepth(1000);
    label(this, w / 2, VIEW_H / 2 - 20, message, {
      size: 14,
      color: C.blood,
      align: 'center',
    })
      .setOrigin(0.5)
      .setDepth(1001)
      .setWordWrapWidth(520);
    label(this, w / 2, VIEW_H / 2 + 30, 'TAP TO RETURN', {
      size: 11,
      color: C.silver,
      align: 'center',
    })
      .setOrigin(0.5)
      .setDepth(1001);
    this.input.once('pointerdown', () => this.scene.start('Menu'));
  }

  private recordPvp(winnerId: number | null, stats: { id: number; name: string; kills: number; deaths: number }[]): void {
    const mine = stats.find((s) => s.id === this.playerId);
    if (!mine) return;
    this.outcomeRecorded = true;
    const reward = recordMatch({
      mode: 'pvp',
      won: winnerId === this.playerId,
      kills: mine.kills,
      deaths: mine.deaths,
      floors: 0,
      durationMs: Date.now() - this.matchStartedAt,
    });
    this.announceReward(reward);
  }

  private recordCoop(run: NonNullable<NetGameScene['run']>): void {
    if (this.outcomeRecorded) return;
    this.outcomeRecorded = true;
    const mine = run.stats?.find((s) => s.id === this.playerId);
    const reward = recordMatch({
      mode: 'coop',
      won: run.result === 'victory',
      kills: mine?.kills ?? 0,
      deaths: 0,
      floors: Math.max(run.floor, this.bestFloor),
      durationMs: run.elapsedMs || Date.now() - this.matchStartedAt,
    });
    this.announceReward(reward);
  }

  private announceReward(reward: { xp: number; levelAfter: number; leveledUp: boolean }): void {
    const text = reward.leveledUp
      ? `LEVEL ${reward.levelAfter} · +${reward.xp} XP`
      : `+${reward.xp} XP · LEVEL ${reward.levelAfter}`;
    this.setStatus(text, C.gold, 4500);
  }

  backToLobby(): void {
    if (this.exiting) return;
    this.exiting = true;
    Sfx.play('ui_click');
    this.scene.stop('Pause');
    this.scene.stop('NetHud');
    this.scene.stop('PvpHud');
    this.scene.stop('CoopHud');
    this.scene.start('Lobby');
  }

  exitToMenu(): void {
    if (this.exiting) return;
    this.exiting = true;
    session.leave();
    Sfx.play('ui_click');
    this.scene.stop('Pause');
    this.scene.stop('NetHud');
    this.scene.stop('PvpHud');
    this.scene.stop('CoopHud');
    this.scene.start('Menu');
  }
}
