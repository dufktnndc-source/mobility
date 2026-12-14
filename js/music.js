// Quiet generative ambient music: a slow, soft pad plus sparse bell notes
// from the same D-major pentatonic scale as the signal chimes. No audio files.
const hz = m => 440 * 2 ** ((m - 69) / 12);
// Pad chords (MIDI notes): Dadd9, Bm7(add11), Gmaj9 (no 3rd), Asus2
const CHORDS = [[50, 57, 64, 66], [47, 54, 62, 64], [43, 50, 57, 66], [45, 52, 59, 64]];
const MELODY = [74, 76, 78, 81, 83, 86];   // D5 E5 F#5 A5 B5 D6
const CHORD_LEN = 9;                         // seconds per chord

function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function musicBus(ctx) {
  const master = ctx.createGain(); master.gain.value = 0.0001;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 0.2;
  const dl = ctx.createDelay(2), fb = ctx.createGain(), wet = ctx.createGain();
  dl.delayTime.value = 0.48; fb.gain.value = 0.38; wet.gain.value = 0.35;
  lp.connect(master); lp.connect(dl); dl.connect(fb).connect(dl); dl.connect(wet).connect(master);
  master.connect(ctx.destination);
  return { master, input: lp };
}

function pad(ctx, out, notes, t, len) {
  for (const m of notes) for (const det of [-4, 4]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = hz(m); o.detune.value = det;
    const a = 0.035 / notes.length * (m < 50 ? 1.3 : 1);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(a, t + 3);
    g.gain.setValueAtTime(a, t + len - 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + 3);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + 3.1);
  }
}

function note(ctx, out, m, t, v) {
  for (const [mul, a] of [[1, 1], [2, 0.12]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = hz(m) * mul;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v * a, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2 / mul);
    o.connect(g).connect(out); o.start(t); o.stop(t + 3.3);
  }
}

// Schedule everything between `from` and `to` (seconds of music time); `t0` = ctx time of music start.
export function schedule(ctx, out, t0, from, to, seed = 7) {
  for (let k = Math.ceil(from / CHORD_LEN - 1e-6); k * CHORD_LEN < to; k++)
    pad(ctx, out, CHORDS[k % CHORDS.length], t0 + k * CHORD_LEN, CHORD_LEN);
  // sparse notes on a 1.5 s grid, ~35 % chance each
  for (let k = Math.ceil(from / 1.5 - 1e-6); k * 1.5 < to; k++) {
    const r = rnd(seed * 7919 + k);
    if (r() < 0.35) note(ctx, out, MELODY[Math.floor(r() * MELODY.length)], t0 + k * 1.5 + r() * 0.2, 0.025 + r() * 0.02);
  }
}

export const VOLUME = 1.4;

export class Music {
  constructor(ctx) { this.ctx = ctx; this.bus = null; this.on = false; this.timer = 0; }
  start() {
    if (this.on) return; this.on = true;
    const ctx = this.ctx; this.bus = musicBus(ctx);
    const t0 = ctx.currentTime + 0.05, seed = Math.floor(Math.random() * 1e6); let upto = 0;
    const g = this.bus.master.gain; g.setValueAtTime(0.0001, t0); g.exponentialRampToValueAtTime(VOLUME, t0 + 4);
    const tick = () => { const now = ctx.currentTime - t0; if (now + 6 > upto) { schedule(ctx, this.bus.input, t0, upto, upto + 10, seed); upto += 10; } };
    tick(); this.timer = setInterval(tick, 1000);
  }
  stop() {
    if (!this.on) return; this.on = false; clearInterval(this.timer);
    const bus = this.bus, t = this.ctx.currentTime, g = bus.master.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.exponentialRampToValueAtTime(0.0001, t + 1.5);
    setTimeout(() => bus.master.disconnect(), 1800);
  }
  duck() { // briefly lower the music under a signal chime
    if (!this.on) return; const g = this.bus.master.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t);
    g.exponentialRampToValueAtTime(VOLUME * 0.45, t + 0.15); g.setValueAtTime(VOLUME * 0.45, t + 1.2); g.exponentialRampToValueAtTime(VOLUME, t + 2.5);
  }
}
