import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '@shared';
import { C } from '../art/palette';
import { Sfx } from '../audio/sfx';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiWidth } from '../view';

interface GameLike {
  exitToMenu(): void;
}

/** Local pause overlay for the Android back button. The host keeps simulating. */
export class PauseScene extends Phaser.Scene {
  private gameKey = 'NetGame';
  private hudKey = 'PvpHud';

  constructor() {
    super('Pause');
  }

  create(data: { game?: string; hud?: string }): void {
    this.gameKey = data.game ?? 'NetGame';
    this.hudKey = data.hud ?? 'PvpHud';
    centerUiCamera(this.cameras.main);

    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.void, 0.8);
    panel(this, VIEW_W / 2 - 170, VIEW_H / 2 - 150, 340, 300, C.ink, 0.96);

    label(this, VIEW_W / 2, VIEW_H / 2 - 122, 'PAUSED', {
      size: 22,
      color: C.gold,
      align: 'center',
      letterSpacing: 4,
    }).setOrigin(0.5);
    label(this, VIEW_W / 2, VIEW_H / 2 - 88, 'THE HOST KEEPS RUNNING THE MATCH.', {
      size: 9,
      color: C.steel,
      align: 'center',
    }).setOrigin(0.5);

    button(this, VIEW_W / 2 - 130, VIEW_H / 2 - 50, 260, 44, 'RESUME  [ESC]', () => this.resume());
    button(
      this,
      VIEW_W / 2 - 130,
      VIEW_H / 2 + 8,
      260,
      44,
      'CONTROLS',
      () => this.openControls(),
      C.ice,
    );
    button(
      this,
      VIEW_W / 2 - 130,
      VIEW_H / 2 + 66,
      260,
      44,
      'LEAVE MATCH',
      () => this.leave(),
      C.blood,
    );

    this.input.keyboard?.on('keydown-ESC', () => this.resume());
    this.input.keyboard?.on('keydown-BACKSPACE', () => this.resume());

    Sfx.play('ui_click');
  }

  /** Android back closes the pause overlay. */
  handleBack(): boolean {
    this.resume();
    return true;
  }

  private openControls(): void {
    if (this.scene.isActive('Settings')) return;
    Sfx.play('ui_click');
    this.scene.launch('Settings', { from: 'Pause' });
  }

  private resume(): void {
    Sfx.play('ui_confirm');
    this.scene.resume(this.gameKey);
    this.scene.resume(this.hudKey);
    this.scene.stop();
  }

  private leave(): void {
    const game = this.scene.get(this.gameKey) as unknown as GameLike;
    this.scene.resume(this.gameKey);
    this.scene.resume(this.hudKey);
    this.scene.stop();
    game.exitToMenu();
  }
}
