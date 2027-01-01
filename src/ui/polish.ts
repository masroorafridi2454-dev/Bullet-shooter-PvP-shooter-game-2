// Extra themed detail. All of it is baked into the map textures, so it costs nothing per frame.
import Phaser from 'phaser';
import type { Rect } from '../maps/levels';
type G = Phaser.GameObjects.Graphics;
const hash = (a: number, b: number) => Math.abs((a * 73856093) ^ (b * 19349663)) % 1000;
/** Visits world grid cells touching a square, so detail joins up across texture edges. */
function cells(x0: number, y0: number, size: number, step: number, fn: (x: number, y: number, h: number) => void) {
  for (let i = Math.floor(x0 / step) - 1; i <= (x0 + size) / step; i++)
    for (let j = Math.floor(y0 / step) - 1; j <= (y0 + size) / step; j++) fn(i * step, j * step, hash(i, j));
}
const PATCH: Record<string, number[]> = {
  Desert: [0xd9b77c, 0xb8925a], Snow: [0xffffff, 0xc5d6ea], 'Military base': [0x7a7d62, 0x55593f], Jungle: [0x2c5a32, 0x4b8a45],
  'Sci-fi facility': [0x223450, 0x111c2e], 'Abandoned city': [0x6b655b, 0x45413b], 'Factory (large)': [0x66605a, 0x3f3b38],
};
// colour of the track and its two edge/marking colours
const TRACK: Record<string, number[]> = {
  Desert: [0xb88c55, 0x9a7240, 0xe3c48d], Snow: [0xb4c4d8, 0x8ea2bc, 0xdfe9f5], 'Military base': [0x45473f, 0xd8d2a0, 0xd8d2a0], Jungle: [0x7a5c38, 0x5a4226, 0x9b7b50],
  'Sci-fi facility': [0x2b4266, 0x4cf3ff, 0x6fa8ff], 'Abandoned city': [0x35322e, 0x55504a, 0xb5a86a], 'Factory (large)': [0x55585e, 0xffb703, 0xffb703],
};
/** Tonal patches and the roads or trails that cross each map. */
export function paintTerrain(g: G, name: string, x0: number, y0: number, size: number, W: number, H: number) {
  const tone = PATCH[name], road = TRACK[name];
  if (!tone) return;
  const within = (x: number, y: number) => x > 120 && y > 120 && x < W - 120 && y < H - 120;
  cells(x0, y0, size, 260, (x, y, h) => { if (within(x, y)) g.fillStyle(tone[h % 2], 0.35).fillEllipse(x + h % 90, y + h % 70, 170 + h % 110, 100 + h % 80); });
  const [fill, edge, mark] = road, wide = 110;
  const strip = (x: number, y: number, w: number, h: number) => { // only the part inside this square
    const x1 = Math.max(x, x0), y1 = Math.max(y, y0), x2 = Math.min(x + w, x0 + size), y2 = Math.min(y + h, y0 + size);
    if (x2 > x1 && y2 > y1) g.fillRect(x1, y1, x2 - x1, y2 - y1);
  };
  for (const [flat, at] of [[true, H * 0.25], [true, H * 0.75], [false, W * 0.33], [false, W * 0.67]] as [boolean, number][]) {
    const lay = (color: number, offset: number, thick: number, from = 0, len = flat ? W : H) => {
      g.fillStyle(color, 0.85);
      if (flat) strip(from, at + offset, len, thick); else strip(at + offset, from, thick, len);
    };
    lay(fill, -wide / 2, wide); lay(edge, -wide / 2, 7); lay(edge, wide / 2 - 7, 7);
    const dirt = name === 'Desert' || name === 'Snow' || name === 'Jungle';
    for (let d = 0; d < (flat ? W : H); d += dirt ? 60 : 90) {
      if (dirt) { lay(edge, -26, 8, d, 34); lay(edge, 18, 8, d + 20, 34); } // wheel ruts
      else lay(mark, -3, 6, d, 45);
    }
  }
}
/** What lies beyond the edge of each map. */
export function paintOutside(g: G, name: string, x0: number, y0: number, size: number, W: number, H: number) {
  cells(x0, y0, size, 160, (x, y, h) => {
    if (x + 160 > 0 && y + 160 > 0 && x < W && y < H) return;
    const cx = x + 40 + h % 80, cy = y + 40 + (h * 7) % 80;
    if (name === 'Desert') g.fillStyle(0xc49a5e).fillRect(x, y, 160, 160).fillStyle(0xdcb87c).fillEllipse(cx, cy, 190, 80).fillStyle(0xa97f49).fillEllipse(cx + 16, cy + 18, 150, 40);
    else if (name === 'Jungle') { g.fillStyle(0x173d22).fillRect(x, y, 160, 160); for (const [dx, dy, r, c] of [[0, 0, 62, 0x1f5a30], [50, 34, 46, 0x2d7a42], [-42, 40, 40, 0x256b38], [8, -12, 24, 0x4fa35a]]) g.fillStyle(c).fillCircle(cx + dx, cy + dy, r); }
    else if (name === 'Snow') { g.fillStyle(0xc9d8ea).fillRect(x, y, 160, 160).fillStyle(0xffffff).fillEllipse(cx, cy + 40, 170, 60);
      for (let k = 0; k < 3; k++) g.fillStyle([0x14382a, 0x245c43, 0xeaf5fa][k]).fillTriangle(cx - 46 + k * 11, cy + 34 - k * 26, cx + 46 - k * 11, cy + 34 - k * 26, cx, cy - 34 - k * 20); }
    else if (name === 'Sci-fi facility') g.fillStyle(0x050814).fillRect(x, y, 160, 160).fillStyle(0xffffff, 0.9).fillCircle(cx, cy, 2 + h % 3).fillCircle(x + (h * 3) % 150, y + (h * 11) % 150, 1.5).fillStyle(h % 7 ? 0x050814 : 0x3b2f6b, 0.8).fillCircle(cx + 30, cy, 30);
    else if (name === 'Military base') { g.fillStyle(0x3d4230).fillRect(x, y, 160, 160).lineStyle(4, 0x9aa08a, 0.8); for (let k = 0; k < 160; k += 40) g.lineBetween(x + k, y + 40, x + k + 40, y + 120).lineBetween(x + k + 40, y + 40, x + k, y + 120); g.fillStyle(0x6b705c).fillRect(x, y + 36, 160, 9).fillRect(x, y + 118, 160, 9); }
    else if (name === 'Abandoned city') { g.fillStyle(0x2a2724).fillRect(x, y, 160, 160).fillStyle(0x4a443d).fillRect(x + 14, y + 20, 110, 120); for (let k = 0; k < 6; k++) g.fillStyle(0x1a1816).fillRect(x + 26 + (k % 3) * 32, y + 34 + Math.floor(k / 3) * 44, 18, 26); g.fillStyle(0x6b625a).fillTriangle(cx, cy, cx + 60, cy + 50, cx - 30, cy + 60); }
    else { g.fillStyle(0x4a2f27).fillRect(x, y, 160, 160).lineStyle(2, 0x2a1a15); for (let r = 0; r < 160; r += 20) { g.lineBetween(x, y + r, x + 160, y + r); for (let c = (r % 40); c < 160; c += 40) g.lineBetween(x + c, y + r, x + c, y + r + 20); } if (h % 3 === 0) g.fillStyle(0xffd166, 0.8).fillRect(x + 50, y + 46, 60, 46).lineStyle(4, 0x2a1a15).strokeRect(x + 50, y + 46, 60, 46); }
  });
  g.lineStyle(14, 0x000000, 0.4).strokeRect(-7, -7, W + 14, H + 14);
}
/** Small objects clustered at the foot of walls and landmarks. Scenery only. */
export function dress(g: G, name: string, w: Rect) {
  if (name === 'City' || ['water', 'door', 'crate', 'barrel', 'tree', 'cactus'].includes(w.kind)) return;
  const h = hash(w.x, w.y), bx = w.x + 20 + h % Math.max(1, w.w - 40), by = w.y + w.h + 18, rx = w.x + w.w + 18, ry = w.y + 16 + h % Math.max(1, w.h - 24);
  for (const [x, y, k] of [[bx, by, h % 3], [rx, ry, (h + 1) % 3]]) {
    if (name === 'Desert') { if (k === 0) for (const d of [0, 22]) g.fillStyle(0x8a3f22).fillCircle(x + d, y, 11).fillStyle(0xd9804a).fillCircle(x + d - 3, y - 3, 6); else if (k === 1) g.fillStyle(0xb23a48).fillRect(x - 24, y - 14, 48, 22).fillStyle(0xf1e3c2).fillRect(x - 12, y - 14, 12, 22).fillRect(x + 12, y - 14, 12, 22); else g.fillStyle(0x7d8f3a).fillCircle(x, y, 9).fillCircle(x + 10, y + 4, 7); }
    else if (name === 'Snow') { if (k === 0) for (let n = 0; n < 4; n++) g.fillStyle(0x6b4226).fillCircle(x + n * 13, y, 8).fillStyle(0xd9a066).fillCircle(x + n * 13, y, 4); else g.fillStyle(0xffffff).fillEllipse(x, y, 54, 20).fillStyle(0xdbe8f6).fillEllipse(x + 12, y + 4, 30, 10); }
    else if (name === 'Jungle') { for (let n = 0; n < 6; n++) g.fillStyle(n % 2 ? 0x2f8f4e : 0x57b05e).fillEllipse(x + Math.cos(n) * 14, y + Math.sin(n) * 10, 28, 12); if (k === 0) g.fillStyle(0xff5d8f).fillCircle(x, y, 6); }
    else if (name === 'Military base') { if (k === 0) g.fillStyle(0x3f4a2c).fillRect(x - 20, y - 12, 22, 22).fillRect(x + 6, y - 8, 18, 18).fillStyle(0xd8d2a0).fillRect(x - 15, y - 4, 12, 4); else if (k === 1) for (let n = 0; n < 3; n++) g.fillStyle(0x56603a).fillCircle(x + n * 18, y, 9).lineStyle(2, 0x222614).strokeCircle(x + n * 18, y, 5); }
    else if (name === 'Sci-fi facility') g.fillStyle(0x4cf3ff, 0.14).fillEllipse(x, y, 84, 30).fillStyle(k ? 0x80ffdb : 0xff5d8f).fillRect(x - 12, y - 3, 24, 5);
    else if (name === 'Abandoned city') for (let n = 0; n < 7; n++) g.fillStyle([0x8a8178, 0x5e574f, 0x9c4a2f][(n + k) % 3]).fillRect(x + (n * 17) % 44 - 22, y + (n * 11) % 22 - 10, 7 + n % 3 * 4, 6 + n % 2 * 4);
    else { if (k === 0) for (const d of [0, 22]) g.fillStyle(0x2a6f97).fillCircle(x + d, y, 11).lineStyle(3, 0x14455f).strokeCircle(x + d, y, 7); else g.lineStyle(8, 0x8d99a5).lineBetween(x - 30, y, x + 30, y).fillStyle(0xc1121f).fillCircle(x, y, 7); }
  }
}
