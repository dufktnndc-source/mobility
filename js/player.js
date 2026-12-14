// Workout player: animated figure, timer or rep counter, rest phases, controls.
import { FigureView } from './figure.js';
import { EXERCISES, forSide } from './exercises.js';
import { ROUTINES, minutes } from './routines.js';
import { chime } from './sound.js';
import { Music } from './music.js';

const S = {
  de: { of: 'von', ready: 'Bereit', first: 'Erste Übung', pos: 'Startposition', rest: 'Pause', next: 'Als Nächstes', sec: 'Sekunden', reps: 'Wiederholungen', skip: 'Überspringen',
    left: 'links', right: 'rechts', done: 'Geschafft!', doneP: m => `${m} Min · gut gemacht.`, close: 'Fertig', pause: 'Pause', play: 'Weiter' },
  en: { of: 'of', ready: 'Get ready', rest: 'Rest', next: 'Up next', sec: 'seconds', reps: 'reps', skip: 'Skip',
    left: 'left', right: 'right', done: 'Done!', doneP: m => `${m} min · well done.`, close: 'Finish', pause: 'Pause', play: 'Resume' }
};
const $ = id => document.getElementById(id);
const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'de');
const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>';
const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const READY = 10, REST = 15;
const fmt = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

let fig, W, i, phase, left, running, startedAt, last, lock, beepCtx, lastBeep;

function unlockAudio() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  try { beepCtx ||= new (window.AudioContext || window.webkitAudioContext)(); beepCtx.resume(); } catch (e) {}
}
function sound(kind, n) { if (soundMode() === 'off') return; try { unlockAudio(); music?.duck(); chime(beepCtx, kind, n); } catch (e) {} }
let music;
const soundMode = () => { try { const m = localStorage.getItem('mob-sound'); if (m) return m; return localStorage.getItem('music') === 'off' ? 'fx' : 'all'; } catch (e) { return 'all'; } };
const setSoundMode = m => { try { localStorage.setItem('mob-sound', m); } catch (e) {} window.rerender?.(); };
function syncMusic() {
  const musicOn = soundMode() === 'all';
  $('pl-music').setAttribute('aria-pressed', String(musicOn));
  try { if (musicOn && running && !$('player').hidden) { unlockAudio(); (music ||= new Music(beepCtx)).start(); } else music?.stop(); } catch (e) {}
}

function step() { return W.steps[i]; }
function ex() { const st = step(); return forSide(EXERCISES[st.id], st.side); }
function title(st) { const t = S[lang()], n = EXERCISES[st.id].name[lang()]; return st.side ? `${n} · ${st.side === 'L' ? t.left : t.right}` : n; }

function renderSegs() {
  $('pl-segs').innerHTML = W.steps.map((_, k) => `<i style="--p:${k < i ? 100 : 0}%"></i>`).join('');
}

async function enter(k, ph) {
  i = k; phase = ph; const t = S[lang()], st = step(), e = ex();
  renderSegs();
  $('pl-count').textContent = `${i + 1} / ${W.steps.length}`;
  $('pl-name').textContent = title(st);
  $('pl-cue').textContent = e.cue[lang()];
  $('pl-skip').hidden = phase === 'work';
  const resting = phase !== 'work', ready = phase === 'ready';
  $('player').classList.toggle('resting', resting); $('pl-rest').hidden = !resting;
  $('pl-rest-h').textContent = ready ? t.ready : t.rest; $('pl-rest-n').textContent = ready ? t.first : t.next; $('pl-rest-x').textContent = title(st); $('pl-rest-skip').innerHTML = t.skip + ARROW;
  $('pl-skip').innerHTML = t.skip + ARROW;
  $('pl-lbl').textContent = resting ? t.pos : '';
  left = ready ? READY : resting ? (W.rest || REST) : (st.mode === 'time' ? st.secs : st.reps);
  await fig.setExercise(e);
  fig.playing = running && phase === 'work';
  update();
}

function update() {
  const t = S[lang()], st = step();
  let big, unit, p;
  if (phase !== 'work') { big = Math.ceil(left); unit = t.sec; p = 1 - left / (phase === 'ready' ? READY : (W.rest || REST)); }
  else if (st.mode === 'time') { big = fmt(left); unit = t.sec; p = 1 - left / st.secs; }
  else { const done = Math.min(st.reps, Math.floor(fig.rep)); big = `${done}<small> / ${st.reps}</small>`; unit = t.reps; p = fig.rep / st.reps; }
  if (phase !== 'work') $('pl-rest-t').textContent = fmt(left);
  $('pl-big').innerHTML = big; $('pl-unit').textContent = unit;
  const seg = $('pl-segs').children[i]; if (seg && phase === 'work') seg.style.setProperty('--p', `${Math.min(100, p * 100)}%`);
  $('pl-play').innerHTML = running ? ICON_PAUSE : ICON_PLAY;
  $('pl-play').setAttribute('aria-label', running ? t.pause : t.play);
}

function advance() {
  if (phase === 'ready' || phase === 'rest') return enter(i, 'work');
  if (i < W.steps.length - 1) return enter(i + 1, W.rest ? 'rest' : 'work');
  finish();
}

function tick(now) {
  if ($('player').hidden) return;
  const dt = last ? Math.min(0.25, (now - last) / 1000) : 0; last = now;
  if (running && fig.ex) {
    const st = step();
    if (phase === 'work' && st.mode === 'reps') { if (fig.rep >= st.reps) { sound('end', 0); advance(); } }
    else {
      left -= dt;
      const s = Math.ceil(left), kind = phase === 'work' ? 'end' : 'start';
      if (s <= 3 && s > 0 && s !== lastBeep) { lastBeep = s; sound(kind, s); }
      if (left <= 0) { lastBeep = null; sound(kind, 0); advance(); }
    }
    update();
  }
  requestAnimationFrame(tick);
}

function setRunning(v) { running = v; if (fig) fig.playing = v && phase === 'work'; update(); syncMusic(); }

function finish() {
  running = false; fig.playing = false; syncMusic();
  const t = S[lang()], min = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
  $('player').classList.remove('resting'); $('pl-rest').hidden = true;
  $('pl-run').hidden = true; $('pl-run').style.display = 'none'; $('pl-done').hidden = false;
  $('pl-done-h').textContent = t.done; $('pl-done-p').textContent = t.doneP(min); $('pl-done-b').textContent = t.close;
  [...$('pl-segs').children].forEach(s => s.style.setProperty('--p', '100%'));
}

function close() {
  running = false; syncMusic(); if (fig) fig.playing = false;
  $('player').hidden = true; document.body.style.overflow = '';
  lock?.release?.().catch(() => {}); lock = null;
  if (location.hash) history.replaceState(null, '', location.pathname);
}

export async function startWorkout(workout) {
  unlockAudio();
  W = workout; startedAt = Date.now(); last = 0; lastBeep = null;
  $('player').hidden = false; document.body.style.overflow = 'hidden';
  $('pl-run').style.display = 'contents'; $('pl-run').hidden = false; $('pl-done').hidden = true;
  fig ||= new FigureView($('pl-stage'));
  running = true; syncMusic();
  try { lock = await navigator.wakeLock?.request('screen'); } catch (e) {}
  await enter(0, 'ready');
  requestAnimationFrame(tick);
}

$('pl-play').onclick = () => { unlockAudio(); setRunning(!running); };
$('pl-next').onclick = () => advance();
$('pl-prev').onclick = () => enter(phase === 'work' && fig.t < 2 && i > 0 ? i - 1 : i, 'work');
$('pl-skip').onclick = () => enter(i, 'work');
$('pl-rest-skip').onclick = () => enter(i, 'work');
$('pl-close').onclick = close;
$('pl-music').onclick = () => { setSoundMode(soundMode() === 'all' ? 'fx' : 'all'); syncMusic(); };
$('pl-done-b').onclick = close;

// Hidden demo for testing the player while routines are still empty: open the app with #demo
const DEMO = { rest: 10, steps: [{ id: 'lunge-reach', mode: 'time', secs: 30 }, { id: 'lunge-reach', mode: 'reps', reps: 6 }] };
window.startWorkout = startWorkout;
const fromHash = () => { if (location.hash === '#demo') startWorkout(DEMO); };

// Home screen: Daily routine
const daily = ROUTINES.daily;
window.dailyInfo = { n: daily.count, min: minutes(daily) };
window.rerender?.();
for (const id of ['start-daily', 'tile-daily']) { const b = document.getElementById(id); if (b) { b.disabled = false; b.onclick = () => startWorkout(daily); } }
addEventListener('hashchange', fromHash); fromHash();
