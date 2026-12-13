// Exercise library. Each exercise: names (de/en), short cue, keyframes (bone directions), period (s per rep), camera yaw.
// Keyframes only list bones that differ from the standing pose (STAND in figure.js).

const LUNGE_A = {
  'spine05': [0, 1, -0.05], 'spine04': [0, 1, -0.08], 'spine03': [0.03, 1, -0.08], 'spine02': [0.05, 1, -0.06], 'spine01': [0.06, 1, -0.02], 'neck01': [0.03, 1, 0.08], 'head': [0, 1, 0.12],
  'upperleg01.R': [0, -0.08, 1], 'upperleg02.R': [0, -0.08, 1], 'lowerleg01.R': [0, -1, -0.06], 'lowerleg02.R': [0, -1, -0.06], 'foot.R': [0, -0.25, 1],
  'upperleg01.L': [0, -1, -0.25], 'upperleg02.L': [0, -1, -0.25], 'lowerleg01.L': [0, -0.03, -1], 'lowerleg02.L': [0, -0.03, -1], 'foot.L': [0, -0.7, -1],
  'upperarm01.L': [0.25, 1, 0.15], 'upperarm02.L': [0.25, 1, 0.15], 'lowerarm01.L': [0.15, 1, 0.2], 'lowerarm02.L': [0.15, 1, 0.2],
  'upperarm01.R': [-0.12, -1, 0.45], 'upperarm02.R': [-0.12, -1, 0.45], 'lowerarm01.R': [0, -0.55, 1], 'lowerarm02.R': [0, -0.55, 1]
};
const LUNGE_B = {
  ...LUNGE_A,
  'spine05': [0, 1, -0.18], 'spine04': [0, 1, -0.22], 'spine03': [-0.05, 1, -0.22], 'spine02': [-0.1, 1, -0.2], 'spine01': [-0.12, 1, -0.15], 'neck01': [-0.05, 1, 0], 'head': [-0.03, 1, 0.05],
  'upperleg01.R': [0, -0.32, 1], 'upperleg02.R': [0, -0.32, 1], 'lowerleg01.R': [0, -1, -0.5], 'lowerleg02.R': [0, -1, -0.5],
  'upperleg01.L': [0, -1, -0.75], 'upperleg02.L': [0, -1, -0.75], 'lowerleg02.L': [0, -0.12, -1], 'foot.L': [0, -0.55, -1],
  'upperarm01.L': [-0.35, 1, -0.25], 'upperarm02.L': [-0.35, 1, -0.25], 'lowerarm01.L': [-0.45, 1, -0.3], 'lowerarm02.L': [-0.45, 1, -0.3]
};

export const EXERCISES = {
  'lunge-reach': {
    name: { de: 'Dynamischer Ausfallschritt', en: 'Dynamic lunge with reach' },
    cue: { de: 'Hüfte langsam nach vorne schieben, Arm lang nach oben strecken.', en: 'Slowly shift your hips forward and reach long overhead.' },
    muscles: ['rfem', 'tfl', 'sart', 'abs3', 'abs4', 'oblique', 'serratus'],
    keys: [LUNGE_A, LUNGE_B], period: 4.5, yaw: 70,
    contacts: [['foot.R', 0.75], ['lowerleg01.L', 0.5]], anchor: 'foot.R'
  }
};
