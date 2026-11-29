import Phaser from 'phaser';
import { C, css } from '../art/palette';

export const FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

export function hex(color: number): string {
  return css(color);
}

export interface TextStyleOpts {
  size?: number;
  color?: number;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  stroke?: number;
  strokeThickness?: number;
  letterSpacing?: number;
  alpha?: number;
}

export function textStyle(opts: TextStyleOpts = {}): Phaser.Types.GameObjects.Text.TextStyle {
  const style: Phaser.Types.GameObjects.Text.TextStyle = {
    fontFamily: FONT,
    fontSize: `${opts.size ?? 14}px`,
    color: css(opts.color ?? C.bone),
    align: opts.align ?? 'left',
  };
  if (opts.bold) style.fontStyle = 'bold';
  if (opts.stroke !== undefined) {
    style.stroke = css(opts.stroke);
    style.strokeThickness = opts.strokeThickness ?? 3;
  }
  if (opts.letterSpacing !== undefined) style.letterSpacing = opts.letterSpacing;
  return style;
}

export function label(
  scene: Phaser.Scene,
  x: number,
  y: number,
  value: string,
  opts: TextStyleOpts = {},
): Phaser.GameObjects.Text {
  return scene.add.text(x, y, value, textStyle(opts));
}

export function panel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: number = C.ink,
  alpha = 0.82,
  border: number = C.steel,
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(C.void, alpha * 0.5);
  g.fillRect(x + 2, y + 3, w, h);
  g.fillStyle(fill, alpha);
  g.fillRect(x, y, w, h);
  g.lineStyle(1, border, 0.65);
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  g.lineStyle(1, C.void, 0.8);
  g.strokeRect(x - 1, y - 1, w + 2, h + 2);
  return g;
}

export function button(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  onClick: () => void,
  accent: number = C.gold,
): { bg: Phaser.GameObjects.Graphics; text: Phaser.GameObjects.Text; zone: Phaser.GameObjects.Zone; setActive: (on: boolean) => void } {
  const bg = scene.add.graphics();
  const draw = (hover: boolean): void => {
    bg.clear();
    bg.fillStyle(C.ink, 0.9);
    bg.fillRect(x, y, w, h);
    bg.lineStyle(2, accent, hover ? 1 : 0.7);
    bg.strokeRect(x + 1, y + 1, w - 2, h - 2);
    bg.fillStyle(accent, hover ? 0.18 : 0.08);
    bg.fillRect(x + 4, y + 4, w - 8, h - 8);
  };
  draw(false);
  const t = scene.add
    .text(x + w / 2, y + h / 2, text, textStyle({ size: 15, color: C.bone, align: 'center' }))
    .setOrigin(0.5);
  const zone = scene.add.zone(x, y, w, h).setOrigin(0, 0).setInteractive({ useHandCursor: true });
  zone.on('pointerover', () => draw(true));
  zone.on('pointerout', () => draw(false));
  zone.on('pointerdown', onClick);
  return {
    bg,
    text: t,
    zone,
    setActive: (on: boolean) => {
      t.setColor(css(on ? accent : C.bone));
    },
  };
}
