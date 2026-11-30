import { DESIGN_W, centerUiCamera, chooseGameWidth, gameWidth, sideInset, uiLeft, uiRight, uiWidth } from '../src/view';

describe('wide canvas layout', () => {
  afterEach(() => {
    chooseGameWidth(1280, 720);
  });

  it('keeps the design width on a 16:9 screen', () => {
    expect(chooseGameWidth(1280, 720)).toBe(DESIGN_W);
    expect(gameWidth()).toBe(DESIGN_W);
    expect(sideInset()).toBe(0);
  });

  it('grows the canvas for tall phone aspect ratios', () => {
    expect(chooseGameWidth(2400, 1080)).toBe(1200);
    expect(gameWidth()).toBe(1200);
    expect(sideInset()).toBe(120);
    expect(uiLeft()).toBe(-120);
    expect(uiRight()).toBe(1080);
    expect(uiWidth()).toBe(1200);
  });

  it('clamps absurd and invalid sizes back to something drawable', () => {
    expect(chooseGameWidth(4000, 1080)).toBe(1600);
    expect(chooseGameWidth(0, 0)).toBe(DESIGN_W);
    expect(chooseGameWidth(Number.NaN, 720)).toBe(DESIGN_W);
    expect(chooseGameWidth(1280, -1)).toBe(DESIGN_W);
  });

  it('scrolls a UI camera left so the 960-wide layout stays centred', () => {
    chooseGameWidth(2400, 1080);
    let scrollX = Number.NaN;
    centerUiCamera({
      setScroll(x: number) {
        scrollX = x;
      },
    });
    expect(scrollX).toBe(-120);
  });

  it('leaves a 16:9 UI camera alone', () => {
    chooseGameWidth(1280, 720);
    let touched = false;
    centerUiCamera({
      setScroll() {
        touched = true;
      },
    });
    expect(touched).toBe(false);
  });
});
