// Original top-down fighters painted on canvas at start-up. All face right.
import Phaser from 'phaser';
import { OUTFITS, FINISHES } from '../config/skins';
import { paintGun } from './gun-art';
import { GUNS as LIST } from '../config/rules';
const LOOKS = [ // vest, sleeve, headgear
  ['#e8e8e8', '#b23a48', '#6b3f2a'], ['#f2b632', '#37474f', '#2b2b2b'], ['#56663b', '#3f4a2c', '#7a8450'],
  ['#2d2440', '#1c1628', '#4b3a70'], ['#3d6b4f', '#6d5c41', '#2f8f4e'], ['#d2691e', '#4a3b32', '#3a3f45'],
  ['#f4f4f4', '#e8855a', '#f4f4f4'], ['#1b1b1f', '#26262c', '#08080c'],
  ['#4d7ea8', '#2f4858', '#f6ae2d'], ['#8a1c1c', '#3b0d0d', '#1a1a1a'], ['#bde0fe', '#457b9d', '#e8f4ff'],
];
const key = (base: string, skin: number) => skin ? `${base}-${skin}` : base;
/** Paints the gun in the chosen finish on first use and returns its texture key. */
export function gunKey(scene: Phaser.Scene, w: number, finish = 0) {
  const id = key(`gun-${w}`, finish);
  if (scene.textures.exists(id)) return id;
  const tex = scene.textures.createCanvas(id, 320, 320)!, x = tex.context;
  x.scale(2, 2); x.translate(82, 74);
  paintGun(x, LIST[w].base, w < 8 ? 0 : (w - 8) % 6 + 1);
  if (finish) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.6; x.fillStyle = FINISHES[finish].tint; x.fillRect(0, 0, 320, 320); }
  tex.refresh();
  return id;
}
/** The top-down fighter in the chosen outfit, painted on first use. */
export function fighterKey(scene: Phaser.Scene, c: number, outfit = 0) {
    const id = key(`man-${c}`, outfit);
    if (scene.textures.exists(id)) return id;
    const [baseVest, baseSleeve, head] = LOOKS[c], vest = OUTFITS[outfit].coat || baseVest, sleeve = OUTFITS[outfit].legs || baseSleeve;
    const tex = scene.textures.createCanvas(id, 288, 288)!, x = tex.context, skin = c === 6 ? '#e8855a' : c === 7 ? '#f6efe9' : '#d9a074';
    x.scale(2, 2); x.translate(72, 72); x.lineJoin = x.lineCap = 'round';
    const paint = (fill: string) => { x.fillStyle = fill; x.fill(); x.lineWidth = 3; x.strokeStyle = '#15120f'; x.stroke(); };
    const oval = (cx: number, cy: number, rx: number, ry: number, fill: string) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); paint(fill); };
    const box = (bx: number, by: number, bw: number, bh: number, fill: string) => { x.beginPath(); x.roundRect(bx, by, bw, bh, 4); paint(fill); };
    const arm = (points: number[]) => {
      for (const [width, color] of [[17, '#15120f'], [12, sleeve]] as const) {
        x.beginPath(); x.moveTo(points[0], points[1]); x.lineTo(points[2], points[3]); x.lineTo(points[4], points[5]);
        x.lineWidth = width; x.strokeStyle = color; x.stroke();
      }
    };
    x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 8; x.shadowOffsetX = x.shadowOffsetY = 5;
    oval(-4, 0, 21, 33, vest); x.shadowColor = 'transparent';
    box(-31, -16, 16, 32, '#4a4033'); // backpack
    box(-10, -24, 9, 48, '#2b2a26'); // webbing
    arm([-4, -29, 14, -27, 34, -2]); arm([-4, 29, 12, 26, 18, 9]);
    oval(20, 8, 6, 6, skin); oval(36, 3, 6, 6, skin);
    oval(-1, 0, 17, 17, skin); oval(-4, 0, 16, 17, head);
    oval(-7, -6, 6, 4, 'rgba(255,255,255,.25)');
    if (c === 6) { // Pearl: white hair locks and a wide hat ringed with roses
      oval(-6, -19, 12, 5, '#eef0f4'); oval(-6, 19, 12, 5, '#eef0f4'); oval(-4, 0, 22, 22, '#ffffff');
      for (let i = 0; i < 9; i++) oval(-4 + Math.cos(i * 0.7) * 16, Math.sin(i * 0.7) * 16, 5, 5, '#c9ccd6');
    }
    if (c === 7) { // Raven: spiky black hair and a striped shirt
      for (const [bx, col] of [[14, '#2e8b2e'], [19, '#c9c9c9']] as const) box(bx, -8, 4, 16, col);
      x.beginPath();
      for (let i = 0; i < 22; i++) { const r = i % 2 ? 16 : i > 5 && i < 17 ? 30 : 22, a = i / 22 * 7 - 0.35; x.lineTo(-4 + Math.cos(a) * r, Math.sin(a) * r); }
      x.closePath(); paint('#0b0b10'); oval(-6, -5, 7, 4, '#2a2a5a');
    }
    tex.refresh();
    return id;
}
