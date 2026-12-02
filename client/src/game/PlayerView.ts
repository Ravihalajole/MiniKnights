import Phaser from 'phaser';
import type { ClassId } from '@shared';
import { FRAMES, PLAYER_DISPLAY_SCALE, PLAYER_SHADOW_Y, ensurePlayerLook, playerKey, weaponKey, type AnimState, type Dir } from '../art/sprites';
import { ART_INV } from '../art/pixel';
import { knightWalkTime } from '../art/player/bitmap';
import { IDLE_FRAME_TIME, frameTime } from '../art/player/pose';
import type { Player } from './Player';

/** Owns the player's sprite, shadow and weapon overlay, and animates them. */
export class PlayerView {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Image;
  readonly weaponSprite: Phaser.GameObjects.Image;
  private walkTimer = 0;
  private idleTimer = 0;
  private lastState: AnimState = 'idle';
  private readonly look: number;

  constructor(scene: Phaser.Scene, classId: ClassId, x: number, y: number, look = 0) {
    this.look = look;
    ensurePlayerLook(scene, classId, look);
    this.shadow = scene.add
      .image(x, y + PLAYER_SHADOW_Y, 'shadow')
      .setDepth(14)
      .setScale(1.3 * ART_INV)
      .setAlpha(0.75);
    this.sprite = scene.add
      .sprite(x, y, playerKey(classId, 'down', 'idle', 0, look))
      .setScale(PLAYER_DISPLAY_SCALE)
      .setDepth(15);
    this.weaponSprite = scene.add
      .image(x, y, weaponKey('pistol'))
      .setScale(1.15 * ART_INV)
      .setDepth(16)
      .setOrigin(0.18, 0.5);
  }

  update(dt: number, p: Player): void {
    this.sprite.setPosition(p.body.x, p.body.y);
    this.shadow.setPosition(p.body.x, p.body.y + PLAYER_SHADOW_Y);
    const speed = Math.hypot(p.body.vx, p.body.vy);
    let state: AnimState = 'idle';
    if (p.isDashing) state = 'dash';
    else if (speed > 12) state = 'walk';
    else if (p.cooldown > 0.01) state = 'attack';

    if (state !== this.lastState) {
      if (state === 'walk') this.walkTimer = 0;
      if (state === 'idle') this.idleTimer = 0;
      this.lastState = state;
    }
    this.walkTimer += dt;
    this.idleTimer += dt;
    const sin = Math.sin(p.aimAngle);
    const dir: Dir = Math.abs(sin) > 0.62 ? (sin < 0 ? 'up' : 'down') : 'side';
    const flipX = dir === 'side' && Math.cos(p.aimAngle) < 0;
    const baseStep = frameTime('walk', speed);
    const step = p.classId === 'knight' ? knightWalkTime(dir, baseStep) : baseStep;
    const frame =
      state === 'walk'
        ? Math.floor(this.walkTimer / step) % FRAMES.walk
        : state === 'idle'
          ? Math.floor(this.idleTimer / IDLE_FRAME_TIME) % FRAMES.idle
          : 0;

    this.sprite
      .setTexture(playerKey(p.classId, dir, state, frame, this.look))
      .setFlipX(flipX)
      .setAlpha(p.hidden ? 0.5 : 1)
      .setDepth(p.body.y);

    const handDist = 14 - p.recoil * 4;
    const hx = p.body.x + Math.cos(p.aimAngle) * handDist;
    const hy = p.body.y + Math.sin(p.aimAngle) * handDist - 2;
    this.weaponSprite
      .setTexture(weaponKey(p.slot.id))
      .setPosition(hx, hy)
      .setRotation(p.aimAngle)
      .setFlipY(Math.cos(p.aimAngle) < 0)
      .setDepth(p.body.y + 1);

    if (p.body.iframe > 0 && Math.floor(p.body.iframe * 30) % 2 === 0) {
      this.sprite.setAlpha(0.55);
    }
  }

  flash(): void {
    this.sprite.setTintFill(0xffffff);
    this.sprite.scene.time.delayedCall(60, () => this.sprite.clearTint());
  }

  setVisible(visible: boolean): void {
    this.sprite.setVisible(visible).setAlpha(1);
    this.weaponSprite.setVisible(visible);
    this.shadow.setVisible(visible);
  }
}
