import { RES, viewWidth } from './fit';
import Phaser from 'phaser';
import { Input, idle, Gadget } from '../core/world';
import { settings, place } from './settings';
/** Left half moves the body. Right half only turns the view. The two never mix. */
export class Controls {
  private move?: Phaser.Input.Pointer; private look?: Phaser.Input.Pointer; private lookX = 0;
  private origin = { x: 0, y: 0 }; private home: { x: number; y: number };
  private queued: Record<string, boolean> = {};
  readonly counts = {} as Record<Gadget, Phaser.GameObjects.Text>;
  private base: Phaser.GameObjects.Arc; private knob: Phaser.GameObjects.Arc; private keys: Record<string, Phaser.Input.Keyboard.Key>;
  readonly abilityLabel: Phaser.GameObjects.Text;
  constructor(scene: Phaser.Scene) {
    const width = viewWidth(scene.scale), layout = settings.layout;
    this.home = place(layout.stick, width);
    this.base = scene.add.circle(this.home.x, this.home.y, 75 * settings.size, 0x222831, 0.35).setStrokeStyle(3, 0xffffff, 0.7).setScrollFactor(0).setDepth(10);
    this.knob = scene.add.circle(this.home.x, this.home.y, 30 * settings.size, 0xffffff, 0.6).setScrollFactor(0).setDepth(11);
    const button = (name: Exclude<keyof typeof layout, 'stick'>, label: string, color: number) => {
      const b = place(layout[name], width);
      scene.add.circle(b.x, b.y, 36 * settings.size, color, 0.5).setStrokeStyle(3, 0xffffff, 0.7).setScrollFactor(0).setDepth(10);
      return { ...b, name, text: scene.add.text(b.x, b.y, label, { fontSize: '16px', fontStyle: 'bold', align: 'center' }).setOrigin(0.5).setScrollFactor(0).setDepth(11) };
    };
    const buttons = [button('reload', 'Reload', 0x222831), button('swap', 'Swap', 0x222831), button('ability', 'Ability', 0x2a6f97)];
    this.abilityLabel = buttons[2].text;
    for (const k of ['frag', 'medkit', 'smoke', 'flash', 'mine'] as const) {
      const b = button(k, k, k === 'medkit' ? 0x2d6a4f : 0x6a4c2d);
      buttons.push(b); this.counts[k] = b.text;
    }
    this.keys = scene.input.keyboard!.addKeys('W,A,S,D,R,Q,E,LEFT,RIGHT') as Controls['keys'];
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer, over: unknown[]) => {
      const px = p.x / RES, py = p.y / RES;
      if (over.length) return; // a screen button such as Pause
      const hit = buttons.find(b => Math.hypot(px - b.x, py - b.y) <= 42 * settings.size);
      if (hit) this.queued[hit.name] = true;
      else if (px < width / 2) { this.move = p; this.origin = { x: px, y: py }; }
      else { this.look = p; this.lookX = px; }
    });
    const up = (p: Phaser.Input.Pointer) => { if (p === this.move) this.move = undefined; if (p === this.look) this.look = undefined; };
    scene.input.on('pointerup', up).on('pointerupoutside', up);
  }
  /** Stick values are relative to the screen; turn is in radians. */
  read(dt: number): { input: Input; turn: number } {
    const input = idle(), k = this.keys, just = Phaser.Input.Keyboard.JustDown, R = 75 * settings.size / settings.move;
    input.mx = +k.D.isDown - +k.A.isDown; input.my = +k.S.isDown - +k.W.isDown;
    let kx = 0, ky = 0;
    if (!this.move?.isDown) this.origin = { ...this.home };
    else {
      let dx = this.move.x / RES - this.origin.x, dy = this.move.y / RES - this.origin.y, len = Math.hypot(dx, dy);
      if (len > R) {
        this.origin.x += dx * (1 - R / len); this.origin.y += dy * (1 - R / len);
        dx *= R / len; dy *= R / len; len = R;
      }
      if (len > 8) { const m = Math.min(1, (len - 8) / (R - 8)); input.mx = dx / len * m; input.my = dy / len * m; kx = dx; ky = dy; }
    }
    this.base.setPosition(this.origin.x, this.origin.y); this.knob.setPosition(this.origin.x + kx, this.origin.y + ky);
    let turn = (+k.RIGHT.isDown - +k.LEFT.isDown) * 2.6 * dt * settings.aim;
    if (this.look?.isDown) { turn += (this.look.x / RES - this.lookX) * 0.0075 * settings.aim; this.lookX = this.look.x / RES; }
    input.use = (Object.keys(this.counts) as Gadget[]).find(g => this.queued[g]);
    input.reload = !!this.queued.reload || just(k.R); input.swap = !!this.queued.swap || just(k.Q); input.ability = !!this.queued.ability || just(k.E);
    this.queued = {};
    return { input, turn };
  }
}
