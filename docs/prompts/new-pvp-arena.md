# Prompt — add a new PvP arena to MiniKnights

Copy everything below the line into the other AI. Replace `CITADEL` / `citadel`
with the name and id you want. Keep the rest verbatim.

---

You are a senior TypeScript gameplay engineer. Work directly in the MiniKnights
repository. Your job is to add **one new, fully playable PvP arena** and make the
**host's map choice authoritative** in the lobby. Do not stop at a sketch: the
result must typecheck, pass the test suite, build, and be playable.

Target arena:

- Display name: `THE CITADEL` (short label; max 14 characters)
- Id / slug: `citadel` (lowercase `a-z0-9_`, must not collide)
- Builder: `buildCitadel()` in `shared/src/maps/arena_citadel.ts`
- Theme: `keep` (use an existing unused `ThemeId`; do not add tile art)

## 0. Ground rules

- TypeScript strict mode. No new dependencies. No `any` unless the surrounding
  file already uses it.
- Never edit generated output (`client/dist`, `android/app/src/main/assets`).
- Do not change movement, weapon, perk, damage or netcode constants.
- Do not reformat unrelated files. Keep the diff focused.
- Determinism is mandatory: the server and every client call the builder
  independently. The same id must produce byte-identical tiles, props and
  spawns every time. No `Math.random()`, no `Date.now()`, no locale/time input.
- The map is layout only. All arenas share the same tile and prop textures
  (`ArenaView` is theme-agnostic today). Do not add images, tilesets or shaders.
- If you cannot run commands, output the complete new file plus exact diffs for
  every registration point and test.

## 1. Read these files before writing anything

- `shared/src/types.ts` — `MapDef`, `Tile`, `PropDef`, `PropKind`, `ThemeId`
- `shared/src/constants.ts` — `TILE_SIZE = 32`, `MAP_W = 48`, `MAP_H = 36`,
  `PLAYER_RADIUS = 11`, `DASH_DISTANCE = 150`
- `shared/src/maps/arena_foundry.ts` — reference builder, room/cover layout
- `shared/src/maps/arena_ruins.ts` — reference builder, chasm/bush/hazard layout
- `shared/src/maps/validate.ts` — the validator your map must pass
- `shared/src/maps/tiles.ts` — which tiles are solid
- `shared/src/arena.ts` — the arena registry you must extend
- `shared/src/protocol.ts` — `vote` guard and `RoomView`
- `shared/test/arena.test.ts` — arena tests
- `server/src/room/room.ts` — `chosenArena()` and `startMatch()`
- `server/src/room/arena/setup.ts` — spawn selection
- `server/src/room/arena/hazards.ts` — chasm recovery, teleport, pads, crumble
- `client/src/scenes/LobbyScene.ts` — `refreshArenas()` map picker
- `client/src/game/ArenaView.ts` — how tiles and props are drawn

## 2. Map format (exact)

```ts
interface MapDef {
  id: string;          // 'citadel'
  name: string;        // 'The Citadel' (display)
  width: number;       // must be 48
  height: number;      // must be 36
  tileSize: number;    // must be 32
  tiles: Uint8Array;   // length 48*36 = 1728, row-major: index = y * 48 + x
  props: PropDef[];
  spawns: Vec2[];      // world pixels, not tiles
  theme: ThemeId;      // 'keep'
  seed?: number;       // omit
}
```

Tile ids (`shared/src/types.ts`):

| id | name | behavior |
|----|------|----------|
| 0 | Floor | walkable |
| 1 | Wall | solid, blocks movement and shots |
| 2 | Lava | 6 damage per 0.5 s, 0.7× speed |
| 3 | Chasm | 16 damage, then teleports the player to the nearest safe tile within 4 tiles |
| 4 | Bush | conceals the player; 0.5 s reveal on fire |
| 5 | Spike | 20 damage on a 1.2 s up / 1.8 s down cycle |
| 6 | Pad | launches a 150 px dash in the current move/aim direction, 0.4 s cooldown |
| 7 | Teleport | 0.6 s channel, then moves to the farthest other teleport tile |
| 8 | Door | solid in PvP — do not use |
| 9 | Crumble | solid until sudden death — do not place it |

Prop format:

```ts
interface PropDef {
  id: number;              // unique, start at 1
  kind: 'crate' | 'barrel' | 'pillar' | 'dummy' | 'torch'
                         | 'health' | 'ammo' | 'gold' | 'chest' | 'shrine';
  x: number;               // top-left world px = tileX * 32
  y: number;               // top-left world px = tileY * 32
  w: number;               // width in world px = tileW * 32
  h: number;               // height in world px = tileH * 32
  hp?: number;             // required for destructibles
  solid?: boolean;
  meta?: Record<string, number | string | boolean>; // torch: { radius: 130 }
}
```

PvP only uses these prop kinds. Anything else is ignored by the arena:

- `crate` — 1×1, `hp: 25`, `solid: true`
- `barrel` — 1×1, `hp: 30`, `solid: true`, explodes for 45 damage in a 90 px radius
- `pillar` — 2×2, `hp: 80`, `solid: true`
- `torch` — 1×1, `solid: false`, `meta: { radius: 130 }`
- `dummy` — sandbox only; **do not place it in a PvP arena**

## 3. Hard requirements (the map is rejected if any fail)

1. Exactly `48 × 36` tiles and `tiles.length === 1728`.
2. A solid wall ring on all four outer edges.
3. **At least 6 spawns** (the test requires ≥ 4; use 6 like the other arenas).
4. Every spawn is on plain `Floor`, not inside a solid tile, and not overlapping
   a solid prop by `PLAYER_RADIUS = 11`.
5. **Every walkable tile is reachable from spawn 0** with 4-neighbour flood fill.
   No sealed rooms, no decorative islands. Walls/doors/crumble are solid; lava,
   chasm, bush, spike, pad and teleport are walkable for this check.
6. At least **4 crates** and **3 barrels**.
7. Every prop is inside the map bounds, has a unique id, and `hp > 0` when set.
8. The power-crate pedestal must be plain floor. `ARENA_CENTER` is tile
   `(24, 18)`, world `(768, 576)`. Keep the 2×2 block `(23,17)`–`(24,18)` free of
   walls, hazards and solid props: the crate lands there every 15 s and the
   sudden-death invaders spawn around it.
9. Every chasm tile must have a non-wall, non-chasm tile within 4 tiles
   (Chebyshev). In practice keep chasms ≤ 8 tiles thick and always bounded by
   floor, never by the outer wall.
10. Teleport tiles come in pairs, at least 20 tiles apart, both on safe floor,
    each with a clear landing tile below (`y + 26 px`). Do not put a teleport on
    the only route between two zones.
11. Pads need a clear runway: at least 5 open tiles in two opposite directions,
    and no wall/lava/chasm directly in front of the launch.
12. Do not spawn a player on lava, chasm or spike. Spawn tiles must be `Floor`.
13. No spawn closer than 8 tiles to another spawn or 12 tiles to the center.
14. Sudden death converts the outer 3 rings to lava at 60/62/64 s. Keep those
    rings walkable at match start and do not rely on them for a dead-end route.
15. Keep prop count under 120 and torch count around 12–24 for phone
    performance. The whole map is baked into one render texture.

## 4. Layout design requirements

The match is 2–6 players, first to 5 rounds, 60 s rounds, 3 s intro, 3 s spawn
shield, 30 Hz simulation. Pistol range is 560 px ≈ 17.5 tiles.

- **Fairness first.** Prefer 180° rotational symmetry. If you use another
  symmetry, each side must have equal cover, equal hazard value and equal
  distance to the center.
- **Three lanes.** Give players at least three meaningful routes between the
  spawn ring and the center: one fast/open, one covered, one risky/hazardous.
- **No spawn camping.** Each spawn needs two exits and cover within 3 tiles.
- **Sightlines.** Keep the longest open line of fire at roughly 12–18 tiles.
  Break longer lanes with a pillar, crate or bush.
- **Cover rhythm.** Solid cover roughly every 6–8 tiles. Mix 2×2 pillars
  (hard cover) with 1×1 crates/barrels (destructible).
- **Hazard identity.** Use at least 4 of: lava, chasm, spike, bush, pad,
  teleport. Give the arena one signature hazard, not six unrelated gimmicks.
- **Corridors.** 2+ tiles wide for combat. 1-tile corridors are legal but only
  as shortcuts, never as the only route.
- **No dead ends** longer than 3 tiles; every pocket needs a second exit.
- **Center is contested, not a kill box.** The center should be open enough to
  fight over the crate but offer cover on at least two sides.
- **Bush clumps** are 3–5 tiles, off the spawn tiles and off the direct center
  line, so they enable flanks instead of hiding the crate.
- **Barrels** sit near cover or choke points, never stacked in a spawn.
- **Torches** are decoration/light only; spread them along walls.

## 5. Deliverable A — the map builder

Create `shared/src/maps/arena_citadel.ts`:

```ts
import { MAP_H, MAP_W, TILE_SIZE } from '../constants';
import { Tile, type MapDef, type PropDef, type PropKind } from '../types';

/**
 * "The Citadel" — PvP Arena 3.
 * One sentence describing the layout and its signature hazard.
 */
export function buildCitadel(): MapDef {
  const w = MAP_W;
  const h = MAP_H;
  const tiles = new Uint8Array(w * h); // Floor
  const props: PropDef[] = [];
  let nextId = 1;

  const set = (x: number, y: number, t: number): void => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    tiles[y * w + x] = t;
  };
  const rect = (x: number, y: number, rw: number, rh: number, t: number): void => {
    for (let yy = y; yy < y + rh; yy++) for (let xx = x; xx < x + rw; xx++) set(xx, yy, t);
  };
  const addProp = (
    kind: PropKind,
    tx: number,
    ty: number,
    tw = 1,
    th = 1,
    extra: Partial<PropDef> = {},
  ): void => {
    props.push({
      id: nextId++,
      kind,
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
      w: tw * TILE_SIZE,
      h: th * TILE_SIZE,
      ...extra,
    });
  };

  // ... build the layout here ...

  const spawns = [
    // six spawns, world pixels, symmetric
  ];

  return {
    id: 'citadel',
    name: 'The Citadel',
    width: w,
    height: h,
    tileSize: TILE_SIZE,
    tiles,
    props,
    spawns,
    theme: 'keep',
  };
}
```

Register it in **all** of these places:

`shared/src/arena.ts`

```ts
import { buildCitadel } from './maps/arena_citadel';

export const ARENA_IDS = ['foundry', 'ruins', 'citadel'] as const;

export function isArenaId(raw: unknown): raw is ArenaId {
  return typeof raw === 'string' && (ARENA_IDS as readonly string[]).includes(raw);
}

export function buildArena(id: string): MapDef {
  if (id === 'ruins') return buildRuins();
  if (id === 'citadel') return buildCitadel();
  return buildFoundry();
}

export const ARENA_NAMES: Record<ArenaId, string> = {
  foundry: 'THE FOUNDRY',
  ruins: 'OVERGROWN RUINS',
  citadel: 'THE CITADEL',
};

export const ARENA_CENTER: Record<ArenaId, { x: number; y: number }> = {
  foundry: { x: 24 * 32, y: 18 * 32 },
  ruins: { x: 24 * 32, y: 18 * 32 },
  citadel: { x: 24 * 32, y: 18 * 32 },
};
```

`shared/src/index.ts`

```ts
export * from './maps/arena_citadel';
```

`shared/src/protocol.ts` — replace the hardcoded id check with the registry:

```ts
import { isArenaId } from './arena';

// inside parseC2S / the 'vote' case
case 'vote': {
  const arenaId = obj['arenaId'];
  if (!isArenaId(arenaId)) return bad('BAD_FIELD');
  return { ok: true, msg: { t: 'vote', arenaId } };
}
```

`server/src/room/arena/arenaMatch.ts` — remove the hardcoded cast:

```ts
// import type { ArenaId } from '@shared';
this.center = ARENA_CENTER[arenaId as ArenaId] ?? ARENA_CENTER.foundry;
```

Search the repo for `'foundry'` and `'ruins'` and make sure every remaining
occurrence is a default or a test, not a list that excludes the new arena:

```bash
grep -rn "'foundry'\|'ruins'" shared/src server/src client/src --include=*.ts
```

## 6. Deliverable B — host map selection

Today every player votes and `Room.chosenArena()` picks the majority, with a
random tie-break. Change it so the **host's ballot is authoritative**; guests
may still vote as a suggestion.

`shared/src/protocol.ts` — extend `RoomView` (additive, optional):

```ts
export interface RoomView {
  // ...
  /** PvP lobby: the host's current map pick, if any. */
  hostArenaId?: string;
}
```

`server/src/room/room.ts`:

```ts
/** The host's ballot, if the host has voted. */
private hostPick(): string | null {
  const pick = this.votes.get(this.hostId);
  return pick && isArenaId(pick) ? pick : null;
}

private chosenArena(): string {
  const host = this.hostPick();
  if (host) return host;
  // No host pick yet: majority, then random.
  const counts = new Map<string, number>();
  for (const id of this.votes.values()) counts.set(id, (counts.get(id) ?? 0) + 1);
  let best = '';
  let bestN = 0;
  let tie = false;
  for (const id of ARENA_IDS) {
    const n = counts.get(id) ?? 0;
    if (n > bestN) {
      best = id;
      bestN = n;
      tie = false;
    } else if (n === bestN && n > 0) {
      tie = true;
    }
  }
  if (best && !tie) return best;
  return ARENA_IDS[Math.floor(Math.random() * ARENA_IDS.length)]!;
}
```

In `roomView()`, expose the pick:

```ts
hostArenaId: this.mode === 'pvp' ? this.hostPick() ?? undefined : undefined,
```

`client/src/scenes/LobbyScene.ts` — in `refreshArenas()`:

- Widen the parameter type to `{ mode: string; votes?: { playerId: number; arenaId: string }[]; hostArenaId?: string }`.
- Include `hostArenaId` in the cache key so the UI refreshes when the host picks.
- Give the host's pick a gold border and a `HOST PICK` tag.
- Host buttons read `PICK`; guest buttons read `SUGGEST`.
- Keep the existing `vote` send; no new message type is needed.
- If `ARENA_IDS.length` grows past 6, wrap the row or shrink the button width;
  do not let buttons overflow the 960 px design width.

`server/test/room.test.ts` — keep the existing test and add one:

```ts
it('lets the host pick beat the guest majority', () => {
  const { room, host } = makeRoom();
  const guest = [...room.players.values()].find((p) => p.id !== host)!;
  room.handle(room.players.get(host)!, { t: 'vote', arenaId: 'foundry' });
  room.handle(guest, { t: 'vote', arenaId: 'ruins' });
  for (const p of room.players.values()) room.handle(p, { t: 'ready', ready: true });
  room.handle(room.players.get(host)!, { t: 'start' });
  expect(room.matchStart?.arenaId).toBe('foundry');
  room.dispose();
});
```

## 7. Tests to add or extend

`shared/test/arena.test.ts` already loops `ARENA_IDS` for validation, spawn count
and the center-floor check, so the new arena is covered automatically. Extend
the layout test so the new arena is compared too:

```ts
it('gives every arena a distinct layout and theme', () => {
  const maps = ARENA_IDS.map((id) => buildArena(id));
  const themes = new Set(maps.map((m) => m.theme));
  expect(themes.size).toBe(maps.length);
  for (let i = 0; i < maps.length; i++) {
    for (let j = i + 1; j < maps.length; j++) {
      let diff = 0;
      for (let k = 0; k < maps[i]!.tiles.length; k++) {
        if (maps[i]!.tiles[k] !== maps[j]!.tiles[k]) diff++;
      }
      expect(diff, `${maps[i]!.id} vs ${maps[j]!.id}`).toBeGreaterThan(150);
    }
  }
});
```

Add a registry test:

```ts
it('registers the new arena by id and rejects unknown ids', () => {
  expect(ARENA_IDS).toContain('citadel');
  expect(buildArena('citadel').id).toBe('citadel');
  expect(isArenaId('citadel')).toBe(true);
  expect(isArenaId('nope')).toBe(false);
});
```

If the project has a wire test that enumerates arena ids, extend it too.

## 8. Visual check (required before you call it done)

Add a throwaway script (do not commit it) that prints the map as ASCII, one
character per tile:

```
# wall   . floor   ~ lava   _ chasm   " bush   ^ spike   > pad   * teleport
C crate  B barrel  P pillar  T torch  S spawn
```

Then render a PNG contact sheet with the existing no-dependency encoder
(`tools/png.ts`, `encodePng`) or `@napi-rs/canvas` if available, and inspect it.
Check:

- Spawns are in the corners/edges, not in a wall or hazard.
- The center 2×2 is open and reachable from every spawn by at least two routes.
- No one-tile choke is the only path between halves.
- Hazards have safe ground around them.
- Cover is distributed, not clustered in one corner.
- The three lanes are visually distinct.

If you cannot render images, include the ASCII map in your answer.

## 9. Definition of done

Run from the repository root:

```bash
npm run verify     # typecheck + all Vitest suites, must pass
npm run build      # client build + phone-host bundle, must pass
```

Then confirm:

- `buildArena('citadel')` passes `validateMap()` with zero errors.
- The new map appears as a button in the PvP lobby.
- The host's pick wins over guest votes.
- A 3-bot PvP soak starts and plays on the new map. Bots currently hardcode
  `arenaId: 'ruins'` in `tools/bots.ts` (around the rematch handler and the
  initial vote). Add a `--arena <id>` flag (default `ruins`) and pass
  `--arena citadel`, or temporarily change those two lines for the check:
  `npm run test:server -- --bots 3 --seconds 30 --no-spawn --arena citadel`
  (or `--spawn` if no server is running). Do not leave a temporary edit in the
  final diff; keep the flag if you add it cleanly.
- No console errors in the client on the new map.
- `git diff --stat` only touches the files listed here plus the new map file.

## 10. Do not

- Do not change `TILE_SIZE`, `MAP_W`, `MAP_H`, player speed, dash, damage,
  camera, tick rate or snapshot rate.
- Do not add new tile types, prop kinds, textures or dependencies.
- Do not send tile arrays over the wire; the id is the contract.
- Do not make the builder random or time-dependent.
- Do not place `dummy`, `health`, `ammo`, `gold`, `chest` or `shrine` props in a
  PvP arena; the arena ignores them.
- Do not use `Door` or `Crumble` tiles; sudden death owns crumble.
- Do not seal off walkable tiles, even decorative ones.
- Do not edit generated build output.

Report back with: the new file, every registration diff, the test diff, the
ASCII map, and the exact output of `npm run verify` and `npm run build`.
