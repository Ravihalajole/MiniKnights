/**
 * "The Park" — PvP Arena 3. A smooth-vector public park turned arena.
 * Symmetric ponds, a central bandstand plaza, picnic groves and a
 * maintenance yard. The collision grid is the source of truth; the
 * client draws the matching vector background from `art/park.svg`.
 *
 * Four jump pads sit at the pond banks so a sprint can clear the water, and
 * `parkFauna.ts` puts ducks on the ponds, boardwalks and bandstand ring.
 */
import { MAP_H, MAP_W, TILE_SIZE } from '../constants';
import { Tile, type MapDef, type PropDef, type PropKind } from '../types';

const PARK_ROWS: readonly string[] = [
  '################################################',
  '#B............................................B#',
  '#.====S================S=================S====.#',
  '#.=...==...BB.........====.........BB...==...=.#',
  '#.=...==..T...L.....T.====.T.....L...T..==...=.#',
  '#.=BB.==.##......R....====....R......##.==.BB=.#',
  '#.=..C==....XX........====......C..X....==...=.#',
  '#.=.K.==.......FF....==##==.......T.....==...=.#',
  '#.=...==.B..X.....C..======....B.....=====...=.#',
  '#.=...==.....M........====..........~~==~....=.#',
  '#.=.T.==BB.......X....====....L....~~~==~~...=.#',
  '#.=...==...R..........====........M~~~==~~...=.#',
  '#.=...==.......BB.....====.......K.~~~==~~M..=.#',
  '#.=...==^^.........==========......~~~==~~...=.#',
  '#.=...==.......^^..=X======X=.......~~==~....=.#',
  '#.=.B.==...T.......==========...R.....==.....=.#',
  '#.============L===B===========...L============.#',
  '#.=============X=======**=======X=============.#',
  '#.=============X=======**=======X=============.#',
  '#.============L...===========B===L============.#',
  '#.=.....==.....R...==========.......T...==.B.=.#',
  '#.=....~==~~.......=X======X=..^^.......==...=.#',
  '#.=...~~==~~~......==========.........^^==...=.#',
  '#.=..M~~==~~~.K.......====.....BB.......==...=.#',
  '#.=...~~==~~~M........====..........R...==...=.#',
  '#.=...~~==~~~....L....====....X.......BB==.T.=.#',
  '#.=....~==~~..........====........M.....==...=.#',
  '#.=...=====.....B....======..C.....X..B.==...=.#',
  '#.=...==.....T.......==##==....FF.......==.K.=.#',
  '#.=...==....X..C......====........XX....==C..=.#',
  '#.=BB.==.##......R....====....R......##.==.BB=.#',
  '#.=...==..T...L.....T.====.T.....L...T..==...=.#',
  '#.=...==...BB.........====.........BB...==...=.#',
  '#.====S=================S================S====.#',
  '#B............................................B#',
  '################################################',];

const CODE_TO_TILE: Record<string, number> = {
  '.': Tile.Floor,
  '=': Tile.Floor,
  S: Tile.Floor,
  '*': Tile.Floor,
  L: Tile.Floor,
  C: Tile.Floor,
  K: Tile.Floor,
  B: Tile.Bush,
  '#': Tile.Wall,
  T: Tile.Wall,
  R: Tile.Wall,
  X: Tile.Wall,
  '~': Tile.Chasm,
  '^': Tile.Spike,
  F: Tile.Lava,
  M: Tile.Pad,
};

export function buildPark(): MapDef {
  const w = MAP_W;
  const h = MAP_H;
  const tiles = new Uint8Array(w * h);
  const props: PropDef[] = [];
  let nextId = 1;

  const addProp = (kind: PropKind, tx: number, ty: number, extra: Partial<PropDef> = {}): void => {
    props.push({
      id: nextId++,
      kind,
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
      w: TILE_SIZE,
      h: TILE_SIZE,
      ...extra,
    });
  };

  for (let y = 0; y < h; y++) {
    const row = PARK_ROWS[y] ?? '';
    for (let x = 0; x < w; x++) {
      const code = row[x] ?? '#';
      tiles[y * w + x] = CODE_TO_TILE[code] ?? Tile.Wall;
      if (code === 'C') addProp('crate', x, y, { hp: 25, solid: true });
      if (code === 'K') addProp('barrel', x, y, { hp: 30, solid: true });
    }
  }

  // Extra catch cover on the open promenades.
  addProp('crate', 16, 17, { hp: 25, solid: true });
  addProp('crate', 31, 18, { hp: 25, solid: true });
  addProp('barrel', 16, 20, { hp: 30, solid: true });
  addProp('barrel', 31, 15, { hp: 30, solid: true });

  const spawns = [
    { x: 6.5 * TILE_SIZE, y: 2.5 * TILE_SIZE },
    { x: 23.5 * TILE_SIZE, y: 2.5 * TILE_SIZE },
    { x: 41.5 * TILE_SIZE, y: 2.5 * TILE_SIZE },
    { x: 41.5 * TILE_SIZE, y: 33.5 * TILE_SIZE },
    { x: 24.5 * TILE_SIZE, y: 33.5 * TILE_SIZE },
    { x: 6.5 * TILE_SIZE, y: 33.5 * TILE_SIZE },
  ];

  return {
    id: 'park',
    name: 'The Park',
    width: w,
    height: h,
    tileSize: TILE_SIZE,
    tiles,
    props,
    spawns,
    theme: 'park',
  };
}
