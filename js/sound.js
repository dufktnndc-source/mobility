// Soft "wellness" chimes, synthesised with Web Audio (no audio files).
// Before an exercise: three rising tones, then a warm open chord.
// End of an exercise: three falling tones, then a low, long singing-bowl tone.
const UP = [587.33, 493.88, 440];   // index by seconds left: 1 → D5, 2 → B4, 3 → A4 (rises toward the start)
const DOWN = [440, 493.88, 587.33]; // 1 → A4, 2 → B4, 3 → D5 (falls toward the end)

function bell(ctx, out, f, t, { gain = 0.12, decay = 1.6, attack = 0.015 } = {}) {
  const parts = [[1, 1], [1.004, 0.5], [2, 0.18], [3, 0.05]];
  for (const [m, a] of parts) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f * m;
    const d = decay / (m > 1.5 ? m * 0.8 : 1);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain * a * 1.8, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.05);
  }
}

function bus(ctx) {
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.3;
  // a short, soft echo for a bit of room
  const dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain();
  dl.delayTime.value = 0.23; fb.gain.value = 0.28; wet.gain.value = 0.22;
  lp.connect(ctx.destination); lp.connect(dl); dl.connect(fb).connect(dl); dl.connect(wet).connect(ctx.destination);
  return lp;
}

let out, outCtx;
function dest(ctx) { if (outCtx !== ctx) { out = bus(ctx); outCtx = ctx; } return out; }

// kind: 'start' (before exercise) or 'end' (end of exercise); n: seconds left (3,2,1) or 0 for the final tone
export function chime(ctx, kind, n, t = ctx.currentTime + 0.01) {
  const o = dest(ctx);
  if (n > 0) return bell(ctx, o, (kind === 'start' ? UP : DOWN)[n - 1], t, { gain: 0.11, decay: 1.1 });
  if (kind === 'start') { // warm open chord: D5 + A5, slightly staggered
    bell(ctx, o, 587.33, t, { gain: 0.10, decay: 2.4, attack: 0.03 });
    bell(ctx, o, 880, t + 0.06, { gain: 0.07, decay: 2.2, attack: 0.03 });
  } else { // low singing bowl: D4 + A4
    bell(ctx, o, 293.66, t, { gain: 0.14, decay: 3.2, attack: 0.04 });
    bell(ctx, o, 440, t + 0.04, { gain: 0.05, decay: 2.6, attack: 0.04 });
  }
}
