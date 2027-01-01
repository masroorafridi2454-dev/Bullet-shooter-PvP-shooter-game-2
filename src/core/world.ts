// Pure simulation: no Phaser, no DOM. A future match server can run this file unchanged.
import { GUNS as WEAPONS, RULES } from '../config/rules';
import { loadLevel, Level, Rect } from '../maps/levels';
import * as goals from './objectives';
import { MODES } from '../config/modes';
import { CHARACTERS, BLAST } from '../config/characters';
import { Vec, dist, solid, moveCircle, lineOfSight } from './geometry';
export type Input = { mx: number; my: number; aim: number | null; fire: boolean; reload: boolean; swap: boolean; ability: boolean; use?: Gadget; take?: boolean };
export type Gadget = 'frag' | 'smoke' | 'flash' | 'mine' | 'medkit';
export const idle = (): Input => ({ mx: 0, my: 0, aim: null, fire: false, reload: false, swap: false, ability: false });
export type Fighter = Vec & { id: number; angle: number; hp: number; kills: number; deaths: number; weapon: number; slots: number[];
  ammo: number[]; reserve: number[]; cooldown: number; reloading: number; dead: number; team: number; want: boolean; armor: number; plate: number; heal: number; kit: boolean; load: number[]; slow: number; char: number; blind: number; items: Record<Gadget, number>; charge: number; active: number };
export type Bullet = Vec & { vx: number; vy: number; left: number; damage: number; owner: number; gun: number };
export type Event = { type: 'shot' | 'hit' | 'kill' | 'pick' | 'boom' | 'flash' | 'smoke' | 'ability' | 'shatter'; x: number; y: number; id: number; by?: number; amount?: number };

const loadout = (char: number, load = [0, 1]) => ({ char, load, want: false, armor: 0, plate: 0, heal: 0, kit: false, slow: 0, blind: 0, items: { frag: 2, smoke: 1, flash: 1, mine: 1, medkit: 1 } as Record<Gadget, number>, charge: 0, active: 0, hp: CHARACTERS[char].hp as number, weapon: load[0], slots: [...load], ammo: WEAPONS.map(w => w.mag), reserve: WEAPONS.map(w => w.reserve), cooldown: 0, reloading: 0, dead: 0 });
const PICK_TIME = { health: 2.5, ammo: 1.5, gun: 2, vest1: 2, vest2: 3, vest3: 4 };
export class World {
  fighters: Fighter[];
  bombs: (Vec & { fuse: number; owner: number })[] = [];
  nades: (Vec & { kind: Gadget; vx: number; vy: number; t: number; owner: number })[] = []; smokes: (Vec & { t: number })[] = []; turrets: (Vec & { owner: number; life: number; wait: number })[] = [];
  bullets: Bullet[] = [];
  level: Level; pickups: (Level['pickups'][number] & { wait: number; gun?: number; ammo?: number; reserve?: number })[];
  events: Event[] = [];
  time = RULES.seconds;
  over = false;
  pace = 1;
  scores: number[]; target: number; private duel: boolean; private kills: boolean; kind: string; wave = 0; focus: number[] = []; bomb: goals.Bomb | null = null;
  zones: goals.Zone[] = []; flags: goals.Flag[] = [];
  constructor(private random = Math.random, chars: number[] = [], map = 0, mode = 0, guns: number[][] = []) {
    this.level = loadLevel(map);
    this.pickups = this.level.pickups.map((p, n) => ({ ...p, wait: 0, gun: p.type === 'gun' ? (n * 13 + map * 5 + 2) % WEAPONS.length : undefined }));
    const { teams, target, kind } = MODES[mode];
    this.kills = kind === 'dm'; this.kind = kind;
    if (kind === 'bomb' || kind === 'survival') this.time = Infinity; // rounds and waves keep their own pace
    this.target = target; this.scores = [...new Set(teams)].map(() => 0); this.duel = this.scores.length === 2;
    this.fighters = teams.map((team, id) => {
      const s = this.start(id, team, teams.slice(0, id).filter(t => t === team).length);
      return { id, team, ...s, angle: this.facing(team, s.y), kills: 0, deaths: 0, ...loadout(chars[id] ?? 0, guns[id]) };
    });
    goals.setup(this, kind);
  }
  /** Opening position: k is the fighter's place within the team. */
  private start(id: number, team: number, k: number) {
    const s = this.duel ? this.level.spawns[team * 3 + k % 3] : this.level.spawns[id % 6];
    return { x: s.x + (this.duel ? Math.floor(k / 3) * 40 : 0), y: s.y };
  }
  reset(f: Fighter) {
    Object.assign(f, this.start(f.id, f.team, this.fighters.slice(0, f.id).filter(o => o.team === f.team).length), loadout(f.char, f.load));
    f.angle = this.facing(f.team, f.y);
  }
  private facing(team: number, y: number) {
    const up = this.duel ? team === 0 : y > this.level.rows * 20;
    return up ? -Math.PI / 2 : Math.PI / 2;
  }
  /** Winning team, or -1 for a draw. */
  get winner() { const top = Math.max(...this.scores), best = this.scores.indexOf(top); return this.scores.lastIndexOf(top) === best ? best : -1; }
  /** Sight is lost when blinded, behind a wall, or through smoke. */
  canSee(a: Fighter, b: Vec) {
    const blocked = this.smokes.some(s => {
      const dx = b.x - a.x, dy = b.y - a.y, k = Math.max(0, Math.min(1, ((s.x - a.x) * dx + (s.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(a.x + dx * k - s.x, a.y + dy * k - s.y) < 90;
    });
    return !a.blind && !blocked && lineOfSight(this.level, a, b);
  }
  private useGadget(f: Fighter, kind: Gadget) {
    if (!f.items[kind]) return;
    if (kind === 'medkit') {
      const max = CHARACTERS[f.char].hp;
      if (f.hp < max) f.kit = true; // applied once the fighter has stood still long enough
      return;
    } else {
      const speed = kind === 'mine' ? 0 : 420;
      this.nades.push({ kind, x: f.x, y: f.y, vx: Math.cos(f.angle) * speed, vy: Math.sin(f.angle) * speed, t: kind === 'mine' ? 1 : 0.8, owner: f.id });
    }
    f.items[kind]--;
  }
  private blast(at: Vec, owner: number, radius: number, damage: number) {
    this.events.push({ type: 'boom', x: at.x, y: at.y, id: owner });
    for (const t of this.fighters) if (t.team !== this.fighters[owner].team && dist(t, at) <= radius && lineOfSight(this.level, at, t)) this.damage(t, damage, owner);
    for (const w of [...this.level.walls]) if (w.hp && dist({ x: w.x + w.w / 2, y: w.y + w.h / 2 }, at) <= radius) this.hitWall(w, damage, owner);
  }
  private gadgets(dt: number) {
    this.turrets = this.turrets.filter(t => {
      const team = this.fighters[t.owner].team;
      const foe = this.fighters.find(f => f.team !== team && f.dead <= 0 && dist(f, t) < 360 && f.active <= 0 && lineOfSight(this.level, t, f));
      if ((t.wait -= dt) <= 0 && foe) {
        const a = Math.atan2(foe.y - t.y, foe.x - t.x); t.wait = 0.5;
        this.bullets.push({ x: t.x, y: t.y, vx: Math.cos(a) * 800, vy: Math.sin(a) * 800, left: 380, damage: 8, owner: t.owner, gun: 2 });
      }
      return (t.life -= dt) > 0;
    });
    this.smokes = this.smokes.filter(s => (s.t -= dt) > 0);
    this.nades = this.nades.filter(n => {
      if (!solid(this.level, n.x + n.vx * dt, n.y + n.vy * dt, 4)) { n.x += n.vx * dt; n.y += n.vy * dt; }
      if ((n.t -= dt) > 0) return true;
      const team = this.fighters[n.owner].team;
      if (n.kind === 'mine' && !this.fighters.some(f => f.team !== team && f.dead <= 0 && dist(f, n) < 60)) return true;
      if (n.kind === 'frag' || n.kind === 'mine') this.blast(n, n.owner, 120, 80);
      else if (n.kind === 'smoke') { this.smokes.push({ x: n.x, y: n.y, t: 7 }); this.events.push({ type: 'smoke', x: n.x, y: n.y, id: n.owner }); }
      else for (const f of (this.events.push({ type: 'flash', x: n.x, y: n.y, id: n.owner }), this.fighters)) if (f.team !== team && f.dead <= 0 && dist(f, n) < 240 && lineOfSight(this.level, n, f)) f.blind = 2.5;
      return false;
    });
  }
  usable(f: Fighter, p: World['pickups'][number]) {
    if (p.wait) return false;
    if (p.type === 'health') return f.hp < CHARACTERS[f.char].hp;
    if (p.type === 'ammo') return f.slots.some(k => f.reserve[k] < WEAPONS[k].reserve);
    if (p.type === 'gun') return f.slots.includes(p.gun!) ? f.reserve[p.gun!] < WEAPONS[p.gun!].reserve : f.want;
    const level = +p.type.slice(4);
    return level > f.armor || (level === f.armor && f.plate < level * 50);
  }
  private take(f: Fighter, p: World['pickups'][number]) {
    if (p.type === 'health') f.hp = Math.min(CHARACTERS[f.char].hp, f.hp + 50);
    else if (p.type === 'ammo') f.reserve = WEAPONS.map(x => x.reserve);
    else if (p.type === 'gun') {
      const id = p.gun!;
      if (f.slots.includes(id)) f.reserve[id] = WEAPONS[id].reserve;
      else { // the gun in hand is left behind, with its ammunition, for anyone to take
        const old = f.weapon;
        f.slots[f.slots.indexOf(old)] = id; f.weapon = id; f.reloading = 0; f.want = false;
        f.ammo[id] = p.ammo ?? WEAPONS[id].mag; f.reserve[id] = p.reserve ?? WEAPONS[id].reserve;
        Object.assign(p, { gun: old, ammo: f.ammo[old], reserve: f.reserve[old] });
        this.events.push({ type: 'pick', x: f.x, y: f.y, id: f.id });
        return;
      }
    } else { f.armor = +p.type.slice(4); f.plate = f.armor * 50; }
    p.wait = RULES.pickupRespawn;
  }
  startReload(f: Fighter) {
    const w = WEAPONS[f.weapon];
    if (!f.reloading && f.ammo[f.weapon] < w.mag && f.reserve[f.weapon] > 0) f.reloading = w.reload;
  }
  /** True when an enemy cannot see f: invisible and the watcher is not tracking. */
  hidden(f: Fighter, watcher: Fighter) { return f.team !== watcher.team && f.active > 0 && CHARACTERS[f.char].id === 'assassin' && !this.tracking(watcher); }
  tracking(f: Fighter) { return f.active > 0 && CHARACTERS[f.char].id === 'scout'; }
  private useAbility(f: Fighter) {
    const c = CHARACTERS[f.char];
    if (c.id === 'medic') { // burst heal for nearby allies, then steady regeneration
      const hurt = this.fighters.filter(o => o.team === f.team && o.dead <= 0 && dist(o, f) < 150 && o.hp < CHARACTERS[o.char].hp);
      for (const o of hurt) o.hp = Math.min(CHARACTERS[o.char].hp, o.hp + 50);
    }
    if (c.id === 'demolitionist') // three charges walking forward
      for (const [n, d] of [90, 170, 250].entries()) this.bombs.push({ x: f.x + Math.cos(f.angle) * d, y: f.y + Math.sin(f.angle) * d, fuse: 0.35 + n * 0.18, owner: f.id });
    if (c.id === 'frenzy') { f.ammo[f.weapon] = WEAPONS[f.weapon].mag; f.reloading = 0; }
    if (c.id === 'turret') this.turrets = [...this.turrets.filter(t => t.owner !== f.id), { x: f.x, y: f.y, owner: f.id, life: 8, wait: 0.5 }];
    if (c.id === 'frost') {
      const caught = this.fighters.filter(o => o.team !== f.team && o.dead <= 0 && dist(o, f) < 280);
      for (const o of caught) { o.slow = 3; this.damage(o, 15, f.id); }
    }
    this.events.push({ type: 'ability', x: f.x, y: f.y, id: f.id });
    f.active = c.duration; f.charge = c.cooldown;
  }
  step(dt: number, inputs: Input[]) {
    if (this.over) return;
    this.time = Math.max(0, this.time - dt);
    for (const f of this.fighters) {
      const i = inputs[f.id] ?? idle();
      if (f.dead > 0) { f.dead -= dt; if (f.dead <= 0) this.respawn(f); continue; }
      const c = CHARACTERS[f.char], speed = this.pace * (f.slow > 0 ? 0.5 : 1) * (c.id === 'assassin' && f.active > 0 ? 1.3 : 1) * c.speed * (c.id === 'speedster' && f.active > 0 ? 1.8 : 1);
      if (c.id === 'medic' && f.active > 0) f.hp = Math.min(c.hp, f.hp + 8 * dt);
      f.charge = Math.max(0, f.charge - dt); f.active = Math.max(0, f.active - dt);
      const len = Math.max(1, Math.hypot(i.mx, i.my));
      moveCircle(this.level, f, i.mx / len * speed * dt, i.my / len * speed * dt, RULES.radius);
      if (i.aim !== null) f.angle = i.aim; else if (i.mx || i.my) { // turn towards the stick instead of snapping
        const d = Math.atan2(i.my, i.mx) - f.angle, turn = Math.atan2(Math.sin(d), Math.cos(d));
        f.angle += Math.max(-9 * dt, Math.min(9 * dt, turn));
      }
      if (i.swap) { f.weapon = f.slots.find(s => s !== f.weapon)!; f.reloading = 0; f.cooldown = Math.max(f.cooldown, 0.25); }
      if (i.ability && !f.charge) this.useAbility(f);
      if (i.use) this.useGadget(f, i.use);
      f.blind = Math.max(0, f.blind - dt); f.slow = Math.max(0, f.slow - dt);
      f.cooldown = Math.max(0, f.cooldown - dt);
      const w = WEAPONS[f.weapon], k = f.weapon;
      if (f.reloading > 0) {
        f.reloading = Math.max(0, f.reloading - dt);
        if (!f.reloading) { const n = Math.min(w.mag - f.ammo[k], f.reserve[k]); f.ammo[k] += n; f.reserve[k] -= n; }
      }
      if (i.reload) this.startReload(f);
      if (i.fire && !f.cooldown && !f.reloading) {
        if (!f.ammo[k]) this.startReload(f);
        else {
          f.ammo[k]--; f.cooldown = w.delay * (c.id === 'frenzy' && f.active > 0 ? 0.5 : 1);
          if (c.id === 'assassin') f.active = 0;
          for (let p = 0; p < w.pellets; p++) {
            const a = f.angle + (this.random() - 0.5) * 2 * w.spread;
            // Starts at the body centre so nobody can shoot through a wall from point blank.
            this.bullets.push({ x: f.x, y: f.y, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, left: w.range, damage: w.damage * (c.id === 'rage' && f.active > 0 ? 1.5 : 1), owner: f.id, gun: k });
          }
          this.events.push({ type: 'shot', x: f.x + Math.cos(f.angle) * 34, y: f.y + Math.sin(f.angle) * 34, id: f.id });
        }
      }
      const still = !i.mx && !i.my;
      const station = still ? this.pickups.find(p => dist(f, p) < 28 && this.usable(f, p)) : undefined;
      if (!still) f.kit = f.want = false;
      if (i.take) f.want = true;
      f.heal = station || f.kit ? f.heal + dt / (station ? PICK_TIME[station.type] : 2.5) : 0;
      if (f.heal >= 1) {
        if (station) this.take(f, station); else { f.hp = Math.min(c.hp, f.hp + 50); f.items.medkit--; f.kit = false; }
        f.heal = 0;
      }
    }
    // Bodies push apart so fighters never stack on one spot.
    for (const a of this.fighters) for (const b of this.fighters) {
      const d = dist(a, b);
      if (a.id >= b.id || a.dead > 0 || b.dead > 0 || d >= RULES.radius * 2) continue;
      const push = (RULES.radius * 2 - d) / 2, x = d ? (a.x - b.x) / d : 1, y = d ? (a.y - b.y) / d : 0;
      moveCircle(this.level, a, x * push, y * push, RULES.radius); moveCircle(this.level, b, -x * push, -y * push, RULES.radius);
    }
    for (const p of this.pickups) p.wait = Math.max(0, p.wait - dt);
    goals.update(this, dt);
    for (const d of this.level.walls) if (d.kind === 'door') // slides open while anyone is close
      d.open = this.fighters.some(f => f.dead <= 0 && Math.hypot(f.x - (d.x + d.w / 2), f.y - (d.y + d.h / 2)) < 110);
    this.gadgets(dt);
    this.bombs = this.bombs.filter(m => {
      if ((m.fuse -= dt) > 0) return true;
      this.events.push({ type: 'boom', x: m.x, y: m.y, id: m.owner });
      for (const t of this.fighters) if (t.team !== this.fighters[m.owner].team && dist(t, m) <= BLAST.radius && lineOfSight(this.level, m, t)) this.damage(t, BLAST.damage, m.owner);
      for (const w of [...this.level.walls]) if (w.hp && dist({ x: w.x + w.w / 2, y: w.y + w.h / 2 }, m) <= BLAST.radius) this.hitWall(w, BLAST.damage, m.owner);
      return false;
    });
    this.bullets = this.bullets.filter(b => this.fly(b, dt));
    if (!this.time || this.scores.some(n => n >= this.target)) this.over = true;
  }
  private fly(b: Bullet, dt: number) {
    const travel = Math.min(b.left, Math.hypot(b.vx, b.vy) * dt), n = Math.max(1, Math.ceil(travel / 8)), a = Math.atan2(b.vy, b.vx);
    for (let s = 0; s < n; s++) {
      b.x += Math.cos(a) * travel / n; b.y += Math.sin(a) * travel / n;
      if (solid(this.level, b.x, b.y, 0, false, true)) {
        const wall = this.level.walls.find(w => w.hp && b.x >= w.x - 1 && b.x <= w.x + w.w + 1 && b.y >= w.y - 1 && b.y <= w.y + w.h + 1);
        if (wall) this.hitWall(wall, b.damage, b.owner);
        if (WEAPONS[b.gun].base === 7) this.blast(b, b.owner, 70, 20);
        return false;
      }
      const t = this.fighters.find(f => f.team !== this.fighters[b.owner].team && f.dead <= 0 && dist(f, b) <= RULES.radius);
      if (t) { this.damage(t, b.damage, b.owner); if (WEAPONS[b.gun].base === 7) this.blast(b, b.owner, 70, 20); return false; }
    }
    b.left -= travel;
    return b.left > 0;
  }
  private hitWall(wall: Rect, amount: number, by: number) {
    if ((wall.hp! -= amount) > 0 || !this.level.walls.includes(wall)) return;
    this.level.walls.splice(this.level.walls.indexOf(wall), 1);
    if (wall.kind !== 'barrel') return;
    const c = { x: wall.x + wall.w / 2, y: wall.y + wall.h / 2 };
    this.events.push({ type: 'boom', x: c.x, y: c.y, id: by });
    // Barrels hurt everyone nearby, including whoever shot them.
    for (const t of this.fighters) if (dist(t, c) <= BLAST.radius && lineOfSight(this.level, c, t)) this.damage(t, BLAST.damage, by);
    for (const w of [...this.level.walls]) if (w.hp && dist({ x: w.x + w.w / 2, y: w.y + w.h / 2 }, c) <= BLAST.radius) this.hitWall(w, BLAST.damage, by);
  }
  damage(t: Fighter, amount: number, by: number) {
    if (t.dead > 0) return;
    if (t.active > 0 && CHARACTERS[t.char].id === 'tank') amount *= 0.2;
    if (t.plate > 0) { // the vest soaks part of each hit until it breaks
      const soaked = Math.min(t.plate, amount * [0, 0.25, 0.4, 0.55][t.armor]);
      t.plate -= soaked; amount -= soaked;
      if (t.plate <= 0) { t.armor = 0; t.plate = 0; this.events.push({ type: 'shatter', x: t.x, y: t.y, id: t.id }); }
    }
    t.hp = Math.max(0, t.hp - amount);
    this.events.push({ type: 'hit', x: t.x, y: t.y, id: t.id, by, amount });
    if (!t.hp) { t.dead = this.kind === 'bomb' || this.kind === 'survival' ? Infinity : RULES.respawn; t.deaths++; const killer = this.fighters[by];
      if (killer.team !== t.team) { killer.kills++; if (this.kills) this.scores[killer.team]++; }
      else if (this.duel && this.kills) this.scores[1 - t.team]++; // own barrel
      this.events.push({ type: 'kill', x: t.x, y: t.y, id: t.id, by });
    }
  }
  respawn(f: Fighter) {
    const enemies = this.fighters.filter(o => o.team !== f.team && o.dead <= 0);
    const spots = this.duel ? this.level.spawns.slice(f.team * 3, f.team * 3 + 3) : this.level.spawns;
    const score = (s: Vec) => Math.min(9999, ...enemies.map(o => dist(o, s) + (lineOfSight(this.level, o, s) ? 0 : 1000)));
    const spot = [...spots].sort((a, b) => score(b) - score(a))[0];
    Object.assign(f, spot, loadout(f.char, f.load));
    f.angle = this.facing(f.team, f.y);
  }
}
/** How far ahead the screen shows. */
export const SIGHT = 660;
/** The aim line: how far it reaches, and the enemy it touches, if any. */
export function laser(w: World, f: Fighter) {
  let length = 0;
  for (; length < Math.min(SIGHT, WEAPONS[f.weapon].range); length += 6) {
    const p = { x: f.x + Math.cos(f.angle) * length, y: f.y + Math.sin(f.angle) * length };
    if (solid(w.level, p.x, p.y, 0, false, true)) break;
    const target = w.fighters.find(t => t.team !== f.team && t.dead <= 0 && !w.hidden(t, f) && dist(t, p) <= RULES.radius && w.canSee(f, t));
    if (target) return { length, target };
  }
  return { length, target: undefined };
}
/** Auto aim: the angle to the nearest visible enemy standing close to the aim line. */
export function magnet(w: World, f: Fighter) {
  const c = Math.cos(f.angle), n = Math.sin(f.angle);
  const off = (t: Fighter) => Math.abs((t.y - f.y) * c - (t.x - f.x) * n);
  const t = w.fighters.filter(t => t.team !== f.team && t.dead <= 0 && !w.hidden(t, f) && (t.x - f.x) * c + (t.y - f.y) * n > 0
    && off(t) < 80 && dist(f, t) < Math.min(SIGHT, WEAPONS[f.weapon].range) && w.canSee(f, t)).sort((a, b) => off(a) - off(b))[0];
  return t ? Math.atan2(t.y - f.y, t.x - f.x) : null;
}
