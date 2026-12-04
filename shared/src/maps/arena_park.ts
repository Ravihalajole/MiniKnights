/**
 * "The Park" — PvP Arena 3. A smooth-vector public park turned arena.
 * Symmetric ponds, a central bandstand plaza, picnic groves and a
 * maintenance yard. The collision grid is the source of truth; the
 * client draws the matching vector background from `art/park.svg`.
 *
 * The central plaza is ringed by hedges, stone garden walls and L-shaped
 * bunkers, with two suspended boardwalk piers leading onto pond platforms.
 * `parkFauna.ts` puts ducks on the ponds, piers and bandstand ring.
 */
import { MAP_H, MAP_W, TILE_SIZE } from '../constants';
import { Tile, type MapDef, type PropDef, type PropKind } from '../types';

const PARK_ROWS: readonly string[] = [
  '################################################',
  '#B............................................B#',
  '#.====S================S=================S====.#',
  '#.=...==...BB.........====.........BB...==...=.#',
  '#.=...==..T...L.....T.====.T.....L...T..==...=.#',
  '#.=B..==..###....R....====....R....###..==..B=.#',
  '#.=..C==..#.XX........====......C..X.#..==...=.#',
  '#.=.K.==..#....FF...==####==.....T...#..==...=.#',
  '#.=...==.B..X.....C..======....B.....=====...=.#',
  '#.=...==.....M........====..........~~~~~....=.#',
  '#.=.T.==BB.......##...====..L##....~~~~~~~...=.#',
  '#.=...==...R.....#....====....#....~~~~~~~...=.#',
  '#.=...==.......BB.....====.......K.~~~==~~...=.#',
  '#.=...==^^.........==========......~~~==~~...=.#',
  '#.=...==.....^^#...=X======X=.......~~==~....=.#',
  '#.=.B.==...T...##..==========...R.....==.....=.#',
  '#.============L===B===========...L============.#',
  '#.=============#=======**=======#=============.#',
  '#.=============#=======**=======#=============.#',
  '#.============L...===========B===L============.#',
  '#.=.....==.....R...==========..##...T...==.B.=.#',
  '#.=....~==~~.......=X======X=...#^^.....==...=.#',
  '#.=...~~==~~~......==========.........^^==...=.#',
  '#.=...~~==~~~.K.......====.....BB.......==...=.#',
  '#.=...~~~~~~~....#....====....#.....R...==...=.#',
  '#.=...~~~~~~~....##L..====...##.......BB==.T.=.#',
  '#.=....~~~~~..........====........M.....==...=.#',
  '#.=...=====.....B....======..C.....X..B.==...=.#',
  '#.=...==..#...T.....==####==...FF....#..==.K.=.#',
  '#.=...==..#.X..C......====........XX.#..==C..=.#',
  '#.=B..==..###....R....====....R....###..==..B=.#',
  '#.=...==..T...L.....T.====.T.....L...T..==...=.#',
  '#.=...==...BB.........====.........BB...==...=.#',
  '#.====S=================S================S====.#',
  '#B............................................B#',
  '################################################',
];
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
