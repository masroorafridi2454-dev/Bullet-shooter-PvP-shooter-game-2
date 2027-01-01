import test from 'node:test';
import assert from 'node:assert';
import { progress, refresh, Career } from '../src/meta/missions';
import { pack, unpack, track, merge } from '../src/net/sync';
import { World, idle, laser, magnet } from '../src/core/world';
import { Bot } from '../src/ai/bot';
import { findPath } from '../src/ai/path';
import { solid, assist } from '../src/core/geometry';
import { loadLevel, MAP_NAMES } from '../src/maps/levels';
import { CHARACTERS } from '../src/config/characters';
import { RULES, GUNS } from '../src/config/rules';
const run = (w: World, s: number, a = idle(), b = idle()) => { for (let i = 0; i < s * 60; i++) w.step(1 / 60, [a, b]); };
const duel = () => { const w = new World(() => 0.5); Object.assign(w.fighters[0], { x: 100, y: 330 }); Object.assign(w.fighters[1], { x: 300, y: 330 }); return w; };
test('every spawn, pickup and cover point is reachable on every map', () => {
  MAP_NAMES.forEach((name, i) => {
    const l = loadLevel(i);
    for (const p of [...l.spawns, ...l.pickups]) {
      assert.ok(!solid(l, p.x, p.y, 17), `${name} blocked ${p.x},${p.y}`);
      if (p !== l.spawns[0]) assert.ok(findPath(l, l.spawns[0], p).length, `${name} unreachable ${p.x},${p.y}`);
    }
  });
});
test('walls and edges stop movement', () => {
  const w = new World(); run(w, 3, { ...idle(), mx: -1, my: -1 });
  assert.ok(w.fighters[0].x >= RULES.radius && !solid(w.level, w.fighters[0].x, w.fighters[0].y, RULES.radius - 0.1));
  Object.assign(w.fighters[0], { x: 100, y: 200 }); run(w, 2, { ...idle(), mx: 1 }); assert.ok(w.fighters[0].x <= 160 - RULES.radius);
});
test('shooting, reload and swap', () => {
  const w = new World(); const f = w.fighters[0];
  run(w, 1, { ...idle(), fire: true }); assert.ok(f.ammo[0] < 30);
  w.step(0.01, [{ ...idle(), reload: true }, idle()]); run(w, 1.6); assert.equal(f.ammo[0], 30); assert.ok(f.reserve[0] < 90);
  w.step(0.01, [{ ...idle(), swap: true }, idle()]); assert.equal(f.weapon, 1);
});
test('damage, elimination and respawn', () => {
  const w = duel(); run(w, 2, { ...idle(), aim: 0, fire: true });
  assert.equal(w.fighters[0].kills, 1); assert.ok(w.fighters[1].dead > 0);
  run(w, RULES.respawn); assert.equal(w.fighters[1].hp, 100);
});
test('match ends at kill target and at time limit', () => {
  const w = duel(); w.scores[0] = 9; w.damage(w.fighters[1], 100, 0); w.step(0.01, [idle(), idle()]); assert.ok(w.over && w.winner === 0);
  const t = new World(); t.time = 0.01; t.step(0.02, [idle(), idle()]); assert.ok(t.over && t.winner === -1);
});
test('bot hunts and kills an idle player', () => {
  for (let n = 0; n < 5; n++) {
    const w = new World(), bot = new Bot(1);
    for (let i = 0; i < 60 * 60 && !w.fighters[1].kills; i++) w.step(1 / 60, [idle(), bot.think(w, 1 / 60)]);
    assert.ok(w.fighters[1].kills, 'no kill within 60 s');
  }
});
test('a floor gun is exchanged on request and the old one is left there', () => {
  const w = new World(), f = w.fighters[0], spot = w.pickups.find(p => p.type === 'gun')!, id = spot.gun!;
  Object.assign(f, { x: spot.x, y: spot.y }); run(w, 3); assert.deepEqual(f.slots, [0, 1]);
  w.step(0.01, [{ ...idle(), take: true }, idle()]); run(w, 2.1);
  assert.equal(f.weapon, id); assert.equal(spot.gun, 0); assert.equal(spot.wait, 0);
  w.respawn(f); assert.deepEqual(f.slots, [0, 1]);
});
test('aim assist never turns the gun around', () => {
  const me = { x: 0, y: 0 };
  assert.equal(assist(me, { x: -100, y: 0 }, 0), null);
  assert.ok(Math.abs(assist(me, { x: 100, y: 20 }, 0)! - Math.atan2(20, 100)) < 1e-9);
});
const cast = (role: string) => CHARACTERS.findIndex(c => c.id === role);
const use = { ...idle(), ability: true };
test('each ability has its own effect and a cooldown', () => {
  const make = (role: string) => { const w = new World(() => 0.5, [cast(role), 0]); return [w, ...w.fighters] as const; };
  let [w, a, b] = make('medic'); a.hp = 30; w.step(0.01, [use, idle()]); assert.equal(a.hp, 80); assert.ok(a.charge > 0);
  [w, a] = make('speedster'); Object.assign(a, { x: 100, y: 330 }); const x = a.x; w.step(0.01, [use, idle()]); run(w, 0.5, { ...idle(), mx: 1 }); assert.ok(a.x - x > 150);
  [w, a] = make('tank'); w.step(0.01, [use, idle()]); w.damage(a, 100, 1); assert.equal(a.hp, 120);
  [w, a, b] = make('assassin'); w.step(0.01, [use, idle()]); assert.ok(w.hidden(a, b)); w.step(0.01, [{ ...idle(), fire: true }, idle()]); assert.ok(!w.hidden(a, b));
  [w, a] = make('scout'); w.step(0.01, [use, idle()]); assert.ok(w.tracking(a));
  [w, a, b] = make('demolitionist'); Object.assign(a, { x: 100, y: 330, angle: 0 }); Object.assign(b, { x: 250, y: 330 });
  w.step(0.01, [use, idle()]); run(w, 1); assert.ok(b.hp <= 40);
});
test('bot can play every character', () => {
  CHARACTERS.forEach((_, c) => {
    const w = new World(Math.random, [0, c]), bot = new Bot(1);
    for (let i = 0; i < 90 * 60 && !w.fighters[1].kills; i++) w.step(1 / 60, [idle(), bot.think(w, 1 / 60)]);
    assert.ok(w.fighters[1].kills, `character ${c}`);
  });
});
test('player always respawns at the bottom looking up', () => {
  const w = new World(), f = w.fighters[0]; f.angle = 3; w.respawn(f);
  assert.ok(f.y > w.level.rows * 20 && f.angle === -Math.PI / 2);
});
test('crates break, barrels explode and self-kills score for the enemy', () => {
  const w = new World(() => 0.5), [a] = w.fighters, count = w.level.walls.length;
  const barrel = w.level.walls.find(r => r.kind === 'barrel')!;
  Object.assign(a, { x: barrel.x - 40, y: barrel.y + 20, hp: 10 });
  run(w, 1, { ...idle(), aim: 0, fire: true });
  assert.ok(w.level.walls.length < count); assert.equal(w.scores[1], 1); assert.equal(a.kills, 0);
});
test('bot can finish off a player on every map', () => {
  MAP_NAMES.forEach((name, m) => {
    const w = new World(Math.random, [0, 0], m), bot = new Bot(1);
    for (let i = 0; i < 120 * 60 && !w.fighters[1].kills; i++) w.step(1 / 60, [idle(), bot.think(w, 1 / 60)]);
    assert.ok(w.fighters[1].kills, name);
  });
});
test('higher difficulty wins, and every level can score', () => {
  let expert = 0, beginner = 0;
  for (let n = 0; n < 6; n++) {
    const side = n % 2, w = new World(Math.random, [0, 0]);
    const bots = [new Bot(0, side === 0 ? 4 : 0), new Bot(1, side === 1 ? 4 : 0)];
    for (let i = 0; i < 180 * 60 && !w.over; i++) w.step(1 / 60, [bots[0].think(w, 1 / 60), bots[1].think(w, 1 / 60)]);
    expert += w.fighters[side].kills; beginner += w.fighters[1 - side].kills;
  }
  assert.ok(expert > beginner * 1.5, `expert ${expert}, beginner ${beginner}`);
  for (let level = 0; level < 5; level++) {
    const w = new World(), bot = new Bot(1, level);
    for (let i = 0; i < 120 * 60 && !w.fighters[1].kills; i++) w.step(1 / 60, [idle(), bot.think(w, 1 / 60)]);
    assert.ok(w.fighters[1].kills, `level ${level}`);
  }
});
test('team and free-for-all matches play to a result without friendly fire', () => {
  for (const mode of [1, 2, 3]) {
    const w = new World(Math.random, [], 0, mode), bots = w.fighters.map(f => new Bot(f.id));
    for (let i = 0; i < 181 * 60 && !w.over; i++) w.step(1 / 60, bots.map(b => b.think(w, 1 / 60)));
    assert.ok(w.over && w.scores.some(n => n > 0), `mode ${mode}`);
    assert.ok(w.scores.reduce((a, b) => a + b) <= w.fighters.reduce((n, f) => n + f.deaths, 0)); // self-blasts score nothing
  }
  const w = new World(() => 0.5, [], 0, 1), [a, mate] = w.fighters;
  Object.assign(a, { x: 100, y: 330 }); Object.assign(mate, { x: 250, y: 330 });
  run(w, 0.5, { ...idle(), aim: 0, fire: true }); assert.equal(mate.hp, 100);
});
test('the aim line finds enemies and stops at walls', () => {
  const w = duel(), [a, b] = w.fighters; a.angle = 0;
  assert.equal(laser(w, a).target, b); a.angle = 0.6; assert.equal(laser(w, a).target, undefined);
  Object.assign(a, { x: 100, y: 200, angle: 0 }); Object.assign(b, { x: 450, y: 200 }); assert.equal(laser(w, a).target, undefined);
});
test('zones are captured, frozen when contested, and score over time', () => {
  const w = new World(() => 0.5, [], 0, 4), z = w.zones[0], [a] = w.fighters, b = w.fighters[3];
  Object.assign(a, { x: z.x, y: z.y }); run(w, 3.2); assert.equal(z.owner, 0); run(w, 2); assert.ok(w.scores[0] > 0.9);
  z.owner = -1; Object.assign(b, { x: z.x + 40, y: z.y }); run(w, 4); assert.equal(z.owner, -1);
});
test('a flag can be taken, dropped, returned and captured', () => {
  const w = new World(() => 0.5, [], 0, 5), [a, mate] = w.fighters, [own, theirs] = w.flags, foe = w.fighters[3];
  const put = (f: typeof a, p: { x: number; y: number }) => Object.assign(f, { x: p.x, y: p.y });
  w.fighters.forEach((f, i) => Object.assign(f, { x: 100 + i * 80, y: 330 }));
  put(a, theirs.home); run(w, 0.1); assert.equal(theirs.carrier, a.id);
  w.damage(a, 999, foe.id); run(w, 0.1); assert.ok(theirs.dropped > 0); assert.equal(w.scores[1], 0);
  put(foe, theirs); run(w, 0.1); assert.deepEqual({ x: theirs.x, y: theirs.y }, theirs.home);
  put(mate, theirs.home); put(foe, { x: 100, y: 330 }); run(w, 0.1); put(mate, own.home); run(w, 0.1); assert.equal(w.scores[0], 1);
});
test('bots play the objective modes', () => {
  let taken = false;
  for (const mode of [4, 5]) {
    const w = new World(Math.random, [], 0, mode), bots = w.fighters.map(f => new Bot(f.id));
    for (let i = 0; i < 181 * 60 && !w.over; i++) { w.step(1 / 60, bots.map(b => b.think(w, 1 / 60))); taken ||= w.flags.some(f => f.carrier >= 0); }
    assert.ok(w.over, `mode ${mode}`);
    if (mode === 4) assert.ok(w.scores.some(n => n > 10), `scores ${w.scores}`);
  }
  assert.ok(taken, 'no bot ever took a flag');
});
const put = (f: { x: number; y: number }, p: { x: number; y: number }) => Object.assign(f, { x: p.x, y: p.y });
test('bomb rounds: explosion, defuse and elimination', () => {
  const w = new World(() => 0.5, [], 0, 6), b = w.bomb!, [a] = w.fighters, d = w.fighters[3];
  put(a, b.sites[0]); run(w, 3.2); assert.ok(b.planted); run(w, 30.5); assert.deepEqual([w.scores, b.round], [[1, 0], 2]);
  put(a, b.sites[0]); run(w, 3.2); put(a, { x: 100, y: 330 }); put(d, b.planted!); run(w, 5.2); assert.deepEqual(w.scores, [1, 1]);
  for (const f of w.fighters.slice(0, 3)) w.damage(f, 999, 3);
  assert.equal(a.dead, Infinity); run(w, 0.1); assert.deepEqual(w.scores, [1, 2]); assert.equal(a.dead, 0);
});
test('survival waves grow and end when the player falls', () => {
  const w = new World(() => 0.5, [], 0, 7), alive = () => w.fighters.filter(f => f.team && f.dead <= 0);
  run(w, 0.1); assert.equal(alive().length, 1);
  w.damage(alive()[0], 999, 0); run(w, 0.1); assert.equal(alive().length, 2); assert.equal(w.scores[0], 1);
  w.damage(w.fighters[0], 999, 1); run(w, 0.1); assert.ok(w.over);
});
test('bots finish bomb rounds', () => {
  const w = new World(Math.random, [], 0, 6), bots = w.fighters.map(f => new Bot(f.id));
  for (let i = 0; i < 900 * 60 && !w.over; i++) w.step(1 / 60, bots.map(x => x.think(w, 1 / 60)));
  assert.ok(w.over && w.scores.includes(4), `${w.scores}`);
});
test('frag, smoke, flash, mine and medkit each work and run out', () => {
  const make = () => { const w = duel(); w.fighters[0].angle = 0; return [w, ...w.fighters] as const; };
  const use = (use: 'frag' | 'smoke' | 'flash' | 'mine' | 'medkit') => ({ ...idle(), use });
  let [w, a, b] = make(); b.x = 420; w.step(0.01, [use('frag'), idle()]); run(w, 1); assert.equal(b.hp, 20); assert.equal(a.items.frag, 1);
  [w, a, b] = make(); b.x = 420; w.step(0.01, [use('smoke'), idle()]); run(w, 1); assert.ok(!w.canSee(a, b));
  [w, a, b] = make(); w.step(0.01, [use('flash'), idle()]); run(w, 0.9); assert.ok(b.blind > 0 && !w.canSee(b, a));
  [w, a, b] = make(); w.step(0.01, [use('mine'), idle()]); b.x = 500; run(w, 1.2); b.x = 130; run(w, 0.1); assert.equal(b.hp, 20);
  [w, a] = make(); a.hp = 20; w.step(0.01, [use('medkit'), idle()]); run(w, 1); run(w, 0.1, { ...idle(), mx: 1 }); run(w, 3); assert.deepEqual([a.hp, a.items.medkit], [20, 1]);
  w.step(0.01, [use('medkit'), idle()]); run(w, 2.6); assert.deepEqual([a.hp, a.items.medkit], [70, 0]);
});
test('new weapons and characters work', () => {
  const role = (id: string) => CHARACTERS.findIndex(c => c.id === id);
  const w = new World(() => 0.5, [role('rage'), 0], 0, 0, [[4, 7], [0, 1]]), [a, b] = w.fighters;
  assert.deepEqual([a.weapon, a.slots], [4, [4, 7]]);
  Object.assign(a, { x: 100, y: 330, angle: 0 }); Object.assign(b, { x: 250, y: 330 });
  w.step(0.01, [use, idle()]); run(w, 0.25, { ...idle(), aim: 0, fire: true }); assert.equal(b.hp, 100 - 33);
  const t = new World(() => 0.5, [role('turret'), 0]); Object.assign(t.fighters[0], { x: 100, y: 330 }); Object.assign(t.fighters[1], { x: 300, y: 330 });
  t.step(0.01, [use, idle()]); run(t, 3); assert.ok(t.fighters[1].hp < 100);
  const f = new World(() => 0.5, [role('frost'), 0]); Object.assign(f.fighters[0], { x: 100, y: 330 }); Object.assign(f.fighters[1], { x: 200, y: 330 });
  f.step(0.01, [use, idle()]); assert.ok(f.fighters[1].slow > 2);
});
test('fifty or more distinct guns, health needs standing still, no off-screen fire', () => {
  assert.ok(GUNS.length >= 50 && new Set(GUNS.map(g => g.name)).size === GUNS.length);
  const w = duel(), [a, b] = w.fighters, spot = w.pickups.find(p => p.type === 'health')!;
  Object.assign(a, { x: spot.x, y: spot.y, hp: 10 }); run(w, 2.4); assert.equal(a.hp, 10); run(w, 0.3); assert.equal(a.hp, 60);
  Object.assign(a, { x: 100, y: 330, angle: 0, weapon: 3 }); Object.assign(b, { x: 900, y: 330 }); assert.ok(laser(w, a).length <= 666 && !laser(w, a).target);
});
test('vests take time to put on and soak damage; auto aim locks onto a near miss', () => {
  const w = duel(), [a, b] = w.fighters, vest = w.pickups.find(p => p.type === 'vest3')!;
  Object.assign(a, { x: vest.x, y: vest.y }); run(w, 3.8); assert.equal(a.armor, 0); run(w, 0.4); assert.deepEqual([a.armor, a.plate], [3, 150]);
  w.damage(a, 40, 1); assert.equal(a.hp, 82);
  Object.assign(a, { x: 100, y: 330, angle: 0 }); Object.assign(b, { x: 300, y: 370 });
  assert.ok(Math.abs(magnet(w, a)! - Math.atan2(40, 200)) < 1e-9); b.y = 460; assert.equal(magnet(w, a), null);
});
test('doors block until someone is close, and bots path through them', () => {
  const w = new World(() => 0.5), d = w.level.walls.find(r => r.kind === 'door')!, x = d.x + d.w / 2, y = d.y + d.h / 2;
  w.step(0.01, [idle(), idle()]); assert.ok(solid(w.level, x, y)); assert.ok(findPath(w.level, { x, y: y - 80 }, { x, y: y + 80 }).length <= 4);
  Object.assign(w.fighters[0], { x, y: y - 80 }); w.step(0.01, [idle(), idle()]); assert.ok(!solid(w.level, x, y));
});
test('maps differ, and a vest breaks with an event', () => {
  const shape = MAP_NAMES.map((_, i) => [...new Set(loadLevel(i).walls.map(r => r.kind))].sort().join());
  assert.ok(new Set(shape).size >= 7, shape.join(' | '));
  const w = duel(), a = w.fighters[0]; a.armor = 1; a.plate = 5; w.damage(a, 40, 1);
  assert.ok(a.armor === 0 && w.events.some(e => e.type === 'shatter'));
});
test('each themed map has its own landmark, and City has none', () => {
  const want = { Desert: 'pyramid', Snow: 'igloo', 'Military base': 'tank', Jungle: 'temple', 'Abandoned city': 'bus', 'Factory (large)': 'chimney', 'Sci-fi facility': 'reactor' } as Record<string, string>;
  MAP_NAMES.forEach((name, i) => { const kinds = loadLevel(i).walls.map(r => r.kind as string);
    if (want[name]) assert.ok(kinds.includes(want[name]), name); else assert.ok(!kinds.some(k => Object.values(want).includes(k)), name); });
});
test('missions pay once, reset daily, and harder bots give more rank', () => {
  const c: Career = { stats: { played: 1, won: 1, kills: 12 }, owned: [], modes: [], achieved: [], points: 0, day: '', week: '', daily: [], weekly: [] };
  const at = new Date(2026, 11, 31, 12), win = { mode: 0, won: true, kills: 25, level: 4 };
  const first = progress(c, win, at); assert.ok(first.coins > 0 && c.points === 40 && c.daily.length === 3);
  assert.ok(first.done.includes('First blood'));

  assert.ok(!progress(c, win, at).done.some(d => first.done.includes(d))); progress(c, win, at);
  assert.ok(c.daily.some(x => x.have >= x.goal)); refresh(c, new Date(2027, 0, 1, 12)); assert.ok(c.daily.every(x => x.have === 0));
  const before = c.points; progress(c, { ...win, level: 5 }, at); assert.equal(c.points, before);
});
test('a guest world matches the host after a snapshot', () => {
  const host = new World(() => 0.5, [0, 1], 0, 0), guest = new World(() => 0.5, [0, 1], 0, 0); track(host); track(guest);
  Object.assign(host.fighters[1], { x: 500, y: 330, hp: 40 }); host.fighters[0].dead = Infinity;
  host.level.walls.splice(host.level.walls.findIndex(r => r.hp), 1); host.pickups[0].wait = 5;
  host.step(0.01, [idle(), { ...idle(), fire: true }]);
  const wire = JSON.stringify(pack(host, host.events)); unpack(guest, JSON.parse(wire));
  assert.deepEqual([guest.fighters[1].hp, guest.fighters[1].ammo[0], guest.level.walls.length], [40, 29, host.level.walls.length]);
  assert.ok(guest.fighters[0].dead === Infinity && guest.pickups[0].wait > 4 && guest.bullets.length === 1);
  assert.ok(wire.length < 6000, `snapshot ${wire.length} bytes`);
  assert.ok(merge({ ...idle(), swap: true }, idle()).swap);
});
