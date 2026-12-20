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
const mx = v => v && [-v[0], ...v.slice(1)];
const mirrorHands = h => h && Object.fromEntries(Object.entries(h).map(([k, x]) => [k === 'L' ? 'R' : 'L', x === 'fist' ? x : { f: mx(x.f), n: mx(x.n) }]));
const mirrorIK = g => ({ ...g, limb: g.limb.slice(0, -1) + (g.limb.endsWith('L') ? 'R' : 'L'), at: g.at && swapName(g.at), floor: g.floor && swapName(g.floor), off: mx(g.off), pole: mx(g.pole), foot: mx(g.foot) });
const mirrorKey = k => Object.fromEntries(Object.entries(k).map(([n, v]) =>
  n === 'ik' ? [n, v.map(mirrorIK)] : n === 'tw' ? [n, Object.fromEntries(Object.entries(v).map(([b, d]) => [swapName(b), -d]))] :
  n === 'hands' ? [n, mirrorHands(v)] : [swapName(n), mx(v)]));
export function forSide(ex, side) {
  if (!side || side === ex.side) return ex;
  return {
    ...ex, side,
    keys: ex.keys.map(mirrorKey),
    contacts: ex.contacts?.map(([n, o]) => [swapName(n), o]), anchor: ex.anchor && swapName(ex.anchor),
    props: ex.props?.map(p => ({ ...p, from: p.from?.map(swapName), to: p.to && swapName(p.to), hands: p.hands?.map(swapName), bone: p.bone && swapName(p.bone), heels: p.heels?.map(swapName), under: p.under?.map(swapName), dx: p.dx && -p.dx })),
    yaw: ex.mirrorYaw ? -(ex.yaw ?? 70) : ex.yaw,
    grip: ex.grip?.map(g => g === 'L' ? 'R' : 'L'),
    target: ex.target?.map(t => ({ b: t.b.map(swapName), f: t.f && [-t.f[0], t.f[1], t.f[2]] })),
    hands: mirrorHands(ex.hands), ik: ex.ik && ex.ik.map(mirrorIK)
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
const TWT = 45;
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

// ---------- Baukasten: Grundhaltungen (vor allem für neue Pakete) ----------
// Each base is a full keyframe; exercises spread one and override what differs. Hands/feet on the floor or on
// other body parts are placed with ik goals (see FigureView.solveIK) instead of hand-tuned directions.
const flatSpine = d => spine([d, d, d, d, d], d, d);
export const BASE = {
  stand: {},
  longSit: { ...spine([[0, 1, 0.05], [0, 1, 0.05], [0, 1, 0.03], [0, 1, 0], [0, 1, 0]], [0, 1, 0.05], [0, 1, 0.1]),
    ...leg('R', [-0.08, -0.04, 1], [-0.04, -0.03, 1], [0, 1, 0.2]), ...leg('L', [0.08, -0.04, 1], [0.04, -0.03, 1], [0, 1, 0.2]) },
  crossSit: { ...spine([[0, 1, -0.05], [0, 1, -0.03], [0, 1, 0], [0, 1, 0], [0, 1, 0]], [0, 1, 0.08], [0, 1, 0.12]),
    ...leg('L', [0.72, -0.15, 0.68], [-0.92, -0.08, 0.38], [-0.3, -0.3, 0.9]), ...leg('R', [-0.72, -0.12, 0.68], [0.92, -0.05, 0.32], [0.3, -0.3, 0.9]) },
  supine: { root: SUP(ROOT), ...spine([[0, 0.03, -1], [0, 0.02, -1], [0, 0, -1], [0, -0.02, -1], [0, -0.03, -1]], [0, 0.15, -1], [0, 0.12, -1]),
    ...leg('R', [-0.06, -0.02, 1], [-0.03, 0, 1], [0, 1, 0.25]), ...leg('L', [0.06, -0.02, 1], [0.03, 0, 1], [0, 1, 0.25]),
    ...arm('R', [-0.3, -0.03, 0.95], [-0.2, -0.02, 0.98]), ...arm('L', [0.3, -0.03, 0.95], [0.2, -0.02, 0.98]) },
  prone: { root: PRN(ROOT), ...flatSpine([0, 0.02, 1]),
    ...leg('R', [-0.06, -0.06, -1], [-0.03, -0.04, -1], [0, -0.5, -0.87]), ...leg('L', [0.06, -0.06, -1], [0.03, -0.04, -1], [0, -0.5, -0.87]) },
  quad: { root: PRN(ROOT), ...QL, ...spine([[0, 0.2, 1], [0, 0.2, 1], [0, 0.2, 1], [0, 0.2, 1], [0, 0.2, 1]], [0, 0.1, 1], [0, 0, 1]) },
  seiza: KS_A
};
const SIT = [['upperleg01.R', 0.8], ['upperleg01.L', 0.8]], LIE = [['spine02', 1.0], ['root', 1.1], ['head', 0.9]];

// ---------- Paket 2 ----------
const BF = { ...BASE.longSit, ...spine([[0, 1, 0.25], [0, 1, 0.22], [0, 1, 0.18], [0, 1, 0.12], [0, 1, 0.08]], [0, 1, 0.15], [0, 1, 0.2]),
  ...leg('L', [0.8, -0.3, 0.52], [-0.7, -0.12, 0.7], [-0.25, 0.1, 1]), ...leg('R', [-0.8, -0.3, 0.52], [0.7, -0.12, 0.7], [0.25, 0.1, 1]),
  ik: [{ limb: 'leg.L', at: 'root', off: [0.45, -1.2, 5.2], pole: [1, -0.2, 0] }, { limb: 'leg.R', at: 'root', off: [-0.45, -1.2, 5.2], pole: [-1, -0.2, 0] },
    { limb: 'arm.L', at: 'foot.L', f: 0.5, off: [0.2, 0.5, 0], pole: [1, -0.2, -0.4] }, { limb: 'arm.R', at: 'foot.R', f: 0.5, off: [-0.2, 0.5, 0], pole: [-1, -0.2, -0.4] }] };
const BF_B = { ...BF, ik: [{ ...BF.ik[0], off: [0.45, -1.6, 5.2], pole: [1, -0.45, 0] }, { ...BF.ik[1], off: [-0.45, -1.6, 5.2], pole: [-1, -0.45, 0] }, BF.ik[2], BF.ik[3]] };

const PG = { ...spine([[0, 1, 0.1], [0, 1, 0.08], [0, 1, 0.05], [0, 1, 0.02], [0, 1, 0]], [0, 1, 0.08], [0, 1, 0.12]),
  ...leg('L', [0.35, -0.3, 0.89], [-0.95, -0.05, 0.25], [-0.3, -0.3, 0.9]), ...leg('R', [-0.06, -0.42, -0.9], [-0.02, -0.14, -0.99], [0, -0.55, -0.83]),
  ik: [{ limb: 'arm.L', floor: 'upperleg01.L', off: [2.1, 1.9], pole: [1, 0, -0.3] }, { limb: 'arm.R', floor: 'upperleg01.R', off: [-2.1, 1.9], pole: [-1, 0, -0.3] }] };
const PG_B = { ...PG, ...spine([[0, 1, 0.25], [0, 1, 0.22], [0, 1, 0.18], [0, 1, 0.12], [0, 1, 0.08]], [0, 1, 0.15], [0, 1, 0.2]) };

const LS_ARMS = { ...arm('L', [0.2, -0.97, 0.05], [0.12, -0.98, 0.12]), ...arm('R', [-0.85, -0.1, 0.5], [-0.6, 0.1, 0.8]) };
const LS_F = { ...LS_ARMS, ...leg('L', [0, -0.55, 0.84], [0, -0.75, 0.66], [0, 0.1, 1]) };
const LS_M = { ...LS_ARMS, ...leg('L', [0, -1, 0], [0, -1, 0], [0, -0.25, 1]) };
const LS_B = { ...LS_ARMS, ...leg('L', [0, -0.85, -0.53], [0, -0.75, -0.66], [0, -0.6, 0.8]) };

const ST = { ...BASE.supine, root: [-0.834, 0.48, -0.268],
  ...leg('R', [-0.75, -0.1, 0.65], [-0.2, -0.05, -0.98], [-0.2, 0.2, 0.96]), ...leg('L', [-0.7, 0.15, 0.7], [-0.2, 0.05, -0.98], [-0.2, 0.2, 0.96]),
  ...arm('L', [1, -0.03, 0.12], [1, -0.02, 0.12]), ...arm('R', [-1, -0.03, 0.12], [-1, -0.02, 0.12]), tw: { spine04: 12, spine03: 18, spine02: 18, spine01: 12, head: 25 },
  ik: [{ limb: 'leg.R', floor: 'upperleg01.R', off: [-2.2, 6.6], pole: [-1, 0, 0.1] }, { limb: 'leg.L', at: 'foot.R', f: 0, off: [0.2, 1.0, -0.4], pole: [-1, 0.5, 0.1] }] };
const ST_B = { ...ST, ik: [ST.ik[0], { ...ST.ik[1], off: [0.2, 1.5, -0.4] }] };

const SPH = { ...BASE.prone, ...leg('R', [-0.05, -0.02, -1], [-0.02, -0.02, -1], [0, -0.35, -0.94]), ...leg('L', [0.05, -0.02, -1], [0.02, -0.02, -1], [0, -0.35, -0.94]),
  ...spine([[0, 0.3, 1], [0, 0.45, 1], [0, 0.6, 1], [0, 0.7, 1], [0, 0.75, 1]], [0, 0.75, 0.66], [0, 0.45, 1]),
  ...arm('R', [-0.05, -1, 0.08], [0.1, -0.06, 1]), ...arm('L', [0.05, -1, 0.08], [-0.1, -0.06, 1]) };
const SPH_B = { ...SPH, ...spine([[0, 0.26, 1], [0, 0.4, 1], [0, 0.55, 1], [0, 0.65, 1], [0, 0.7, 1]], [0, 0.7, 0.7], [0, 0.4, 1]) };

const SC = up => ({ ...arm('L', up, [0, 1, 0]), ...arm('R', [-up[0], up[1], up[2]], [0, 1, 0]),
  ik: [{ limb: 'arm.L', at: 'spine01', f: 1, off: [1.55, -0.45, 0.25] }, { limb: 'arm.R', at: 'spine01', f: 1, off: [-1.55, -0.45, 0.25] }] });

const SF = { ...BASE.longSit, root: rx(ROOT, 20), ...spine([[0, 0.85, 0.53], [0, 0.78, 0.63], [0, 0.7, 0.71], [0, 0.62, 0.78], [0, 0.55, 0.83]], [0, 0.45, 0.9], [0, 0.3, 0.95]),
  ik: [{ limb: 'arm.L', at: 'lowerleg02.L', f: 0.3, off: [0.25, 0.5, 0] }, { limb: 'arm.R', at: 'lowerleg02.R', f: 0.3, off: [-0.25, 0.5, 0] }] };
const SF_B = { ...SF, root: rx(ROOT, 28), ...spine([[0, 0.75, 0.66], [0, 0.66, 0.75], [0, 0.58, 0.81], [0, 0.5, 0.87], [0, 0.44, 0.9]], [0, 0.35, 0.94], [0, 0.2, 0.98]),
  ik: [{ limb: 'arm.L', at: 'foot.L', f: 0, off: [0.25, 0.6, 0] }, { limb: 'arm.R', at: 'foot.R', f: 0, off: [-0.25, 0.6, 0] }] };

const WC = { ...spine([[0, 1, 0.3], [0, 1, 0.32], [0, 1, 0.34], [0, 1, 0.36], [0, 1, 0.38]], [0, 1, 0.4], [0, 1, 0.42]),
  ...leg('R', [0, -0.88, 0.47], [0, -1, -0.12], [0, -0.25, 1]), ...leg('L', [0, -0.9, -0.43], [0, -0.92, -0.39], [0, -0.3, 1]),
  ...arm('L', [0.15, 0.05, 1], [0.08, 0.35, 0.94]), ...arm('R', [-0.15, 0.05, 1], [-0.08, 0.35, 0.94]) };
const WC_B = { ...WC, ...leg('R', [0, -0.85, 0.53], [0, -1, -0.05], [0, -0.25, 1]), ...leg('L', [0, -0.88, -0.48], [0, -0.9, -0.43], [0, -0.3, 1]) };

const AO_A = { ...arm('L', [0.2, 0, 1], [0.08, 0, 1]), ...arm('R', [-0.2, 0, 1], [-0.08, 0, 1]) };
const AO_B = { ...arm('L', [0.95, 0.05, -0.3], [0.95, 0.05, -0.3]), ...arm('R', [-0.95, 0.05, -0.3], [-0.95, 0.05, -0.3]) };

const CT_ARMS = { ...arm('L', [0.15, -0.95, 0.25], [0.05, -0.6, 0.8]), ...arm('R', [-0.15, -0.95, 0.25], [-0.05, -0.6, 0.8]),
  ik: [{ limb: 'arm.L', at: 'upperleg02.L', f: 0.6, off: [0, 0.7, 0], pole: [0.3, 0, -1] }, { limb: 'arm.R', at: 'upperleg02.R', f: 0.6, off: [0, 0.7, 0], pole: [-0.3, 0, -1] }] };
const CT_A = { ...BASE.longSit, ...CT_ARMS, neck01: [0, 0.92, 0.38], head: [0, 0.95, 0.3] };
const CT_B = { ...BASE.longSit, ...CT_ARMS, neck01: [0, 1, -0.1], head: [0, 1, -0.02] };

const p2 = (o) => ({ autoGround: true, ...o });
Object.assign(EXERCISES, {
  'butterfly': p2({
    areas: ['hip', 'thigh'], equip: 'none', art: 'static', pos: 'sit', level: 'easy', sided: false, secs: 60,
    target: [{ b: ['upperleg01.L', 'upperleg02.L'], f: [-1, 0, 0] }, { b: ['upperleg01.R', 'upperleg02.R'], f: [1, 0, 0] }],
    name: { de: 'Schmetterling', en: 'Butterfly stretch' },
    cue: { de: 'Setz dich hin und leg die Fußsohlen aneinander. Halt die Füße fest. Lass die Knie locker nach unten sinken.', en: 'Sit and press the soles of your feet together. Hold your feet. Let your knees sink down.' },
    keys: [BF, BF_B], period: 6, yaw: 8, contacts: [...SIT, ['foot.L', 0.4], ['foot.R', 0.4], ['lowerleg01.L', 0.5], ['lowerleg01.R', 0.5]], anchor: 'root'
  }),
  'pigeon': p2({
    areas: ['hip'], equip: 'none', art: 'static', pos: 'sit', level: 'medium', sided: true, secs: 60,
    target: [{ b: ['pelvis.L', 'upperleg01.L'], f: [0.3, 0, -1] }],
    name: { de: 'Taube', en: 'Pigeon pose' },
    cue: { de: 'Leg das linke Bein angewinkelt vor dich, das rechte lang nach hinten. Stütz dich mit den Händen ab. Halte die Hüfte gerade.', en: 'Bend your left leg in front of you, right leg long behind. Support yourself with your hands. Keep your hips square.' },
    keys: [PG, PG_B], period: 6, yaw: 15, camUp: 8, side: 'L', mirrorYaw: true, hands: { L: FLOOR, R: FLOOR },
    contacts: [['lowerleg02.L', 0.45], ['lowerleg01.L', 0.5], ['upperleg02.L', 0.6], ['lowerleg01.R', 0.45], ['foot.R', 0.35]], anchor: 'lowerleg01.R'
  }),
  'leg-swing': p2({
    areas: ['hip', 'hamstrings'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'easy', sided: true, secs: 30,
    target: [{ b: ['upperleg01.L', 'upperleg02.L'] }],
    name: { de: 'Beinpendel vor und zurück', en: 'Front-to-back leg swings' },
    cue: { de: 'Halt dich an einer Wand fest. Schwing das linke Bein locker vor und zurück. Bleib dabei aufrecht.', en: 'Hold on to a wall. Swing your left leg loosely forward and back. Stay tall.' },
    keys: [LS_B, LS_M, LS_F], period: 2.4, yaw: 90, side: 'L', mirrorYaw: true,
    contacts: [['foot.R', 0.75]], anchor: 'foot.R', props: [{ type: 'post', bone: 'lowerarm02.R', f: 1, dx: -0.4 }]
  }),
  'supine-twist': p2({
    areas: ['back', 'hip'], equip: 'none', art: 'static', pos: 'lie', level: 'easy', sided: true, secs: 45,
    target: [{ b: ['spine05', 'spine04', 'spine03'], f: [0, 0, -1] }, { b: ['pelvis.L'], f: [1, 0, -0.3] }],
    name: { de: 'Liegender Drehsitz', en: 'Supine twist' },
    cue: { de: 'Leg dich auf den Rücken, Arme zur Seite. Lass beide Knie nach rechts sinken. Die Schultern bleiben am Boden.', en: 'Lie on your back, arms out wide. Let both knees drop to the right. Keep your shoulders down.' },
    keys: [ST, ST_B], period: 6, yaw: 0, pitch: 80, side: 'L', mirrorYaw: true, hands: { L: hand([1, 0, 0], [0, -1, 0]), R: hand([-1, 0, 0], [0, -1, 0]) }, contacts: LIE, anchor: 'root'
  }),
  'sphinx': p2({
    areas: ['back'], equip: 'none', art: 'static', pos: 'lie', level: 'easy', sided: false, secs: 45,
    target: [{ b: ['spine05', 'spine04', 'spine03'], f: [0, 0, 1] }],
    name: { de: 'Sphinx', en: 'Sphinx pose' },
    cue: { de: 'Leg dich auf den Bauch und stütz dich auf die Unterarme. Ellbogen unter die Schultern. Lass den Bauch locker.', en: 'Lie on your belly and prop yourself on your forearms. Elbows under shoulders. Keep your belly soft.' },
    keys: [SPH, SPH_B], period: 6, yaw: 75, hands: { L: FLOOR, R: FLOOR },
    contacts: [['lowerarm01.R', 0.45], ['lowerarm01.L', 0.45], ['upperleg02.R', 0.7], ['upperleg02.L', 0.7]], anchor: 'lowerarm01.R'
  }),
  'shoulder-circles': p2({
    areas: ['shoulder'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'easy', sided: false, secs: 30,
    target: [{ b: ['shoulder01.L', 'shoulder01.R', 'clavicle.L', 'clavicle.R'] }],
    name: { de: 'Schulterkreisen', en: 'Shoulder circles' },
    cue: { de: 'Leg die Fingerspitzen auf die Schultern. Mal mit den Ellbogen große, langsame Kreise.', en: 'Place your fingertips on your shoulders. Draw big, slow circles with your elbows.' },
    keys: [SC([0.62, -0.25, 0.74]), SC([0.55, 0.8, 0.2]), SC([0.4, -0.25, -0.88])], period: 4, yaw: 50
  }),
  'seated-fold': p2({
    areas: ['hamstrings', 'back'], equip: 'none', art: 'static', pos: 'sit', level: 'medium', sided: false, secs: 60,
    target: [{ b: ['upperleg01.L', 'upperleg02.L', 'upperleg01.R', 'upperleg02.R'], f: [0, 0, -1] }],
    name: { de: 'Vorbeuge im Sitzen', en: 'Seated forward fold' },
    cue: { de: 'Setz dich mit langen Beinen hin. Kipp das Becken nach vorn und greif Richtung Füße. Die Knie dürfen leicht gebeugt sein.', en: 'Sit with your legs long. Tip your pelvis forward and reach toward your feet. A soft bend in the knees is fine.' },
    keys: [SF, SF_B], period: 6, yaw: 75, camUp: 3, contacts: [...SIT, ['lowerleg02.R', 0.45], ['lowerleg02.L', 0.45]], anchor: 'root'
  }),
  'wall-calf': p2({
    areas: ['calf'], equip: 'none', art: 'static', pos: 'stand', level: 'medium', sided: true, secs: 30,
    target: [{ b: ['lowerleg01.L', 'lowerleg02.L'], f: [0, 0, -1] }],
    name: { de: 'Wadendehnung an der Wand', en: 'Wall calf stretch' },
    cue: { de: 'Stütz dich mit den Händen an der Wand ab. Stell das linke Bein lang nach hinten. Drück die Ferse in den Boden.', en: 'Put your hands on a wall. Step your left leg back, knee straight. Press your heel into the floor.' },
    keys: [WC, WC_B], period: 6, yaw: 90, side: 'L', mirrorYaw: true, hands: { L: hand([0, 1, 0], [0, 0, 1]), R: hand([0, 1, 0], [0, 0, 1]) },
    anchor: 'foot.L', props: [{ type: 'wall', bone: 'lowerarm02.L', f: 1, dx: -0.3, dz: 0.75 }]
  }),
  'arm-openers': p2({
    areas: ['chest', 'shoulder'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'easy', sided: false, secs: 30,
    target: [{ b: ['breast.L', 'breast.R', 'shoulder01.L', 'shoulder01.R'], f: [0, 0, 1] }],
    name: { de: 'Arme öffnen und schließen', en: 'Arm openers' },
    cue: { de: 'Streck die Arme vor dir aus. Öffne sie weit zur Seite und leicht nach hinten. Dann wieder schließen.', en: 'Reach your arms out in front. Open them wide and slightly back. Then close again.' },
    keys: [AO_A, AO_B], period: 3, yaw: 45
  }),
  'chin-tuck': p2({
    areas: ['neck'], equip: 'none', art: 'dynamic', pos: 'sit', level: 'easy', sided: false, secs: 30,
    target: [{ b: ['neck01', 'neck02', 'neck03'], f: [0, 0, -1] }],
    name: { de: 'Kinn zurückziehen', en: 'Chin tucks' },
    cue: { de: 'Sitz aufrecht. Schieb das Kinn waagerecht nach hinten, als würdest du ein Doppelkinn machen. Kurz halten, dann lösen.', en: 'Sit tall. Slide your chin straight back, like making a double chin. Hold briefly, then release.' },
    keys: [CT_A, CT_B], period: 4, yaw: 70, contacts: [...SIT, ['lowerleg02.R', 0.45], ['lowerleg02.L', 0.45]], anchor: 'root'
  })
});

const p3 = o => p2({ ikBlend: true, ...o });
// ---------- Rest · Runde 1 (Rücken) ----------
const QUADC = [['lowerleg01.R', 0.5], ['lowerleg01.L', 0.5], ['wrist.R', 0.25], ['wrist.L', 0.25]];
const HOOK = { ...leg('R', [-0.1, 0.6, 0.8], [-0.02, -0.97, 0.2], [0, -0.15, 1]), ...leg('L', [0.1, 0.6, 0.8], [0.02, -0.97, 0.2], [0, -0.15, 1]) };
const HEAD_HANDS = [{ limb: 'arm.L', at: 'head', f: 0.4, off: [0.55, -0.35, 0], pole: [1, 0.4, 0.2] }, { limb: 'arm.R', at: 'head', f: 0.4, off: [-0.55, -0.35, 0], pole: [-1, 0.4, 0.2] }];

const KC = { ...BASE.supine, ...leg('R', [-0.14, 0.62, -0.77], [-0.05, -0.42, 0.9], [0, 0.6, 0.8]), ...leg('L', [0.14, 0.62, -0.77], [0.05, -0.42, 0.9], [0, 0.6, 0.8]),
  ik: [{ limb: 'arm.L', at: 'lowerleg01.L', f: 0.25, off: [0.35, 0, 0], pole: [1, -0.3, 0] }, { limb: 'arm.R', at: 'lowerleg01.R', f: 0.25, off: [-0.35, 0, 0], pole: [-1, -0.3, 0] }] };
const KC_B = { ...KC, ...leg('R', [-0.14, 0.5, -0.87], [-0.05, -0.5, 0.87], [0, 0.6, 0.8]), ...leg('L', [0.14, 0.5, -0.87], [0.05, -0.5, 0.87], [0, 0.6, 0.8]) };

const SBS = d => ({ ...BASE.crossSit, ...spine([[-0.02 * d, 1, 0], [-0.1 * d, 1, 0], [-0.22 * d, 1, 0], [-0.34 * d, 1, 0], [-0.44 * d, 1, 0]], [-0.46 * d, 1, 0.05], [-0.42 * d, 1, 0.1]),
  ...arm('L', [-0.3 * d, 1, 0.05], [-0.75 * d, 0.65, 0.05]),
  ik: [{ limb: 'arm.R', floor: 'upperleg01.R', off: [-1.6 - 0.6 * d, 0.2], pole: [-0.4, 0, -1] }] });

const TR = { ...BASE.supine, ...HOOK, ...spine([[0, 0.38, -1], [0, 0.3, -1], [0, 0.12, -1], [0, -0.12, -1], [0, -0.35, -1]], [0, -0.42, -1], [0, -0.38, -1]), ik: HEAD_HANDS };
const TR_B = { ...TR, ...spine([[0, 0.38, -1], [0, 0.3, -1], [0, 0.08, -1], [0, -0.22, -1], [0, -0.48, -1]], [0, -0.55, -1], [0, -0.5, -1]) };

const LB = { ...CP_A, root: rx(ROOT, 75), ...spine([[0, 0.3, 1], [0, 0.05, 1], [0, -0.15, 1], [0, -0.25, 1], [0, -0.28, 1]], [0, -0.2, 1], [0, -0.1, 1]),
  ...leg('R', [-0.15, -0.65, 0.75], [0, -0.06, -1], [0, -0.15, -1]), ...leg('L', [0.15, -0.65, 0.75], [0, -0.06, -1], [0, -0.15, -1]),
  ...arm('L', [0.1, -0.1, 1], [-0.12, 0.55, -0.83]), ...arm('R', [-0.1, -0.1, 1], [0.12, 0.55, -0.83]) };
const LB_B = { ...LB, ...spine([[0, 0.28, 1], [0, 0.0, 1], [0, -0.22, 1], [0, -0.33, 1], [0, -0.36, 1]], [0, -0.25, 1], [0, -0.12, 1]) };

const SBB = d => ({ ...spine([[-0.03 * d, 1, 0], [-0.1 * d, 1, 0], [-0.2 * d, 1, 0], [-0.3 * d, 1, 0], [-0.38 * d, 1, 0]], [-0.4 * d, 1, 0.05], [-0.38 * d, 1, 0.1]),
  ...leg('R', [-0.06 - 0.05 * d, -1, 0], [-0.06 - 0.05 * d, -1, 0], [0, -0.25, 1]), ...leg('L', [0.08 - 0.05 * d, -1, 0], [0.08 - 0.05 * d, -1, 0], [0, -0.25, 1]),
  ...arm('L', [0.15 - 0.4 * d, 1, 0.05], [0.2 - 0.6 * d, 0.95, 0.05]), ...arm('R', [-0.4 - 0.3 * d, 0.92, 0.05], [-0.5 - 0.4 * d, 0.87, 0.05]) });

const WH = h => ({ root: rx(ROOT, -85), ...spine([[0, 0.1 + h, -1], [0, -0.15, -1], [0, -0.42, -1], [0, -0.68, -0.75], [0, -0.85, -0.5]], [0, -0.95, -0.15], [0, -1, 0.15]),
  ...leg('R', [-0.12, -0.45 - h, 0.89], [-0.05, -1, -0.08], [0, -0.2, 1]), ...leg('L', [0.12, -0.45 - h, 0.89], [0.05, -1, -0.08], [0, -0.2, 1]),
  ik: [{ limb: 'arm.L', floor: 'neck01', off: [1.6, -0.6], pole: [0.4, 0.2, -1] }, { limb: 'arm.R', floor: 'neck01', off: [-1.6, -0.6], pole: [-0.4, 0.2, -1] }] });

const TN_A = { ...BASE.quad, ...arm('R', [-0.1, 1, 0.05], [-0.05, 1, 0.05]), tw: { spine03: -15, spine02: -20, spine01: -20, neck01: -15, head: -15 },
  ik: [{ limb: 'arm.L', floor: 'upperarm01.L', off: [0.1, 0.2], pole: [0.3, 0, -1] }] };
const TN_B = { ...BASE.quad, ...spine([[0, 0.15, 1], [0, 0.08, 1], [0, 0, 1], [0, -0.1, 1], [0, -0.2, 1]], [0, -0.3, 1], [0, -0.35, 1]),
  ...arm('R', [0.75, -0.6, 0.2], [1, -0.15, 0.05]), tw: { spine03: 15, spine02: 22, spine01: 25, neck01: 20, head: 25 },
  ik: [{ limb: 'arm.L', floor: 'upperarm01.L', off: [0.1, 0.2], pole: [0.3, 0, -1] }] };

const RU = (th, sh, sp) => ({ ...BASE.supine, ...leg('R', [-0.1, th[0], th[1]], [-0.02, sh[0], sh[1]], [0, -0.15, 1]), ...leg('L', [0.1, th[0], th[1]], [0.02, sh[0], sh[1]], [0, -0.15, 1]),
  ...spine([[0, sp, -1], [0, sp, -1], [0, sp * 0.5, -1], [0, 0, -1], [0, 0.05, -1]], [0, 0.15, -1], [0, 0.2, -1]), ik: HEAD_HANDS });

const RD = s => ({ root: rx(ROOT, 35 * s), ...spine([[0, 1 - 0.5 * s, 0.9 * s], [0, 1 - 0.95 * s, s], [0, 1 - 1.35 * s, 0.95 * s], [0, 1 - 1.7 * s, 0.75 * s], [0, 1 - 1.9 * s, 0.5 * s]], [0, 1 - 2 * s, 0.25 * s], [0, 1 - 2 * s, 0.12 + 0.05 * s]),
  ...leg('R', [-0.06, -1, -0.28 * s], [-0.04, -1, 0.12 * s], [0, -0.25, 1]), ...leg('L', [0.06, -1, -0.28 * s], [0.04, -1, 0.12 * s], [0, -0.25, 1]),
  ...arm('L', [0.1, -1, 0.1 - 0.15 * s], [0.06, -1, 0.1 - 0.1 * s]), ...arm('R', [-0.1, -1, 0.1 - 0.15 * s], [-0.06, -1, 0.1 - 0.1 * s]) });

const JC = s => ({ ...RD(s), ...leg('R', [-0.06, -1, -0.2 * s], [-0.06, -1, -0.05 * s], [0, -0.25, 1]), ...leg('L', [0.06, -1, -0.2 * s], [0.06, -1, -0.05 * s], [0, -0.25, 1]),
  ...arm('L', [-0.12, -1, 0.15 - 0.15 * s], [-0.12, -1, 0.15 - 0.15 * s]), ...arm('R', [0.12, -1, 0.15 - 0.15 * s], [0.12, -1, 0.15 - 0.15 * s]) });

const PT = t => ({ ...BASE.supine, ...HOOK, root: rx(ROOT, -90 - 14 * t), ...spine([[0, 0.06 - 0.1 * t, -1], [0, 0.03 - 0.08 * t, -1], [0, 0, -1], [0, -0.02, -1], [0, -0.03, -1]], [0, 0.15, -1], [0, 0.12, -1]) });

// side-lying (on the left side, belly to +x, head to -z)
const SL = { root: [0.963, 0, -0.268], ...spine([[0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1]], [0.05, 0, -1], [0.1, 0, -1]),
  ...leg('R', [0.97, 0.02, 0.25], [0.05, 0, 1], [1, 0, 0.25]), ...leg('L', [0.97, -0.02, 0.25], [0.05, -0.02, 1], [1, -0.05, 0.25]),
  ...arm('L', [1, -0.12, 0.05], [1, -0.08, 0.05]) };
const OB_A = { ...SL, ...arm('R', [1, -0.02, 0.05], [1, -0.02, 0.05]) };
const OB_M = { ...SL, ...arm('R', [0.15, 1, 0.05], [0.1, 1, 0.05]), tw: { spine03: 25, spine02: 35, spine01: 40, neck01: 30, head: 30 } };
const OB_B = { ...SL, ...arm('R', [-1, -0.2, 0.05], [-1, -0.25, 0.05]), tw: { spine03: 35, spine02: 50, spine01: 60, neck01: 45, head: 45 } };

Object.assign(EXERCISES, {
  'knees-to-chest': p3({
    areas: ['back'], equip: 'none', art: 'static', pos: 'lie', level: 'easy', sided: false, secs: 45,
    target: [{ b: ['spine05', 'spine04'], f: [0, 1, 0] }],
    name: { de: 'Knie zur Brust', en: 'Knees to chest' },
    cue: { de: 'Leg dich auf den Rücken. Zieh beide Knie zur Brust und halt sie fest. Der untere Rücken wird lang.', en: 'Lie on your back. Hug both knees to your chest. Let your lower back lengthen.' },
    keys: [KC, KC_B], period: 6, yaw: 80, contacts: LIE, anchor: 'root'
  }),
  'side-bend-sit': p3({
    areas: ['back'], equip: 'none', art: 'static', pos: 'sit', level: 'easy', sided: true, secs: 45,
    target: [{ b: ['spine04', 'spine03', 'spine02', 'shoulder01.L'], f: [1, 0, 0] }],
    name: { de: 'Seitdehnung im Sitzen', en: 'Seated side bend' },
    cue: { de: 'Sitz im Schneidersitz. Streck den linken Arm über den Kopf und neig dich nach rechts. Beide Sitzknochen bleiben am Boden.', en: 'Sit cross-legged. Reach your left arm overhead and lean to the right. Keep both sit bones down.' },
    keys: [SBS(0.85), SBS(1)], period: 6, yaw: 10, side: 'L', mirrorYaw: true, hands: { R: hand([-1, 0, 0.3], [0, -1, 0]) }, contacts: SIT, anchor: 'root'
  }),
  'thoracic-roller': p3({
    areas: ['back'], equip: 'roller', art: 'static', pos: 'lie', level: 'medium', sided: false, secs: 45,
    target: [{ b: ['spine02', 'spine01'], f: [0, 0, 1] }],
    name: { de: 'Brustwirbelsäule über die Rolle', en: 'Thoracic extension on roller' },
    cue: { de: 'Leg die Rolle quer unter den oberen Rücken. Hände an den Hinterkopf. Lass den Oberkörper locker über die Rolle sinken.', en: 'Place the roller across your upper back. Hands behind your head. Let your upper body sink over the roller.' },
    keys: [TR, TR_B], period: 6, yaw: 80, contacts: [['root', 1.1], ['foot.R', 0.4], ['foot.L', 0.4]], anchor: 'foot.R',
    props: [{ type: 'roller', bone: 'spine02', fixAt: 0, f: 0.5, gap: 1.45 }]
  }),
  'lat-block': p3({
    areas: ['back', 'shoulder'], equip: 'block', art: 'static', pos: 'kneel', level: 'medium', sided: false, secs: 45,
    target: [{ b: ['shoulder01.L', 'shoulder01.R', 'spine02', 'spine03'], f: [0, -1, 0] }],
    name: { de: 'Lat-Dehnung am Block', en: 'Lat stretch on a block' },
    cue: { de: 'Knie dich hin und leg die Ellbogen auf einen Block. Hände über dem Kopf zusammen. Schieb den Po Richtung Fersen und lass die Brust sinken.', en: 'Kneel and rest your elbows on a block. Palms together overhead. Sit back toward your heels and let your chest sink.' },
    keys: [LB, LB_B], period: 6, yaw: 130, contacts: [['lowerleg01.R', 0.5], ['lowerleg01.L', 0.5], ['foot.R', 0.5], ['foot.L', 0.5]], anchor: 'lowerleg01.R',
    props: [{ type: 'block', under: ['lowerarm01.L', 'lowerarm01.R'], size: [3.4, 0, 1.6], gap: 0.45 }]
  }),
  'side-bend-band': p3({
    areas: ['back'], equip: 'band', art: 'static', pos: 'stand', level: 'medium', sided: true, secs: 30,
    target: [{ b: ['spine04', 'spine03', 'spine02', 'shoulder01.L'], f: [1, 0, 0] }],
    name: { de: 'Seitneigung mit Band', en: 'Standing side bend with band' },
    cue: { de: 'Halt das Band gespannt über dem Kopf. Neig dich langsam nach rechts. Die Hüfte schiebt leicht nach links.', en: 'Hold the band taut overhead. Slowly lean to the right. Let your hips shift slightly left.' },
    keys: [SBB(0.85), SBB(1)], period: 6, yaw: 8, side: 'L', mirrorYaw: true, grip: ['L', 'R'],
    props: [{ type: 'band', from: ['metacarpal3.L'], to: 'metacarpal3.R', toF: 1 }]
  }),
  'bridge-wheel': p3({
    areas: ['back', 'chest', 'shoulder'], equip: 'none', art: 'static', pos: 'lie', level: 'hard', sided: false, secs: 20,
    target: [{ b: ['spine05', 'spine04', 'spine03', 'spine02'], f: [0, 1, 0] }],
    name: { de: 'Brücke (Rad)', en: 'Wheel pose' },
    cue: { de: 'Hände neben den Kopf, Finger zu den Füßen. Drück Hüfte und Brust nach oben. Nur so weit, wie es gut geht.', en: 'Hands beside your head, fingers toward your feet. Press hips and chest up. Only go as far as feels good.' },
    keys: [WH(0), WH(0.1)], period: 6, yaw: 90, hands: { L: FLOOR, R: FLOOR }, contacts: [['foot.R', 0.4], ['foot.L', 0.4]], anchor: 'foot.R'
  }),
  'thread-needle': p3({
    areas: ['back', 'shoulder'], equip: 'none', art: 'dynamic', pos: 'kneel', level: 'easy', sided: true, secs: 45,
    target: [{ b: ['spine02', 'spine01', 'shoulder01.R'] }],
    name: { de: 'Faden einfädeln', en: 'Thread the needle' },
    cue: { de: 'Geh in den Vierfüßlerstand. Öffne den rechten Arm zur Decke. Fädle ihn dann unter dem linken Arm durch und leg die Schulter ab.', en: 'Start on all fours. Open your right arm to the ceiling. Then thread it under your left arm and rest your shoulder down.' },
    keys: [TN_A, TN_B], period: 6, yaw: -30, camUp: 6, side: 'R', mirrorYaw: true, hands: { L: FLOOR, R: hand([1, 0, 0], [0, 1, 0]) }, contacts: QUADC.slice(0, 2), anchor: 'lowerleg01.R'
  }),
  'roll-upper-back': p3({
    areas: ['back'], equip: 'roller', art: 'dynamic', pos: 'lie', level: 'easy', sided: false, secs: 30,
    target: [{ b: ['spine03', 'spine02', 'spine01'], f: [0, -1, 0] }],
    name: { de: 'Oberen Rücken ausrollen', en: 'Foam roll upper back' },
    cue: { de: 'Rolle unter den oberen Rücken, Hände an den Hinterkopf, Po anheben. Roll langsam vor und zurück.', en: 'Roller under your upper back, hands behind your head, hips up. Roll slowly back and forth.' },
    keys: [RU([0.45, 0.89], [-1, 0.1], -0.12), RU([0.62, 0.78], [-0.98, -0.2], 0.08)], period: 4, yaw: 80, contacts: [['foot.R', 0.4], ['foot.L', 0.4]], anchor: 'foot.R',
    props: [{ type: 'roller', bone: 'spine02', fixAt: 0, f: 0.5, gap: 1.45 }]
  }),
  'roll-down': p3({
    areas: ['back', 'hamstrings'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'easy', sided: false, secs: 45,
    target: [{ b: ['spine05', 'spine04', 'spine03', 'spine02'], f: [0, 0, -1] }],
    name: { de: 'Abrollen im Stehen', en: 'Standing roll down' },
    cue: { de: 'Kinn zur Brust und roll Wirbel für Wirbel nach unten. Knie leicht gebeugt. Dann langsam wieder hochrollen.', en: 'Chin to chest and roll down one vertebra at a time. Soft knees. Then slowly roll back up.' },
    keys: [RD(0), RD(0.5), RD(1)], period: 7, yaw: 90
  }),
  'pelvic-tilt': p3({
    areas: ['back'], equip: 'none', art: 'dynamic', pos: 'lie', level: 'easy', sided: false, secs: 45,
    target: [{ b: ['spine05', 'pelvis.L', 'pelvis.R'] }],
    name: { de: 'Becken kippen', en: 'Pelvic tilts' },
    cue: { de: 'Leg dich auf den Rücken, Füße aufgestellt. Drück den unteren Rücken sanft in den Boden. Dann wieder lösen.', en: 'Lie on your back, feet flat. Gently press your lower back into the floor. Then release.' },
    keys: [PT(0), PT(1)], period: 4, yaw: 85, hands: { L: FLOOR, R: FLOOR }, contacts: [...LIE, ['foot.R', 0.4], ['foot.L', 0.4]], anchor: 'root'
  }),
  'open-book': p3({
    areas: ['back', 'chest'], equip: 'none', art: 'dynamic', pos: 'lie', level: 'medium', sided: true, secs: 45,
    target: [{ b: ['spine03', 'spine02', 'spine01', 'breast.R'] }],
    name: { de: 'Buch öffnen', en: 'Open book' },
    cue: { de: 'Leg dich auf die linke Seite, Knie angewinkelt, Arme vor dir. Öffne den rechten Arm in einem Bogen zur anderen Seite und schau ihm nach.', en: 'Lie on your left side, knees bent, arms in front. Sweep your right arm over to the other side and follow it with your eyes.' },
    keys: [OB_A, OB_M, OB_B], period: 7, yaw: -60, pitch: 65, side: 'L', mirrorYaw: true, hands: { L: FLOOR },
    contacts: [['lowerleg01.L', 0.5], ['upperarm01.L', 0.2], ['upperleg01.L', 0.3]], anchor: 'root'
  }),
  'jefferson-curl': p3({
    areas: ['back', 'hamstrings'], equip: 'kettlebell', art: 'dynamic', pos: 'stand', level: 'hard', sided: false, secs: 30,
    target: [{ b: ['spine05', 'spine04', 'spine03', 'spine02'], f: [0, 0, -1] }, { b: ['upperleg01.L', 'upperleg01.R'], f: [0, 0, -1] }],
    name: { de: 'Jefferson Curl', en: 'Jefferson curl' },
    cue: { de: 'Nimm ein leichtes Gewicht. Roll Wirbel für Wirbel nach unten, Beine lang. Ganz langsam wieder hochrollen.', en: 'Use a light weight. Roll down one vertebra at a time, legs long. Roll back up very slowly.' },
    keys: [JC(0), JC(0.5), JC(1)], period: 8, yaw: 90, grip: ['L', 'R'],
    props: [{ type: 'kettlebell', hands: ['lowerarm02.L', 'lowerarm02.R'], offset: [0, -1.15, 0.1] }]
  })
});

// ---------- Rest · Runde 2 (Schulter) ----------
const SLP = d => ({ ...SL, ...arm('L', [1, -0.06, 0.02], [0, 1 - 0.55 * d, 0.85 * d]),
  ik: [{ limb: 'arm.R', at: 'lowerarm02.L', f: 0.75, off: [0, 0.45, 0], pole: [0.3, 1, 0.3] }] });

const PUP = d => ({ ...BASE.quad, root: rx(ROOT, 95), ...leg('R', [-0.1, -1, 0.05], [0, -0.05, -1], [0, -0.55, -0.85]), ...leg('L', [0.1, -1, 0.05], [0, -0.05, -1], [0, -0.55, -0.85]),
  ...spine([[0, -0.25 - 0.05 * d, 1], [0, -0.45 - 0.05 * d, 1], [0, -0.6 - 0.05 * d, 1], [0, -0.55, 1], [0, -0.35, 1]], [0, -0.15, 1], [0, 0, 1]),
  ...arm('L', [0.12, 0.05, 1], [0.1, -0.05, 1]), ...arm('R', [-0.12, 0.05, 1], [-0.1, -0.05, 1]) });

const BB = d => ({ ...spine([[0, 1, -0.04], [0, 1, -0.06], [0, 1, -0.08], [0, 1, -0.06], [0, 1, -0.02]], [0, 1, 0.08], [0, 1, 0.12]),
  ...arm('L', [0.2, -0.85 + 0.25 * d, -0.5 - 0.25 * d], [0.2, -0.85 + 0.25 * d, -0.5 - 0.25 * d]), ...arm('R', [-0.2, -0.85 + 0.25 * d, -0.5 - 0.25 * d], [-0.2, -0.85 + 0.25 * d, -0.5 - 0.25 * d]) });

const SIT_K = { ...leg('R', [-0.12, 0.45, 0.89], [-0.04, -0.95, 0.3], [0, -0.15, 1]), ...leg('L', [0.12, 0.45, 0.89], [0.04, -0.95, 0.3], [0, -0.15, 1]) };
const RS = d => ({ ...SIT_K, ...spine([[0, 1, -0.25 + 0.15 * d], [0, 1, -0.2 + 0.15 * d], [0, 1, -0.12 + 0.12 * d], [0, 1, -0.05 + 0.1 * d], [0, 1, 0]], [0, 1, 0.1], [0, 1, 0.15]),
  ik: [{ limb: 'arm.L', floor: 'root', off: [1.3, -3.1 - 0.5 * d], pole: [0.2, 0, -1] }, { limb: 'arm.R', floor: 'root', off: [-1.3, -3.1 - 0.5 * d], pole: [-0.2, 0, -1] }] });

const CF = d => ({ ...RD(0.9 + 0.1 * d), ...leg('R', [-0.15, -1, -0.15], [-0.15, -1, 0], [0, -0.25, 1]), ...leg('L', [0.15, -1, -0.15], [0.15, -1, 0], [0, -0.25, 1]),
  ...arm('L', [-0.22, 0.85 + 0.1 * d, 0.45 - 0.1 * d], [-0.22, 0.85 + 0.1 * d, 0.45 - 0.1 * d]), ...arm('R', [0.22, 0.85 + 0.1 * d, 0.45 - 0.1 * d], [0.22, 0.85 + 0.1 * d, 0.45 - 0.1 * d]) });

const WS = d => ({ ...leg('R', [-0.08, -1, 0.12], [-0.06, -1, 0.05], [0, -0.25, 1]), ...leg('L', [0.08, -1, 0.12], [0.06, -1, 0.05], [0, -0.25, 1]),
  ...arm('L', [1 - 0.45 * d, 0.05 + 0.8 * d, -0.12], [0.05 + 0.4 * d, 1, -0.12]), ...arm('R', [-1 + 0.45 * d, 0.05 + 0.8 * d, -0.12], [-0.05 - 0.4 * d, 1, -0.12]) });

const FA = d => ({ ...BASE.supine, ...HOOK, ...arm('L', [1 - 0.4 * d, -0.03, 0.1 - 0.9 * d], [0.05 + 0.4 * d, -0.03, -1]), ...arm('R', [-1 + 0.4 * d, -0.03, 0.1 - 0.9 * d], [-0.05 - 0.4 * d, -0.03, -1]) });

const ER = d => ({ ...arm('L', [0.15, -1, 0.05], [0.15 + 0.75 * d, -0.02, 1 - 0.45 * d]), ...arm('R', [-0.15, -1, 0.05], [-0.15 - 0.75 * d, -0.02, 1 - 0.45 * d]) });

const PTH = v => ({ ...arm('L', [0.5, v[0], v[1]], [0.5, v[0], v[1]]), ...arm('R', [-0.5, v[0], v[1]], [-0.5, v[0], v[1]]) });

const CAR = v => ({ ...arm('L', v, v), ...arm('R', [-0.15, -1, 0.05], [-0.1, -1, 0.1]) });

const SPU = d => ({ root: rx(ROOT, 55), ...spine([[0, 0.57, 0.82], [0, 0.57, 0.82], [0, 0.55 + 0.12 * d, 0.82], [0, 0.5 + 0.2 * d, 0.82], [0, 0.48 + 0.15 * d, 0.82]], [0, 0.55, 0.83], [0, 0.55, 0.83]),
  ...leg('R', [-0.06, -0.57, -0.82], [0, -0.05, -1], [0, -0.1, -1]), ...leg('L', [0.06, -0.57, -0.82], [0, -0.05, -1], [0, -0.1, -1]),
  ik: [{ limb: 'arm.L', floor: 'upperarm01.L', off: [0.15, 0.2], pole: [0, 0, -1] }, { limb: 'arm.R', floor: 'upperarm01.R', off: [-0.15, 0.2], pole: [0, 0, -1] }] });

const SW = v => ({ ...BASE.prone, ...spine([[0, 0.05, 1], [0, 0.08, 1], [0, 0.12, 1], [0, 0.15, 1], [0, 0.18, 1]], [0, 0.15, 1], [0, 0.1, 1]),
  ...arm('L', [v[0], 0.15, v[1]], [v[0], 0.18, v[1]]), ...arm('R', [-v[0], 0.15, v[1]], [-v[0], 0.18, v[1]]) });

Object.assign(EXERCISES, {
  'sleeper': p3({
    areas: ['shoulder'], equip: 'none', art: 'static', pos: 'lie', level: 'medium', sided: true, secs: 45,
    target: [{ b: ['shoulder01.L', 'upperarm01.L'], f: [0, 0, -1] }],
    name: { de: 'Schläfer-Dehnung', en: 'Sleeper stretch' },
    cue: { de: 'Leg dich auf die linke Seite, Oberarm vor dir, Ellbogen 90 Grad. Drück den Unterarm mit der anderen Hand sanft Richtung Boden.', en: 'Lie on your left side, upper arm in front, elbow at 90 degrees. Gently press the forearm toward the floor with your other hand.' },
    keys: [SLP(0.75), SLP(1)], period: 6, yaw: -60, pitch: 60, side: 'L', mirrorYaw: true,
    contacts: [['lowerleg01.L', 0.5], ['upperarm01.L', 0.2], ['upperleg01.L', 0.3]], anchor: 'root'
  }),
  'puppy': p3({
    areas: ['shoulder', 'back'], equip: 'none', art: 'static', pos: 'kneel', level: 'medium', sided: false, secs: 45,
    target: [{ b: ['shoulder01.L', 'shoulder01.R', 'upperarm01.L', 'upperarm01.R'], f: [0, -1, 0] }],
    name: { de: 'Welpenhaltung', en: 'Puppy pose' },
    cue: { de: 'Hüfte bleibt über den Knien. Wandere mit den Händen nach vorn und lass die Brust Richtung Boden sinken.', en: 'Keep your hips over your knees. Walk your hands forward and let your chest sink toward the floor.' },
    keys: [PUP(0), PUP(1)], period: 6, yaw: 80, hands: { L: FLOOR, R: FLOOR },
    contacts: [['lowerleg01.R', 0.5], ['lowerleg01.L', 0.5], ['lowerarm02.L', 0.9], ['lowerarm02.R', 0.9]], anchor: 'lowerleg01.R'
  }),
  'band-behind-back': p3({
    areas: ['shoulder', 'chest'], equip: 'band', art: 'static', pos: 'stand', level: 'medium', sided: false, secs: 45,
    target: [{ b: ['shoulder01.L', 'shoulder01.R', 'breast.L', 'breast.R'], f: [0, 0, 1] }],
    name: { de: 'Band hinter dem Rücken', en: 'Band behind the back' },
    cue: { de: 'Halt das Band hinter dem Rücken, Arme lang. Heb die Arme langsam nach hinten oben. Brust bleibt offen.', en: 'Hold the band behind your back, arms long. Slowly lift your arms back and up. Keep your chest open.' },
    keys: [BB(0.6), BB(1)], period: 6, yaw: 70, grip: ['L', 'R'],
    props: [{ type: 'band', from: ['metacarpal3.L'], to: 'metacarpal3.R', toF: 1 }]
  }),
  'seated-reverse': p3({
    areas: ['shoulder', 'chest'], equip: 'none', art: 'static', pos: 'sit', level: 'medium', sided: false, secs: 45,
    target: [{ b: ['shoulder01.L', 'shoulder01.R', 'breast.L', 'breast.R'], f: [0, 0, 1] }],
    name: { de: 'Rückwärts-Stütz im Sitzen', en: 'Seated reverse shoulder stretch' },
    cue: { de: 'Setz dich hin, Füße aufgestellt. Hände hinter dir auf den Boden, Finger zeigen nach hinten. Rutsch mit dem Po langsam nach vorn.', en: 'Sit with your feet flat. Hands on the floor behind you, fingers pointing back. Slowly slide your seat forward.' },
    keys: [RS(0), RS(1)], period: 6, yaw: 75, hands: { L: hand([0, 0, -1], [0, -1, 0]), R: hand([0, 0, -1], [0, -1, 0]) },
    contacts: [...SIT, ['foot.R', 0.4], ['foot.L', 0.4]], anchor: 'root'
  }),
  'clasped-fold': p3({
    areas: ['shoulder', 'hamstrings'], equip: 'none', art: 'static', pos: 'stand', level: 'hard', sided: false, secs: 30,
    target: [{ b: ['shoulder01.L', 'shoulder01.R', 'breast.L', 'breast.R'], f: [0, 0, 1] }],
    name: { de: 'Vorbeuge mit gefalteten Händen', en: 'Forward fold with clasped hands' },
    cue: { de: 'Verschränk die Hände hinter dem Rücken. Beug dich nach vorn und lass die Arme Richtung Kopf sinken. Knie dürfen weich sein.', en: 'Clasp your hands behind your back. Fold forward and let your arms fall toward your head. Soft knees are fine.' },
    keys: [CF(0), CF(1)], period: 6, yaw: 90, grip: ['L', 'R']
  }),
  'wall-slides': p3({
    areas: ['shoulder'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'easy', sided: false, secs: 45,
    target: [{ b: ['shoulder01.L', 'shoulder01.R', 'upperarm01.L', 'upperarm01.R'] }],
    name: { de: 'Arme an der Wand hochgleiten', en: 'Wall slides' },
    cue: { de: 'Rücken an die Wand, Arme wie ein W. Schieb die Arme langsam nach oben, ohne dass sie die Wand verlassen.', en: 'Back against the wall, arms in a W. Slowly slide your arms up while keeping them on the wall.' },
    keys: [WS(0), WS(1)], period: 4, yaw: 25, hands: { L: hand([0, 1, 0], [0, 0, 1]), R: hand([0, 1, 0], [0, 0, 1]) },
    props: [{ type: 'wall', bone: 'spine03', f: 0, dz: -1.35 }]
  }),
  'floor-angels': p3({
    areas: ['shoulder', 'chest'], equip: 'none', art: 'dynamic', pos: 'lie', level: 'easy', sided: false, secs: 45,
    target: [{ b: ['shoulder01.L', 'shoulder01.R', 'breast.L', 'breast.R'] }],
    name: { de: 'Engel am Boden', en: 'Floor angels' },
    cue: { de: 'Leg dich auf den Rücken, Füße aufgestellt. Arme wie ein W am Boden. Schieb sie langsam nach oben und wieder zurück.', en: 'Lie on your back, feet flat. Arms in a W on the floor. Slowly slide them up and back down.' },
    keys: [FA(0), FA(1)], period: 4, yaw: 45, pitch: 25, hands: { L: hand([0, 0, -1], [0, 1, 0]), R: hand([0, 0, -1], [0, 1, 0]) },
    contacts: [...LIE, ['foot.R', 0.4], ['foot.L', 0.4]], anchor: 'root'
  }),
  'band-external-rotation': p3({
    areas: ['shoulder'], equip: 'band', art: 'dynamic', pos: 'stand', level: 'easy', sided: false, secs: 45,
    target: [{ b: ['shoulder01.L', 'shoulder01.R'], f: [0, 0, -1] }],
    name: { de: 'Außenrotation mit Band', en: 'Band external rotation' },
    cue: { de: 'Ellbogen an den Körper, Unterarme nach vorn. Zieh das Band auseinander, indem du die Unterarme nach außen drehst.', en: 'Elbows at your sides, forearms forward. Pull the band apart by rotating your forearms outward.' },
    keys: [ER(0), ER(1)], period: 3, yaw: 40, grip: ['L', 'R'],
    props: [{ type: 'band', from: ['metacarpal3.L'], to: 'metacarpal3.R', toF: 1 }]
  }),
  'band-pass-through': p3({
    areas: ['shoulder', 'chest'], equip: 'band', art: 'dynamic', pos: 'stand', level: 'medium', sided: false, secs: 45,
    target: [{ b: ['shoulder01.L', 'shoulder01.R', 'breast.L', 'breast.R'] }],
    name: { de: 'Band-Durchzug über Kopf', en: 'Band pass-through' },
    cue: { de: 'Halt das Band breit vor dir. Führ es mit langen Armen über den Kopf nach hinten und wieder zurück.', en: 'Hold the band wide in front of you. Take it overhead and behind you with long arms, then back.' },
    keys: [PTH([-0.75, 0.45]), PTH([0.88, 0.05]), PTH([-0.55, -0.68])], period: 5, yaw: 70, grip: ['L', 'R'],
    props: [{ type: 'band', from: ['metacarpal3.L'], to: 'metacarpal3.R', toF: 1 }]
  }),
  'shoulder-cars': p3({
    areas: ['shoulder'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'medium', sided: true, secs: 45,
    target: [{ b: ['shoulder01.L', 'upperarm01.L'] }],
    name: { de: 'Kontrollierte Schulterkreise', en: 'Shoulder CARs' },
    cue: { de: 'Mach mit dem gestreckten linken Arm einen großen, langsamen Kreis. Der Oberkörper bleibt ruhig.', en: 'Draw a big, slow circle with your straight left arm. Keep your torso still.' },
    keys: [CAR([0.1, -0.55, 0.83]), CAR([0.15, 1, 0.1]), CAR([0.25, -0.35, -0.9])], period: 6, yaw: 75, side: 'L', mirrorYaw: true
  }),
  'scap-pushup': p3({
    areas: ['shoulder', 'back'], equip: 'none', art: 'dynamic', pos: 'kneel', level: 'medium', sided: false, secs: 30,
    target: [{ b: ['shoulder01.L', 'shoulder01.R', 'spine01'] }],
    name: { de: 'Schulterblatt-Liegestütz', en: 'Scapular push-ups' },
    cue: { de: 'Stütz dich auf Hände und Knie, Arme gestreckt. Lass die Brust zwischen den Schultern sinken und drück dich wieder raus.', en: 'Support yourself on hands and knees, arms straight. Let your chest sink between your shoulders, then push back up.' },
    keys: [SPU(0), SPU(1)], period: 3, yaw: 85, hands: { L: FLOOR, R: FLOOR },
    contacts: [['lowerleg01.R', 0.3], ['lowerleg01.L', 0.3]], anchor: 'lowerleg01.R'
  }),
  'prone-swimmer': p3({
    areas: ['shoulder', 'back'], equip: 'none', art: 'dynamic', pos: 'lie', level: 'hard', sided: false, secs: 45,
    target: [{ b: ['shoulder01.L', 'shoulder01.R', 'spine02', 'spine01'] }],
    name: { de: 'Schwimmer in Bauchlage', en: 'Prone swimmers' },
    cue: { de: 'Leg dich auf den Bauch, Stirn knapp über dem Boden. Führ die Arme in einem großen Bogen von vorn nach hinten zum Po.', en: 'Lie on your belly, forehead just above the floor. Sweep your arms in a big arc from overhead back to your hips.' },
    keys: [SW([0.35, 0.94]), SW([1, 0.05]), SW([0.3, -0.95])], period: 6, yaw: 60, pitch: 35,
    contacts: [['upperleg02.R', 0.7], ['upperleg02.L', 0.7], ['spine04', 0.5]], anchor: 'root'
  })
});

// ---------- Rest · Runde 3 (Beinrückseite, Wade) ----------
const ARMS_SIDE = { ...arm('R', [-0.3, -0.03, 0.95], [-0.2, -0.02, 0.98]), ...arm('L', [0.3, -0.03, 0.95], [0.2, -0.02, 0.98]) };
const LUW = d => ({ ...BASE.supine, ...leg('R', [-0.06 - 0.06 * d, 1, 0.04], [-0.04 - 0.06 * d, 1, 0.04], [0, 0.25, -1]), ...leg('L', [0.06 + 0.06 * d, 1, 0.04], [0.04 + 0.06 * d, 1, 0.04], [0, 0.25, -1]),
  ...arm('R', [-0.9, -0.03, -0.4], [-0.9, -0.02, -0.4]), ...arm('L', [0.9, -0.03, -0.4], [0.9, -0.02, -0.4]) });

const PYR = d => ({ root: rx(ROOT, 55 + 10 * d), ...spine([[0, 0.05 - 0.1 * d, 1], [0, -0.1 - 0.1 * d, 1], [0, -0.25 - 0.1 * d, 1], [0, -0.38 - 0.1 * d, 0.95], [0, -0.48 - 0.1 * d, 0.9]], [0, -0.6, 0.8], [0, -0.7, 0.72]),
  ...leg('L', [0.06, -0.93, 0.37], [0.05, -0.93, 0.37], [0, -0.25, 1]), ...leg('R', [-0.06, -0.93, -0.37], [-0.05, -0.93, -0.37], [-0.35, -0.25, 0.9]),
  ik: [{ limb: 'arm.L', at: 'foot.L', f: 0.4, off: [1.3, 2.4, 0], pole: [0.3, 0, -1] }, { limb: 'arm.R', at: 'foot.L', f: 0.4, off: [-1.5, 2.4, 0], pole: [-0.3, 0, -1] }] });
const BLK = n => ({ type: 'block', under: [n], size: [1.3, 0, 2.2], gap: 0.25 });

const SPL = d => ({ ...spine([[0, 1, 0.1], [0, 1, 0.08], [0, 1, 0.06], [0, 1, 0.04], [0, 1, 0.02]], [0, 1, 0.08], [0, 1, 0.12]),
  ...leg('L', [0.05, -0.38 - 0.05 * d, 0.92], [0.04, -0.3 - 0.03 * d, 0.95], [0, 0.95, 0.3]), ...leg('R', [-0.05, -0.55 - 0.1 * d, -0.84], [0, -0.05, -1], [0, -0.5, -0.87]),
  ik: [{ limb: 'arm.L', at: 'root', off: [2.3, -1.4, 0.4], pole: [0.3, 0, -1] }, { limb: 'arm.R', at: 'root', off: [-2.3, -1.4, 0.4], pole: [-0.3, 0, -1] }] });

const HS_A = { root: rx(ROOT, 40), ...spine([[0, 0.8, 0.6], [0, 0.75, 0.66], [0, 0.7, 0.7], [0, 0.65, 0.76], [0, 0.6, 0.8]], [0, 0.55, 0.84], [0, 0.45, 0.9]),
  ...leg('L', [0.08, -0.96, -0.28], [0.03, -0.05, -1], [0, -0.6, -0.8]), ...leg('R', [-0.08, -0.02, 1], [0, -1, 0.02], [0, -0.2, 1]),
  ik: [{ limb: 'arm.L', floor: 'foot.R', off: [1.4, 0.3], pole: [0.3, 0, -1] }, { limb: 'arm.R', floor: 'foot.R', off: [-1.3, 0.3], pole: [-0.3, 0, -1] }] };
const HS_B = { root: rx(ROOT, 60), ...spine([[0, 0.5, 0.87], [0, 0.42, 0.9], [0, 0.35, 0.94], [0, 0.28, 0.96], [0, 0.22, 0.97]], [0, 0.15, 1], [0, 0.05, 1]),
  ...leg('L', [0.08, -1, -0.02], [0.03, -0.05, -1], [0, -0.6, -0.8]), ...leg('R', [-0.05, -0.53, 0.85], [-0.03, -0.53, 0.85], [0, 0.95, 0.3]),
  ik: [{ limb: 'arm.L', floor: 'lowerleg01.R', off: [1.2, 0], pole: [0.3, 0, -1] }, { limb: 'arm.R', floor: 'lowerleg01.R', off: [-1.2, 0], pole: [-0.3, 0, -1] }] };

const ALR = up => ({ ...BASE.supine, ...leg('R', [-0.1, 0.6, 0.8], [-0.02, -0.97, 0.2], [0, -0.15, 1]), ...leg('L', [0.06, up, Math.sqrt(1 - up * up)], [0.05, up, Math.sqrt(1 - up * up)], [0, 1, -up * 0.6]) });

const GM = s => ({ root: rx(ROOT, 65 * s), ...spine([[0, 1 - 0.7 * s, 0.95 * s], [0, 1 - 0.68 * s, 0.95 * s], [0, 1 - 0.66 * s, 0.95 * s], [0, 1 - 0.64 * s, 0.95 * s], [0, 1 - 0.62 * s, 0.95 * s]], [0, 1 - 0.6 * s, 0.05 + 0.9 * s], [0, 1 - 0.58 * s, 0.1 + 0.85 * s]),
  ...leg('R', [-0.08, -1, -0.28 * s], [-0.06, -1, 0.12 * s], [0, -0.25, 1]), ...leg('L', [0.08, -1, -0.28 * s], [0.06, -1, 0.12 * s], [0, -0.25, 1]), ik: HEAD_HANDS });

const RDL = s => ({ root: rx(ROOT, 85 * s), ...spine([[0, 1 - 0.95 * s, s], [0, 1 - 0.95 * s, s], [0, 1 - 0.93 * s, s], [0, 1 - 0.9 * s, s], [0, 1 - 0.9 * s, s]], [0, 1 - 0.9 * s, 0.05 + 0.95 * s], [0, 1 - 0.9 * s, 0.1 + 0.9 * s]),
  ...leg('R', [-0.06, -1, -0.15 * s], [-0.05, -1, 0.1 * s], [0, -0.25, 1]), ...leg('L', [0.08, -1 + 0.95 * s, -0.95 * s], [0.08, -1 + 0.95 * s, -0.95 * s], [0, -0.25 - 0.6 * s, 1 - 1.2 * s]),
  ...arm('L', [-0.12, -1, 0.1 - 0.1 * s], [-0.12, -1, 0.1 - 0.1 * s]), ...arm('R', [0.12, -1, 0.1 - 0.1 * s], [0.12, -1, 0.1 - 0.1 * s]) });

const TS = d => ({ ...spine([[0, 1, -0.05 * d], [0, 1, -0.05 * d], [0, 1, 0], [0, 1, 0], [0, 1, 0]], [0, 1, 0.05], [0, 1, 0.1]),
  ...leg('R', [-0.08, -0.72, 0.69], [0, 0.5, -0.87], [0, -0.85, 0.5]), ...leg('L', [0.08, -0.72, 0.69], [0, 0.5, -0.87], [0, -0.85, 0.5]),
  ik: [{ limb: 'arm.L', at: 'upperleg02.L', f: 0.6, off: [0, 0.6, 0], pole: [0.3, 0, -1] }, { limb: 'arm.R', at: 'upperleg02.R', f: 0.6, off: [0, 0.6, 0], pole: [-0.3, 0, -1] }] });

const HD = d => ({ ...leg('R', [-0.08, -1, 0], [-0.06, -1, 0], [0, 0.15 + 0.25 * d, 1]), ...leg('L', [0.08, -1, 0], [0.06, -1, 0], [0, 0.15 + 0.25 * d, 1]) });

const DD_BENT = s => leg(s, [s === 'R' ? -0.04 : 0.04, -0.92, -0.38], [0, -0.8, -0.6], [0, -0.72, 0.7]);
const DD_STR = s => leg(s, [s === 'R' ? -0.04 : 0.04, -0.85, -0.53], [s === 'R' ? -0.02 : 0.02, -0.94, -0.33], [0, -0.3, 1]);

const KW = d => ({ ...spine([[0, 1, 0.1 + 0.1 * d], [0, 1, 0.1 + 0.1 * d], [0, 1, 0.1], [0, 1, 0.08], [0, 1, 0.05]], [0, 1, 0.1], [0, 1, 0.12]),
  ...leg('L', [0.08, -0.96 + 0.01 * d, -0.28 + 0.48 * d], [0.03, -0.05, -1], [0, -0.6, -0.8]), ...leg('R', [-0.08, -0.05 - 0.02 * d, 1], [0, -1 + 0.1 * d, 0.05 - 0.48 * d], [0, -0.25, 1]),
  ik: [{ limb: 'arm.L', at: 'lowerleg01.R', f: 0, off: [1.3, 3.2, 1.6], pole: [0.5, -0.5, -0.5] }, { limb: 'arm.R', at: 'lowerleg01.R', f: 0, off: [-1.1, 3.2, 1.6], pole: [-0.5, -0.5, -0.5] }] });

const DSR = d => ({ ...SQ_B, ...leg('R', [-0.5, 0.32 - 0.1 * d, 0.8], [-0.12, -0.8 + 0.08 * d, -0.58 - 0.1 * d], [-0.15, -0.15, 0.97]), ...leg('L', [0.5, 0.32 - 0.1 * d, 0.8], [0.12, -0.8 + 0.08 * d, -0.58 - 0.1 * d], [0.15, -0.15, 0.97]),
  ...spine([[0, 1, 0.35 + 0.15 * d], [0, 1, 0.28 + 0.12 * d], [0, 1, 0.2 + 0.1 * d], [0, 1, 0.12], [0, 1, 0.06]], [0, 1, 0.12], [0, 1, 0.18]),
  ik: [{ limb: 'arm.L', at: 'spine01', f: 0.4, off: [0.1, -1.0, 1.5], pole: [1, -0.6, 0] }, { limb: 'arm.R', at: 'spine01', f: 0.4, off: [-0.1, -1.0, 1.5], pole: [-1, -0.6, 0] }] });

Object.assign(EXERCISES, {
  'legs-up-wall': p3({
    areas: ['hamstrings'], equip: 'none', art: 'static', pos: 'lie', level: 'easy', sided: false, secs: 90,
    target: [{ b: ['upperleg01.L', 'upperleg02.L', 'upperleg01.R', 'upperleg02.R'], f: [0, 0, 1] }],
    name: { de: 'Beine an der Wand', en: 'Legs up the wall' },
    cue: { de: 'Leg dich nah an eine Wand und streck die Beine an ihr hoch. Arme locker zur Seite. Atme ruhig.', en: 'Lie close to a wall and rest your legs up on it. Arms relaxed out to the side. Breathe calmly.' },
    keys: [LUW(0), LUW(1)], period: 8, yaw: 75, hands: { L: FLOOR, R: FLOOR }, contacts: LIE, anchor: 'root',
    props: [{ type: 'wall', bone: 'lowerleg02.R', f: 1, dx: 0.1, dz: 0.6, h: 11 }]
  }),
  'standing-fold': p3({
    areas: ['hamstrings', 'back'], equip: 'none', art: 'static', pos: 'stand', level: 'easy', sided: false, secs: 45,
    target: [{ b: ['upperleg01.L', 'upperleg02.L', 'upperleg01.R', 'upperleg02.R'], f: [0, 0, -1] }],
    name: { de: 'Vorbeuge im Stehen', en: 'Standing forward fold' },
    cue: { de: 'Beug dich aus der Hüfte nach vorn und lass Kopf und Arme hängen. Knie dürfen weich sein.', en: 'Fold forward from your hips and let your head and arms hang. Soft knees are fine.' },
    keys: [RD(0.92), RD(1)], period: 6, yaw: 90
  }),
  'pyramid-block': p3({
    areas: ['hamstrings', 'hip'], equip: 'block', art: 'static', pos: 'stand', level: 'medium', sided: true, secs: 45,
    target: [{ b: ['upperleg01.L', 'upperleg02.L'], f: [0, 0, -1] }],
    name: { de: 'Pyramide mit Block', en: 'Pyramid pose with blocks' },
    cue: { de: 'Linker Fuß vorn, beide Beine lang. Beug dich über das vordere Bein und stütz die Hände auf Blöcke.', en: 'Left foot forward, both legs long. Fold over the front leg and rest your hands on blocks.' },
    keys: [PYR(0), PYR(1)], period: 6, yaw: 90, side: 'L', mirrorYaw: true, hands: { L: FLOOR, R: FLOOR },
    contacts: [['foot.L', 0.6], ['foot.R', 0.6]], anchor: 'foot.L', props: [BLK('wrist.L'), BLK('wrist.R')]
  }),
  'split-prep': p3({
    areas: ['hamstrings', 'hip'], equip: 'block', art: 'static', pos: 'kneel', level: 'hard', sided: true, secs: 45,
    target: [{ b: ['upperleg01.L', 'upperleg02.L'], f: [0, 0, -1] }, { b: ['upperleg01.R', 'pelvis.R'], f: [0, 0, 1] }],
    name: { de: 'Spagat-Vorstufe mit Blöcken', en: 'Split prep with blocks' },
    cue: { de: 'Linkes Bein lang nach vorn, rechtes Knie hinten am Boden. Hände auf Blöcke neben der Hüfte. Rutsch nur so weit, wie es angenehm ist.', en: 'Left leg long in front, right knee down behind. Hands on blocks beside your hips. Only slide as far as feels good.' },
    keys: [SPL(0), SPL(1)], period: 6, yaw: 65, side: 'L', mirrorYaw: true, hands: { L: FLOOR, R: FLOOR },
    contacts: [['lowerleg01.R', 0.4], ['foot.L', 0.1]], anchor: 'lowerleg01.R', props: [BLK('wrist.L'), BLK('wrist.R')]
  }),
  'half-split-rock': p3({
    areas: ['hamstrings'], equip: 'none', art: 'dynamic', pos: 'kneel', level: 'easy', sided: true, secs: 45,
    target: [{ b: ['upperleg01.R', 'upperleg02.R'], f: [0, 0, -1] }],
    name: { de: 'Halber Spagat im Wechsel', en: 'Half split rocks' },
    cue: { de: 'Aus dem tiefen Ausfallschritt schiebst du die Hüfte zurück und streckst das vordere Bein. Dann wieder nach vorn.', en: 'From a low lunge, shift your hips back and straighten the front leg. Then come forward again.' },
    keys: [HS_A, HS_B], period: 5, yaw: 90, side: 'R', mirrorYaw: true, hands: { L: FLOOR, R: FLOOR },
    contacts: [['lowerleg01.L', 0.5]], anchor: 'lowerleg01.L'
  }),
  'active-leg-raise': p3({
    areas: ['hamstrings'], equip: 'none', art: 'dynamic', pos: 'lie', level: 'easy', sided: true, secs: 45,
    target: [{ b: ['upperleg01.L', 'upperleg02.L'], f: [0, 0, -1] }],
    name: { de: 'Bein aktiv heben', en: 'Active leg raises' },
    cue: { de: 'Leg dich auf den Rücken, rechtes Bein aufgestellt. Heb das linke Bein gestreckt so hoch es geht und senk es langsam ab.', en: 'Lie on your back, right foot flat. Lift your straight left leg as high as you can, then lower it slowly.' },
    keys: [ALR(0.02), ALR(0.93)], period: 4, yaw: 85, side: 'L', mirrorYaw: true, hands: { L: FLOOR, R: FLOOR },
    contacts: [...LIE, ['foot.R', 0.4]], anchor: 'root'
  }),
  'good-morning': p3({
    areas: ['hamstrings', 'back'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'medium', sided: false, secs: 45,
    target: [{ b: ['upperleg01.L', 'upperleg02.L', 'upperleg01.R', 'upperleg02.R'], f: [0, 0, -1] }],
    name: { de: 'Good Morning', en: 'Good morning' },
    cue: { de: 'Hände an den Hinterkopf, Knie weich. Schieb den Po nach hinten und kipp den geraden Oberkörper nach vorn. Dann wieder aufrichten.', en: 'Hands behind your head, soft knees. Push your hips back and tip your straight torso forward. Then stand tall again.' },
    keys: [GM(0), GM(1)], period: 4, yaw: 90
  }),
  'single-leg-rdl': p3({
    areas: ['hamstrings', 'hip'], equip: 'kettlebell', art: 'dynamic', pos: 'stand', level: 'hard', sided: true, secs: 45,
    target: [{ b: ['upperleg01.R', 'upperleg02.R'], f: [0, 0, -1] }],
    name: { de: 'Einbeiniges Kreuzheben', en: 'Single-leg Romanian deadlift' },
    cue: { de: 'Steh auf dem rechten Bein, Gewicht in beiden Händen. Kipp nach vorn, das linke Bein geht lang nach hinten. Langsam zurück.', en: 'Stand on your right leg, weight in both hands. Tip forward while your left leg reaches back. Slowly return.' },
    keys: [RDL(0.05), RDL(1)], period: 5, yaw: 90, side: 'R', mirrorYaw: true, grip: ['L', 'R'], contacts: [['foot.R', 0.75]], anchor: 'foot.R',
    props: [{ type: 'kettlebell', hands: ['lowerarm02.L', 'lowerarm02.R'], offset: [0, -1.15, 0.1] }]
  }),
  'toe-stretch': p3({
    areas: ['calf'], equip: 'none', art: 'static', pos: 'kneel', level: 'easy', sided: false, secs: 45,
    target: [{ b: ['foot.L', 'foot.R'] }],
    name: { de: 'Zehen-Dehnung kniend', en: 'Kneeling toe stretch' },
    cue: { de: 'Knie dich hin, Zehen aufgestellt. Setz dich langsam auf die Fersen. Zu intensiv? Hände vorn abstützen.', en: 'Kneel with your toes tucked. Slowly sit back on your heels. Too intense? Support yourself with your hands in front.' },
    keys: [TS(0), TS(1)], period: 6, yaw: 90, pitch: 8,
    contacts: [['lowerleg01.R', 0.1], ['lowerleg01.L', 0.1], ['toe1-1.R', 0.5], ['toe1-1.L', 0.5]], anchor: 'lowerleg01.R'
  }),
  'heel-drop': p3({
    areas: ['calf'], equip: 'block', art: 'static', pos: 'stand', level: 'hard', sided: false, secs: 30,
    target: [{ b: ['lowerleg01.L', 'lowerleg02.L', 'lowerleg01.R', 'lowerleg02.R'], f: [0, 0, -1] }],
    name: { de: 'Ferse am Block absenken', en: 'Heel drops on a block' },
    cue: { de: 'Stell dich mit den Fußballen auf einen Block. Lass die Fersen langsam nach unten sinken. Halt dich bei Bedarf fest.', en: 'Stand with the balls of your feet on a block. Slowly let your heels sink down. Hold on if you need to.' },
    keys: [HD(0), HD(1)], period: 6, yaw: 80, raise: 1.6, contacts: [['toe1-1.R', 0.25], ['toe1-1.L', 0.25]], anchor: 'toe1-1.R',
    props: [{ type: 'block', under: ['toe1-1.L', 'toe1-1.R'], size: [4.6, 0, 2.2], gap: 0.3, dz: 0.7 }]
  }),
  'dog-pedal': p3({
    areas: ['calf', 'hamstrings'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'easy', sided: false, secs: 45,
    target: [{ b: ['lowerleg01.L', 'lowerleg02.L', 'lowerleg01.R', 'lowerleg02.R'], f: [0, 0, -1] }],
    name: { de: 'Herabschauender Hund, Waden treten', en: 'Downward dog, pedal the feet' },
    cue: { de: 'Im herabschauenden Hund beugst du abwechselnd ein Knie. Die andere Ferse sinkt Richtung Boden.', en: 'In downward dog, bend one knee at a time. The other heel sinks toward the floor.' },
    keys: [{ ...DD, ...DD_BENT('R'), ...DD_STR('L') }, { ...DD, ...DD_BENT('L'), ...DD_STR('R') }], period: 3, perCycle: 2, yaw: 80, hands: { L: FLOOR, R: FLOOR },
    contacts: [['toe1-1.R', 0.25], ['toe1-1.L', 0.25], ['wrist.R', 0.25], ['wrist.L', 0.25]], anchor: 'wrist.R'
  }),
  'knee-to-wall': p3({
    areas: ['calf'], equip: 'none', art: 'dynamic', pos: 'kneel', level: 'medium', sided: true, secs: 45,
    target: [{ b: ['lowerleg01.R', 'lowerleg02.R'], f: [0, 0, -1] }],
    name: { de: 'Knie zur Wand', en: 'Knee to wall' },
    cue: { de: 'Knie dich vor eine Wand, rechter Fuß vorn. Schieb das Knie über die Zehen zur Wand. Die Ferse bleibt am Boden.', en: 'Kneel facing a wall, right foot forward. Drive your knee over your toes toward the wall. Keep the heel down.' },
    keys: [KW(0), KW(1)], period: 4, yaw: 90, side: 'R', mirrorYaw: true, hands: { L: hand([0, 1, 0], [0, 0, 1]), R: hand([0, 1, 0], [0, 0, 1]) },
    contacts: [['lowerleg01.L', 0.5], ['foot.R', 0.5]], anchor: 'foot.R',
    props: [{ type: 'wall', bone: 'foot.R', f: 1, dz: 1.2 }]
  }),
  'deep-squat-rock': p3({
    areas: ['calf', 'hip'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'hard', sided: false, secs: 45,
    target: [{ b: ['lowerleg01.L', 'lowerleg02.L', 'lowerleg01.R', 'lowerleg02.R'], f: [0, 0, -1] }],
    name: { de: 'Schaukeln in der tiefen Hocke', en: 'Deep squat rocks' },
    cue: { de: 'Geh in die tiefe Hocke, Hände vor der Brust. Schaukel langsam nach vorn, die Knie gehen über die Zehen. Fersen bleiben unten.', en: 'Sink into a deep squat, hands in front of your chest. Slowly rock forward, knees over toes. Keep your heels down.' },
    keys: [DSR(0), DSR(1)], period: 4, yaw: 40,
    contacts: [['foot.R', 0.2], ['foot.L', 0.2], ['toe1-1.R', 0.25], ['toe1-1.L', 0.25]], anchor: 'foot.R'
  })
});

// ---------- Rest · Runde 4 (Oberschenkel, Brust) ----------
const rz = (v, d) => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; };
const WSTR = d => ({ ...LUW(0), ...leg('R', [-0.5 - 0.1 * d, 0.86 - 0.06 * d, 0.05], [-0.5 - 0.1 * d, 0.86 - 0.06 * d, 0.05], [0, 0.25, -1]), ...leg('L', [0.5 + 0.1 * d, 0.86 - 0.06 * d, 0.05], [0.5 + 0.1 * d, 0.86 - 0.06 * d, 0.05], [0, 0.25, -1]) });

const SLQ = d => ({ ...SL, ...arm('L', [0.05, -0.12, -1], [0.1, -0.1, -1]), ...leg('L', [0.35, -0.02, 0.94], [0.05, -0.02, 1], [1, -0.05, 0.25]),
  ...leg('R', [-0.12 - 0.12 * d, 0.03, 1], [-0.28, 0.05, -0.96], [-1, 0, -0.2]),
  ik: [{ limb: 'arm.R', at: 'lowerleg02.R', f: 0.95, off: [0, 0.35, 0], pole: [-0.3, 0.5, 0.5] }] });

const STR = d => ({ ...BASE.longSit, root: rx(ROOT, 10 + 15 * d), ...spine([[0, 0.95, 0.3 + 0.2 * d], [0, 0.9, 0.35 + 0.25 * d], [0, 0.88, 0.4 + 0.25 * d], [0, 0.85, 0.42 + 0.25 * d], [0, 0.85, 0.42 + 0.25 * d]], [0, 0.85, 0.5 + 0.2 * d], [0, 0.8, 0.6 + 0.1 * d]),
  ...leg('R', [-0.72, -0.04, 0.7], [-0.72, -0.03, 0.7], [0, 1, 0.2]), ...leg('L', [0.72, -0.04, 0.7], [0.72, -0.03, 0.7], [0, 1, 0.2]),
  ik: [{ limb: 'arm.L', floor: 'root', off: [0.8, 3.2 + 0.8 * d], pole: [0.5, 0, -1] }, { limb: 'arm.R', floor: 'root', off: [-0.8, 3.2 + 0.8 * d], pole: [-0.5, 0, -1] }] });

const COU = d => ({ ...spine([[0, 1, -0.05 + 0.1 * d], [0, 1, -0.05 + 0.08 * d], [0, 1, -0.03 + 0.05 * d], [0, 1, 0], [0, 1, 0]], [0, 1, 0.08], [0, 1, 0.12]),
  ...leg('L', [0.08, -0.85, -0.5 + 0.15 * d], [0.02, 1, -0.12], [0, 0.4, -1]), ...leg('R', [-0.08, 0.02, 1], [0, -1, 0.02], [0, -0.25, 1]),
  ik: [{ limb: 'arm.L', at: 'lowerleg01.R', f: 0, off: [0.5, 0.6, 0], pole: [0.5, -0.3, -1] }, { limb: 'arm.R', at: 'lowerleg01.R', f: 0, off: [-0.5, 0.6, 0], pole: [-0.5, -0.3, -1] }] });

const LSS = v => ({ ...leg('L', v, v, [0, -0.25, 1]), ...arm('L', [0.15, 0.05, 1], [0.1, 0.1, 1]), ...arm('R', [-0.15, 0.05, 1], [-0.1, 0.1, 1]) });

const ADR = d => ({ ...BASE.quad, root: rx(ROOT, 80 - 25 * d), ...spine([[0, 0.2 + 0.1 * d, 1], [0, 0.2 + 0.05 * d, 1], [0, 0.2, 1], [0, 0.15, 1], [0, 0.1, 1]], [0, 0.05, 1], [0, 0, 1]),
  ...leg('R', [-0.1, -1 + 0.3 * d, -0.75 * d], [0, -0.05, -1], [0, -0.55, -0.85]), ...leg('L', [0.86, -0.5 + 0.15 * d, 0], [0.86, -0.5 + 0.15 * d, 0.02], [0, -0.3, 0.95]),
  ik: [{ limb: 'arm.L', floor: 'lowerleg01.R', off: [2.5, 5.3], pole: [0, 0, -1] }, { limb: 'arm.R', floor: 'lowerleg01.R', off: [-0.6, 5.3], pole: [0, 0, -1] }] });

const RIT = d => ({ ...BASE.prone, ...SPH, ...leg('L', [0.95, -0.05, -0.3 + 0.25 * d], [0.15, -0.05, -1], [0, -0.3, -0.95]), ...leg('R', [-0.05, -0.02, -1], [-0.02, -0.02, -1], [0, -0.35, -0.94]),
  ...spine([[0, 0.2, 1], [0, 0.3, 1], [0, 0.4, 1], [0, 0.45, 1], [0, 0.5, 1]], [0, 0.5, 0.86], [0, 0.35, 1]) });

const LL = d => ({ ...spine([[0, 1, 0.25 * d], [0, 1, 0.22 * d], [0, 1, 0.18 * d], [0, 1, 0.12 * d], [0, 1, 0.08 * d]], [0, 1, 0.1], [0, 1, 0.15]),
  ...leg('R', [-0.4 + 0.15 * d, -0.92 + 0.4 * d, 0.8 * d], [-0.4 + 0.3 * d, -0.92, -0.3 * d], [-0.2, -0.25, 1]), ...leg('L', [0.4 + 0.26 * d, -0.92 + 0.17 * d, 0], [0.4 + 0.26 * d, -0.92 + 0.17 * d, 0], [0.2, -0.25, 1]),
  ik: [{ limb: 'arm.L', at: 'spine01', f: 0.4, off: [0.2, -0.7, 1.5], pole: [0.4, -1, 0] }, { limb: 'arm.R', at: 'spine01', f: 0.4, off: [-0.2, -0.7, 1.5], pole: [-0.4, -1, 0] }] });

const COR = d => ({ ...BASE.supine, ...leg('R', [-0.14, 0.5, 0.87], [-0.04, -0.97, 0.2], [0, -0.15, 1]), ...leg('L', [0.14, 0.5, 0.87], [0.04, -0.97, 0.2], [0, -0.15, 1]),
  ...spine([[0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1]], [0, 0.05, -1], [0, 0.05, -1]),
  ...arm('L', [0.95, -0.22 - 0.08 * d, 0.15], [0.95, -0.25 - 0.08 * d, 0.2]), ...arm('R', [-0.95, -0.22 - 0.08 * d, 0.15], [-0.95, -0.25 - 0.08 * d, 0.2]) });

const PCR = d => { const r = v => rz(v, -30 - 15 * d);
  return { root: r(PRN(ROOT)), ...spine([[0, 0.02, 1], [0, 0.02, 1], [0, 0.02, 1], [0, 0.02, 1], [0, 0.02, 1]], r([0, -0.1, 1]), r([0, -0.15, 1])),
    ...arm('L', [1, -0.04, -0.05], [1, -0.03, -0.05]), ...leg('L', [0.06, -0.06, -1], [0.03, -0.04, -1], [0, -0.5, -0.87]),
    ...leg('R', [-0.7, 0.25, -0.65], [-0.2, -0.85, -0.5], [0, -0.6, -0.8]),
    ik: [{ limb: 'arm.R', floor: 'spine01', off: [-1.6, 0.6], pole: [-0.5, 1, -0.3] }] }; };

const BPA = d => ({ ...arm('L', [0.15 + 0.8 * d, 0.02, 1 - 0.75 * d], [0.15 + 0.8 * d, 0.02, 1 - 0.75 * d]), ...arm('R', [-0.15 - 0.8 * d, 0.02, 1 - 0.75 * d], [-0.15 - 0.8 * d, 0.02, 1 - 0.75 * d]) });

const RT_A = { ...RS(0) };
const RT_B = { root: rx(ROOT, -95), ...spine([[0, 0.05, -1], [0, 0.03, -1], [0, 0, -1], [0, -0.03, -1], [0, -0.06, -1]], [0, -0.3, -1], [0, -0.45, -1]),
  ...leg('R', [-0.12, 0.02, 1], [-0.02, -1, 0.05], [0, -0.15, 1]), ...leg('L', [0.12, 0.02, 1], [0.02, -1, 0.05], [0, -0.15, 1]),
  ik: [{ limb: 'arm.L', floor: 'upperarm01.L', off: [0.15, 0.1], pole: [0, 0, -1] }, { limb: 'arm.R', floor: 'upperarm01.R', off: [-0.15, 0.1], pole: [0, 0, -1] }] };

Object.assign(EXERCISES, {
  'wall-straddle': p3({
    areas: ['thigh'], equip: 'none', art: 'static', pos: 'lie', level: 'easy', sided: false, secs: 90,
    target: [{ b: ['upperleg01.L', 'upperleg02.L'], f: [-1, 0, 0] }, { b: ['upperleg01.R', 'upperleg02.R'], f: [1, 0, 0] }],
    name: { de: 'Grätsche an der Wand', en: 'Wall straddle' },
    cue: { de: 'Leg dich nah an die Wand, Beine an ihr hoch. Lass die Beine langsam zur Seite auseinander sinken.', en: 'Lie close to the wall, legs up on it. Let your legs slowly open out to the sides.' },
    keys: [WSTR(0), WSTR(1)], period: 8, yaw: 180, pitch: 25, hands: { L: FLOOR, R: FLOOR }, contacts: LIE, anchor: 'root',
    props: [{ type: 'wall', bone: 'root', f: 0, dz: 2.4, h: 11, w: 16 }]
  }),
  'side-lying-quad': p3({
    areas: ['thigh', 'hip'], equip: 'none', art: 'static', pos: 'lie', level: 'medium', sided: true, secs: 45,
    target: [{ b: ['upperleg01.R', 'upperleg02.R'], f: [0, 0, 1] }],
    name: { de: 'Oberschenkel-Vorderseite in Seitlage', en: 'Side-lying quad stretch' },
    cue: { de: 'Leg dich auf die linke Seite. Greif den rechten Fuß und zieh die Ferse zum Po. Schieb die Hüfte leicht nach vorn.', en: 'Lie on your left side. Hold your right foot and draw the heel toward your seat. Press your hips slightly forward.' },
    keys: [SLQ(0), SLQ(1)], period: 6, yaw: 60, pitch: 35, side: 'R', mirrorYaw: true,
    contacts: [['upperleg02.L', 0.5], ['upperarm01.L', 0.2], ['upperleg01.L', 0.3]], anchor: 'root'
  }),
  'straddle-sit': p3({
    areas: ['thigh', 'hamstrings'], equip: 'none', art: 'static', pos: 'sit', level: 'medium', sided: false, secs: 60,
    target: [{ b: ['upperleg01.L', 'upperleg02.L'], f: [-1, 0, 0] }, { b: ['upperleg01.R', 'upperleg02.R'], f: [1, 0, 0] }],
    name: { de: 'Grätschsitz', en: 'Seated straddle' },
    cue: { de: 'Setz dich mit weit gegrätschten Beinen hin. Kipp das Becken nach vorn und wandere mit den Händen nach vorn.', en: 'Sit with your legs wide apart. Tip your pelvis forward and walk your hands out in front.' },
    keys: [STR(0), STR(1)], period: 6, yaw: 25, camUp: 8, hands: { L: FLOOR, R: FLOOR }, contacts: [...SIT, ['lowerleg02.R', 0.45], ['lowerleg02.L', 0.45]], anchor: 'root'
  }),
  'couch-stretch': p3({
    areas: ['thigh', 'hip'], equip: 'none', art: 'static', pos: 'kneel', level: 'hard', sided: true, secs: 45,
    target: [{ b: ['upperleg01.L', 'upperleg02.L', 'pelvis.L'], f: [0, 0, 1] }],
    name: { de: 'Couch Stretch', en: 'Couch stretch' },
    cue: { de: 'Linkes Knie an die Wand, Schienbein an ihr hoch. Rechter Fuß vorn. Richte den Oberkörper langsam auf und spann den Po an.', en: 'Left knee against the wall, shin up the wall. Right foot forward. Slowly bring your torso upright and squeeze your glutes.' },
    keys: [COU(0), COU(1)], period: 6, yaw: 90, side: 'L', mirrorYaw: true,
    contacts: [['lowerleg01.L', 0.05], ['foot.R', 0.6]], anchor: 'lowerleg01.L', props: [{ type: 'wall', bone: 'lowerleg01.L', f: 0.5, dz: -0.75, h: 11 }]
  }),
  'side-leg-swing': p3({
    areas: ['thigh', 'hip'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'easy', sided: true, secs: 30,
    target: [{ b: ['upperleg01.L', 'upperleg02.L'], f: [-1, 0, 0] }],
    name: { de: 'Beinpendel seitlich', en: 'Side-to-side leg swings' },
    cue: { de: 'Stütz dich mit beiden Händen an der Wand ab. Schwing das linke Bein locker vor dem Körper von Seite zu Seite.', en: 'Put both hands on a wall. Swing your left leg loosely side to side in front of your body.' },
    keys: [LSS([0.5, -0.86, 0.08]), LSS([0, -1, 0.06]), LSS([-0.42, -0.9, 0.12])], period: 2.4, yaw: 155, side: 'L', mirrorYaw: true,
    hands: { L: hand([0, 1, 0], [0, 0, 1]), R: hand([0, 1, 0], [0, 0, 1]) }, contacts: [['foot.R', 0.75]], anchor: 'foot.R',
    props: [{ type: 'wall', bone: 'lowerarm02.L', f: 1, dx: -0.5, dz: 0.4, h: 18 }]
  }),
  'adductor-rock': p3({
    areas: ['thigh'], equip: 'none', art: 'dynamic', pos: 'kneel', level: 'medium', sided: true, secs: 45,
    target: [{ b: ['upperleg01.L', 'upperleg02.L'], f: [-1, 0, 0] }],
    name: { de: 'Adduktoren-Schaukel', en: 'Adductor rock backs' },
    cue: { de: 'Vierfüßlerstand, linkes Bein lang zur Seite. Schieb den Po langsam Richtung rechte Ferse und wieder nach vorn.', en: 'On all fours, left leg long to the side. Slowly push your hips back toward your right heel, then forward.' },
    keys: [ADR(0), ADR(1)], period: 5, yaw: 30, camUp: 8, side: 'L', mirrorYaw: true, hands: { L: FLOOR, R: FLOOR },
    contacts: [['lowerleg01.R', 0.5], ['foot.L', 0.5]], anchor: 'lowerleg01.R'
  }),
  'roll-inner-thigh': p3({
    areas: ['thigh'], equip: 'roller', art: 'dynamic', pos: 'lie', level: 'medium', sided: true, secs: 30,
    target: [{ b: ['upperleg01.L', 'upperleg02.L'], f: [-1, 0, 0] }],
    name: { de: 'Innenseite ausrollen', en: 'Foam roll inner thigh' },
    cue: { de: 'Bauchlage auf den Unterarmen. Leg die Innenseite des linken Oberschenkels auf die Rolle. Roll langsam hin und her.', en: 'Lie on your forearms. Rest your inner left thigh on the roller. Roll slowly back and forth.' },
    keys: [RIT(0), RIT(1)], period: 4, yaw: 70, pitch: 15, side: 'L', mirrorYaw: true, hands: { L: FLOOR, R: FLOOR },
    contacts: [['lowerarm01.R', 0.45], ['lowerarm01.L', 0.45], ['upperleg02.R', 0.7]], anchor: 'lowerarm01.R',
    props: [{ type: 'roller', axis: 'z', bone: 'upperleg02.L', fixAt: 0.25, f: 0.4, gap: 1.3 }]
  }),
  'lateral-lunge': p3({
    areas: ['thigh', 'hip'], equip: 'kettlebell', art: 'dynamic', pos: 'stand', level: 'hard', sided: true, secs: 45,
    target: [{ b: ['upperleg01.L', 'upperleg02.L'], f: [-1, 0, 0] }],
    name: { de: 'Seitlicher Ausfallschritt', en: 'Lateral lunge' },
    cue: { de: 'Breiter Stand, Gewicht vor der Brust. Schieb die Hüfte nach rechts und beug das rechte Knie. Das linke Bein bleibt lang.', en: 'Wide stance, weight at your chest. Shift your hips to the right and bend the right knee. Keep the left leg long.' },
    keys: [LL(0), LL(1)], period: 4, yaw: 15, side: 'L', mirrorYaw: true, grip: ['L', 'R'], contacts: [['foot.R', 0.75], ['foot.L', 0.75]], anchor: 'foot.R',
    props: [{ type: 'kettlebell', hands: ['lowerarm02.L', 'lowerarm02.R'], offset: [0, -0.75, 0.1] }]
  }),
  'chest-opener-roller': p3({
    areas: ['chest', 'shoulder'], equip: 'roller', art: 'static', pos: 'lie', level: 'medium', sided: false, secs: 60,
    target: [{ b: ['breast.L', 'breast.R', 'shoulder01.L', 'shoulder01.R'] }],
    name: { de: 'Brustöffner auf der Rolle', en: 'Chest opener on the roller' },
    cue: { de: 'Leg dich längs auf die Rolle, Kopf liegt mit auf. Füße aufgestellt. Lass die Arme weit offen zur Seite sinken.', en: 'Lie lengthwise on the roller, head supported. Feet flat. Let your arms open wide and sink to the sides.' },
    keys: [COR(0), COR(1)], period: 8, yaw: 60, pitch: 40, hands: { L: hand([1, 0, 0], [0, 1, 0]), R: hand([-1, 0, 0], [0, 1, 0]) },
    contacts: [['foot.R', 0.4], ['foot.L', 0.4]], anchor: 'foot.R',
    props: [{ type: 'roller', axis: 'z', bone: 'spine03', fixAt: 0, f: 0.5, gap: 1.45 }]
  }),
  'prone-chest': p3({
    areas: ['chest', 'shoulder'], equip: 'none', art: 'static', pos: 'lie', level: 'hard', sided: true, secs: 45,
    target: [{ b: ['breast.L', 'shoulder01.L'], f: [0, 0, 1] }],
    name: { de: 'Brustdehnung in Bauchlage', en: 'Prone chest stretch' },
    cue: { de: 'Bauchlage, linker Arm gestreckt zur Seite. Stell den rechten Fuß hinter dir auf und roll langsam auf die linke Seite.', en: 'Lie on your belly, left arm straight out to the side. Plant your right foot behind you and slowly roll onto your left side.' },
    keys: [PCR(0), PCR(1)], period: 6, yaw: 90, pitch: 50, side: 'L', mirrorYaw: true, hands: { L: FLOOR, R: FLOOR },
    contacts: [['upperleg02.L', 0.6], ['upperarm01.L', 0.5], ['foot.R', 0.5]], anchor: 'root'
  }),
  'band-pull-apart': p3({
    areas: ['chest', 'shoulder'], equip: 'band', art: 'dynamic', pos: 'stand', level: 'medium', sided: false, secs: 45,
    target: [{ b: ['breast.L', 'breast.R', 'shoulder01.L', 'shoulder01.R'] }],
    name: { de: 'Band auseinanderziehen', en: 'Band pull-aparts' },
    cue: { de: 'Arme lang vor dir auf Schulterhöhe. Zieh das Band weit auseinander, bis es die Brust berührt. Langsam zurück.', en: 'Arms long in front at shoulder height. Pull the band wide until it touches your chest. Slowly return.' },
    keys: [BPA(0), BPA(1)], period: 3, yaw: 30, grip: ['L', 'R'],
    props: [{ type: 'band', from: ['metacarpal3.L'], to: 'metacarpal3.R', toF: 1 }]
  }),
  'reverse-table': p3({
    areas: ['chest', 'shoulder'], equip: 'none', art: 'dynamic', pos: 'sit', level: 'hard', sided: false, secs: 30,
    target: [{ b: ['breast.L', 'breast.R', 'shoulder01.L', 'shoulder01.R'], f: [0, 0, 1] }],
    name: { de: 'Umgekehrter Tisch', en: 'Reverse tabletop' },
    cue: { de: 'Setz dich hin, Hände hinter dir, Füße aufgestellt. Drück die Hüfte hoch, bis der Körper wie ein Tisch ist. Dann wieder absenken.', en: 'Sit with your hands behind you and feet flat. Press your hips up until your body forms a table. Then lower again.' },
    keys: [RT_A, RT_B], period: 4, yaw: 80, hands: { L: hand([0, 0, 1], [0, -1, 0]), R: hand([0, 0, 1], [0, -1, 0]) },
    contacts: [['foot.R', 0.4], ['foot.L', 0.4]], anchor: 'foot.R'
  })
});

// ---------- Rest · Runde 5 (Arme, Nacken, Ganzkörper) ----------
const ON_THIGHS = [{ limb: 'arm.L', at: 'upperleg02.L', f: 0.6, off: [0, 0.6, 0], pole: [0.3, 0, -1] }, { limb: 'arm.R', at: 'upperleg02.R', f: 0.6, off: [0, 0.6, 0], pole: [-0.3, 0, -1] }];
const TRI = d => ({ ...arm('L', [0.1, 1, -0.1 - 0.1 * d], [-0.15, -0.95, -0.25]),
  ik: [{ limb: 'arm.R', at: 'lowerarm01.L', f: 0, off: [-0.1, 0.3, 0.3], pole: [-1, 0.2, 0.4] }] });

const WQ = d => ({ ...BASE.quad, root: rx(ROOT, 80 - 15 * d), ...leg('R', [-0.1, -0.95 + 0.1 * d, -0.4 * d], [0, -0.05, -1], [0, -0.55, -0.85]), ...leg('L', [0.1, -0.95 + 0.1 * d, -0.4 * d], [0, -0.05, -1], [0, -0.55, -0.85]),
  ik: [{ limb: 'arm.L', floor: 'lowerleg01.L', off: [0.6, 5.3], pole: [0, 0, -1] }, { limb: 'arm.R', floor: 'lowerleg01.R', off: [-0.6, 5.3], pole: [0, 0, -1] }] });

const WC_ARMS = { ...arm('L', [0.22, -0.7, 0.68], [0.03, 0.15, 0.99]), ...arm('R', [-0.22, -0.7, 0.68], [-0.03, 0.15, 0.99]) };
const WCK = (fl, nl) => ({ ...BASE.crossSit, ...WC_ARMS, hands: { L: { f: fl, n: nl }, R: { f: mx(fl), n: mx(nl) } } });

const RFA = d => ({ ...KS_A, root: rx(ROOT, 25 + 10 * d), ...spine([[0, 0.85, 0.5 + 0.15 * d], [0, 0.8, 0.6 + 0.15 * d], [0, 0.75, 0.65 + 0.15 * d], [0, 0.75, 0.65 + 0.15 * d], [0, 0.8, 0.6 + 0.1 * d]], [0, 0.85, 0.5], [0, 0.8, 0.6]),
  ik: [{ limb: 'arm.L', at: 'lowerleg01.L', f: 0, off: [0.4, 1.2, 4.2 + 0.8 * d], pole: [0.3, -1, 0] }, { limb: 'arm.R', at: 'lowerarm01.L', f: 0.55, off: [0, 0.45, 0], pole: [-1, 0, -0.3] }] });

const FKB = t => ({ ...BASE.crossSit, ...arm('L', [0.35, -0.8, 0.45], [0.5, -0.25, 0.83]), tw: { 'lowerarm01.L': t, 'lowerarm02.L': t },
  ik: [{ limb: 'arm.R', at: 'upperleg02.R', f: 0.7, off: [0, 0.6, 0], pole: [-0.3, 0, -1] }] });

const NA = d => ({ ...BASE.crossSit, neck01: [0.2 + 0.05 * d, 0.85 - 0.1 * d, 0.5 + 0.1 * d], head: [0.3 + 0.08 * d, 0.6 - 0.15 * d, 0.75 + 0.1 * d], tw: { neck01: 15, head: 20 },
  ...arm('L', [0.15, -1, 0.1], [0.05, -0.7, 0.7]), ik: [{ limb: 'arm.R', at: 'head', f: 0.7, off: [0.2, 0.2, -0.6], pole: [-1, 0.3, 0.2] }] });

const HT = t => ({ ...BASE.crossSit, neck01: [t * 0.002, 1, 0.08], head: [t * 0.004, 1, 0.14], tw: { spine02: t * 0.06, spine03: t * 0.12, neck01: t * 0.5, head: t * 0.6 }, ik: ON_THIGHS });

const SSR = d => ({ ...spine([[-0.03 * d, 1, 0], [-0.1 * d, 1, 0], [-0.2 * d, 1, 0], [-0.3 * d, 1, 0], [-0.38 * d, 1, 0]], [-0.4 * d, 1, 0.05], [-0.38 * d, 1, 0.1]),
  ...leg('R', [-0.06 - 0.05 * d, -1, 0], [-0.06 - 0.05 * d, -1, 0], [0, -0.25, 1]), ...leg('L', [0.08 - 0.05 * d, -1, 0], [0.08 - 0.05 * d, -1, 0], [0, -0.25, 1]),
  ik: [{ limb: 'arm.L', at: 'head', f: 1, off: [-2.2 * d, 4.2 - 0.6 * d, 0.2], pole: [1, 0, 0] }, { limb: 'arm.R', at: 'head', f: 1, off: [-2.2 * d - 0.15, 4.2 - 0.6 * d, 0.2], pole: [-1, 0, 0] }] });

const TRG = d => ({ ...spine([[0.6, 0.8, 0], [0.75, 0.66, 0], [0.82 + 0.05 * d, 0.55 - 0.05 * d, 0.02], [0.85, 0.5 - 0.05 * d, 0.03], [0.85, 0.5, 0.04]], [0.85, 0.5, 0.15], [0.8, 0.45, 0.4]),
  ...leg('L', [0.5, -0.87, 0], [0.5, -0.87, 0], [1, -0.2, 0.1]), ...leg('R', [-0.5, -0.87, 0], [-0.5, -0.87, 0], [0.1, -0.25, 1]),
  ...arm('R', [0.03, 1, 0.02], [0.02, 1, 0.02]), ...arm('L', [0, -1, 0.05], [0, -1, 0.05]) });

const OHS = d => ({ ...SQ_B, ...leg('R', [-0.5, 0.32, 0.8], [-0.12, -0.8, -0.58], [-0.15, -0.15, 0.97]), ...leg('L', [0.5, 0.32, 0.8], [0.12, -0.8, -0.58], [0.15, -0.15, 0.97]),
  ...spine([[0, 1, 0.38], [0, 1, 0.3], [0, 1, 0.2], [0, 1, 0.1], [0, 1, 0.02 - 0.04 * d]], [0, 1, 0.08], [0, 1, 0.15]),
  ...arm('L', [0.42, 0.9, -0.05 - 0.08 * d], [0.42, 0.9, -0.05 - 0.08 * d]), ...arm('R', [-0.42, 0.9, -0.05 - 0.08 * d], [-0.42, 0.9, -0.05 - 0.08 * d]) });

const IW_FOLD = { ...RD(1), ...leg('R', [-0.06, -1, -0.12], [-0.04, -1, 0.05], [0, -0.25, 1]), ...leg('L', [0.06, -1, -0.12], [0.04, -1, 0.05], [0, -0.25, 1]) };
const PLANK = { root: rx(ROOT, 76), ...spine([[0, 0.24, 0.97], [0, 0.24, 0.97], [0, 0.24, 0.97], [0, 0.24, 0.97], [0, 0.24, 0.97]], [0, 0.24, 0.97], [0, 0.2, 0.98]),
  ...leg('R', [-0.05, -0.24, -0.97], [-0.03, -0.24, -0.97], [0, -0.85, 0.5]), ...leg('L', [0.05, -0.24, -0.97], [0.03, -0.24, -0.97], [0, -0.85, 0.5]),
  ...arm('R', [-0.06, -1, 0.02], [-0.06, -1, 0.02]), ...arm('L', [0.06, -1, 0.02], [0.06, -1, 0.02]) };

const SQF_IK = [{ limb: 'arm.L', floor: 'foot.L', off: [0.2, 1.6], pole: [1, 0, 0.3] }, { limb: 'arm.R', floor: 'foot.R', off: [-0.2, 1.6], pole: [-1, 0, 0.3] }];
const SQF_A = { ...DSR(0), ...spine([[0, 1, 0.7], [0, 1, 0.65], [0, 1, 0.55], [0, 1, 0.45], [0, 1, 0.4]], [0, 1, 0.45], [0, 1, 0.55]), ik: SQF_IK };
const SQF_B = { ...IW_FOLD, ...leg('R', [-0.15, -1, -0.15], [-0.12, -1, 0.08], [-0.15, -0.25, 1]), ...leg('L', [0.15, -1, -0.15], [0.12, -1, 0.08], [0.15, -0.25, 1]), ik: SQF_IK };

const SUN_UP = { ...spine([[0, 1, -0.05], [0, 1, -0.08], [0, 1, -0.1], [0, 1, -0.12], [0, 1, -0.12]], [0, 1, -0.1], [0, 1, -0.05]), ...arm('L', [0.15, 1, -0.05], [0.1, 1, -0.08]), ...arm('R', [-0.15, 1, -0.05], [-0.1, 1, -0.08]) };

const SCO = d => { const r = v => rz(v, -40 * d);
  return { ...BASE.prone, root: r(PRN(ROOT)), spine05: r([0, 0.02, 1]), ...arm('L', [1, -0.03, 0.05], [1, -0.03, 0.05]), ...arm('R', [-1, -0.03, 0.05], [-1, -0.03, 0.05]),
    ...leg('R', [-0.06 + 0.4 * d, -0.06 + 0.6 * d, -1 + 0.4 * d], [-0.03 + 0.95 * d, -0.04 + 0.1 * d, -1 + 1.2 * d], [0, -0.5, -0.87]) }; };

const CRB = { ...RT_B, ...arm('R', [0.45, 0.85, -0.25], [0.55, 0.8, -0.2]), tw: { spine03: 18, spine02: 25, spine01: 30, neck01: 25, head: 25 },
  ik: [RT_B.ik[0]] };

Object.assign(EXERCISES, {
  'triceps-overhead': p3({
    areas: ['arms', 'shoulder'], equip: 'none', art: 'static', pos: 'stand', level: 'medium', sided: true, secs: 30,
    target: [{ b: ['upperarm01.L', 'upperarm02.L'], f: [0, 0, -1] }],
    name: { de: 'Trizeps über Kopf', en: 'Overhead triceps stretch' },
    cue: { de: 'Heb den linken Arm, beug den Ellbogen und leg die Hand zwischen die Schulterblätter. Zieh den Ellbogen sanft mit der rechten Hand.', en: 'Raise your left arm, bend the elbow and place the hand between your shoulder blades. Gently pull the elbow with your right hand.' },
    keys: [TRI(0), TRI(1)], period: 5, yaw: 40, side: 'L', mirrorYaw: true
  }),
  'wrists-quad': p3({
    areas: ['arms'], equip: 'none', art: 'static', pos: 'kneel', level: 'hard', sided: false, secs: 30,
    target: [{ b: ['lowerarm01.L', 'lowerarm02.L', 'lowerarm01.R', 'lowerarm02.R'], f: [0, -1, 0] }],
    name: { de: 'Handgelenke im Vierfüßlerstand', en: 'Wrist stretch on all fours' },
    cue: { de: 'Vierfüßlerstand, Finger zeigen zu den Knien. Schieb den Po langsam nach hinten, bis du die Dehnung spürst.', en: 'On all fours, fingers pointing toward your knees. Slowly shift your hips back until you feel the stretch.' },
    keys: [WQ(0), WQ(1)], period: 6, yaw: 75, hands: { L: hand([0, 0, -1], [0, -1, 0]), R: hand([0, 0, -1], [0, -1, 0]) },
    contacts: [['lowerleg01.R', 0.5], ['lowerleg01.L', 0.5]], anchor: 'lowerleg01.R'
  }),
  'wrist-circles': p3({
    areas: ['arms'], equip: 'none', art: 'dynamic', pos: 'sit', level: 'easy', sided: false, secs: 30,
    target: [{ b: ['lowerarm02.L', 'lowerarm02.R'] }],
    name: { de: 'Handgelenkkreisen', en: 'Wrist circles' },
    cue: { de: 'Setz dich bequem hin, Unterarme vor dir. Kreis die Handgelenke langsam in beide Richtungen.', en: 'Sit comfortably, forearms in front of you. Slowly circle your wrists in both directions.' },
    keys: [WCK([0, 0.7, 0.7], [-1, 0, 0]), WCK([0.6, 0.1, 0.8], [-0.8, 0, 0.6]), WCK([0, -0.6, 0.8], [-1, 0, 0])], period: 3, yaw: 70, pitch: 10,
    contacts: SIT, anchor: 'root'
  }),
  'roll-forearm': p3({
    areas: ['arms'], equip: 'roller', art: 'dynamic', pos: 'kneel', level: 'medium', sided: true, secs: 30,
    target: [{ b: ['lowerarm01.L', 'lowerarm02.L'] }],
    name: { de: 'Unterarm ausrollen', en: 'Foam roll forearm' },
    cue: { de: 'Knie dich hin und leg den linken Unterarm auf die Rolle. Drück mit der rechten Hand leicht drauf und roll langsam vor und zurück.', en: 'Kneel and rest your left forearm on the roller. Press lightly with your right hand and roll slowly back and forth.' },
    keys: [RFA(0), RFA(1)], period: 4, yaw: 60, pitch: 25, side: 'L', mirrorYaw: true, hands: { L: hand([0, 0, 1], [0, -1, 0]) },
    contacts: [['lowerleg01.R', 0.5], ['lowerleg01.L', 0.5], ['foot.R', 0.35], ['foot.L', 0.35]], anchor: 'lowerleg01.R',
    props: [{ type: 'roller', bone: 'lowerarm01.L', fixAt: 0.25, f: 0.5, gap: 1.05 }]
  }),
  'forearm-kb-rotate': p3({
    areas: ['arms'], equip: 'kettlebell', art: 'dynamic', pos: 'sit', level: 'hard', sided: true, secs: 30,
    target: [{ b: ['lowerarm01.L', 'lowerarm02.L'] }],
    name: { de: 'Unterarm drehen mit Kettlebell', en: 'Forearm rotations with kettlebell' },
    cue: { de: 'Leg den linken Unterarm auf den Oberschenkel, Kettlebell in der Hand. Dreh die Hand langsam nach innen und außen.', en: 'Rest your left forearm on your thigh, kettlebell in hand. Slowly rotate your hand in and out.' },
    keys: [FKB(-50), FKB(50)], period: 4, yaw: 40, side: 'L', mirrorYaw: true, grip: ['L'], contacts: SIT, anchor: 'root',
    props: [{ type: 'kettlebell', hands: ['lowerarm02.L', 'lowerarm02.L'], offset: [0.25, -0.95, 0.3] }]
  }),
  'nose-to-armpit': p3({
    areas: ['neck'], equip: 'none', art: 'static', pos: 'sit', level: 'medium', sided: true, secs: 30,
    target: [{ b: ['neck01', 'neck02', 'neck03'], f: [-1, 0, -1] }],
    name: { de: 'Nase zur Achsel', en: 'Nose to armpit' },
    cue: { de: 'Dreh den Kopf leicht nach links und senk die Nase Richtung Achsel. Die rechte Hand liegt locker am Hinterkopf, ohne zu ziehen.', en: 'Turn your head slightly left and lower your nose toward your armpit. Rest your right hand on the back of your head without pulling.' },
    keys: [NA(0), NA(1)], period: 5, yaw: 25, side: 'L', mirrorYaw: true, contacts: SIT, anchor: 'root'
  }),
  'head-turns': p3({
    areas: ['neck'], equip: 'none', art: 'dynamic', pos: 'sit', level: 'medium', sided: false, secs: 30,
    target: [{ b: ['neck01', 'neck02', 'neck03'] }],
    name: { de: 'Kopf langsam drehen', en: 'Slow head turns' },
    cue: { de: 'Sitz aufrecht. Dreh den Kopf langsam nach links und rechts, so weit es angenehm ist. Die Schultern bleiben ruhig.', en: 'Sit tall. Slowly turn your head left and right as far as feels good. Keep your shoulders still.' },
    keys: [HT(55), HT(-55)], period: 5, yaw: 15, contacts: SIT, anchor: 'root'
  }),
  'standing-side-reach': p3({
    areas: ['full', 'back'], equip: 'none', art: 'static', pos: 'stand', level: 'easy', sided: true, secs: 30,
    target: [{ b: ['spine04', 'spine03', 'spine02', 'shoulder01.L'], f: [1, 0, 0] }],
    name: { de: 'Seitliche Ganzkörper-Streckung', en: 'Standing side reach' },
    cue: { de: 'Streck beide Arme über den Kopf und verschränk die Hände. Mach dich lang und neig dich nach rechts.', en: 'Reach both arms overhead and clasp your hands. Grow tall and lean to the right.' },
    keys: [SSR(0.8), SSR(1)], period: 6, yaw: 8, side: 'L', mirrorYaw: true
  }),
  'triangle': p3({
    areas: ['full', 'hamstrings', 'hip'], equip: 'none', art: 'static', pos: 'stand', level: 'medium', sided: true, secs: 45,
    target: [{ b: ['upperleg01.L', 'upperleg02.L'], f: [0, 0, -1] }, { b: ['spine04', 'spine03'], f: [-1, 0, 0] }],
    name: { de: 'Dreieck', en: 'Triangle pose' },
    cue: { de: 'Breiter Stand, linker Fuß zeigt nach außen. Kipp den Oberkörper über das linke Bein. Linke Hand ans Schienbein, rechter Arm zur Decke.', en: 'Wide stance, left foot turned out. Tip your torso over the left leg. Left hand to your shin, right arm to the ceiling.' },
    keys: [TRG(0), TRG(1)], period: 6, yaw: 5, side: 'L', mirrorYaw: true, contacts: [['foot.R', 0.75], ['foot.L', 0.75]], anchor: 'foot.R'
  }),
  'overhead-squat': p3({
    areas: ['full', 'hip', 'shoulder'], equip: 'band', art: 'static', pos: 'stand', level: 'hard', sided: false, secs: 30,
    target: [{ b: ['upperleg01.L', 'upperleg01.R'], f: [0, 0, -1] }, { b: ['shoulder01.L', 'shoulder01.R'] }],
    name: { de: 'Hocke mit Armen über Kopf', en: 'Overhead squat hold' },
    cue: { de: 'Halt das Band breit über dem Kopf, Arme lang. Geh in die tiefe Hocke, Brust bleibt aufgerichtet.', en: 'Hold the band wide overhead, arms long. Sink into a deep squat, chest stays lifted.' },
    keys: [OHS(0), OHS(1)], period: 6, yaw: 35, grip: ['L', 'R'],
    contacts: [['foot.R', 0.2], ['foot.L', 0.2], ['toe1-1.R', 0.25], ['toe1-1.L', 0.25]], anchor: 'foot.R',
    props: [{ type: 'band', from: ['metacarpal3.L'], to: 'metacarpal3.R', toF: 1 }]
  }),
  'inchworm': p3({
    areas: ['full', 'hamstrings', 'shoulder'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'easy', sided: false, secs: 45,
    target: [{ b: ['upperleg01.L', 'upperleg02.L', 'upperleg01.R', 'upperleg02.R'], f: [0, 0, -1] }],
    name: { de: 'Raupe', en: 'Inchworm' },
    cue: { de: 'Aus dem Stand beugst du dich nach vorn und läufst mit den Händen in den Stütz. Dann läufst du mit den Händen wieder zurück.', en: 'From standing, fold forward and walk your hands out to a plank. Then walk them back in.' },
    keys: [IW_FOLD, DD, PLANK], period: 7, yaw: 90, hands: { L: FLOOR, R: FLOOR },
    contacts: [['toe1-1.R', 0.25], ['toe1-1.L', 0.25]], anchor: 'toe1-1.R'
  }),
  'squat-to-fold': p3({
    areas: ['full', 'hamstrings', 'hip'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'easy', sided: false, secs: 45,
    target: [{ b: ['upperleg01.L', 'upperleg02.L', 'upperleg01.R', 'upperleg02.R'], f: [0, 0, -1] }],
    name: { de: 'Hocke zur Vorbeuge', en: 'Squat to forward fold' },
    cue: { de: 'Halt deine Zehen in der tiefen Hocke. Streck langsam die Beine und komm in die Vorbeuge. Dann zurück in die Hocke.', en: 'Hold your toes in a deep squat. Slowly straighten your legs into a forward fold. Then sink back into the squat.' },
    keys: [SQF_A, SQF_B], period: 5, yaw: 35, hands: { L: FLOOR, R: FLOOR }, contacts: [['foot.R', 0.2], ['foot.L', 0.2], ['toe1-1.R', 0.25], ['toe1-1.L', 0.25]], anchor: 'foot.R'
  }),
  'sun-salutation': p3({
    areas: ['full', 'back', 'hamstrings'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'medium', sided: false, secs: 60,
    target: [{ b: ['spine05', 'spine04', 'spine03'] }, { b: ['upperleg01.L', 'upperleg01.R'], f: [0, 0, -1] }],
    name: { de: 'Sonnengruß, einfach', en: 'Simple sun salutation' },
    cue: { de: 'Arme hoch über den Kopf, dann in die Vorbeuge und weiter in den herabschauenden Hund. Den Weg ruhig wieder zurück.', en: 'Arms up overhead, fold forward, then move into downward dog. Calmly retrace your steps.' },
    keys: [SUN_UP, IW_FOLD, DD], period: 9, yaw: 90, hands: { L: FLOOR, R: FLOOR },
    contacts: [['toe1-1.R', 0.25], ['toe1-1.L', 0.25]], anchor: 'toe1-1.R'
  }),
  'prone-scorpion': p3({
    areas: ['full', 'hip', 'back'], equip: 'none', art: 'dynamic', pos: 'lie', level: 'medium', sided: true, secs: 45,
    target: [{ b: ['pelvis.R', 'upperleg01.R'], f: [0, 0, 1] }, { b: ['spine04', 'spine03'] }],
    name: { de: 'Skorpion in Bauchlage', en: 'Prone scorpion' },
    cue: { de: 'Bauchlage, Arme weit zur Seite. Schwing das rechte Bein angewinkelt über den Körper Richtung linke Hand. Die Schultern bleiben unten.', en: 'Lie on your belly, arms wide. Swing your bent right leg over your body toward your left hand. Keep your shoulders down.' },
    keys: [SCO(0), SCO(1)], period: 5, yaw: 125, pitch: 30, side: 'R', mirrorYaw: true, hands: { L: FLOOR, R: FLOOR },
    contacts: [['upperarm01.L', 0.5], ['upperarm01.R', 0.5], ['upperleg02.L', 0.6]], anchor: 'root'
  }),
  'crab-reach': p3({
    areas: ['full', 'chest', 'shoulder'], equip: 'none', art: 'dynamic', pos: 'sit', level: 'hard', sided: true, secs: 45,
    target: [{ b: ['breast.R', 'shoulder01.R', 'pelvis.R'], f: [0, 0, 1] }],
    name: { de: 'Krabben-Drehung', en: 'Crab reach' },
    cue: { de: 'Setz dich, Füße aufgestellt, linke Hand hinter dir. Drück die Hüfte hoch und führ den rechten Arm in einem Bogen über den Kopf.', en: 'Sit with your feet flat and left hand behind you. Press your hips up and sweep your right arm overhead.' },
    keys: [{ ...RS(0), ik: [RS(0).ik[0]], ...arm('R', [-0.15, -0.9, 0.4], [-0.05, -0.6, 0.8]) }, CRB], period: 5, yaw: 80, side: 'R', mirrorYaw: true,
    hands: { L: hand([0, 0, 1], [0, -1, 0]) }, contacts: [['foot.R', 0.4], ['foot.L', 0.4]], anchor: 'foot.R'
  })
});

// ---------- Rest · Runde 6 (Hüfte) ----------
const PRAY = [{ limb: 'arm.L', at: 'spine01', f: 0.5, off: [0.12, -1.0, 1.6], pole: [1, -0.6, 0] }, { limb: 'arm.R', at: 'spine01', f: 0.5, off: [-0.12, -1.0, 1.6], pole: [-1, -0.6, 0] }];
const F4S = d => ({ root: rx(ROOT, 40 + 15 * d), ...spine([[0, 0.92, 0.38 + 0.1 * d], [0, 0.9, 0.42 + 0.12 * d], [0, 0.88, 0.45 + 0.12 * d], [0, 0.88, 0.45 + 0.1 * d], [0, 0.9, 0.42 + 0.08 * d]], [0, 0.92, 0.4], [0, 0.9, 0.42]),
  ...leg('R', [-0.06, -0.6 + 0.08 * d, 0.8], [-0.02, -1, -0.2 - 0.05 * d], [0, -0.25, 1]), ...leg('L', [0.75, -0.05, 0.65], [-0.9, -0.1, 0.4], [-0.3, -0.2, 0.9]),
  ik: [{ limb: 'leg.L', at: 'lowerleg01.R', f: 0.08, off: [0.35, 0.4, 0.15], pole: [1, 0.25, 0.4] }, ...PRAY] });

const HFB = d => ({ ...HF_A, ...spine([[-0.03 * d, 1, -0.03], [-0.08 * d, 1, -0.05], [-0.14 * d, 1, -0.05], [-0.2 * d, 1, -0.04], [-0.24 * d, 1, 0]], [-0.25 * d, 1, 0.08], [-0.22 * d, 1, 0.12]),
  ...arm('L', [0.3 - 0.3 * d, 1, 0.05], [0.25 - 0.3 * d, 1, 0.05]), ...arm('R', [-0.3 - 0.3 * d, 1, 0.05], [-0.25 - 0.3 * d, 1, 0.05]) });

const FRG = d => ({ root: PRN(ROOT), ...spine([[0, 0.12 + 0.05 * d, 1], [0, 0.1, 1], [0, 0.08, 1], [0, 0.05, 1], [0, 0.03, 1]], [0, 0.02, 1], [0, 0, 1]),
  ...leg('L', [0.86, -0.5, -0.1 - 0.2 * d], [0.02, -0.05, -1], [1, -0.25, 0]), ...leg('R', [-0.86, -0.5, -0.1 - 0.2 * d], [-0.02, -0.05, -1], [-1, -0.25, 0]),
  ...arm('L', [0.1, -1, 0.15], [0.05, -0.05, 1]), ...arm('R', [-0.1, -1, 0.15], [-0.05, -0.05, 1]) });

const WW = s => ({ ...BASE.supine, ...ARMS_SIDE, ...arm('R', [-1, -0.03, -0.1], [-1, -0.02, -0.1]), ...arm('L', [1, -0.03, -0.1], [1, -0.02, -0.1]),
  ik: [{ limb: 'leg.L', floor: 'upperleg01.L', off: [1.1, 5.2], pole: [0.75 * s, 0.65, 0.1], foot: [0, -0.15, 1] }, { limb: 'leg.R', floor: 'upperleg01.R', off: [-1.1, 5.2], pole: [0.75 * s, 0.65, 0.1], foot: [0, -0.15, 1] }] });

const RGL = d => ({ root: rx(ROOT, -20), ...spine([[0, 0.95, -0.3], [0, 0.95, -0.25], [0, 0.95, -0.2], [0, 0.97, -0.12], [0, 1, -0.05]], [0, 1, 0.08], [0, 1, 0.12]),
  ...leg('R', [-0.1, 0.14 + 0.08 * d, 0.98], [0, -0.6 - 0.05 * d, 0.8], [0, -0.15, 1]), ...leg('L', [0.75, 0.2, 0.6], [-0.9, -0.1, 0.4], [-0.3, -0.2, 0.9]),
  ik: [{ limb: 'leg.L', at: 'lowerleg01.R', f: 0.08, off: [0.35, 0.35, 0.1], pole: [1, 0.3, 0.3] },
    { limb: 'arm.L', floor: 'root', off: [1.4, -2.6], pole: [0.2, 0, -1] }, { limb: 'arm.R', floor: 'root', off: [-1.4, -2.6], pole: [-0.2, 0, -1] }] });

const HC = (th, sh) => ({ ...BASE.quad, ...leg('L', th, th, [0, -0.55, -0.85]), ...leg('L', th, sh, [0, -0.55, -0.85]) });

const COS = d => ({ ...spine([[0, 1, 0.35 * d], [0, 1, 0.3 * d], [0, 1, 0.25 * d], [0, 1, 0.18 * d], [0, 1, 0.1 * d]], [0, 1, 0.12], [0, 1, 0.18]),
  ...leg('R', [-0.5 + 0.2 * d, -0.87 + 0.72 * d, 0.94 * d], [-0.5 + 0.35 * d, -0.87, -0.5 * d], [-0.2, -0.25, 1]), ...leg('L', [0.5 + 0.34 * d, -0.87 + 0.37 * d, 0], [0.5 + 0.34 * d, -0.87 + 0.37 * d, 0], [0.2, -0.25 + 0.85 * d, 1 - 0.2 * d]),
  ...arm('L', [0.15, -1 + d, 0.1 + 0.9 * d], [0.1, -1 + d, 0.15 + 0.85 * d]), ...arm('R', [-0.15, -1 + d, 0.1 + 0.9 * d], [-0.1, -1 + d, 0.15 + 0.85 * d]) });

const AIR = d => ({ ...RDL(1), ...leg('L', [0.08 + 0.35 * d, 0.05 + 0.2 * d, -1], [0.08 + 0.35 * d, 0.05 + 0.2 * d, -1], [0, -0.85, -0.2]),
  ...arm('L', [1 - 0.9 * d, 0.05 + 0.95 * d, 0.1], [1 - 0.9 * d, 0.05 + 0.95 * d, 0.1]), ...arm('R', [-1 + 0.9 * d, -0.05 - 0.95 * d, 0.1], [-1 + 0.9 * d, -0.05 - 0.95 * d, 0.1]),
  tw: { spine04: 15 * d, spine03: 25 * d, spine02: 30 * d, spine01: 35 * d, neck01: 30 * d, head: 30 * d } });

Object.assign(EXERCISES, {
  'figure-four-stand': p3({
    areas: ['hip'], equip: 'none', art: 'static', pos: 'stand', level: 'medium', sided: true, secs: 45,
    target: [{ b: ['pelvis.L', 'upperleg01.L'], f: [0, 0, -1] }],
    name: { de: 'Figur 4 stehend', en: 'Standing figure four' },
    cue: { de: 'Leg den linken Knöchel aufs rechte Knie. Setz dich langsam nach hinten wie auf einen Stuhl. Hände vor der Brust.', en: 'Cross your left ankle over your right knee. Slowly sit back as if onto a chair. Hands at your chest.' },
    keys: [F4S(0), F4S(1)], period: 6, yaw: 60, side: 'L', mirrorYaw: true, contacts: [['foot.R', 0.75]], anchor: 'foot.R'
  }),
  'hip-flexor-band': p3({
    areas: ['hip', 'thigh'], equip: 'band', art: 'static', pos: 'kneel', level: 'medium', sided: true, secs: 45,
    target: [{ b: ['pelvis.L', 'upperleg01.L', 'upperleg02.L'], f: [0, 0, 1] }],
    name: { de: 'Hüftbeuger mit Band', en: 'Hip flexor stretch with band' },
    cue: { de: 'Linkes Knie am Boden, rechter Fuß vorn. Halt das Band gespannt über dem Kopf und neig dich leicht nach rechts. Po anspannen.', en: 'Left knee down, right foot forward. Hold the band taut overhead and lean slightly to the right. Squeeze your glutes.' },
    keys: [HFB(0.6), HFB(1)], period: 6, yaw: 40, side: 'L', mirrorYaw: true, grip: ['L', 'R'],
    contacts: [['foot.R', 0.75], ['lowerleg01.L', 0.5]], anchor: 'foot.R',
    props: [{ type: 'band', from: ['metacarpal3.L'], to: 'metacarpal3.R', toF: 1 }]
  }),
  'frog': p3({
    areas: ['hip', 'thigh'], equip: 'none', art: 'static', pos: 'kneel', level: 'hard', sided: false, secs: 45,
    target: [{ b: ['upperleg01.L', 'upperleg02.L'], f: [-1, 0, 0] }, { b: ['upperleg01.R', 'upperleg02.R'], f: [1, 0, 0] }],
    name: { de: 'Frosch', en: 'Frog pose' },
    cue: { de: 'Knie weit auseinander, Unterschenkel parallel, Füße zeigen nach außen. Stütz dich auf die Unterarme und schieb den Po langsam nach hinten.', en: 'Knees wide, shins parallel, feet turned out. Rest on your forearms and slowly push your hips back.' },
    keys: [FRG(0), FRG(1)], period: 6, yaw: 180, pitch: 65, hands: { L: FLOOR, R: FLOOR },
    contacts: [['lowerleg01.R', 0.3], ['lowerleg01.L', 0.3], ['lowerarm01.L', 0.5], ['lowerarm01.R', 0.5]], anchor: 'lowerleg01.R'
  }),
  'windshield-wipers': p3({
    areas: ['hip', 'back'], equip: 'none', art: 'dynamic', pos: 'lie', level: 'easy', sided: false, secs: 45,
    target: [{ b: ['pelvis.L', 'pelvis.R', 'upperleg01.L', 'upperleg01.R'] }],
    name: { de: 'Scheibenwischer liegend', en: 'Lying windshield wipers' },
    cue: { de: 'Rückenlage, Füße weiter als hüftbreit aufgestellt. Lass beide Knie langsam von einer Seite zur anderen kippen.', en: 'Lie on your back, feet wider than hip width. Slowly let both knees tip from side to side.' },
    keys: [WW(1), WW(-1)], period: 5, yaw: 60, pitch: 35, hands: { L: FLOOR, R: FLOOR }, contacts: LIE, anchor: 'root'
  }),
  'roll-glute': p3({
    areas: ['hip'], equip: 'roller', art: 'dynamic', pos: 'sit', level: 'easy', sided: true, secs: 30,
    target: [{ b: ['pelvis.L', 'upperleg01.L'], f: [0, 0, -1] }],
    name: { de: 'Gesäß ausrollen', en: 'Foam roll glutes' },
    cue: { de: 'Setz dich auf die Rolle, linker Knöchel aufs rechte Knie. Lehn dich leicht nach links und roll langsam hin und her.', en: 'Sit on the roller, left ankle over your right knee. Lean slightly left and roll slowly back and forth.' },
    keys: [RGL(0), RGL(1)], period: 4, yaw: 65, side: 'L', mirrorYaw: true, hands: { L: hand([0, 0, -1], [0, -1, 0]), R: hand([0, 0, -1], [0, -1, 0]) },
    contacts: [['foot.R', 0.4]], anchor: 'foot.R',
    props: [{ type: 'roller', bone: 'root', fixAt: 0, f: 0, gap: 1.35 }]
  }),
  'hip-circles-quad': p3({
    areas: ['hip'], equip: 'none', art: 'dynamic', pos: 'kneel', level: 'medium', sided: true, secs: 45,
    target: [{ b: ['pelvis.L', 'upperleg01.L'] }],
    name: { de: 'Hüftkreisen im Vierfüßlerstand', en: 'Quadruped hip circles' },
    cue: { de: 'Vierfüßlerstand. Mal mit dem linken Knie große, langsame Kreise: nach vorn, zur Seite und nach hinten.', en: 'On all fours. Draw big, slow circles with your left knee: forward, out to the side and back.' },
    keys: [HC([0.12, -0.55, 0.83], [0.05, -0.6, -0.8]), HC([0.92, -0.25, 0.05], [0.2, -0.15, -0.97]), HC([0.12, 0.1, -1], [0.05, 0.95, -0.25])], period: 6, yaw: 50, pitch: 20, side: 'L', mirrorYaw: true,
    hands: { L: FLOOR, R: FLOOR }, contacts: [['lowerleg01.R', 0.5], ['wrist.R', 0.25], ['wrist.L', 0.25]], anchor: 'lowerleg01.R'
  }),
  'cossack-squat': p3({
    areas: ['hip', 'thigh'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'hard', sided: true, secs: 45,
    target: [{ b: ['upperleg01.L', 'upperleg02.L'], f: [-1, 0, 0] }],
    name: { de: 'Kosaken-Kniebeuge', en: 'Cossack squat' },
    cue: { de: 'Sehr breiter Stand. Geh tief auf das rechte Bein, das linke bleibt lang, Zehen zeigen nach oben. Arme nach vorn für die Balance.', en: 'Very wide stance. Sink deep onto your right leg, left leg stays long with toes up. Arms forward for balance.' },
    keys: [COS(0), COS(1)], period: 5, yaw: 15, side: 'L', mirrorYaw: true, contacts: [['foot.R', 0.75], ['foot.L', 0.3]], anchor: 'foot.R'
  }),
  'hip-airplane': p3({
    areas: ['hip'], equip: 'none', art: 'dynamic', pos: 'stand', level: 'hard', sided: true, secs: 45,
    target: [{ b: ['pelvis.R', 'upperleg01.R'] }],
    name: { de: 'Hüft-Flieger', en: 'Hip airplanes' },
    cue: { de: 'Steh auf dem rechten Bein und kipp nach vorn, das linke Bein lang nach hinten. Dreh Becken und Oberkörper langsam auf und wieder zu.', en: 'Stand on your right leg and tip forward, left leg long behind. Slowly rotate your pelvis and torso open and closed.' },
    keys: [AIR(0), AIR(1)], period: 6, yaw: 60, side: 'R', mirrorYaw: true, contacts: [['foot.R', 0.75]], anchor: 'foot.R'
  })
});
