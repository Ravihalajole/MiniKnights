import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '@shared';
import {
  GUARDIAN_CELL,
  GUARDIAN_FRAME_COUNT,
  GUARDIAN_SHEET,
  bakeGuardianFrames,
} from '../art/guardian';
import { C } from '../art/palette';
import { generateAllTextures, requiredKeys, type AssetAudit } from '../art/textures';
import { label, textStyle } from '../ui/theme';
import { centerUiCamera, uiLeft, uiRight } from '../view';

export class BootScene extends Phaser.Scene {
  private audit: AssetAudit | null = null;
  private guardianFrames = 0;

  constructor() {
    super('Boot');
  }

  preload(): void {
    if (!this.textures.exists(GUARDIAN_SHEET)) {
      this.load.spritesheet(GUARDIAN_SHEET, 'art/guardian-sheet.png', {
        frameWidth: GUARDIAN_CELL,
        frameHeight: GUARDIAN_CELL,
      });
    }
  }

  create(): void {
    this.cameras.main.setBackgroundColor(C.void);
    centerUiCamera(this.cameras.main);
    const g = this.add.graphics();
    for (let x = uiLeft(); x < uiRight(); x += 32) {
      g.lineStyle(1, C.ink, 0.5);
      g.lineBetween(x, 0, x, VIEW_H);
    }
    for (let y = 0; y < VIEW_H; y += 32) {
      g.lineStyle(1, C.ink, 0.5);
      g.lineBetween(uiLeft(), y, uiRight(), y);
    }

    label(this, VIEW_W / 2, 200, 'MINIKNIGHTS', {
      size: 34,
      color: C.gold,
      bold: true,
      align: 'center',
      letterSpacing: 6,
    }).setOrigin(0.5);
    label(this, VIEW_W / 2, 238, 'PROCEDURAL ASSET FORGE', {
      size: 12,
      color: C.silver,
      align: 'center',
      letterSpacing: 3,
    }).setOrigin(0.5);

    const barW = 360;
    const barX = (VIEW_W - barW) / 2;
    const barY = 320;
    const bar = this.add.graphics();
    const status = label(this, VIEW_W / 2, barY - 22, 'forging pixels…', {
      size: 12,
      color: C.bone,
      align: 'center',
    }).setOrigin(0.5);

    this.time.delayedCall(40, () => {
      const t0 = performance.now();
      try {
        this.audit = generateAllTextures(this);
        this.guardianFrames = bakeGuardianFrames(this);
      } catch (err) {
        console.error('[MK] texture generation failed', err);
        status.setText('ASSET GENERATION FAILED — see console');
        status.setColor('#e0445c');
        this.drawError(err);
        return;
      }
      const ms = Math.round(performance.now() - t0);
      bar.clear();
      bar.fillStyle(C.ink, 1);
      bar.fillRect(barX, barY, barW, 12);
      bar.fillStyle(C.gold, 1);
      bar.fillRect(barX, barY, barW, 12);
      bar.lineStyle(1, C.steel, 1);
      bar.strokeRect(barX - 1, barY - 1, barW + 2, 14);

      const total = requiredKeys().length;
      const missing = this.audit?.missing.length ?? total;
      const guardianOk = this.guardianFrames === GUARDIAN_FRAME_COUNT;
      status.setText(
        missing === 0 && guardianOk
          ? `textures: ${total}/${total} · guardian: ${this.guardianFrames}/${GUARDIAN_FRAME_COUNT} · ${ms} ms`
          : `textures: ${total - missing}/${total} · guardian: ${this.guardianFrames}/${GUARDIAN_FRAME_COUNT}`,
      );
      status.setColor(missing === 0 && guardianOk ? '#46a86b' : '#e0445c');
      console.log(
        `[MK] textures: ${total - missing}/${total} · guardian: ${this.guardianFrames}/${GUARDIAN_FRAME_COUNT} (${ms} ms)`,
      );
      if (!guardianOk) {
        this.drawError(new Error('Guardian sprite sheet missing: art/guardian-sheet.png'));
        return;
      }
      if (missing > 0) {
        this.drawError(new Error(`Missing textures: ${this.audit?.missing.join(', ')}`));
        return;
      }
      this.time.delayedCall(420, () => this.route());
    });
  }

  private route(): void {
    const params = new URLSearchParams(window.location.search);
    const target = (params.get('scene') ?? 'menu').toLowerCase();
    const classId = params.get('class');
    if (classId) this.registry.set('classId', classId);
    const room = params.get('room');
    if (room) {
      this.scene.start('Join', { code: room });
      return;
    }
    if (target === 'host') this.scene.start('Host');
    else if (target === 'join') this.scene.start('Join');
    else if (target === 'lobby') this.scene.start('Lobby');
    else if (target === 'art') this.scene.start('Art');
    else if (target === 'audio') this.scene.start('Audio');
    else if (target === 'sandbox') this.scene.start('Sandbox');
    else if (target === 'menu') this.scene.start('Menu');
    else {
      console.warn(`[MK] unknown scene "${target}", opening menu`);
      this.scene.start('Menu');
    }
  }

  private drawError(err: unknown): void {
    const message = err instanceof Error ? err.message : String(err);
    const box = this.add.graphics();
    box.fillStyle(C.blood, 0.15);
    box.fillRect(180, 380, VIEW_W - 360, 110);
    box.lineStyle(2, C.blood, 0.8);
    box.strokeRect(180, 380, VIEW_W - 360, 110);
    this.add
      .text(200, 394, `ASSET ERROR\n${message}`.slice(0, 400), textStyle({ size: 11, color: C.blood }))
      .setWordWrapWidth(VIEW_W - 400);
    label(this, VIEW_W / 2, 470, 'Open the browser console for the full list.', {
      size: 11,
      color: C.silver,
      align: 'center',
    }).setOrigin(0.5);
  }
}
