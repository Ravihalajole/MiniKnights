import type Phaser from 'phaser';

/**
 * A failed image decode can leave an empty or dark texture. Sample a few
 * pixels so an arena can fall back to a drawn backdrop instead of showing a
 * black map.
 */
export function textureUsable(scene: Phaser.Scene, key: string): boolean {
  if (!scene.textures.exists(key)) return false;
  const tex = scene.textures.get(key);
  if (!tex || tex.key === '__MISSING') return false;
  const source = tex.getSourceImage() as
    | HTMLImageElement
    | HTMLCanvasElement
    | ImageBitmap
    | undefined;
  if (!source) return false;
  const img = source as HTMLImageElement;
  const w = Number(img.naturalWidth ?? img.width ?? 0);
  const h = Number(img.naturalHeight ?? img.height ?? 0);
  if (w < 2 || h < 2) return false;
  if (typeof document === 'undefined') return true;
  try {
    const probe = document.createElement('canvas');
    probe.width = 16;
    probe.height = 16;
    const ctx = probe.getContext('2d', { willReadFrequently: true });
    if (!ctx) return true;
    ctx.drawImage(source as CanvasImageSource, 0, 0, 16, 16);
    const data = ctx.getImageData(0, 0, 16, 16).data;
    let painted = 0;
    let luma = 0;
    let bright = 0;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3]!;
      if (a <= 8) continue;
      painted++;
      const l = (data[i]! + data[i + 1]! + data[i + 2]!) / 3;
      luma += l;
      if (l > 90) bright++;
    }
    // Reject an empty texture, a mostly transparent one, and one that
    // rasterized dark (a failed SVG gradient often leaves black fills). The
    // park art is a bright daytime scene, so a low average luma or too few
    // bright pixels means the raster is broken.
    return painted > 200 && luma / painted > 60 && bright / painted > 0.3;
  } catch {
    // A failed decode or a tainted canvas is not usable. The park art is a
    // same-origin PNG, so an exception here means the raster is broken.
    return false;
  }
}
