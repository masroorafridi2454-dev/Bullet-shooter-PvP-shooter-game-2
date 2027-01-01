export const WEAPONS = [
  { name: 'Rifle', price: 0, damage: 14, delay: 0.13, reload: 1.5, mag: 30, reserve: 90, speed: 900, range: 620, spread: 0.04, pellets: 1 },
  { name: 'Shotgun', price: 0, damage: 12, delay: 0.75, reload: 2.0, mag: 6, reserve: 24, speed: 800, range: 300, spread: 0.2, pellets: 6 },
  { name: 'SMG', price: 200, damage: 9, delay: 0.07, reload: 1.3, mag: 35, reserve: 140, speed: 850, range: 420, spread: 0.09, pellets: 1 },
  { name: 'Sniper', price: 400, damage: 70, delay: 1.1, reload: 2.4, mag: 5, reserve: 15, speed: 1500, range: 900, spread: 0.005, pellets: 1 },
  { name: 'Pistol', price: 0, damage: 22, delay: 0.3, reload: 1.0, mag: 12, reserve: 60, speed: 850, range: 450, spread: 0.02, pellets: 1 },
  { name: 'LMG', price: 300, damage: 13, delay: 0.1, reload: 3.2, mag: 80, reserve: 160, speed: 850, range: 580, spread: 0.08, pellets: 1 },
  { name: 'Laser', price: 500, damage: 9, delay: 0.06, reload: 1.8, mag: 50, reserve: 150, speed: 1600, range: 560, spread: 0, pellets: 1 },
  { name: 'Plasma', price: 700, damage: 30, delay: 0.7, reload: 2.2, mag: 8, reserve: 32, speed: 480, range: 520, spread: 0.01, pellets: 1 },
];
export const RULES = { killTarget: 10, seconds: 180, respawn: 3, hp: 100, speed: 210, radius: 17, pickupRespawn: 10 };
// Eight families; every other gun is a named variant with its own trade-off.
// [damage, delay, magazine, reload, range, spread] multipliers
const VARIANTS = [[0.85, 0.85, 0.8, 0.7, 0.85, 1.2], [1.35, 1.35, 0.8, 1.2, 1, 0.9], [0.75, 0.68, 1.3, 1.1, 0.9, 1.35],
  [1.05, 1.15, 1, 1, 1.25, 0.55], [0.95, 1.05, 1.8, 1.35, 1, 1.1], [1.15, 0.95, 1.15, 0.9, 1.1, 0.8]];
const NAMES = ['Kestrel Warden Viper Longbow Bastion Sovereign', 'Stubby Breacher Riot Marshal Drum Thunderhead', 'Wasp Mauler Hornet Needle Swarm Cyclone',
  'Scoutling Anvil Twinbolt Horizon Caravan Deadeye', 'Pocket Magnum Flicker Duelist Stinger Regent', 'Mule Rhino Buzzsaw Rampart Caisson Colossus',
  'Glint Lance Pulse Prism Ray Aurora', 'Ember Nova Ion Comet Quasar Eclipse'];
export const FAMILIES = WEAPONS.map(w => w.name);
export const GUNS = WEAPONS.map((w, i) => ({ ...w, base: i }));
NAMES.forEach((list, base) => list.split(' ').forEach((name, v) => {
  const b = GUNS[base], [dmg, delay, mag, reload, range, spread] = VARIANTS[v];
  GUNS.push({ ...b, name, base, price: 150 + v * 100 + b.price, damage: Math.round(b.damage * dmg), delay: +(b.delay * delay).toFixed(2), mag: Math.max(2, Math.round(b.mag * mag)),
    reserve: Math.round(b.reserve * mag), reload: +(b.reload * reload).toFixed(1), range: Math.round(b.range * range), spread: +(b.spread * spread).toFixed(3) });
}));
