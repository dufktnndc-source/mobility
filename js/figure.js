// Animated line-drawing figure (Three.js). Cream outline + beige muscle hints on navy.
import * as THREE from '../vendor/three.module.min.js';

const hx = h => new THREE.Vector3(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255);
const deg = a => a * Math.PI / 180;

// Bones posed by direction, parents first.
const ORDER = ['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'head',
  'upperleg01.R', 'upperleg02.R', 'lowerleg01.R', 'lowerleg02.R', 'foot.R',
  'upperleg01.L', 'upperleg02.L', 'lowerleg01.L', 'lowerleg02.L', 'foot.L',
  'upperarm01.L', 'upperarm02.L', 'lowerarm01.L', 'lowerarm02.L',
  'upperarm01.R', 'upperarm02.R', 'lowerarm01.R', 'lowerarm02.R'];

// Neutral standing pose; exercise keyframes override what they need.
export const STAND = {
  'root': [0, 0.268, 0.963],
  'spine05': [0, 1, 0], 'spine04': [0, 1, 0], 'spine03': [0, 1, 0], 'spine02': [0, 1, 0], 'spine01': [0, 1, 0], 'neck01': [0, 1, 0.05], 'head': [0, 1, 0.1],
  'upperleg01.R': [0, -1, 0], 'upperleg02.R': [0, -1, 0], 'lowerleg01.R': [0, -1, 0], 'lowerleg02.R': [0, -1, 0], 'foot.R': [0, -0.25, 1],
  'upperleg01.L': [0, -1, 0], 'upperleg02.L': [0, -1, 0], 'lowerleg01.L': [0, -1, 0], 'lowerleg02.L': [0, -1, 0], 'foot.L': [0, -0.25, 1],
  'upperarm01.L': [0.15, -1, 0], 'upperarm02.L': [0.15, -1, 0], 'lowerarm01.L': [0.1, -1, 0.1], 'lowerarm02.L': [0.1, -1, 0.1],
  'upperarm01.R': [-0.15, -1, 0], 'upperarm02.R': [-0.15, -1, 0], 'lowerarm01.R': [-0.1, -1, 0.1], 'lowerarm02.R': [-0.1, -1, 0.1]
};

let dataPromise;
const loadData = url => dataPromise ||= fetch(url).then(r => r.json());

export class FigureView {
  constructor(container, { dataUrl = 'figure/figure.json' } = {}) {
    this.el = container; this.dataUrl = dataUrl; this.playing = false; this.t = 0; this.ready = this.init();
  }

  async init() {
    const d = await loadData(this.dataUrl);
    const r = this.r = new THREE.WebGLRenderer({ antialias: false });
    r.setPixelRatio(Math.min(2, devicePixelRatio || 1));this.pr = r.getPixelRatio();
    this.el.appendChild(r.domElement);
    r.domElement.style.cssText = 'display:block;width:100%;height:100%';
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(30, 1, 1, 200);

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(d.pos, 3)); g.setIndex(d.idx);
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(d.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(d.sw, 4));
    g.computeVertexNormals();
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(d.pos.length), 3));
    const bones = d.bones.map(b => { const o = new THREE.Bone(); o.name = b.name; return o; });
    this.tails = {};
    d.bones.forEach((b, i) => {
      const o = bones[i], h = new THREE.Vector3(...b.head);
      if (b.parent < 0) o.position.copy(h);
      else { o.position.copy(h).sub(new THREE.Vector3(...d.bones[b.parent].head)); bones[b.parent].add(o); }
      const t = new THREE.Object3D(); t.position.set(...b.tail).sub(h); o.add(t); this.tails[b.name] = t;
    });
    const mesh = this.mesh = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }));
    mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
    this.scene.add(mesh);
    this.byName = Object.fromEntries(bones.map(b => [b.name, b]));
    this.rest = bones.map(b => [b, b.quaternion.clone()]);

    // muscle hint ribbons, skinned to the same skeleton
    const lp = [], li = [], lw = [], ln = [], idx = []; let base = 0; const LW = 0.045;
    for (const L of d.lines) {
      const n = L.length;
      for (let i = 0; i < n; i++) {
        const p = new THREE.Vector3(...L[i].p), nr = new THREE.Vector3(...L[i].n);
        const a = new THREE.Vector3(...L[Math.max(0, i - 1)].p), b = new THREE.Vector3(...L[Math.min(n - 1, i + 1)].p);
        const sd = new THREE.Vector3().crossVectors(b.sub(a).normalize(), nr).normalize();
        const w = LW * Math.pow(Math.sin(Math.PI * (i + 0.5) / n), 0.6);
        for (const k of [-1, 1]) { const q = p.clone().addScaledVector(sd, w * k); lp.push(q.x, q.y, q.z); li.push(...L[i].si); lw.push(...L[i].sw); ln.push(...L[i].n); }
        if (i < n - 1) { const v = base + i * 2; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
      }
      base += n * 2;
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setIndex(idx);
    lg.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(li, 4));
    lg.setAttribute('skinWeight', new THREE.Float32BufferAttribute(lw, 4));
    lg.setAttribute('normal', new THREE.Float32BufferAttribute(ln, 3));
    lg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(lp.length), 3));
    this.lines = new THREE.SkinnedMesh(lg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    mesh.add(this.lines); this.lines.bind(mesh.skeleton, mesh.bindMatrix);
    this.boneIdx = Object.fromEntries(d.bones.map((b, i) => [b.name, i]));
    this.setHighlight(null);

    // props (band, kettlebell, roller, block): solid props get an outline, the band is drawn as a beige line
    this.props = new THREE.Group(); this.bands = new THREE.Group(); this.scene.add(this.props, this.bands);
    this.black = new THREE.MeshBasicMaterial({ color: 0 }); this.white = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    this.nMat = new THREE.MeshNormalMaterial();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { tM: { value: null }, tN: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() },
        navy: { value: hx(0x0F1B33) }, amber: { value: hx(0xE8A04A) }, cream: { value: hx(0xF5EFE3) }, beige: { value: hx(0xD9C8A9) }, near: { value: 1 }, far: { value: 200 }, th: { value: 1.6 } },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position,1.);}',
      fragmentShader: `uniform sampler2D tM,tN,tD;uniform vec2 px;uniform vec3 navy,cream,beige,amber;uniform float near,far,th;varying vec2 v;
        float ld(vec2 p){float z=texture2D(tD,p).x;return (2.*near*far)/(far+near-(z*2.-1.)*(far-near));}
        float a(vec2 p){return texture2D(tN,p).a;}
        void main(){vec2 o=px*th;float d0=ld(v),dm=0.,cm=0.,hg=texture2D(tM,v).g;
          for(int i=0;i<8;i++){float an=float(i)*.785398;vec2 q=v+vec2(cos(an),sin(an))*o;dm=max(dm,abs(ld(q)-d0)/d0);cm=max(cm,abs(a(q)-a(v)));hg=max(hg,max(texture2D(tM,v+vec2(cos(an),sin(an))*o*2.).g,texture2D(tM,v+vec2(cos(an),sin(an))*o*4.).g));}
          float sil=max(cm,smoothstep(.035,.06,dm));
          vec4 m=texture2D(tM,v);vec3 col=mix(navy,mix(beige,amber,m.g),m.r);col=mix(col,mix(cream,amber,smoothstep(.15,.45,hg)),sil);gl_FragColor=vec4(col,1.);}`
    }));
    this.s2 = new THREE.Scene(); this.s2.add(this.quad);
    this.oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._q = new THREE.Quaternion(); this._a = new THREE.Vector3(); this._b = new THREE.Vector3(); this._pq = new THREE.Quaternion(); this._wq = new THREE.Quaternion();
    new ResizeObserver(() => this.resize()).observe(this.el);
    this.resize();
    const loop = now => {
      const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0; this.last = now;
      if (this.playing && this.ex) { this.t += dt; this.draw(); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  resize() {
    const w = Math.max(1, this.el.clientWidth), h = Math.max(1, this.el.clientHeight);
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h; this.r.setSize(w, h, false);
    const pr = this.r.getPixelRatio(), W = Math.round(w * pr), H = Math.round(h * pr);
    for (const k of ['rtN', 'rtM']) this[k]?.dispose();
    this.rtN = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }); this.rtN.depthTexture = new THREE.DepthTexture(W, H);
    this.rtM = new THREE.WebGLRenderTarget(W, H);
    const u = this.quad.material.uniforms; u.tN.value = this.rtN.texture; u.tD.value = this.rtN.depthTexture; u.tM.value = this.rtM.texture; u.px.value.set(1 / W, 1 / H); u.th.value = 0.9 * pr;
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    if (this.ex) { this.frame(); this.draw(); }
  }

  aim(n, dir) {
    const b = this.byName[n], { _q, _a, _b, _pq, _wq } = this;
    b.getWorldPosition(_a); this.tails[n].getWorldPosition(_b);
    _q.setFromUnitVectors(_b.sub(_a).normalize(), new THREE.Vector3(...dir).normalize());
    b.getWorldQuaternion(_wq); b.parent.getWorldQuaternion(_pq);
    b.quaternion.copy(_pq.invert().multiply(_q).multiply(_wq));
    b.updateMatrixWorld(true);
  }

  // phase 0..1 through one repetition
  pose(ph) {
    const ex = this.ex, keys = ex.keys, k = keys.length;
    // ping-pong between first and last key with eased timing; supports 2+ keys
    const tt = (0.5 - 0.5 * Math.cos(ph * 2 * Math.PI)) * (k - 1);
    const i = Math.min(k - 2, Math.floor(tt)), f = tt - i;
    for (const [b, q] of this.rest) b.quaternion.copy(q);
    this.mesh.position.set(0, 0, 0); this.mesh.updateMatrixWorld(true);
    const A = { ...STAND, ...keys[i] }, B = { ...STAND, ...keys[i + 1] };
    const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q = new THREE.Quaternion();
    for (const n of ORDER) {
      v1.set(...A[n]).normalize(); v2.set(...B[n]).normalize();
      q.setFromUnitVectors(v1, v2); const qi = new THREE.Quaternion().slerp(q, f);
      this.aim(n, v1.clone().applyQuaternion(qi).toArray());
      const tw = (keys[i].tw?.[n] || 0) * (1 - f) + (keys[i + 1].tw?.[n] || 0) * f;
      if (tw) this.twist(n, tw);
    }
    this.mesh.updateMatrixWorld(true);
    const ik = keys[i].ik || ex.ik;
    if (ik) this.solveIK(ik, ex, ex.ikBlend && (keys[i + 1].ik || ex.ik), f);
    for (const side of ex.grip || []) this.fist(side);
    const hA = keys[i].hands || ex.hands || {}, hB = keys[i + 1].hands || ex.hands || {}, hands = { ...hA }; // hands may change per key
    const lerp = (a, b) => a.map((x, j) => x + (b[j] - x) * f);
    for (const s of Object.keys(hands)) if (hA[s] !== 'fist' && hB[s] && hB[s] !== 'fist') hands[s] = { f: lerp(hA[s].f, hB[s].f), n: lerp(hA[s].n, hB[s].n) };
    for (const [side, h] of Object.entries(hands)) h === 'fist' ? this.fist(side) : this.flat(side, h.f, h.n);
    const fists = new Set([...(ex.grip || []), ...Object.entries(hands).filter(([, h]) => h === 'fist').map(([k]) => k)]);
    for (const side of ['L', 'R']) if (!fists.has(side)) this.mitten(side);
    // ground contact: lowest of feet / knees touches the floor, anchor foot stays put
    const p = new THREE.Vector3(); let low = Infinity;
    for (const [n, off] of ex.contacts || [['foot.R', 0.75], ['foot.L', 0.75]]) { this.byName[n].getWorldPosition(p); low = Math.min(low, p.y - off); }
    this.byName[ex.anchor || 'foot.R'].getWorldPosition(p);
    if (this.z0 === undefined) this.z0 = p.z;
    this.mesh.position.set(0, -low + (this.lift || 0), this.z0 - p.z); this.mesh.updateMatrixWorld(true);
    this.updateProps(ph);
  }

  twist(n, degs) { // rotate a bone around its own axis (e.g. to turn the chest open)
    const b = this.byName[n], ax = this.tails[n].getWorldPosition(new THREE.Vector3()).sub(b.getWorldPosition(new THREE.Vector3())).normalize();
    const q = new THREE.Quaternion().setFromAxisAngle(ax, deg(degs)), wq = new THREE.Quaternion(), pq = new THREE.Quaternion();
    b.getWorldQuaternion(wq); b.parent.getWorldQuaternion(pq);
    b.quaternion.copy(pq.invert().multiply(q.multiply(wq))); b.updateMatrixWorld(true);
  }

  // Two-bone IK. Each goal: { limb: 'arm.L'|'leg.R'|..., at: bone, f, off: [x,y,z] } places the wrist/ankle at a point
  // on another bone, or { limb, floor: bone, off: [dx, dz] } puts it on the floor beside a bone. pole: optional bend direction.
  solveIK(goals, ex, goals2, f = 0) { // goals2: the next key's goals, blended in by f
    const V = () => new THREE.Vector3(), P = (n, t) => (t ? this.tails[n] : this.byName[n]).getWorldPosition(V());
    const ends = new Set(goals.map(g => g.limb[0] === 'a' ? 'wrist.' + g.limb.slice(-1) : 'foot.' + g.limb.slice(-1)));
    let low = Infinity;
    for (const [n, off] of ex.contacts || [['foot.R', 0.75], ['foot.L', 0.75]]) if (!ends.has(n)) low = Math.min(low, P(n).y - off);
    for (const g of goals) {
      const s = g.limb.slice(-1), arm = g.limb[0] === 'a';
      const B = arm ? ['upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02'] : ['upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02'];
      const [u1, u2, l1, l2] = B.map(b => b + '.' + s);
      const tgt = g => { if (g.floor) { const q = P(g.floor); return new THREE.Vector3(q.x + (g.off?.[0] || 0), (low === Infinity ? q.y : low) + (arm ? 0.25 : 0.75), q.z + (g.off?.[1] || 0)); }
        return this.pt(g.at, g.f ?? 0).add(new THREE.Vector3(...(g.off || [0, 0, 0]))); };
      const g2 = goals2 && goals2 !== goals && goals2.find(h => h.limb === g.limb), T = tgt(g);
      if (g2 && f) T.lerp(tgt(g2), f);
      const S = P(u1), M = P(l1), E = P(l2, 1), a = M.distanceTo(S), b = E.distanceTo(M);
      const d = T.clone().sub(S), dl = Math.min(a + b - 1e-3, Math.max(Math.abs(a - b) + 1e-3, d.length())), u = d.normalize();
      const x = (a * a - b * b + dl * dl) / (2 * dl), r = Math.sqrt(Math.max(0, a * a - x * x));
      const pole = g.pole ? new THREE.Vector3(...g.pole) : M.clone().sub(S); if (g2?.pole && g.pole && f) pole.lerp(new THREE.Vector3(...g2.pole), f);
      const pp = pole.sub(u.clone().multiplyScalar(pole.dot(u))); if (pp.lengthSq() < 1e-6) pp.set(0, 1, 0); pp.normalize();
      const K = S.clone().addScaledVector(u, x).addScaledVector(pp, r), dU = K.clone().sub(S).normalize(), dL = S.clone().addScaledVector(u, dl).sub(K).normalize();
      for (const n of [u1, u2]) this.aim(n, dU.toArray());
      for (const n of [l1, l2]) this.aim(n, dL.toArray());
      if (g.foot) this.aim('foot.' + s, g.foot);
    }
  }

  // simplified hand: fingers straight and closed, thumb along the index finger (fewer odd shapes)
  mitten(side) {
    const W = n => this.byName[n + '.' + side].getWorldPosition(new THREE.Vector3());
    const h = W('finger3-1').sub(W('wrist')).normalize();
    for (const f of [2, 3, 4, 5]) for (const k of [1, 2, 3]) if (this.byName[`finger${f}-${k}.${side}`]) this.aim(`finger${f}-${k}.${side}`, h.toArray());
    const lat = W('finger2-1').sub(W('finger5-1')).normalize();
    const t = h.clone().multiplyScalar(0.8).add(lat.multiplyScalar(0.15)).normalize();
    for (const k of [1, 2, 3]) if (this.byName[`finger1-${k}.${side}`]) this.aim(`finger1-${k}.${side}`, t.toArray());
  }

  handFrame(side) { // direction wrist -> middle knuckle, and palm normal (geometry of the MakeHuman hand)
    const W = n => this.byName[n + '.' + side].getWorldPosition(new THREE.Vector3());
    const h = W('finger3-1').sub(W('wrist')).normalize(), lat = W('finger5-1').sub(W('finger2-1')).normalize();
    const p = new THREE.Vector3().crossVectors(h, lat).normalize().multiplyScalar(side === 'L' ? -1 : 1);
    return { h, p: p.sub(h.clone().multiplyScalar(p.dot(h))).normalize() };
  }

  // lay a hand flat: fingers along f, palm facing n (e.g. n = [0,-1,0] for a hand on the floor)
  flat(side, f, n) {
    const { h, p } = this.handFrame(side);
    const N = new THREE.Vector3(...n).normalize(), F = new THREE.Vector3(...f); F.sub(N.clone().multiplyScalar(F.dot(N))).normalize();
    const m1 = new THREE.Matrix4().makeBasis(h, p, new THREE.Vector3().crossVectors(h, p));
    const m2 = new THREE.Matrix4().makeBasis(F, N, new THREE.Vector3().crossVectors(F, N));
    const q = new THREE.Quaternion().setFromRotationMatrix(m2.multiply(m1.transpose()));
    const b = this.byName['wrist.' + side], wq = new THREE.Quaternion(), pq = new THREE.Quaternion();
    b.getWorldQuaternion(wq); b.parent.getWorldQuaternion(pq);
    b.quaternion.copy(pq.invert().multiply(q.multiply(wq))); b.updateMatrixWorld(true);
  }

  // curl the fingers of one hand into a fist (around the knuckle line, towards the palm)
  fist(side) {
    const W = n => this.byName[n + '.' + side].getWorldPosition(new THREE.Vector3());
    const lat = W('finger5-1').sub(W('finger2-1')).normalize();
    const hand = W('finger3-1').sub(W('wrist')).normalize();
    const palm = this.handFrame(side).p, sign = 1;
    const q = new THREE.Quaternion(), wq = new THREE.Quaternion(), pq = new THREE.Quaternion();
    const curl = (n, ang, axis) => {
      const b = this.byName[n]; if (!b) return;
      q.setFromAxisAngle(axis, ang); b.getWorldQuaternion(wq); b.parent.getWorldQuaternion(pq);
      b.quaternion.copy(pq.invert().multiply(q.multiply(wq))); b.updateMatrixWorld(true);
    };
    // rotating about lat moves the finger towards +/- palm; pick the direction that closes the hand
    const ax = lat.clone().multiplyScalar(-sign);
    const test = this.tails['finger3-1.' + side].getWorldPosition(new THREE.Vector3());
    const t0 = test.clone().sub(W('finger3-1')).normalize();
    const probe = t0.clone().applyAxisAngle(ax, 0.5);
    const dir = probe.dot(palm.clone().multiplyScalar(sign)) > t0.dot(palm.clone().multiplyScalar(sign)) ? ax : ax.negate();
    for (const f of [2, 3, 4, 5]) for (const [k, a] of [[1, 1.4], [2, 1.5], [3, 1.1]]) curl(`finger${f}-${k}.${side}`, a, dir);
    for (const [k, a] of [[2, 0.6], [3, 0.6]]) curl(`finger1-${k}.${side}`, a, dir);
  }

  pt(n, f = 0) { // world point along a bone (0 = head, 1 = tail)
    const a = this.byName[n].getWorldPosition(new THREE.Vector3()), b = this.tails[n].getWorldPosition(new THREE.Vector3());
    return a.lerp(b, f);
  }

  buildProps() {
    for (const g of [this.props, this.bands]) while (g.children.length) g.children.pop().traverse(o => o.geometry?.dispose());
    for (const pr of this.ex.props || []) {
      if (pr.type === 'band') for (let k = 0; k < (pr.from?.length || 2); k++) this.bands.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), this.white));
      if (pr.type === 'kettlebell') {
        const g = new THREE.Group(); g.userData = pr;
        const body = new THREE.Mesh(new THREE.SphereGeometry(1.05, 24, 16), this.black); body.scale.y = 0.95;
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.13, 10, 24, Math.PI), this.black); handle.position.y = 0.85;
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 8), this.black), r = l.clone(); l.position.set(0.62, 0.65, 0); r.position.set(-0.62, 0.65, 0);
        g.add(body, handle, l, r); this.props.add(g);
      }
      if (pr.type === 'roller') { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 4.6, 28), this.black); if (pr.axis === 'z') m.rotation.x = Math.PI / 2; else m.rotation.z = Math.PI / 2; m.userData = { ...pr }; this.props.add(m); }
      if (pr.type === 'wall') { const m = new THREE.Mesh(new THREE.BoxGeometry(pr.w || 7, pr.h || 22, 0.4), this.black); m.userData = { ...pr }; this.props.add(m); }
      if (pr.type === 'post') { const m = new THREE.Mesh(new THREE.BoxGeometry(0.45, 22, 1.1), this.black); m.userData = { ...pr }; this.props.add(m); }
      if (pr.type === 'block') { const m = new THREE.Mesh(new THREE.BoxGeometry(...(pr.size || [4.8, 0.45, 1.5])), this.black); m.userData = { ...pr }; this.props.add(m); }
    }
    this.props.traverse(o => { if (o.isMesh) o.material = this.black; });
  }

  updateProps(ph) {
    const up = new THREE.Vector3(0, 1, 0);
    let bi = 0;
    for (const pr of this.ex.props || []) {
      if (pr.type === 'band') {
        const end = this.pt(pr.to, pr.toF ?? 0.8);
        for (const n of pr.from) {
          const m = this.bands.children[bi++], a = this.pt(n, 1), d = end.clone().sub(a);
          m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(up, d.normalize());
        }
      }
    }
    for (const m of this.props.children) {
      const pr = m.userData;
      if (pr.type === 'kettlebell') {
        const a = this.pt(pr.hands[0], 1), b = this.pt(pr.hands[1], 1);
        m.position.copy(a.add(b).multiplyScalar(0.5)).add(new THREE.Vector3(...(pr.offset || [0, -0.9, 0.2])));
      }
      if ((pr.type === 'roller' || pr.type === 'post' || pr.type === 'wall') && m.userData.fixed) m.position.copy(m.userData.fixed);
      else if (pr.type === 'roller') {
        const s = 0.5 - 0.5 * Math.cos(ph * 2 * Math.PI), f = pr.along ? pr.along[0] + (pr.along[1] - pr.along[0]) * s : pr.f;
        m.position.copy(this.pt(pr.bone, f)).add(new THREE.Vector3(0, -(pr.gap ?? 1.4), 0));
      }
      if (pr.type === 'block' && m.userData.fixed) m.position.copy(m.userData.fixed);
      else if (pr.type === 'block' && pr.heels) {
        const a = this.pt(pr.heels[0], 0), b = this.pt(pr.heels[1], 0);
        m.position.copy(a.add(b).multiplyScalar(0.5)).add(new THREE.Vector3(0, -(pr.gap ?? 0.75), pr.dz ?? -0.2));
      }
    }
    this.props.updateMatrixWorld(true); this.bands.updateMatrixWorld(true);
  }

  frame() { // frame the camera on the exercise's range of motion
    const box = new THREE.Box3();
    for (const ph of [0, 0.25, 0.5]) { this.pose(ph); box.union(new THREE.Box3().setFromObject(this.mesh, true)); if (this.props.children.length) box.union(new THREE.Box3().setFromObject(this.props)); }
    const c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    const yaw = deg(this.ex.yaw ?? 70), fov = deg(this.cam.fov);
    const needH = sz.y * 1.04, needW = Math.max(sz.z, sz.x) * 1.04;
    const dist = Math.max(needH / 2 / Math.tan(fov / 2), needW / 2 / (Math.tan(fov / 2) * this.cam.aspect)) + Math.max(sz.x, sz.z) / 4;
    if (this.ex.pitch) { // look down from above at this angle (degrees), framing the floor-plan footprint
      const pt = deg(this.ex.pitch), ext = Math.max(sz.x, sz.z, sz.y) * 1.08;
      const dd = Math.max(ext / 2 / Math.tan(fov / 2), ext / 2 / (Math.tan(fov / 2) * this.cam.aspect)) + sz.y / 2;
      this.cam.position.set(c.x + Math.sin(yaw) * Math.cos(pt) * dd, c.y + Math.sin(pt) * dd, c.z + Math.cos(yaw) * Math.cos(pt) * dd); this.cam.lookAt(c); return;
    }
    const up = this.ex.camUp ?? 1; this.cam.position.set(c.x + Math.sin(yaw) * dist, c.y + up, c.z + Math.cos(yaw) * dist); this.cam.lookAt(c);
  }

  // Colour the stretched muscle: target = [{ b: [bone names], f: [x,y,z] facing in rest pose }]
  setHighlight(target) {
    const B = (target || []).map(t => ({ ids: new Set(t.b.map(n => this.boneIdx[n])), f: t.f }));
    for (const geo of [this.mesh.geometry, this.lines.geometry]) {
      const si = geo.attributes.skinIndex.array, sw = geo.attributes.skinWeight.array, nr = geo.attributes.normal.array, col = geo.attributes.color.array, line = geo !== this.mesh.geometry;
      for (let v = 0; v < col.length / 3; v++) {
        let h = 0;
        for (const t of B) {
          let w = 0; for (let k = 0; k < 4; k++) if (t.ids.has(si[v * 4 + k])) w += sw[v * 4 + k];
          if (t.f) { const dp = nr[v * 3] * t.f[0] + nr[v * 3 + 1] * t.f[1] + nr[v * 3 + 2] * t.f[2]; w *= Math.min(1, Math.max(0, (dp + 0.3) / 0.5)); }
          h = Math.max(h, w);
        }
        h = Math.min(1, Math.max(0, (h - 0.15) / 0.35));
        col[v * 3] = line ? 1 : 0; col[v * 3 + 1] = h; col[v * 3 + 2] = 0;
      }
      geo.attributes.color.needsUpdate = true;
    }
  }

  async setExercise(ex) {
    await this.ready;
    this.setHighlight(ex.target);
    this.ex = ex; this.t = 0; this.z0 = undefined; this.lift = 0; this.buildProps();
    // a roller that stays put while the body rolls over it: place it under the bone once
    for (const m of this.props.children) if (m.userData.type === 'roller' && m.userData.fixAt !== undefined) {
      this.pose(m.userData.fixAt); m.userData.fixed = this.pt(m.userData.bone, m.userData.f).add(new THREE.Vector3(0, -m.userData.gap, 0));
    }
    for (const m of this.props.children) if (m.userData.type === 'post' || m.userData.type === 'wall') {
      this.pose(0); const p = this.pt(m.userData.bone, m.userData.f); m.userData.fixed = new THREE.Vector3(p.x + (m.userData.dx || 0), (m.userData.h || 22) / 2, p.z + (m.userData.dz || 0));
    }
    this.lift = 0; // autoGround: lift the body if any part sinks below the floor
    if (ex.autoGround) { let m = 0; for (const ph of [0, 0.25, 0.5, 0.75]) { this.pose(ph); m = Math.min(m, new THREE.Box3().setFromObject(this.mesh, true).min.y); } this.lift = m < -0.1 ? -m : 0; }
    this.lift += ex.raise || 0; // stand on a block: lift the body above the floor
    for (const m of this.props.children) if (m.userData.type === 'block' && m.userData.under) {
      this.pose(m.userData.fixAt || 0); const u = m.userData.under.map(n => this.pt(n, m.userData.f ?? 0)), c = u.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / u.length);
      const h = Math.max(0.5, c.y - (m.userData.gap ?? 0.4)), [w, , d] = m.userData.size || [3, 0, 1.6];
      m.geometry.dispose(); m.geometry = new THREE.BoxGeometry(w, h, d); m.userData.fixed = new THREE.Vector3(c.x + (m.userData.dx || 0), h / 2, c.z + (m.userData.dz || 0));
    }
    this.frame(); this.draw();
  }

  get rep() { return this.ex ? this.t / (this.ex.period || 4) * (this.ex.perCycle || 1) : 0; }

  draw() {
    const { r, scene, cam } = this;
    this.pose((this.t / (this.ex.period || 4)) % 1);
    r.setClearColor(0, 0);
    this.lines.visible = false; this.bands.visible = false; scene.overrideMaterial = this.nMat;
    r.setRenderTarget(this.rtN); r.clear(); r.render(scene, cam);
    scene.overrideMaterial = null; this.lines.visible = true; this.bands.visible = true;
    r.setRenderTarget(this.rtM); r.setClearColor(0, 1); r.clear(); r.render(scene, cam);
    r.setRenderTarget(null); r.setClearColor(0x0F1B33, 1); r.render(this.s2, this.oc);
  }
}
