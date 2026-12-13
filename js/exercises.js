// Exercise library. Each exercise: names (de/en), short cue, keyframes (world directions per bone; figure faces +z, its left is +x),
// period (s per animation cycle), camera yaw, ground contacts and optional props.
// Keyframes only list bones that differ from the standing pose (STAND in figure.js).
// Two-sided exercises are authored for one side and mirrored with forSide().

const SIDES = ['spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'head'];
const leg = (s, th, sh, ft) => ({ [`upperleg01.${s}`]: th, [`upperleg02.${s}`]: th, [`lowerleg01.${s}`]: sh, [`lowerleg02.${s}`]: sh, [`foot.${s}`]: ft });
const arm = (s, up, lo) => ({ [`upperarm01.${s}`]: up, [`upperarm02.${s}`]: up, [`lowerarm01.${s}`]: lo, [`lowerarm02.${s}`]: lo });
const spine = (dirs, neck, head) => ({ ...Object.fromEntries(SIDES.slice(0, 5).map((n, i) => [n, dirs[i]])), neck01: neck, head });
const rx = (v, d) => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]; };
const ROOT = [0, 0.268, 0.963];

const swapName = n => n.endsWith('.L') ? n.slice(0, -2) + '.R' : n.endsWith('.R') ? n.slice(0, -2) + '.L' : n;
const mirrorKey = k => Object.fromEntries(Object.entries(k).map(([n, v]) => [swapName(n), [-v[0], v[1], v[2]]]));
export function forSide(ex, side) {
  if (!side || side === ex.side) return ex;
  return {
    ...ex, side,
    keys: ex.keys.map(mirrorKey),
    contacts: ex.contacts?.map(([n, o]) => [swapName(n), o]), anchor: ex.anchor && swapName(ex.anchor),
    props: ex.props?.map(p => ({ ...p, from: p.from?.map(swapName), to: p.to && swapName(p.to), hands: p.hands?.map(swapName), bone: p.bone && swapName(p.bone), heels: p.heels?.map(swapName) })),
    yaw: ex.mirrorYaw ? -(ex.yaw ?? 70) : ex.yaw
  };
}

// 1 · half-kneeling hip flexor stretch (left knee down, left arm up)
const HF_A = {
  ...spine([[0, 1, -0.03], [0, 1, -0.05], [0.02, 1, -0.05], [0.03, 1, -0.04], [0.03, 1, 0], ], [0.02, 1, 0.08], [0, 1, 0.12]),
  ...leg('R', [0, -0.08, 1], [0, -1, -0.06], [0, -0.25, 1]),
  ...leg('L', [0, -1, -0.28], [0, -0.03, -1], [0, -0.7, -1]),
  ...arm('L', [0.2, 1, 0.08], [0.1, 1, 0.12]),
  ...arm('R', [-0.2, -1, 0.25], [0.15, -0.4, 1])
};
const HF_B = {
  ...HF_A,
  ...spine([[0, 1, -0.1], [0, 1, -0.12], [-0.02, 1, -0.12], [-0.05, 1, -0.1], [-0.06, 1, -0.06]], [0, 1, 0.04], [0, 1, 0.08]),
  ...leg('R', [0, -0.2, 1], [0, -1, -0.28], [0, -0.25, 1]),
  ...leg('L', [0, -1, -0.5], [0, -0.06, -1], [0, -0.62, -1]),
  ...arm('L', [0.12, 1, -0.06], [0.05, 1, -0.06])
};

// 2 · 90/90 hip switches (seated, knees tip side to side)
const SW_A = {
  ...spine([[0, 1, 0.12], [0, 1, 0.12], [0, 1, 0.1], [0, 1, 0.08], [0, 1, 0.05]], [0, 1, 0.1], [0, 1, 0.15]),
  ...leg('R', [-0.4, -0.12, 0.9], [0.9, -0.06, 0.4], [0.55, -0.25, 0.8]),
  ...leg('L', [0.9, -0.12, 0.4], [0.4, -0.06, -0.9], [0.25, -0.35, -0.9]),
  ...arm('R', [-0.2, -1, 0.35], [0.2, -0.5, 1]), ...arm('L', [0.2, -1, 0.35], [-0.2, -0.5, 1])
};
const SW_M = {
  ...spine([[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]], [0, 1, 0.05], [0, 1, 0.1]),
  ...leg('R', [-0.4, 0.5, 0.77], [-0.05, -0.97, 0.22], [0, -0.25, 1]),
  ...leg('L', [0.4, 0.5, 0.77], [0.05, -0.97, 0.22], [0, -0.25, 1]),
  ...arm('R', [-0.2, -1, 0.35], [0.2, -0.5, 1]), ...arm('L', [0.2, -1, 0.35], [-0.2, -0.5, 1])
};

// 3 · supine hamstring stretch with band (right leg up)
const SUP = d => rx(d, -90);
const HB_A = {
  root: SUP(ROOT), ...spine([[0, 0.03, -1], [0, 0.02, -1], [0, 0, -1], [0, -0.02, -1], [0, -0.03, -1]], [0, 0.15, -1], [0, 0.12, -1]),
  ...leg('L', [0, -0.02, 1], [0, 0, 1], [0, 1, 0.25]),
  ...leg('R', [0, 0.94, 0.34], [0, 0.94, 0.34], [0, 0.35, -0.94]),
  ...arm('L', [0.12, 0.45, 0.88], [-0.05, 0.9, 0.42]), ...arm('R', [-0.12, 0.45, 0.88], [0.05, 0.9, 0.42])
};
const HB_B = {
  ...HB_A,
  ...leg('R', [0, 0.99, 0.12], [0, 0.99, 0.12], [0, 0.15, -1]),
  ...arm('L', [0.12, 0.6, 0.8], [-0.05, 0.97, 0.2]), ...arm('R', [-0.12, 0.6, 0.8], [0.05, 0.97, 0.2])
};

// 4 · deep squat hold, heels raised, kettlebell at the chest
const SQ_A = {
  root: [0, 0.3, 0.95],
  ...spine([[0, 1, 0.45], [0, 1, 0.32], [0, 1, 0.26], [0, 1, 0.16], [0, 1, 0.1]], [0, 1, 0.15], [0, 1, 0.2]),
  ...leg('R', [-0.42, 0.25, 0.87], [-0.1, -0.82, -0.56], [-0.15, -0.5, 0.85]),
  ...leg('L', [0.42, 0.25, 0.87], [0.1, -0.82, -0.56], [0.15, -0.5, 0.85]),
  ...arm('R', [-0.1, -0.9, 0.42], [0.32, 0.5, 0.8]), ...arm('L', [0.1, -0.9, 0.42], [-0.32, 0.5, 0.8])
};
const SQ_B = {
  ...SQ_A,
  ...spine([[0, 1, 0.3], [0, 1, 0.24], [0, 1, 0.18], [0, 1, 0.1], [0, 1, 0.05]], [0, 1, 0.12], [0, 1, 0.18]),
  ...leg('R', [-0.5, 0.32, 0.8], [-0.12, -0.8, -0.58], [-0.15, -0.5, 0.85]),
  ...leg('L', [0.5, 0.32, 0.8], [0.12, -0.8, -0.58], [0.15, -0.5, 0.85]),
  ...arm('R', [-0.18, -0.9, 0.42], [0.32, 0.5, 0.8]), ...arm('L', [0.18, -0.9, 0.42], [-0.32, 0.5, 0.8])
};

// 5a · foam roller, front of the thigh (prone on forearms, right leg on the roller)
const PR = d => rx(d, 80);
const RQ = {
  root: PR(ROOT), ...spine([[0, 0.22, 1], [0, 0.26, 1], [0, 0.3, 1], [0, 0.34, 1], [0, 0.38, 1]], [0, 0.45, 1], [0, 0.3, 1]),
  ...leg('R', [0, -0.12, -1], [0, -0.08, -1], [0, -0.55, -0.83]),
  ...leg('L', [0.8, -0.22, -0.55], [0.15, -0.12, -1], [0, -0.6, -0.8]),
  ...arm('R', [-0.08, -1, 0.05], [0.18, -0.04, 1]), ...arm('L', [0.08, -1, 0.05], [-0.18, -0.04, 1])
};
// 5b · foam roller, calf (seated, hips up on the hands, right calf on the roller)
const RC = {
  root: rx(ROOT, -35), ...spine([[0, 0.8, -0.6], [0, 0.82, -0.57], [0, 0.85, -0.52], [0, 0.88, -0.47], [0, 0.9, -0.42]], [0, 1, -0.1], [0, 1, 0.1]),
  ...leg('R', [0, -0.12, 1], [0, -0.04, 1], [0, 1, 0.25]),
  ...leg('L', [0.12, 0.4, 0.9], [0.04, -0.95, 0.3], [0, -0.25, 1]),
  ...arm('R', [-0.15, -0.9, -0.4], [-0.05, -0.96, -0.28]), ...arm('L', [0.15, -0.9, -0.4], [0.05, -0.96, -0.28])
};

// 6 · kneeling sit (seiza)
const KS_A = {
  ...spine([[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]], [0, 1, 0.05], [0, 1, 0.1]),
  ...leg('R', [-0.08, -0.4, 0.92], [0, -0.06, -1], [0, -0.15, -1]),
  ...leg('L', [0.08, -0.4, 0.92], [0, -0.06, -1], [0, -0.15, -1]),
  ...arm('R', [-0.08, -1, 0.12], [0.05, -0.8, 0.6]), ...arm('L', [0.08, -1, 0.12], [-0.05, -0.8, 0.6])
};
const KS_B = { ...KS_A, ...spine([[0, 1, -0.04], [0, 1, -0.05], [0, 1, -0.05], [0, 1, -0.04], [0, 1, -0.02]], [0, 1, 0.03], [0, 1, 0.08]) };

export const EXERCISES = {
  'hip-flexor': {
    name: { de: 'Hüftbeuger-Dehnung im Kniestand', en: 'Half-kneeling hip flexor stretch' },
    cue: { de: 'Po anspannen, Becken einrollen, minimal nach vorn schieben, hinteren Arm hoch.', en: 'Squeeze your glutes, tuck the pelvis, shift slightly forward, back arm up.' },
    keys: [HF_A, HF_B], period: 5, yaw: 70, side: 'L', mirrorYaw: true,
    contacts: [['foot.R', 0.75], ['lowerleg01.L', 0.5]], anchor: 'foot.R'
  },
  'hip-switch': {
    name: { de: '90/90 Hip Switches', en: '90/90 hip switches' },
    cue: { de: 'Knie von Seite zu Seite kippen, Oberkörper bleibt aufrecht.', en: 'Tip both knees side to side, keep your chest tall.' },
    keys: [SW_A, SW_M, mirrorKey(SW_A)], period: 6, perCycle: 2, yaw: 10, camUp: 9,
    contacts: [['upperleg01.R', 1.0], ['upperleg01.L', 1.0], ['lowerleg01.R', 0.5], ['lowerleg01.L', 0.5], ['foot.R', 0.4], ['foot.L', 0.4]], anchor: 'root'
  },
  'hamstring-band': {
    name: { de: 'Beinbeuger-Dehnung mit Band', en: 'Hamstring stretch with band' },
    cue: { de: 'Bein gestreckt hochziehen, gegen das Band drücken, dann tiefer gehen.', en: 'Pull the straight leg up, press into the band, then go deeper.' },
    keys: [HB_A, HB_B], period: 8, yaw: 80, side: 'R', mirrorYaw: true,
    contacts: [['spine02', 1.0], ['root', 1.1], ['lowerleg02.L', 0.45], ['head', 0.9]], anchor: 'root',
    props: [{ type: 'band', from: ['lowerarm02.L', 'lowerarm02.R'], to: 'foot.R' }]
  },
  'squat-hold': {
    name: { de: 'Hocke halten', en: 'Deep squat hold' },
    cue: { de: 'Fersen erhöht, tief runter, Ellbogen drücken die Knie sanft nach außen.', en: 'Heels raised, sink deep, elbows gently press the knees out.' },
    keys: [SQ_A, SQ_B], period: 5, yaw: 40,
    contacts: [['toe1-1.R', 0.25], ['toe1-1.L', 0.25]], anchor: 'root',
    props: [{ type: 'kettlebell', hands: ['lowerarm02.L', 'lowerarm02.R'], offset: [0, -1.15, 0.15] }, { type: 'block', heels: ['foot.L', 'foot.R'] }]
  },
  'roll-quad': {
    name: { de: 'Faszienrolle Oberschenkel vorne', en: 'Foam roll front thigh' },
    cue: { de: 'Langsam rollen, an festen Stellen kurz bleiben und atmen.', en: 'Roll slowly, pause on tight spots and breathe.' },
    keys: [RQ, RQ], period: 4, yaw: 75, side: 'R', mirrorYaw: true,
    contacts: [['lowerarm01.R', 0.45], ['lowerarm01.L', 0.45]], anchor: 'lowerarm01.R',
    props: [{ type: 'roller', bone: 'upperleg02.R', along: [-0.4, 0.85], gap: 1.75 }]
  },
  'roll-calf': {
    name: { de: 'Faszienrolle Wade', en: 'Foam roll calf' },
    cue: { de: 'Langsam rollen, an festen Stellen kurz bleiben und atmen.', en: 'Roll slowly, pause on tight spots and breathe.' },
    keys: [RC, RC], period: 4, yaw: 75, side: 'R', mirrorYaw: true,
    contacts: [['wrist.R', 0.25], ['wrist.L', 0.25], ['foot.L', 0.75]], anchor: 'foot.L',
    props: [{ type: 'roller', bone: 'lowerleg01.R', along: [0.1, 1.6], gap: 1.25 }]
  },
  'kneeling-sit': {
    name: { de: 'Kniesitz', en: 'Kneeling sit' },
    cue: { de: 'Po auf die Fersen, Fußrücken flach, Oberkörper aufrecht. Zu intensiv? Kissen zwischen Po und Fersen.', en: 'Sit back on your heels, tops of the feet flat, chest tall. Too intense? Put a cushion between seat and heels.' },
    keys: [KS_A, KS_B], period: 5, yaw: 70,
    contacts: [['lowerleg01.R', 0.5], ['lowerleg01.L', 0.5], ['foot.R', 0.35], ['foot.L', 0.35]], anchor: 'lowerleg01.R'
  },
  // kept for the #demo link
  'lunge-reach': {
    name: { de: 'Dynamischer Ausfallschritt', en: 'Dynamic lunge with reach' },
    cue: { de: 'Hüfte langsam nach vorne schieben, Arm lang nach oben strecken.', en: 'Slowly shift your hips forward and reach long overhead.' },
    keys: [
      { ...HF_A, ...spine([[0, 1, -0.05], [0, 1, -0.08], [0.03, 1, -0.08], [0.05, 1, -0.06], [0.06, 1, -0.02]], [0.03, 1, 0.08], [0, 1, 0.12]), ...leg('L', [0, -1, -0.25], [0, -0.03, -1], [0, -0.7, -1]), ...arm('L', [0.25, 1, 0.15], [0.15, 1, 0.2]), ...arm('R', [-0.12, -1, 0.45], [0, -0.55, 1]) },
      { ...HF_A, ...spine([[0, 1, -0.18], [0, 1, -0.22], [-0.05, 1, -0.22], [-0.1, 1, -0.2], [-0.12, 1, -0.15]], [-0.05, 1, 0], [-0.03, 1, 0.05]), ...leg('R', [0, -0.32, 1], [0, -1, -0.5], [0, -0.25, 1]), ...leg('L', [0, -1, -0.75], [0, -0.12, -1], [0, -0.55, -1]), ...arm('L', [-0.35, 1, -0.25], [-0.45, 1, -0.3]), ...arm('R', [-0.12, -1, 0.45], [0, -0.55, 1]) }
    ],
    period: 4.5, yaw: 70, contacts: [['foot.R', 0.75], ['lowerleg01.L', 0.5]], anchor: 'foot.R'
  }
};
