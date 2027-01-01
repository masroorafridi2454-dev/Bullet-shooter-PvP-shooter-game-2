import { pack, unpack, merge, spend, track, Snapshot } from '../net/sync';
import type { Online } from './LobbyScene';
import type { Input } from '../core/world';
import { RES, viewWidth } from '../ui/fit';
import Phaser from 'phaser';
import { ZONE_RADIUS, SITE_RADIUS } from '../core/objectives';
import { music } from '../ui/music';
import { paintTerrain, paintOutside, dress } from '../ui/polish';
import { paintGround, paintThing } from '../ui/scenery';
import { KillBanner } from '../ui/kill-banner';
import { Effects } from '../ui/effects';
import { World, laser, magnet } from '../core/world';
import { Bot } from '../ai/bot';
import { sfx, unlock } from '../ui/sound';
import { profile, record, outfit } from '../meta/profile';
import { settings } from '../ui/settings';
import { fighterKey, gunKey } from '../ui/art';
import { Controls } from '../ui/controls';
import { dist, lineOfSight, assist, solid } from '../core/geometry';
import { TILE } from '../maps/levels';
import { LEVELS } from '../config/difficulty';
import { MODES } from '../config/modes';
import { CHARACTERS, BLAST } from '../config/characters';
import { GUNS as WEAPONS, RULES } from '../config/rules';
const CHUNK = 560; // smaller squares mean a shorter pause each time one is drawn
const TEXEL = RES > 1 ? 1 : 0.625; // map texture pixels per world unit
const COLORS = [0x2ec4b6, 0xff6b5e];
export class GameScene extends Phaser.Scene {
  world!: World; private bots: Bot[] = []; private controls!: Controls;
  private g!: Phaser.GameObjects.Graphics; private top!: Phaser.GameObjects.Text; private info!: Phaser.GameObjects.Text;
  private men: Phaser.GameObjects.Image[] = []; private guns: Phaser.GameObjects.Image[] = [];
  private anim: { x: number; y: number; step: number; gun: number; swap: number; kick: number; toss: number; reload: number; charge: number; nades: number; walk: number; face: number; flash: number }[] = [];
  private blindfold!: Phaser.GameObjects.Rectangle; private chunks: { x: number; y: number; stale: boolean; image?: Phaser.GameObjects.RenderTexture }[] = []; private clock = 0; private over!: Phaser.GameObjects.Graphics;
  private fx: { x: number; y: number; t: number; color: number; r: number }[] = [];
  private ended = false; private paused = false;
  private feed!: Phaser.GameObjects.Text; private feedTime = 0;
  constructor() { super('game'); }
  create(data: { online?: Online }) {
    this.net = data.online; this.my = this.net?.my ?? 0; this.inbox = []; this.remote = []; this.outbox = []; this.sent = 0;
    this.chunks = []; this.pen = undefined; const mode = profile.mode, pick = (n: number) => Math.floor(Math.random() * n), teams = MODES[mode].teams;
    const guns = () => { const a = pick(WEAPONS.length); return [a, (a + 1 + pick(WEAPONS.length - 1)) % WEAPONS.length]; };
    const setup = this.net?.setup;
    this.world = setup ? new World(Math.random, setup.chars, setup.map, setup.mode, setup.guns)
      : new World(Math.random, teams.map((_, i) => i ? pick(CHARACTERS.length) : profile.char), profile.map, mode, teams.map((_, i) => i ? guns() : profile.guns));
    track(this.world);
    this.world.pace = settings.speed; this.effects = new Effects();
    if (this.world.kind !== 'bomb' && this.world.kind !== 'survival') {
      this.world.time = settings.minutes * 60;
      if (settings.limit) this.world.target = settings.limit;
    } else this.world.time = Infinity;
    Object.assign(LEVELS[5], { reaction: settings.botReaction, error: settings.botError, sight: settings.botSight, trigger: settings.botFire, ability: !!settings.botAbility });
    this.bots = this.net && this.my ? [] : this.world.fighters.filter(f => f.id !== this.my && !setup?.humans.includes(f.id)).map(f => new Bot(f.id, profile.level));
    if (setup) Object.assign(this.world, { pace: setup.pace, time: setup.time, target: setup.target });
    this.fx = []; this.ended = false; this.paused = false;
    this.connect();
    this.drawCity();
    this.g = this.add.graphics().setDepth(2); this.over = this.add.graphics().setDepth(4);
    this.men = this.world.fighters.map(f => this.add.image(f.x, f.y, fighterKey(this, f.char, f.id === this.my ? outfit(f.char) : 0)).setDepth(3));
    this.guns = this.world.fighters.map(f => this.add.image(f.x, f.y, gunKey(this, f.weapon, f.id === this.my ? profile.finish : 0)).setDepth(3));
    this.anim = this.world.fighters.map(f => ({ x: f.x, y: f.y, step: 0, gun: f.weapon, swap: 0, kick: 0, toss: 0, reload: 0, charge: 0, nades: 0, walk: 0, face: f.angle, flash: 0 }));
    this.numbers = Array.from({ length: 8 }, () => this.add.text(0, 0, '', { fontSize: '26px', fontStyle: 'bold', color: '#ffe066', stroke: '#14171f', strokeThickness: 5 }).setOrigin(0.5).setDepth(5).setVisible(false));
    this.blindfold = this.add.rectangle(viewWidth(this.scale) / 2, 270, viewWidth(this.scale), 540, 0xffffff).setScrollFactor(0).setDepth(9).setAlpha(0);
        this.input.addPointer(3);
    this.controls = new Controls(this);
    const style = { fontSize: '20px', fontStyle: 'bold', stroke: '#101820', strokeThickness: 5, align: 'center' };
    this.top = this.add.text(viewWidth(this.scale) / 2, 12, '', style).setOrigin(0.5, 0).setScrollFactor(0).setDepth(12);
    this.info = this.add.text(viewWidth(this.scale) - 130, 12, '', style).setOrigin(1, 0).setScrollFactor(0).setDepth(12).setAlign('right');
    this.feed = this.add.text(viewWidth(this.scale) / 2, 78, '', style).setOrigin(0.5, 0).setScrollFactor(0).setDepth(12);
    this.input.on('pointerdown', unlock); this.input.keyboard!.on('keydown', unlock).on('keydown-P', () => this.togglePause());
    this.add.text(viewWidth(this.scale) - 16, 14, 'Pause', { ...style, backgroundColor: '#222831', padding: { x: 10, y: 6 } })
      .setOrigin(1, 0).setScrollFactor(0).setDepth(12).setInteractive().on('pointerdown', () => this.togglePause());
    const shade = this.add.rectangle(viewWidth(this.scale) / 2, 270, viewWidth(this.scale), 540, 0x101820, 0.75).setScrollFactor(0).setDepth(18);
    const resume = this.add.text(viewWidth(this.scale) / 2, 270, 'Resume', { fontSize: '30px', backgroundColor: '#e4572e', padding: { x: 28, y: 14 } })
      .setOrigin(0.5).setScrollFactor(0).setDepth(19).setInteractive().on('pointerdown', () => this.togglePause());
    const quit = this.add.text(viewWidth(this.scale) / 2, 360, 'Main menu', { fontSize: '26px', backgroundColor: '#2b2d42', padding: { x: 24, y: 12 } })
      .setOrigin(0.5).setScrollFactor(0).setDepth(19).setInteractive().on('pointerup', () => this.scene.start('menu'));
    this.overlay = [shade, resume, quit]; this.overlay.forEach(o => o.setVisible(false));
    this.takeTap = false;
    this.takeButton = this.add.text(viewWidth(this.scale) / 2, 135, '', { fontSize: '22px', fontStyle: 'bold', backgroundColor: '#e4572e', padding: { x: 18, y: 12 } })
      .setOrigin(0.5).setScrollFactor(0).setDepth(13).setVisible(false).setInteractive().on('pointerdown', () => { this.takeTap = true; });
    this.floor = this.world.pickups.map(p => this.add.image(p.x, p.y, gunKey(this, p.gun ?? 0)).setScale(0.6).setOrigin(0.76, 0.5).setDepth(2.2).setVisible(false));
    this.weather = this.add.graphics().setScrollFactor(0).setDepth(8);
    music('match'); this.countdown = 2.4; this.shown = '';
    this.banner = this.add.text(viewWidth(this.scale) / 2, 170, '', { fontSize: '72px', fontStyle: 'bold', color: '#ffd166', stroke: '#14171f', strokeThickness: 8 }).setOrigin(0.5).setScrollFactor(0).setDepth(14);
    this.minimap();
    this.killBanner = new KillBanner(this, viewWidth(this.scale) / 2);
    this.splitCameras();
  }
  private overlay: (Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text)[] = [];
  private togglePause() {
    if (this.ended) return;
    this.paused = !this.paused; this.overlay.forEach(o => o.setVisible(this.paused)); this.controls.read(0);
  }
  private say(text: string) { this.feed.setText(text); this.feedTime = 2.5; }
  /** Zooms the world only; the HUD gets its own unzoomed camera. */
  private splitCameras() {
    const isHud = (o: Phaser.GameObjects.GameObject) => (o as unknown as { scrollFactorX: number }).scrollFactorX === 0;
    const hud = this.hud = this.cameras.add(0, 0, this.scale.width, this.scale.height).setOrigin(0, 0).setZoom(RES);
    hud.ignore(this.children.list.filter(o => !isHud(o)));
    this.cameras.main.setZoom(0.62 * RES).ignore(this.children.list.filter(isHud));
  }
  private countdown = 0; private killBanner!: KillBanner; private net?: Online; private my = 0; private inbox: Snapshot[] = []; private remote: Input[] = []; private outbox: World['events'] = []; private sent = 0; private pending?: Input; private weather?: Phaser.GameObjects.Graphics; private takeButton!: Phaser.GameObjects.Text; private takeTap = false; private floor: Phaser.GameObjects.Image[] = []; private shown = ''; private banner!: Phaser.GameObjects.Text; private dots!: Phaser.GameObjects.Graphics;
  private walls = 0; private pen?: Phaser.GameObjects.Graphics;
  private effects = new Effects(); private hud!: Phaser.Cameras.Scene2D.Camera;
  private numbers: Phaser.GameObjects.Text[] = []; private next = 0;
  /** The fallen fighter spins, drops and stays on the ground a moment. */
  private fall(f: World['fighters'][number]) {
    const body = this.add.image(f.x, f.y, fighterKey(this, f.char, f.id === this.my ? outfit(f.char) : 0)).setRotation(f.angle).setScale(0.575).setDepth(2.5);
    const pool = this.add.ellipse(f.x, f.y, 20, 16, 0x6a040f, 0.6).setDepth(1.5);
    this.hud.ignore([body, pool]);
    this.effects.puff(f.x, f.y, 0xc1121f, 12);
    this.tweens.add({ targets: body, x: f.x - Math.cos(f.angle) * 34, y: f.y - Math.sin(f.angle) * 34, angle: body.angle + 130, scaleX: 0.65, scaleY: 0.4, duration: 450, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: pool, scaleX: 3, scaleY: 3, duration: 1200 });
    this.tweens.add({ targets: [body, pool], alpha: 0, delay: 2800, duration: 900, onComplete: () => { body.destroy(); pool.destroy(); } });
  }
  /** The map is split into 800 px squares. Each is drawn once into a texture, because
      redrawing all that line art every frame is what made the game lag. */
  private impact(e: { x: number; y: number; id: number; by?: number; amount?: number }, me: { id: number; angle: number }) {
    this.anim[e.id].flash = 0.09;
    this.effects.puff(e.x, e.y, 0xff3b3b, 5); this.effects.puff(e.x, e.y, 0xffe066, 3);
    const buzz = (ms: number) => { if (settings.vibrate) navigator.vibrate?.(ms); };
    if (e.id === me.id) buzz(50);
    if (e.by !== me.id || e.id === me.id) return;
    buzz(15); sfx('hit', 0.1);
    const label = this.numbers[this.next++ % this.numbers.length];
    this.tweens.killTweensOf(label);
    label.setText(`${Math.round(e.amount ?? 0)}`).setPosition(e.x, e.y).setRotation(me.angle + Math.PI / 2).setVisible(true).setAlpha(1).setScale(1.4);
    this.tweens.add({ targets: label, x: e.x + Math.cos(me.angle) * 60, y: e.y + Math.sin(me.angle) * 60, alpha: 0, scale: 0.9, duration: 550, onComplete: () => label.setVisible(false) });
  }
  /** Buildings are drawn once; only the dots are redrawn. */
  private minimap() {
    const l = this.world.level, k = 240 / (l.cols * TILE), x = 10, y = 10;
    const base = this.add.graphics().setScrollFactor(0);
    base.fillStyle(0x0b0d12, 0.8).fillRect(x, y, 240, l.rows * TILE * k).lineStyle(2, 0xffffff, 0.5).strokeRect(x, y, 240, l.rows * TILE * k);
    for (const w of l.walls) if (w.kind !== 'door') base.fillStyle(w.kind === 'water' ? 0x2a9dbf : w.kind === 'tree' ? 0x40916c : 0x8d99ae, 0.85).fillRect(x + w.x * k, y + w.y * k, w.w * k, w.h * k);
    const map = this.add.renderTexture(x, y, 240, Math.ceil(l.rows * TILE * k)).setOrigin(0).setScrollFactor(0).setDepth(9);
    map.draw(base, -x, -y); base.destroy();
    this.dots = this.add.graphics().setScrollFactor(0).setDepth(9);
  }
  private dot() {
    const w = this.world, l = w.level, k = 240 / (l.cols * TILE), x = 10, y = 10, me = w.fighters[this.my];
    const d = this.dots.clear(), put = (p: { x: number; y: number }, color: number, r: number) => d.fillStyle(color).fillCircle(x + p.x * k, y + p.y * k, r);
    for (const z of w.zones) put(z, z.owner < 0 ? 0xffffff : z.owner === me.team ? 0x2ec4b6 : 0xff6b5e, 5);
    for (const f of w.flags) put(f, 0xffd166, 4);
    for (const f of w.fighters) {
      if (f.dead > 0) continue;
      // everyone is shown all the time
      put(f, f.id === me.id ? 0xffffff : f.team === me.team ? 0x2ec4b6 : 0xff3b3b, f.id === me.id ? 5 : 4.5);
    }
  }
  private drawWeather(name: string) {
    // colour, x speed, y speed, width, height
    const kind = ({ Snow: [0xffffff, 25, 70, 5, 5], Desert: [0xf4dfae, 420, 30, 34, 2], Jungle: [0xd9ff66, 12, -10, 5, 5], 'Abandoned city': [0xb8b2a8, 45, 35, 5, 3],
      'Factory (large)': [0xff9f1c, 20, -55, 4, 4], 'Sci-fi facility': [0x7df9ff, 0, -40, 3, 10], 'Military base': [0xbcd4ff, -90, 620, 2, 18] } as Record<string, number[]>)[name];
    const g = this.weather!.clear();
    if (!kind) return;
    const [color, vx, vy, pw, ph] = kind, w = viewWidth(this.scale), wrap = (v: number, m: number) => ((v % m) + m) % m;
    g.fillStyle(color, 0.7);
    for (let i = 0; i < 45; i++) g.fillRect(wrap(i * 197 + this.clock * vx * (1 + i % 3 * 0.25), w), wrap(i * 113 + this.clock * vy * (1 + i % 4 * 0.2), 540), pw, ph);
  }
  private connect() {
    const net = this.net;
    if (!net) return;
    for (const { id, link } of net.links) {
      link.onMessage = m => { if (m.t === 'i') this.remote[id] = merge(this.remote[id], m.i); if (m.t === 's') this.inbox.push(m.s); };
      link.onClose = () => {
        if (net.my) { this.say('The host left the match'); this.time.delayedCall(2000, () => this.scene.start('menu')); }
        else { this.bots.push(new Bot(id, profile.level)); this.say('A player left; a bot took over'); }
      };
    }
  }
  /** Offline and host: run the match. Guest: send controls and show what the host says. */
  private advance(dt: number, input: Input) {
    const w = this.world, net = this.net;
    this.sent += dt;
    if (net && net.my) {
      this.pending = merge(this.pending, input);
      if (this.sent >= 0.033) { this.sent = 0; net.links[0].link.send({ t: 'i', i: this.pending }); this.pending = undefined; }
      const look = w.fighters[this.my].angle, dead = w.fighters[this.my].dead > 0;
      for (const snap of this.inbox.splice(0)) unpack(w, snap);
      if (!dead && w.fighters[this.my].dead <= 0) w.fighters[this.my].angle = look;
      return;
    }
    const inputs: Input[] = [];
    inputs[this.my] = input;
    for (const bot of this.bots) { const i = bot.think(w, dt); inputs[w.fighters[(bot as unknown as { id: number }).id].id] = i; }
    if (net) for (const { id } of net.links) if (this.remote[id]) inputs[id] = this.remote[id];
    w.step(dt, inputs);
    if (!net) return;
    for (const i of this.remote) if (i) spend(i);
    this.outbox.push(...w.events);
    if (this.sent >= 0.05 || w.over) { this.sent = 0; const msg = { t: 's', s: pack(w, this.outbox) }; for (const { link } of net.links) link.send(msg); this.outbox = []; }
  }
  private drawCity() {
    const l = this.world.level;
    if (!this.chunks.length)
      for (let x = -2 * CHUNK; x < l.cols * TILE + 2 * CHUNK; x += CHUNK) for (let y = -2 * CHUNK; y < l.rows * TILE + 2 * CHUNK; y += CHUNK) this.chunks.push({ x, y, stale: true });
    this.walls = l.walls.length;
    for (const k of this.chunks) k.stale = true;
  }
  private stream(cx: number, cy: number) {
    let budget = this.chunks.some(k => k.image) ? 1 : 99; // at most one new bake per frame once running
    for (const k of this.chunks) {
      const d = Math.hypot(k.x + CHUNK / 2 - cx, k.y + CHUNK / 2 - cy);
      if (d > 1900 && k.image) { k.image.destroy(); k.image = undefined; k.stale = true; }
      if (d > 1650 || (k.image && !k.stale) || !budget) continue;
      budget--;
      if (!k.image) { k.image = this.add.renderTexture(k.x, k.y, CHUNK * TEXEL, CHUNK * TEXEL).setOrigin(0).setScale(1 / TEXEL); this.hud.ignore(k.image); }
      const pen = this.pen ??= this.make.graphics({}, false);
      this.paint(k, pen.clear().setScale(TEXEL));
      k.image.clear().draw(pen, -k.x * TEXEL, -k.y * TEXEL);
      k.stale = false;
    }
  }
  private paint(k: { x: number; y: number }, g: Phaser.GameObjects.Graphics) {
    const l = this.world.level, W = l.cols * TILE, H = l.rows * TILE, S = CHUNK, t = g;
      g.fillStyle(0x0b0d12).fillRect(k.x, k.y, S, S);
      if (l.name === 'City') for (let x = k.x; x < k.x + S; x += 200) for (let y = k.y; y < k.y + S; y += 200)
        if (x < 0 || y < 0 || x >= W || y >= H) g.fillStyle(l.colors.wall, 0.45).fillRect(x + 12, y + 12, 176, 176);
      if (l.name !== 'City') paintOutside(g, l.name, k.x, k.y, S, W, H);
      const clip = (x: number, y: number, w: number, h: number) => {
        const x1 = Math.max(x, k.x), y1 = Math.max(y, k.y), x2 = Math.min(x + w, k.x + S), y2 = Math.min(y + h, k.y + S);
        if (x2 > x1 && y2 > y1) g.fillRect(x1, y1, x2 - x1, y2 - y1);
      };
      g.fillStyle(l.colors.ground); clip(0, 0, W, H);
      g.fillStyle(l.colors.road);
      for (const [x, y, w, h] of l.roads) clip(x * TILE, y * TILE, w * TILE, h * TILE);
      for (const w of l.walls) if (l.name === 'City' && w.kind === 'building' && w.x - 14 < k.x + S && w.x + w.w + 14 > k.x && w.y - 14 < k.y + S && w.y + w.h + 14 > k.y) // pavement
        g.fillStyle(0xffffff, 0.12).fillRect(w.x - 14, w.y - 14, w.w + 28, w.h + 28).lineStyle(2, 0x000000, 0.2).strokeRect(w.x - 14, w.y - 14, w.w + 28, w.h + 28);
      g.fillStyle(0xe9d8a6, 0.55);
      for (const [x, y, rw, rh] of l.roads) for (let d = 0; d < Math.max(rw, rh) * TILE; d += 70)
        clip(x * TILE + (rw > rh ? d : rw * TILE / 2 - 2), y * TILE + (rw > rh ? rh * TILE / 2 - 2 : d), rw > rh ? 34 : 4, rw > rh ? 4 : 34);
      paintTerrain(g, l.name, k.x, k.y, S, W, H);
      paintGround(g, l.name, k.x, k.y, S, (x, y) => x > 40 && y > 40 && x < W - 40 && y < H - 40);
      g.fillStyle(l.colors.road);
      for (let i = 0; i < 30; i++) clip(k.x + (i * 137) % S, k.y + (i * 71) % S, 3 + i % 4, 3);
      for (const w of l.walls) if (w.x - 60 < k.x + S && w.x + w.w + 60 > k.x && w.y - 60 < k.y + S && w.y + w.h + 60 > k.y) dress(g, l.name, w);
      for (const w of l.walls) { if (w.kind === 'door') continue;
        if (!['car', 'crate', 'barrel'].includes(w.kind)) {
          if (w.x > k.x + S || w.x + w.w + 10 < k.x || w.y > k.y + S || w.y + w.h + 10 < k.y) continue;
          paintThing(g, w, l.name, l.colors.wall, l.colors.roof); continue;
        }
        if (w.x > k.x + S || w.x + w.w + 10 < k.x || w.y > k.y + S || w.y + w.h + 10 < k.y) continue;
        t.fillStyle(0x000000, 0.3).fillRect(w.x + 8, w.y + 8, w.w, w.h);
        if (w.kind === 'barrel') {
          t.fillStyle(0xc1121f).fillCircle(w.x + 20, w.y + 20, 19).lineStyle(3, 0x15120f).strokeCircle(w.x + 20, w.y + 20, 19);
          t.fillStyle(0xffd166).fillTriangle(w.x + 20, w.y + 10, w.x + 11, w.y + 28, w.x + 29, w.y + 28);
          continue;
        }
        t.fillStyle(w.kind === 'building' ? l.colors.wall : w.kind === 'car' ? 0xd1495b : 0xb08968).fillRect(w.x, w.y, w.w, w.h);
        t.lineStyle(3, 0x2b2d42).strokeRect(w.x, w.y, w.w, w.h);
        if (w.kind === 'building') {
          t.fillStyle(l.colors.roof).fillRect(w.x + 9, w.y + 9, w.w - 18, w.h - 18).fillStyle(0xffffff, 0.18).fillRect(w.x + 3, w.y + 3, w.w - 6, 5);
          for (let x = w.x + 20; x < w.x + w.w - 30; x += 46) t.fillStyle(0x8ecae6, 0.8).fillRect(x, w.y + w.h - 22, 22, 10);
          if (w.w > 90 && w.h > 70) t.fillStyle(0xadb5bd).fillRect(w.x + 22, w.y + 22, 34, 24).lineStyle(2, 0x495057).strokeCircle(w.x + 39, w.y + 34, 9).strokeRect(w.x + 22, w.y + 22, 34, 24);
        }
        else if (w.kind === 'car') t.fillStyle(0x1d3557).fillRect(w.x + 8, w.y + 8, w.w - 16, w.h - 16);
        else t.lineBetween(w.x, w.y, w.x + w.w, w.y + w.h).lineBetween(w.x + w.w, w.y, w.x, w.y + w.h);
      }
  }
  update(_: number, ms: number) {
    const dt = Math.min(ms / 1000, 0.05), w = this.world, me = w.fighters[this.my];
    const side = (team: number) => COLORS[team === me.team ? 0 : 1];
    if (this.paused && !this.net) return; // an online match cannot be paused
    if (this.countdown > 0) this.countdown -= Math.min(ms, 50) / 1000;
    const label = this.countdown > 0.6 ? String(Math.ceil((this.countdown - 0.6) / 0.6)) : this.countdown > 0 ? 'GO!' : '';
    if (label !== this.shown) { this.shown = label; this.banner.setText(label); if (label) sfx(label === 'GO!' ? 'ability' : 'ammo', 0.12); }
    this.feedTime -= dt; if (this.feedTime <= 0) this.feed.setText('');
    const { input, turn } = this.controls.read(dt);
    // The view turns with the fighter, so stick directions are relative to where they face.
    const r = me.angle + Math.PI / 2, sx = input.mx, sy = input.my;
    input.mx = sx * Math.cos(r) - sy * Math.sin(r); input.my = sx * Math.sin(r) + sy * Math.cos(r);
    input.aim = me.angle + turn;
    if (me.dead <= 0) me.angle = input.aim;
    // Auto aim holds on to a close target unless the player is dragging away.
    const lock = me.dead <= 0 && Math.abs(turn) < 0.03 ? magnet(w, me) : null;
    if (lock !== null) input.aim = me.angle = lock;
    input.fire = me.dead <= 0 && !!laser(w, me).target;
    const before = w.pickups.map(p => p.wait), flashed = me.blind, medkits = me.items.medkit;
    input.take = this.takeTap; this.takeTap = false;
    if (this.countdown <= 0.6) this.advance(dt, input);
    w.pickups.forEach((p, i) => { if (!before[i] && p.wait && dist(me, p) < 60) sfx(p.type === 'health' ? 'health' : 'ammo', 0.12); });
    if (me.blind > flashed) sfx('flash');
    if (me.items.medkit < medkits) sfx('health', 0.12);
    for (const e of w.events) {
      const mine = e.id === this.my, gun = WEAPONS[w.fighters[e.id].weapon].base;
      const loud = dist(me, e) < 700 ? (mine ? 0.09 : 0.045) : 0;
      if (e.type === 'flash') this.effects.flash(e.x, e.y);
      if (e.type === 'smoke') { this.effects.puff(e.x, e.y, 0xd5d8de, 22); if (loud) sfx('smoke', loud); }
      if (e.type === 'hit') this.impact(e, me);
      if (e.type === 'ability') {
        const c = CHARACTERS[w.fighters[e.id].char], color = { medic: 0x52ff8f, speedster: 0xffd166, tank: 0x4cc9f0, assassin: 0x8e5bd9, scout: 0xff6b5e, demolitionist: 0xf77f00, blink: 0xffffff, frenzy: 0xffb703, turret: 0x2ec4b6, rage: 0xff3b30, frost: 0x90e0ef }[c.id];
        this.effects.wave(e.x, e.y, color, c.id === 'frost' ? 560 : 260); this.effects.puff(e.x, e.y, color, 14);
        if (e.id === me.id) { this.say(`${c.ability}!`); sfx('ability', 0.15); }
      }
      if (e.type === 'shatter') {
        this.effects.shards(e.x, e.y, 0x4cc9f0); sfx('boom', 0.06); sfx('hit', 0.2);
        if (e.id === me.id) { this.say('Vest broken!'); this.cameras.main.shake(260, 0.012); }
      }
      if (e.type === 'kill') {
        this.fall(w.fighters[e.id]);
        if (e.id === this.my) this.killBanner.reset();
        else if (e.by === this.my) this.killBanner.show(CHARACTERS[w.fighters[e.id].char].name);
      }
      if (e.type === 'boom') { this.effects.explosion(e.x, e.y); if (dist(me, e) < 400) this.cameras.main.shake(220, 0.01); if (loud) sfx('boom', loud); }
      if (e.type === 'shot') { this.anim[e.id].kick = 0.1; if (loud) sfx((['rifle', 'shotgun', 'smg', 'sniper', 'pistol', 'lmg', 'laser', 'plasma'] as const)[WEAPONS[gun].base], loud); }
      if (e.type === 'hit' && loud) { sfx(mine ? 'hurt' : 'hit', mine ? 0.15 : 0.05); if (mine) this.cameras.main.shake(90, 0.006); }
      if (e.type === 'kill') {
        const name = (id: number) => id === this.my ? 'You' : CHARACTERS[w.fighters[id].char].name;
        this.say(e.by === e.id ? `${name(e.id)} got caught in a blast` : `${name(e.by!)} eliminated ${e.id === this.my ? 'you' : name(e.id)}`); if (loud) sfx('kill', 0.1); }
      if (e.type === 'pick' && mine) { this.say(`Picked up ${WEAPONS[gun].name}`); sfx('ammo'); }
    }
    for (const e of w.events.splice(0).filter(x => x.type === 'shot' || x.type === 'hit'))
      this.fx.push({ x: e.x, y: e.y, t: e.type === 'kill' ? 0.5 : 0.1, r: e.type === 'kill' ? 34 : 9, color: e.type === 'shot' ? 0xffd166 : e.type === 'hit' ? 0xffffff : side(w.fighters[e.id].team) });
    const g = this.g.clear(), o = this.over.clear();
    this.clock += dt;
    for (const p of w.pickups) {
      if (Math.hypot(p.x - me.x, p.y - me.y) > 1100) continue;
      if (p.wait) { // taken: the ring fills until it returns
        const done = 1 - p.wait / RULES.pickupRespawn, end = -Math.PI / 2 + done * Math.PI * 2;
        g.lineStyle(5, 0x14171f, 0.6).strokeCircle(p.x, p.y, 20).lineStyle(5, 0x2ec4b6).beginPath().arc(p.x, p.y, 20, -Math.PI / 2, end).strokePath();
        g.fillStyle(0xffffff).fillCircle(p.x + Math.cos(end) * 20, p.y + Math.sin(end) * 20, 4);
        continue;
      }
      const spin = this.clock * 2, glow = 23 + Math.sin(this.clock * 4) * 2;
      for (let i = 0; i < 3; i++) g.lineStyle(3, 0xffffff, 0.9).beginPath().arc(p.x, p.y, glow, spin + i * 2.09, spin + i * 2.09 + 1.2).strokePath();
      if (p.type === 'gun') {
        g.fillStyle(0x14171f, 0.55).fillCircle(p.x, p.y, 24); continue;
      }
      if (p.type.startsWith('vest')) {
        const n = +p.type.slice(4), c = [0x9aa5b1, 0x4cc9f0, 0xffb703][n - 1];
        g.fillStyle(0x14171f).fillRoundedRect(p.x - 17, p.y - 17, 34, 34, 8).fillStyle(c).fillRect(p.x - 11, p.y - 13, 7, 26).fillRect(p.x + 4, p.y - 13, 7, 26).fillRect(p.x - 11, p.y - 3, 22, 16);
        g.fillStyle(0x14171f); for (let d = 0; d < n; d++) g.fillCircle(p.x - (n - 1) * 3 + d * 6, p.y + 6, 2);
        continue;
      }
      g.fillStyle(p.type === 'health' ? 0xffffff : 0xffd166).fillRoundedRect(p.x - 12, p.y - 12, 24, 24, 5);
      if (p.type === 'health') g.fillStyle(0xd62828).fillRect(p.x - 3, p.y - 9, 6, 18).fillRect(p.x - 9, p.y - 3, 18, 6);
      else g.fillStyle(0x6b4f1d).fillRect(p.x - 7, p.y - 7, 4, 14).fillRect(p.x - 1, p.y - 7, 4, 14).fillRect(p.x + 5, p.y - 7, 4, 14);
    }
    for (const b of w.bullets) {
      if (WEAPONS[b.gun].base === 7) g.fillStyle(0xb388ff, 0.6).fillCircle(b.x, b.y, 12).fillStyle(0xffffff).fillCircle(b.x, b.y, 5);
      else g.lineStyle(WEAPONS[b.gun].base === 6 ? 5 : 3, WEAPONS[b.gun].base === 6 ? 0x4cffff : 0xffe8a3).lineBetween(b.x, b.y, b.x - b.vx * 0.015, b.y - b.vy * 0.015);
    }
    for (const t of w.turrets) g.fillStyle(0x14171f).fillCircle(t.x, t.y, 20).fillStyle(side(w.fighters[t.owner].team)).fillCircle(t.x, t.y, 13).fillStyle(0xffffff).fillCircle(t.x + Math.cos(this.clock * 4) * 9, t.y + Math.sin(this.clock * 4) * 9, 4);
    if (me.dead <= 0) { // dark edge under a bright core, so it shows on every map
      const beam = laser(w, me), c = Math.cos(me.angle), n = Math.sin(me.angle);
      for (const [width, color] of [[8, 0x14171f], [4, beam.target ? 0xffd166 : 0xff2d55]] as const)
        g.lineStyle(width, color, 0.9).lineBetween(me.x + c * 40, me.y + n * 40, me.x + c * Math.max(40, beam.length), me.y + n * Math.max(40, beam.length));
    }
    const tint = (team: number) => team < 0 ? 0xffffff : side(team);
    for (const z of w.zones) {
      g.fillStyle(tint(z.owner), 0.15).fillCircle(z.x, z.y, ZONE_RADIUS).lineStyle(5, tint(z.owner), 0.8).strokeCircle(z.x, z.y, ZONE_RADIUS);
      if (z.progress) g.lineStyle(10, tint(z.taker)).beginPath().arc(z.x, z.y, ZONE_RADIUS - 12, 0, z.progress * Math.PI * 2).strokePath();
    }
    if (w.bomb) {
      const b = w.bomb;
      for (const site of b.planted ? [] : b.sites) g.fillStyle(0xffd166, 0.15).fillCircle(site.x, site.y, SITE_RADIUS).lineStyle(5, 0xffd166, 0.9).strokeCircle(site.x, site.y, SITE_RADIUS);
      if (b.planted) g.fillStyle(0x14171f).fillCircle(b.planted.x, b.planted.y, 16).fillStyle(Math.sin(this.clock * 12) > 0 ? 0xff2d55 : 0x555555).fillCircle(b.planted.x, b.planted.y, 7);
      const at = b.planted ?? me;
      if (b.progress) o.lineStyle(8, 0xffd166).beginPath().arc(at.x, at.y, 34, 0, b.progress * Math.PI * 2).strokePath();
    }
    for (const flag of w.flags) {
      g.lineStyle(3, tint(flag.team), 0.7).strokeCircle(flag.home.x, flag.home.y, 46);
      // the flag is drawn upright on screen, above whoever carries it
      const ux = Math.cos(me.angle), uy = Math.sin(me.angle), tx = flag.x + ux * 58, ty = flag.y + uy * 58;
      o.lineStyle(5, 0x14171f).lineBetween(flag.x, flag.y, tx, ty);
      o.fillStyle(tint(flag.team)).fillTriangle(tx, ty, tx - ux * 24, ty - uy * 24, tx - ux * 12 - uy * 32, ty - uy * 12 + ux * 32);
    }
    // pointers around the fighter toward objectives that may be off screen
    for (const t of [...(w.bomb ? (w.bomb.planted ? [w.bomb.planted] : w.bomb.sites).map(p => ({ x: p.x, y: p.y, color: 0xffd166 })) : []), ...w.zones.map(z => ({ x: z.x, y: z.y, color: tint(z.owner) })), ...w.flags.map(f => ({ x: f.x, y: f.y, color: tint(f.team) }))]) {
      const d = dist(me, t), a = Math.atan2(t.y - me.y, t.x - me.x);
      if (d > 320 && me.dead <= 0) o.fillStyle(t.color).fillCircle(me.x + Math.cos(a) * 115, me.y + Math.sin(a) * 115, 9).lineStyle(2, 0x14171f).strokeCircle(me.x + Math.cos(a) * 115, me.y + Math.sin(a) * 115, 9);
    }
    for (const k of w.nades) {
      if (k.kind === 'mine') {
        g.lineStyle(4, 0x14171f);
        for (let n = 0; n < 6; n++) g.lineBetween(k.x, k.y, k.x + Math.cos(n) * 18, k.y + Math.sin(n) * 18);
        g.fillStyle(0x3f4a2c).fillCircle(k.x, k.y, 12).fillStyle(0xff2d55, k.t <= 0 && Math.sin(this.clock * 10) > 0 ? 1 : 0.25).fillCircle(k.x, k.y, 5);
        continue;
      }
      const up = Math.sin(Math.max(0, Math.min(1, 1 - k.t / 0.8)) * Math.PI), r = 8 * (1 + up), spin = this.clock * 18;
      g.fillStyle(0x000000, 0.35).fillCircle(k.x, k.y, 8);
      o.fillStyle(0x14171f).fillCircle(k.x, k.y, r + 3).fillStyle(k.kind === 'smoke' ? 0xbbbbbb : k.kind === 'flash' ? 0xf1faee : 0x6a994e).fillCircle(k.x, k.y, r)
        .lineStyle(4, 0x14171f).lineBetween(k.x, k.y, k.x + Math.cos(spin) * r * 1.5, k.y + Math.sin(spin) * r * 1.5);
    }
    this.effects.draw(g, o, dt);
    this.drawWeather(w.level.name);
    this.dot();
    const offer = w.pickups.find(p => p.type === 'gun' && !p.wait && !me.slots.includes(p.gun!) && dist(me, p) < 40);
    this.takeButton.setVisible(!!offer && me.dead <= 0);
    if (offer) { const text = me.want ? 'Stand still…' : `Swap ${WEAPONS[me.weapon].name} for ${WEAPONS[offer.gun!].name}`; if (this.takeButton.text !== text) this.takeButton.setText(text); }
    w.pickups.forEach((p, n) => { if (p.type === 'gun') this.floor[n].setTexture(gunKey(this, p.gun!)).setVisible(!p.wait).setRotation(me.angle + Math.PI / 2); });
    for (const d of w.level.walls) if (d.kind === 'door') {
      const half = d.open ? 8 : d.w / 2;
      for (const x of [d.x, d.x + d.w - half]) g.fillStyle(0x495057).fillRect(x, d.y + 6, half, d.h - 12).lineStyle(3, 0xffd166).strokeRect(x, d.y + 6, half, d.h - 12);
    }
    for (const k of w.smokes) for (let i = 0; i < 7; i++)
      o.fillStyle(0xc8ccd2, Math.min(0.75, k.t)).fillCircle(k.x + Math.cos(i * 0.9 + this.clock * 0.4) * 46 * (i % 2), k.y + Math.sin(i * 0.9 + this.clock * 0.4) * 46, 55);
    this.blindfold.setAlpha(Math.min(1, me.blind));
    for (const [kind, text] of Object.entries(this.controls.counts)) text.setText(`${kind}\n${me.items[kind as keyof typeof me.items]}`);
    for (const f of w.fighters) if (f.heal > 0 && f.dead <= 0 && !w.hidden(f, me))
      o.lineStyle(7, 0x14171f, 0.7).strokeCircle(f.x, f.y, 44).lineStyle(7, 0x52ff8f).beginPath().arc(f.x, f.y, 44, -Math.PI / 2, -Math.PI / 2 + f.heal * Math.PI * 2).strokePath();
    for (const m of w.bombs) g.lineStyle(3, 0xf77f00).strokeCircle(m.x, m.y, BLAST.radius).fillStyle(0xf77f00).fillCircle(m.x, m.y, 8);
    const near = w.fighters.filter(f => f.team !== me.team && f.dead <= 0).sort((a, b) => dist(me, a) - dist(me, b))[0];
    if (w.tracking(me)) for (const t of w.fighters) if (t.team !== me.team && t.dead <= 0) o.lineStyle(4, 0xff3b3b).strokeCircle(t.x, t.y, 30 + Math.sin(this.clock * 8) * 5);
    if (w.tracking(me) && me.dead <= 0 && near) { // points at the enemy through walls
      const a = Math.atan2(near.y - me.y, near.x - me.x);
      g.lineStyle(4, 0xff6b5e, 0.8).lineBetween(me.x + Math.cos(a) * 45, me.y + Math.sin(a) * 45, me.x + Math.cos(a) * 80, me.y + Math.sin(a) * 80)
        .fillStyle(0xff6b5e).fillCircle(me.x + Math.cos(a) * 80, me.y + Math.sin(a) * 80, 7);
    }
    for (const f of w.fighters) {
      const role = CHARACTERS[f.char].id, ghost = role === 'assassin' && f.active > 0;
      const shown = f.dead <= 0 && !w.hidden(f, me);
      const m = this.anim[f.id], moved = Math.hypot(f.x - m.x, f.y - m.y), walking = moved > 0.3 && moved < 60;
      m.x = f.x; m.y = f.y; m.step += walking ? moved * 0.075 : 0;
      const ease = 1 - Math.exp(-14 * dt);
      m.walk += ((walking ? 1 : 0) - m.walk) * ease; // the stride blends in and out
      m.face += Math.atan2(Math.sin(f.angle - m.face), Math.cos(f.angle - m.face)) * (f.id === this.my ? 1 : ease); m.kick = Math.max(0, m.kick - dt);
      if (f.weapon !== m.gun) { m.gun = f.weapon; m.swap = 0.45; }
      m.swap = Math.max(0, m.swap - dt);
      const audible = dist(me, f) < 600, own = f.id === this.my;
      if (f.reloading > 0 && !m.reload && own) sfx('reload', 0.12);
      if (!f.reloading && m.reload && own && f.weapon === m.gun) sfx('clip', 0.1);
      if (f.charge > m.charge + 1 && audible) sfx('ability');
      if (m.swap === 0.45 - dt && own) sfx('swap');
      const thrown = 5 - f.items.frag - f.items.smoke - f.items.flash;
      if (thrown > m.nades) { m.toss = 0.35; if (audible) sfx('toss', 0.12); }
      m.toss = Math.max(0, m.toss - dt);
      if (walking && own && Math.floor(m.step / Math.PI) !== Math.floor((m.step - moved * 0.085) / Math.PI)) sfx('step', 0.06);
      m.reload = f.reloading; m.charge = f.charge; m.nades = thrown;
      const c = Math.cos(m.face), n = Math.sin(m.face), stride = Math.sin(m.step) * m.walk, smooth = (v: number) => v * v * (3 - 2 * v);
      const sway = stride * 0.13, breathe = 1 + Math.sin(this.clock * 2.5 + f.id) * 0.02 * (1 - m.walk) + Math.abs(stride) * 0.035, back = m.kick * m.kick * 500;
      const x = f.x - c * back, y = f.y - n * back, alpha = ghost ? 0.4 : 1;
      const put = (i: Phaser.GameObjects.Image) => i.setVisible(shown).setPosition(x, y).setAlpha(alpha);
      m.flash = Math.max(0, m.flash - dt);
      if (m.flash) this.men[f.id].setTintFill(0xffffff); else this.men[f.id].clearTint();
      put(this.men[f.id]).setRotation(m.face + sway).setTexture(fighterKey(this, f.char, f.id === this.my ? outfit(f.char) : 0)).setScale(0.575 * breathe, 0.575 / breathe);
      // Swapping: the old gun swings away, then the new one swings in and flashes.
      const t = m.swap / 0.45, p = f.reloading > 0 ? 1 - f.reloading / WEAPONS[f.weapon].reload : 0;
      const tossed = m.toss ? smooth(1 - m.toss / 0.35) : 0;
      const swing = (t > 0 ? Math.sin(smooth(t) * Math.PI) * 2 : 0) + smooth(Math.sin(p * Math.PI)) * 0.9 + Math.sin(tossed * Math.PI) * 1.4;
      if (shown && m.toss) { // throwing arm sweeps from behind to the front
        const a = f.angle - 2.4 + tossed * 2.9;
        for (let k = 1; k < 4; k++) o.fillStyle(0xffffff, 0.18 / k).fillCircle(f.x + Math.cos(a - k * 0.22) * 38, f.y + Math.sin(a - k * 0.22) * 38, 9 - k); // motion trail
        o.lineStyle(11, 0x14171f).lineBetween(f.x, f.y, f.x + Math.cos(a) * 36, f.y + Math.sin(a) * 36).fillStyle(0xd9a074).fillCircle(f.x + Math.cos(a) * 38, f.y + Math.sin(a) * 38, 8);
      }
      if (shown && f.armor) o.lineStyle(5, [0x9aa5b1, 0x4cc9f0, 0xffb703][f.armor - 1], 0.95).strokeCircle(f.x, f.y, 14 + f.armor * 2);
      if (shown && p) {
        o.lineStyle(5, 0x2ec4b6).beginPath().arc(f.x, f.y, 38, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2).strokePath();
        // the empty magazine drops away, then a fresh one is slid back in
        const out = smooth(p < 0.5 ? p * 2 : (1 - p) * 2), mx = f.x + c * 20 - n * (14 + out * 34), my = f.y + n * 20 + c * (14 + out * 34);
        o.fillStyle(0x14171f).fillCircle(mx, my, 8).fillStyle(0xe0b84c).fillCircle(mx, my, 4);
      }
      put(this.guns[f.id]).setTexture(gunKey(this, t > 0.5 ? f.slots.find(k => k !== f.weapon)! : f.weapon, f.id === this.my ? profile.finish : 0)).setRotation(m.face + sway * 0.4 + swing).setScale(0.575);
      if (shown && t > 0 && t < 0.5) o.lineStyle(4, 0xffd166, t * 2).strokeCircle(f.x, f.y, 62 - t * 60);
      if (shown) for (const side of [-1, 1]) {
        const reach = stride * side * 30, lx = f.x + c * reach - n * side * 12, ly = f.y + n * reach + c * side * 12;
        g.lineStyle(13, 0x14171f, alpha).lineBetween(f.x - n * side * 10, f.y + c * side * 10, lx, ly);
        g.fillStyle(0x3b3026, alpha).fillCircle(lx, ly, 9);
      }
      if (!shown) continue;
      g.lineStyle(3, side(f.team), 0.9).strokeCircle(f.x, f.y, RULES.radius + 7); // team ring under the feet
      if (f.active > 0 && !ghost) o.lineStyle(3, role === 'tank' ? 0x8ecae6 : 0xffd166).strokeCircle(f.x, f.y, RULES.radius + 14);
      const ux = Math.cos(me.angle), uy = Math.sin(me.angle), bx = f.x + ux * 48 + uy * 22, by = f.y + uy * 48 - ux * 22;
      const bar = (width: number, color: number, share: number) => o.lineStyle(width, color).lineBetween(bx, by, bx - uy * 44 * share, by + ux * 44 * share);
      bar(7, 0x14171f, 1); bar(5, side(f.team), f.hp / CHARACTERS[f.char].hp);
      if (f.armor) { // vest durability sits above health
        const vx = bx + ux * 11, vy = by + uy * 11, vest = (width: number, color: number, share: number) => o.lineStyle(width, color).lineBetween(vx, vy, vx - uy * 44 * share, vy + ux * 44 * share);
        vest(7, 0x14171f, 1); vest(5, [0xced4da, 0x4cc9f0, 0xffb703][f.armor - 1], f.plate / (f.armor * 50));
      }
      if (f.slow > 0) o.fillStyle(0x90e0ef, 0.4).fillCircle(f.x, f.y, 30);
      if (f.active > 0 && f.dead <= 0) {
        const pulse = Math.sin(this.clock * 9);
        if (role === 'tank') { o.fillStyle(0x4cc9f0, 0.22).fillCircle(f.x, f.y, 48 + pulse * 3); o.lineStyle(5, 0x90e0ef).beginPath(); for (let n = 0; n <= 6; n++) o.lineTo(f.x + Math.cos(n * 1.047 + this.clock) * 52, f.y + Math.sin(n * 1.047 + this.clock) * 52); o.strokePath(); }
        if (role === 'rage' || role === 'frenzy') for (let n = 0; n < 8; n++) { const q = n * 0.785 + this.clock * 3, r = 30 + ((this.clock * 60 + n * 9) % 22); o.fillStyle(role === 'rage' ? 0xff3b30 : 0xffb703, 0.85).fillCircle(f.x + Math.cos(q) * r, f.y + Math.sin(q) * r, 6); }
        if (role === 'medic') for (let n = 0; n < 3; n++) { const up = (this.clock * 40 + n * 20) % 60, px = f.x + (n - 1) * 26, py = f.y - up; o.fillStyle(0x52ff8f, 1 - up / 70).fillRect(px - 3, py - 9, 6, 18).fillRect(px - 9, py - 3, 18, 6); }
        if (role === 'speedster') for (let n = 1; n < 4; n++) o.fillStyle(0xffd166, 0.4 / n).fillCircle(f.x - Math.cos(f.angle) * n * 24, f.y - Math.sin(f.angle) * n * 24, 20 - n * 3);
      }
    }
    const ahead = 0.31 * 540 / 0.62;
    const view = (me.dead === Infinity && w.fighters.find(f => f.team === me.team && f.dead <= 0)) || me;
    this.stream(view.x + Math.cos(view.angle) * ahead, view.y + Math.sin(view.angle) * ahead);
    this.cameras.main.setRotation(-Math.PI / 2 - view.angle).centerOn(view.x + Math.cos(view.angle) * ahead, view.y + Math.sin(view.angle) * ahead);
    this.fx = this.fx.filter(e => (e.t -= dt) > 0);
    for (const e of this.fx) o.fillStyle(e.color, 0.8).fillCircle(e.x, e.y, e.r);
    const t = Math.ceil(w.time);
    const teams = w.scores.length === 2, rival = Math.max(...w.scores.filter((_, i) => i !== me.team));
    this.top.setText(`${teams && w.fighters.length > 2 ? 'Your team' : 'You'} ${Math.floor(w.scores[me.team])}   ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}   ${teams ? 'Enemy' : 'Top rival'} ${Math.floor(rival)}\nFirst to ${w.target}`);
    const k = me.weapon, spare = me.slots.find(s => s !== k)!;
    const b = w.bomb;
    if (b) this.top.setText(`Round ${b.round}: you ${me.team === b.attack ? 'ATTACK' : 'DEFEND'}   ${w.scores[me.team]} - ${w.scores[1 - me.team]}\n${b.planted ? `Bomb explodes in ${Math.ceil(b.fuse)}` : `Time ${Math.ceil(b.clock)}`}`);
    if (w.kind === 'survival') this.top.setText(`Wave ${w.wave}\nEnemies left ${w.fighters.filter(f => f.team && f.dead <= 0).length}`);
    this.controls.abilityLabel.setText(me.active > 0 ? 'ON' : me.charge > 0 ? `${Math.ceil(me.charge)}` : 'Ability');
    this.info.setText(`${CHARACTERS[me.char].name} (${LEVELS[profile.level].name})\nHealth ${Math.ceil(me.hp)}\n${WEAPONS[k].name}  ${me.reloading ? 'reloading…' : `${me.ammo[k]} / ${me.reserve[k]}`}\nSpare: ${WEAPONS[spare].name}${me.dead > 0 ? me.dead === Infinity ? '\nEliminated: watching' : `\nRespawn in ${Math.ceil(me.dead)}` : me.heal > 0 ? '\nStand still…' : ''}`);
    if (w.over && !this.ended) this.showEnd();
  }
  private showEnd() {
    this.ended = true;
    const me = this.world.fighters[this.my], reward = record(MODES[profile.mode].name, this.world.winner === this.world.fighters[this.my].team && this.world.kind !== 'survival', me.kills, me.deaths);
    this.cameras.main.ignore(this.add.text(viewWidth(this.scale) / 2, 270, `+${reward.coins} coins${reward.done.length ? `\nCompleted: ${reward.done.slice(0, 2).join(', ')}` : ''}`, { fontSize: '24px', color: '#ffd166', align: 'center' }).setOrigin(0.5).setScrollFactor(0).setDepth(21));
    sfx(this.world.winner === this.world.fighters[this.my].team ? 'win' : 'lose', 0.12);
    const win = this.world.winner;
    this.cameras.main.ignore(this.add.rectangle(viewWidth(this.scale) / 2, 270, viewWidth(this.scale), 540, 0x101820, 0.8).setScrollFactor(0).setDepth(20));
    const title = this.add.text(viewWidth(this.scale) / 2, 210, this.world.kind === 'survival' ? `Waves survived: ${this.world.scores[0]}` : win === this.world.fighters[this.my].team ? 'Victory' : win < 0 ? 'Draw' : 'Defeat', { fontSize: '64px', fontStyle: 'bold' }).setOrigin(0.5).setScrollFactor(0).setDepth(21);
    this.cameras.main.ignore(title);
    // A short delay stops a held Fire button from skipping the result.
    this.time.delayedCall(800, () => { const again = this.add.text(viewWidth(this.scale) / 2, 330, 'Play again', { fontSize: '30px', backgroundColor: '#e4572e', padding: { x: 28, y: 14 } })
      .setOrigin(0.5).setScrollFactor(0).setDepth(21).setInteractive().once('pointerdown', () => this.scene.start(this.net ? 'menu' : 'game'));
      const home = this.add.text(viewWidth(this.scale) / 2, 410, 'Main menu', { fontSize: '26px', backgroundColor: '#2b2d42', padding: { x: 24, y: 12 } })
        .setOrigin(0.5).setScrollFactor(0).setDepth(21).setInteractive().on('pointerup', () => this.scene.start('menu'));
      this.cameras.main.ignore([again, home]); });
  }
}
