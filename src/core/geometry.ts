import { TILE, Level } from '../maps/levels';
export type Vec = { x: number; y: number };
export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
export const solid = (l: Level, x: number, y: number, pad = 0, throughDoors = false, overWater = false) =>
  x < pad || y < pad || x > l.cols * TILE - pad || y > l.rows * TILE - pad ||
  near(l, x, y).some(w => !w.open && !(throughDoors && w.kind === 'door') && !(overWater && w.kind === 'water') && x > w.x - pad - 1 && x < w.x + w.w + pad + 1 && y > w.y - pad - 1 && y < w.y + w.h + pad + 1 && Math.hypot(x - Math.max(w.x, Math.min(x, w.x + w.w)), y - Math.max(w.y, Math.min(y, w.y + w.h))) < Math.max(pad, 0.01));
const CELL = 200, buckets = new WeakMap<Level, { n: number; cells: Map<number, Level['walls']> }>();
function near(l: Level, x: number, y: number) {
  let b = buckets.get(l);
  if (b?.n !== l.walls.length) {
    buckets.set(l, b = { n: l.walls.length, cells: new Map() });
    for (const w of l.walls)
      for (let cx = Math.floor((w.x - 40) / CELL); cx <= Math.floor((w.x + w.w + 40) / CELL); cx++)
        for (let cy = Math.floor((w.y - 40) / CELL); cy <= Math.floor((w.y + w.h + 40) / CELL); cy++) {
          const k = cx * 1000 + cy;
          b.cells.get(k)?.push(w) ?? b.cells.set(k, [w]);
        }
  }
  return b.cells.get(Math.floor(x / CELL) * 1000 + Math.floor(y / CELL)) ?? [];
}
/** Moves a circle one axis at a time so it slides along walls. */
export function moveCircle(l: Level, p: Vec, dx: number, dy: number, rad: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
  for (let i = 0; i < n; i++) {
    if (!solid(l, p.x + dx / n, p.y, rad)) p.x += dx / n;
    if (!solid(l, p.x, p.y + dy / n, rad)) p.y += dy / n;
  }
}
export function lineOfSight(l: Level, a: Vec, b: Vec) {
  const n = Math.ceil(dist(a, b) / 8);
  for (let i = 1; i < n; i++) if (solid(l, a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, 0, false, true)) return false;
  return true;
}
/** Small aim assist: snaps to the target only if the gun already points near it. */
export function assist(from: Vec, to: Vec, facing: number, cone = 0.5) {
  const a = Math.atan2(to.y - from.y, to.x - from.x);
  return Math.abs(Math.atan2(Math.sin(a - facing), Math.cos(a - facing))) <= cone ? a : null;
}
