// Synthesised effects, so there are no audio files to license.
let ctx: AudioContext | undefined, noise: AudioBuffer;
export const unlock = () => {
  if (!ctx) { ctx = new AudioContext(); noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); noise.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1; }); }
  void ctx.resume();
};
function play(kind: 'noise' | OscillatorType, from: number, to: number, length: number, volume: number, delay = 0) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + delay, gain = ctx.createGain(), filter = ctx.createBiquadFilter();
  let source: AudioScheduledSourceNode, pitch: AudioParam;
  if (kind === 'noise') { const b = ctx.createBufferSource(); b.buffer = noise; source = b; filter.type = 'lowpass'; pitch = filter.frequency; b.connect(filter).connect(gain); }
  else { const o = ctx.createOscillator(); o.type = kind; source = o; pitch = o.frequency; o.connect(gain); }
  pitch.setValueAtTime(from, t); pitch.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  gain.connect(ctx.destination); source.start(t); source.stop(t + length);
}
const SOUNDS = {
  rifle: (v: number) => { play('noise', 4000, 500, 0.1, v); play('square', 180, 60, 0.07, v * 0.4); },
  shotgun: (v: number) => { play('noise', 2200, 150, 0.35, v * 1.6); play('sine', 110, 35, 0.25, v); },
  smg: (v: number) => play('noise', 6000, 1500, 0.05, v * 0.7),
  sniper: (v: number) => { play('noise', 7000, 120, 0.6, v * 1.6); play('sawtooth', 300, 40, 0.3, v * 0.5); },
  pistol: (v: number) => { play('noise', 5000, 800, 0.08, v); play('square', 320, 90, 0.05, v * 0.4); },
  lmg: (v: number) => { play('noise', 2800, 300, 0.12, v * 1.2); play('square', 120, 50, 0.08, v * 0.5); },
  laser: (v: number) => play('sawtooth', 2400, 600, 0.09, v * 0.5),
  plasma: (v: number) => { play('sine', 600, 80, 0.35, v * 1.4); play('square', 900, 200, 0.2, v * 0.3); },
  boom: (v: number) => { play('noise', 900, 40, 0.8, v * 2); play('sine', 90, 25, 0.6, v * 2); },
  flash: (v: number) => play('sine', 3500, 3000, 1.2, v * 0.5),
  smoke: (v: number) => play('noise', 1200, 3000, 0.9, v * 0.6),
  reload: (v: number) => { play('square', 1500, 700, 0.04, v); play('noise', 2500, 900, 0.08, v, 0.15); },
  clip: (v: number) => { play('square', 500, 1400, 0.05, v); play('square', 900, 300, 0.05, v, 0.09); },
  swap: (v: number) => { play('noise', 800, 5000, 0.12, v); play('triangle', 300, 600, 0.08, v, 0.1); },
  health: (v: number) => { play('sine', 520, 530, 0.12, v); play('sine', 780, 790, 0.2, v, 0.1); },
  ammo: (v: number) => { play('square', 900, 880, 0.05, v); play('square', 1200, 1180, 0.05, v, 0.08); },
  ability: (v: number) => play('sawtooth', 200, 1200, 0.35, v),
  toss: (v: number) => play('noise', 500, 2500, 0.18, v),
  step: (v: number) => play('noise', 500, 120, 0.06, v),
  hurt: (v: number) => play('triangle', 160, 50, 0.12, v),
  hit: (v: number) => play('triangle', 900, 500, 0.05, v),
  kill: (v: number) => play('sawtooth', 700, 150, 0.4, v),
  win: (v: number) => [523, 659, 784, 1047].forEach((f, i) => play('triangle', f, f, 0.25, v, i * 0.14)),
  lose: (v: number) => [392, 330, 262, 196].forEach((f, i) => play('triangle', f, f, 0.3, v, i * 0.18)),
};
export const sfx = (name: keyof typeof SOUNDS, volume = 0.08) => SOUNDS[name](volume);
export const note = (type: OscillatorType, freq: number, length: number, volume: number) => play(type, freq, freq, length, volume);
export const audio = () => ctx;
