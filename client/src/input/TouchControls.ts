import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '@shared';
import { C } from '../art/palette';
import { uiRight } from '../view';

export const touchState = {
  moveX: 0,
  moveY: 0,
  aimAngle: 0,
  aimActive: false,
  firing: false,
  firePressed: false,
  dashPressed: false,
  swapPressed: false,
  reloadPressed: false,
  interactPressed: false,
  interact: false,
  cycleWeaponPressed: false,
  slotPressed: null as number | null,
  active: false,
};

export function consumeTouchEdges(): void {
  touchState.firePressed = false;
  touchState.dashPressed = false;
  touchState.swapPressed = false;
  touchState.reloadPressed = false;
  touchState.interactPressed = false;
  touchState.cycleWeaponPressed = false;
  touchState.slotPressed = null;
}

interface Button {
  key: string;
  x: number;
  y: number;
  r: number;
  label: string;
  color: number;
  enabled: boolean;
  visible: boolean;
}

/** Floating thumbstick + action buttons, drawn in the HUD scene. */
export class TouchControls {
  private scene: Phaser.Scene;
  private g: Phaser.GameObjects.Graphics;
  private labels: Phaser.GameObjects.Text[] = [];
  private buttons: Button[];
  private moveId = -1;
  private fireId = -1;
  private useId = -1;
  private origin = new Phaser.Math.Vector2();
  private fireStart = new Phaser.Math.Vector2();
  private knob = new Phaser.Math.Vector2();
  private radius = 58;
  private dashRatio = 0;
  private visible: boolean;
  private world = new Phaser.Math.Vector2();

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.visible =
      navigator.maxTouchPoints > 0 ||
      'ontouchstart' in window ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);
    this.g = scene.add.graphics().setDepth(1000);
    // Anchor to the real screen edge so thumbs reach them on tall phones.
    const right = uiRight();
    this.buttons = [
      { key: 'fire', x: right - 84, y: VIEW_H - 88, r: 46, label: 'FIRE', color: C.ember, enabled: true, visible: true },
      { key: 'dash', x: right - 190, y: VIEW_H - 82, r: 36, label: 'DASH', color: C.ice, enabled: true, visible: true },
      { key: 'swap', x: right - 88, y: VIEW_H - 196, r: 30, label: 'SWAP', color: C.gold, enabled: true, visible: true },
      { key: 'use', x: right - 186, y: VIEW_H - 178, r: 30, label: 'GRAB', color: C.silver, enabled: true, visible: true },
      { key: 'skill', x: right - 276, y: VIEW_H - 248, r: 26, label: 'SKILL', color: C.arcane, enabled: false, visible: true },
    ];
    if (!this.visible) {
      this.g.setVisible(false);
      return;
    }
    scene.input.addPointer(4);
    for (const b of this.buttons) {
      const t = scene.add
        .text(b.x, b.y, b.label, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: b.enabled ? '#d7dee8' : '#6b7a91',
        })
        .setOrigin(0.5)
        .setDepth(1001);
      this.labels.push(t);
    }
    scene.input.on('pointerdown', this.onDown, this);
    scene.input.on('pointermove', this.onMove, this);
    scene.input.on('pointerup', this.onUp, this);
    scene.input.on('pointerupoutside', this.onUp, this);
    this.draw();
  }

  /** Convert a canvas pointer to this (centred) scene's world space. */
  private toWorld(pointer: Phaser.Input.Pointer): Phaser.Math.Vector2 {
    return this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y, this.world);
  }

  private hit(x: number, y: number): Button | null {
    for (const b of this.buttons) {
      if (!b.visible) continue;
      if (Phaser.Math.Distance.Between(x, y, b.x, b.y) <= b.r + 8) return b;
    }
    return null;
  }

  private onDown(pointer: Phaser.Input.Pointer): void {
    if (!this.visible) return;
    touchState.active = true;
    const p = this.toWorld(pointer);
    const btn = this.hit(p.x, p.y);
    if (btn) {
      if (!btn.enabled) return;
      if (btn.key === 'fire') {
        this.fireId = pointer.id;
        this.fireStart.set(p.x, p.y);
        touchState.firing = true;
        touchState.firePressed = true;
        touchState.aimActive = false;
      } else if (btn.key === 'dash') {
        touchState.dashPressed = true;
      } else if (btn.key === 'swap') {
        touchState.swapPressed = true;
      } else if (btn.key === 'use') {
        this.useId = pointer.id;
        touchState.interactPressed = true;
        touchState.interact = true;
      }
      this.draw();
      return;
    }
    if (p.x < 300 && p.y < 130) return;
    if (p.x < VIEW_W * 0.45 && this.moveId === -1) {
      this.moveId = pointer.id;
      this.origin.set(p.x, p.y);
      this.knob.set(0, 0);
      this.draw();
    }
  }

  private onMove(pointer: Phaser.Input.Pointer): void {
    if (!this.visible) return;
    if (pointer.id === this.moveId) {
      const p = this.toWorld(pointer);
      const dx = (p.x - this.origin.x) / this.radius;
      const dy = (p.y - this.origin.y) / this.radius;
      const len = Math.hypot(dx, dy);
      const clamped = Math.min(1, len);
      const nx = len > 0 ? (dx / len) * clamped : 0;
      const ny = len > 0 ? (dy / len) * clamped : 0;
      if (len < 0.12) {
        touchState.moveX = 0;
        touchState.moveY = 0;
        this.knob.set(0, 0);
      } else {
        touchState.moveX = nx;
        touchState.moveY = ny;
        this.knob.set(nx * this.radius, ny * this.radius);
      }
      this.draw();
    }
    if (pointer.id === this.fireId) {
      const p = this.toWorld(pointer);
      const dx = p.x - this.fireStart.x;
      const dy = p.y - this.fireStart.y;
      if (Math.hypot(dx, dy) > 22) {
        touchState.aimActive = true;
        touchState.aimAngle = Math.atan2(dy, dx);
        this.draw();
      }
    }
  }

  private onUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.moveId) {
      this.moveId = -1;
      touchState.moveX = 0;
      touchState.moveY = 0;
      this.knob.set(0, 0);
      this.draw();
    }
    if (pointer.id === this.fireId) {
      this.fireId = -1;
      touchState.firing = false;
      touchState.aimActive = false;
      this.draw();
    }
    // Only the finger holding GRAB releases the hold: lifting the thumbstick
    // or fire finger must not cancel a revive/chest channel.
    if (pointer.id === this.useId) {
      this.useId = -1;
      touchState.interact = false;
    }
  }

  private draw(): void {
    const g = this.g;
    g.clear();
    if (!this.visible) return;

    if (this.moveId !== -1) {
      g.fillStyle(C.ink, 0.45);
      g.fillCircle(this.origin.x, this.origin.y, this.radius);
      g.lineStyle(2, C.silver, 0.35);
      g.strokeCircle(this.origin.x, this.origin.y, this.radius);
      g.fillStyle(C.steel, 0.8);
      g.fillCircle(this.origin.x + this.knob.x, this.origin.y + this.knob.y, 24);
      g.lineStyle(1, C.bone, 0.5);
      g.strokeCircle(this.origin.x + this.knob.x, this.origin.y + this.knob.y, 24);
    }

    for (const b of this.buttons) {
      if (!b.visible) continue;
      const pressed =
        (b.key === 'fire' && this.fireId !== -1) ||
        (b.key === 'dash' && touchState.dashPressed) ||
        (b.key === 'swap' && touchState.swapPressed) ||
        (b.key === 'use' && this.useId !== -1);
      g.fillStyle(b.color, b.enabled ? (pressed ? 0.55 : 0.22) : 0.06);
      g.fillCircle(b.x, b.y, b.r);
      g.lineStyle(2, b.color, b.enabled ? 0.8 : 0.22);
      g.strokeCircle(b.x, b.y, b.r);
      if (b.key === 'fire') {
        g.fillStyle(C.bone, 0.85);
        g.fillCircle(b.x, b.y, 6);
        if (this.fireId !== -1 && touchState.aimActive) {
          g.lineStyle(2, C.ember, 0.65);
          g.lineBetween(
            b.x + Math.cos(touchState.aimAngle) * 12,
            b.y + Math.sin(touchState.aimAngle) * 12,
            b.x + Math.cos(touchState.aimAngle) * (b.r + 16),
            b.y + Math.sin(touchState.aimAngle) * (b.r + 16),
          );
        }
      }
      if (b.key === 'dash') {
        const frac = Math.max(0, Math.min(1, 1 - this.dashRatio));
        if (frac < 0.999) {
          g.lineStyle(4, C.ink, 0.55);
          g.strokeCircle(b.x, b.y, b.r + 6);
        }
        g.lineStyle(4, frac >= 1 ? C.ice : C.steel, 0.95);
        g.beginPath();
        g.arc(b.x, b.y, b.r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac, false);
        g.strokePath();
      }
    }
  }

  setDashRatio(ratio: number): void {
    const next = Math.max(0, Math.min(1, ratio));
    if (Math.abs(next - this.dashRatio) < 0.01) return;
    this.dashRatio = next;
    this.draw();
  }

  setLabel(key: string, text: string): void {
    const b = this.buttons.find((x) => x.key === key);
    if (!b) return;
    b.label = text;
    const idx = this.buttons.indexOf(b);
    this.labels[idx]?.setText(text);
  }

  setVisible(key: string, visible: boolean): void {
    const b = this.buttons.find((x) => x.key === key);
    if (!b || b.visible === visible) return;
    b.visible = visible;
    const idx = this.buttons.indexOf(b);
    this.labels[idx]?.setVisible(visible);
    this.draw();
  }

  setEnabled(key: string, enabled: boolean): void {
    const b = this.buttons.find((x) => x.key === key);
    if (b && b.enabled !== enabled) {
      b.enabled = enabled;
      const idx = this.buttons.indexOf(b);
      this.labels[idx]?.setColor(enabled ? '#d7dee8' : '#6b7a91');
      this.draw();
    }
  }

  destroy(): void {
    this.scene.input.off('pointerdown', this.onDown, this);
    this.scene.input.off('pointermove', this.onMove, this);
    this.scene.input.off('pointerup', this.onUp, this);
    this.scene.input.off('pointerupoutside', this.onUp, this);
    this.g.destroy();
    for (const t of this.labels) t.destroy();
  }
}
