// Own routines: home tiles, routine screen (view + edit), exercise picker, duration sheet, "add to routine" sheet.
// Stored in localStorage 'mob-routines': { list: Routine[] }. New users start with no routine.
// Routine = { id, name, rest, items: [{ id, mode: 'time'|'reps', secs, reps, sides: 'both'|'L'|'R' }] }
import { EXERCISES } from './exercises.js';
import { ROUTINES, minutes } from './routines.js';
import { startWorkout } from './player.js';

const L = {
  de: { ex: 'Übungen', ex1: 'Übung', min: 'Min', pause: 'Pause', mine: 'Meine Routine', routine: 'Routine', start: 'Starten', firstH: 'Deine erste Routine', firstS: 'Stell dir deine Übungen zusammen. Dauer und Reihenfolge bestimmst du.', createR: 'Routine erstellen', edit: 'Routine bearbeiten',
    nameL: 'Name', newName: 'Neue Routine', add: 'Übung hinzufügen', restL: 'Pause zwischen Übungen', save: 'Speichern', del: 'Routine löschen',
    reset: 'Daily zurücksetzen', delQ: n => `„${n}“ wirklich löschen?`, resetQ: 'Daily auf die ursprünglichen Übungen zurücksetzen?',
    both: 'beide Seiten · pro Seite', onlyL: 'nur links', onlyR: 'nur rechts', art: { static: 'Statisch', dynamic: 'Dynamisch' },
    pickT: 'Übungen hinzufügen', search: 'Übung suchen', all: 'Alle', addN: n => n ? `${n} ${n === 1 ? 'Übung' : 'Übungen'} hinzufügen` : 'Übungen auswählen',
    howLong: e => e.sided ? 'Wie lange pro Seite?' : 'Wie lange?', time: 'Zeit', reps: 'Wiederholungen', bothS: 'Beide Seiten', left: 'Nur links', right: 'Nur rechts', done: 'Fertig',
    toR: 'Zu Routine hinzufügen', addB: 'Hinzufügen', added: n => `Zu ${n} hinzugefügt`, saved: 'Gespeichert', needEx: 'Füg mindestens eine Übung hinzu',
    perSide: 'pro Seite', bothShort: 'beide Seiten', empty: 'Noch keine Übungen. Tipp auf „Übung hinzufügen“.', remove: 'Entfernen', move: 'Verschieben', back: 'Zurück',
    area: { hip: 'Hüfte', hamstrings: 'Beinbeuger', thigh: 'Oberschenkel', calf: 'Waden & Füße', back: 'Rücken', shoulder: 'Schultern', neck: 'Nacken', chest: 'Brust', arms: 'Arme & Handgelenke', full: 'Ganzkörper' } },
  en: { ex: 'exercises', ex1: 'exercise', min: 'min', pause: 'rest', mine: 'My routine', routine: 'Routine', start: 'Start', firstH: 'Your first routine', firstS: 'Put together your exercises. You choose length and order.', createR: 'Create routine', edit: 'Edit routine',
    nameL: 'Name', newName: 'New routine', add: 'Add exercise', restL: 'Rest between exercises', save: 'Save', del: 'Delete routine',
    reset: 'Reset Daily', delQ: n => `Delete “${n}”?`, resetQ: 'Reset Daily to its original exercises?',
    both: 'both sides · per side', onlyL: 'left only', onlyR: 'right only', art: { static: 'Static', dynamic: 'Dynamic' },
    pickT: 'Add exercises', search: 'Search exercises', all: 'All', addN: n => n ? `Add ${n} ${n === 1 ? 'exercise' : 'exercises'}` : 'Select exercises',
    howLong: e => e.sided ? 'How long per side?' : 'How long?', time: 'Time', reps: 'Reps', bothS: 'Both sides', left: 'Left only', right: 'Right only', done: 'Done',
    toR: 'Add to routine', addB: 'Add', added: n => `Added to ${n}`, saved: 'Saved', needEx: 'Add at least one exercise',
    perSide: 'per side', bothShort: 'both sides', empty: 'No exercises yet. Tap “Add exercise”.', remove: 'Remove', move: 'Move', back: 'Back',
    area: { hip: 'Hips', hamstrings: 'Hamstrings', thigh: 'Thighs', calf: 'Calves & feet', back: 'Back', shoulder: 'Shoulders', neck: 'Neck', chest: 'Chest', arms: 'Arms & wrists', full: 'Full body' } }
};
const AREAS = ['hip', 'hamstrings', 'thigh', 'calf', 'back', 'shoulder', 'neck', 'chest', 'arms', 'full'];
const $ = id => document.getElementById(id);
const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'de');
const t = () => L[lang()];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SVG = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I = {
  back: SVG('<path d="M15 5l-7 7 7 7"/>'), pen: SVG('<path d="M4 20h4L19 9l-4-4L4 16v4z"/>'), plus: SVG('<path d="M12 5v14M5 12h14"/>'),
  x: SVG('<path d="M6 6l12 12M18 6L6 18"/>'), hdl: SVG('<path d="M5 9h14M5 15h14"/>'), chk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  search: SVG('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>')
};
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const SECS = Array.from({ length: 20 }, (_, k) => (k + 1) * 15); // 0:15 … 5:00
const REPS = Array.from({ length: 30 }, (_, k) => k + 1);

// ---------- data ----------
const load = () => { try { return JSON.parse(localStorage.getItem('mob-routines')) || {}; } catch (e) { return {}; } };
let data = load(); data.list ||= [];
const persist = () => { try { localStorage.setItem('mob-routines', JSON.stringify(data)); } catch (e) {} };

// Turn the built-in Daily steps into items: an L step followed by the R step of the same exercise becomes one "both sides" item.
function itemsFromSteps(steps) {
  const out = [];
  for (let k = 0; k < steps.length; k++) {
    const s = steps[k], n = steps[k + 1];
    const it = { id: s.id, mode: s.mode, secs: s.secs || 45, reps: s.reps || 10, sides: s.side || 'both' };
    if (s.side && n && n.id === s.id && n.side && n.side !== s.side && n.mode === s.mode) { it.sides = 'both'; k++; }
    out.push(it);
  }
  return out;
}
const defaultDaily = () => ({ id: 'daily', name: 'Daily', rest: ROUTINES.daily.rest, items: itemsFromSteps(ROUTINES.daily.steps) });
// One-time move: "Daily" used to be built in. For people who already used the app it becomes a normal routine of their own.
(function migrate() {
  if (data.daily) { data.list = [{ ...data.daily, id: 'daily', name: 'Daily' }, ...data.list.filter(r => r.id !== 'daily')]; delete data.daily; persist(); }
  else if (!localStorage.getItem('mob-mig1') && !data.list.some(r => r.id === 'daily')
    && ['mob-log', 'mob-fav', 'mob-dur', 'mob-sel', 'mob-sound', 'mob-lang', 'music', 'mob-routines'].some(k => localStorage.getItem(k) != null)) { data.list.unshift(defaultDaily()); persist(); }
  try { localStorage.setItem('mob-mig1', '1'); } catch (e) {}
})();
const all = () => data.list;
const byId = id => all().find(r => r.id === id);

function steps(r) {
  const out = [];
  for (const it of r.items) {
    const e = EXERCISES[it.id]; if (!e) continue;
    const base = it.mode === 'reps' ? { id: it.id, mode: 'reps', reps: it.reps } : { id: it.id, mode: 'time', secs: it.secs };
    if (!e.sided) out.push(base);
    else if (it.sides === 'L' || it.sides === 'R') out.push({ ...base, side: it.sides });
    else { const first = e.side === 'R' ? 'R' : 'L'; out.push({ ...base, side: first }, { ...base, side: first === 'L' ? 'R' : 'L' }); }
  }
  return out;
}
const workout = r => ({ name: r.name, rest: r.rest, steps: steps(r) });
const mins = r => { const s = steps(r); return s.length ? Math.max(1, minutes({ steps: s, rest: r.rest })) : 0; };
const countTxt = r => { const n = new Set(r.items.map(it => it.id)).size; return `${n} ${n === 1 ? t().ex1 : t().ex}`; };
const metaTxt = r => `${countTxt(r)} · ${mins(r)} ${t().min}`;
const thumb = r => r.items[0] ? `figure/thumbs/${r.items[0].id}.png` : '';
function save(r) {
  const clean = { id: r.id, name: r.name, rest: r.rest, items: r.items.map(it => ({ ...it })) };
  { const k = data.list.findIndex(x => x.id === r.id); k < 0 ? data.list.push(clean) : (data.list[k] = clean); }
  persist(); renderHome();
}
const exName = id => EXERCISES[id]?.name[lang()] || id;
function itemSub(it) {
  const e = EXERCISES[it.id], T = t();
  if (!e?.sided) return T.art[e?.art] || '';
  return it.sides === 'L' ? T.onlyL : it.sides === 'R' ? T.onlyR : T.both;
}
const itemDur = it => it.mode === 'reps' ? `${it.reps}×` : fmt(it.secs);

// ---------- home ----------
let sel = localStorage.getItem('mob-sel') || '';
const selR = () => byId(sel) || data.list[0] || null;
function renderHome() {
  const T = t();
  const tiles = document.querySelector('#v-home .tiles'); if (!tiles) return;
  const r = selR(); sel = r ? r.id : '';
  const hero = document.querySelector('#v-home .hero');
  hero.classList.toggle('empty', !r);
  $('hero-name').textContent = r ? r.name : T.firstH;
  $('daily-sub').textContent = r ? ([...new Set(r.items.map(it => it.id))].map(exName).join(' · ') || T.empty) : T.firstS;
  $('daily-meta').textContent = r ? metaTxt(r) : '';
  hero.querySelector('.fig').style.backgroundImage = `url(${r && r.items[0] ? thumb(r) : 'figure/hero.png'})`;
  $('rg-edit').setAttribute('aria-label', T.edit);
  const sb = $('start-daily');
  sb.querySelector('span').textContent = r ? T.start : T.createR;
  sb.disabled = !!r && !r.items.length;
  const tile = x => `<button class="tile${x.id === sel ? ' on' : ''}" data-rt="${x.id}"><i class="th" style="${x.items[0] ? `background-image:url(${thumb(x)});` : ''}background-size:88%"></i><div><b>${esc(x.name)}</b><span>${countTxt(x)}</span></div></button>`;
  const list = all();
  tiles.classList.toggle('strip', list.length + 1 > 4);
  tiles.innerHTML = list.map(tile).join('') + `<button class="tile add" data-rt-new><i class="pl">${I.plus}</i><div><b>${T.newName}</b></div></button>`;
}

// ---------- routine screen ----------
let cur = null, draft = null, editing = false, direct = false;
const rt = () => $('rt');
function openRoutine(id, edit = false) {
  cur = id; direct = !!(edit && id); const r = id ? byId(id) : { id: 'r' + Date.now().toString(36), name: '', rest: 15, items: [], fresh: true };
  if (!r) return;
  editing = edit || !id; draft = editing ? JSON.parse(JSON.stringify(r)) : null; if (!id) cur = r.id;
  rt().hidden = false; document.body.style.overflow = 'hidden'; rt().scrollTop = 0;
  renderRoutine(r);
}
function closeRoutine() { rt().hidden = true; document.body.style.overflow = ''; cur = null; draft = null; editing = false; }
function renderRoutine(r = editing ? draft : byId(cur)) {
  if (!r) return closeRoutine();
  const T = t();
  if (!editing) {
    $('rt-body').innerHTML = `<div class="rt-top"><button class="rt-ib" data-a="close" aria-label="${T.back}">${I.back}</button><span></span><button class="rt-ib" data-a="edit" aria-label="${T.edit}">${I.pen}</button></div>
      <span class="kick">${T.mine}</span><h1 class="rt-h">${esc(r.name)}</h1>
      <p class="rt-meta">${metaTxt(r)} · ${r.rest} s ${T.pause}</p>
      <div class="rt-list">${r.items.length ? r.items.map((it, k) => row(it, k, false)).join('') : `<p class="rt-empty">${T.empty}</p>`}</div>
      <div class="rt-bot"><button class="play rt-cta" data-a="start"${r.items.length ? '' : ' disabled'}><span>${T.start}</span>${I.arrow}</button></div>`;
    return;
  }
  $('rt-body').innerHTML = `<div class="rt-top"><button class="rt-ib" data-a="cancel" aria-label="${T.back}">${I.back}</button><span class="rt-tl">${T.edit}</span><span class="rt-ib"></span></div>
    <label class="rt-name"><span class="kick">${T.nameL}</span><input id="rt-name" maxlength="28" value="${esc(r.name)}" placeholder="${T.newName}" autocomplete="off"></label>
    <div class="rt-list" id="rt-list">${r.items.map((it, k) => row(it, k, true)).join('')}
      <button class="rt-addrow" data-a="pick">${I.plus}<span>${T.add}</span></button></div>
    <div class="rt-pause"><span>${T.restL}</span><div class="rt-step"><button data-a="rest-" aria-label="−">−</button><b>${r.rest} s</b><button data-a="rest+" aria-label="+">+</button></div></div>
    <div class="rt-bot"><button class="rt-save" data-a="save">${T.save}</button>
      ${r.fresh ? '' : `<button class="rt-del" data-a="del">${T.del}</button>`}</div>`;
}
function row(it, k, edit) {
  const T = t();
  return `<div class="rt-row" data-k="${k}">${edit ? `<button class="rt-rm" data-a="rm" aria-label="${T.remove}">${I.x}</button>` : ''}
    <i class="rt-th" style="background-image:url(figure/thumbs/${it.id}.png)"></i>
    <div class="rt-nm"><b>${esc(exName(it.id))}</b><span>${itemSub(it)}</span></div>
    ${edit ? `<button class="rt-dur" data-a="dur">${itemDur(it)}</button><span class="rt-hdl" aria-label="${T.move}">${I.hdl}</span>` : `<span class="rt-dur">${itemDur(it)}</span>`}</div>`;
}
function readName() { const n = $('rt-name'); if (n && draft) draft.name = n.value.trim(); }

// drag to reorder (handle only)
let drag = null;
function dragStart(ev, h) {
  const rowEl = h.closest('.rt-row'); if (!rowEl) return;
  ev.preventDefault(); h.setPointerCapture?.(ev.pointerId);
  drag = { el: rowEl, from: +rowEl.dataset.k, y0: ev.clientY };
  rowEl.classList.add('drag');
}
function dragMove(ev) {
  if (!drag) return;
  const rows = [...$('rt-list').querySelectorAll('.rt-row')];
  drag.el.style.transform = `translateY(${ev.clientY - drag.y0}px)`;
  const others = rows.filter(r => r !== drag.el);
  let to = others.length;
  for (let k = 0; k < others.length; k++) { const b = others[k].getBoundingClientRect(); if (ev.clientY < b.top + b.height / 2) { to = k; break; } }
  drag.to = to;
  rows.forEach(r => { if (r === drag.el) return; const k = others.indexOf(r); const shift = (k >= to ? 1 : 0) - (k >= drag.from ? 1 : 0); r.style.transform = shift ? `translateY(${shift * (drag.el.offsetHeight + 8)}px)` : ''; });
}
function dragEnd() {
  if (!drag) return;
  const { from, to } = drag; drag = null;
  if (to != null && to !== from) { const [it] = draft.items.splice(from, 1); draft.items.splice(to, 0, it); }
  readName(); renderRoutine();
}

// ---------- picker ----------
const pk = { q: '', area: null, sel: [] };
function openPicker() { readName(); pk.q = ''; pk.area = null; pk.sel = []; $('rt-pick').hidden = false; $('rt-pick').scrollTop = 0; renderPicker(); }
function closePicker() { $('rt-pick').hidden = true; }
function renderPicker(keepFocus) {
  const T = t();
  const s = pk.q.toLowerCase();
  const items = Object.entries(EXERCISES).filter(([id, e]) => (!pk.area || e.areas.includes(pk.area)) && (!s || (e.name.de + ' ' + e.name.en).toLowerCase().includes(s)));
  const n = pk.sel.length;
  $('rt-pick-body').innerHTML = `<div class="rt-top"><button class="rt-ib" data-a="pclose" aria-label="${T.back}">${I.back}</button><span class="rt-tl">${T.pickT}</span><span class="rt-ib"></span></div>
    <label class="ex-search">${I.search}<input id="rt-q" type="search" placeholder="${T.search}" value="${esc(pk.q)}" autocomplete="off"></label>
    <div class="ex-fchips rt-chips"><button class="ex-fchip${pk.area ? '' : ' on'}" data-area="">${T.all}</button>${AREAS.map(a => `<button class="ex-fchip${pk.area === a ? ' on' : ''}" data-area="${a}">${T.area[a]}</button>`).join('')}</div>
    <div class="ex-grid">${items.map(([id, e]) => { const on = pk.sel.includes(id); return `<div class="ex-card rt-pc${on ? ' on' : ''}" data-pick="${id}">
      <div class="ex-th" style="background-image:url(figure/thumbs/${id}.png)"></div><span class="rt-ck">${on ? I.chk : ''}</span>
      <b>${esc(e.name[lang()])}</b><span>${T.art[e.art]}</span></div>`; }).join('')}</div>
    <div class="rt-pbot"><button class="rt-save" data-a="padd"${n ? '' : ' disabled'}>${T.addN(n)}</button></div>`;
  if (keepFocus) { const q = $('rt-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}
const newItem = (id, secs) => { const e = EXERCISES[id]; return { id, mode: 'time', secs: secs || e.secs || 45, reps: 10, sides: 'both' }; };
function savedSecs(id) { try { return (JSON.parse(localStorage.getItem('mob-dur')) || {})[id]; } catch (e) { return null; } }

// ---------- duration sheet ----------
let dk = null, dIt = null;
function openDur(k) {
  dk = k; dIt = { ...draft.items[k] };
  $('rt-sheet').hidden = false; requestAnimationFrame(() => $('rt-sheet').classList.add('on'));
  renderDur();
}
function renderDur() {
  const T = t(), e = EXERCISES[dIt.id], reps = dIt.mode === 'reps', vals = reps ? REPS : SECS;
  const v = reps ? dIt.reps : dIt.secs, idx = Math.max(0, vals.findIndex(x => x >= v));
  $('rt-sheet-body').innerHTML = `<h3 class="rt-sh">${esc(exName(dIt.id))}</h3><p class="rt-sp">${T.howLong(e)}</p>
    <div class="rt-seg"><button data-mode="time" aria-pressed="${!reps}">${T.time}</button><button data-mode="reps" aria-pressed="${reps}">${T.reps}</button></div>
    <div class="exd-wheel rt-wheel"><div id="rt-wheel">${vals.map(x => `<div>${reps ? x + '×' : fmt(x)}</div>`).join('')}</div></div>
    ${e.sided ? `<div class="rt-seg"><button data-sides="both" aria-pressed="${dIt.sides === 'both'}">${T.bothS}</button><button data-sides="L" aria-pressed="${dIt.sides === 'L'}">${T.left}</button><button data-sides="R" aria-pressed="${dIt.sides === 'R'}">${T.right}</button></div>` : ''}
    <button class="rt-save" data-a="ddone">${T.done}</button>`;
  const w = $('rt-wheel');
  requestAnimationFrame(() => { w.scrollTop = idx * 40; paint(w); });
  let tm; w.addEventListener('scroll', () => { paint(w); clearTimeout(tm); tm = setTimeout(() => readWheel(w), 100); }, { passive: true });
}
function paint(w) {
  const c = w.scrollTop / 40;
  [...w.children].forEach((el, i) => { const d = Math.min(2.5, Math.abs(i - c)); el.style.opacity = String(Math.max(0.12, 1 - d * 0.42)); el.style.transform = `scale(${1 - Math.min(1, d) * 0.32 - Math.max(0, d - 1) * 0.12})`; });
}
function readWheel(w) {
  const reps = dIt.mode === 'reps', vals = reps ? REPS : SECS, i = Math.max(0, Math.min(vals.length - 1, Math.round(w.scrollTop / 40)));
  if (reps) dIt.reps = vals[i]; else dIt.secs = vals[i];
}
function closeDur(apply) {
  if (apply && dIt) { const w = $('rt-wheel'); if (w) readWheel(w); draft.items[dk] = dIt; renderRoutine(); }
  const s = $('rt-sheet'); s.classList.remove('on'); setTimeout(() => { s.hidden = true; }, 220); dIt = null;
}

// ---------- add to routine (from the exercise detail page) ----------
let addReq = null, addSel = null;
function openAdd(req) {
  addReq = req; addSel = null;
  $('rt-sheet').hidden = false; requestAnimationFrame(() => $('rt-sheet').classList.add('on'));
  renderAdd();
}
function renderAdd() {
  const T = t(), e = EXERCISES[addReq.id];
  const opt = (r, on) => `<button class="rt-opt${on ? ' on' : ''}" data-to="${r.id}"><i class="rt-oth"${r.items[0] ? ` style="background-image:url(${thumb(r)})"` : ''}></i><span><b>${esc(r.name)}</b><small>${metaTxt(r)}</small></span><i class="rt-ock">${on ? I.chk : ''}</i></button>`;
  $('rt-sheet-body').innerHTML = `<h3 class="rt-sh">${T.toR}</h3><p class="rt-sp">${esc(e.name[lang()])} · ${fmt(addReq.secs)}${e.sided ? ` ${T.perSide}, ${T.bothShort}` : ''}</p>
    <div class="rt-opts">${all().map(r => opt(r, addSel === r.id)).join('')}
    <button class="rt-opt rt-onew${addSel === 'new' ? ' on' : ''}" data-to="new"><i class="rt-oth">${I.plus}</i><span><b>${T.newName}</b></span><i class="rt-ock">${addSel === 'new' ? I.chk : ''}</i></button></div>
    <button class="rt-save" data-a="adone"${addSel ? '' : ' disabled'}>${T.addB}</button>`;
}
function doAdd() {
  const T = t(), it = newItem(addReq.id, addReq.secs);
  let r;
  if (addSel === 'new') r = { id: 'r' + Date.now().toString(36), name: T.newName, rest: 15, items: [] };
  else r = JSON.parse(JSON.stringify(byId(addSel)));
  r.items.push(it); save(r);
  const s = $('rt-sheet'); s.classList.remove('on'); setTimeout(() => { s.hidden = true; }, 220);
  window.toast?.(T.added(r.name));
  addReq = null;
}
window.openAddToRoutine = openAdd;

// ---------- events ----------
document.addEventListener('click', ev => {
  const x = ev.target;
  const tile = x.closest('#v-home [data-rt]'); if (tile) { const id = tile.dataset.rt; if (id === sel) return openRoutine(id); sel = id; localStorage.setItem('mob-sel', id); return renderHome(); }
  if (x.closest('#rg-edit')) { const r = selR(); return r && openRoutine(r.id, true); }
  if (x.closest('#v-home [data-rt-new]')) return openRoutine(null, true);
  if (x.closest('#rt-sheet')) {
    if (x.id === 'rt-sheet') { const s = $('rt-sheet'); s.classList.remove('on'); setTimeout(() => { s.hidden = true; }, 220); dIt = null; addReq = null; return; }
    const m = x.closest('[data-mode]'); if (m && dIt) { const w = $('rt-wheel'); if (w) readWheel(w); dIt.mode = m.dataset.mode; return renderDur(); }
    const sd = x.closest('[data-sides]'); if (sd && dIt) { const w = $('rt-wheel'); if (w) readWheel(w); dIt.sides = sd.dataset.sides; return renderDur(); }
    const to = x.closest('[data-to]'); if (to && addReq) { addSel = to.dataset.to; return renderAdd(); }
    const a = x.closest('[data-a]')?.dataset.a;
    if (a === 'ddone') return closeDur(true);
    if (a === 'adone' && addSel) return doAdd();
    return;
  }
  if (x.closest('#rt-pick')) {
    const p = x.closest('[data-pick]'); if (p) { const id = p.dataset.pick, k = pk.sel.indexOf(id); k < 0 ? pk.sel.push(id) : pk.sel.splice(k, 1); return renderPicker(); }
    const ar = x.closest('[data-area]'); if (ar) { pk.area = ar.dataset.area || null; return renderPicker(); }
    const a = x.closest('[data-a]')?.dataset.a;
    if (a === 'pclose') return closePicker();
    if (a === 'padd') { pk.sel.forEach(id => draft.items.push(newItem(id, savedSecs(id)))); closePicker(); renderRoutine(); return; }
    return;
  }
  if (x.closest('#rt')) {
    const a = x.closest('[data-a]')?.dataset.a; if (!a) return;
    const k = +x.closest('.rt-row')?.dataset.k;
    const T = t();
    if (a === 'close') return closeRoutine();
    if (a === 'start') { const r = byId(cur); if (r?.items.length) startWorkout(workout(r)); return; }
    if (a === 'edit') { direct = false; editing = true; draft = JSON.parse(JSON.stringify(byId(cur))); return renderRoutine(); }
    if (a === 'cancel') { if (draft?.fresh || direct) return closeRoutine(); editing = false; draft = null; return renderRoutine(); }
    if (a === 'pick') return openPicker();
    if (a === 'rm') { readName(); draft.items.splice(k, 1); return renderRoutine(); }
    if (a === 'dur') { readName(); return openDur(k); }
    if (a === 'rest-' || a === 'rest+') { readName(); draft.rest = Math.max(0, Math.min(60, draft.rest + (a === 'rest+' ? 5 : -5))); return renderRoutine(); }
    if (a === 'save') {
      readName();
      if (!draft.items.length) return window.toast?.(T.needEx);
      if (!draft.name) draft.name = T.newName;
      if (draft.fresh) { sel = draft.id; localStorage.setItem('mob-sel', sel); } delete draft.fresh; save(draft); editing = false; draft = null; renderRoutine(); return window.toast?.(T.saved);
    }
    if (a === 'del') { if (confirm(T.delQ(draft.name || byId(cur).name))) { data.list = data.list.filter(r => r.id !== cur); persist(); renderHome(); closeRoutine(); } return; }
  }
});
document.addEventListener('input', ev => { if (ev.target.id === 'rt-q') { pk.q = ev.target.value.trim(); renderPicker(true); } });
document.addEventListener('pointerdown', ev => { const h = ev.target.closest('#rt .rt-hdl'); if (h) dragStart(ev, h); });
document.addEventListener('pointermove', dragMove);
document.addEventListener('pointerup', dragEnd);
document.addEventListener('pointercancel', dragEnd);

$('start-daily').onclick = () => { const r = selR(); if (!r) return openRoutine(null, true); if (r.items.length) startWorkout(workout(r)); };
window.renderRoutines = () => { renderHome(); if (!rt().hidden) { readName(); renderRoutine(); } if (!$('rt-pick').hidden) renderPicker(); if (!$('rt-sheet').hidden) { if (dIt) renderDur(); else if (addReq) renderAdd(); } };
renderHome(); window.rerender?.();
