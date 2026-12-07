import Phaser from 'phaser';
import {
  ARENA_IDS,
  ARENA_NAMES,
  VIEW_H,
  buildArena,
  isArenaId,
  type ArenaId,
  type MapDef,
} from '@shared';
import { C, css } from '../art/palette';
import { Sfx } from '../audio/sfx';
import { drawMapPreview, mapTraits } from '../game/mapPreview';
import { session } from '../net/Session';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiLeft, uiWidth } from '../view';

export type MapsMode = 'solo' | 'pvp';

interface MapsData {
  mode?: MapsMode;
  from?: string;
  /** The ballot this player already cast (PvP). */
  current?: string;
  /** The host's authoritative pick (PvP). */
  hostPick?: string;
}

interface ArenaCard {
  bg: Phaser.GameObjects.Graphics;
  name: Phaser.GameObjects.Text;
  trait: Phaser.GameObjects.Text;
  badge?: Phaser.GameObjects.Text;
  check: Phaser.GameObjects.Text;
  zone: Phaser.GameObjects.Zone;
}

const TAGLINES: Record<ArenaId, string> = {
  foundry: 'A forge floor split by lava and spike runs.',
  ruins: 'Temple stones over a sunken chasm plaza.',
  park: 'Bright lawns, ponds and a bandstand plaza.',
};

const CARD_X = 620;
const CARD_W = 300;
const CARD_Y = 126;
const CARD_H = 100;
const CARD_GAP = 10;

/**
 * One reusable map browser. Solo battle royale uses it to pick the arena; the
 * PvP lobby opens the same screen to cast a vote. It reads the real `MapDef`
 * so previews cannot drift from the maps the server builds.
 */
export class MapsScene extends Phaser.Scene {
  private mode: MapsMode = 'solo';
  private from = 'Menu';
  private selected: ArenaId = 'foundry';
  private current = '';
  private hostPick = '';

  private preview: Phaser.GameObjects.Graphics | null = null;
  private cards: ArenaCard[] = [];
  private previewName!: Phaser.GameObjects.Text;
  private previewTag!: Phaser.GameObjects.Text;
  private action!: { text: Phaser.GameObjects.Text; setActive: (on: boolean) => void };
  private mapCache = new Map<ArenaId, MapDef>();

  constructor() {
    super('Maps');
  }

  init(data: MapsData = {}): void {
    this.mode = data.mode === 'pvp' ? 'pvp' : 'solo';
    this.from = data.from ?? 'Menu';
    this.current = isArenaId(data.current) ? data.current : '';
    this.hostPick = isArenaId(data.hostPick) ? data.hostPick : '';
    const fallback = isArenaId(this.current) ? this.current : isArenaId(this.hostPick) ? this.hostPick : 'foundry';
    this.selected = fallback;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(C.void);
    centerUiCamera(this.cameras.main);
    this.scene.bringToTop();
    this.mapCache.clear();
    this.cards = [];
    this.preview = null;

    this.drawBackdrop();
    this.drawHeader();
    this.buildPreviewPanel();
    this.buildCards();
    this.select(this.selected);
    this.cameras.main.fadeIn(180, 11, 14, 20);
  }

  handleBack(): boolean {
    this.close();
    return true;
  }

  private drawBackdrop(): void {
    const g = this.add.graphics();
    g.fillStyle(0x10141d, 1);
    g.fillRect(uiLeft(), 0, uiWidth(), VIEW_H);
    for (let y = 0; y < VIEW_H; y += 18) {
      g.fillStyle(C.ink, 0.35);
      g.fillRect(uiLeft(), y, uiWidth(), 1);
    }
    g.fillStyle(C.void, 0.5);
    g.fillRect(uiLeft(), 0, uiWidth(), 92);
  }

  private drawHeader(): void {
    label(this, 24, 18, '‹ BACK', { size: 11, color: C.silver })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        Sfx.play('ui_click');
        this.close();
      });

    label(this, 480, 20, 'MAPS', {
      size: 24,
      color: C.gold,
      bold: true,
      align: 'center',
      letterSpacing: 5,
    }).setOrigin(0.5);
    label(this, 480, 54, this.mode === 'pvp' ? 'VOTE FOR THE NEXT ARENA' : 'CHOOSE YOUR BATTLEGROUND', {
      size: 9,
      color: C.steel,
      align: 'center',
      letterSpacing: 2,
    }).setOrigin(0.5);

    label(this, 936, 24, this.mode === 'pvp' ? 'PVP' : 'BATTLE ROYALE', {
      size: 10,
      color: this.mode === 'pvp' ? C.ember : C.gold,
      bold: true,
      align: 'right',
      letterSpacing: 2,
    }).setOrigin(1, 0);
  }

  private buildPreviewPanel(): void {
    panel(this, 24, 92, 560, 420, C.ink, 0.88);
    label(this, 40, 106, 'PREVIEW', { size: 9, color: C.steel, letterSpacing: 2 });
    this.previewName = label(this, 40, 120, '', {
      size: 18,
      color: C.bone,
      bold: true,
      letterSpacing: 1,
    });
    this.previewTag = label(this, 40, 146, '', { size: 9, color: C.silver });
  }

  private drawPreview(): void {
    const map = this.map();
    this.preview?.destroy();
    this.preview = drawMapPreview(this, map, 40, 172, 528, 324);
    this.previewName.setText(ARENA_NAMES[this.selected]);
    this.previewTag.setText(TAGLINES[this.selected]);
  }

  private buildCards(): void {
    panel(this, 604, 92, 332, 420, C.ink, 0.88);
    label(this, 620, 106, 'ARENAS', { size: 9, color: C.steel, letterSpacing: 2 });

    ARENA_IDS.forEach((id, i) => {
      const y = CARD_Y + i * (CARD_H + CARD_GAP);
      const bg = this.add.graphics();
      const name = label(this, CARD_X + 14, y + 14, ARENA_NAMES[id], {
        size: 14,
        color: C.bone,
        bold: true,
        letterSpacing: 1,
      });
      const trait = label(this, CARD_X + 14, y + 42, mapTraits(this.mapFor(id)), {
        size: 8,
        color: C.gold,
        letterSpacing: 1,
      });
      const check = label(this, CARD_X + CARD_W - 18, y + 14, '', {
        size: 13,
        color: C.gold,
        bold: true,
        align: 'right',
      }).setOrigin(1, 0);
      const badgeText =
        id === this.hostPick ? 'HOST PICK' : id === this.current && this.current ? 'YOUR VOTE' : '';
      const badge = badgeText
        ? label(this, CARD_X + CARD_W - 14, y + 72, badgeText, {
            size: 8,
            color: id === this.hostPick ? C.gold : C.leaf,
            bold: true,
            align: 'right',
            letterSpacing: 1,
          }).setOrigin(1, 0)
        : undefined;
      const zone = this.add
        .zone(CARD_X, y, CARD_W, CARD_H)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        Sfx.play('ui_click');
        this.select(id);
      });
      this.cards.push({ bg, name, trait, badge, check, zone });
    });

    this.action = button(
      this,
      620,
      464,
      300,
      40,
      this.mode === 'pvp' ? 'VOTE FOR THIS MAP' : 'DROP INTO THIS ARENA',
      () => this.confirm(),
      C.gold,
    );
    this.paintCards();
  }

  private paintCards(): void {
    ARENA_IDS.forEach((id, i) => {
      const card = this.cards[i];
      if (!card) return;
      const y = CARD_Y + i * (CARD_H + CARD_GAP);
      const on = id === this.selected;
      card.bg.clear();
      card.bg.fillStyle(C.void, on ? 0.85 : 0.5);
      card.bg.fillRoundedRect(CARD_X, y, CARD_W, CARD_H, 10);
      card.bg.fillStyle(on ? C.gold : C.white, on ? 0.12 : 0.03);
      card.bg.fillRoundedRect(CARD_X + 3, y + 3, CARD_W - 6, CARD_H - 6, 8);
      card.bg.lineStyle(on ? 2 : 1, on ? C.gold : C.steel, on ? 1 : 0.35);
      card.bg.strokeRoundedRect(CARD_X + 0.75, y + 0.75, CARD_W - 1.5, CARD_H - 1.5, 10);
      card.bg.fillStyle(on ? C.gold : C.steel, on ? 0.9 : 0.3);
      card.bg.fillRect(CARD_X, y + 12, 3, CARD_H - 24);
      card.name.setColor(css(on ? C.gold : C.bone));
      card.check.setText(on ? '✓' : '');
    });
  }

  private select(id: ArenaId): void {
    this.selected = id;
    this.paintCards();
    this.drawPreview();
    this.action.text.setText(this.mode === 'pvp' ? 'VOTE FOR THIS MAP' : 'DROP INTO THIS ARENA');
    this.action.setActive(id === this.current);
  }

  private mapFor(id: ArenaId): MapDef {
    let map = this.mapCache.get(id);
    if (!map) {
      map = buildArena(id);
      this.mapCache.set(id, map);
    }
    return map;
  }

  private map(): MapDef {
    return this.mapFor(this.selected);
  }

  private confirm(): void {
    Sfx.play('ui_confirm');
    if (this.mode === 'pvp') {
      session.net.send({ t: 'vote', arenaId: this.selected });
      if (this.from === 'Lobby') {
        if (this.scene.isPaused('Lobby')) this.scene.resume('Lobby');
        this.scene.stop();
        return;
      }
      this.scene.start('Menu');
      return;
    }
    this.cameras.main.fadeOut(160, 11, 14, 20);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('Sandbox', { arenaId: this.selected });
    });
  }

  private close(): void {
    if (this.from === 'Lobby') {
      if (this.scene.isPaused('Lobby')) this.scene.resume('Lobby');
      this.scene.stop();
      return;
    }
    this.scene.start('Menu');
  }
}
