import { TILE, Level } from '../maps/levels';
import { solid, Vec } from '../core/geometry';
// Typed arrays are reused between searches, so bots cause no garbage-collection stutter.
const grids = new WeakMap<Level, { walls: number; open: Uint8Array; prev: Int32Array; queue: Int32Array }>();
/** Breadth-first search on the tile grid (4 directions, so no corner cutting). */
export function findPath(l: Level, from: Vec, to: Vec): Vec[] {
  const cols = l.cols, size = cols * l.rows;
  const center = (i: number): Vec => ({ x: (i % cols + 0.5) * TILE, y: (Math.floor(i / cols) + 0.5) * TILE });
  const index = (v: Vec) => Math.floor(v.y / TILE) * cols + Math.floor(v.x / TILE);
  let g = grids.get(l);
  if (g?.walls !== l.walls.length) {
    const open = new Uint8Array(size);
    for (let i = 0; i < size; i++) open[i] = solid(l, center(i).x, center(i).y, 17, true) ? 0 : 1;
    grids.set(l, g = { walls: l.walls.length, open, prev: new Int32Array(size), queue: new Int32Array(size) });
  }
  const { open, prev, queue } = g, start = index(from), goal = index(to);
  if (goal < 0 || goal >= size || !open[goal]) return [];
  prev.fill(-2); prev[start] = -1; queue[0] = start;
  let tail = 1;
  const visit = (n: number, c: number) => { if (open[n] && prev[n] === -2) { prev[n] = c; queue[tail++] = n; } };
  for (let head = 0; head < tail; head++) {
    const c = queue[head];
    if (c === goal) break;
    const x = c % cols;
    if (x > 0) visit(c - 1, c);
    if (x < cols - 1) visit(c + 1, c);
    if (c >= cols) visit(c - cols, c);
    if (c + cols < size) visit(c + cols, c);
  }
  if (prev[goal] === -2) return [];
  const out: Vec[] = [];
  for (let c = goal; c !== start; c = prev[c]) out.push(center(c));
  return out.reverse();
}
