import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '@shared';
import { C } from '../art/palette';
import { PLAYER_DISPLAY_SCALE, ensurePlayerLook, playerKey } from '../art/sprites';
import { ART_INV } from '../art/pixel';
import { Sfx } from '../audio/sfx';
import { applyTouchSettings } from '../input/TouchControls';
import {
  buildControlLayout,
  type ControlKey,
  type ControlOffsets,
  type ControlSlot,
} from '../input/controlLayout';
import { loadSettings, saveSettings } from '../settings';
import { loadProfile } from '../profile';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiLeft, uiRight, uiWidth } from '../view';

const ICON: Record<ControlKey, string> = {
  fire: 'icon_fire',
  dash: 'icon_dash',
  swap: 'icon_swap',
  use: 'icon_grab',
};

const COLOR: Record<ControlKey, number> = {
  fire: C.ember,
  dash: C.ice,
  swap: C.gold,
  use: C.silver,
};

interface Handle {
  icon: Phaser.GameObjects.Image;
  zone: Phaser.GameObjects.Zone;
}

/**
 * Full-screen layout editor. The real HUD buttons are drawn over a mock arena
 * and dragged into place; offsets are saved per button and mirrored with the
 * left-handed setting.
 */
export class ControlsEditScene extends Phaser.Scene {
  private from = 'Settings';
  private offsets: ControlOffsets = {};
  private handles = new Map<ControlKey, Handle>();
  private g!: Phaser.GameObjects.Graphics;

  constructor() {
    super('ControlsEdit');
  }

  create(data: { from?: string } = {}): void {
    this.from = data.from ?? 'Settings';
    this.offsets = { ...loadSettings().controlOffsets };
    this.normalizeOffsets();
    centerUiCamera(this.cameras.main);
    this.scene.bringToTop();
    this.scene.pause(this.from);

    this.paintMockArena();
    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.void, 0.52);

    panel(this, VIEW_W / 2 - 200, 6, 400, 44, C.ink, 0.94);
    label(this, VIEW_W / 2, 20, 'DRAG THE BUTTONS', {
      size: 13,
      color: C.gold,
      bold: true,
      align: 'center',
      letterSpacing: 2,
    }).setOrigin(0.5);
    label(this, VIEW_W / 2, 37, 'THE LOOK PAD KEEPS THE EMPTY SIDE FREE', {
      size: 8,
      color: C.steel,
      align: 'center',
      letterSpacing: 1,
    }).setOrigin(0.5);

    button(this, uiLeft() + 16, 10, 130, 36, 'RESET', () => this.reset(), C.blood);
    button(this, uiRight() - 146, 10, 130, 36, 'DONE', () => this.close(), C.gold);

    this.g = this.add.graphics();
    const start = buildControlLayout(uiRight(), loadSettings().controlScale, loadSettings().leftHanded, this.offsets);
    for (const slot of start) this.createHandle(slot);
    this.redraw();

    this.input.keyboard?.on('keydown-ESC', () => this.close());
    this.input.keyboard?.on('keydown-BACKSPACE', () => this.close());
    Sfx.play('ui_click');
  }

  /**
   * Collapse any out-of-bounds saved offset back onto the visible edge, so the
   * first drag moves the button immediately instead of eating hidden slack.
   */
  private normalizeOffsets(): void {
    const s = loadSettings();
    const base = buildControlLayout(uiRight(), s.controlScale, s.leftHanded);
    const shown = buildControlLayout(uiRight(), s.controlScale, s.leftHanded, this.offsets);
    for (const b of base) {
      const slot = shown.find((x) => x.key === b.key);
      if (!slot) continue;
      const dx = slot.x - b.x;
      const dy = slot.y - b.y;
      if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) continue;
      const current = this.offsets[b.key] ?? { x: 0, y: 0 };
      this.offsets[b.key] = {
        x: Math.round(current.x + (s.leftHanded ? -dx : dx)),
        y: Math.round(current.y + dy),
      };
    }
  }

  private paintMockArena(): void {
    this.add
      .tileSprite(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, 'tile_floor_0')
      .setTileScale(ART_INV)
      .setDepth(-3);
    const wallY = 72;
    let i = 0;
    for (let x = uiLeft(); x < uiRight(); x += 32) {
      this.add.image(x + 16, wallY, `tile_wall_${i++ % 3}`).setScale(ART_INV).setDepth(-2);
    }
    const look = loadProfile().look;
    ensurePlayerLook(this, 'knight', look);
    this.add
      .image(VIEW_W / 2, VIEW_H / 2 + 40, playerKey('knight', 'down', 'idle', 0, look))
      .setScale(PLAYER_DISPLAY_SCALE)
      .setDepth(-1);
  }

  private createHandle(slot: ControlSlot): void {
    const icon = this.add.image(slot.x, slot.y, ICON[slot.key]).setScale(ART_INV).setDepth(12).setTint(C.bone);
    const zone = this.add
      .zone(slot.x, slot.y, slot.r * 2 + 24, slot.r * 2 + 24)
      .setInteractive({ draggable: true, useHandCursor: true });
    this.handles.set(slot.key, { icon, zone });

    zone.on('dragstart', () => {
      this.children.bringToTop(icon);
      icon.setTint(C.white);
    });
    zone.on('drag', (_p: Phaser.Input.Pointer, dragX: number, dragY: number) => {
      this.dragTo(slot.key, dragX, dragY);
    });
    zone.on('dragend', () => {
      icon.setTint(C.bone);
      this.persist();
    });
  }

  /** Move one button, converting the drag back into its stored offset. */
  private dragTo(key: ControlKey, worldX: number, worldY: number): void {
    const s = loadSettings();
    const layout = buildControlLayout(uiRight(), s.controlScale, s.leftHanded, this.offsets);
    const slot = layout.find((b) => b.key === key);
    if (!slot) return;

    const minX = uiLeft() + slot.r + 4;
    const maxX = uiRight() - slot.r - 4;
    const nextX = Phaser.Math.Clamp(worldX, minX, maxX);
    const nextY = Phaser.Math.Clamp(worldY, Math.max(56, slot.r + 4), VIEW_H - slot.r - 4);
    const dx = nextX - slot.x;
    const dy = nextY - slot.y;
    if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;

    const current = this.offsets[key] ?? { x: 0, y: 0 };
    this.offsets[key] = {
      x: Math.round(current.x + (s.leftHanded ? -dx : dx)),
      y: Math.round(current.y + dy),
    };
    this.redraw();
  }

  private redraw(): void {
    const s = loadSettings();
    const layout = buildControlLayout(uiRight(), s.controlScale, s.leftHanded, this.offsets);
    this.g.clear();
    for (const slot of layout) {
      this.g.fillStyle(C.void, 0.4);
      this.g.fillCircle(slot.x + 2, slot.y + 3, slot.r);
      this.g.fillStyle(COLOR[slot.key], 0.32);
      this.g.fillCircle(slot.x, slot.y, slot.r);
      this.g.fillStyle(C.white, 0.08);
      this.g.fillCircle(slot.x, slot.y - slot.r * 0.26, slot.r * 0.66);
      this.g.lineStyle(2.5, COLOR[slot.key], 0.95);
      this.g.strokeCircle(slot.x, slot.y, slot.r);
      this.g.lineStyle(1, C.white, 0.18);
      this.g.strokeCircle(slot.x, slot.y, slot.r - 5);

      const h = this.handles.get(slot.key);
      if (!h) continue;
      const size = Math.round(slot.r * 1.5);
      h.icon.setPosition(slot.x, slot.y).setDisplaySize(size, size);
      h.zone.setPosition(slot.x, slot.y).setSize(slot.r * 2 + 24, slot.r * 2 + 24);
    }
  }

  private reset(): void {
    Sfx.play('ui_click');
    this.offsets = {};
    this.redraw();
    this.persist();
  }

  private persist(): void {
    saveSettings({ controlOffsets: this.offsets });
    applyTouchSettings();
  }

  private close(): void {
    this.persist();
    Sfx.play('ui_confirm');
    this.scene.resume(this.from);
    this.scene.stop();
  }

  /** Android back returns to the controls options. */
  handleBack(): boolean {
    this.close();
    return true;
  }
}
