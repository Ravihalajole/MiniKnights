import Phaser from 'phaser';
import { encodeQr } from '@shared';

let seq = 0;

/** Renders the procedural QR encoder into a canvas texture (no image assets). */
export function drawQr(scene: Phaser.Scene, text: string, x: number, y: number, size: number): Phaser.GameObjects.Image {
  const qr = encodeQr(text);
  const quiet = 3;
  const total = qr.size + quiet * 2;
  const cell = Math.max(2, Math.floor(size / total));
  const px = cell * total;
  const key = `qr_net_${seq++}`;
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, px, px);
  if (!tex) throw new Error('[MK] could not create the QR texture');
  const ctx = tex.getContext();
  ctx.fillStyle = '#f2ecdf';
  ctx.fillRect(0, 0, px, px);
  ctx.fillStyle = '#0b0e14';
  for (let ry = 0; ry < qr.size; ry++) {
    for (let rx = 0; rx < qr.size; rx++) {
      if (!qr.modules[ry]?.[rx]) continue;
      ctx.fillRect((rx + quiet) * cell, (ry + quiet) * cell, cell, cell);
    }
  }
  tex.refresh();
  return scene.add.image(x, y, key).setOrigin(0.5).setDisplaySize(px, px);
}
