// Domination zones and flags. Pure rules, run by the World each step.
import type { World, Fighter } from './world';
import { CHARACTERS } from '../config/characters';
import { GUNS as WEAPONS } from '../config/rules';
import { Vec, dist, solid } from './geometry';
export const ZONE_RADIUS = 110;
export type Zone = Vec & { owner: number; taker: number; progress: number };
export type Flag = Vec & { team: number; home: Vec; carrier: number; dropped: number };
export type Bomb = { sites: Vec[]; planted: Vec | null; progress: number; fuse: number; clock: number; round: number; attack: number };
export const SITE_RADIUS = 80;
function newRound(w: World, b: Bomb) {
  Object.assign(b, { round: b.round + 1, planted: null, progress: 0, clock: 90 });
  b.attack = b.round > 3 ? 1 : 0; // sides swap after three rounds
  w.bullets = []; w.bombs = []; w.nades = []; w.smokes = []; w.turrets = [];
  for (const f of w.fighters) w.reset(f);
}
function updateBomb(w: World, b: Bomb, dt: number) {
  const alive = (team: number) => w.fighters.filter(f => f.team === team && f.dead <= 0);
  const attackers = alive(b.attack), defenders = alive(1 - b.attack);
  let winner = -1;
  if (!b.planted) {
    const planter = attackers.find(f => b.sites.some(s => dist(f, s) < SITE_RADIUS));
    b.progress = planter ? b.progress + dt / 3 : 0;
    if (planter && b.progress >= 1) { b.planted = { x: planter.x, y: planter.y }; b.progress = 0; b.fuse = 30; }
    else if (!attackers.length || (b.clock -= dt) <= 0) winner = 1 - b.attack;
    else if (!defenders.length) winner = b.attack;
  } else {
    const defusing = defenders.some(f => dist(f, b.planted!) < 45);
    b.progress = defusing ? b.progress + dt / 5 : 0;
    if (b.progress >= 1 || (!defenders.length && !attackers.length)) winner = 1 - b.attack;
    else if (!defenders.length || (b.fuse -= dt) <= 0) winner = b.attack;
  }
  if (winner < 0) return;
  w.scores[winner]++;
  if (w.scores[winner] < w.target) newRound(w, b);
}
function updateSurvival(w: World) {
  const [me, ...enemies] = w.fighters;
  if (me.dead > 0) { w.over = true; return; }
  if (enemies.some(f => f.dead <= 0)) return;
  if (w.wave) { w.scores[0]++; me.hp = Math.min(CHARACTERS[me.char].hp, me.hp + 40); me.reserve = WEAPONS.map(g => g.reserve); }
  w.wave++;
  enemies.slice(0, Math.min(w.wave, enemies.length)).forEach(f => {
    w.reset(f);
    f.hp = Math.round(f.hp * Math.min(1, 0.45 + w.wave * 0.08)); // early waves are fragile
  });
}
export function setup(w: World, kind: string) {
  const { cols, rows, spawns } = w.level;
  const open = (x: number, y: number) => { while (solid(w.level, x, y, 30)) x += 40; return { x, y }; };
  if (kind === 'dom') w.zones = [0.25, 0.5, 0.75].map(f => ({ ...open(cols * 40 * f + 20, rows * 20 + 20), owner: -1, taker: -1, progress: 0 }));
  if (kind === 'bomb') w.bomb = { sites: [0.3, 0.7].map(f => open(cols * 40 * f, rows * 14)), planted: null, progress: 0, fuse: 0, clock: 90, round: 1, attack: 0 };
  if (kind === 'survival') for (const f of w.fighters.slice(1)) f.dead = Infinity;
  if (kind === 'ctf') w.flags = [spawns[0], spawns[3]].map((s, team) => ({ ...s, home: { ...s }, team, carrier: -1, dropped: 0 }));
}
export function update(w: World, dt: number) {
  if (w.bomb) updateBomb(w, w.bomb, dt);
  if (w.kind === 'survival') updateSurvival(w);
  const alive = w.fighters.filter(f => f.dead <= 0);
  for (const z of w.zones) {
    const teams = [...new Set(alive.filter(f => dist(f, z) < ZONE_RADIUS).map(f => f.team))];
    if (teams.length === 1 && teams[0] !== z.owner) { // contested zones freeze
      if (z.taker !== teams[0]) { z.taker = teams[0]; z.progress = 0; }
      if ((z.progress += dt / 3) >= 1) { z.owner = z.taker; z.progress = 0; }
    } else if (!teams.length || teams[0] === z.owner) z.progress = Math.max(0, z.progress - dt / 3);
    if (z.owner >= 0) w.scores[z.owner] += dt * 0.5;
  }
  for (const flag of w.flags) {
    const goHome = () => Object.assign(flag, flag.home, { carrier: -1, dropped: 0 });
    const holder = flag.carrier >= 0 ? w.fighters[flag.carrier] : undefined;
    if (holder) {
      flag.x = holder.x; flag.y = holder.y;
      const own = w.flags[holder.team];
      if (holder.dead > 0) { flag.carrier = -1; flag.dropped = 15; }
      else if (own.carrier < 0 && !own.dropped && dist(holder, own.home) < 50) { w.scores[holder.team]++; goHome(); }
      continue;
    }
    if (flag.dropped && (flag.dropped = Math.max(0, flag.dropped - dt)) === 0) goHome();
    const touch = alive.find(f => dist(f, flag) < 34 && (f.team !== flag.team || flag.dropped > 0));
    if (touch) { if (touch.team === flag.team) goHome(); else { flag.carrier = touch.id; flag.dropped = 0; } }
  }
}
/** Where a bot should head to help its team, and whether it must not stop to fight. */
export function objective(w: World, me: Fighter): { at: Vec; urgent: boolean } | null {
  const b = w.bomb;
  if (b) {
    if (b.planted) return { at: b.planted, urgent: me.team !== b.attack };
    return { at: b.sites[(me.team === b.attack ? b.round : me.id) % 2], urgent: false };
  }
  if (w.zones.length) {
    const wanted = w.zones.filter(z => z.owner !== me.team);
    const list = wanted.length ? wanted : w.zones;
    return { at: list[me.id % list.length], urgent: false };
  }
  if (!w.flags.length) return null;
  const own = w.flags[me.team], theirs = w.flags[1 - me.team];
  if (theirs.carrier === me.id) return { at: own.home, urgent: true };
  if (own.carrier >= 0 || own.dropped) return { at: own, urgent: false };
  return { at: me.id % 3 === 0 ? own.home : theirs, urgent: false };
}
