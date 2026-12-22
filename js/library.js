// Exercises tab: overview (search, filters, favourites, body areas), area list, filter sheet,
// and the exercise detail page with a duration wheel and "Try it".
import { EXERCISES } from './exercises.js';
import { FigureView } from './figure.js';
import { startWorkout } from './player.js';

const L = {
  de: {
    title: 'Übungen', search: 'Übung suchen', fav: 'Favoriten', areas: 'Körperbereiche', all: 'Alle Übungen', results: 'Treffer',
    n: c => `${c} ${c === 1 ? 'Übung' : 'Übungen'}`, of: (a, b) => `${a} von ${b}`, show: c => `${c} ${c === 1 ? 'Übung' : 'Übungen'} anzeigen`,
    soon: 'Bald', reset: 'Zurücksetzen', none: 'Keine Übung passt zu deiner Auswahl.', allOpt: 'Alle', dur: 'Dauer', perSide: 'pro Seite', total: 'gesamt', tryIt: 'Ausprobieren',
    noEquip: 'Ohne Hilfsmittel', comingSoon: 'Kommt bald',
    f: { equip: 'Hilfsmittel', art: 'Art', pos: 'Position', level: 'Stufe' },
    v: {
      area: { hip: 'Hüfte', hamstrings: 'Beinbeuger', thigh: 'Oberschenkel', calf: 'Waden & Füße', back: 'Rücken', shoulder: 'Schultern', neck: 'Nacken', chest: 'Brust', arms: 'Arme & Handgelenke', full: 'Ganzkörper' },
      equip: { none: 'Ohne', band: 'Band', roller: 'Faszienrolle', kettlebell: 'Kettlebell', block: 'Block' },
      art: { static: 'Statisch', dynamic: 'Dynamisch' },
      pos: { stand: 'Stehen', sit: 'Sitzen', lie: 'Liegen', kneel: 'Knien' },
      level: { easy: 'Leicht', medium: 'Mittel', hard: 'Schwer' }
    },
    hintArt: { static: 'Position halten', dynamic: 'In Bewegung, auch Ausrollen' }
  },
  en: {
    title: 'Exercises', search: 'Search exercises', fav: 'Favourites', areas: 'Body areas', all: 'All exercises', results: 'Results',
    n: c => `${c} ${c === 1 ? 'exercise' : 'exercises'}`, of: (a, b) => `${a} of ${b}`, show: c => `Show ${c} ${c === 1 ? 'exercise' : 'exercises'}`,
    soon: 'Soon', reset: 'Reset', none: 'No exercise matches your selection.', allOpt: 'All', dur: 'Duration', perSide: 'per side', total: 'total', tryIt: 'Try it',
    noEquip: 'No equipment', comingSoon: 'Coming soon',
    f: { equip: 'Equipment', art: 'Type', pos: 'Position', level: 'Level' },
    v: {
      area: { hip: 'Hips', hamstrings: 'Hamstrings', thigh: 'Thighs', calf: 'Calves & feet', back: 'Back', shoulder: 'Shoulders', neck: 'Neck', chest: 'Chest', arms: 'Arms & wrists', full: 'Full body' },
      equip: { none: 'None', band: 'Band', roller: 'Foam roller', kettlebell: 'Kettlebell', block: 'Block' },
      art: { static: 'Static', dynamic: 'Dynamic' },
      pos: { stand: 'Standing', sit: 'Sitting', lie: 'Lying', kneel: 'Kneeling' },
      level: { easy: 'Easy', medium: 'Medium', hard: 'Hard' }
    },
    hintArt: { static: 'Hold the position', dynamic: 'Keep moving, incl. foam rolling' }
  }
};
const AREAS = ['hip', 'hamstrings', 'thigh', 'calf', 'back', 'shoulder', 'neck', 'chest', 'arms', 'full'];
const FILTERS = ['equip', 'art', 'pos', 'level'];
const ICON = {
  equip: '<path d="M4 12h16M7 8v8M17 8v8"/>', art: '<path d="M5 18c4-12 10-12 14 0"/>',
  pos: '<circle cx="12" cy="6" r="2.2"/><path d="M12 9v6l-3 5M12 15l3 5M8 12h8"/>', level: '<path d="M6 18v-4M12 18v-8M18 18V6"/>'
};
const SVG = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const HEART = '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>';
const heart = on => on ? `<svg viewBox="0 0 24 24" fill="currentColor">${HEART}</svg>` : SVG(HEART);
const DOWN = SVG('<path d="M7 10l5 5 5-5"/>');

const $ = id => document.getElementById(id);
const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'de');
const t = () => L[lang()];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

const LIST = Object.entries(EXERCISES).map(([id, e]) => ({ id, ...e }));
const st = { area: null, q: '', f: {} };
let favs = new Set(store.get('mob-fav', []));
let sheetKey = null, sheetVal = null;

const hasFilters = () => FILTERS.some(k => st.f[k]);
function matches(e, { area = st.area, q = st.q, f = st.f } = {}) {
  if (area && !e.areas.includes(area)) return false;
  for (const k of FILTERS) if (f[k] && e[k] !== f[k]) return false;
  if (q) { const s = q.toLowerCase(); if (!(e.name.de + ' ' + e.name.en).toLowerCase().includes(s)) return false; }
  return true;
}
const name = e => e.name[lang()];
const meta = e => `${t().v.art[e.art]} · ${e.equip === 'none' ? t().noEquip : t().v.equip[e.equip]}`;

function card(e) {
  const on = favs.has(e.id);
  return `<div class="ex-card" data-ex="${e.id}">
    <div class="ex-th" style="background-image:url(figure/thumbs/${e.id}.png)"></div>
    <button class="ex-heart${on ? ' on' : ''}" data-fav="${e.id}" aria-label="${t().fav}" aria-pressed="${on}">${heart(on)}</button>
    <b>${esc(name(e))}</b><span>${meta(e)}</span></div>`;
}
function grid(items) {
  return items.length ? `<div class="ex-grid">${items.map(card).join('')}</div>` : `<p class="ex-empty">${t().none}</p>`;
}

export function renderLib() {
  const root = $('lib'); if (!root) return;
  const T = t();
  if (st.area) {
    const inArea = LIST.filter(e => e.areas.includes(st.area)), shown = inArea.filter(e => matches(e));
    root.innerHTML = `<div class="ex-bar"><button class="ex-back" data-act="home" aria-label="Zurück">${SVG('<path d="M15 5l-7 7 7 7"/>')}</button></div>
      <div class="ex-hd"><h1>${T.v.area[st.area]}</h1><span class="kick">${hasFilters() ? T.of(shown.length, inArea.length) : T.n(inArea.length)}</span></div>
      <div class="ex-fchips">${FILTERS.map(k => `<button class="ex-fchip${st.f[k] ? ' on' : ''}" data-filter="${k}">${st.f[k] ? T.v[k][st.f[k]] : T.f[k]}${DOWN}</button>`).join('')}</div>
      ${grid(shown)}`;
    return;
  }
  const searching = st.q || hasFilters(), q = $('ex-q');
  const keepFocus = q && document.activeElement === q;
  let html = `<div class="ex-hd"><h1>${T.title}</h1></div>
    <label class="ex-search">${SVG('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>')}<input id="ex-q" type="search" placeholder="${T.search}" value="${esc(st.q)}" autocomplete="off"></label>
    <div class="ex-fbtns">${FILTERS.map(k => `<button class="ex-fbtn${st.f[k] ? ' on' : ''}" data-filter="${k}">${SVG(ICON[k])}<span>${st.f[k] ? T.v[k][st.f[k]] : T.f[k]}</span></button>`).join('')}</div>`;
  if (searching) {
    const shown = LIST.filter(e => matches(e));
    html += `<div class="ex-sub"><span class="kick">${T.results} · ${shown.length}</span><button class="ex-reset" data-act="reset">${T.reset}</button></div>${grid(shown)}`;
  } else {
    const fl = LIST.filter(e => favs.has(e.id));
    if (fl.length) html += `<div class="ex-sub"><span class="kick">${T.fav}</span><span class="ex-count">${fl.length}</span></div>
      <div class="ex-favs">${fl.map(e => `<button class="ex-fav" data-ex="${e.id}"><i style="background-image:url(figure/thumbs/${e.id}.png)"></i><b>${esc(name(e))}</b></button>`).join('')}</div>`;
    html += `<div class="ex-sub"><span class="kick">${T.areas}</span></div><div class="ex-areas">${AREAS.map(a => {
      const items = LIST.filter(e => e.areas.includes(a)), pic = items.find(e => e.areas[0] === a) || items[0];
      return `<button class="ex-area${items.length ? '' : ' empty'}" data-area="${a}">${pic ? `<i style="background-image:url(figure/thumbs/${pic.id}.png)"></i>` : ''}<b>${T.v.area[a]}</b><span>${items.length ? T.n(items.length) : T.soon}</span></button>`;
    }).join('')}</div>`;
  }
  root.innerHTML = html;
  if (keepFocus) { const n = $('ex-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
}

// ---------- filter sheet ----------
function openSheet(k) {
  sheetKey = k; sheetVal = st.f[k] || null;
  $('ex-sheet').hidden = false; requestAnimationFrame(() => $('ex-sheet').classList.add('on'));
  renderSheet();
}
function renderSheet() {
  const T = t(), k = sheetKey, opts = [[null, T.allOpt], ...Object.entries(T.v[k])];
  const count = LIST.filter(e => matches(e, { f: { ...st.f, [k]: sheetVal } })).length;
  $('ex-sheet-body').innerHTML = `<div class="kick">${T.f[k]}</div>${opts.map(([v, n]) => `<button class="ex-opt" data-opt="${v ?? ''}" aria-pressed="${sheetVal === v}"><span><b>${n}</b>${k === 'art' && v ? `<small>${T.hintArt[v]}</small>` : ''}</span><i></i></button>`).join('')}
    <button class="ex-apply" data-act="apply">${T.show(count)}</button>`;
}
function closeSheet() { const s = $('ex-sheet'); s.classList.remove('on'); setTimeout(() => { s.hidden = true; }, 220); }

// ---------- detail page ----------
let fig, cur, wheelIdx = 0;
const STEPS = Array.from({ length: 20 }, (_, k) => (k + 1) * 15); // 0:15 … 5:00
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const durs = store.get('mob-dur', {});

function openDetail(id) {
  const e = LIST.find(x => x.id === id); if (!e) return; cur = e;
  const T = t(), d = $('ex-detail');
  d.hidden = false; document.body.style.overflow = 'hidden';
  $('exd-lbl').textContent = [T.v.area[e.areas[0]], T.v.art[e.art], T.v.pos[e.pos]].join(' · ');
  $('exd-name').textContent = name(e);
  $('exd-cue').textContent = e.cue[lang()];
  $('exd-dur').textContent = T.dur; $('exd-per').textContent = e.sided ? T.perSide : T.total;
  $('exd-try').innerHTML = `${T.tryIt}<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;
  $('exd-add').setAttribute('aria-label', lang() === 'en' ? 'Add to routine' : 'Zu Routine hinzufügen');
  setDetailFav();
  const secs = durs[id] || e.secs || 45;
  wheelIdx = Math.max(0, STEPS.findIndex(s => s >= secs));
  const w = $('exd-wheel');
  w.innerHTML = STEPS.map(s => `<div>${fmt(s)}</div>`).join('');
  requestAnimationFrame(() => { w.scrollTop = wheelIdx * 40; paintWheel(); });
  fig ||= new FigureView($('exd-stage'));
  fig.setExercise(e).then(() => { if (cur === e) fig.playing = true; });
}
function setDetailFav() {
  const b = $('exd-fav'), on = favs.has(cur.id);
  b.innerHTML = heart(on); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
}
function closeDetail() {
  $('ex-detail').hidden = true; document.body.style.overflow = ''; if (fig) fig.playing = false; cur = null;
}
function paintWheel() {
  const w = $('exd-wheel'), c = w.scrollTop / 40;
  [...w.children].forEach((el, i) => {
    const d = Math.min(2.5, Math.abs(i - c));
    el.style.opacity = String(Math.max(0.12, 1 - d * 0.42));
    el.style.transform = `scale(${1 - Math.min(1, d) * 0.32 - Math.max(0, d - 1) * 0.12})`;
  });
}
function wheelEnd() {
  const w = $('exd-wheel'); wheelIdx = Math.max(0, Math.min(STEPS.length - 1, Math.round(w.scrollTop / 40)));
  if (cur) { durs[cur.id] = STEPS[wheelIdx]; store.set('mob-dur', durs); }
}

function toggleFav(id) {
  favs.has(id) ? favs.delete(id) : favs.add(id); store.set('mob-fav', [...favs]);
  renderLib(); if (cur && cur.id === id) setDetailFav();
}

// ---------- events ----------
document.addEventListener('click', ev => {
  const x = ev.target;
  if (x.closest('#lib')) {
    const fv = x.closest('[data-fav]'); if (fv) { ev.stopPropagation(); return toggleFav(fv.dataset.fav); }
    const a = x.closest('[data-area]');
    if (a) { if (a.classList.contains('empty')) return window.toast?.(t().comingSoon); st.area = a.dataset.area; st.q = ''; renderLib(); return scrollTo(0, 0); }
    const f = x.closest('[data-filter]'); if (f) return openSheet(f.dataset.filter);
    const ex = x.closest('[data-ex]'); if (ex) return openDetail(ex.dataset.ex);
    const act = x.closest('[data-act]')?.dataset.act;
    if (act === 'home') { st.area = null; st.f = {}; renderLib(); return scrollTo(0, 0); }
    if (act === 'reset') { st.q = ''; st.f = {}; return renderLib(); }
  }
  if (x.closest('#ex-sheet')) {
    const o = x.closest('[data-opt]'); if (o) { sheetVal = o.dataset.opt || null; return renderSheet(); }
    if (x.closest('[data-act=apply]')) { st.f[sheetKey] = sheetVal; closeSheet(); return renderLib(); }
    if (x.id === 'ex-sheet') return closeSheet();
  }
});
document.addEventListener('input', ev => { if (ev.target.id === 'ex-q') { st.q = ev.target.value.trim(); renderLib(); } });
$('exd-back').onclick = closeDetail;
$('exd-fav').onclick = () => cur && toggleFav(cur.id);
let wt;
$('exd-wheel').addEventListener('scroll', () => { paintWheel(); clearTimeout(wt); wt = setTimeout(wheelEnd, 120); }, { passive: true });
$('exd-try').onclick = () => {
  if (!cur) return; wheelEnd();
  const secs = STEPS[wheelIdx], e = cur;
  const steps = e.sided ? [{ id: e.id, side: e.side || 'L', mode: 'time', secs }, { id: e.id, side: e.side === 'R' ? 'L' : 'R', mode: 'time', secs }]
    : [{ id: e.id, mode: 'time', secs }];
  if (fig) fig.playing = false;
  startWorkout({ name: name(e), rest: 15, steps }).then(() => {});
};
$('exd-add').onclick = () => { if (!cur) return; wheelEnd(); window.openAddToRoutine?.({ id: cur.id, secs: STEPS[wheelIdx] }); };
// resume the detail animation when the player closes
new MutationObserver(() => { if ($('player').hidden && cur && fig) fig.playing = true; }).observe($('player'), { attributes: true, attributeFilter: ['hidden'] });

window.renderLib = () => { renderLib(); if (!$('ex-sheet').hidden) renderSheet(); if (cur) openDetail(cur.id); };
renderLib();
