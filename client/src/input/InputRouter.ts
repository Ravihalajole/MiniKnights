import Phaser from 'phaser';
import { KeyboardMouse, type KeyFrame } from './KeyboardMouse';
import { consumeTouchEdges, tickTouchAim, touchState } from './TouchControls';
import { chooseAim } from './touchAim';

export interface InputFrame extends KeyFrame {
  skillPressed: boolean;
  /** 0 = normal camera look-ahead, 1 = aim pad pushed to its limit. */
  aimLook: number;
}

/** Merges keyboard/mouse and touch into one frame consumed by the player. */
export class InputRouter {
  private kb: KeyboardMouse;
  private scene: Phaser.Scene;
  private frame: InputFrame = {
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
    slotPressed: null,
    skillPressed: false,
    aimLook: 0,
  };

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.kb = new KeyboardMouse(scene);
  }

  read(playerX: number, playerY: number, camera: Phaser.Cameras.Scene2D.Camera): InputFrame {
    tickTouchAim(this.scene.time.now);
    const kb = this.kb.read(playerX, playerY, camera);
    const f = this.frame;

    f.moveX = kb.moveX + touchState.moveX;
    f.moveY = kb.moveY + touchState.moveY;
    const len = Math.hypot(f.moveX, f.moveY);
    if (len > 1) {
      f.moveX /= len;
      f.moveY /= len;
    }

    const aim = chooseAim(
      touchState.aimActive,
      touchState.aimAngle,
      touchState.aimLook,
      kb.aimActive,
      kb.aimAngle,
    );
    f.aimAngle = aim.angle;
    f.aimActive = aim.active;
    f.aimLook = aim.look;

    f.firing = kb.firing || touchState.firing;
    f.firePressed = kb.firePressed || touchState.firePressed;
    f.dashPressed = kb.dashPressed || touchState.dashPressed;
    f.swapPressed = kb.swapPressed || touchState.swapPressed;
    f.reloadPressed = kb.reloadPressed || touchState.reloadPressed;
    f.interactPressed = kb.interactPressed || touchState.interactPressed;
    f.interact = kb.interact || touchState.interact;
    f.cycleWeaponPressed = kb.cycleWeaponPressed || touchState.cycleWeaponPressed;
    f.slotPressed = kb.slotPressed ?? touchState.slotPressed;
    f.skillPressed = false;

    consumeTouchEdges();
    return f;
  }
}
