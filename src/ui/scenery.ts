// How each kind of obstacle and each theme's ground is painted.
import Phaser from 'phaser';
import type { Rect } from '../maps/levels';
type G = Phaser.GameObjects.Graphics;
export function paintGround(g: G, name: string, x0: number, y0: number, size: number, inside: (x: number, y: number) => boolean) {
  for (let i = 0; i < 700; i++) { // fine grain so large areas are never flat
    const x = x0 + (i * 131 + i * i * 7) % size, y = y0 + (i * 311 + i * i * 3) % size;
    if (inside(x, y)) g.fillStyle(i % 2 ? 0x000000 : 0xffffff, 0.05 + (i % 5) * 0.015).fillCircle(x, y, 1.5 + i % 4);
  }
  if (name === 'City') return;
  for (let i = 0; i < 6; i++) {
    const x = x0 + (i * 317 + Math.abs(y0)) % size, y = y0 + (i * 191 + Math.abs(x0)) % size;
    if (!inside(x, y)) continue;
    if (name === 'Desert') { g.lineStyle(4, 0xf1e8d2); if (i % 2) { g.lineBetween(x - 18, y, x + 18, y); for (let k = -12; k <= 12; k += 8) g.lineBetween(x + k, y - 10, x + k, y + 10); g.fillStyle(0xf1e8d2).fillCircle(x + 25, y, 9); } else { g.lineStyle(3, 0x8a6a3a); g.strokeCircle(x, y, 16).strokeCircle(x + 3, y - 2, 10).strokeCircle(x - 4, y + 3, 7); } }
    else if (name === 'Snow') for (let k = 0; k < 7; k++) g.fillStyle(0x9fb4cc, 0.8).fillEllipse(x + k * 24, y + k * 9 + (k % 2) * 14, 11, 7);
    else if (name === 'Jungle') { for (let k = 0; k < 7; k++) g.fillStyle(0x2b7a3d).fillEllipse(x + Math.cos(k) * 16, y + Math.sin(k) * 16, 30, 11); g.fillStyle([0xff5d8f, 0xffd166, 0xf77f00][i % 3]).fillCircle(x, y, 7); }
    else if (name === 'Sci-fi facility') g.lineStyle(7, 0x4cf3ff, 0.45).lineBetween(x, y, x + 90, y).lineBetween(x + 90, y, x + 90, y + 70).fillStyle(0xdffcff).fillCircle(x, y, 8).fillCircle(x + 90, y + 70, 8);
    else if (name === 'Military base') { g.fillStyle(0x30331f, 0.6); for (let k = 0; k < 9; k++) g.fillRect(x + k * 20, y, 11, 5).fillRect(x + k * 20, y + 34, 11, 5); }
    else if (name === 'Abandoned city') { g.fillStyle(0x4f6b3a, 0.85); for (let k = 0; k < 9; k++) g.fillCircle(x + (k * 17) % 50, y + (k * 29) % 36, 7); g.fillStyle(0xd8d2c4, 0.8).fillRect(x + 60, y, 18, 12).fillRect(x + 76, y + 24, 14, 10); }
    else { for (let k = 0; k < 8; k++) g.fillStyle(k % 2 ? 0x14171f : 0xffd166, 0.75).fillRect(x + k * 18, y, 18, 12); g.lineStyle(10, 0x8a5a32, 0.9).lineBetween(x, y + 40, x + 150, y + 40); }
  }
  for (let i = 0; i < 40; i++) {
    const x = x0 + (i * 263 + Math.abs(y0) * 7) % size, y = y0 + (i * 397 + Math.abs(x0) * 3) % size;
    if (!inside(x, y)) continue;
    if (name === 'Desert') g.lineStyle(4, 0xe6c992, 0.8).beginPath().arc(x, y, 30 + i % 20, 3.6, 5.8).strokePath();
    else if (name === 'Snow') g.fillStyle(0xffffff, 0.9).fillEllipse(x, y, 40 + i % 30, 16).fillCircle(x + 30, y + 22, 3);
    else if (name === 'Jungle') { g.lineStyle(3, 0x5fae4e, 0.9); for (const d of [-8, 0, 8]) g.lineBetween(x, y, x + d, y - 16); }
    else if (name === 'Sci-fi facility') g.lineStyle(2, 0x4cc9f0, 0.25).strokeRect(x0 + (i % 6) * 133, y0 + Math.floor(i / 6) * 120, 128, 116);
    else if (name === 'Military base') g.fillStyle(0x4b503c, 0.7).fillEllipse(x, y, 60, 34);
    else if (name === 'Abandoned city') { g.lineStyle(3, 0x2f2b27, 0.8).lineBetween(x, y, x + 22, y + 9).lineBetween(x + 22, y + 9, x + 30, y + 30); g.fillStyle(0x6b705c, 0.6).fillCircle(x + 40, y, 7); }
    else g.fillStyle(0xffd166, 0.35).fillTriangle(x, y, x + 18, y, x + 36, y + 30).fillStyle(0x1d1b1a, 0.5).fillCircle(x + 60, y + 20, 12);
  }
}
export function paintThing(g: G, w: Rect, theme: string, wall: number, roof: number) {
  const { x, y, w: a, h: b } = w, cx = x + a / 2, cy = y + b / 2, r = Math.min(a, b) / 2;
  const box = (fill: number, inset = 0) => g.fillStyle(fill).fillRect(x + inset, y + inset, a - inset * 2, b - inset * 2);
  if (theme !== 'City' && w.kind !== 'water') {
    const drift = ({ Desert: 0xe2c088, Snow: 0xffffff, Jungle: 0x1f4a26, 'Abandoned city': 0x3f3a33, 'Military base': 0x4a4f36, 'Factory (large)': 0x34302d, 'Sci-fi facility': 0x10203a } as Record<string, number>)[theme];
    for (const d of [20, 12, 6]) g.fillStyle(0x000000, 0.07).fillRoundedRect(x - d, y - d, a + d * 2, b + d * 2, d + 6);
    for (let i = 0; i < a; i += 34) g.fillStyle(drift, 0.95).fillEllipse(x + i + 17, y + b + 3, 44, 12 + (i * 7) % 13);
    for (let i = 0; i < b; i += 34) g.fillStyle(drift, 0.8).fillEllipse(x + a + 2, y + i + 17, 11 + (i * 5) % 9, 42);
  }
  if (w.kind !== 'water') { // soft layered shadow, plus a side face that gives height
    const round = ['tree', 'rock', 'silo', 'reactor', 'igloo', 'snowman', 'chimney'].includes(w.kind);
    for (let d = 22; d > 4; d -= 4) { g.fillStyle(0x000000, 0.07); if (round) g.fillEllipse(cx + d, cy + d, a + 4, b + 4); else g.fillRoundedRect(x + d, y + d, a, b, 8); }
    if (!round && !['sandbag', 'cactus', 'pyramid', 'tank', 'heli'].includes(w.kind)) g.fillStyle(0x000000, 0.45).fillRect(x + 4, y + 8, a, b);
  }
  switch (w.kind) {
    case 'pyramid': [[0xf0cf86, x, y, x + a, y], [0xc99a55, x + a, y, x + a, y + b], [0xa87838, x + a, y + b, x, y + b], [0xddb36a, x, y + b, x, y]].forEach(([c, x1, y1, x2, y2]) => g.fillStyle(c).fillTriangle(x1, y1, x2, y2, cx, cy));
      g.lineStyle(2, 0x7a5424, 0.6); for (let k = 0.25; k < 1; k += 0.25) g.strokeRect(cx - a * k / 2, cy - b * k / 2, a * k, b * k); break;
    case 'igloo': g.fillStyle(0xf4fbff).fillCircle(cx, cy, r).fillRoundedRect(cx - 28, y + b - 36, 56, 52, 18).lineStyle(3, 0x8fb8d6).strokeCircle(cx, cy, r).strokeCircle(cx, cy, r * 0.66).strokeCircle(cx, cy, r * 0.33);
      for (let k = 0; k < 8; k++) g.lineBetween(cx, cy, cx + Math.cos(k * 0.785) * r, cy + Math.sin(k * 0.785) * r); g.fillStyle(0x1d3557).fillEllipse(cx, y + b + 6, 30, 22); break;
    case 'snowman': g.fillStyle(0xffffff).fillCircle(cx, cy + 14, 30).fillCircle(cx, cy - 16, 21).fillStyle(0x14171f).fillCircle(cx - 7, cy - 21, 3).fillCircle(cx + 7, cy - 21, 3).fillRect(cx - 18, cy - 44, 36, 7).fillRect(cx - 11, cy - 62, 22, 20).fillStyle(0xf77f00).fillTriangle(cx, cy - 17, cx, cy - 9, cx + 22, cy - 12).fillStyle(0xd62828).fillRect(cx - 19, cy - 2, 38, 8); break;
    case 'temple': for (let k = 0; k < 4; k++) g.fillStyle([0x6b705c, 0x7f8570, 0x949a82, 0xaab096][k]).fillRect(x + k * 34, y + k * 30, a - k * 68, b - k * 60).lineStyle(2, 0x3a3f2e).strokeRect(x + k * 34, y + k * 30, a - k * 68, b - k * 60);
      g.fillStyle(0x6d5a3a).fillRect(cx - 20, cy, 40, b / 2); for (let s = cy + 8; s < y + b; s += 14) g.lineStyle(2, 0x2f2a1c).lineBetween(cx - 20, s, cx + 20, s);
      for (let k = 0; k < 14; k++) g.fillStyle(0x2d6a4f).fillCircle(x + (k * 97) % a, y + (k % 2 ? 6 : b - 6), 13).fillCircle(x + (k % 2 ? 4 : a - 4), y + (k * 67) % b, 11); break;
    case 'tank': g.fillStyle(0x23261c).fillRoundedRect(x, y, a, 40, 14).fillRoundedRect(x, y + b - 40, a, 40, 14); box(0x55652f, 22);
      g.lineStyle(3, 0x11130d); for (let k = 14; k < a; k += 20) g.lineBetween(x + k, y + 4, x + k, y + 36).lineBetween(x + k, y + b - 36, x + k, y + b - 4);
      g.fillStyle(0x6f8040).fillCircle(cx - 14, cy, 42).fillRect(cx, cy - 10, a / 2 + 46, 20).fillStyle(0x23261c).fillCircle(cx - 24, cy, 15); break;
    case 'heli': g.fillStyle(0x3a3f45).fillCircle(cx, cy, r + 20).lineStyle(6, 0xffd166).strokeCircle(cx, cy, r + 8);
      g.fillStyle(0x4d5d3a).fillEllipse(cx - 20, cy, a * 0.6, 74).fillRect(cx, cy - 9, a / 2, 18).fillRect(x + a - 14, cy - 30, 10, 60).fillStyle(0x8ecae6).fillEllipse(cx - 70, cy, 50, 46);
      g.lineStyle(9, 0x14171f, 0.85).lineBetween(cx - 116, cy - 90, cx + 76, cy + 90).lineBetween(cx - 116, cy + 90, cx + 76, cy - 90).fillStyle(0xadb5bd).fillCircle(cx - 20, cy, 13); break;
    case 'bus': g.fillStyle(0xb8860b).fillRoundedRect(x, y, a, b, 22).fillStyle(0x5a3d0a).fillRoundedRect(x + 14, y + 14, a - 28, b - 28, 12); for (let k = 34; k < a - 50; k += 48) g.fillStyle(k % 96 ? 0x1d1a18 : 0x6b8899).fillRect(x + k, y + 4, 32, 14).fillRect(x + k, y + b - 18, 32, 14);
      for (let k = 0; k < 9; k++) g.fillStyle(0x7a2e12, 0.85).fillCircle(x + 20 + (k * 83) % (a - 40), y + 20 + (k * 47) % (b - 40), 7 + k % 3 * 4); break;
    case 'chimney': g.fillStyle(0x9c4a2f).fillCircle(cx, cy, r).lineStyle(10, 0xe9e9ee).strokeCircle(cx, cy, r * 0.78).lineStyle(10, 0xc1121f).strokeCircle(cx, cy, r * 0.6).fillStyle(0x14171f).fillCircle(cx, cy, r * 0.42);
      for (let k = 0; k < 7; k++) g.fillStyle(0xcfd2d6, 0.55 - k * 0.06).fillCircle(cx + k * 34, cy - k * 30, 24 + k * 9); break;
    case 'water': box(theme === 'Desert' ? 0x2a9dbf : 0x1f7a8c); g.lineStyle(3, 0x8ecae6, 0.7); for (let i = 20; i < a - 30; i += 70) g.beginPath().arc(x + i + 20, y + 20 + i % 60, 18, 0.3, 2.8).strokePath(); break;
    case 'tree':
      if (theme === 'Snow') for (let i = 0; i < 3; i++) g.fillStyle([0x1b4332, 0x2d6a4f, 0xe8f4f8][i]).fillTriangle(cx - r * (1.4 - i * 0.4), cy + r - i * r * 0.55, cx + r * (1.4 - i * 0.4), cy + r - i * r * 0.55, cx, cy - r * (0.6 + i * 0.35));
      else if (theme === 'Desert') { g.fillStyle(0x8a5a32).fillRect(cx - 5, cy - 4, 10, r + 6); for (let i = 0; i < 6; i++) g.fillStyle(0x4f8a3c).fillEllipse(cx + Math.cos(i) * r * 0.8, cy + Math.sin(i) * r * 0.6, r * 1.3, 13); }
      else { for (let i = 0; i < 6; i++) g.fillStyle(i % 2 ? 0x2d6a4f : 0x40916c).fillCircle(cx + Math.cos(i * 1.05) * r * 0.6, cy + Math.sin(i * 1.05) * r * 0.6, r * 0.7); g.fillStyle(0x74c69d).fillCircle(cx - r * 0.25, cy - r * 0.3, r * 0.35); }
      break;
    case 'cactus': g.fillStyle(0x2d6a4f).fillRoundedRect(cx - 8, y + 2, 16, b - 4, 8).fillRoundedRect(x, cy - 10, a, 9, 4).fillRoundedRect(x, cy - 20, 9, 18, 4).fillRoundedRect(x + a - 9, cy - 22, 9, 20, 4); break;
    case 'rock': { const c = theme === 'Snow' ? 0x8d99ae : theme === 'Desert' ? 0xa9714b : 0x6b625a; g.fillStyle(c).fillRoundedRect(x, y, a, b, r * 0.8).fillStyle(0xffffff, theme === 'Snow' ? 0.85 : 0.2).fillEllipse(cx - a * 0.12, cy - b * 0.18, a * 0.55, b * 0.4).lineStyle(3, 0x2b2420).strokeRoundedRect(x, y, a, b, r * 0.8); break; }
    case 'tent': box(0x5f6f3a); g.fillStyle(0x7b8c4c).fillTriangle(x, y, cx, cy, x, y + b).fillTriangle(x + a, y, cx, cy, x + a, y + b).lineStyle(4, 0x2f3a1c).lineBetween(x, cy, x + a, cy); break;
    case 'container': { box([0xb23a48, 0x2a6f97, 0xc77f2b][Math.floor((x + y) / 40) % 3]); g.lineStyle(3, 0x000000, 0.35); for (let i = 12; i < a; i += 16) g.lineBetween(x + i, y + 3, x + i, y + b - 3); g.lineStyle(3, 0x14171f).strokeRect(x, y, a, b); break; }
    case 'sandbag': for (let i = 0; i < a; i += 27) g.fillStyle(0xc2a878).fillEllipse(x + i + 15, cy - 6, 32, 20).fillStyle(0xa8905f).fillEllipse(x + i + 26, cy + 8, 32, 20); break;
    case 'console': box(0x14213d); box(0x0b132b, 6); for (let i = 12; i < a - 14; i += 18) g.fillStyle([0x4cf3ff, 0x80ffdb, 0xff5d8f][i % 3]).fillRect(x + i, y + 12, 11, b - 30); g.lineStyle(3, 0x4cc9f0).strokeRect(x, y, a, b); break;
    case 'reactor': g.fillStyle(0x23395d).fillCircle(cx, cy, r).fillStyle(0x0b132b).fillCircle(cx, cy, r * 0.75).fillStyle(0x4cf3ff, 0.35).fillCircle(cx, cy, r * 0.55).fillStyle(0xdffcff).fillCircle(cx, cy, r * 0.22).lineStyle(8, 0x4cf3ff).strokeCircle(cx, cy, r * 0.88); break;
    case 'silo': g.fillStyle(0x8d99a5).fillCircle(cx, cy, r).fillStyle(0xbfc7d0).fillCircle(cx - 8, cy - 8, r * 0.6).lineStyle(5, 0x495057).strokeCircle(cx, cy, r).lineBetween(cx - r, cy, cx + r, cy); break;
    case 'machine': box(0x4a4e57); g.fillStyle(0x23262d).fillRect(x + 8, y + b / 2 - 12, a - 16, 24); for (let i = 16; i < a - 24; i += 30) g.fillStyle(0xffb703).fillTriangle(x + i, cy - 8, x + i + 14, cy, x + i, cy + 8); g.fillStyle(0xadb5bd).fillCircle(x + 22, y + 18, 11).fillCircle(x + a - 22, y + 18, 11); break;
    default: // buildings dressed for their theme
      box(wall);
      for (let row = 8; row < b - 4; row += 14) { g.lineStyle(1, 0x000000, 0.22).lineBetween(x, y + row, x + a, y + row); for (let col = (row % 28); col < a; col += 30) g.lineBetween(x + col, y + row, x + col, y + Math.min(b, row + 14)); }
      if (theme === 'Sci-fi facility') { g.lineStyle(10, 0x4cf3ff, 0.18).strokeRect(x + 6, y + 6, a - 12, b - 12).lineStyle(3, 0x9ff8ff).strokeRect(x + 6, y + 6, a - 12, b - 12); break; }
      if (Math.min(a, b) < 60) { if (theme === 'Abandoned city') for (let i = 0; i < Math.max(a, b); i += 34) g.fillStyle(0x3d3733).fillCircle(x + (a > b ? i + 10 : 12), y + (a > b ? 12 : i + 10), 9); break; }
      box(roof, 10);
      if (theme === 'Snow') g.fillStyle(0xffffff).fillRect(x + 4, y + 4, a - 8, b / 2 - 6).fillStyle(0x6b3f2a).fillRect(x + a - 44, y + 12, 22, 22);
      else if (theme === 'Desert') g.fillStyle(0xd9a066).fillCircle(cx, cy, r * 0.55).fillStyle(0xf2c48d).fillCircle(cx - 6, cy - 6, r * 0.25);
      else if (theme === 'Abandoned city') g.fillStyle(0x1d1a18).fillTriangle(cx - 34, cy - 10, cx + 8, cy - 34, cx + 30, cy + 22);
      else g.fillStyle(0xadb5bd).fillRect(x + 22, y + 22, 34, 24);
  }
  if (!['water', 'tree', 'rock', 'cactus', 'silo', 'reactor', 'sandbag', 'pyramid', 'igloo', 'snowman', 'tank', 'heli', 'temple', 'bus', 'chimney'].includes(w.kind)) // lit and shaded edges
    g.fillStyle(0xffffff, 0.28).fillRect(x, y, a, 4).fillRect(x, y, 4, b).fillStyle(0x000000, 0.35).fillRect(x, y + b - 5, a, 5).fillRect(x + a - 5, y, 5, b);
  if (theme !== 'City' && !['water', 'sandbag', 'cactus', 'tree', 'reactor'].includes(w.kind)) { // surface wear and a soft sheen
    for (let i = 0; i < a * b / 700; i++) g.fillStyle(i % 2 ? 0xffffff : 0x000000, 0.09).fillRect(x + 6 + (i * 53 + i * i) % Math.max(1, a - 14), y + 6 + (i * 31) % Math.max(1, b - 14), 2 + i % 5, 2 + i % 3);
    g.fillStyle(0xffffff, 0.08).fillTriangle(x, y, x + a * 0.7, y, x, y + b * 0.7);
  }
}
