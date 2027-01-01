// Missions, achievements and rank divisions. Pure rules, so they can be tested and later checked by a server.
export type Result = { mode: number; won: boolean; kills: number; level: number };
export type Career = { stats: { played: number; won: number; kills: number }; owned: string[];
  modes: number[]; achieved: string[]; points: number; day: string; week: string;
  daily: Mission[]; weekly: Mission[] };
export type Mission = { text: string; count: 'played' | 'won' | 'kills' | 'team'; goal: number; reward: number; have: number };
const m = (text: string, count: Mission['count'], goal: number, reward: number): Mission => ({ text, count, goal, reward, have: 0 });
const DAILY = [m('Play 3 matches', 'played', 3, 40), m('Get 10 eliminations', 'kills', 10, 60), m('Win a match', 'won', 1, 50),
  m('Play 2 team or objective matches', 'team', 2, 60), m('Win 2 matches', 'won', 2, 80), m('Get 20 eliminations', 'kills', 20, 100)];
const WEEKLY = [m('Get 100 eliminations', 'kills', 100, 300), m('Win 10 matches', 'won', 10, 300), m('Play 8 team or objective matches', 'team', 8, 250)];
export const ACHIEVEMENTS: { name: string; text: string; reward: number; goal: number; have: (c: Career) => number }[] = [
  { name: 'First blood', text: 'Get an elimination', reward: 25, goal: 1, have: c => c.stats.kills },
  { name: 'Sharpshooter', text: '100 eliminations', reward: 150, goal: 100, have: c => c.stats.kills },
  { name: 'Winner', text: 'Win 10 matches', reward: 150, goal: 10, have: c => c.stats.won },
  { name: 'Champion', text: 'Win 50 matches', reward: 500, goal: 50, have: c => c.stats.won },
  { name: 'Veteran', text: 'Play 25 matches', reward: 200, goal: 25, have: c => c.stats.played },
  { name: 'Explorer', text: 'Play 4 different modes', reward: 150, goal: 4, have: c => c.modes.length },
  { name: 'All-rounder', text: 'Play all 8 modes', reward: 400, goal: 8, have: c => c.modes.length },
  { name: 'Collector', text: 'Buy 5 items', reward: 200, goal: 5, have: c => c.owned.length },
];
const DIVISIONS = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'];
export const division = (points: number) => DIVISIONS[Math.min(DIVISIONS.length - 1, Math.floor(points / 200))];
/** Deals new missions when the day or week (starting Monday) changes. */
export function refresh(c: Career, now = new Date()) {
  const days = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
  const day = String(days), week = String(Math.floor((days + 3) / 7));
  if (c.day !== day) { c.day = day; c.daily = [0, 1, 2].map(i => ({ ...DAILY[(days + i * 2 + (i === 2 ? 1 : 0)) % DAILY.length] })); }
  if (c.week !== week) { c.week = week; c.weekly = WEEKLY.map(x => ({ ...x })); }
}
/** Applies a finished match (stats already counted). Returns the coins earned and what was completed. */
export function progress(c: Career, r: Result, now = new Date()) {
  refresh(c, now);
  const gained = { played: 1, won: r.won ? 1 : 0, kills: r.kills, team: r.mode === 0 ? 0 : 1 }, done: string[] = [];
  let coins = 0;
  for (const x of [...c.daily, ...c.weekly]) {
    if (x.have >= x.goal) continue;
    x.have = Math.min(x.goal, x.have + gained[x.count]);
    if (x.have >= x.goal) { coins += x.reward; done.push(x.text); }
  }
  if (!c.modes.includes(r.mode)) c.modes.push(r.mode);
  for (const a of ACHIEVEMENTS) if (!c.achieved.includes(a.name) && a.have(c) >= a.goal) { c.achieved.push(a.name); coins += a.reward; done.push(a.name); }
  // Harder bots are worth more. A custom bot can be made trivial, so it earns no rank.
  const stake = [8, 14, 22, 30, 40, 0][r.level] ?? 0;
  c.points = Math.max(0, c.points + (r.won ? stake : -Math.round(stake * 0.6)));
  return { coins, done };
}
