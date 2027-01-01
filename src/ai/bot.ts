import { LEVELS } from '../config/difficulty';
import { CHARACTERS, BLAST } from '../config/characters';
import { GUNS as WEAPONS } from '../config/rules';
import { Vec, dist, lineOfSight } from '../core/geometry';
import { World, Input, idle, SIGHT } from '../core/world';
import { objective } from '../core/objectives';
import { findPath } from './path';

export class Bot {
  private lastSeen: Vec | null = null; private path: Vec[] = []; private repath = 0; private seen = 0; private error = 0;
  private cover: Vec | null = null; private target = -1; private clock = 0; private foeWas: Vec | null = null;
  constructor(private id: number, private level = 2) { this.repath = id * 0.06; } // bots plan on different frames
  think(world: World, dt: number): Input {
    const me = world.fighters[this.id], out = idle(), skill = LEVELS[this.level];
    this.clock += dt;
    // Go for the closest enemy, strongly preferring one in view.
    const mates = world.fighters.filter(o => o.team === me.team && o !== me && o.dead <= 0);
    // Focus fire: prefer the enemy a teammate is already fighting.
    const rank = (o: typeof me) => dist(me, o) - (mates.some(m => world.focus[m.id] === o.id) ? 250 : 0) + (dist(me, o) < 800 && !world.hidden(o, me) && lineOfSight(world.level, me, o) ? 0 : 600);
    const foe = world.fighters.filter(o => o.team !== me.team && o.dead <= 0).sort((a, b) => rank(a) - rank(b))[0];
    if (foe && foe.id !== this.target) { this.target = foe.id; this.seen = 0; this.lastSeen = null; this.foeWas = null; }
    world.focus[me.id] = foe && me.dead <= 0 ? foe.id : -1;
    if (me.dead > 0 || !foe) { this.path = []; this.foeWas = null; this.seen = 0; this.repath = 0; return out; }
    const hidden = world.hidden(foe, me), sight = !hidden && dist(me, foe) < skill.sight && world.canSee(me, foe);
    // A vanished enemy is chased to where they were last known to be.
    if (!hidden || !this.lastSeen) this.lastSeen = { x: foe.x, y: foe.y };
    this.seen = sight ? this.seen + dt : 0;
    const [near, far] = [...me.slots].sort((a, b) => WEAPONS[a].range - WEAPONS[b].range);
    const want = dist(me, foe) < 170 ? near : far;
    if (me.weapon !== want && me.ammo[want] + me.reserve[want] > 0 && !me.reloading) out.swap = true;
    if (!me.ammo[me.weapon]) out.reload = true;

    let goal: Vec = this.lastSeen;
    const health = world.pickups.find(p => p.type === 'health' && !p.wait);
    const dry = me.slots.every(i => me.ammo[i] + me.reserve[i] < WEAPONS[i].mag / 2);
    const ammo = world.pickups.filter(p => p.type === 'ammo' && !p.wait).sort((a, b) => dist(me, a) - dist(me, b))[0];
    if (me.hp < CHARACTERS[me.char].hp * skill.retreat && health) goal = health;
    else if (dry && ammo) goal = ammo;
    else if (me.reloading && skill.cover) { // searching for cover is costly, so only when re-planning
      if (this.repath <= dt || !this.cover) this.cover = world.level.cover.filter(c => dist(me, c) < 400).filter(c => !lineOfSight(world.level, c, foe)).sort((a, b) => dist(me, a) - dist(me, b))[0] ?? goal;
      goal = this.cover;
    }

    const job = objective(world, me);
    if (job && (job.urgent || (goal === this.lastSeen && !(sight && dist(me, foe) < 250)))) goal = job.at;
    // Badly hurt with no medkit in reach: fall back to the nearest teammate.
    const friend = [...mates].sort((a, b) => dist(me, a) - dist(me, b))[0];
    if (goal === this.lastSeen && friend && me.hp < CHARACTERS[me.char].hp * 0.3 && dist(me, friend) > 120) goal = friend;
    this.repath -= dt;
    if (this.repath <= 0) { this.path = findPath(world.level, me, goal); this.repath = 0.4; this.error = (Math.random() - 0.5) * skill.error; }
    const holding = goal === this.lastSeen && sight && dist(me, foe) < 260;
    while (this.path.length && dist(me, this.path[0]) < 8) this.path.shift();
    const next = this.path[0] ?? goal;
    if (!holding && dist(me, next) > 4) { out.mx = (next.x - me.x) / dist(me, next); out.my = (next.y - me.y) / dist(me, next); }
    if (skill.ability) {
      if (me.hp < 45 && me.items.medkit && !sight && !me.kit) out.use = 'medkit';
      else if (sight && me.items.frag && dist(me, foe) > 200 && dist(me, foe) < 340 && Math.random() < dt * 0.3) out.use = 'frag';
    }
    const id = CHARACTERS[me.char].id, low = me.hp < CHARACTERS[me.char].hp * 0.6;
    out.ability = skill.ability && (id === 'medic' ? low : id === 'speedster' ? !sight : id === 'tank' || id === 'assassin' ? sight && low
      : id === 'scout' ? hidden : sight && dist(me, foe) > 90 && dist(me, foe) < 220);
    if (sight && this.seen >= skill.reaction) {
      // Leading shots: aim where a moving target will be when the bullet arrives.
      const flight = skill.lead && this.foeWas ? dist(me, foe) / WEAPONS[me.weapon].speed / dt : 0, was = this.foeWas ?? foe;
      out.aim = Math.atan2(foe.y + (foe.y - was.y) * flight - me.y, foe.x + (foe.x - was.x) * flight - me.x) + this.error;
      out.fire = dist(me, foe) < Math.min(SIGHT, WEAPONS[me.weapon].range) && this.clock % 1 < skill.trigger;
      if (holding && skill.strafe) { // sidestep while shooting, changing direction often
        const side = (this.clock % 1.6 < 0.8 ? 1 : -1) * skill.strafe;
        out.mx = -Math.sin(out.aim) * side; out.my = Math.cos(out.aim) * side;
      }
    }
    this.foeWas = { x: foe.x, y: foe.y };
    const bomb = skill.dodge && world.bombs.find(b => b.owner !== me.id && dist(me, b) < BLAST.radius + 20);
    if (bomb) { const d = dist(me, bomb) || 1; out.mx = (me.x - bomb.x) / d; out.my = (me.y - bomb.y) / d; }
    // Healing needs the fighter to stay put.
    const onHealth = world.pickups.some(p => dist(me, p) < 20 && world.usable(me, p));
    if (!bomb && !sight && (me.kit || onHealth)) { out.mx = 0; out.my = 0; }
    return out;
  }
}
