// The animated scene behind every menu: dusk sky, sun, mountain layers, city lights and drifting embers.
import Phaser from 'phaser';
export function backdrop(s: Phaser.Scene, left: number, width: number) {
  const g = s.add.graphics();
  g.fillGradientStyle(0x0e1236, 0x0e1236, 0x6b3a6e, 0x6b3a6e).fillRect(left, 0, width, 360);
  g.fillGradientStyle(0x6b3a6e, 0x6b3a6e, 0xd9777a, 0xd9777a).fillRect(left, 360, width, 90);
  for (let i = 0; i < 70; i++) g.fillStyle(0xffffff, 0.25 + i % 4 * 0.15).fillCircle(left + (i * 197) % width, (i * 71) % 230, i % 9 ? 1 : 2);
  const sx = left + width * 0.68;
  for (let i = 6; i > 0; i--) g.fillStyle(0xffd9a0, 0.05).fillCircle(sx, 250, 40 + i * 20);
  g.fillStyle(0xfff0c8).fillCircle(sx, 250, 44);
  for (const [color, base, tall, step, seed] of [[0x4a2f66, 450, 190, 150, 3], [0x34265a, 470, 130, 110, 7], [0x221c43, 490, 70, 80, 5]]) {
    g.fillStyle(color);
    for (let i = -1; i * step < width + step; i++) { const x = left + i * step, h = tall * (0.5 + ((i * seed + 11) % 7) / 12); g.fillTriangle(x - step, base, x, base - h, x + step, base); }
    g.fillRect(left, base - 2, width, 540 - base + 2);
  }
  for (let i = 0; i < 46; i++) g.fillStyle(i % 3 ? 0xffd166 : 0x4cc9f0, 0.8).fillRect(left + (i * 131) % width, 494 + (i * 17) % 40, 3, 3);
  g.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0, 0, 0.55, 0.55).fillRect(left, 440, width, 100);
  for (let i = 0; i < 16; i++) {
    const x = left + (i * 263) % width, ember = s.add.circle(x, 560, 1.5 + i % 3, i % 2 ? 0xffc46b : 0xff7b9c, 0.8);
    s.tweens.add({ targets: ember, y: 80 + (i * 37) % 200, x: x + (i % 2 ? 40 : -40), alpha: 0, duration: 5000 + i * 340, delay: i * 420, repeat: -1 });
  }
}
