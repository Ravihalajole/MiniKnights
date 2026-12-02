import Phaser from 'phaser';
import { C, css } from '../art/palette';
import { textStyle } from './theme';

/**
 * Vector icon set for the rebuilt menu. Everything is drawn with Graphics so
 * it stays crisp at the UI camera's 2× backing-store zoom; there are no raster
 * icon assets to upscale.
 */
export type IconName =
  | 'play'
  | 'swords'
  | 'gear'
  | 'user'
  | 'pack'
  | 'book'
  | 'host'
  | 'join'
  | 'refresh'
  | 'close'
  | 'check'
  | 'left'
  | 'right'
  | 'lock'
  | 'sound'
  | 'graphics'
  | 'controls'
  | 'trophy'
  | 'sparkle';

type G = Phaser.GameObjects.Graphics;

function stroke(g: G, width: number, color: number, alpha = 1): void {
  g.lineStyle(width, color, alpha);
}

function line(g: G, x1: number, y1: number, x2: number, y2: number): void {
  g.lineBetween(x1, y1, x2, y2);
}

export function drawIcon(
  g: G,
  name: IconName,
  cx: number,
  cy: number,
  size: number,
  color: number,
  alpha = 1,
): void {
  const s = size / 24;
  const w = Math.max(1.6, 2.1 * s);
  g.save();
  g.translateCanvas(cx, cy);
  g.scaleCanvas(s, s);
  g.fillStyle(color, alpha);
  stroke(g, w / s, color, alpha);

  switch (name) {
    case 'play':
      g.fillTriangle(-6, -9, -6, 9, 9, 0);
      break;
    case 'swords': {
      // Two crossed blades with guards.
      stroke(g, 2.4, color, alpha);
      line(g, -8, 8, 7, -7);
      line(g, 8, 8, -7, -7);
      g.fillTriangle(7, -10, 11, -6, 5, -4);
      g.fillTriangle(-7, -10, -11, -6, -5, -4);
      stroke(g, 2.2, color, alpha);
      line(g, -10, 2, -2, 10);
      line(g, 10, 2, 2, 10);
      break;
    }
    case 'gear': {
      const teeth = 8;
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * Math.PI * 2;
        const tx = Math.cos(a) * 8.4;
        const ty = Math.sin(a) * 8.4;
        g.fillRect(tx - 2.2, ty - 2.2, 4.4, 4.4);
      }
      g.fillCircle(0, 0, 7.2);
      g.fillStyle(C.void, alpha);
      g.fillCircle(0, 0, 3.1);
      break;
    }
    case 'user':
      g.fillCircle(0, -4.6, 4.4);
      g.beginPath();
      g.moveTo(-8.6, 9.4);
      g.arc(0, 9.4, 8.6, Math.PI, 0, false);
      g.closePath();
      g.fillPath();
      break;
    case 'pack':
      g.fillRoundedRect(-7.5, -4.5, 15, 13, 3);
      g.fillStyle(C.void, alpha);
      g.fillRoundedRect(-4.4, -0.6, 8.8, 5.6, 1.6);
      g.fillStyle(color, alpha);
      g.fillRoundedRect(-4.4, 6.2, 8.8, 2.4, 1);
      stroke(g, 2.1, color, alpha);
      line(g, -3.6, -4.5, -3.6, -7.4);
      line(g, 3.6, -4.5, 3.6, -7.4);
      break;
    case 'book':
      g.fillRoundedRect(-8.5, -8, 17, 16, 2.4);
      g.fillStyle(C.void, alpha);
      g.fillRect(-5.6, -5.4, 9.6, 1.8);
      g.fillRect(-5.6, -1.6, 11.2, 1.8);
      g.fillRect(-5.6, 2.2, 8, 1.8);
      break;
    case 'host': {
      // Broadcast waves over a dot.
      g.fillCircle(0, 6.4, 2.2);
      for (let i = 1; i <= 3; i++) {
        const r = i * 4.4;
        g.beginPath();
        g.arc(0, 6.4, r, Math.PI * 1.16, Math.PI * 1.84);
        g.strokePath();
      }
      break;
    }
    case 'join': {
      g.fillRoundedRect(-9, -8, 7.2, 16, 2.2);
      stroke(g, 2.2, color, alpha);
      line(g, 0.5, 0, 9.5, 0);
      g.fillTriangle(8.5, -4.4, 12.6, 0, 8.5, 4.4);
      break;
    }
    case 'refresh': {
      g.beginPath();
      g.arc(0, 0, 7.6, Math.PI * 0.25, Math.PI * 1.65);
      g.strokePath();
      g.fillTriangle(4.6, -7.6, 9.6, -4.6, 4.2, -2.2);
      break;
    }
    case 'close':
      stroke(g, 3, color, alpha);
      line(g, -6.4, -6.4, 6.4, 6.4);
      line(g, 6.4, -6.4, -6.4, 6.4);
      break;
    case 'check':
      stroke(g, 3, color, alpha);
      line(g, -7.4, 0.4, -2.2, 5.6);
      line(g, -2.2, 5.6, 7.6, -5.2);
      break;
    case 'left':
      stroke(g, 3, color, alpha);
      line(g, 2.5, -7, -4.5, 0);
      line(g, -4.5, 0, 2.5, 7);
      break;
    case 'right':
      stroke(g, 3, color, alpha);
      line(g, -2.5, -7, 4.5, 0);
      line(g, 4.5, 0, -2.5, 7);
      break;
    case 'lock':
      g.fillRoundedRect(-6.4, -0.6, 12.8, 9.8, 2.2);
      stroke(g, 2.4, color, alpha);
      g.beginPath();
      g.arc(0, -1.6, 4.4, Math.PI, 0);
      g.strokePath();
      break;
    case 'sound': {
      g.fillTriangle(-9, -4, -4.4, -4, 1.2, -9);
      g.fillRect(1.2, -9, 2.2, 18);
      g.fillTriangle(3.4, 9, -4.4, 4, -9, 4);
      for (let i = 1; i <= 2; i++) {
        g.beginPath();
        g.arc(2, 0, 3.2 + i * 3.2, -Math.PI / 3.2, Math.PI / 3.2);
        g.strokePath();
      }
      break;
    }
    case 'graphics':
      g.fillRoundedRect(-9, -7, 18, 13, 2.4);
      g.fillStyle(C.void, alpha);
      g.fillRoundedRect(-5.4, -3.6, 10.8, 6.2, 1.2);
      g.fillStyle(color, alpha);
      g.fillRoundedRect(-3.2, 7.4, 6.4, 2, 1);
      break;
    case 'controls': {
      g.fillRoundedRect(-9, -6.6, 18, 13.2, 5.4);
      g.fillStyle(C.void, alpha);
      g.fillCircle(-4.6, 0, 2.1);
      g.fillCircle(4.6, 0, 2.1);
      g.fillStyle(color, alpha);
      g.fillRect(-1.2, -3.2, 2.4, 6.4);
      g.fillRect(-3.2, -1.2, 6.4, 2.4);
      break;
    }
    case 'trophy':
      g.fillRoundedRect(-6.4, -8.4, 12.8, 8.4, 2.4);
      stroke(g, 2.2, color, alpha);
      line(g, -6.4, -6.4, -9.6, -6.4);
      line(g, -9.6, -6.4, -8.4, 1.2);
      line(g, -8.4, 1.2, -5.2, 2.4);
      line(g, 6.4, -6.4, 9.6, -6.4);
      line(g, 9.6, -6.4, 8.4, 1.2);
      line(g, 8.4, 1.2, 5.2, 2.4);
      g.fillRect(-1.6, 0, 3.2, 5.4);
      g.fillRoundedRect(-5, 5.4, 10, 3.2, 1.2);
      break;
    case 'sparkle':
      g.fillTriangle(0, -10, -2.7, -2.7, 2.7, -2.7);
      g.fillTriangle(10, 0, 2.7, -2.7, 2.7, 2.7);
      g.fillTriangle(0, 10, 2.7, 2.7, -2.7, 2.7);
      g.fillTriangle(-10, 0, -2.7, 2.7, -2.7, -2.7);
      break;
  }

  g.restore();
}

export interface IconButtonOpts {
  accent?: number;
  label?: string;
  sub?: string;
  size?: number;
  iconSize?: number;
  active?: boolean;
  /** Put the glyph on the left and the label beside it, like a list row. */
  row?: boolean;
}

export interface IconButton {
  bg: Phaser.GameObjects.Graphics;
  icon: Phaser.GameObjects.Graphics;
  zone: Phaser.GameObjects.Zone;
  caption?: Phaser.GameObjects.Text;
  sub?: Phaser.GameObjects.Text;
  setActive: (on: boolean) => void;
}

/**
 * Rounded icon button. A label is drawn under the glyph when `label` is set,
 * so the same control works as a compact toolbar icon or a large action tile.
 */
export function iconButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  name: IconName,
  onClick: () => void,
  opts: IconButtonOpts = {},
): IconButton {
  const accent = opts.accent ?? C.gold;
  const bg = scene.add.graphics();
  const r = Math.min(18, Math.min(w, h) * 0.24);
  const hasLabel = opts.label !== undefined;

  const draw = (hover: boolean, active = opts.active === true): void => {
    bg.clear();
    bg.fillStyle(C.void, 0.4);
    bg.fillRoundedRect(x + 2, y + 3, w, h, r);
    bg.fillStyle(C.ink, 0.94);
    bg.fillRoundedRect(x, y, w, h, r);
    bg.fillStyle(accent, active ? 0.3 : hover ? 0.22 : 0.1);
    bg.fillRoundedRect(x + 3, y + 3, w - 6, h - 6, Math.max(2, r - 3));
    bg.fillStyle(C.white, hover ? 0.08 : 0.04);
    bg.fillRoundedRect(x + 4, y + 4, w - 8, Math.max(4, h * 0.3), Math.max(2, r - 4));
    bg.lineStyle(active ? 2.4 : hover ? 2 : 1.5, accent, active ? 1 : hover ? 0.95 : 0.65);
    bg.strokeRoundedRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, r);
  };
  draw(false);

  const iconSize = opts.iconSize ?? (hasLabel ? Math.min(w, h) * (opts.row ? 0.42 : 0.4) : Math.min(w, h) * 0.52);
  const iconX = opts.row ? x + 32 : x + w / 2;
  const iconY = opts.row ? y + h / 2 : hasLabel ? y + h * 0.4 : y + h / 2;
  const icon = scene.add.graphics();
  drawIcon(icon, name, iconX, iconY, iconSize, accent);

  const textX = opts.row ? x + 58 : x + w / 2;
  const textOrigin = opts.row ? 0 : 0.5;
  let caption: Phaser.GameObjects.Text | undefined;
  let sub: Phaser.GameObjects.Text | undefined;
  if (opts.label !== undefined) {
    const captionY = opts.row ? (opts.sub !== undefined ? y + h / 2 - 13 : y + h / 2) : y + h * 0.7;
    caption = scene.add
      .text(
        textX,
        captionY,
        opts.label,
        textStyle({ size: opts.size ?? 13, color: C.bone, bold: true, align: opts.row ? 'left' : 'center' }),
      )
      .setOrigin(textOrigin, opts.row ? 0 : 0.5);
  }
  if (opts.sub !== undefined) {
    sub = scene.add
      .text(
        textX,
        opts.row ? y + h / 2 + 3 : y + h - 12,
        opts.sub,
        textStyle({ size: 8, color: C.steel, align: opts.row ? 'left' : 'center', letterSpacing: 1 }),
      )
      .setOrigin(textOrigin, opts.row ? 0 : 0.5);
  }

  const zone = scene.add.zone(x, y, w, h).setOrigin(0, 0).setInteractive({ useHandCursor: true });
  zone.on('pointerover', () => {
    draw(true);
    caption?.setColor(css(accent));
  });
  zone.on('pointerout', () => {
    draw(false);
    caption?.setColor(css(C.bone));
  });
  zone.on('pointerdown', onClick);

  return {
    bg,
    icon,
    zone,
    caption,
    sub,
    setActive: (on: boolean) => {
      draw(false, on);
      caption?.setColor(css(on ? accent : C.bone));
    },
  };
}
