import Phaser from 'phaser';
import { consumeTouchEdges, touchState } from './TouchControls';

export interface InputState {
  moveX: number;
  moveY: number;
  aimAngle: number;
  aimActive: boolean;
  firing: boolean;
  dashPressed: boolean;
  swapPressed: boolean;
  reloadPressed: boolean;
  interactPressed: boolean;
  interact: boolean;
}

export type InputFrame = InputState;

/**
 * Turns the on-screen touch controls into one frame consumed by the player.
 * The game is phone-only: there is no keyboard or mouse path to merge.
 */
export class InputRouter {
  private frame: InputFrame = {
    moveX: 0,
    moveY: 0,
    aimAngle: 0,
    aimActive: false,
    firing: false,
    dashPressed: false,
    swapPressed: false,
    reloadPressed: false,
    interactPressed: false,
    interact: false,
  };

  read(_playerX: number, _playerY: number, _camera: Phaser.Cameras.Scene2D.Camera): InputFrame {
    const f = this.frame;

    f.moveX = touchState.moveX;
    f.moveY = touchState.moveY;
    f.aimAngle = touchState.aimAngle;
    f.aimActive = touchState.aimActive;
    f.firing = touchState.firing;
    f.dashPressed = touchState.dashPressed;
    f.swapPressed = touchState.swapPressed;
    f.reloadPressed = touchState.reloadPressed;
    f.interactPressed = touchState.interactPressed;
    f.interact = touchState.interact;

    consumeTouchEdges();
    return f;
  }
}
