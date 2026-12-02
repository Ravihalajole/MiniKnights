import Phaser from 'phaser';
import { consumeTouchEdges, tickTouchAim, touchState } from './TouchControls';
import { chooseAim } from './touchAim';

export interface InputState {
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
}

export interface InputFrame extends InputState {
  /** 0 = normal camera look-ahead, 1 = aim pad pushed to its limit. */
  aimLook: number;
}

/**
 * Turns the on-screen touch controls into one frame consumed by the player.
 * The game is phone-only: there is no keyboard or mouse path to merge.
 */
export class InputRouter {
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
    aimLook: 0,
  };

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  read(_playerX: number, _playerY: number, _camera: Phaser.Cameras.Scene2D.Camera): InputFrame {
    tickTouchAim(this.scene.time.now);
    const f = this.frame;

    f.moveX = touchState.moveX;
    f.moveY = touchState.moveY;

    const aim = chooseAim(touchState.aimActive, touchState.aimAngle, touchState.aimLook, false, 0);
    f.aimAngle = aim.angle;
    f.aimActive = aim.active;
    f.aimLook = aim.look;

    f.firing = touchState.firing;
    f.firePressed = touchState.firePressed;
    f.dashPressed = touchState.dashPressed;
    f.swapPressed = touchState.swapPressed;
    f.reloadPressed = touchState.reloadPressed;
    f.interactPressed = touchState.interactPressed;
    f.interact = touchState.interact;

    consumeTouchEdges();
    return f;
  }
}
