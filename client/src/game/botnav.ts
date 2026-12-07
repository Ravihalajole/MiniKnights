/**
 * Grid pathfinding for the solo battle royale.
 *
 * The arena is small (48×36 at most) and bots only replan a few times a
 * second, so a plain A* over tile centres is a few thousand operations — far
 * cheaper than raycasts or navmesh baking, and it never disagrees with the
 * movement collision because both read the same map.
 */

export interface NavGrid {
  width: number;
  height: number;
  tileSize: number;
  /** Solid or hazardous tiles bots should route around. */
  blocked: (tx: number, ty: number) => boolean;
}

export interface NavPoint {
  x: number;
  y: number;
}

interface OpenNode {
  index: number;
  f: number;
}

const SQRT2 = Math.SQRT2;

/** Neighbour offsets: 4 straight + 4 diagonal, with their path cost. */
const STEPS: readonly [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, SQRT2],
  [1, -1, SQRT2],
  [-1, 1, SQRT2],
  [-1, -1, SQRT2],
];

function inside(grid: NavGrid, tx: number, ty: number): boolean {
  return tx >= 0 && ty >= 0 && tx < grid.width && ty < grid.height;
}

function indexOf(grid: NavGrid, tx: number, ty: number): number {
  return ty * grid.width + tx;
}

function isFree(grid: NavGrid, tx: number, ty: number): boolean {
  return inside(grid, tx, ty) && !grid.blocked(tx, ty);
}

/** Closest walkable tile to `tx,ty`, preferring the tile itself. */
export function nearestOpenTile(
  grid: NavGrid,
  tx: number,
  ty: number,
  maxRadius = 6,
): { tx: number; ty: number } | null {
  if (isFree(grid, tx, ty)) return { tx, ty };
  for (let r = 1; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        // Only the ring, not the filled square, so the closest tile wins.
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (isFree(grid, tx + dx, ty + dy)) return { tx: tx + dx, ty: ty + dy };
      }
    }
  }
  return null;
}

function center(grid: NavGrid, tx: number, ty: number): NavPoint {
  const half = grid.tileSize / 2;
  return { x: tx * grid.tileSize + half, y: ty * grid.tileSize + half };
}

/**
 * True when a straight line between two world points crosses no blocked tile.
 * Sampled instead of rasterised because the paths are short and the result is
 * only used to drop redundant waypoints.
 */
function clearLine(grid: NavGrid, ax: number, ay: number, bx: number, by: number): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  const steps = Math.ceil(dist / (grid.tileSize * 0.35));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const tx = Math.floor((ax + dx * t) / grid.tileSize);
    const ty = Math.floor((ay + dy * t) / grid.tileSize);
    if (grid.blocked(tx, ty)) return false;
  }
  return true;
}

/** Drop intermediate waypoints that a straight run already covers. */
function simplify(grid: NavGrid, start: NavPoint, points: NavPoint[]): NavPoint[] {
  if (points.length <= 1) return points;
  const out: NavPoint[] = [];
  let ax = start.x;
  let ay = start.y;
  let i = 0;
  while (i < points.length) {
    let far = i;
    for (let j = points.length - 1; j > i; j--) {
      const p = points[j]!;
      if (clearLine(grid, ax, ay, p.x, p.y)) {
        far = j;
        break;
      }
    }
    const chosen = points[far]!;
    out.push(chosen);
    ax = chosen.x;
    ay = chosen.y;
    i = far + 1;
  }
  return out;
}

class MinHeap {
  private items: OpenNode[] = [];

  get size(): number {
    return this.items.length;
  }

  push(node: OpenNode): void {
    const items = this.items;
    items.push(node);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (items[parent]!.f <= items[i]!.f) break;
      const tmp = items[parent]!;
      items[parent] = items[i]!;
      items[i] = tmp;
      i = parent;
    }
  }

  pop(): OpenNode | undefined {
    const items = this.items;
    const top = items[0];
    const last = items.pop();
    if (!top || items.length === 0 || !last) return top;
    items[0] = last;
    let i = 0;
    for (;;) {
      const left = i * 2 + 1;
      const right = left + 1;
      let best = i;
      if (left < items.length && items[left]!.f < items[best]!.f) best = left;
      if (right < items.length && items[right]!.f < items[best]!.f) best = right;
      if (best === i) break;
      const tmp = items[best]!;
      items[best] = items[i]!;
      items[i] = tmp;
      i = best;
    }
    return top;
  }
}

/**
 * A* from a world position to another world position. Returns world-space
 * waypoints (tile centres), simplified where the line is clear.
 *
 * When the target is unreachable the path stops at the reachable tile closest
 * to it, so a bot walks toward the fight instead of standing still behind a
 * wall.
 */
export function findPath(
  grid: NavGrid,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
): NavPoint[] {
  const startTile = nearestOpenTile(
    grid,
    Math.floor(fromX / grid.tileSize),
    Math.floor(fromY / grid.tileSize),
  );
  const goalTile = nearestOpenTile(
    grid,
    Math.floor(toX / grid.tileSize),
    Math.floor(toY / grid.tileSize),
  );
  if (!startTile || !goalTile) return [];

  const start = indexOf(grid, startTile.tx, startTile.ty);
  const goal = indexOf(grid, goalTile.tx, goalTile.ty);
  if (start === goal) return [center(grid, goalTile.tx, goalTile.ty)];

  const size = grid.width * grid.height;
  const gScore = new Float32Array(size).fill(Infinity);
  const cameFrom = new Int32Array(size).fill(-1);
  const closed = new Uint8Array(size);
  const open = new MinHeap();
  const heuristic = (tx: number, ty: number): number => {
    const dx = Math.abs(tx - goalTile.tx);
    const dy = Math.abs(ty - goalTile.ty);
    return Math.max(dx, dy) + (SQRT2 - 1) * Math.min(dx, dy);
  };

  gScore[start] = 0;
  open.push({ index: start, f: heuristic(startTile.tx, startTile.ty) });
  let closest = start;
  let closestH = heuristic(startTile.tx, startTile.ty);

  while (open.size > 0) {
    const node = open.pop()!;
    if (closed[node.index]) continue;
    closed[node.index] = 1;
    const tx = node.index % grid.width;
    const ty = Math.floor(node.index / grid.width);
    if (node.index === goal) break;
    const h = heuristic(tx, ty);
    if (h < closestH) {
      closest = node.index;
      closestH = h;
    }

    for (const [dx, dy, cost] of STEPS) {
      const nx = tx + dx;
      const ny = ty + dy;
      if (!isFree(grid, nx, ny)) continue;
      // Do not cut a diagonal through the corner between two blocked tiles.
      if (dx !== 0 && dy !== 0 && (!isFree(grid, tx + dx, ty) || !isFree(grid, tx, ty + dy))) {
        continue;
      }
      const next = indexOf(grid, nx, ny);
      const tentative = gScore[node.index]! + cost;
      if (tentative >= gScore[next]!) continue;
      gScore[next] = tentative;
      cameFrom[next] = node.index;
      open.push({ index: next, f: tentative + heuristic(nx, ny) });
    }
  }

  const end = closed[goal] ? goal : closest;
  if (end === start) return [center(grid, startTile.tx, startTile.ty)];

  const tiles: NavPoint[] = [];
  let cursor = end;
  let guard = size;
  while (cursor !== -1 && guard-- > 0) {
    tiles.push(center(grid, cursor % grid.width, Math.floor(cursor / grid.width)));
    if (cursor === start) break;
    cursor = cameFrom[cursor]!;
  }
  tiles.reverse();
  // The first point is the bot's own tile; the body is already there.
  if (tiles.length > 1) tiles.shift();
  return simplify(grid, { x: fromX, y: fromY }, tiles);
}
