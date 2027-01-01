export const CHARACTERS = [
  { id: 'medic', name: 'Mira', about: 'A field doctor who never leaves anyone behind.', role: 'Medic', ability: 'Heal 50, then regenerate', hp: 100, speed: 210, cooldown: 14, duration: 4, price: 0 },
  { id: 'speedster', name: 'Dash', about: 'A courier who turned speed into a weapon.', role: 'Speedster', ability: 'Run 80% faster for 3 s', hp: 90, speed: 225, cooldown: 10, duration: 3, price: 0 },
  { id: 'tank', name: 'Bruno', about: 'A former bodyguard who holds the line.', role: 'Tank', ability: 'Shield blocks 80% for 4 s', hp: 140, speed: 180, cooldown: 15, duration: 4, price: 0 },
  { id: 'assassin', name: 'Nyx', about: 'A quiet hunter who strikes from nowhere.', role: 'Assassin', ability: 'Invisible and faster for 4 s', hp: 85, speed: 225, cooldown: 15, duration: 4, price: 0 },
  { id: 'scout', name: 'Iris', about: 'A lookout whose eyes miss nothing.', role: 'Scout', ability: 'See all enemies for 5 s', hp: 95, speed: 220, cooldown: 12, duration: 5, price: 0 },
  { id: 'demolitionist', name: 'Rook', about: 'A demolition expert with short patience.', role: 'Demolitionist', ability: 'Three blasts ahead', hp: 110, speed: 200, cooldown: 12, duration: 0, price: 0 },
  { id: 'blink', name: 'Pearl', about: 'A calm mystic who steps through space.', role: 'Mystic', ability: 'Blink forward', hp: 95, speed: 215, cooldown: 9, duration: 0, price: 0 },
  { id: 'frenzy', name: 'Raven', about: 'A sleepy-eyed gunslinger with fast hands.', role: 'Gunslinger', ability: 'Fire twice as fast for 4 s', hp: 100, speed: 215, cooldown: 14, duration: 4, price: 0 },
  { id: 'turret', name: 'Tess', about: 'An inventor whose turret is her best friend.', role: 'Engineer', ability: 'Deploy a turret for 8 s', hp: 100, speed: 205, cooldown: 18, duration: 0, price: 300 },
  { id: 'rage', name: 'Kade', about: 'A brawler who hits hardest when it counts.', role: 'Berserker', ability: '50% more damage for 4 s', hp: 115, speed: 210, cooldown: 14, duration: 4, price: 450 },
  { id: 'frost', name: 'Nova', about: 'A scientist who keeps her cool, and yours.', role: 'Frost', ability: 'Freeze blast: damage and slow', hp: 100, speed: 210, cooldown: 13, duration: 0, price: 600 },
] as const;
export const BLAST = { throw: 150, radius: 90, damage: 60, fuse: 0.6 };
