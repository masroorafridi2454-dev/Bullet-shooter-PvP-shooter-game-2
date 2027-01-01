// Store and menu fighters: side-on, cel-shaded, with armour, capes and weapons. Matches are unaffected.
import Phaser from 'phaser';
import { OUTFITS } from '../config/skins';
// skin, hair, hair style, coat, legs, accent, headgear, weapon, cape
const LOOKS = [
  ['#e8b08a', '#6e3326', 'tail', '#e9ecf2', '#7a2a35', '#d9364a', '', 'pistol', '#b32638'], ['#d99a6c', '#e6a31e', 'spiky', '#2f4752', '#1f2933', '#ffc93c', 'mask', 'daggers', ''],
  ['#a86b46', '#2b1d16', 'short', '#63743c', '#3b4427', '#c9a24a', '', 'gauntlets', ''], ['#efd9cf', '#3a2861', 'tail', '#2b2145', '#191528', '#8a5cd6', 'hood', 'daggers', '#2b2145'],
  ['#c98c62', '#1f5f37', 'tail', '#1f6b54', '#2c3b35', '#7fe0b0', 'mask', 'rifle', ''], ['#b5764e', '#b4531b', 'short', '#c0621f', '#4a3226', '#ffc93c', '', 'launcher', ''],
  ['#d8804e', '#f4f5f9', 'long', '#f7f7fb', '#d5d8e4', '#aeb6d0', 'hat', 'staff', '#e4e7f2'], ['#f6ece8', '#14121c', 'spiky', '#1f1f29', '#17171e', '#3d9a3d', '', 'blade', ''],
  ['#e8b08a', '#e39a22', 'tail', '#3f7096', '#2a3a4c', '#f0a92a', 'goggles', 'wrench', ''], ['#c98c62', '#7a1414', 'spiky', '#4a1013', '#26262b', '#e8590c', 'crown', 'sword', '#8f1420'],
  ['#dbe4f6', '#a9d0f4', 'long', '#d9e6fb', '#2c4a70', '#4cc9f0', 'helm', 'sword', '#1f46a8'],
];
export const faceKey = (i: number, outfit = 0) => outfit ? `face-${i}-${outfit}` : `face-${i}`;
const tone = (hex: string, k: number) => '#' + [1, 3, 5].map(n => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(n, n + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
export function paintFace(scene: Phaser.Scene, i: number, t: number, outfit = 0) {
  const [skin, hair, style, baseCoat, baseLegs, baseAccent, gear, weapon, baseCape] = LOOKS[i], wear = OUTFITS[outfit];
  const coat = wear.coat || baseCoat, legs = wear.legs || baseLegs, accent = wear.accent || baseAccent, cape = baseCape && (wear.coat || baseCape);
  const key = faceKey(i, outfit);
  const tex = (scene.textures.exists(key) ? scene.textures.get(key) : scene.textures.createCanvas(key, 400, 600)!) as Phaser.Textures.CanvasTexture;
  const x = tex.context;
  x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 200, 300); x.lineJoin = x.lineCap = 'round';
  const bob = Math.sin(t * 2.4) * 2.2, sway = Math.sin(t * 1.7), flap = Math.sin(t * 3.1);
  const cycle = t % 5, e = cycle > 3.4 ? Math.sin((cycle - 3.4) / 1.6 * Math.PI) ** 2 : 0; // eased weapon flourish
  const poly = (q: number[], fill: string) => { x.beginPath(); x.moveTo(q[0], q[1]); for (let k = 2; k < q.length; k += 2) x.lineTo(q[k], q[k + 1]); x.closePath();
    const xs = q.filter((_, k) => !(k % 2)), ys = q.filter((_, k) => k % 2), shade = x.createLinearGradient(Math.min(...xs), Math.max(...ys), Math.max(...xs), Math.min(...ys));
    shade.addColorStop(0, tone(fill, 0.72)); shade.addColorStop(0.55, fill); shade.addColorStop(1, tone(fill, 1.18)); x.fillStyle = shade; x.fill(); x.lineWidth = 2.6; x.strokeStyle = '#14101f'; x.stroke(); };
  const line = (q: number[], c: string, w: number) => { x.beginPath(); x.moveTo(q[0], q[1]); for (let k = 2; k < q.length; k += 2) x.lineTo(q[k], q[k + 1]); x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
  /** A muscle or armour segment: base colour, lit edge and shaded edge. */
  const limb = (ax: number, ay: number, bx: number, by: number, wa: number, wb: number, c: string) => {
    const l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l, ny = (bx - ax) / l, mx = (ax + bx) / 2, my = (ay + by) / 2, wm = Math.max(wa, wb) * 1.18;
    poly([ax + nx * wa, ay + ny * wa, mx + nx * wm, my + ny * wm, bx + nx * wb, by + ny * wb, bx - nx * wb, by - ny * wb, mx - nx * wm * 0.86, my - ny * wm * 0.86, ax - nx * wa, ay - ny * wa], c);
    const s = nx > 0 ? -1 : 1;
    line([ax + nx * wa * 0.45 * s, ay + ny * wa * 0.45 * s, mx + nx * wm * 0.5 * s, my + ny * wm * 0.5 * s, bx + nx * wb * 0.45 * s, by + ny * wb * 0.45 * s], tone(c, 1.35), 3.2);
    line([ax - nx * wa * 0.55 * s, ay - ny * wa * 0.55 * s, mx - nx * wm * 0.55 * s, my - ny * wm * 0.55 * s, bx - nx * wb * 0.55 * s, by - ny * wb * 0.55 * s], tone(c, 0.65), 4);
  };
  const glow = x.createRadialGradient(100, 284, 4, 100, 284, 66); glow.addColorStop(0, 'rgba(0,0,0,.55)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = glow; x.fillRect(30, 262, 140, 36);
  const hip = 92 + sway * 2, hy = 184 + bob, cx = 100 + sway * 2.5, cy = 120 + bob * 1.4;
  const edge = 30 - flap * 9; // trailing edge of anything that hangs behind
  if (cape) { // layered cloth: lining, outer panel, folds, gold hem and a clasp
    poly([cx - 6, cy - 16, cx - 34, cy + 22, edge - 6, 238 + flap * 5, 54, 256 - flap * 3, 80, 238, cx + 2, hy], tone(cape, 0.55));
    poly([cx - 8, cy - 18, cx - 42, cy + 24, edge, 232 + flap * 4, 44 - flap * 6, 222, 54 - flap * 4, 244, 68 - flap * 3, 232, 76, 250 + flap * 2, cx - 10, hy - 10], cape);
    for (const [fx0, sx0] of [[edge + 10, 24], [50 - flap * 4, 14], [66 - flap * 3, 4]]) { line([cx - 12 - sx0, cy + 8, (cx - 30 + fx0) / 2, 176, fx0, 226], tone(cape, 0.55), 6); line([cx - 7 - sx0, cy + 10, (cx - 22 + fx0) / 2, 178, fx0 + 8, 224], tone(cape, 1.35), 2.5); }
    line([edge, 230 + flap * 4, 44 - flap * 6, 220, 54 - flap * 4, 242, 68 - flap * 3, 230, 76, 248 + flap * 2], '#f2c14e', 3);
  } else if (weapon !== 'staff') { // a backpack with flap, straps and bedroll, plus a sheathed blade
    line([cx - 44, cy + 62, cx - 8, cy - 26], '#14101f', 11); line([cx - 43, cy + 61, cx - 9, cy - 25], '#6b4a2f', 6); poly([cx - 14, cy - 34, cx - 2, cy - 42, cx + 2, cy - 32, cx - 10, cy - 24], accent);
    poly([cx - 20, cy - 8, cx - 44, cy - 2, cx - 48, cy + 40, cx - 34, cy + 50, cx - 16, cy + 44], tone(legs, 1.3));
    poly([cx - 21, cy - 10, cx - 45, cy - 4, cx - 46, cy + 12, cx - 19, cy + 10], tone(accent, 0.85));
    poly([cx - 46, cy - 14, cx - 22, cy - 20, cx - 18, cy - 8, cx - 44, cy - 2], tone(coat, 1.2));
    for (const k of [-38, -27]) line([cx + k, cy - 16, cx + k + 2, cy + 46], '#2a2233', 4);
  }
  // back leg and arm, darker
  limb(hip - 6, hy, 72, 232 + bob * 0.4, 14, 10, tone(legs, 0.75)); limb(72, 232 + bob * 0.4, 56, 270, 10, 7, tone(legs, 0.75)); poly([46, 266, 66, 266, 72, 282, 44, 282], '#2a2233');
  limb(cx - 10, cy - 4, cx - 22, cy + 30, 11, 8, tone(coat, 0.7)); limb(cx - 22, cy + 30, cx + 6, cy + 42 - e * 6, 8, 6, tone(skin, 0.75));
  limb(cx - 18, cy + 30, cx - 4, cy + 37 - e * 4, 9, 8, tone(accent, 0.7)); // rear bracer and fist
  poly([cx + 2, cy + 34 - e * 6, cx + 13, cy + 37 - e * 6, cx + 12, cy + 49 - e * 6, cx + 1, cy + 48 - e * 6], tone(skin, 0.75));
  poly([cx - 26, cy - 12, cx - 12, cy - 22, cx + 2, cy - 12, cx - 6, cy + 2, cx - 24, cy + 4], tone(accent, 0.65)); // rear shoulder plate
  limb(70, 236 + bob * 0.4, 58, 264, 9.5, 8, tone(accent, 0.6)); // rear shin guard
  if (weapon === 'daggers') poly([cx + 4, cy + 40, cx - 2, cy + 44, cx - 34, cy + 66, cx - 6, cy + 36], '#c9d2e0');
  // front leg, bent in a fighting stance
  limb(hip + 8, hy, 124, 228 + bob * 0.4, 15, 11, legs); limb(124, 228 + bob * 0.4, 130, 270, 11, 8, legs);
  poly([120, 262, 140, 262, 156, 276, 156, 282, 120, 282], '#332a40'); poly([116, 222 + bob * 0.4, 132, 222 + bob * 0.4, 130, 236, 120, 236], accent);
  // torso
  poly([cx - 22, cy - 18, cx + 8, cy - 22, cx + 24, cy - 6, cx + 18, cy + 30, hip + 16, hy + 4, hip - 14, hy + 4, cx - 18, cy + 30], coat);
  poly([cx - 22, cy - 18, cx - 10, cy - 8, cx - 8, cy + 46, hip - 14, hy + 4, cx - 18, cy + 30], tone(coat, 0.7));
  poly([cx + 2, cy - 14, cx + 22, cy - 6, cx + 15, cy + 14, cx - 2, cy + 8], tone(coat, 1.18));
  for (const k of [22, 33]) line([cx - 2, cy + k, cx + 15, cy + k - 2], tone(coat, 0.6), 3);
  poly([hip - 15, hy - 8, hip + 18, hy - 10, hip + 18, hy + 3, hip - 15, hy + 5], accent); poly([hip + 2, hy - 8, hip + 12, hy - 9, hip + 12, hy + 2, hip + 2, hy + 3], '#f2d27a');
  if (i === 7) for (const k of [-2, 16]) poly([cx - 6, cy + k, cx + 17, cy + k - 3, cx + 17, cy + k + 7, cx - 6, cy + k + 10], '#c9c9d0');
  line([cx - 21, cy - 14, cx - 17, cy + 30, hip - 12, hy], 'rgba(160,205,255,.75)', 2.4); // cool rim light down the back
  // head in profile
  const fx = cx + 8 + sway, fy = cy - 46;
  const back = () => { if (style === 'long') poly([fx - 4, fy - 20, fx - 30, fy + 6, fx - 40 - flap * 5, fy + 66, fx - 20, fy + 50, fx - 10, fy + 70 + flap * 3, fx - 6, fy + 8], hair); if (style === 'tail') poly([fx - 16, fy - 16, fx - 44 - flap * 6, fy - 4, fx - 52 - flap * 8, fy + 34, fx - 34 - flap * 4, fy + 14, fx - 20, fy + 6], hair); };
  back();
  if (style === 'long' || style === 'tail') for (const k of [0, 9, 18]) line([fx - 12 - k / 2, fy - 8 + k / 3, fx - 30 - k / 3 - flap * 4, fy + 6 + k, fx - 30 - flap * 5 + k / 3, fy + (style === 'long' ? 52 : 24) + k / 4], tone(hair === '#14121c' ? '#4a4a70' : hair, 1.3), 2);
  limb(cx + 2, cy - 18, fx - 2, fy + 16, 9, 8, skin);
  poly([fx - 18, fy - 14, fx - 4, fy - 24, fx + 14, fy - 20, fx + 19, fy - 6, fx + 27, fy + 3, fx + 18, fy + 7, fx + 17, fy + 17, fx + 4, fy + 23, fx - 12, fy + 14], skin);
  poly([fx - 18, fy - 14, fx - 6, fy - 4, fx - 4, fy + 20, fx - 12, fy + 14], tone(skin, 0.75));
  poly([fx + 5, fy - 7, fx + 16, fy - 6, fx + 14, fy, fx + 6, fy - 1], t % 3.6 < 0.14 ? skin : '#ffffff'); if (t % 3.6 >= 0.14) { x.fillStyle = gear === 'mask' ? accent : '#1d1630'; x.fillRect(fx + 10, fy - 6, 4.5, 5); }
  line([fx + 3, fy - 12, fx + 18, fy - 9], tone(hair, 0.55), 3.4); line([fx + 11, fy + 12, fx + 18, fy + 11], '#7a3238', 2.4);
  if (gear === 'mask') poly([fx - 10, fy + 2, fx + 25, fy + 3, fx + 17, fy + 18, fx + 3, fy + 24, fx - 10, fy + 13], '#1e1a2b');
  poly(style === 'spiky' ? [fx - 22, fy + 6, fx - 36, fy - 6, fx - 20, fy - 12, fx - 30, fy - 30, fx - 8, fy - 24, fx - 4, fy - 42, fx + 6, fy - 26, fx + 24, fy - 34, fx + 18, fy - 18, fx + 30, fy - 10, fx + 14, fy - 13, fx + 2, fy - 10, fx - 8, fy + 4] : [fx - 20, fy + 8, fx - 24, fy - 12, fx - 10, fy - 27, fx + 10, fy - 27, fx + 23, fy - 12, fx + 6, fy - 14, fx - 4, fy - 6, fx - 9, fy + 10], hair);
  line([fx - 12, fy - 19, fx + 6, fy - 23], tone(hair === '#14121c' ? '#4a4a70' : hair, 1.35), 3);
  if (gear === 'hood') poly([fx - 28, fy + 18, fx - 30, fy - 18, fx - 6, fy - 36, fx + 22, fy - 24, fx + 26, fy - 8, fx + 6, fy - 16, fx - 8, fy - 2, fx - 6, fy + 22], coat);
  if (gear === 'crown') poly([fx - 16, fy - 24, fx - 18, fy - 44, fx - 7, fy - 33, fx, fy - 48, fx + 7, fy - 33, fx + 18, fy - 43, fx + 15, fy - 23], '#ffc93c');
  if (gear === 'helm') { poly([fx - 22, fy + 8, fx - 22, fy - 18, fx - 4, fy - 31, fx + 18, fy - 22, fx + 24, fy - 6, fx + 6, fy - 9, fx, fy + 10], '#e3e8f2'); poly([fx - 6, fy - 30, fx - 36, fy - 46 + flap * 4, fx - 22, fy - 22], cape || accent); }
  if (gear === 'goggles') { line([fx - 18, fy - 14, fx + 19, fy - 17], '#4a3524', 6); poly([fx + 4, fy - 23, fx + 19, fy - 23, fx + 19, fy - 13, fx + 4, fy - 13], '#8ee3ff'); }
  if (gear === 'hat') { poly([fx - 34, fy - 16, fx - 8, fy - 24, fx + 32, fy - 20, fx + 34, fy - 12, fx - 6, fy - 13, fx - 32, fy - 8], '#ffffff'); poly([fx - 17, fy - 22, fx - 12, fy - 42, fx + 13, fy - 42, fx + 18, fy - 22], '#ffffff'); for (let k = 0; k < 4; k++) poly([fx - 16 + k * 9, fy - 27, fx - 10 + k * 9, fy - 31, fx - 7 + k * 9, fy - 24, fx - 13 + k * 9, fy - 21], '#cfd4e6'); }
  // weapon and front arm; the flourish swings both together
  const ex = cx + 24, ey = cy + 24 - e * 16, hx = cx + 52 - e * 6, hhy = cy + 20 - e * 42;
  x.save(); x.translate(hx, hhy); x.rotate(-e * 0.9 + sway * 0.04);
  if (weapon === 'sword') { const gold = gear === 'crown'; poly([4, -9, 52, -64, 62, -68, 58, -56, 14, 1], gold ? '#ffe566' : '#dfe8fa'); line([12, -10, 54, -60], gold ? '#fff7b0' : '#4c7dff', 3); poly([-8, -16, 22, 10, 16, 14, -12, -10], gold ? '#c9922a' : '#2f55b8'); line([-2, 3, -16, 18], '#4a3524', 8); }
  else if (weapon === 'staff') { line([-36, 62, 26, -46], '#14101f', 10); line([-36, 62, 26, -46], '#f2f2fa', 5); poly([20, -44, 4, -62, 18, -58, 16, -76, 30, -60], '#ffffff'); poly([22, -64, 36, -70, 46, -60, 42, -46, 28, -44, 20, -52], '#dfe3f4'); poly([44, -46, 62, -40, 46, -36, 54, -24, 38, -36], '#ffffff'); }
  else if (weapon === 'blade') { poly([-6, -6, 44, -30, 66, -38, 50, -20, 2, 8], '#d4e157'); line([4, -2, 52, -28], '#ffffff', 2); poly([-16, 2, 0, -8, 6, 6, -10, 14], '#3d9a3d'); }
  else if (weapon === 'daggers') { poly([2, -6, 40, -36, 46, -34, 14, 4], '#dfe8fa'); poly([-6, -8, 10, 10, 4, 14, -12, -4], accent); }
  else if (weapon === 'gauntlets') { poly([-14, -14, 8, -18, 20, -4, 14, 14, -8, 14], accent); poly([8, -18, 20, -4, 14, 14, 6, 4], tone(accent, 0.7)); }
  else if (weapon === 'wrench') { line([-10, 16, 26, -28], '#14101f', 13); line([-10, 16, 26, -28], '#aab4c4', 7); poly([18, -34, 28, -48, 36, -44, 30, -36, 40, -30, 44, -38, 46, -24, 32, -18], '#aab4c4'); }
  else if (weapon === 'launcher') { poly([-24, -16, 40, -20, 40, 0, -24, 4], '#5b6b3a'); poly([38, -24, 52, -24, 52, 4, 38, 4], '#2d3320'); poly([-12, 2, 0, 2, -4, 20, -14, 18], '#2d3320'); line([-20, -10, 34, -13], accent, 4); }
  else { const long = weapon === 'rifle'; poly([-10, -10, long ? 44 : 22, -12, long ? 44 : 22, 0, 6, 1, 2, 16, -8, 15, -6, 0], '#39404f'); if (long) { poly([42, -10, 64, -9, 64, -4, 42, -3], '#7b8698'); poly([6, -20, 26, -21, 26, -13, 6, -12], '#1c2230'); } line([-6, -6, 18, -8], accent, 2.6); }
  x.restore();
  limb(cx + 8, cy - 10, ex, ey, 14, 9, coat); limb(ex, ey, hx - 3, hhy + 2, 10, 7, skin);
  poly([cx - 4, cy - 24, cx + 18, cy - 22, cx + 26, cy - 6, cx + 10, cy + 2, cx - 4, cy - 8], accent); line([cx + 2, cy - 19, cx + 17, cy - 17], tone(accent, 1.4), 3);
  limb(ex + (hx - ex) * 0.45, ey + (hhy - ey) * 0.45, ex + (hx - ex) * 0.8, ey + (hhy - ey) * 0.8, 9, 8.5, accent);
  poly([hx - 8, hhy - 6, hx + 4, hhy - 8, hx + 9, hhy + 1, hx + 3, hhy + 9, hx - 7, hhy + 6], skin);
  tex.refresh();
}
export const makePortraits = (scene: Phaser.Scene) => LOOKS.forEach((_, i) => { if (!scene.textures.exists(faceKey(i))) paintFace(scene, i, 1); });
