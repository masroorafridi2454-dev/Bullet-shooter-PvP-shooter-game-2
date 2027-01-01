// A soft looping theme: warm chords, gentle arpeggio and a melody with echo. Synthesised, so nothing to license.
import { settings } from './settings';
import { audio } from './sound';
let timer = 0, current = '', next = 0, step = 0, bus: GainNode | undefined;
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
const MELODY = [76, 0, 74, 72, 0, 74, 76, 0, 72, 0, 69, 0, 72, 0, 0, 0, 79, 0, 76, 74, 0, 72, 74, 0, 71, 0, 74, 0, 67, 0, 0, 0];
function voice(ctx: AudioContext, type: OscillatorType, note: number, at: number, length: number, volume: number, attack: number) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = hz(note);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(volume, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  o.connect(g).connect(bus!); o.start(at); o.stop(at + length + 0.05);
}
export function music(name: 'menu' | 'match') {
  if (current === name) return;
  current = name; clearInterval(timer); step = 0; next = 0;
  const beat = name === 'menu' ? 0.34 : 0.27;
  timer = window.setInterval(() => {
    const ctx = audio();
    if (!ctx || ctx.state !== 'running' || !settings.music || document.hidden) return;
    if (!bus) { // low-pass and echo keep it soft
      bus = ctx.createGain(); const soft = ctx.createBiquadFilter(), echo = ctx.createDelay(), back = ctx.createGain();
      soft.type = 'lowpass'; soft.frequency.value = 2200; echo.delayTime.value = 0.36; back.gain.value = 0.3;
      bus.connect(soft).connect(ctx.destination); soft.connect(echo).connect(back).connect(echo); back.connect(ctx.destination);
    }
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    for (; next < ctx.currentTime + 0.4; next += beat, step++) {
      const chord = CHORDS[Math.floor(step / 8) % 4];
      if (step % 8 === 0) { for (const n of chord) voice(ctx, 'sine', n, next, beat * 9, 0.022, beat * 2); voice(ctx, 'triangle', chord[0] - 24, next, beat * 7, 0.035, 0.08); }
      voice(ctx, 'sine', chord[[0, 1, 2, 1][step % 4]] + 12, next, beat * 1.8, 0.01, 0.03);
      const m = MELODY[step % 32];
      if (m && (name === 'menu' || Math.floor(step / 32) % 2)) voice(ctx, 'triangle', m, next, beat * 2.5, 0.02, 0.05);
    }
  }, 120);
}
