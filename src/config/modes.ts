// teams[i] is fighter i's team. Fighter 0 is the player.
export const MODES = [
  { name: '1v1 Duel', teams: [0, 1], target: 10, kind: 'dm' },
  { name: '2v2', teams: [0, 0, 1, 1], target: 15, kind: 'dm' },
  { name: '4v4', teams: [0, 0, 0, 0, 1, 1, 1, 1], target: 25, kind: 'dm' },
  { name: 'Free-for-all', teams: [0, 1, 2, 3, 4, 5], target: 10, kind: 'dm' },
  { name: 'Domination', teams: [0, 0, 0, 1, 1, 1], target: 100, kind: 'dom' },
  { name: 'Capture the Flag', teams: [0, 0, 0, 1, 1, 1], target: 3, kind: 'ctf' },
  { name: 'Bomb Defuse', teams: [0, 0, 0, 1, 1, 1], target: 4, kind: 'bomb' },
  { name: 'Survival', teams: [0, 1, 1, 1, 1, 1, 1, 1], target: 999, kind: 'survival' },
];
