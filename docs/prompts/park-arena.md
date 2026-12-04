# Prompt — design a smooth-vector park arena for MiniKnights

Copy everything below the line into the other AI. It has no file access, so the
prompt is fully self-contained. The output is a design package (SVG + JSON +
ASCII), not a compiled file; integration happens later.

---

You are a senior game level designer and vector illustrator. You cannot read
files, run code, or see the repository. Produce a complete, self-contained
design package in one answer. Do not ask clarifying questions; make confident
design decisions and state them.

## The game (facts you need)

- MiniKnights is a top-down 2D LAN arena shooter. Two to six players fight in
  short PvP rounds (first to 5, 60 s per round) on a fixed 48 × 36 tile grid.
- One tile is **32 × 32 px**. The whole arena is **1536 × 1152 world px**.
  Do not change the grid size; the engine validator rejects anything else.
- The camera is zoomed to 1.6×, so players see roughly 600 × 337 px at once.
  Design for close-up readability, not for a poster viewed all at once.
- Players are 48 px tall chibi characters with dark outlines. Their collision
  radius is 11 px. They always render **above** the map, so the map is a
  background layer.
- The map has a 1-tile solid border. Spawns sit just inside the border, at park
  entrances. The border is never opened.
- The **center tile (24, 18)** — world `(768, 576)` — is where the power crate
  lands every 15 s. The 2 × 2 block `(23,17)` to `(24,18)` must be open floor.
- There are **6 spawns**. They must be at least 8 tiles apart and at least 12
  tiles from the center.
- After 60 s, sudden death converts the outer 3 tile rings to lava. Keep those
  rings open (grass/path/bush), never solid or water.
- The engine already has these terrain types and hazards:

| Terrain | Engine behavior |
|---|---|
| floor | walkable |
| wall | solid, blocks movement and bullets |
| water | fall-in hazard: 16 damage, then climbs out to the nearest safe tile within 4 tiles |
| bush | walkable, conceals the player until they fire |
| spike | walkable, 20 damage on a 1.2 s up / 1.8 s down cycle |
| pad | walkable, launches the player in a 150 px dash in their movement direction |
| lava | walkable, 6 damage per 0.5 s and 0.7× speed |

- The engine also has destructible props: crates (25 HP) and barrels (30 HP,
  explode for 45 damage in a 90 px radius). Every PvP map needs **at least
  4 crates and 3 barrels** for the validator.
- **This map is a deliberate style break.** The rest of the game is pixel art.
  This arena must be smooth vector, flat indie illustration, no pixel grid, no
  dithering, no texture noise, no pixel fonts. Do not imitate the existing
  tiles. The contrast with the chunky characters is the point.

## Art direction

- Smooth vector, flat indie game illustration. Think a bright late-afternoon
  park in a hand-drawn indie game: soft shapes, limited palette, gentle
  gradients, no photorealism, no 3D renders, no pixel art.
- Top-down orthographic with a slight 3/4 tilt on vertical objects (trees,
  lamps, benches, playground equipment) so they read as objects. Their
  **footprints stay on the tile grid**.
- Light from the top-left. Shadows are soft translucent ellipses offset 4–8 px
  down-right, 18–28% opacity. **No SVG blur filters**; use layered shapes.
- 2–3 tones per material. Ground is light and mid-tone so the dark chibi
  characters pop. Solid objects get a slightly darker silhouette and a 1.5–2 px
  deep green-brown outline (`#2F4A33`), never pure black.
- No detail smaller than 4 px; it disappears at 1.6× zoom.
- No text, no UI, no characters, no logos, no watermarks in the clean art.
  Signposts may have abstract line marks instead of words.
- All art renders **under** the players. Do not draw overhead canopies or roofs
  that would need to occlude a player; keep canopies compact and read them as
  ground-plane objects.

Suggested palette (reuse it, or refine it and list the final hex values in the
JSON):

```
grass light   #A8CF8E    grass mid   #8FBF77    grass dark  #6FA05C
foliage deep  #4F7A45    outline     #2F4A33
path          #E8D9B0    path edge   #C9B68A
water shallow #7FD1D9    water mid   #4FB3C4    water deep  #2F8FA6
stone         #C9C3B6    stone shade #9A9488
wood          #C08A5A    wood dark   #8A5F3A
flower pink   #F2A6B8    flower gold #F6D365    flower lilac #B79CE8
cream         #FFF6E8    metal       #6E7B75
shadow        rgba(47,74,51,0.20)
```

## Layout brief

Design **The Park** (`id: park`): a public park turned arena. It should feel
like a real park that happens to be a good fighting space, not a generic arena
with grass painted on.

Include, at minimum:

- A **central paved plaza** with an open bandstand/pergola or a mosaic circle.
  Keep the 2 × 2 center clear; do not put a solid fountain on it.
- **Ponds** with organic banks, lily pads, reeds and a boardwalk or two bridges.
  Water is a fall-in hazard, so it must be readable as "do not walk here".
- **Trees** in clusters, 2–3 canopy variants, solid trunks.
- **Bushes and hedges**: low shrubs are walkable concealment; tall hedges are
  solid walls.
- **Rocks** in 2–3 sizes, some as cover.
- **Benches, park chairs, picnic tables** around paths and the pond.
- **Lamp posts** along paths (they double as light sources).
- **Flower beds** with three color mixes, plus a **thorn/rose bed** as a spike
  hazard.
- **Playground**: sand area, slide, swing set, sandbox, climbing frame.
- **Picnic grove**: tables, benches, a fire pit (lava hazard), picnic baskets.
- **Maintenance corner**: a fenced utility area with wooden crates and propane
  cylinders (the required crates and barrels). It should look like a real park
  service yard, not a military base.
- **Park details**: trash bins, a signpost, a bicycle rack, stepping stones,
  ducks on the pond, a few flower clumps. These are decoration and should not
  clutter the fighting lanes.

Gameplay rules:

- **Fairness first.** Aim for 180° rotational symmetry: tile `(x, y)` mirrors to
  `(47 - x, 35 - y)`. The collision/hazard grid must mirror; decorative art may
  vary (different flower colors, bench angles, tree species). If you break
  symmetry, each quadrant must have equal cover and equal hazard value.
- **Three lanes** from the spawn ring to the center: one open/fast, one covered,
  one risky (water, thorns or fire). No single 1-tile choke as the only route.
- **Corridors** are 2+ tiles wide for combat. 1-tile shortcuts are allowed but
  never the only path.
- **Sightlines**: keep the longest open line of fire around 12–18 tiles. Break
  longer lanes with a tree, hedge, rock or bench.
- **Cover rhythm**: solid cover roughly every 6–8 tiles, mixing hard cover
  (hedges, rocks, tree trunks) with soft cover (bushes).
- **No spawn camping**: each spawn has two exits and cover within 3 tiles.
- **No dead ends** longer than 3 tiles; every pocket needs a second exit.
- **Water recovery**: every water tile must be within 4 tiles (Chebyshev) of a
  non-water, non-wall tile. Keep each pond ≤ 7 tiles across at its widest, or
  add an island/boardwalk. A pond wider than 8 tiles will trap players.
- **Center**: the 2 × 2 at `(23,17)`–`(24,18)` is open floor. A bandstand or
  pergola may surround it with solid posts, but the center itself stays clear.
- **Outer 3 rings**: keep them grass/path/bush. No water, hedges, rocks or
  props there, so the sudden-death ring can convert cleanly.
- **Props**: 60–90 static objects, plus 4+ crates and 3+ barrels. Keep crates
  and barrels out of spawns and off the center 2 × 2.
- **Performance**: the art is rasterized once and drawn as one background. Use
  reusable symbols and `<use>`, not thousands of unique paths.

## Deliverable 1 — clean SVG (`park.svg`)

One valid standalone SVG, no external assets:

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="3072" height="2304" viewBox="0 0 1536 1152">
  <defs>
    <!-- reusable <g id="..."> symbols: tree_round, tree_tall, tree_willow,
         bush_round, bush_flower, hedge_straight, hedge_corner, rock_small,
         rock_large, bench, chair, picnic_table, lamp, bin, flowerbed_pink,
         flowerbed_gold, flowerbed_lilac, slide, swing, sandbox, gazebo_post,
         crate, barrel, signpost, bike_rack, duck -->
  </defs>
  <g id="ground">...</g>
  <g id="paths">...</g>
  <g id="water">...</g>
  <g id="shadows">...</g>
  <g id="static-props">...</g>
  <g id="dynamic-props">...</g>
  <g id="highlights">...</g>
</svg>
```

Rules:

- `viewBox` is exactly `0 0 1536 1152`; `width`/`height` are 2× for crisp
  rasterization. Every coordinate is in world px.
- Group ids must be exactly those seven. The engine will hide
  `dynamic-props` and draw live crate/barrel sprites instead.
- Put crates and barrels only in `dynamic-props`. Everything else that is
  static goes in `static-props`.
- Use `<g id="...">` inside `<defs>` and place instances with
  `<use href="#tree_round" transform="translate(96 64)"/>`. Reuse aggressively.
- Gradients are allowed only for grass/water depth. **No `<filter>`,
  `<image>`, `<foreignObject>`, external CSS, web fonts or text.** Prefer
  presentation attributes over a `<style>` block so the SVG rasterizes
  predictably.
- Draw order: ground → paths → water → shadows → static-props →
  dynamic-props → highlights.
- The clean SVG must be complete: no `...`, no "repeat for each", no
  placeholder comments where art should be.

## Deliverable 2 — debug SVG (`park-debug.svg`)

A simpler top-down diagram, same `viewBox`, for the integrator:

- 32 px grid lines at 20% opacity.
- Tile coordinates every 4 tiles along the top and left edges (small labels are
  allowed here; this file is not shipped).
- Spawn markers `S1`–`S6`, center marker `C`, and translucent collision
  rectangles over every solid tile and prop.
- Water outlined in blue, hazards in their colors, solid cover in dark gray.

If the answer is getting too long, drop this file first and keep the clean SVG,
JSON, ASCII and self-check.

## Deliverable 3 — `park.json`

Exact, machine-readable integration contract:

```json
{
  "id": "park",
  "name": "The Park",
  "theme": "park",
  "width": 48,
  "height": 36,
  "tileSize": 32,
  "center": { "x": 768, "y": 576 },
  "terrain": [
    "48 characters, row 0",
    "48 characters, row 1",
    "... exactly 36 rows ..."
  ],
  "spawns": [
    { "x": 176, "y": 176 },
    { "x": 1360, "y": 176 },
    { "x": 176, "y": 976 },
    { "x": 1360, "y": 976 },
    { "x": 784, "y": 112 },
    { "x": 784, "y": 1040 }
  ],
  "objects": [
    {
      "id": 1,
      "symbol": "tree_round",
      "type": "tree",
      "layer": "static",
      "x": 96,
      "y": 64,
      "w": 96,
      "h": 96,
      "rotation": 0,
      "solid": true,
      "collision": { "x": 128, "y": 96, "w": 32, "h": 32 }
    }
  ],
  "palette": {
    "grass": "#8FBF77",
    "path": "#E8D9B0",
    "water": "#4FB3C4",
    "foliage": "#4F7A45",
    "wood": "#C08A5A",
    "stone": "#C9C3B6"
  },
  "notes": "One or two sentences on the signature layout and hazard."
}
```

- `terrain` uses exactly these codes, one character per tile:

```
.  grass (walkable)          =  path (walkable)
~  water (fall-in hazard)    B  low bush (walkable, conceal)
#  tall hedge (solid)        T  tree trunk (solid)
R  rock (solid)              X  solid furniture (bench/table/playground)
^  thorn bed (spike hazard)  F  fire pit (lava hazard)
M  trampoline (pad)          L  lamp post (non-solid)
C  crate / picnic basket     K  barrel / propane cylinder
S  spawn (floor)             *  center pedestal (floor)
```

The block above is a **schema example, not the final data**. Replace every
placeholder: the final JSON must contain 36 real terrain rows and the complete
object list (60–90 objects), not the one sample object.

- `objects` coordinates are the top-left of the object's bounding box in world
  px. `collision` is optional; include it for every solid object.
- `layer` is `"static"` or `"dynamic"` and must match the SVG groups.
- `rotation` is 0, 90, 180 or 270.

## Deliverable 4 — ASCII map

A fenced `text` block with **exactly 36 rows and exactly 48 characters per
row**, using the same codes as the JSON terrain. No row numbers, no spaces, no
ellipses. Above it, include a column ruler (`0…47` in two rows) so coordinates
are unambiguous. This is the quickest way for the integrator to check the grid.

## Deliverable 5 — self-check table

A compact table proving:

- 36 rows × 48 chars; outer ring all solid (`#`).
- 6 spawns; each on `.`/`=`; distances to center and to each other.
- Center 2 × 2 all `.`/`=` and free of solid props.
- Crates ≥ 4, barrels ≥ 3.
- Water tiles: count and max pond thickness; every water tile within 4 tiles of
  safe ground.
- Outer 3 rings contain no water/solid props.
- Solid cover count per quadrant; symmetry check (tile → mirrored tile).
- Total object count, static and dynamic.
- Any deliberate asymmetry and why it is still fair.

## Hard constraints (reject your own design if any fail)

1. Exactly 48 × 36 tiles, 32 px each.
2. Solid 1-tile border ring all the way around.
3. 6 spawns, on floor, not in water, not overlapping a solid prop.
4. Center 2 × 2 `(23,17)`–`(24,18)` is open floor.
5. ≥ 4 crates, ≥ 3 barrels, none in a spawn or the center.
6. Every water tile within 4 tiles of safe ground; ponds ≤ 7 tiles thick or
   with islands/boardwalks.
7. Outer 3 rings open (grass/path/bush only).
8. No solid prop on a spawn, the center, or a 2-tile main path.
9. Main routes 2+ tiles wide; no 1-tile-only choke.
10. No text, no pixel art, no raster images, no filters in the clean SVG.
11. Deterministic layout: no randomness in the grid or object list.
12. All coordinates inside `0…1536 × 0…1152`.

## Output order

1. **Design brief** — 10–15 lines: the park's identity, signature hazard, the
   three lanes, and how the center works.
2. **`park.svg`** — the complete clean SVG in one `svg` block.
3. **`park.json`** — the complete JSON in one `json` block.
4. **ASCII map** — the 36 × 48 grid in one `text` block.
5. **`park-debug.svg`** — optional, if length allows.
6. **Self-check** — the table.

Do not wrap the whole answer in one code block. Do not abbreviate the SVG,
JSON or ASCII with `...`. Completeness matters more than prose.
