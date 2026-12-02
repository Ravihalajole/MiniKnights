import Phaser from 'phaser';
import { VIEW_H } from '@shared';
import { gameWidth, sideInset } from '../view';

export interface FieldOpts {
  maxLength?: number;
  numeric?: boolean;
  upper?: boolean;
  placeholder?: string;
  align?: 'left' | 'center';
  /** Design-space font size; defaults to roughly half the field height. */
  fontSize?: number;
  /** Mobile keyboard action key, e.g. `done` or `go`. */
  enterKeyHint?: 'done' | 'go' | 'next' | 'search' | 'send';
  /** Called when the keyboard action key is pressed; the field blurs first. */
  onSubmit?: () => void;
}

/**
 * A real HTML <input> laid over the scaled canvas. Native mobile keyboards are
 * the only reliable text entry inside a WebView, so the lobby uses this.
 */
export class HtmlField {
  readonly el: HTMLInputElement;
  private scene: Phaser.Scene;
  private x: number;
  private y: number;
  private w: number;
  private h: number;
  private fontSize: number;
  private onSubmit: (() => void) | undefined;
  private onResize = (): void => this.place();

  constructor(scene: Phaser.Scene, x: number, y: number, w: number, h: number, opts: FieldOpts = {}) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.fontSize = opts.fontSize ?? h * 0.52;
    this.onSubmit = opts.onSubmit;
    const el = document.createElement('input');
    el.type = 'text';
    el.autocomplete = 'off';
    el.autocapitalize = opts.upper ? 'characters' : 'off';
    el.enterKeyHint = opts.enterKeyHint ?? 'done';
    el.spellcheck = false;
    el.maxLength = opts.maxLength ?? 24;
    el.placeholder = opts.placeholder ?? '';
    el.inputMode = opts.numeric ? 'numeric' : 'text';
    el.style.cssText = [
      'position:fixed',
      'z-index:30',
      'box-sizing:border-box',
      'background:#151a24',
      'color:#e8e2d4',
      'border:2px solid #b8933f',
      'outline:none',
      'padding:0 10px',
      'font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace',
      'font-weight:bold',
      'letter-spacing:2px',
      opts.align === 'center' ? 'text-align:center' : 'text-align:left',
    ].join(';');
    if (opts.upper) {
      el.addEventListener('input', () => {
        const at = el.selectionStart ?? el.value.length;
        el.value = el.value.toUpperCase();
        el.setSelectionRange(at, at);
      });
    }
    el.addEventListener('keydown', (event) => {
      event.stopPropagation();
      if (event.key === 'Enter') {
        event.preventDefault();
        el.blur();
        this.onSubmit?.();
      } else if (event.key === 'Escape') {
        el.blur();
      }
    });
    document.body.appendChild(el);
    this.el = el;
    this.place();
    window.addEventListener('resize', this.onResize);
    window.visualViewport?.addEventListener('resize', this.onResize);
    window.visualViewport?.addEventListener('scroll', this.onResize);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy());
  }

  private place(): void {
    if (!this.el.isConnected) return;
    const rect = this.scene.game.canvas.getBoundingClientRect();
    // Fields live in a centred UI scene: world x = screen x - side inset.
    const sx = rect.width / gameWidth();
    const sy = rect.height / VIEW_H;
    const width = this.w * sx;
    const height = this.h * sy;
    let top = rect.top + this.y * sy;

    // Android does not always resize the layout viewport for the IME. When the
    // visual viewport does shrink, lift the field so the keyboard cannot cover
    // it, whatever the scene layout happens to be.
    const vv = window.visualViewport;
    if (vv && top + height > vv.offsetTop + vv.height - 8) {
      top = Math.max(8, vv.offsetTop + vv.height - height - 8);
    }

    this.el.style.left = `${rect.left + (this.x + sideInset()) * sx}px`;
    this.el.style.top = `${top}px`;
    this.el.style.width = `${width}px`;
    this.el.style.height = `${height}px`;
    this.el.style.fontSize = `${Math.max(12, this.fontSize * sy)}px`;
  }

  get value(): string {
    return this.el.value.trim();
  }

  set value(next: string) {
    this.el.value = next;
  }

  focus(): void {
    this.el.focus();
  }

  destroy(): void {
    window.removeEventListener('resize', this.onResize);
    window.visualViewport?.removeEventListener('resize', this.onResize);
    window.visualViewport?.removeEventListener('scroll', this.onResize);
    this.el.remove();
  }
}
