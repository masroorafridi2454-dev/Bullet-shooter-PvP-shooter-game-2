// The host runs the match; guests receive snapshots. Pure functions, so they can be tested.
import type { World, Input, Event } from '../core/world';
import type { Rect } from '../maps/levels';
export type Setup = { map: number; mode: number; chars: number[]; guns: number[][]; humans: number[]; pace: number; time: number; target: number };
const FIELDS = ['x', 'y', 'angle', 'hp', 'kills', 'deaths', 'weapon', 'slots', 'cooldown', 'reloading', 'dead', 'charge', 'active', 'armor', 'plate', 'heal', 'blind', 'slow', 'kit', 'want', 'items'] as const;
const finite = (n: number) => n === Infinity ? -1 : n;
const breakables = new WeakMap<World, Rect[]>();
/** Call once per world, before anything can be destroyed. */
export const track = (w: World) => breakables.set(w, w.level.walls.filter(r => r.hp));
export function pack(w: World, events: Event[]) {
  return {
    f: w.fighters.map(f => ({ v: FIELDS.map(k => k === 'dead' ? finite(f.dead) : f[k]), a: f.slots.map(k => [k, f.ammo[k], f.reserve[k]]) })),
    p: w.pickups.flatMap((p, i) => p.wait || p.ammo !== undefined ? [[i, p.wait, p.gun ?? -1, p.ammo ?? -1, p.reserve ?? -1]] : []),
    gone: breakables.get(w)!.flatMap((r, i) => w.level.walls.includes(r) ? [] : [i]),
    open: w.level.walls.filter(r => r.kind === 'door').map(r => !!r.open),
    bullets: w.bullets, bombs: w.bombs, nades: w.nades, smokes: w.smokes, turrets: w.turrets, zones: w.zones, flags: w.flags, bomb: w.bomb,
    scores: w.scores, time: finite(w.time), wave: w.wave, over: w.over, events,
  };
}
export type Snapshot = ReturnType<typeof pack>;
export function unpack(w: World, s: Snapshot) {
  s.f.forEach(({ v, a }, n) => {
    const f = w.fighters[n] as any;
    FIELDS.forEach((k, i) => { f[k] = k === 'dead' && v[i] === -1 ? Infinity : v[i]; });
    for (const [k, ammo, reserve] of a) { f.ammo[k] = ammo; f.reserve[k] = reserve; }
  });
  for (const p of w.pickups) p.wait = 0;
  for (const [i, wait, gun, ammo, reserve] of s.p) Object.assign(w.pickups[i], { wait }, gun < 0 ? {} : { gun }, ammo < 0 ? {} : { ammo, reserve });
  for (const i of s.gone) { const at = w.level.walls.indexOf(breakables.get(w)![i]); if (at >= 0) w.level.walls.splice(at, 1); }
  w.level.walls.filter(r => r.kind === 'door').forEach((r, i) => { r.open = s.open[i]; });
  Object.assign(w, { bullets: s.bullets, bombs: s.bombs, nades: s.nades, smokes: s.smokes, turrets: s.turrets, zones: s.zones, flags: s.flags, bomb: s.bomb, scores: s.scores, time: s.time === -1 ? Infinity : s.time, wave: s.wave, over: s.over });
  w.events.push(...s.events);
}
const ONCE = ['reload', 'swap', 'ability', 'use', 'take'] as const;
/** Keeps a guest's one-off button presses until the host has used them. */
export function merge(old: Input | undefined, next: Input): Input {
  const out = { ...next } as any;
  if (old) for (const k of ONCE) out[k] ||= old[k];
  return out;
}
export function spend(i: Input) { i.reload = i.swap = i.ability = i.take = false; i.use = undefined; }
