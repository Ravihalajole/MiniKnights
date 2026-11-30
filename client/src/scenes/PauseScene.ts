import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '@shared';
import { C } from '../art/palette';
import { Sfx } from '../audio/sfx';
import { watchNative } from '../native';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiWidth } from '../view';

interface GameLike {
  exitToMenu(): void;
}

/** Local pause overlay for the Android back button. The host keeps simulating. */
export class PauseScene extends Phaser.Scene {
  private gameKey = 'NetGame';
  private hudKey = 'PvpHud';
  private nativeOff: (() => void) | null = null;

  constructor() {
    super('Pause');
  }

  create(data: { game?: string; hud?: string }): void {
    this.gameKey = data.game ?? 'NetGame';
    this.hudKey = data.hud ?? 'PvpHud';
    centerUiCamera(this.cameras.main);

    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.void, 0.8);
    panel(this, VIEW_W / 2 - 170, VIEW_H / 2 - 120, 340, 240, C.ink, 0.96);

    label(this, VIEW_W / 2, VIEW_H / 2 - 92, 'PAUSED', {
      size: 22,
      color: C.gold,
      align: 'center',
      letterSpacing: 4,
    }).setOrigin(0.5);
    label(this, VIEW_W / 2, VIEW_H / 2 - 58, 'THE HOST KEEPS RUNNING THE MATCH.', {
      size: 9,
      color: C.steel,
      align: 'center',
    }).setOrigin(0.5);

    button(this, VIEW_W / 2 - 130, VIEW_H / 2 - 20, 260, 44, 'RESUME  [ESC]', () => this.resume());
    button(
      this,
      VIEW_W / 2 - 130,
      VIEW_H / 2 + 38,
      260,
      44,
      'LEAVE MATCH',
      () => this.leave(),
      C.blood,
    );

    this.input.keyboard?.on('keydown-ESC', () => this.resume());
    this.input.keyboard?.on('keydown-BACKSPACE', () => this.resume());

    void watchNative({
      onBackground: () => {},
      onForeground: () => {},
      onBack: () => this.resume(),
    }).then((off) => {
      if (this.scene.isActive()) this.nativeOff = off;
      else off();
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.nativeOff?.();
      this.nativeOff = null;
    });
    Sfx.play('ui_click');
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
