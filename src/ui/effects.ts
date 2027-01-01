import Phaser from 'phaser';
type P = { x: number; y: number; vx: number; vy: number; t: number; life: number; r: number; grow: number; color: number; kind: 'dot' | 'ring' | 'ray' | 'scorch' };
/** Particles for blasts, flashes, smoke, deaths and healing. */
export class Effects {
  private list: P[] = [];
  private add(x: number, y: number, color: number, life: number, r: number, speed = 0, grow = 0, kind: P['kind'] = 'dot') {
    const a = Math.random() * 7, v = speed * (0.4 + Math.random() * 0.6);
    this.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: life, life, r, grow, color, kind });
  }
  explosion(x: number, y: number) {
    this.add(x, y, 0x14171f, 6, 55, 0, 0, 'scorch'); this.add(x, y, 0xffffff, 0.35, 20, 0, 420, 'ring');
    for (let i = 0; i < 16; i++) this.add(x, y, [0xffd166, 0xf77f00, 0xd62828][i % 3], 0.45, 20, 190, 15);
    for (let i = 0; i < 10; i++) { this.add(x, y, 0x555a63, 1.4, 14, 80, 22); this.add(x, y, 0x2b2d42, 0.8, 5, 380); }
  }
  flash(x: number, y: number) {
    this.add(x, y, 0xffffff, 0.5, 30, 0, 500, 'ring'); this.add(x, y, 0xffffff, 0.3, 90, 0, 200);
    for (let i = 0; i < 14; i++) this.add(x, y, 0xfff3b0, 0.4, 5, 650, 0, 'ray');
  }
  puff(x: number, y: number, color: number, n = 8) { for (let i = 0; i < n; i++) this.add(x, y, color, 0.7, 8, 90, 10); }
  shards(x: number, y: number, color: number) {
    this.add(x, y, color, 0.45, 16, 0, 320, 'ring');
    for (let i = 0; i < 18; i++) this.add(x, y, i % 3 ? color : 0xffffff, 0.8, 7, 420, 0, 'ray');
  }
  wave(x: number, y: number, color: number, grow = 500) { this.add(x, y, color, 0.55, 20, 0, grow, 'ring'); this.add(x, y, color, 0.4, 12, 0, grow * 0.6, 'ring'); }
  draw(under: Phaser.GameObjects.Graphics, over: Phaser.GameObjects.Graphics, dt: number) {
    this.list = this.list.filter(p => (p.t -= dt) > 0);
    for (const p of this.list) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.grow * dt; p.vx *= 0.94; p.vy *= 0.94;
      const a = Math.min(1, p.t / p.life * 1.4);
      if (p.kind === 'scorch') under.fillStyle(p.color, Math.min(0.45, p.t / 3)).fillCircle(p.x, p.y, p.r);
      else if (p.kind === 'ring') over.lineStyle(6, p.color, a).strokeCircle(p.x, p.y, p.r);
      else if (p.kind === 'ray') over.lineStyle(p.r, p.color, a).lineBetween(p.x, p.y, p.x - p.vx * 0.09, p.y - p.vy * 0.09);
      else over.fillStyle(p.color, a * 0.9).fillCircle(p.x, p.y, p.r);
    }
  }
}
