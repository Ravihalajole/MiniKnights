import Phaser from 'phaser';

export interface KeyFrame {
  moveX: number;
  moveY: number;
  aimAngle: number;
  aimActive: boolean;
  firing: boolean;
  firePressed: boolean;
  dashPressed: boolean;
  swapPressed: boolean;
  reloadPressed: boolean;
  interactPressed: boolean;
  interact: boolean;
  cycleWeaponPressed: boolean;
  slotPressed: number | null;
}

/** WASD + mouse + Space/Q/E/R/F/T/1/2. */
export class KeyboardMouse {
  private scene: Phaser.Scene;
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private wasDown = false;
  private coarse = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.coarse =
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ||
      navigator.maxTouchPoints > 0;
    const kb = scene.input.keyboard;
    if (!kb) {
      console.warn('[MK] keyboard input unavailable');
      return;
    }
    this.keys = kb.addKeys('W,A,S,D,SPACE,Q,E,R,F,T,ONE,TWO') as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;
  }

  read(playerX: number, playerY: number, camera: Phaser.Cameras.Scene2D.Camera): KeyFrame {
    const k = this.keys;
    const down = (name: string): boolean => Boolean(k[name]?.isDown);
    const just = (name: string): boolean => {
      const key = k[name];
      return key ? Phaser.Input.Keyboard.JustDown(key) : false;
    };

    let mx = 0;
    let my = 0;
    if (down('A')) mx -= 1;
    if (down('D')) mx += 1;
    if (down('W')) my -= 1;
    if (down('S')) my += 1;

    const pointer = this.scene.input.activePointer;
    const world = camera.getWorldPoint(pointer.x, pointer.y);
    const aimAngle = Math.atan2(world.y - playerY, world.x - playerX);

    const isDown = !this.coarse && pointer.isDown && pointer.leftButtonDown();
    const firePressed = isDown && !this.wasDown;
    this.wasDown = isDown;

    let slot: number | null = null;
    if (just('ONE')) slot = 0;
    if (just('TWO')) slot = 1;

    return {
      moveX: mx,
      moveY: my,
      aimAngle,
      aimActive: !this.coarse,
      firing: isDown,
      firePressed,
      dashPressed: just('SPACE'),
      swapPressed: just('Q'),
      reloadPressed: just('R'),
      interactPressed: just('F'),
      interact: down('F'),
      cycleWeaponPressed: just('T'),
      slotPressed: slot,
    };
  }
}
