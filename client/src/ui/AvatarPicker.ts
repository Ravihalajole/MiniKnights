import Phaser from 'phaser';
import {
  AVATAR_COLORS,
  AVATAR_HATS,
  AVATAR_PATTERNS,
  CLASSES,
  decodeLook,
  isColorUnlocked,
  isHatUnlocked,
  isPatternUnlocked,
  type ClassId,
} from '@shared';
import { C } from '../art/palette';
import { label } from './theme';

export interface LookPatch {
  color?: number;
  pattern?: number;
  hat?: number;
}

export interface AvatarPickerOpts {
  classId: ClassId;
  look: number;
  level: number;
  onPick: (patch: LookPatch) => void;
  onLocked: (name: string, level: number) => void;
  onSummary: (text: string) => void;
}

const SWATCH_W = 54;
const SWATCH_H = 46;
const GAP = 6;
const COLOR_Y = 98;
const PATTERN_Y = 200;
const HAT_Y = 264;
const PATTERN_W = 140;
const HAT_W = 108;

/**
 * Colour swatches plus pattern and headgear rows for the profile screen. Keeps
 * every picker object in one list so a level/class/look change can rebuild the
 * row without leaking game objects.
 */
export class AvatarPicker {
  private objects: Phaser.GameObjects.GameObject[] = [];
  private classId: ClassId;
  private look: number;
  private level: number;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly x: number,
    private readonly opts: AvatarPickerOpts,
  ) {
    this.classId = opts.classId;
    this.look = opts.look;
    this.level = opts.level;
    this.rebuild();
  }

  update(classId: ClassId, look: number, level: number): void {
    this.classId = classId;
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
    // The bitmap knight's great helm is part of the artwork; hats would sit
    // inside it, so the slot is closed and the suit colour recolours the
    // whole armour instead.
    const hatless = this.classId === 'knight';
    const headgear = hatless ? 'GREAT HELM' : AVATAR_HATS[look.hat]!.name;
    this.opts.onSummary(
      `SUIT COLOUR  ·  ${AVATAR_COLORS[look.color]!.name}   ·   PATTERN ${AVATAR_PATTERNS[look.pattern]!.name}   ·   ${headgear}`,
    );

    AVATAR_COLORS.forEach((def) => {
      const index = def.id;
      const x = this.x + index * (SWATCH_W + GAP);
      const y = COLOR_Y;
      const locked = !isColorUnlocked(def.id, this.level);
      const active = def.id === look.color;
      const color = def.id === 0 ? CLASSES[this.classId].color : def.color;
      const g = this.scene.add.graphics();
      g.fillStyle(C.void, 0.55);
      g.fillRoundedRect(x + 1, y + 2, SWATCH_W, SWATCH_H, 9);
      g.fillStyle(C.ink, 0.95);
      g.fillRoundedRect(x, y, SWATCH_W, SWATCH_H, 9);
      g.lineStyle(active ? 2.5 : 1.5, active ? C.gold : C.steel, active ? 1 : 0.45);
      g.strokeRoundedRect(x + 0.75, y + 0.75, SWATCH_W - 1.5, SWATCH_H - 1.5, 9);
      g.fillStyle(color, locked ? 0.3 : 1);
      g.fillCircle(x + SWATCH_W / 2, y + 19, 13);
      g.fillStyle(C.white, locked ? 0.05 : 0.28);
      g.fillCircle(x + SWATCH_W / 2 - 4, y + 14, 5);
      if (locked) {
        g.fillStyle(C.void, 0.6);
        g.fillRoundedRect(x + 8, y + 30, SWATCH_W - 16, 12, 4);
      }
      this.add(g);
      this.add(
        label(this.scene, x + SWATCH_W / 2, y + 35, locked ? `LV ${def.level}` : def.name.slice(0, 6), {
          size: 7,
          color: locked ? C.silver : active ? C.gold : C.steel,
          bold: active,
          align: 'center',
        }).setOrigin(0.5),
      );
      const zone = this.scene.add.zone(x, y, SWATCH_W, SWATCH_H).setOrigin(0, 0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        if (locked) return this.opts.onLocked(def.name, def.level);
        this.opts.onPick({ color: def.id });
      });
      this.add(zone);
    });

    this.drawOptionRow(
      AVATAR_PATTERNS.map((p) => ({ id: p.id, name: p.name, level: p.level })),
      PATTERN_W,
      PATTERN_Y,
      (id) => this.opts.onPick({ pattern: id }),
      (id) => isPatternUnlocked(id, this.level),
      look.pattern,
    );
    if (hatless) {
      this.add(
        label(this.scene, this.x, HAT_Y + 8, 'GREAT HELM — HATS UNAVAILABLE', {
          size: 9,
          color: C.steel,
          letterSpacing: 1,
        }),
      );
      return;
    }
    this.drawOptionRow(
      AVATAR_HATS.map((h) => ({ id: h.id, name: h.name, level: h.level })),
      HAT_W,
      HAT_Y,
      (id) => this.opts.onPick({ hat: id }),
      (id) => isHatUnlocked(id, this.level),
      look.hat,
    );
  }

  private drawOptionRow(
    options: { id: number; name: string; level: number }[],
    width: number,
    y: number,
    onPick: (id: number) => void,
    unlocked: (id: number) => boolean,
    activeId: number,
  ): void {
    options.forEach((opt, i) => {
      const x = this.x + i * (width + GAP);
      const on = opt.id === activeId;
      const open = unlocked(opt.id);
      const g = this.scene.add.graphics();
      g.fillStyle(on ? C.ink : C.void, on ? 1 : 0.55);
      g.fillRoundedRect(x, y, width, 34, 8);
      g.lineStyle(on ? 2 : 1, on ? C.gold : C.steel, on ? 1 : 0.4);
      g.strokeRoundedRect(x + 0.75, y + 0.75, width - 1.5, 32.5, 8);
      this.add(g);
      this.add(
        label(this.scene, x + width / 2, y + 10, opt.name, {
          size: 9,
          color: !open ? C.steel : on ? C.gold : C.bone,
          bold: on,
          align: 'center',
          letterSpacing: 1,
        }).setOrigin(0.5, 0),
      );
      if (!open) {
        this.add(
          label(this.scene, x + width / 2, y + 22, `LV ${opt.level}`, {
            size: 7,
            color: C.ember,
            align: 'center',
          }).setOrigin(0.5, 0),
        );
      }
      const zone = this.scene.add.zone(x, y, width, 34).setOrigin(0, 0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        if (!open) return this.opts.onLocked(opt.name, opt.level);
        onPick(opt.id);
      });
      this.add(zone);
    });
  }

  private add(obj: Phaser.GameObjects.GameObject): void {
    this.objects.push(obj);
  }
}
