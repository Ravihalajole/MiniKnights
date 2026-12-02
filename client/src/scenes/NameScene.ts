import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '@shared';
import { C } from '../art/palette';
import { Sfx } from '../audio/sfx';
import { HtmlField } from '../net/HtmlField';
import { loadProfile, sanitizeProfileName, saveProfile } from '../profile';
import { button, label, panel } from '../ui/theme';
import { centerUiCamera, uiWidth } from '../view';

/**
 * First-launch identity gate. A name is required before the menu (or any
 * hosted/joined room) opens, and every symbol the player types is kept.
 */
export class NameScene extends Phaser.Scene {
  private nextScene = 'Menu';
  private nextData: Record<string, unknown> | undefined;
  private field!: HtmlField;
  private error!: Phaser.GameObjects.Text;

  constructor() {
    super('Name');
  }

  create(data: { nextScene?: string; nextData?: Record<string, unknown> } = {}): void {
    this.cameras.main.setBackgroundColor(C.void);
    centerUiCamera(this.cameras.main);
    this.nextScene = data.nextScene ?? 'Menu';
    this.nextData = data.nextData;

    this.add.rectangle(VIEW_W / 2, VIEW_H / 2, uiWidth(), VIEW_H, C.void, 1).setInteractive();

    // Keep the whole form in the top half of the screen: the on-screen
    // keyboard opens over the lower half in landscape, and the old centred
    // panel put the field right on the keyboard edge.
    panel(this, 220, 40, 520, 216, C.ink, 0.98);

    label(this, VIEW_W / 2, 64, 'WELCOME TO MINIKNIGHTS', {
      size: 22,
      color: C.gold,
      bold: true,
      align: 'center',
      letterSpacing: 4,
    }).setOrigin(0.5);
    label(this, VIEW_W / 2, 92, 'WHAT SHOULD WE CALL YOU?', {
      size: 11,
      color: C.bone,
      align: 'center',
      letterSpacing: 2,
    }).setOrigin(0.5);

    this.field = new HtmlField(this, 260, 108, 440, 50, {
      // 24 UTF-16 units leaves room for 12 emoji; save trims to 12 code points.
      maxLength: 24,
      placeholder: 'Your name',
      align: 'center',
      fontSize: 24,
      enterKeyHint: 'done',
      onSubmit: () => this.save(),
    });
    this.field.value = loadProfile().name;

    label(this, VIEW_W / 2, 172, 'LETTERS, NUMBERS AND SYMBOLS ARE ALL WELCOME.', {
      size: 8,
      color: C.steel,
      align: 'center',
      letterSpacing: 1,
    }).setOrigin(0.5);

    this.error = label(this, VIEW_W / 2, 190, '', {
      size: 9,
      color: C.ember,
      bold: true,
      align: 'center',
    }).setOrigin(0.5);

    button(this, 260, 202, 440, 40, 'SAVE NAME', () => this.save(), C.gold);
    this.time.delayedCall(120, () => this.field.focus());
    Sfx.play('ui_click');
  }

  private save(): void {
    const name = sanitizeProfileName(this.field.value);
    if (!name) {
      this.error.setText('PICK A NAME TO CONTINUE');
      Sfx.play('ui_error');
      this.field.focus();
      return;
    }
    saveProfile({ name });
    Sfx.play('ui_confirm');
    this.scene.start(this.nextScene, this.nextData);
  }

  /** Back cannot skip the first-launch name. */
  handleBack(): boolean {
    this.error.setText('PICK A NAME TO CONTINUE');
    Sfx.play('ui_error');
    return true;
  }
}
