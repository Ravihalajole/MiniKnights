import Phaser from 'phaser';
import { BOSS, ENEMY_DEFS, ENEMY_LIST, VIEW_H, VIEW_W } from '@shared';
import { C } from '../art/palette';
import { ART_INV } from '../art/pixel';
import { Sfx } from '../audio/sfx';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiLeft, uiWidth } from '../view';

const CARD_W = 218;
const CARD_H = 148;
const KEYS: Record<string, string> = {
  slime: 'enemy_slime',
  turret: 'enemy_turret',
  charger: 'enemy_charger',
  archer: 'enemy_archer',
  bomber: 'enemy_bomber',
  shielder: 'enemy_shielder',
  summoner: 'enemy_summoner',
};

/** Sandbox bestiary: every enemy's tell, counter and stat line, drawn from code. */
export class BestiaryScene extends Phaser.Scene {
  private sprites: { img: Phaser.GameObjects.Image; baseY: number; phase: number }[] = [];

  constructor() {
    super('Bestiary');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(C.void);
    centerUiCamera(this.cameras.main);
    this.sprites = [];
    const g = this.add.graphics();
    g.fillStyle(0x10141d, 1);
    g.fillRect(uiLeft(), 0, uiWidth(), VIEW_H);
    for (let y = 0; y < VIEW_H; y += 18) {
      g.fillStyle(C.ink, 0.35);
      g.fillRect(uiLeft(), y, uiWidth(), 1);
    }

    label(this, VIEW_W / 2, 26, 'THE BESTIARY', {
      size: 24, color: C.gold, bold: true, align: 'center', letterSpacing: 5,
    }).setOrigin(0.5);
    label(this, VIEW_W / 2, 54, 'READ THE TELL · USE THE COUNTER · SURVIVE THE DEPTHS', {
      size: 9, color: C.silver, align: 'center', letterSpacing: 2,
    }).setOrigin(0.5);

    const startX = (VIEW_W - (CARD_W * 4 + 18 * 3)) / 2;
    ENEMY_LIST.forEach((id, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const x = startX + col * (CARD_W + 18);
      const y = 78 + row * (CARD_H + 14);
      this.card(x, y, id);
    });

    const bx = startX;
    const by = 78 + 2 * (CARD_H + 14);
    panel(this, bx, by, CARD_W * 4 + 18 * 3, 64, C.ink, 0.94);
    const boss = this.add.image(bx + 44, by + 32, 'boss_warden').setScale(0.52 * ART_INV).setDepth(2);
    this.sprites.push({ img: boss, baseY: by + 32, phase: 0.3 });
    label(this, bx + 92, by + 10, BOSS.name, { size: 14, color: C.lava, bold: true, letterSpacing: 2 });
    label(this, bx + 92, by + 30, 'Three phases: slam, laser sweep, lava vents, pillar throws and summons.', {
      size: 9, color: C.bone,
    }).setWordWrapWidth(CARD_W * 3);
    label(this, bx + 92, by + 46, 'COUNTER: break the two exposed pillars at 10% to drop the shield.', {
      size: 9, color: C.leaf,
    }).setWordWrapWidth(CARD_W * 3);
    label(this, bx + CARD_W * 4 + 18 * 3 - 12, by + 22, `HP ${BOSS.baseHp}`, {
      size: 10, color: C.gold, align: 'right',
    }).setOrigin(1, 0);

    button(this, 24, VIEW_H - 40, 150, 28, '‹ BACK  [ESC]', () => this.back(), C.steel);
    label(this, VIEW_W - 24, VIEW_H - 31, 'TELLS ARE ALWAYS TELEGRAPHED · NEVER A SURPRISE', {
      size: 8, color: C.steel, align: 'right',
    }).setOrigin(1, 0);

    this.input.keyboard?.on('keydown-ESC', () => this.back());
    this.cameras.main.fadeIn(180, 11, 14, 20);
  }

  private card(x: number, y: number, id: string): void {
    const def = ENEMY_DEFS[id as keyof typeof ENEMY_DEFS];
    if (!def) return;
    panel(this, x, y, CARD_W, CARD_H, C.ink, 0.92);
    const glow = this.add.graphics();
    glow.fillStyle(def.color, 0.08);
    glow.fillRect(x + 3, y + 3, CARD_W - 6, 42);
    glow.lineStyle(1, def.color, 0.5);
    glow.strokeRect(x + 1, y + 1, CARD_W - 2, CARD_H - 2);

    const img = this.add.image(x + 34, y + 30, KEYS[id] ?? 'enemy_slime').setScale(1.05 * ART_INV).setDepth(2);
    this.sprites.push({ img, baseY: y + 30, phase: def.name.length * 0.7 });
    label(this, x + 62, y + 12, def.name.toUpperCase(), { size: 12, color: def.color, bold: true, letterSpacing: 1 });
    label(this, x + 62, y + 30, `HP ${def.hp}  ·  DMG ${def.damage}`, { size: 8, color: C.steel });
    label(this, x + 12, y + 56, `TELL  ${def.tell}`, { size: 9, color: C.gold }).setWordWrapWidth(CARD_W - 24);
    label(this, x + 12, y + 92, `COUNTER  ${def.counter}`, { size: 9, color: C.bone }).setWordWrapWidth(CARD_W - 24);
    label(this, x + CARD_W - 12, y + 126, def.floor > 1 ? `APPEARS FLOOR ${def.floor}+` : 'APPEARS FLOOR 1', {
      size: 7, color: C.steel, align: 'right',
    }).setOrigin(1, 0);
  }

  override update(time: number): void {
    for (const s of this.sprites) {
      s.img.y = s.baseY + Math.sin(time * 0.004 + s.phase) * 1.6;
    }
  }

  handleBack(): boolean {
    this.back();
    return true;
  }

  private back(): void {
    Sfx.play('ui_click');
    this.scene.start('Menu');
  }
}
