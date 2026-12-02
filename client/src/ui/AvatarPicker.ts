import Phaser from 'phaser';
import {
  LOOK_SLOTS,
  decodeLook,
  encodeLook,
  getBack,
  getFace,
  getHeadwear,
  getHeld,
  getOutfit,
  getSkin,
  getTrail,
  isLookUnlocked,
  lookSlotItems,
  type CosmeticDef,
  type Look,
  type LookSlot,
} from '@shared';
import { C, RARITY_COLOR } from '../art/palette';
import { label } from './theme';

export interface AvatarPickerOpts {
  look: number;
  level: number;
  onPick: (slot: LookSlot, id: number) => void;
  onLocked: (name: string, level: number) => void;
  onSummary: (text: string) => void;
}

const GAP = 6;
const TABS_Y = 100;
const TAB_H = 24;
const GRID_Y = 136;
const COLS = 5;
const CELL_W = 111;
const CELL_H = 54;
const ROW_GAP = 8;

function itemName(slot: LookSlot, id: number): string {
  switch (slot) {
    case 'skin':
      return getSkin(id).name;
    case 'outfit':
      return getOutfit(id).name;
    case 'headwear':
      return getHeadwear(id).name;
    case 'face':
      return getFace(id).name;
    case 'back':
      return getBack(id).name;
    case 'held':
      return getHeld(id).name;
    case 'trail':
      return getTrail(id).name;
  }
}

/**
 * Seven-slot cosmetic browser for the profile screen. A tab row picks the
 * slot, and the grid below lists every item in it with its unlock level.
 * Everything is kept in one list so a look or level change rebuilds cleanly.
 */
export class AvatarPicker {
  private objects: Phaser.GameObjects.GameObject[] = [];
  private look: number;
  private level: number;
  private slot: LookSlot = 'skin';

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly x: number,
    private readonly opts: AvatarPickerOpts,
  ) {
    this.look = opts.look;
    this.level = opts.level;
    this.rebuild();
  }

  update(look: number, level: number): void {
    this.look = look;
    this.level = level;
    this.rebuild();
  }

  destroy(): void {
    for (const obj of this.objects) obj.destroy();
    this.objects = [];
  }

  private rebuild(): void {
    this.destroy();
    const look = decodeLook(this.look);
    this.drawTabs();
    this.drawGrid(look[this.slot]);
    this.opts.onSummary(this.summary(look));
  }

  private drawTabs(): void {
    const tabW = (this.width() - GAP * (LOOK_SLOTS.length - 1)) / LOOK_SLOTS.length;
    LOOK_SLOTS.forEach(({ slot, label: text }, i) => {
      const x = this.x + i * (tabW + GAP);
      const on = slot === this.slot;
      const g = this.scene.add.graphics();
      g.fillStyle(on ? C.ink : C.void, on ? 1 : 0.55);
      g.fillRoundedRect(x, TABS_Y, tabW, TAB_H, 7);
      g.lineStyle(on ? 2 : 1, on ? C.gold : C.steel, on ? 1 : 0.4);
      g.strokeRoundedRect(x + 0.75, TABS_Y + 0.75, tabW - 1.5, TAB_H - 1.5, 7);
      this.add(g);
      this.add(
        label(this.scene, x + tabW / 2, TABS_Y + TAB_H / 2, text, {
          size: 8,
          color: on ? C.gold : C.steel,
          bold: on,
          align: 'center',
          letterSpacing: 1,
        }).setOrigin(0.5),
      );
      const zone = this.scene.add
        .zone(x, TABS_Y, tabW, TAB_H)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        if (this.slot === slot) return;
        this.slot = slot;
        this.rebuild();
      });
      this.add(zone);
    });
  }

  private drawGrid(activeId: number): void {
    const items = lookSlotItems(this.slot);
    items.forEach((item, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const x = this.x + col * (CELL_W + GAP);
      const y = GRID_Y + row * (CELL_H + ROW_GAP);
      const on = item.id === activeId;
      const open = isLookUnlocked(this.slot, item.id, this.level);
      const rarity = RARITY_COLOR[item.rarity] ?? C.steel;

      const g = this.scene.add.graphics();
      g.fillStyle(on ? C.ink : C.void, on ? 1 : 0.55);
      g.fillRoundedRect(x, y, CELL_W, CELL_H, 8);
      g.lineStyle(on ? 2 : 1, on ? C.gold : C.steel, on ? 1 : 0.4);
      g.strokeRoundedRect(x + 0.75, y + 0.75, CELL_W - 1.5, CELL_H - 1.5, 8);
      g.fillStyle(open ? rarity : C.stone, open ? 0.9 : 0.5);
      g.fillCircle(x + 14, y + 15, 4);
      this.add(g);

      this.add(
        label(this.scene, x + 24, y + 8, itemName(this.slot, item.id), {
          size: 9,
          color: !open ? C.steel : on ? C.gold : C.bone,
          bold: on,
        }).setWordWrapWidth(CELL_W - 32),
      );
      if (!open) {
        this.add(
          label(this.scene, x + 24, y + 33, `LEVEL ${item.unlockLevel}`, {
            size: 7,
            color: C.ember,
            letterSpacing: 1,
          }),
        );
      } else if (on) {
        this.add(
          label(this.scene, x + 24, y + 33, 'EQUIPPED', {
            size: 7,
            color: C.gold,
            letterSpacing: 1,
          }),
        );
      }

      const zone = this.scene.add
        .zone(x, y, CELL_W, CELL_H)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        if (!open) return this.opts.onLocked(item.name, item.unlockLevel);
        if (item.id === activeId) return;
        this.opts.onPick(this.slot, item.id);
      });
      this.add(zone);
    });
  }

  private summary(look: Look): string {
    const parts = LOOK_SLOTS.map(({ slot }) => {
      const def: CosmeticDef = lookSlotItems(slot)[look[slot]] ?? lookSlotItems(slot)[0]!;
      return def.name.toUpperCase();
    });
    const packed = encodeLook(look);
    return `LOOK ${packed.toString(16).toUpperCase()}  ·  ${parts.join('  ·  ')}`;
  }

  private width(): number {
    return 580;
  }

  private add(obj: Phaser.GameObjects.GameObject): void {
    this.objects.push(obj);
  }
}
