import { RENDER_SCALE } from '@shared';
import { DESIGN_W, DESIGN_H, centerUiCamera, chooseGameWidth, gameWidth, sideInset, uiLeft, uiRight, uiWidth } from '../src/view';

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

  function cameraProbe() {
    const seen = { zoom: Number.NaN, cx: Number.NaN, cy: Number.NaN };
    return {
      seen,
      cam: {
        setScroll() {
          /* superseded by centreOn */
        },
        setZoom(zoom: number) {
          seen.zoom = zoom;
        },
        centerOn(x: number, y: number) {
          seen.cx = x;
          seen.cy = y;
        },
      },
    };
  }

  it('scales the UI camera and centres the 960 layout on a wide screen', () => {
    chooseGameWidth(2400, 1080);
    const { seen, cam } = cameraProbe();
    centerUiCamera(cam);
    expect(seen.zoom).toBe(RENDER_SCALE);
    // The extra side strips keep the 960-wide layout centred.
    expect(seen.cx).toBe(DESIGN_W / 2);
    expect(seen.cy).toBe(DESIGN_H / 2);
  });

  it('keeps the same UI camera scale on a 16:9 screen', () => {
    chooseGameWidth(1280, 720);
    const { seen, cam } = cameraProbe();
    centerUiCamera(cam);
    expect(seen.zoom).toBe(RENDER_SCALE);
    expect(seen.cx).toBe(DESIGN_W / 2);
  });
});
