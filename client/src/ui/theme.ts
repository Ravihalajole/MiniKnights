import Phaser from 'phaser';
import { RENDER_SCALE } from '@shared';
import { C, css } from '../art/palette';

/**
 * Rounded UI stack: a soft geometric sans (falls back to the platform UI font)
 * with pill buttons, layered shadows and a single warm accent. This replaces
 * the older hard-cornered monospace panels.
 */
export const FONT =
  'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';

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
    // Render text at the same density as the backing store so it stays crisp
    // when the UI camera scales the 960×540 layout up.
    resolution: RENDER_SCALE,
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
  // Layered drop shadow for depth.
  g.fillStyle(C.void, alpha * 0.35);
  g.fillRoundedRect(x + 3, y + 5, w, h, 12);
  g.fillStyle(C.void, alpha * 0.4);
  g.fillRoundedRect(x + 1, y + 2, w, h, 12);
  // Panel body with a subtle top sheen.
  g.fillStyle(fill, alpha);
  g.fillRoundedRect(x, y, w, h, 12);
  g.fillStyle(C.white, 0.04);
  g.fillRoundedRect(x + 2, y + 2, w - 4, Math.max(6, h * 0.28), 10);
  g.lineStyle(1.5, border, 0.55);
  g.strokeRoundedRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, 12);
  g.lineStyle(1, C.void, 0.75);
  g.strokeRoundedRect(x - 1, y - 1, w + 2, h + 2, 13);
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
  const r = Math.min(14, h / 2);
  const draw = (hover: boolean): void => {
    bg.clear();
    bg.fillStyle(C.void, 0.35);
    bg.fillRoundedRect(x + 2, y + 3, w, h, r);
    bg.fillStyle(C.ink, 0.94);
    bg.fillRoundedRect(x, y, w, h, r);
    bg.fillStyle(accent, hover ? 0.24 : 0.12);
    bg.fillRoundedRect(x + 3, y + 3, w - 6, h - 6, Math.max(2, r - 3));
    bg.fillStyle(C.white, hover ? 0.08 : 0.04);
    bg.fillRoundedRect(x + 4, y + 4, w - 8, Math.max(4, h * 0.32), Math.max(2, r - 4));
    bg.lineStyle(hover ? 2 : 1.5, accent, hover ? 1 : 0.7);
    bg.strokeRoundedRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, r);
  };
  draw(false);
  const t = scene.add
    .text(x + w / 2, y + h / 2, text, textStyle({ size: 14, color: C.bone, align: 'center', bold: true }))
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
