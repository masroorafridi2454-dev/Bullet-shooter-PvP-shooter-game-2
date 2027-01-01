// reaction: seconds before firing. error: aim wobble (radians). trigger: share of each second spent firing.
export const LEVELS = [
  { name: 'Beginner', reaction: 1.1, error: 0.55, trigger: 0.35, sight: 340, retreat: 0, ability: false, cover: false, strafe: 0, lead: false, dodge: false },
  { name: 'Easy', reaction: 0.75, error: 0.36, trigger: 0.6, sight: 430, retreat: 0.25, ability: false, cover: false, strafe: 0, lead: false, dodge: false },
  { name: 'Normal', reaction: 0.45, error: 0.22, trigger: 1, sight: 520, retreat: 0.4, ability: true, cover: true, strafe: 0, lead: false, dodge: false },
  { name: 'Advanced', reaction: 0.3, error: 0.12, trigger: 1, sight: 580, retreat: 0.45, ability: true, cover: true, strafe: 0.6, lead: false, dodge: true },
  { name: 'Expert', reaction: 0.18, error: 0.05, trigger: 1, sight: 650, retreat: 0.45, ability: true, cover: true, strafe: 1, lead: true, dodge: true },
  { name: 'Custom', reaction: 0.45, error: 0.22, trigger: 1, sight: 520, retreat: 0.4, ability: true, cover: true, strafe: 0.5, lead: false, dodge: true },
];
