export const DEFAULT_LAYOUT = { stick: { x: 140, y: 405 }, reload: { x: -230, y: 468 }, swap: { x: -70, y: 290 }, ability: { x: -100, y: 420 },
  frag: { x: -205, y: 365 }, medkit: { x: -330, y: 488 }, smoke: { x: -45, y: 190 }, flash: { x: -125, y: 200 }, mine: { x: -205, y: 225 } };
// x below zero is measured from the right edge of the screen.
const defaults = () => ({ move: 1, aim: 1, speed: 1.3, minutes: 3, limit: 0, vibrate: 1, music: 1, sharp: 0, size: 1, botReaction: 0.45, botError: 0.22, botSight: 520, botFire: 1, botAbility: 1, layout: structuredClone(DEFAULT_LAYOUT) });
export const settings = defaults();
try { Object.assign(settings, JSON.parse(localStorage.getItem('blockfire') ?? '{}')); settings.layout = { ...DEFAULT_LAYOUT, ...settings.layout }; } catch { /* storage unavailable: defaults */ }
export const save = () => { try { localStorage.setItem('blockfire', JSON.stringify(settings)); } catch { /* not kept */ } };
export const place = (p: { x: number; y: number }, width: number) => ({ x: p.x < 0 ? width + p.x : p.x, y: p.y });
