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
    yaw: ex.mirrorYaw ? -(ex.yaw ?? 70) : ex.yaw,
    grip: ex.grip?.map(g => g === 'L' ? 'R' : 'L'),
    target: ex.target?.map(t => ({ b: t.b.map(swapName), f: t.f && [-t.f[0], t.f[1], t.f[2]] })),
    hands: ex.hands && Object.fromEntries(Object.entries(ex.hands).map(([k, h]) => [k === 'L' ? 'R' : 'L', h === 'fist' ? h : { f: [-h.f[0], h.f[1], h.f[2]], n: [-h.n[0], h.n[1], h.n[2]] }]))
  };
}

// 1 · half-kneeling hip flexor stretch (left knee down, left arm up)
const HF_A = {
  ...spine([[0, 1, -0.03], [0, 1, -0.05], [0.02, 1, -0.05], [0.03, 1, -0.04], [0.03, 1, 0], ], [0.02, 1, 0.08], [0, 1, 0.12]),
  ...leg('R', [0, -0.08, 1], [0, -1, -0.06], [0, -0.25, 1]),
  ...leg('L', [0, -1, -0.28], [0, -0.03, -1], [0, -0.7, -1]),
  ...arm('L', [0.2, 1, 0.08], [0.1, 1, 0.12]),
  ...arm('R', [-0.12, -1, 0.3], [0.12, -0.8, 0.6])
};
const HF_B = {
  ...HF_A,
  ...spine([[0, 1, -0.1], [0, 1, -0.12], [-0.02, 1, -0.12], [-0.05, 1, -0.1], [-0.06, 1, -0.06]], [0, 1, 0.04], [0, 1, 0.08]),
  ...leg('R', [0, -0.2, 1], [0, -1, -0.28], [0, -0.25, 1]),
  ...leg('L', [0, -1, -0.5], [0, -0.06, -1], [0, -0.62, -1]),
  ...arm('L', [0.12, 1, -0.06], [0.05, 1, -0.06])
};

// 2 · 90/90 hip switches: feet stay planted, both knees rotate around the hip–foot line from one side to the other
const V = { add: (a, b) => a.map((x, i) => x + b[i]), sub: (a, b) => a.map((x, i) => x - b[i]), mul: (a, k) => a.map(x => x * k),
  dot: (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
V.len = a => Math.hypot(...a); V.n = a => V.mul(a, 1 / V.len(a));
function switchKeys(n = 9) {
  const LT = 4.2, LS = 4.34, KNEE_Y = 0.7; // thigh, shin length; knee height when it rests on the floor
  const legs = { R: { H: [-1.06, 0.99, -0.05], F: [-3.9, 0.82, 4.4] }, L: { H: [1.06, 0.99, -0.05], F: [3.9, 0.82, 4.4] } };
  for (const g of Object.values(legs)) {
    const d = V.sub(g.F, g.H), dl = V.len(d), u = V.n(d), a = (LT * LT - LS * LS + dl * dl) / (2 * dl);
    g.C = V.add(g.H, V.mul(u, a)); g.r = Math.sqrt(LT * LT - a * a);
    g.v1 = V.n(V.sub([0, 1, 0], V.mul(u, u[1]))); g.v2 = V.n(V.cross(u, g.v1)); if (g.v2[0] < 0) g.v2 = V.mul(g.v2, -1);
    g.max = Math.acos(Math.max(-1, Math.min(1, (KNEE_Y - g.C[1]) / (g.r * g.v1[1]))));
  }
  const keys = [];
  for (let k = 0; k < n; k++) {
    const s = 1 - 2 * k / (n - 1), key = {
      ...spine([[0, 1, -0.42], [0, 1, -0.38], [0, 1, -0.32], [0, 1, -0.26], [0, 1, -0.2]], [0, 1, 0.15], [0, 1, 0.25]),
      ...arm('R', [-0.25, -0.97, -0.05], [-0.06, -1, 0.02]), ...arm('L', [0.25, -0.97, -0.05], [0.06, -1, 0.02])
    };
    for (const [side, g] of Object.entries(legs)) {
      const phi = s * Math.min(g.max, 1.75), K = V.add(g.C, V.add(V.mul(g.v1, g.r * Math.cos(phi)), V.mul(g.v2, g.r * Math.sin(phi))));
      const sx = side === 'L' ? 1 : -1;
      Object.assign(key, leg(side, V.n(V.sub(K, g.H)), V.n(V.sub(g.F, K)), [sx * 0.3 + 0.35 * Math.sin(phi), -0.35, 0.88]));
    }
    keys.push(key);
  }
  return keys;
}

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
  ...arm('R', [-0.08, -1, -0.35], [0.18, -0.04, 1]), ...arm('L', [0.08, -1, -0.35], [-0.18, -0.04, 1])
};
const RQ_B = { ...RQ, ...arm('R', [-0.08, -1, 0.45], [0.18, -0.04, 1]), ...arm('L', [0.08, -1, 0.45], [-0.18, -0.04, 1]) };
// 5b · foam roller, calf (seated, hips up on the hands, right calf on the roller)
const RC = {
  root: rx(ROOT, -35), ...spine([[0, 0.8, -0.6], [0, 0.82, -0.57], [0, 0.85, -0.52], [0, 0.88, -0.47], [0, 0.9, -0.42]], [0, 1, -0.1], [0, 1, 0.1]),
  ...leg('R', [0, -0.12, 1], [0, -0.04, 1], [0, 1, 0.25]),
  ...leg('L', [-0.12, -0.02, 1], [-0.1, 0.06, 1], [0, 1, 0.25]),
  ...arm('R', [-0.15, -0.97, -0.1], [-0.05, -0.99, -0.05]), ...arm('L', [0.15, -0.97, -0.1], [0.05, -0.99, -0.05])
};
const RC_B = { ...RC, root: rx(ROOT, -40), ...arm('R', [-0.15, -0.85, -0.5], [-0.05, -0.92, -0.38]), ...arm('L', [0.15, -0.85, -0.5], [0.05, -0.92, -0.38]) };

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
    areas: ['hip', 'thigh'], equip: 'none', art: 'static', pos: 'kneel', level: 'easy', sided: true, secs: 45,
    target: [{"b": ["pelvis.L", "upperleg01.L", "upperleg02.L"], "f": [0, 0, 1]}],
    name: { de: 'Hüftbeuger-Dehnung im Kniestand', en: 'Half-kneeling hip flexor stretch' },
    cue: { de: 'Po anspannen, Becken einrollen, minimal nach vorn schieben, hinteren Arm hoch.', en: 'Squeeze your glutes, tuck the pelvis, shift slightly forward, back arm up.' },
    keys: [HF_A, HF_A], period: 5, yaw: 70, side: 'L', mirrorYaw: true, hands: { R: { f: [0, -0.2, 1], n: [0, -1, 0.15] } },
    contacts: [['foot.R', 0.75], ['lowerleg01.L', 0.5]], anchor: 'foot.R'
  },
  'hip-switch': {
    areas: ['hip'], equip: 'none', art: 'dynamic', pos: 'sit', level: 'medium', sided: false, secs: 60,
    target: [{"b": ["pelvis.L", "pelvis.R"]}, {"b": ["upperleg01.L", "upperleg01.R"], "f": [0, 0, -1]}],
    name: { de: '90/90 Hip Switches', en: '90/90 hip switches' },
    cue: { de: 'Knie von Seite zu Seite kippen, Oberkörper bleibt aufrecht.', en: 'Tip both knees side to side, keep your chest tall.' },
    keys: switchKeys(), period: 6, perCycle: 2, yaw: 25, camUp: 5, hands: { L: { f: [0.3, 0, -1], n: [0, -1, 0] }, R: { f: [-0.3, 0, -1], n: [0, -1, 0] } },
    contacts: [['upperleg01.R', 0.8], ['upperleg01.L', 0.8]], anchor: 'root'
  },
  'hamstring-band': {
    areas: ['hamstrings'], equip: 'band', art: 'static', pos: 'lie', level: 'easy', sided: true, secs: 60,
    target: [{"b": ["upperleg01.R", "upperleg02.R"], "f": [0, 0, -1]}],
    name: { de: 'Beinbeuger-Dehnung mit Band', en: 'Hamstring stretch with band' },
    cue: { de: 'Bein gestreckt hochziehen, gegen das Band drücken, dann tiefer gehen.', en: 'Pull the straight leg up, press into the band, then go deeper.' },
    keys: [HB_B, HB_B], period: 8, grip: ['L', 'R'], yaw: 80, side: 'R', mirrorYaw: true,
    contacts: [['spine02', 1.0], ['root', 1.1], ['lowerleg02.L', 0.45], ['head', 0.9]], anchor: 'root',
    props: [{ type: 'band', from: ['metacarpal3.L', 'metacarpal3.R'], to: 'foot.R' }]
  },
  'squat-hold': {
    areas: ['hip', 'calf'], equip: 'kettlebell', art: 'static', pos: 'stand', level: 'medium', sided: false, secs: 30,
    target: [{"b": ["upperleg01.L", "upperleg02.L"], "f": [-1, 0, 0]}, {"b": ["upperleg01.R", "upperleg02.R"], "f": [1, 0, 0]}],
    name: { de: 'Hocke halten', en: 'Deep squat hold' },
    cue: { de: 'Fersen erhöht, tief runter, Ellbogen drücken die Knie sanft nach außen.', en: 'Heels raised, sink deep, elbows gently press the knees out.' },
    keys: [SQ_B, SQ_B], period: 5, yaw: 40, grip: ['L', 'R'],
    contacts: [['toe1-1.R', 0.25], ['toe1-1.L', 0.25]], anchor: 'root',
    props: [{ type: 'kettlebell', hands: ['lowerarm02.L', 'lowerarm02.R'], offset: [0, -1.15, 0.15] }]
  },
  'roll-quad': {
    areas: ['thigh'], equip: 'roller', art: 'dynamic', pos: 'lie', level: 'easy', sided: true, secs: 30,
    target: [{"b": ["upperleg01.R", "upperleg02.R"], "f": [0, 0, 1]}],
    name: { de: 'Faszienrolle Oberschenkel vorne', en: 'Foam roll front thigh' },
    cue: { de: 'Langsam rollen, an festen Stellen kurz bleiben und atmen.', en: 'Roll slowly, pause on tight spots and breathe.' },
    keys: [RQ, RQ_B], period: 4, yaw: 75, side: 'R', mirrorYaw: true, hands: { L: { f: [-0.15, 0, 1], n: [0, -1, 0] }, R: { f: [0.15, 0, 1], n: [0, -1, 0] } },
    contacts: [['lowerarm01.R', 0.45], ['lowerarm01.L', 0.45]], anchor: 'lowerarm01.R',
    props: [{ type: 'roller', bone: 'upperleg02.R', fixAt: 0.25, f: 0.3, gap: 1.75 }]
  },
  'roll-calf': {
    areas: ['calf'], equip: 'roller', art: 'dynamic', pos: 'sit', level: 'easy', sided: true, secs: 30,
    target: [{"b": ["lowerleg01.R", "lowerleg02.R"], "f": [0, 0, -1]}],
    name: { de: 'Faszienrolle Wade', en: 'Foam roll calf' },
    cue: { de: 'Langsam rollen, an festen Stellen kurz bleiben und atmen.', en: 'Roll slowly, pause on tight spots and breathe.' },
    keys: [RC, RC_B], period: 4, yaw: 75, side: 'R', mirrorYaw: true, hands: { L: { f: [0.2, 0, 1], n: [0, -1, 0] }, R: { f: [-0.2, 0, 1], n: [0, -1, 0] } },
    contacts: [['wrist.R', 0.25], ['wrist.L', 0.25]], anchor: 'wrist.R',
    props: [{ type: 'roller', bone: 'lowerleg01.R', fixAt: 0.25, f: 0.6, gap: 1.25 }]
  },
  'kneeling-sit': {
    areas: ['calf', 'thigh'], equip: 'none', art: 'static', pos: 'kneel', level: 'easy', sided: false, secs: 90,
    target: [{"b": ["upperleg02.L", "lowerleg01.L", "lowerleg02.L"], "f": [0, 0, 1]}, {"b": ["upperleg02.R", "lowerleg01.R", "lowerleg02.R"], "f": [0, 0, 1]}],
    name: { de: 'Kniesitz', en: 'Kneeling sit' },
    cue: { de: 'Po auf die Fersen, Fußrücken flach, Oberkörper aufrecht. Zu intensiv? Kissen zwischen Po und Fersen.', en: 'Sit back on your heels, tops of the feet flat, chest tall. Too intense? Put a cushion between seat and heels.' },
    keys: [KS_A, KS_A], period: 5, yaw: 70, hands: { L: { f: [0, -0.35, 1], n: [0, -1, -0.3] }, R: { f: [0, -0.35, 1], n: [0, -1, -0.3] } },
    contacts: [['lowerleg01.R', 0.5], ['lowerleg01.L', 0.5], ['foot.R', 0.35], ['foot.L', 0.35]], anchor: 'lowerleg01.R'
  },
  'lunge-reach': {
    areas: ['hip'], equip: 'none', art: 'dynamic', pos: 'kneel', level: 'easy', sided: true, secs: 45,
    name: { de: 'Dynamischer Ausfallschritt', en: 'Dynamic lunge with reach' },
    cue: { de: 'Hüfte langsam nach vorne schieben, Arm lang nach oben strecken.', en: 'Slowly shift your hips forward and reach long overhead.' },
    keys: [
      { ...HF_A, ...spine([[0, 1, -0.05], [0, 1, -0.08], [0.03, 1, -0.08], [0.05, 1, -0.06], [0.06, 1, -0.02]], [0.03, 1, 0.08], [0, 1, 0.12]), ...leg('L', [0, -1, -0.25], [0, -0.03, -1], [0, -0.7, -1]), ...arm('L', [0.25, 1, 0.15], [0.15, 1, 0.2]), ...arm('R', [-0.12, -1, 0.45], [0, -0.55, 1]) },
      { ...HF_A, ...spine([[0, 1, -0.18], [0, 1, -0.22], [-0.05, 1, -0.22], [-0.1, 1, -0.2], [-0.12, 1, -0.15]], [-0.05, 1, 0], [-0.03, 1, 0.05]), ...leg('R', [0, -0.32, 1], [0, -1, -0.5], [0, -0.25, 1]), ...leg('L', [0, -1, -0.75], [0, -0.12, -1], [0, -0.55, -1]), ...arm('L', [-0.35, 1, -0.25], [-0.45, 1, -0.3]), ...arm('R', [-0.12, -1, 0.45], [0, -0.55, 1]) }
    ],
    period: 4.5, yaw: 70, side: 'L', mirrorYaw: true, contacts: [['foot.R', 0.75], ['lowerleg01.L', 0.5]], anchor: 'foot.R',
    target: [{ b: ['pelvis.L', 'upperleg01.L', 'upperleg02.L'], f: [0, 0, 1] }]
  }
};

// ---------- Paket 1 ----------
const PRN = d => rx(d, 80);
const TWS = 28;
const hand = (f, n) => ({ f, n });
const FLOOR = hand([0, 0, 1], [0, -1, 0]);

// child's pose
const CP_A = {
  root: rx(ROOT, 60), ...spine([[0, 0.15, 1], [0, -0.15, 1], [0, -0.38, 1], [0, -0.5, 1], [0, -0.55, 1]], [0, -0.35, 1], [0, -0.4, 1]),
  ...leg('R', [-0.18, -0.4, 0.9], [0, -0.06, -1], [0, -0.15, -1]), ...leg('L', [0.18, -0.4, 0.9], [0, -0.06, -1], [0, -0.15, -1]),
  ...arm('R', [-0.12, -0.35, 1], [-0.08, -0.2, 1]), ...arm('L', [0.12, -0.35, 1], [0.08, -0.2, 1])
};
const CP_B = { ...CP_A, ...spine([[0, 0.22, 1], [0, -0.06, 1], [0, -0.3, 1], [0, -0.45, 1], [0, -0.52, 1]], [0, -0.35, 1], [0, -0.4, 1]) };

// cat-cow
const QL = { ...leg('R', [-0.08, -1, 0], [0, -0.05, -1], [0, -0.55, -0.85]), ...leg('L', [0.08, -1, 0], [0, -0.05, -1], [0, -0.55, -0.85]),
  ...arm('R', [-0.08, -1, 0], [-0.05, -1, 0]), ...arm('L', [0.08, -1, 0], [0.05, -1, 0]) };
const CAT = { root: PRN(ROOT), ...QL, ...spine([[0, 0.55, 1], [0, 0.45, 1], [0, 0.2, 1], [0, -0.05, 1], [0, -0.2, 1]], [0, -0.75, 0.65], [0, -0.9, 0.35]) };
const COW = { root: rx(ROOT, 95), ...QL, ...spine([[0, -0.05, 1], [0, 0.0, 1], [0, 0.15, 1], [0, 0.35, 1], [0, 0.5, 1]], [0, 0.55, 1], [0, 0.6, 1]) };

// cross-body shoulder stretch (left arm)
const XB = {
  ...arm('L', [-1, -0.05, 0.3], [-1, 0, 0.12]),
  ...arm('R', [0.05, -0.75, 0.66], [0.75, 0.55, 0.35])
};

// doorway chest stretch (left arm on the frame, right foot forward)
const DW = {
  ...spine([[0, 1, 0.08], [0, 1, 0.08], [0, 1, 0.06], [0, 1, 0.04], [0, 1, 0]], [0, 1, 0.08], [0, 1, 0.1]),
  ...leg('R', [0, -1, 0.3], [0, -1, -0.02], [0, -0.25, 1]), ...leg('L', [0, -1, -0.2], [0, -1, -0.2], [0, -0.3, 1]),
  ...arm('L', [1, 0, -0.35], [0, 1, -0.05]), ...arm('R', [-0.15, -1, 0.05], [-0.1, -1, 0.1])
};

// wrist flexor stretch (left arm forward, fingers down)
const WF = {
  ...arm('L', [0.08, -0.05, 1], [0.06, -0.05, 1]),
  ...arm('R', [0.1, -0.35, 0.93], [0.45, 0.2, 0.87])
};

// ear to shoulder, cross-legged (stretch on the left side)
const ES = {
  ...spine([[0, 1, -0.05], [0, 1, -0.03], [0, 1, 0], [0, 1, 0], [0, 1, 0]], [-0.4, 1, 0.05], [-0.6, 1, 0.1]),
  ...leg('L', [0.72, -0.15, 0.68], [-0.92, -0.08, 0.38], [-0.3, -0.3, 0.9]), ...leg('R', [-0.72, -0.12, 0.68], [0.92, -0.05, 0.32], [0.3, -0.3, 0.9]),
  ...arm('L', [0.12, -1, 0.05], [0.05, -0.7, 0.7]), ...arm('R', [-0.55, 0.75, 0.2], [0.85, 0.5, 0.1])
};

// downward dog
const DD = {
  root: rx(ROOT, 125), ...spine([[0, -0.55, 0.85], [0, -0.6, 0.8], [0, -0.65, 0.76], [0, -0.68, 0.73], [0, -0.7, 0.71]], [0, -0.85, 0.5], [0, -0.95, 0.25]),
  ...leg('R', [-0.04, -0.82, -0.57], [-0.02, -0.92, -0.4], [0, -0.3, 1]), ...leg('L', [0.04, -0.82, -0.57], [0.02, -0.92, -0.4], [0, -0.3, 1]),
  ...arm('R', [-0.1, -0.7, 0.71], [-0.08, -0.72, 0.69]), ...arm('L', [0.1, -0.7, 0.71], [0.08, -0.72, 0.69])
};
const DD_B = { ...DD, ...leg('R', [-0.04, -0.85, -0.53], [-0.02, -0.94, -0.33], [0, -0.3, 1]), ...leg('L', [0.04, -0.85, -0.53], [0.02, -0.94, -0.33], [0, -0.3, 1]) };

// world's greatest stretch (left foot forward)
const WG_LEGS = { ...leg('L', [0.15, -0.08, 1], [0, -1, 0.02], [0, -0.25, 1]), ...leg('R', [-0.05, -0.5, -0.87], [-0.03, -0.45, -0.89], [0, -0.7, 0.7]) };
const WG_A = { root: rx(ROOT, 60), ...WG_LEGS, ...spine([[0, 0.35, 1], [0, 0.3, 1], [0, 0.25, 1], [0, 0.2, 1], [0, 0.15, 1]], [0, 0.05, 1], [0, -0.1, 1]),
  ...arm('R', [0.05, -1, 0.12], [0.02, -1, 0.05]), ...arm('L', [-0.2, -1, 0.15], [-0.1, -1, 0.05]) };
const WG_C = { ...WG_A, ...arm('L', [0.12, 1, 0], [0.08, 1, 0]), ...spine([[0, 0.35, 1], [0, 0.32, 1], [0, 0.3, 1], [0, 0.28, 1], [0, 0.25, 1]], [0, 0.2, 1], [0, 0.15, 1]),
  tw: { spine03: TWS, spine02: TWS, spine01: TWS, neck01: TWS } };

// standing quad stretch (left leg)
const SQS = {
  ...spine([[0, 1, 0.02], [0, 1, 0.02], [0, 1, 0], [0, 1, 0], [0, 1, 0]], [0, 1, 0.05], [0, 1, 0.1]),
  ...leg('L', [0.02, -1, -0.12], [0, 0.98, -0.2], [0, 0.3, -1]),
  ...arm('L', [0.15, -0.95, -0.3], [0.08, -0.55, -0.83]), ...arm('R', [-1, -0.15, 0], [-1, -0.05, 0.05])
};

// supine figure 4 (left ankle on right knee)
const F4 = {
  root: SUP(ROOT), ...spine([[0, 0.03, -1], [0, 0.02, -1], [0, 0, -1], [0, -0.02, -1], [0, -0.03, -1]], [0, 0.15, -1], [0, 0.12, -1]),
  ...leg('R', [-0.04, 0.72, 0.69], [0, -0.82, 0.57], [0, -0.15, 1]),
  ...leg('L', [0.537, 0.71, 0.455], [-0.979, 0.178, 0.103], [-0.55, 0.15, 0.82]),
  ...arm('R', [-0.35, -0.03, 0.94], [-0.25, -0.02, 0.97]), ...arm('L', [0.35, -0.03, 0.94], [0.25, -0.02, 0.97])
};
const F4_B = { ...F4, ...spine([[0, 0.05, -1], [0, 0.03, -1], [0, 0.01, -1], [0, -0.01, -1], [0, -0.02, -1]], [0, 0.15, -1], [0, 0.12, -1]) };

Object.assign(EXERCISES, {
  'child-pose': {
    areas: ['back'], equip: 'none', art: 'static', pos: 'kneel', level: 'easy', sided: false, secs: 60,
    target: [{ b: ['spine05', 'spine04', 'spine03'], f: [0, 0, -1] }],
    name: { de: 'Kindhaltung', en: "Child's pose" },
    cue: { de: 'Setz dich auf die Fersen und leg den Oberkörper ab. Streck die Arme weit nach vorn. Atme ruhig in den Rücken.', en: 'Sit back on your heels and fold forward. Reach your arms long. Breathe slowly into your back.' },
    keys: [CP_A, CP_B], period: 5, yaw: 70, hands: { L: FLOOR, R: FLOOR },
    contacts: [['lowerleg01.R', 0.5], ['lowerleg01.L', 0.5], ['wrist.R', 0.25], ['wrist.L', 0.25], ['head', 0.95]], anchor: 'lowerleg01.R'
  },
  'cat-cow': {
    areas: ['back'], equip: 'none', art: 'dynamic', pos: 'kneel', level: 'easy', sided: false, secs: 45,
    target: [{ b: ['spine05', 'spine04', 'spine03', 'spine02', 'spine01'], f: [0, 0, -1] }],
    name: { de: 'Katze-Kuh', en: 'Cat-cow' },
    cue: { de: 'Geh in den Vierfüßlerstand. Mach den Rücken rund, dann senk den Bauch. Bewege dich im Rhythmus deines Atems.', en: 'Start on all fours. Round your back, then let your belly sink. Move with your breath.' },
    keys: [CAT, COW], period: 6, yaw: 80, hands: { L: FLOOR, R: FLOOR },
    contacts: [['lowerleg01.R', 0.5], ['lowerleg01.L', 0.5], ['wrist.R', 0.25], ['wrist.L', 0.25]], anchor: 'lowerleg01.R'
  },
  'cross-body': {
    areas: ['shoulder'], equip: 'none', art: 'static', pos: 'stand', level: 'easy', sided: true, secs: 30,
    target: [{ b: ['shoulder01.L', 'upperarm01.L', 'clavicle.L'], f: [1, 0.3, -0.6] }],
    name: { de: 'Arm vor der Brust', en: 'Cross-body shoulder stretch' },
    cue: { de: 'Zieh den linken Arm quer vor die Brust. Halte ihn mit der rechten Hand am Oberarm. Lass die Schultern locker.', en: 'Bring your left arm across your chest. Hold it at the upper arm. Keep your shoulders relaxed.' },
    keys: [XB, XB], period: 5, yaw: 25, side: 'L', mirrorYaw: true, hands: { R: hand([-0.3, 0.2, 1], [0, 0, -1]) }
  },
  'doorway-chest': {
    areas: ['chest'], equip: 'none', art: 'static', pos: 'stand', level: 'easy', sided: true, secs: 30,
    target: [{ b: ['breast.L', 'shoulder01.L', 'clavicle.L', 'spine01'], f: [0.5, 0, 1] }],
    name: { de: 'Türrahmen-Dehnung', en: 'Doorway chest stretch' },
    cue: { de: 'Leg den linken Unterarm an den Türrahmen, Ellbogen auf Schulterhöhe. Mach einen kleinen Schritt nach vorn. Spür die Dehnung in der Brust.', en: 'Place your left forearm on a door frame at shoulder height. Take a small step forward. Feel the stretch in your chest.' },
    keys: [DW, DW], period: 5, yaw: 35, side: 'L', mirrorYaw: true, hands: { L: hand([0, 1, 0], [-1, 0, 0]) },
    anchor: 'foot.R', props: [{ type: 'post', bone: 'lowerarm01.L', f: 0.5, dx: 0.55 }]
  },
  'wrist-flexor': {
    areas: ['arms'], equip: 'none', art: 'static', pos: 'stand', level: 'easy', sided: true, secs: 30,
    target: [{ b: ['lowerarm01.L', 'lowerarm02.L', 'wrist.L'], f: [0, 0, 1] }],
    name: { de: 'Unterarm-Dehnung', en: 'Forearm stretch' },
    cue: { de: 'Streck den linken Arm nach vorn, Finger nach unten. Zieh die Finger mit der anderen Hand sanft zu dir.', en: 'Extend your left arm, fingers pointing down. Gently pull your fingers toward you.' },
    keys: [WF, WF], period: 5, yaw: 60, side: 'L', mirrorYaw: true, hands: { L: hand([0, -1, 0.15], [0, 0.1, 1]), R: hand([0.9, -0.4, 0], [0, 0, -1]) }
  },
  'neck-side': {
    areas: ['neck'], equip: 'none', art: 'static', pos: 'sit', level: 'easy', sided: true, secs: 30,
    target: [{ b: ['neck01', 'neck02', 'neck03', 'clavicle.L'], f: [1, 0.2, -0.2] }],
    name: { de: 'Ohr zur Schulter', en: 'Ear to shoulder' },
    cue: { de: 'Neig den Kopf sanft nach rechts. Lass die linke Schulter sinken. Nicht ziehen, nur halten.', en: "Gently tilt your head to the right. Let your left shoulder drop. Don't pull, just hold." },
    keys: [ES, ES], period: 5, yaw: 15, side: 'L', mirrorYaw: true, hands: { R: hand([1, 0.3, 0], [0, -1, 0]) },
    contacts: [['upperleg01.R', 0.8], ['upperleg01.L', 0.8]], anchor: 'root'
  },
  'down-dog': {
    areas: ['full', 'hamstrings', 'calf', 'shoulder'], equip: 'none', art: 'static', pos: 'stand', level: 'easy', sided: false, secs: 45,
    target: [{ b: ['upperleg02.L', 'upperleg02.R', 'lowerleg01.L', 'lowerleg01.R', 'lowerleg02.L', 'lowerleg02.R'], f: [0, 0, -1] }],
    name: { de: 'Herabschauender Hund', en: 'Downward dog' },
    cue: { de: 'Schieb die Hüfte nach oben und hinten. Drück die Hände in den Boden. Die Knie dürfen leicht gebeugt sein.', en: 'Push your hips up and back. Press your hands into the floor. Keep a soft bend in your knees.' },
    keys: [DD, DD_B], period: 6, yaw: 80, hands: { L: FLOOR, R: FLOOR },
    contacts: [['foot.R', 0.75], ['foot.L', 0.75], ['wrist.R', 0.25], ['wrist.L', 0.25]], anchor: 'foot.R'
  },
  'worlds-greatest': {
    areas: ['full', 'hip', 'back'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'medium', sided: true, secs: 60,
    target: [{ b: ['pelvis.R', 'upperleg01.R', 'upperleg02.R'], f: [0, 0, 1] }],
    name: { de: 'Beste Dehnung der Welt', en: "World's greatest stretch" },
    cue: { de: 'Mach einen tiefen Ausfallschritt, beide Hände innen neben dem vorderen Fuß. Dreh dann den Arm zur Decke auf und schau ihm nach.', en: 'Step into a deep lunge, both hands inside your front foot. Then rotate your arm to the ceiling and follow it with your eyes.' },
    keys: [WG_A, WG_C], period: 7, yaw: 60, side: 'L', mirrorYaw: true, hands: { R: FLOOR, L: hand([0, 0, 1], [0, -1, 0]) },
    contacts: [['foot.L', 0.75], ['toe1-1.R', 0.25], ['wrist.R', 0.25]], anchor: 'foot.L'
  },
  'quad-stand': {
    areas: ['thigh'], equip: 'none', art: 'static', pos: 'stand', level: 'easy', sided: true, secs: 30,
    target: [{ b: ['upperleg01.L', 'upperleg02.L'], f: [0, 0, 1] }],
    name: { de: 'Oberschenkel-Vorderseite im Stehen', en: 'Standing quad stretch' },
    cue: { de: 'Steh auf einem Bein. Zieh die Ferse zum Gesäß. Halte die Knie nebeneinander.', en: 'Stand on one leg. Pull your heel toward your glutes. Keep your knees together.' },
    keys: [SQS, SQS], period: 5, yaw: 70, side: 'L', mirrorYaw: true, grip: ['L'],
    contacts: [['foot.R', 0.75]], anchor: 'foot.R'
  },
  'figure-four': {
    areas: ['hip'], equip: 'none', art: 'static', pos: 'lie', level: 'easy', sided: true, secs: 45,
    target: [{ b: ['pelvis.L', 'upperleg01.L'], f: [1, 0, -0.4] }],
    name: { de: 'Figur 4 liegend', en: 'Supine figure four' },
    cue: { de: 'Leg dich auf den Rücken, Füße aufgestellt. Leg den linken Knöchel aufs rechte Knie. Lass das linke Knie locker nach außen sinken.', en: 'Lie on your back, feet flat. Rest your left ankle on your right knee. Let your left knee gently drop outward.' },
    keys: [F4, F4_B], period: 6, yaw: 40, camUp: 12, hands: { L: FLOOR, R: FLOOR }, side: 'L', mirrorYaw: true, contacts: [['spine02', 1.0], ['root', 1.1], ['head', 0.9], ['foot.R', 0.75]], anchor: 'root'
  }
});
