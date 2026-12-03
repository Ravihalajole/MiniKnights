import Phaser from 'phaser';
import {
  LOOK_SLOTS,
  VIEW_H,
  VIEW_W,
  decodeLook,
  encodeLook,
  getTrail,
  isLookUnlocked,
  lookSlotItems,
  type CosmeticDef,
  type Look,
  type LookSlot,
} from '@shared';
import { C, RARITY_COLOR, css } from '../art/palette';
import { FRAMES, paintLookThumb, paintPlayerPreview } from '../art/sprites';
import { Sfx } from '../audio/sfx';
import { session } from '../net/Session';
import { loadProfile, profileLevel, saveProfile } from '../profile';
import { loadSettings } from '../settings';
import { drawIcon, iconButton } from '../ui/icons';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiWidth } from '../view';

const LEFT_X = 32;
const LEFT_W = 320;
const RIGHT_X = 372;
const RIGHT_W = 556;
const TABS_Y = 96;
const TAB_H = 34;
const GRID_Y = 146;
const COLS = 5;
const ROWS = 3;
const PAGE_SIZE = COLS * ROWS;
const GAP = 8;
const CELL_W = (RIGHT_W - GAP * (COLS - 1)) / COLS;
const CELL_H = 104;
const PAGER_Y = 480;
const PAGER_H = 24;

/**
 * Cosmetic inventory. Every item can be previewed regardless of level; nothing
 * is written to the profile until the player presses the equip button.
 */
export class InventoryScene extends Phaser.Scene {
  private from = 'Menu';
  private slot: LookSlot = 'skin';
  private page = 0;
  private level = 1;
  private savedLook = 0;
  private previewLook = 0;
  private previewSprite!: Phaser.GameObjects.Image;
  private previewKeys: string[] = [];
  private previewFrame = 0;
  private previewTimer: Phaser.Time.TimerEvent | null = null;
  private browser!: Phaser.GameObjects.Container;
  private equipObjects: Phaser.GameObjects.GameObject[] = [];
  private notice!: Phaser.GameObjects.Text;
  private noticeUntil = 0;

  constructor() {
    super('Inventory');
  }

  create(data: { from?: string } = {}): void {
    this.from = data.from ?? 'Menu';
    // The hidden developer unlock treats every cosmetic as level 1.
    this.level = loadSettings().devUnlock ? 999 : profileLevel();
    this.savedLook = loadProfile().look;
    this.previewLook = this.savedLook;
    this.previewKeys = [];
    this.previewFrame = 0;
    this.noticeUntil = 0;

    centerUiCamera(this.cameras.main);
    this.scene.bringToTop();
    if (this.scene.isActive(this.from)) this.scene.pause(this.from);

    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.void, 0.93).setInteractive();
    panel(this, 20, 14, 920, 512, C.ink, 0.98);

    label(this, 44, 28, 'INVENTORY', {
      size: 24,
      color: C.gold,
      bold: true,
      letterSpacing: 5,
    });
    label(this, 44, 60, 'PREVIEW ANYTHING · EQUIP WHAT YOU HAVE UNLOCKED', {
      size: 9,
      color: C.steel,
      letterSpacing: 2,
    });
    iconButton(this, VIEW_W - 44 - 46, 26, 46, 46, 'close', () => this.close(), {
      accent: C.silver,
      iconSize: 20,
    });

    this.drawPreview();
    this.browser = this.add.container(0, 0);
    this.drawBrowser();

    this.notice = label(this, RIGHT_X, 76, '', { size: 9, color: C.ember, bold: true });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const key of this.previewKeys) this.textures.remove(key);
      this.previewKeys = [];
    });
    Sfx.play('ui_click');
  }

  private track<T extends Phaser.GameObjects.GameObject>(obj: T): T {
    this.browser.add(obj);
    return obj;
  }

  // -------------------------------------------------------------------------
  // Preview card
  // -------------------------------------------------------------------------

  private drawPreview(): void {
    panel(this, LEFT_X, 92, LEFT_W, 332, C.slate, 0.42);

    const glow = this.add
      .image(LEFT_X + LEFT_W / 2, 240, 'fx_glow')
      .setTint(C.gold)
      .setScale(2.2, 1.7)
      .setAlpha(0.12)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.2, duration: 2100, yoyo: true, repeat: -1 });

    const g = this.add.graphics();
    g.fillStyle(C.void, 0.55);
    g.fillEllipse(LEFT_X + LEFT_W / 2, 372, 188, 36);
    g.fillStyle(C.steel, 0.22);
    g.fillEllipse(LEFT_X + LEFT_W / 2, 368, 166, 28);
    g.lineStyle(1, C.steel, 0.45);
    g.strokeEllipse(LEFT_X + LEFT_W / 2, 368, 166, 28);

    this.previewSprite = this.add
      .image(LEFT_X + LEFT_W / 2, 388, 'shadow')
      .setOrigin(0.5, 1)
      .setScale(0.86)
      .setDepth(2);
    this.refreshPreview();
    this.previewTimer = this.time.addEvent({
      delay: 460,
      loop: true,
      callback: () => {
        if (!this.previewKeys.length) return;
        this.previewFrame = (this.previewFrame + 1) % this.previewKeys.length;
        this.previewSprite.setTexture(this.previewKeys[this.previewFrame]!);
      },
    });

    this.refreshEquipBar();
  }

  private refreshPreview(): void {
    const old = this.previewKeys;
    const keys: string[] = [];
    for (let frame = 0; frame < FRAMES.idle; frame++) {
      keys.push(paintPlayerPreview(this, this.previewLook, frame));
    }
    this.previewKeys = keys;
    this.previewFrame = 0;
    this.previewSprite.setTexture(keys[0]!);
    for (const key of old) {
      if (!keys.includes(key)) this.textures.remove(key);
    }
  }

  /** Selected item summary and the only place a cosmetic is written. */
  private refreshEquipBar(): void {
    for (const obj of this.equipObjects) obj.destroy();
    this.equipObjects = [];

    const preview = decodeLook(this.previewLook);
    const saved = decodeLook(this.savedLook);
    const selectedId = preview[this.slot];
    const savedId = saved[this.slot];
    const item = itemFor(this.slot, selectedId);
    const unlocked = isLookUnlocked(this.slot, selectedId, this.level);
    const equipped = selectedId === savedId;
    const dirty = this.previewLook !== this.savedLook;
    const rarity = RARITY_COLOR[item.rarity] ?? C.steel;

    const name = label(this, LEFT_X + 18, 438, item.name.toUpperCase(), {
      size: 15,
      color: equipped ? C.gold : C.bone,
      bold: true,
    }).setWordWrapWidth(LEFT_W - 36);
    this.equipObjects.push(name);

    const meta = label(this, LEFT_X + 18, 458, `${item.rarity.toUpperCase()}  ·  ${this.slot.toUpperCase()}`, {
      size: 9,
      color: rarity,
      letterSpacing: 1,
    });
    this.equipObjects.push(meta);

    const status = !unlocked
      ? `UNLOCKS AT LEVEL ${item.unlockLevel}`
      : equipped
        ? dirty
          ? 'PREVIEWING · OTHER SLOTS CHANGED'
          : 'EQUIPPED'
        : 'PREVIEW · NOT EQUIPPED';
    const statusText = label(this, LEFT_X + LEFT_W - 18, 458, status, {
      size: 8,
      color: !unlocked ? C.ember : equipped && !dirty ? C.leaf : C.steel,
      align: 'right',
      letterSpacing: 1,
    }).setOrigin(1, 0);
    this.equipObjects.push(statusText);

    const bx = LEFT_X;
    const by = 476;
    const bw = LEFT_W;
    const bh = 44;
    const accent = !unlocked ? C.ember : equipped && !dirty ? C.leaf : C.gold;
    const caption = !unlocked
      ? `LOCKED · LEVEL ${item.unlockLevel}`
      : equipped && !dirty
        ? 'EQUIPPED'
        : `EQUIP ${this.slot.toUpperCase()}`;
    const btn = button(
      this,
      bx,
      by,
      bw,
      bh,
      caption,
      () => {
        if (!unlocked) {
          this.warn(`REACH LEVEL ${item.unlockLevel} TO EQUIP ${item.name.toUpperCase()}`);
          return;
        }
        if (equipped) return;
        this.equipSelected();
      },
      accent,
    );
    this.equipObjects.push(btn.bg, btn.text, btn.zone);
    if (equipped && !dirty) {
      const check = this.add.graphics();
      drawIcon(check, 'check', bx + 30, by + bh / 2, 18, C.leaf);
      this.equipObjects.push(check);
    }
  }

  // -------------------------------------------------------------------------
  // Tabs, grid, pager
  // -------------------------------------------------------------------------

  private drawBrowser(): void {
    this.drawTabs();
    this.drawGrid();
    this.drawPager();
  }

  private drawTabs(): void {
    const tabW = (RIGHT_W - GAP * (LOOK_SLOTS.length - 1)) / LOOK_SLOTS.length;
    LOOK_SLOTS.forEach(({ slot, label: text }, i) => {
      const x = RIGHT_X + i * (tabW + GAP);
      const on = slot === this.slot;
      const g = this.track(this.add.graphics());
      g.fillStyle(on ? C.ink : C.void, on ? 1 : 0.55);
      g.fillRoundedRect(x, TABS_Y, tabW, TAB_H, 8);
      g.lineStyle(on ? 2 : 1, on ? C.gold : C.steel, on ? 1 : 0.4);
      g.strokeRoundedRect(x + 0.75, TABS_Y + 0.75, tabW - 1.5, TAB_H - 1.5, 8);
      this.track(
        label(this, x + tabW / 2, TABS_Y + TAB_H / 2, text, {
          size: 8,
          color: on ? C.gold : C.steel,
          bold: on,
          align: 'center',
          letterSpacing: 1,
        }).setOrigin(0.5),
      );
      const zone = this.track(
        this.add.zone(x, TABS_Y, tabW, TAB_H).setOrigin(0, 0).setInteractive({ useHandCursor: true }),
      );
      zone.on('pointerdown', () => {
        if (this.slot === slot) return;
        Sfx.play('ui_click');
        this.slot = slot;
        this.page = 0;
        this.rebuild();
      });
    });
  }

  private drawGrid(): void {
    const items = lookSlotItems(this.slot);
    const preview = decodeLook(this.previewLook);
    const saved = decodeLook(this.savedLook);
    const start = this.page * PAGE_SIZE;

    items.slice(start, start + PAGE_SIZE).forEach((item, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const x = RIGHT_X + col * (CELL_W + GAP);
      const y = GRID_Y + row * (CELL_H + GAP);
      const selected = item.id === preview[this.slot];
      const equipped = item.id === saved[this.slot];
      const open = isLookUnlocked(this.slot, item.id, this.level);
      const rarity = RARITY_COLOR[item.rarity] ?? C.steel;

      const g = this.track(this.add.graphics());
      g.fillStyle(selected ? C.ink : C.void, selected ? 1 : 0.55);
      g.fillRoundedRect(x, y, CELL_W, CELL_H, 9);
      g.lineStyle(selected ? 2 : 1, selected ? C.gold : C.steel, selected ? 1 : 0.4);
      g.strokeRoundedRect(x + 0.75, y + 0.75, CELL_W - 1.5, CELL_H - 1.5, 9);
      g.fillStyle(open ? rarity : C.stone, open ? 0.95 : 0.5);
      g.fillCircle(x + 11, y + 11, 4);
      if (!open) {
        g.fillStyle(C.void, 0.45);
        g.fillRoundedRect(x + 1, y + 1, CELL_W - 2, 60, 8);
      }

      const cx = x + CELL_W / 2;
      const cy = y + 32;
      if (this.slot === 'trail') {
        const trail = getTrail(item.id);
        const swatch = this.track(this.add.graphics());
        swatch.fillStyle(C.void, 0.65);
        swatch.fillCircle(cx, cy, 24);
        swatch.lineStyle(1.5, rarity, open ? 0.6 : 0.25);
        swatch.strokeCircle(cx, cy, 24);
        if (trail.kind !== 'none') {
          const color = parseInt(trail.color.slice(1), 16);
          const accent = parseInt(trail.accent.slice(1), 16);
          swatch.fillStyle(color, open ? 0.9 : 0.4);
          for (let k = 0; k < 5; k += 1) {
            const a = (k / 5) * Math.PI * 2;
            swatch.fillCircle(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11, 3.6);
          }
          swatch.fillStyle(accent, open ? 0.95 : 0.4);
          swatch.fillCircle(cx, cy, 4.2);
        }
      } else {
        const thumbLook = encodeLook({ ...preview, [this.slot]: item.id });
        const thumb = this.track(
          this.add
            .image(cx, cy, paintLookThumb(this, thumbLook))
            .setDisplaySize(58, 58),
        );
        if (!open) thumb.setAlpha(0.55);
      }

      this.track(
        label(this, x + CELL_W / 2, y + 64, item.name, {
          size: 8,
          color: selected ? C.gold : open ? C.bone : C.steel,
          bold: selected,
          align: 'center',
        })
          .setOrigin(0.5, 0)
          .setWordWrapWidth(CELL_W - 10),
      );

      if (!open) {
        const lock = this.track(this.add.graphics());
        drawIcon(lock, 'lock', x + CELL_W - 12, y + 12, 13, C.ember, 0.9);
        this.track(
          label(this, x + CELL_W / 2, y + 86, `LEVEL ${item.unlockLevel}`, {
            size: 7,
            color: C.ember,
            align: 'center',
            letterSpacing: 1,
          }).setOrigin(0.5, 0),
        );
      } else if (equipped) {
        this.track(
          label(this, x + CELL_W / 2, y + 86, 'EQUIPPED', {
            size: 7,
            color: C.leaf,
            align: 'center',
            letterSpacing: 1,
          }).setOrigin(0.5, 0),
        );
      }

      const zone = this.track(
        this.add.zone(x, y, CELL_W, CELL_H).setOrigin(0, 0).setInteractive({ useHandCursor: true }),
      );
      zone.on('pointerdown', () => {
        if (item.id === preview[this.slot]) return;
        Sfx.play('ui_click');
        const look: Look = { ...preview, [this.slot]: item.id };
        this.previewLook = encodeLook(look);
        this.refreshPreview();
        this.rebuild();
      });
    });
  }

  private drawPager(): void {
    const items = lookSlotItems(this.slot);
    const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    this.page = Math.min(this.page, pages - 1);

    const draw = (x: number, w: number, name: 'left' | 'right', on: boolean, action: () => void): void => {
      const g = this.track(this.add.graphics());
      g.fillStyle(C.void, 0.55);
      g.fillRoundedRect(x, PAGER_Y, w, PAGER_H, 7);
      g.lineStyle(1, C.steel, on ? 0.55 : 0.25);
      g.strokeRoundedRect(x + 0.5, PAGER_Y + 0.5, w - 1, PAGER_H - 1, 7);
      drawIcon(g, name, x + w / 2, PAGER_Y + PAGER_H / 2, 16, on ? C.gold : C.stone);
      if (!on) return;
      const zone = this.track(
        this.add.zone(x, PAGER_Y, w, PAGER_H).setOrigin(0, 0).setInteractive({ useHandCursor: true }),
      );
      zone.on('pointerdown', action);
    };

    draw(RIGHT_X, 48, 'left', this.page > 0, () => {
      this.page -= 1;
      this.rebuild();
    });
    draw(RIGHT_X + RIGHT_W - 48, 48, 'right', this.page < pages - 1, () => {
      this.page += 1;
      this.rebuild();
    });
    this.track(
      label(this, RIGHT_X + RIGHT_W / 2, PAGER_Y + PAGER_H / 2, `${this.page + 1} / ${pages}  ·  ${items.length} ITEMS`, {
        size: 9,
        color: C.steel,
        align: 'center',
        letterSpacing: 1,
      }).setOrigin(0.5),
    );
  }

  // -------------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------------

  private rebuild(): void {
    this.browser.removeAll(true);
    this.drawBrowser();
    this.refreshEquipBar();
  }

  private equipSelected(): void {
    const preview = decodeLook(this.previewLook);
    const saved = decodeLook(this.savedLook);
    saved[this.slot] = preview[this.slot];
    this.savedLook = encodeLook(saved);
    saveProfile({ look: this.savedLook });
    Sfx.play('ui_confirm');
    if (session.net.status === 'open') {
      session.net.send({ t: 'profile', look: this.savedLook });
    }
    this.rebuild();
    this.warn('EQUIPPED');
  }

  private warn(message: string): void {
    this.notice.setText(message);
    this.notice.setColor(css(message.startsWith('EQUIPPED') ? C.leaf : C.ember));
    this.noticeUntil = this.time.now + 2400;
    if (!message.startsWith('EQUIPPED')) Sfx.play('ui_error');
  }

  private close(): void {
    Sfx.play('ui_confirm');
    // A paused scene is not `isActive`, so check for pause explicitly.
    if (this.scene.isPaused(this.from)) this.scene.resume(this.from);
    this.scene.stop();
  }

  handleBack(): boolean {
    this.close();
    return true;
  }

  override update(time: number): void {
    if (this.noticeUntil > 0 && time > this.noticeUntil) {
      this.notice.setText('');
      this.noticeUntil = 0;
    }
  }
}

function itemFor(slot: LookSlot, id: number): CosmeticDef {
  const items = lookSlotItems(slot);
  return items.find((item) => item.id === id) ?? items[0]!;
}
