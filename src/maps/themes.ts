// Hand-built layouts, one per environment. Rows 0-4 and the last 6 stay clear for spawns.
import type { Kind } from './levels';
export type Add = (x: number, y: number, w: number, h: number, kind?: Kind) => void;
export function layout(name: string, cols: number, rows: number, add: Add) {
  let seed = name.length * 977;
  const rnd = (n: number) => { seed = (seed * 9301 + 49297) % 233280; return Math.floor(seed / 233280 * n); };
  const W = cols, H = rows;
  const spots = [[16, 12], [W - 28, 12], [16, H - 24], [W - 28, H - 24], [W / 2 - 24, 14], [W / 2 + 18, H - 22]];
  const MARKS: Record<string, [Kind, number, number][]> = {
    Desert: [['pyramid', 9, 9]], Snow: [['igloo', 6, 5], ['snowman', 2, 2]], Jungle: [['temple', 9, 8]], 'Abandoned city': [['bus', 9, 3]],
    'Military base': [['tank', 6, 4], ['heli', 7, 6]], 'Factory (large)': [['chimney', 5, 5]],
  };
  const taken: number[][] = [];
  const marks = MARKS[name];
  if (marks) spots.forEach(([sx, sy], i) => {
    const [kind, w, h] = marks[i % marks.length], x = Math.floor(name === 'Military base' ? [44, 70, 56, 56, 44, 70][i] : sx), y = Math.floor(name === 'Military base' ? [24, 44, 9, 56, 46, 22][i] : sy);
    add(x, y, w, h, kind); taken.push([x - 1, y - 1, w + 2, h + 2]);
  });
  /** One thing per cell, with a gap round it, so paths always stay open. */
  const scatter = (step: number, draw: (x: number, y: number, i: number) => void) => {
    let i = 0;
    for (let y = 6; y < rows - 6 - step; y += step) for (let x = 2; x < cols - step; x += step) {
      const roll = rnd(100) + 0 * i++;
      if (!taken.some(([tx, ty, tw, th]) => x < tx + tw && x + step > tx && y < ty + th && y + step > ty)) draw(x, y, roll);
    }
  };
  const house = (x: number, y: number, w: number, h: number) => { // walled ring with two doorways
    add(x, y, w, 1); add(x, y + h - 1, Math.floor(w / 2) - 1, 1); add(x + Math.floor(w / 2) + 2, y + h - 1, w - Math.floor(w / 2) - 2, 1);
    add(x, y, 1, Math.floor(h / 2)); add(x, y + Math.floor(h / 2) + 3, 1, Math.max(1, h - Math.floor(h / 2) - 3)); add(x + w - 1, y, 1, h);
  };
  const mx = Math.floor(cols / 2), my = Math.floor(rows / 2);
  const clear = (x: number, y: number, r: number) => Math.abs(x - mx) > r || Math.abs(y - my) > r;
  if (name === 'Desert') { // mud village around an oasis
    add(mx - 7, my - 4, 14, 8, 'water');
    scatter(12, (x, y, i) => { if (!clear(x + 4, y + 4, 12)) return; if (i < 35) house(x, y, 8, 7); else if (i < 60) add(x + 1, y + 2, 5 + i % 3, 4, 'rock'); else if (i < 90) { add(x + 2, y + 2, 1, 1, 'cactus'); add(x + 7, y + 6, 1, 1, 'cactus'); } });
    for (const dx of [-10, 9]) for (const dy of [-6, 5]) add(mx + dx, my + dy, 2, 2, 'tree');
  } else if (name === 'Snow') { // cabins and pine woods round a frozen lake
    scatter(9, (x, y, i) => { if (!clear(x + 3, y + 3, 14)) return; if (i < 22) add(x + 1, y + 1, 6, 4); else if (i < 70) { add(x, y + 1, 2, 2, 'tree'); add(x + 3, y + 3, 2, 2, 'tree'); add(x + 5, y, 2, 2, 'tree'); } else add(x + 2, y + 2, 3, 3, 'rock'); });
    for (let k = 0; k < 6; k++) add(mx - 9 + rnd(18), my - 6 + rnd(12), 1, 1, 'rock');
  } else if (name === 'Military base') { // fenced compounds, tents, containers, sandbags
    for (const x of [8, cols - 36]) for (const y of [10, rows - 30]) { house(x, y, 28, 18);
      for (let k = 0; k < 3; k++) add(x + 3 + k * 8, y + 4, 5, 3, 'tent'); add(x + 5, y + 11, 6, 2, 'container'); add(x + 16, y + 11, 6, 2, 'container'); }
    for (let x = 44; x < cols - 48; x += 9) for (const y of [14, my, rows - 18]) add(x, y + (x % 2), 4, 1, 'sandbag');
    for (let y = 8; y < rows - 12; y += 11) add(mx - 1, y, 2, 4, 'container');
    for (const x of [22, cols - 24]) add(x, my - 2, 2, 5, 'container');
  } else if (name === 'Jungle') { // a river with bridges, thick trees and old ruins
    for (let x = 0; x < cols; x += 4) if (![16, 17, 40, 41, 60, 76, 77, 100, 101].includes(Math.floor(x))) if (x % 28 > 7) add(x, my - 2 + Math.round(Math.sin(x / 11) * 4), 4, 4, 'water');
    scatter(7, (x, y, i) => { if (Math.abs(y - my) < 9) return; if (i < 62) { add(x + 1, y + 1, 2, 2, 'tree'); if (i < 30) add(x + 3, y + 3, 2, 2, 'tree'); } else if (i < 72) { add(x + 1, y + 1, 4, 1, 'rock'); add(x + 1, y + 2, 1, 3, 'rock'); } });
  } else if (name === 'Sci-fi facility') { // rooms and corridors round a reactor
    for (let x = 4; x < cols - 20; x += 24) for (let y = 7; y < rows - 20; y += 20) { if (!clear(x + 8, y + 7, 14)) continue; house(x, y, 17, 14); add(x + 4, y + 4, 3, 2, 'console'); add(x + 10, y + 8, 3, 2, 'console'); }
    add(mx - 4, my - 4, 8, 8, 'reactor');
    for (const [dx, dy] of [[-12, -10], [11, -10], [-12, 9], [11, 9]]) add(mx + dx, my + dy, 2, 2, 'console');
    for (const x of [30, cols - 33]) add(x, my, 3, 1, 'door');
  } else if (name === 'Abandoned city') { // broken shells, rubble and wrecks
    scatter(10, (x, y, i) => { if (i < 45) { add(x, y, 3 + i % 4, 1); add(x, y + 1, 1, 2 + i % 4); add(x + 6, y + 4, 1, 3); add(x + 3, y + 6, 4, 1); } else if (i < 68) add(x + 1, y + 2, 2, 1, 'car'); else if (i < 82) { add(x + 2, y + 2, 2, 2, 'rock'); add(x + 4, y + 3, 1, 1, 'rock'); } else add(x + 2, y + 2, 6, 5); });
  } else { // Factory: machine halls, silos and container yards
    for (let y = 10; y < rows / 2 - 6; y += 9) for (let x = 6; x < mx - 12; x += 16) { add(x, y, 11, 3, 'machine'); add(mx + x, rows - 8 - y, 11, 3, 'machine'); }
    for (let x = mx + 8; x < cols - 8; x += 11) for (let y = 10; y < my - 8; y += 11) add(x, y, 5, 5, 'silo');
    for (let x = 8; x < mx - 10; x += 10) for (let y = my + 8; y < rows - 12; y += 9) add(x + (y % 3), y, 6, 3, 'container');
    for (let x = 10; x < cols - 14; x += 18) add(x, my - 1, 10, 2, 'machine');
  }
  scatter(14, (x, y, i) => { if (i < 30) add(x + 9, y + 9, 1, 1, 'crate'); else if (i < 40) add(x + 9, y + 9, 1, 1, 'barrel'); });
}
