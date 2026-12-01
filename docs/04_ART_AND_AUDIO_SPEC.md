# MiniKnights — Art, Lighting & Audio Specification

| Field | Value |
|---|---|
| Version | 1.6 (0.8.0 2× renderer and bitmap knight) |
| Date | 2026-12-01 |
| Style | Smooth chibi art, 2× backing store, rounded silhouettes, glossy visors, lit walls |
| Asset source | Procedural at runtime (Canvas drawing + Web Audio synthesis), plus one painted menu backdrop and one bitmap knight sheet |
| Binary assets | `client/public/art/knight-sheet.png` (1152×864, 288 px cells), `client/public/art/knight-side.png` (1152×144, eight 144 px side-walk cells) and `client/public/art/menu-hall.jpg`. The knight reference in `art-src/` is a build-time source, never shipped or loaded |

---

## 1. Art Direction

### 1.1 Pillars

1. **Read at a glance.** Every entity is identifiable by silhouette + one accent color within
   100 ms, even at 40% screen scale.
2. **Toy-like, not grim.** Bright saturated accents on desaturated stone. Impacts are sparks and
   confetti, not gore.
3. **One light source story.** Everything is lit by a cool ambient moon + warm local sources
   (torches, lava, muzzle flashes). Glows are additive, shadows are simple ellipses.
4. **One body per class.** The knight is a supplied bitmap; the wizard, rogue and engineer are
   drawn from a shared rig. Each reads as a different outfit (silhouette, materials, headgear),
   never as the same body in another colour. The knight recolours its whole armour from the suit
   colour; the procedural classes tint cloth only. World props stay chunky at 32 px while
   characters are authored at 48 px with chibi proportions, so the class gear reads at a glance
   on a phone.

### 1.2 Resolution & scale

| Item | Value |
|---|---|
| Tile | 32×32 px |
| Character art grid | 48×48 px, boot sole at y=44, centre x=24, collision radius 11 |
| Character textures | 96×96 px per animation frame (48×48 authored at `RENDER_SCALE = 2`) |
| Character on screen | 48 px in the world; 32 px in roster/HUD slots |
| Boss sprite | 96×96 px logical, stored at 192×192 |
| Small prop | 32×32; barrel/crate 32×32; pillar 64×64 |
| Projectile | 6×6 to 16×16 depending on type |
| Design resolution | 960×540 (16:9) logical, backed by a 1920×1080 canvas at 2×; `Scale.FIT`, letterbox bars in theme color |
| Camera zoom | 1.6 design zoom × `RENDER_SCALE` (3.2 device) desktop, 1.35–1.6 mobile based on screen height, clamped |
| World map | 48×36 tiles = 1536×1152 px logical (PvP); dungeon room 32×24 |

Pixel snapping: world sprites round position to the nearest device pixel after camera transform;
UI rounds to integer logical pixels.

---

## 2. Color Palette

Master palette (24 colors). Every generated sprite draws only from this set plus per-class and
per-rarity accents. This guarantees cohesion.

| # | Name | Hex | Use |
|---|---|---|---|
| 1 | Void | `#0B0E14` | Outlines, deepest shadow, letterbox |
| 2 | Ink | `#151A24` | UI panels, dark stone |
| 3 | Slate | `#222A38` | Stone shadow |
| 4 | Stone | `#394457` | Walls |
| 5 | StoneLit | `#4E5C73` | Wall top highlight |
| 6 | Steel | `#6B7A91` | Metal, gun bodies |
| 7 | Silver | `#9AA8BC` | Highlights, blades |
| 8 | Bone | `#D7DEE8` | Text, eyes, bone |
| 9 | White | `#F7FAFF` | Flash, muzzle core |
| 10 | Moss | `#2E6B4F` | Bushes, poison |
| 11 | Leaf | `#46A86B` | Bush highlight |
| 12 | Wood | `#7A4B2A` | Crates |
| 13 | WoodLit | `#A9713F` | Crate highlight |
| 14 | Rust | `#B4552D` | Barrels, rust |
| 15 | Ember | `#FF7A2F` | Fire, lava edge |
| 16 | Lava | `#FF3D1F` | Lava core |
| 17 | Gold | `#FFC94A` | Loot, crits, UI accent |
| 18 | Sand | `#E8C98A` | Desert/bone floor |
| 19 | Ice | `#7FE3FF` | Frost, shields |
| 20 | Arcane | `#B36BFF` | Wizard, magic |
| 21 | Blood | `#E0445C` | Enemy accents, danger |
| 22 | Toxic | `#B7F04A` | Slime, poison |
| 23 | TeamBlue | `#4FA3FF` | Knight / team 1 |
| 24 | TeamOrange | `#FFB13B` | Engineer / team 2 |

Additional semantic colors: Rogue `#3BE08C`, enemy elite `#FF5FA2`, rare `#4FA3FF`,
epic `#B36BFF`, common `#9AA8BC`.

**Contrast rule:** text is `Bone` on `Ink` at ≥85% opacity, or `Ink` on `Gold` for callouts.
Never place `Blood` text on `Stone`.

### 2.1 Per-theme tint ramps

| Theme | Floor base | Wall base | Accent light |
|---|---|---|---|
| Stone Keep | `#394457` | `#222A38` | torch `#FFB13B` |
| Ember Depths | `#4A2E2A` | `#2A1A1C` | lava `#FF7A2F` |
| Frozen Vault | `#2E4055` | `#1C2836` | ice `#7FE3FF` |
| Foundry (PvP) | `#3A3F46` | `#23262B` | furnace `#FF7A2F` |
| Overgrown Ruins (PvP) | `#2F4438` | `#1E2A24` | sun shafts `#FFC94A` |

---

## 3. Procedural Pixel-Art Pipeline

### 3.1 Principles

- **Deterministic:** a sprite is a pure function of `(seed, kind, variant)`. Same seed → same
  pixels on every device.
- **Layered:** shadow → base body → shading → detail → accent → outline → glow. Layers are
  applied in that order; the outline pass is mandatory for readability.
- **Data-driven:** palettes, proportions and frame offsets are tables, not scattered constants.
- **Audited:** a texture registry lists every required key; boot fails loudly if one is missing.

### 3.2 Core primitives (`client/src/art/pixel.ts`)

```ts
makeTexture(scene, key, w, h, draw, { artScale, superSample, nearest })

rect(x,y,w,h,color,alpha)      roundRect(...)     ellipse(...)
line(x0,y0,x1,y1,color)        polygon(points,color)
noise(region,color,density)    dither(region,colorA,colorB)
outline(ctx,color)             shade(...)         radial(...)
```

The pixel-art player primitives in `art/player/pixels.ts` add `dot`, `oval`, `disc`, `poly`,
`bar`, `limb`, `run` and `rowShape`. All coordinates are rounded before a 1-px `fillRect`.

`makeTexture()` owns the canvas, applies the density and supersampling options, and uploads a
Phaser `CanvasTexture`. Textures are forged once at boot; `getImageData` is used only inside the
forge pass (the outline and the knight armour recolour), never per frame.

### 3.3 Character generation

The wizard, rogue and engineer are composed from a **rig description** in chibi proportions — two
heads tall, a wide body and stubby limbs. The knight is the one bitmap exception, described in
3.4c:

| Part | Pixels (approx) | Notes |
|---|---|---|
| Shadow | ellipse 16×5 at y=44 | `Void` at 35% alpha, drawn as a separate texture |
| Boots | 7×4 each, sole on y=44 | walk frames swing ±4 px, one foot lifts |
| Legs | 5-px-wide bars from hip y=33 | short; mostly hidden by the tunic or robe |
| Body | oval 20×14 centred (24, 27) | wide egg, class colour on cloth |
| Head | disc r≈8 centred (24, 13) | ~40% of the height, class headgear over it |
| Eyes | 2×3 each, 1-px glint | `Bone`, or glowing accent for the Wizard |
| Class accessory | 8–16×10–18 | Wizard hat/beard, rogue hood, engineer visor/pack |
| Weapon | 12×4 in hand | matches equipped weapon silhouette |
| Outline | 1 px, `Void` | baked around the whole figure; 4-way on props |

**Directions:** `down`, `up`, `side` (flipped for left). Rotation-based aiming is *not* used for
bodies (keeps pixel art crisp); the weapon sprite rotates independently around the hand anchor
and is drawn as a separate 16×16 texture with 8 pre-rendered angles (0°, 45°, …, 315°).

### 3.4 Animation tables

Player avatars (see 3.4b for the rig that draws them):

| State | Frames | Frame ms | Loop | Notes |
|---|---|---|---|---|
| idle | 4 | 500 | yes | breath: chest swell, shoulder sway, cape settle |
| walk | 8 | 85 | yes | two-contact stride, pelvis lift, foot lift, arm counter-swing |
| attack | 1 | — | no | braced lunge with the hands reaching forward |
| dash | 1 | — | no | low forward drive, cape streaming |
| hurt | 1 | 120 | no | white flash overlay |
| downed | 1 | — | — | prone silhouette, revive ring drawn separately |
| death | 4 | 80 | no | 6-piece pixel burst, not a body animation |

Each class has 3 directions × (4+8+1+1) = 42 logical frames. At 2× density each stored frame
is 96×96, so all four default classes cost 168 textures ≈ 6.2 MB. The knight's side walk draws
from the eight-frame rig strip; its front/back walk repeats the two drawn contacts across the
eight keys. Weapon textures are separate (44×14 logical, 88×28 stored).

**Enemies:** Slime (2 frames squash), Turret (3 rotation frames), Charger (4 walk), Archer (4
walk + 2 shoot), Bomber (4 walk, fuse flash), Shielder (4 walk, shield 2 states), Summoner (4
float), Boss (idle 4, slam 3, sweep 4, summon 3, hurt 1, death 6) at 96×96.

### 3.4a Player avatars and cosmetics (0.7.0, redrawn in 0.7.5)

A **look** is one packed integer: bits 0–3 suit colour, 4–5 pattern, 6–8 headgear. Colour 0
keeps the class palette; colours 1–8 are fixed suit palettes. Patterns and headgear are drawn
as real garments and real hats on top of the class body. A look therefore survives the wire in
a single number and never needs its own entity fields.

- **Textures:** the default look keeps the historical `p_<class>_<dir>_<state>_<frame>` keys.
  Any other look lazily forges `p_<class>_l<look>_<dir>_<state>_<frame>` (42 frames per class,
  ~1.5 MB at 2×) the first time that look is seen, and reuses it for the session. Generated once
  per player, never per frame. The knight drops the hat bits from its key because it has no hat
  slot, so changing only the hat does not forge a second identical set.
- **Preview:** `paintPlayerPreview()` paints a single 6× (288 px) frame for the profile screen.
  The screen removes the previous preview key before replacing it, so browsing colours does not
  leak textures. The knight has one idle drawing, so its preview is forged once instead of four
  times.
- **Unlock levels** live in `shared/src/cosmetics.ts` and are enforced by the profile screen and
  by save sanitising: colours at levels 1–10, patterns at 1/2/4/7, headgear at 1/1/3/5/9.

### 3.4b Player rig and animation (0.7.5, reworked in 0.8.0)

The wizard, rogue and engineer use a small pixel-art rig: one skeleton per frame, with each class
drawing its own outfit, head and default headgear on top. The knight is a supplied bitmap (3.4c).
Procedural frames are drawn directly at 2× density with hard edges, so every authored pixel
becomes a 2×2 block of texture pixels. The bitmap knight is downsampled from its 288 px cell to
the 96 px stored frame with smoothing. The world camera still applies its 1.6× design zoom, so
world sprites are upscaled by the camera as before; the denser store gives them 33% more linear
detail, while UI and text use the full 2× backing store.

**Numbers**

| Item | Value |
|---|---|
| Authoring grid | 48×48 px, centre `x=24`, boot sole on `y=44` |
| Stored frame | 96×96 px (`PLAYER_FRAME_SCALE = 2`) |
| Portrait texture | 288×288 px (`PLAYER_ART_SCALE = 6`), drawn only by the profile screen |
| World display | 48 logical px (`PLAYER_DISPLAY_SCALE = 0.5`) on a 2× canvas |
| UI display | existing 32-px targets × `PLAYER_UI_SCALE` (0.333) |
| Frames per direction | idle 4, walk 8, attack 1, dash 1 = 14 |
| Textures per class | 3 directions × 14 = 42, × 4 classes = 168 defaults |
| Memory | ~6.2 MB for all default frames, ~1.5 MB per extra class look |

A 168-frame set at 96×96 RGBA costs about 6.2 MB; one class look (42 frames) is about 1.5 MB.
The profile portrait is 288×288 (332 KB); the knight forges one portrait instead of four because
it has a single idle drawing.

**Layout**

- `art/player/pixels.ts` — integer primitives: `rect`, `dot`, `oval`, `disc`, `poly`, `line`,
  `bar` and `limb`. Every coordinate is rounded before a 1-px `fillRect`.
- `art/player/rig.ts` — the 48-px skeleton (hips, chest, shoulders, head, both arms and both
  legs) plus shared head parts (`skull`, `eyes`, `hair`), `boot` and `hand`. No Phaser import.
- `art/player/pose.ts` — `Pose` curves and timings. Walk is a full eight-pose cycle with a
  two-contact stride, pelvis lift over the passing leg, shoulder counter-rotation against the
  hips and per-foot lift; idle is a four-frame breath; attack is a braced lunge; dash is a low
  forward drive.
- `art/player/wizard.ts`, `rogue.ts`, `engineer.ts` — outfit, head and default headgear per
  procedural class.
- `art/player/bitmap.ts` — the knight sheet contract: cell grid, direction/state mapping, the
  `drawImage` slice and the armour recolour.
- `art/player/hats.ts` — `BARE`, `BEANIE`, `CAP`, `CROWN` drawn per direction. The knight skips
  this module.
- `art/player/frame.ts` — composes the bitmap knight or a class body → cosmetic pattern; the
  procedural classes then add neck, head and headgear.
- `art/player/palette.ts` — fixed class materials (metal, leather, trim, boot, hair) and the
  player-tintable cloth, each with base / shadow / light tones.

**Class identity** comes from silhouette and material. The knight recolours its whole armour;
the procedural classes tint cloth only:

| Class | Silhouette | Head | Default headgear |
|---|---|---|---|
| Knight | Supplied bitmap: blue great helm, steel pauldrons and gauntlets, belted tunic, flared tassets, steel-toed sabatons | Fully helmed | Domed great helm with a five-barred steel visor and a red crest |
| Wizard | Floor-length flared robe, gold hem, wide sleeves | Big white beard, glowing eyes | Wide-brimmed pointed hat with a gold star |
| Rogue | Short cloak, leather harness, leggings | Cat-eared hood and face scarf | Hood with two crossed daggers on the back |
| Engineer | Orange padded suit, tool belt, shoulder straps | Padded hood and steel visor | Steel goggles plus a field backpack with a lit gauge |

**Cosmetic hats** are drawn as garments in every direction: a knitted beanie with a folded cuff
and pompom, a baseball cap with a forward brim and button, and a three-point crown with jewels.
`BARE` removes the class hat and shows hair. The knight has no hat slot: its great helm is part
of the bitmap, so Profile hides the hat row and says `GREAT HELM — HATS UNAVAILABLE`.
**Patterns** are a chest sash, a bandolier with three rounds, or an embroidered glowing sigil,
drawn on top of every class including the knight.

**Readability:** the whole figure carries a 1-texel `Void` contour at the stored density, and
far limbs are darkened in profile so overlapping arms and legs never fuse into one shape. The
boot is drawn over the ankle joint and lands on the sole, so a lifted foot never leaves a stray
leg pixel behind, and the side-view knees bend forward on each step.

**Contact sheets:** `docs/screenshots/player-classes.png`, `player-walk.png`, `player-hats.png` and
`player-scale.png` are rendered offline from the same frame code. The hat sheet covers the three
procedural classes because the knight has no hat slot; the walk sheet uses the baked side-walk
strip for the knight's side row.

**Tests:** `client/test/player.test.ts` asserts the frame table, distinct idle/walk poses, a
planted foot on every walk frame, the ground line in all directions, profile leg separation,
per-class signature materials, five distinct hats on the classes that have them, three patterns,
the knight drawing the sheet exactly once and ignoring hat values, and the scale constants.
`client/test/knightBitmap.test.ts` pins the 4×3 cell grid, the side-walk rig mapping, the walk
contact fallback and the committed 1152×864 sheet / 1152×144 strip sizes.

**Manual check (needs a device):** walk a full circle with each class — legs must alternate
cleanly, the feet must not float, and the weapon hand must stay aligned. Browse every colour,
pattern and hat in Profile: each hat must be recognisable, the beanie/cap/crown must sit on the
head in all three directions, and switching looks must not stutter.

### 3.4c Bitmap knight (0.8.0)

The knight is the one class drawn from supplied art instead of the rig.

- **Sheet:** `client/public/art/knight-sheet.png` is 1152×864, a 4×3 grid of 288×288 cells.
  Columns are `idle · walk A · walk B · dash`; rows are `front (down) · side · back (up)`.
  The figure is centred on `x=144` with the boot soles on `y=264` (the 44-unit ground line at 6×
  density), and the tallest pose is about 43 logical pixels.
- **Side walk strip:** `client/public/art/knight-side.png` is 1152×144, eight 144 px cells. The
  supplied side view only has two contacts, which read as a shuffle, so the generator cuts the
  walk-A legs out of the sheet at the hip, swings them in opposite phase over an eight-frame
  cycle and adds a small swing-phase foot lift and body bob. The upper body and pelvis band stay
  rigid; the legs rotate around `(145, 230)` in the 288 px cell and the near leg is drawn last
  for depth. The figure is registered to the same ground line, so the strip drops into the same
  48-unit frame.
- **Source and generator:** `art-src/knight-reference.png` is the painted 2000×1493 reference.
  `tools/knight-sheet.py` crops each pose, hardens the alpha edge, scales the tallest body to
  43 logical pixels and writes the runtime sheet plus the side strip. Re-run it after changing
  the reference; the generated PNGs are committed so the game never needs Python at build or run
  time.
- **Runtime:** `bitmap.ts` maps `(dir, state, frame)` onto a cell and `drawImage`s the 288 px cell
  into the 48-unit frame. Side walk takes its eight frames from the rig strip; front/back walk
  are carried by the two drawn contacts, held two frames each; the dash drawing doubles as the
  braced attack pose. The strip is optional at paint time, so a missing file falls back to the
  two side contacts instead of throwing.
- **Dash cleanup:** the front dash cell has its baked speed lines and dust removed by the
  generator, and the side dash is rebuilt as a clean lunge from the cutout parts. The back dash
  keeps its baked lines because they cross the figure and cannot be erased without punching
  holes. The sandbox dash burst draws a short ghost trail stepped back along the dash direction
  plus dust, so the pose reads as a dash without baked effects.
- **Recolour:** after drawing, every pixel in the saturated blue armour band (hue 185–265°,
  saturation ≥ 0.42, lightness ≥ 0.11) takes the suit hue and saturation while keeping its
  original lightness. Steel, the red crest, leather and the dark outline fall outside the band,
  so only the armour changes and every fold in the supplied shading survives. This is why the
  knight has no separate hat slot: the suit colour is the armour colour.
- **Limitation:** the supplied sheet has two walk contacts, so the knight's front/back walk is
  less fluid than the procedural eight-pose cycle. Only the side view has the eight-frame rig.
  That is an art-source limit, not a frame-table bug.

### 3.5 Tile generation & autotiling

- Each theme generates: 3 floor variants, wall face, wall top, wall inner corner, 4 outer
  corners, door frame, door open/closed, rubble.
- **Autotiling:** 16-bit neighbor mask (N/E/S/W) → atlas index; corners resolved with a 47-tile
  blob set generated by drawing edge strips. Simpler fallback: 4-bit cardinal mask (16 tiles)
  plus corner decals, which is what v1 ships.
- Floors get 2% noise pixels, a 1 px inner shadow near walls, and occasional cracks/pebbles
  drawn from the seeded RNG.
- **Destructible props** are separate 32×32 sprites with 3 damage states (crack overlays).
- **Lava** is 2-frame animated (offset noise, 300 ms), with an additive glow strip above it.
- **Bushes** are 2-frame rustle, drawn with a soft top highlight so players can hide "inside".

### 3.6 Icons & UI art

- Weapon icons 24×24, perk cards 64×64 with a 1 px inner border and rarity glow.
- Class portraits 96×96 stored (48×48 logical).
- Mini-map drawn with `Graphics`, not textures.
- UI panels: 9-slice generated 24×24 with 8 px corners, 1 px `Void` outline, 1 px `Steel`
  inner highlight.
- **Bitmap font:** 5×7 glyph matrix for A–Z, 0–9 and punctuation, generated into a texture atlas
  at boot; used for damage numbers and headers. Body text uses system sans for legibility.

### 3.7 Texture registry & audit

```ts
const REQUIRED = [
  'knight-sheet',
  'p_knight_down_idle_0', ...,
  'tile_floor_0', ...,
  'crate_0', 'fx_glow', 'fx_vignette', 'icon_fire'
];
```

`BootScene` preloads the bitmap sheet, forges every other texture, then asserts that every key
exists in the texture cache. Missing keys → an error panel listing them and a red boot status.
The dev overlay shows `textures: n/n · audio: 26/26`.

### 3.8 Optional build-time export

The generator modules under `client/src/art/player/` have no Phaser import, so a throwaway
Node script can import them and render contact sheets with a native canvas binding
(`@napi-rs/canvas`, installed only for the review session) to `/tmp/mk-art-review/`. This is how
the class, walk-cycle, hat and game-size sheets were checked during the 0.8.0 upgrade.
**These PNGs are never shipped or loaded.** The runtime knight sheet has its own committed
generator, `tools/knight-sheet.py` (3.4c).

---

## 4. Dynamic Lighting & Atmosphere

### 4.1 Mobile-first lighting model

No per-pixel Light2D pipeline on Android. Three cheap layers:

1. **Ambient darkness:** a screen-sized `RenderTexture` filled with `#0B0E14` at 42% alpha,
   blend `MULTIPLY`.
2. **Light brushes:** radial gradient textures (64/128/256 px) erased from the darkness RT with
   `ERASE` blend, at half resolution (480×270), updated at 20 Hz. Up to 24 lights, sorted by
   intensity; only the 12 brightest affect the RT, the rest are additive sprites.
3. **Additive glows:** `ADD` blend sprites for muzzle flashes, projectiles, lava edges, torches
   and pickups. These are not occluded (acceptable stylization) but are capped and culled.

Light sources: player torch (radius 150, warm, follows local player), projectiles (radius 40–70,
color per weapon), explosions (radius 220, 0.25 s), lava (radius 120, flicker), torches (radius
140, flicker ±8% at 7 Hz), boss core (radius 200, pulse).

**Shadows:** entity ellipse at 35% alpha, offset 3 px down; props get a directional shadow.
No real shadow casting in v1.

**Performance guards:** if FPS < 50 for 2 s → lighting RT drops to 15 Hz and radius count to 8;
if still < 45 → disable darkness layer, keep additive glows (low-perf mode).

### 4.2 Post effects (cheap)

- Hit flash: white tint on sprite for 60 ms.
- Damage vignette: 12% red screen edge for 150 ms (toggleable).
- Slow-mo: desaturate 15% + white vignette + 1.35× zoom.
- Screen shake: camera offset + tiny rotation (see GDD §8).
- Heat shimmer near lava: 3 px sine offset on a 64 px strip (WebGL only, off on low-perf).

---

## 5. Particles & FX

| FX | Count | Life | Motion | Blend |
|---|---|---|---|---|
| Muzzle flash | 1 sprite + 2 sparks | 60 ms | static, scale 1.2→0.8 | ADD |
| Shell casing | 1–2 | 800 ms | gravity 600, bounce 1, spin | NORMAL |
| Hit spark | 5–8 | 250 ms | radial 120–260 px/s, drag 6 | ADD |
| Blood/team burst | 6 | 350 ms | radial 80–180, gravity 200 | NORMAL |
| Dust puff | 4 | 400 ms | radial 40, fade, grow | NORMAL |
| Dash afterimage | 4 | 180 ms | static, alpha 0.5→0 | NORMAL |
| Explosion | 12 sparks + 1 ring + 1 flash | 450 ms | radial 200–420, ring scale 0.4→1.6 | ADD |
| Crate splinters | 8 | 600 ms | gravity, bounce, rotate | NORMAL |
| Pickup sparkle | 3 | 500 ms | orbit 8 px | ADD |
| Lava ember | 1/0.4 s per vent | 1.2 s | rise 30 px/s, sway | ADD |
| Rain/dust motes (theme) | 40 ambient | loop | slow drift | NORMAL |
| Revive ring | 1 | 2.5 s | arc fills, pulse | ADD |
| Level-up/perk | 10 | 700 ms | radial gold | ADD |

Pools: 512 particles, 64 casings, 48 damage numbers. Spawn functions never allocate after warmup.

**Damage numbers:** bitmap font, 8/10/12 px, white for normal, gold + 1.3× for crit, purple for
perk damage, green for heal. Rise 28 px, 700 ms, 80 ms punch scale.

---

## 6. UI Visual Language

- Panels: `Ink` 92%, 1 px `Void` outline, 1 px `Steel` inner top highlight, 8 px radius corners.
- Buttons: `Slate` fill, `Steel` border, `Gold` focus ring; pressed scales 0.94 and darkens 8%.
- Health bars: 4 px tall, `Blood` fill with `Bone` 1 px cap; party bars 96×8 with class icon.
- Dash ring: 2 px arc, `Ice` when ready, `Steel` when cooling, pulsing when <0.2 s.
- Perk cards: 132×176, class-neutral, rarity border, icon top, name, 2-line effect, key hint.
- Ping indicator: 3 bars + ms text; green <60, amber <120, red ≥120.
- Mini-map: 120×90, `Ink` 80% background, explored rooms `Stone`, current room `Gold` pulse,
  enemies as 2 px `Blood` dots only when within 300 px (co-op), boss skull icon.
- Touch buttons: 88 px diameter primary, 72 px secondary, 8 px gap, 60% opacity idle → 90% on
  press, with a 2 px `Bone` glyph drawn procedurally (not text) for fire/dash/swap/skill.
- Home screen: one painted 2000×1116 dungeon-camp JPEG is drawn with a cover fit
  (`client/src/ui/backdrop.ts`), a 14% `Void` wash and drifting embers. Play controls sit in the
  left column, the class roster in the right column, and the campfire stays visible between them.
- Safe areas: read `env(safe-area-inset-*)` via a hidden DOM probe and apply to HUD margins.

---

## 7. Audio Design

### 7.1 Architecture

```
Sfx.play('shotgun', {x, y})  → distance/pan gain → voice pool (16) → bus
                                                          ├─ master gain → limiter → destination
                                                          ├─ sfx bus (0.9)
                                                          └─ music bus (0.5)
```

- Single `AudioContext`, resumed on first pointer/key event (Android requirement).
- **Voice pool:** 16 concurrent one-shots; priority (UI > player > enemy > ambient) steals the
  quietest/oldest voice. Max 4 instances of the same sound within 50 ms (prevents machine-gun
  clipping).
- **Spatialization:** stereo pan from screen x relative to camera, gain falloff `1/(1+d/500)`,
  lowpass at 8 kHz beyond 700 px.
- **Pitch variation:** ±6% random per shot (seeded cosmetic RNG), ±3% for footsteps.
- **Limiter:** `DynamicsCompressor` threshold −12 dB, knee 6, ratio 12, attack 3 ms, release
  120 ms. Master volume default 0.8, persisted.
- Music ducks to 40% during slow-mo and results.

### 7.2 SFX recipes (26)

All recipes are short (30–900 ms), built from oscillators, filtered noise buffers and envelopes.
No samples.

| # | Key | Recipe | Length |
|---|---|---|---|
| 1 | `ui_click` | square 880→660 Hz, 0.03 s, gain 0.15, fast decay | 60 ms |
| 2 | `ui_confirm` | two squares 660→990, 60 ms apart, slight reverb | 180 ms |
| 3 | `ui_error` | saw 180 Hz + 140 Hz detuned, lowpass 900, 0.18 s | 200 ms |
| 4 | `pistol` | noise burst 40 ms + sine 140→60 Hz thump, bandpass 1.8 k | 120 ms |
| 5 | `smg` | shorter pistol: noise 22 ms, highpass 1.2 k, quieter | 70 ms |
| 6 | `shotgun` | noise 120 ms lowpass 1.2 k + sub sine 90→40, 2 layers | 260 ms |
| 7 | `burst_rifle` | 3× square 220 Hz clicks + noise, 60 ms apart | 240 ms |
| 8 | `arcane` | sine 520→900 Hz with vibrato 12 Hz + shimmer noise | 220 ms |
| 9 | `frost` | triangle 1200→700 + high noise sparkle, short delay | 260 ms |
| 10 | `crossbow` | wood knock (sine 180, 30 ms) + string snap (noise HP 3 k) | 150 ms |
| 11 | `sawblade` | saw 300 Hz with fast tremolo + metallic ring 1.4 k | 300 ms |
| 12 | `grenade_launch` | sine 120→60 thump + airy noise 80 ms | 180 ms |
| 13 | `laser` | saw 1400→400 Hz over 180 ms, bandpass sweep, slight distortion | 220 ms |
| 14 | `grapple` | noise sweep 400→2 k + chain clink (3 short squares) | 260 ms |
| 15 | `minigun` | 6× smg shots at 55 ms, pitch rising 4% | 360 ms |
| 16 | `flamethrower` | looping noise lowpass 900 with random gain, 0.4 s | 400 ms |
| 17 | `explosion` | noise 400 ms lowpass 400→80 + sine 60 Hz, distortion 0.3 | 600 ms |
| 18 | `hit` | square 300 Hz 25 ms + noise click, highpass 800 | 70 ms |
| 19 | `crit_kill` | hit + sine 1200→1800 ping + sub thump | 220 ms |
| 20 | `dash` | noise sweep 200→2 k over 160 ms, gain envelope up-down | 180 ms |
| 21 | `reload` | 2 clicks (square 500, 20 ms) + metallic slide noise | 300 ms |
| 22 | `pickup` | sine arpeggio 660→880→1320, 40 ms each | 180 ms |
| 23 | `heal_revive` | warm sine chord 440/554/659, 500 ms, slow attack | 600 ms |
| 24 | `trap` | metal scrape (noise BP 2.5 k) + snap (square 200) | 200 ms |
| 25 | `boss_roar` | saw 70 Hz + 105 Hz, lowpass 300, distortion, 1.2 s | 1300 ms |
| 26 | `round_stinger` | 3-note motif (A minor), square + pad; pitch/speed variants for start/win/lose | 900 ms |

Derived without new recipes: `mimic` = `ui_error` + `explosion` pitched down; `barrel_chain` =
`explosion` with 0.85 pitch and 80 ms stagger; `sudden_death` = `boss_roar` lowpassed + rumble.

### 7.3 Footsteps & ambience

- Footstep: 25 ms noise burst, lowpass 600, −18 dB, every 0.32 s while moving (cosmetic).
- Ambience: filtered noise bed per theme (wind 200 Hz, lava rumble 60 Hz, ice shimmer 4 kHz),
  gain 0.04, crossfaded over 2 s between themes.

### 7.4 Music (procedural)

- 2 loops, 4 bars, generated note-by-note with a lookahead scheduler (25 ms interval, 100 ms
  lookahead).
- **Co-op:** A minor, 110 BPM, bass square + pluck arpeggio + soft pad; intensity layer (drums)
  fades in when enemies are alive.
- **PvP:** D minor, 140 BPM, driving bass, noise hats, stab chords; intensity rises as round
  timer drops below 20 s and during Sudden Death.
- Slow-mo: playback rate 0.6 + lowpass 1.2 kHz for 1.2 s, then ramp back.

---

## 8. Performance Budgets (art/audio)

| Resource | Budget |
|---|---|
| Generated textures | ≤8 atlases of 1024² + ~60 small textures |
| Texture memory | ≤48 MB |
| Generation time | ≤900 ms on mid-range phone |
| Lights per frame | 12 RT brushes + ≤24 additive sprites |
| Particles visible | ≤120 |
| Audio voices | 16 one-shots + 3 music layers |
| Audio nodes created per SFX | ≤8, all disconnected on stop |

---

## 9. Art/Audio Acceptance Checklist (used in Phase 2)

- [ ] Texture audit passes with zero missing keys on a cold boot.
- [ ] All 4 classes show idle/walk/attack/dash in 4 directions without visual seams.
- [ ] Every weapon has a distinct muzzle flash color and sound.
- [ ] Lighting: torches flicker, projectiles glow, explosions light the room, lava glows.
- [ ] Damage numbers, casings, dust and shake are visible but do not obscure combat.
- [ ] 26 SFX trigger from a debug panel with no clicks, pops or silence.
- [ ] Audio unlocks on first tap on Android; mute persists across reload.
- [ ] No network requests for art/audio (DevTools check).
