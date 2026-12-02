import Phaser from 'phaser';
import { VIEW_H, VIEW_W, WEAPON_LIST, encodeLook } from '@shared';
import { C, RARITY_COLOR, css } from '../art/palette';
import { DIRS, FRAMES, PLAYER_UI_SCALE, STATES, ensurePlayerLook, playerKey, weaponKey } from '../art/sprites';
import { ART_INV } from '../art/pixel';
import { requiredKeys } from '../art/textures';
import { Sfx } from '../audio/sfx';
import { label, textStyle } from '../ui/theme';
import { centerUiCamera, uiLeft, uiRight } from '../view';

const PAGES = ['CHARACTERS', 'WEAPONS', 'TILES & PROPS', 'EFFECTS'];

/** Four ready-made looks that show the layered slots off. */
const SAMPLE_LOOKS = [
  encodeLook({}),
  encodeLook({ skin: 6, face: 6, outfit: 1, headwear: 1, back: 1, held: 1, trail: 1 }),
  encodeLook({ skin: 7, face: 10, outfit: 0, headwear: 0, back: 3, held: 2, trail: 2 }),
  encodeLook({ skin: 37, face: 35, outfit: 5, headwear: 0, back: 2, held: 4, trail: 3 }),
];
const SAMPLE_NAMES = ['DEFAULT', 'STRAWBERRY', 'FROG', 'MEME'];

export class ArtScene extends Phaser.Scene {
  private page = 0;
  private lookIndex = 0;
  private content!: Phaser.GameObjects.Container;
  private pageText!: Phaser.GameObjects.Text;
  private lookText!: Phaser.GameObjects.Text;
  private auditText!: Phaser.GameObjects.Text;
  private previewTimer: Phaser.Time.TimerEvent | null = null;
  private previewFrame = 0;

  constructor() {
    super('Art');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(C.void);
    centerUiCamera(this.cameras.main);
    const g = this.add.graphics();
    for (let x = uiLeft(); x < uiRight(); x += 24) {
      g.lineStyle(1, C.ink, 0.45);
      g.lineBetween(x, 0, x, VIEW_H);
    }
    for (let y = 0; y < VIEW_H; y += 24) {
      g.lineStyle(1, C.ink, 0.45);
      g.lineBetween(uiLeft(), y, uiRight(), y);
    }

    label(this, 24, 16, 'ART GALLERY', { size: 22, color: C.gold, bold: true, letterSpacing: 3 });
    this.pageText = label(this, 24, 46, '', { size: 11, color: C.silver, letterSpacing: 2 });
    this.lookText = label(this, 24, 62, '', { size: 9, color: C.steel });
    this.auditText = label(this, VIEW_W - 24, 18, '', { size: 10, color: C.leaf, align: 'right' }).setOrigin(1, 0);

    const prev = label(this, VIEW_W - 152, 48, '‹ PREV', { size: 11, color: C.silver }).setInteractive({ useHandCursor: true });
    const next = label(this, VIEW_W - 78, 48, 'NEXT ›', { size: 11, color: C.silver }).setInteractive({ useHandCursor: true });
    prev.on('pointerdown', () => this.turn(-1));
    next.on('pointerdown', () => this.turn(1));
    prev.on('pointerover', () => prev.setColor(css(C.gold)));
    prev.on('pointerout', () => prev.setColor(css(C.silver)));
    next.on('pointerover', () => next.setColor(css(C.gold)));
    next.on('pointerout', () => next.setColor(css(C.silver)));

    const back = label(this, VIEW_W - 24, VIEW_H - 22, 'MENU  [ESC]', { size: 10, color: C.silver, align: 'right' })
      .setOrigin(1, 1)
      .setInteractive({ useHandCursor: true });
    back.on('pointerdown', () => this.scene.start('Menu'));
    back.on('pointerover', () => back.setColor(css(C.gold)));
    back.on('pointerout', () => back.setColor(css(C.silver)));

    label(this, 24, VIEW_H - 22, '← / →  PAGE   ·   1–4  LOOK   ·   ?scene=art', {
      size: 9,
      color: C.steel,
    }).setOrigin(0, 1);

    this.content = this.add.container(0, 0);

    const missing = requiredKeys().filter((k) => !this.textures.exists(k));
    this.auditText.setText(
      missing.length === 0
        ? `textures: ${requiredKeys().length}/${requiredKeys().length}  ·  0 missing`
        : `MISSING ${missing.length}: ${missing.slice(0, 3).join(', ')}`,
    );
    this.auditText.setColor(missing.length === 0 ? css(C.leaf) : css(C.blood));

    const kb = this.input.keyboard;
    if (kb) {
      kb.on('keydown-LEFT', () => this.turn(-1));
      kb.on('keydown-A', () => this.turn(-1));
      kb.on('keydown-RIGHT', () => this.turn(1));
      kb.on('keydown-D', () => this.turn(1));
      kb.on('keydown-ESC', () => this.scene.start('Menu'));
      for (let i = 0; i < SAMPLE_LOOKS.length; i++) {
        kb.on(`keydown-${['ONE', 'TWO', 'THREE', 'FOUR'][i]}`, () => {
          this.lookIndex = i;
          if (this.page !== 0) this.page = 0;
          this.render();
        });
      }
    }

    this.render();
  }

  handleBack(): boolean {
    this.scene.start('Menu');
    return true;
  }

  private turn(dir: number): void {
    this.page = (this.page + dir + PAGES.length) % PAGES.length;
    Sfx.play('ui_click');
    this.render();
  }

  private render(): void {
    this.content.removeAll(true);
    this.previewTimer?.remove();
    this.previewTimer = null;
    this.pageText.setText(`PAGE ${this.page + 1}/${PAGES.length} — ${PAGES[this.page]}`);
    this.lookText.setText(
      this.page === 0
        ? `look: ${SAMPLE_NAMES[this.lookIndex]}  (1–4 to switch)`
        : '',
    );
    if (this.page === 0) this.renderCharacters();
    else if (this.page === 1) this.renderWeapons();
    else if (this.page === 2) this.renderTiles();
    else this.renderFx();
  }

  private addText(x: number, y: number, text: string, size = 9, color: number = C.steel, originX = 0.5): Phaser.GameObjects.Text {
    const t = this.add.text(x, y, text, textStyle({ size, color, align: 'center' })).setOrigin(originX, 0);
    this.content.add(t);
    return t;
  }

  private renderCharacters(): void {
    const lookValue = SAMPLE_LOOKS[this.lookIndex]!;
    for (const value of SAMPLE_LOOKS) ensurePlayerLook(this, value);

    this.addText(24, 88, 'ONE BASE BODY', 16, C.gold, 0);
    this.addText(24, 110, 'Shared chibi rig · 7 cosmetic slots', 10, C.silver, 0);
    this.addText(24, 126, 'BASE HP 120   SPEED 155   ·   skill modifies both', 9, C.bone, 0);

    this.addText(24, 152, 'SLOTS', 8, C.gold, 0);
    const slots = this.add
      .text(24, 164, 'skin · outfit · headwear · face · back · held · trail', textStyle({ size: 8, color: C.steel }))
      .setWordWrapWidth(220);
    this.content.add(slots);

    this.addText(24, 208, 'ANIMATION', 8, C.gold, 0);
    const anim = this.add
      .text(24, 220, 'idle 4 · walk 8 · attack 1 · dash 1, drawn for down, up and side', textStyle({ size: 8, color: C.silver }))
      .setWordWrapWidth(220);
    this.content.add(anim);

    const x0 = 300;
    const colW = 44;
    const y0 = 148;
    const rowH = 56;
    let col = 0;
    for (const state of STATES) {
      const count = FRAMES[state];
      this.addText(x0 + col * colW + ((count - 1) * colW) / 2, y0 - 48, state.toUpperCase(), 8, C.gold);
      for (let f = 0; f < count; f++) {
        this.addText(x0 + (col + f) * colW + colW / 2, y0 - 34, `${f}`, 7, C.steel);
      }
      col += count;
    }

    DIRS.forEach((dir, row) => {
      const y = y0 + row * rowH;
      this.addText(272, y - 6, dir.toUpperCase(), 8, C.silver, 1);
      let c = 0;
      for (const state of STATES) {
        for (let f = 0; f < FRAMES[state]; f++) {
          const img = this.add
            .image(x0 + c * colW + colW / 2, y, playerKey(dir, state, f, lookValue))
            .setScale(1.25 * PLAYER_UI_SCALE);
          this.content.add(img);
          c++;
        }
      }
    });

    this.addText(24, 306, 'LIVE WALK PREVIEW  \u00b7  EVERY LOOK, EVERY DIRECTION', 9, C.gold, 0);
    DIRS.forEach((dir, j) => this.addText(120 + j * 88, 320, dir.toUpperCase(), 7, C.steel));
    const previews: Phaser.GameObjects.Image[] = [];
    SAMPLE_LOOKS.forEach((value, i) => {
      const y = 342 + i * 40;
      const on = i === this.lookIndex;
      this.addText(30, y - 6, SAMPLE_NAMES[i]!, 8, on ? C.gold : C.silver, 0);
      DIRS.forEach((dir, j) => {
        const img = this.add
          .image(120 + j * 88, y, playerKey(dir, 'walk', 0, value))
          .setScale(1.2 * PLAYER_UI_SCALE);
        previews.push(img);
        this.content.add(img);
      });
    });

    this.previewFrame = 0;
    this.previewTimer = this.time.addEvent({
      delay: 85,
      loop: true,
      callback: () => {
        this.previewFrame = (this.previewFrame + 1) % FRAMES.walk;
        let n = 0;
        for (const value of SAMPLE_LOOKS) {
          for (const dir of DIRS) {
            const img = previews[n++];
            img?.setTexture(playerKey(dir, 'walk', this.previewFrame, value));
          }
        }
      },
    });
  }

  private renderWeapons(): void {
    WEAPON_LIST.forEach((w, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 90 + col * 430;
      const y = 96 + row * 50;
      const img = this.add.image(x, y + 12, weaponKey(w.id)).setScale(1.5 * ART_INV);
      this.content.add(img);
      this.addText(x + 78, y - 4, w.name.toUpperCase(), 10, RARITY_COLOR[w.rarity] ?? C.bone, 0);
      this.addText(
        x + 78,
        y + 10,
        `${w.rarity} · dmg ${w.damage} · ${w.fireRate}/s · ${w.kind}${w.pellets > 1 ? ` ×${w.pellets}` : ''}`,
        8,
        C.steel,
        0,
      );
    });
  }

  private renderTiles(): void {
    const keys = requiredKeys().filter(
      (k) =>
        k.startsWith('tile_') ||
        k.startsWith('crate_') ||
        k.startsWith('barrel_') ||
        k.startsWith('pillar_') ||
        k.startsWith('pickup_') ||
        k === 'dummy' ||
        k === 'chest' ||
        k.startsWith('torch_') ||
        k === 'shadow',
    );
    keys.forEach((key, i) => {
      const col = i % 7;
      const row = Math.floor(i / 7);
      const x = 70 + col * 122;
      const y = 110 + row * 78;
      const tex = this.textures.get(key);
      const src = tex.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
      const scale = Math.min(1.7, 44 / Math.max(src.width, src.height));
      const img = this.add.image(x, y, key).setScale(scale);
      this.content.add(img);
      this.addText(x, y + 34, key, 7, C.silver);
    });
  }

  private renderFx(): void {
    const keys = requiredKeys().filter((k) => k.startsWith('fx_'));
    keys.forEach((key, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const x = 120 + col * 200;
      const y = 120 + row * 104;
      const src = this.textures.get(key).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
      const fit = Math.min(src.width, src.height);
      const scale = key === 'fx_vignette' ? 0.12 : Math.min(1.6, 64 / Math.max(1, fit));
      const img = this.add.image(x, y, key).setScale(scale);
      if (key === 'fx_glow' || key === 'fx_flash' || key === 'fx_muzzle') img.setBlendMode(Phaser.BlendModes.ADD);
      this.content.add(img);
      this.addText(x, y + 44, key, 8, C.silver);
      const src2 = this.textures.get(key).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
      this.addText(x, y + 56, `${src2.width}x${src2.height}`, 7, C.steel);
    });

    this.addText(24, 78, 'ADDITIVE LIGHT, SPARKS, CASINGS AND SCREEN OVERLAYS', 8, C.steel, 0);
    const demo = this.add.image(820, 452, 'fx_muzzle').setScale(2 * ART_INV).setBlendMode(Phaser.BlendModes.ADD);
    this.content.add(demo);
    this.tweens.add({ targets: demo, angle: 360, duration: 3200, repeat: -1 });
    this.addText(820, 480, 'fx_muzzle · additive, rotating', 8, C.steel);
  }
}
