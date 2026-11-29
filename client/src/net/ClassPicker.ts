import Phaser from 'phaser';
import { CLASS_LIST, type ClassId } from '@shared';
import { C, css } from '../art/palette';
import { label, textStyle } from '../ui/theme';

/** Four class chips used by the host and join screens. */
export class ClassPicker {
  selected: ClassId;
  private scene: Phaser.Scene;
  private g: Phaser.GameObjects.Graphics;
  private texts: Phaser.GameObjects.Text[] = [];
  private x: number;
  private y: number;
  private w: number;
  private h: number;
  private onChange: (id: ClassId) => void;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    w: number,
    h: number,
    initial: ClassId,
    onChange: (id: ClassId) => void,
  ) {
    this.scene = scene;
    this.selected = initial;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.onChange = onChange;
    this.g = scene.add.graphics().setDepth(3);
    const gap = 8;
    const cw = (w - gap * 3) / 4;
    CLASS_LIST.forEach((def, i) => {
      const cx = x + i * (cw + gap);
      const t = label(scene, cx + cw / 2, y + h / 2, def.name.toUpperCase(), {
        size: 11,
        color: def.color,
        bold: true,
        align: 'center',
      })
        .setOrigin(0.5)
        .setDepth(4);
      this.texts.push(t);
      scene.add
        .zone(cx, y, cw, h)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          this.selected = def.id;
          this.draw();
          this.onChange(def.id);
        });
    });
    this.draw();
  }

  set(id: ClassId): void {
    this.selected = id;
    this.draw();
  }

  private draw(): void {
    const gap = 8;
    const cw = (this.w - gap * 3) / 4;
    this.g.clear();
    CLASS_LIST.forEach((def, i) => {
      const cx = this.x + i * (cw + gap);
      const on = def.id === this.selected;
      this.g.fillStyle(on ? 0x1d2532 : C.ink, on ? 1 : 0.8);
      this.g.fillRect(cx, this.y, cw, this.h);
      this.g.fillStyle(def.color, on ? 0.18 : 0.05);
      this.g.fillRect(cx + 3, this.y + 3, cw - 6, this.h - 6);
      this.g.lineStyle(on ? 2 : 1, on ? C.gold : C.steel, on ? 1 : 0.45);
      this.g.strokeRect(cx + 1, this.y + 1, cw - 2, this.h - 2);
      this.texts[i]?.setColor(css(on ? C.bone : def.color));
    });
    void this.scene;
    void textStyle;
  }
}
