// Routines. Steps: exercise id, optional side (L/R), and either secs (timer) or reps.
import { EXERCISES } from './exercises.js';

export const ROUTINES = {
  daily: {
    name: 'Daily', count: 6, rest: 15,
    steps: [
      { id: 'hip-flexor', side: 'L', mode: 'time', secs: 45 },
      { id: 'hip-flexor', side: 'R', mode: 'time', secs: 45 },
      { id: 'hip-flexor', side: 'L', mode: 'time', secs: 45 },
      { id: 'hip-flexor', side: 'R', mode: 'time', secs: 45 },
      { id: 'hip-switch', mode: 'reps', reps: 10 },
      { id: 'hamstring-band', side: 'L', mode: 'time', secs: 60 },
      { id: 'hamstring-band', side: 'R', mode: 'time', secs: 60 },
      { id: 'squat-hold', mode: 'time', secs: 30 },
      { id: 'squat-hold', mode: 'time', secs: 30 },
      { id: 'roll-quad', side: 'L', mode: 'time', secs: 40 },
      { id: 'roll-quad', side: 'R', mode: 'time', secs: 40 },
      { id: 'roll-calf', side: 'L', mode: 'time', secs: 40 },
      { id: 'roll-calf', side: 'R', mode: 'time', secs: 40 },
      { id: 'kneeling-sit', mode: 'time', secs: 120 }
    ]
  }
};

export function minutes(r) {
  const work = r.steps.reduce((s, st) => s + (st.mode === 'time' ? st.secs : st.reps * EXERCISES[st.id].period / (EXERCISES[st.id].perCycle || 1)), 0);
  return Math.round((work + (r.steps.length - 1) * r.rest) / 60);
}
