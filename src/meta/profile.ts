// Saved on this device only until accounts arrive (Phase 8). Coins are earned by playing, never bought.
import { progress, Mission } from './missions';
import { CHARACTERS } from '../config/characters';
import { GUNS as WEAPONS } from '../config/rules';
const fresh = () => ({ name: 'Player', coins: 0, xp: 0, owned: [] as string[], char: 0, guns: [0, 1], mode: 0, map: 0, level: 2,
  stats: { played: 0, won: 0, kills: 0, deaths: 0 }, history: [] as string[], outfits: {} as Record<number, number>, finish: 0,
  modes: [] as number[], achieved: [] as string[], points: 0, day: '', week: '', daily: [] as Mission[], weekly: [] as Mission[] });
export const profile = fresh();
try { Object.assign(profile, JSON.parse(localStorage.getItem('blockfire-profile') ?? '{}')); } catch { /* storage unavailable */ }
let listener = () => {};
export const onStore = (f: () => void) => { listener = f; };
export const store = () => { listener(); try { localStorage.setItem('blockfire-profile', JSON.stringify(profile)); } catch { /* not kept */ } };
export const outfit = (char = profile.char) => profile.outfits[char] ?? 0;
export const rank = () => Math.floor(profile.xp / 300) + 1;
export const owns = (item: { name: string; price: number }) => !item.price || profile.owned.includes(item.name);
export function buy(item: { name: string; price: number }) {
  if (owns(item)) return true;
  if (profile.coins < item.price) return false;
  profile.coins -= item.price; profile.owned.push(item.name); store();
  return true;
}
/** Puts a gun in the first slot; the old first gun moves to the second. */
export function equip(gun: number) { if (profile.guns[0] !== gun) profile.guns = [gun, profile.guns[0]]; store(); }
export function record(mode: string, won: boolean, kills: number, deaths: number) {
  let coins = 20 + kills * 5 + (won ? 50 : 0), s = profile.stats;
  s.played++; s.won += won ? 1 : 0; s.kills += kills; s.deaths += deaths;
  
  profile.history = [`${won ? 'Won ' : 'Lost'}  ${mode}  ${kills}/${deaths}  ${CHARACTERS[profile.char].name} with ${WEAPONS[profile.guns[0]].name}`, ...profile.history].slice(0, 6);
  const extra = progress(profile, { mode: profile.mode, won, kills, level: profile.level });
  coins += extra.coins;
  profile.coins += coins; profile.xp += coins;
  store();
  return { coins, done: extra.done };
}
