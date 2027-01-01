// Phaser's WebGL renderer walks every arc in 0.01-radian steps (about 630 points for one small
// dot), every frame. These replacements use only as many points as the size needs.
import Phaser from 'phaser';
const G = Phaser.GameObjects.Graphics.prototype;
const segments = (r: number) => Math.min(28, Math.max(7, Math.round(r * 0.5) + 5));
G.arc = function (x: number, y: number, r: number, start: number, end: number, anticlockwise = false) {
  let span = end - start;
  if (anticlockwise) span = span > 0 ? span - Math.PI * 2 : span;
  else if (span < 0) span += Math.PI * 2;
  const n = Math.max(2, Math.ceil(segments(r) * Math.min(1, Math.abs(span) / (Math.PI * 2))));
  for (let i = 0; i <= n; i++) this.lineTo(x + Math.cos(start + span * i / n) * r, y + Math.sin(start + span * i / n) * r);
  return this;
};
const ring = (g: Phaser.GameObjects.Graphics, x: number, y: number, r: number) => {
  const n = segments(r);
  g.beginPath().moveTo(x + r, y);
  for (let i = 1; i < n; i++) g.lineTo(x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r);
  return g.closePath();
};
G.fillCircle = function (x: number, y: number, r: number) { return ring(this, x, y, r).fillPath(); };
G.strokeCircle = function (x: number, y: number, r: number) { return ring(this, x, y, r).strokePath(); };
