// Progress tab: month calendar of workout days + stats. Workouts are logged by the player in 'mob-log'.
const $ = id => document.getElementById(id);
const L = {
  de: { title: 'Fortschritt', days: n => n === 1 ? 'Tag' : 'Tage', inM: m => `im ${m}`, wd: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
    streak: 'Tage Serie', time: 'Gedehnt', count: 'Workouts', empty: 'Nach jedem Workout bekommt der Tag hier einen Ring.', none: 'Kein Workout an diesem Tag.', prev: 'Voriger Monat', next: 'Nächster Monat', locale: 'de-DE' },
  en: { title: 'Progress', days: n => n === 1 ? 'day' : 'days', inM: m => `in ${m}`, wd: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
    streak: 'Day streak', time: 'Stretched', count: 'Workouts', empty: 'After each workout the day gets a ring here.', none: 'No workout on this day.', prev: 'Previous month', next: 'Next month', locale: 'en-GB' }
};
const t = () => L[document.documentElement.lang === 'en' ? 'en' : 'de'];
const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const log = () => { try { return JSON.parse(localStorage.getItem('mob-log')) || []; } catch (e) { return []; } };
export function logWorkout(name, secs) {
  const l = log(); l.push({ ts: Date.now(), day: key(new Date()), secs: Math.max(0, Math.round(secs)), name });
  localStorage.setItem('mob-log', JSON.stringify(l)); render();
}
const dur = s => { const m = s > 0 ? Math.max(1, Math.round(s / 60)) : 0; return m < 60 ? `${m} Min` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} h`; };
let view = new Date(); view.setDate(1);
let pick = key(new Date());
const arrow = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

function streak(days) {
  const d = new Date(); if (!days.has(key(d))) d.setDate(d.getDate() - 1);
  let n = 0; while (days.has(key(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function dayPanel(l, T) {
  const [y, m, d] = pick.split('-').map(Number), when = new Date(y, m - 1, d);
  const es = l.filter(e => e.day === pick);
  const row = e => `<div class="pg-row"><b>${String(e.name).replace(/[&<>"]/g, '')}</b><span>${new Date(e.ts).toLocaleTimeString(T.locale, { hour: '2-digit', minute: '2-digit' })}</span><em>${dur(e.secs)}</em></div>`;
  return `<div class="pg-day"><p class="kick">${when.toLocaleDateString(T.locale, { weekday: 'long', day: 'numeric', month: 'long' })}</p>${es.length ? es.map(row).join('') : `<p class="pg-none">${T.none}</p>`}</div>`;
}
function render() {
  const box = $('prog'); if (!box) return;
  const T = t(), l = log(), days = new Set(l.map(e => e.day)), today = key(new Date());
  const y = view.getFullYear(), m = view.getMonth(), pre = `${y}-${String(m + 1).padStart(2, '0')}-`;
  const inMonth = l.filter(e => e.day.startsWith(pre));
  const mDays = new Set(inMonth.map(e => e.day)).size;
  const mName = view.toLocaleDateString(T.locale, { month: 'long' });
  const nDays = new Date(y, m + 1, 0).getDate(), lead = (new Date(y, m, 1).getDay() + 6) % 7;
  let cells = '<i></i>'.repeat(lead);
  for (let d = 1; d <= nDays; d++) {
    const k = pre + String(d).padStart(2, '0');
    cells += `<button data-day="${k}" class="${days.has(k) ? 'd' : ''}${k === today ? ' t' : ''}${k > today ? ' f' : ''}${k === pick ? ' p' : ''}"${k > today ? ' disabled' : ''}>${d}</button>`;
  }
  const now = new Date(), atNow = y === now.getFullYear() && m === now.getMonth();
  box.innerHTML = `<h1 class="pg-h">${T.title}</h1>
    <div class="pg-big"><b>${mDays}</b><span>${T.days(mDays)}<br>${T.inM(mName)}</span></div>
    ${l.length ? '' : `<p class="pg-empty">${T.empty}</p>`}
    <div class="pg-stats"><div><b>${streak(days)}</b><span>${T.streak}</span></div><div><b>${dur(inMonth.reduce((a, e) => a + e.secs, 0))}</b><span>${T.time}</span></div><div><b>${inMonth.length}</b><span>${T.count}</span></div></div>
    <div class="pg-mon"><b>${view.toLocaleDateString(T.locale, { month: 'long', year: atNow ? undefined : 'numeric' })}</b>
      <div><button data-pm="-1" aria-label="${T.prev}">${arrow('M15 5l-7 7 7 7')}</button><button data-pm="1" aria-label="${T.next}"${atNow ? ' disabled' : ''}>${arrow('M9 5l7 7-7 7')}</button></div></div>
    <div class="pg-wd">${T.wd.map(d => `<i>${d}</i>`).join('')}</div>
    <div class="pg-cal">${cells}</div>
    ${dayPanel(l, T)}
`;
}
document.addEventListener('click', e => {
  const c = e.target.closest('#prog [data-day]'); if (c && !c.disabled) { pick = c.dataset.day; return render(); }
  const b = e.target.closest('#prog [data-pm]'); if (!b || b.disabled) return;
  view = new Date(view.getFullYear(), view.getMonth() + +b.dataset.pm, 1);
  const pre = key(view).slice(0, 8), now = new Date();
  if (key(now).startsWith(pre)) pick = key(now);
  else { const ds = log().map(e => e.day).filter(d => d.startsWith(pre)).sort(); pick = ds.length ? ds[ds.length - 1] : pre + '01'; }
  render();
});
window.renderProgress = render;
render();
