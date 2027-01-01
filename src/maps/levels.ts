import { layout } from './themes';
export const TILE = 40;
export type Kind = 'building' | 'car' | 'crate' | 'barrel' | 'door' | 'water' | 'tree' | 'rock' | 'cactus' | 'tent' | 'container' | 'sandbag' | 'console' | 'reactor' | 'silo' | 'machine' | 'pyramid' | 'igloo' | 'snowman' | 'tank' | 'heli' | 'temple' | 'bus' | 'chimney';
export type Rect = { x: number; y: number; w: number; h: number; kind: Kind; hp?: number; open?: boolean };
type Item = 'health' | 'ammo' | 'gun' | 'vest1' | 'vest2' | 'vest3';
type T = [number, number, number, number, Kind?];
export type Level = { name: string; cols: number; rows: number; walls: Rect[]; roads: T[];
  colors: { ground: number; road: number; wall: number; roof: number };
  spawns: { x: number; y: number }[]; pickups: { x: number; y: number; type: Item }[]; cover: { x: number; y: number }[] };
const DEFS: { name: string; cols: number; rows: number; colors: number[]; half: T[]; extra: T[]; roads?: T[] }[] = [
  { name: 'City', cols: 40, rows: 24, colors: [0x4a515c, 0x3b414b, 0x8d99ae, 0x6c7a93], half: [],
    roads: [[0,7,40,2.5], [0,15,40,1.8], [13.5,0,2.5,24], [29.5,0,2.5,24]],
    extra: [[4,3,6,4], [15,2,4,5], [24,3,7,3], [34,3,3,6], [3,11,4,3], [17,10,6,4], [33,13,4,3], [4,17,3,4], [10,18,7,3], [23,17,4,5], [31,19,6,2],
      [11,9,2,1,'car'], [12,14,1,2,'car'], [27,9,1,2,'car'], [28,14,2,1,'car'], [20,6,1,1,'crate'], [20,18,1,1,'crate'], [9,13,1,1,'crate'], [31,10,1,1,'crate'], [13,12,1,1,'barrel'], [26,12,1,1,'barrel']] },
  { name: 'Desert', cols: 40, rows: 24, colors: [0xc9a66b, 0xb8925a, 0x9c6644, 0xb5835a], extra: [[18,11,4,2]],
    half: [[4,4,5,2], [12,8,2,6], [3,13,6,2], [9,17,3,2], [17,5,2,2,'crate'], [17,16,1,1,'barrel']] },
  { name: 'Snow', cols: 40, rows: 24, colors: [0xdbe4ee, 0xc3d0de, 0x5c748c, 0x7c94ac], extra: [[19,6,2,3], [19,15,2,3]],
    half: [[6,3,2,7], [12,12,6,2], [4,14,2,5], [15,6,1,1,'crate'], [16,6,1,1,'crate'], [10,10,1,1,'barrel']] },
  { name: 'Military base', cols: 40, rows: 24, colors: [0x6b705c, 0x585c4a, 0x3f4a3c, 0x57634f], extra: [[18,11,4,2]],
    half: [[3,5,8,2], [3,16,8,2], [13,8,2,8], [17,7,1,1,'crate'], [17,16,1,1,'crate'], [10,11,1,1,'barrel']] },
  { name: 'Factory (large)', cols: 60, rows: 36, colors: [0x55504c, 0x45413e, 0x7f5539, 0x9c6b4a], extra: [[27,15,6,5]],
    half: [[4,4,8,3], [16,3,2,9], [4,12,2,10], [10,15,8,3], [22,9,5,3], [4,27,8,3], [16,24,2,9], [22,23,5,3], [13,21,2,2,'crate'], [21,17,1,1,'barrel'], [8,9,1,1,'barrel']] },
  { name: 'Sci-fi facility', cols: 40, rows: 24, colors: [0x1b2838, 0x243b55, 0x3d5a80, 0x5c80bc], extra: [[18,10,4,4]],
    half: [[3,4,9,1], [3,4,1,6], [3,18,9,1], [14,6,1,5], [14,15,1,5], [8,11,4,2], [17,4,1,1,'barrel'], [11,15,1,1,'crate']] },
  { name: 'Abandoned city', cols: 40, rows: 24, colors: [0x5a554e, 0x47433d, 0x7a6f63, 0x55504a], extra: [[17,12,3,1], [21,8,1,3]],
    half: [[3,3,4,3], [9,4,2,1], [4,9,1,5], [11,9,5,3], [3,17,6,3], [13,16,2,4], [8,13,1,1,'crate'], [16,6,1,1,'barrel'], [17,18,2,1,'car']] },
  { name: 'Jungle', cols: 40, rows: 24, colors: [0x386641, 0x8a6f47, 0x1f4d2b, 0x4f8a3c], extra: [[19,4,2,3], [19,17,2,3]],
    half: [[4,4,2,2], [9,6,3,2], [5,11,2,3], [12,11,2,2], [15,4,2,2], [8,17,3,2], [15,15,3,2], [11,3,1,1,'crate'], [17,11,1,1,'barrel']] },
];
export const MAP_NAMES = DEFS.map(d => d.name);
const SPOTS: [number, number, Item][] = [[0.33, 0.17, 'health'], [0.67, 0.83, 'health'], [0.2, 0.62, 'ammo'], [0.8, 0.3, 'ammo'], [0.5, 0.67, 'ammo'], [0.5, 0.33, 'gun'], [0.36, 0.6, 'gun'], [0.12, 0.45, 'vest1'], [0.62, 0.14, 'vest2'], [0.88, 0.9, 'vest3']];
/** Builds a fresh copy per match, so destroyed crates come back next time. */
export function loadLevel(index: number): Level {
  const d = DEFS[index], cols = d.cols * 3, rows = d.rows * 3;
  const one: T[] = [[17, 14, 1, 1], [18, 14, 3, 1, 'door'], [21, 14, 1, 1], ...d.extra, ...d.half, ...d.half.map(([x, y, w, h, k]): T => [d.cols - x - w, y, w, h, k])];
  const quarters = [0, 1, 2].flatMap(i => [0, 1, 2].map(j => [i * d.cols, j * d.rows]));
  let tiles = quarters.flatMap(([dx, dy]) => one.map(([x, y, w, h, k]): T => [x + dx, y + dy, w, h, k]));
  if (d.name !== 'City') { tiles = []; layout(d.name, cols, rows, (x, y, w, h, k) => tiles.push([x, y, w, h, k])); }
  const walls = tiles.map(([x, y, w, h, kind = 'building']): Rect => ({ x: x * TILE, y: y * TILE, w: w * TILE, h: h * TILE, kind,
    hp: kind === 'crate' ? 60 : kind === 'barrel' ? 30 : undefined }));
  const used = (x: number, y: number) => tiles.some(t => x >= t[0] && x < t[0] + t[2] && y >= t[1] && y < t[1] + t[3]);
  const p = (x: number, y: number) => ({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE });
  const free = (x: number, y: number) => { for (let i = 0; used(x, y); i++) x = (x + 1) % cols; return p(x, y); };
  const cover: Level['cover'] = [];
  for (let y = 2; y < rows - 2; y += 2) for (let x = 2; x < cols - 2; x += 2)
    if (!used(x, y) && (used(x - 1, y) || used(x + 1, y) || used(x, y - 1) || used(x, y + 1))) cover.push(p(x, y));
  return { name: d.name, cols, rows, walls, roads: quarters.flatMap(([dx, dy]) => (d.roads ?? []).map(([x, y, w, h]): T => [x + dx, y + dy, w, h])), cover,
    colors: { ground: d.colors[0], road: d.colors[1], wall: d.colors[2], roof: d.colors[3] },
    spawns: [p(cols / 2 - 1, rows - 3), p(8, rows - 3), p(cols - 11, rows - 3), p(cols / 2, 1), p(1, 1), p(cols - 2, 1)],
    pickups: quarters.flatMap(([dx, dy]) => SPOTS.map(([fx, fy, type]) => ({ ...free(dx + Math.floor(fx * d.cols), dy + Math.floor(fy * d.rows)), type }))) };
}
