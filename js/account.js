// Accounts: Firebase email/password login + one Firestore document per user (users/{uid}).
// Everything personal lives in localStorage (see KEYS); it is mirrored to the user's document.
import { initializeApp, getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendPasswordResetEmail, signOut, updateProfile, deleteUser, reauthenticateWithCredential, EmailAuthProvider,
  getFirestore, doc, getDoc, setDoc, deleteDoc } from './firebase.js';

const app = initializeApp({
  apiKey: 'AIzaSyCy3w733CbDf6bdP-oqFpIo0WWlv3bgFHc',
  authDomain: 'lentio-d6f8a.firebaseapp.com',
  projectId: 'lentio-d6f8a',
  storageBucket: 'lentio-d6f8a.firebasestorage.app',
  messagingSenderId: '874599018572',
  appId: '1:874599018572:web:72f2e3e1182927332144e9'
});
const auth = getAuth(app), db = getFirestore(app);
const KEYS = ['mob-routines', 'mob-log', 'mob-fav', 'mob-dur', 'mob-lang', 'mob-sound', 'mob-sel'];
const CONTACT = { name: 'Lentio', mail: '' }; // shown on the privacy page

const $ = id => document.getElementById(id);
const L = {
  de: { tag: 'Dehnen, jeden Tag ein bisschen.', create: 'Konto erstellen', login: 'Anmelden', guest: 'Ohne Konto weiter',
    createP: 'Deine Routinen und dein Fortschritt bleiben gespeichert, auch auf einem neuen Handy.', name: 'Name', mail: 'E-Mail', pw: 'Passwort',
    pwHint: 'Mindestens 8 Zeichen.', agree: 'Mit dem Erstellen stimmst du dem <button data-au="privacy">Datenschutz</button> zu.',
    back: 'Zurück', welcomeBack: 'Willkommen<br>zurück.', forgot: 'Passwort vergessen?', noAcc: 'Noch kein Konto?', show: 'Passwort anzeigen',
    acc: 'Konto', saved: 'Gespeichert', saving: 'Wird gespeichert …', offline: 'Offline · wird später gespeichert', logout: 'Abmelden', del: 'Konto löschen',
    noAccT: 'Ohne Konto', noAccS: 'Deine Daten sind nur auf diesem Handy.', privacy: 'Datenschutz',
    delQ: 'Konto und alle Daten wirklich löschen? Das lässt sich nicht rückgängig machen.', pwAgain: 'Bitte gib zur Sicherheit dein Passwort ein:',
    logoutQ: 'Abmelden? Deine Daten bleiben im Konto gespeichert.', resetSent: 'Wir haben dir eine E-Mail zum Zurücksetzen geschickt.', needMail: 'Gib zuerst deine E-Mail ein.',
    deleted: 'Konto gelöscht', welcome: n => `Willkommen, ${n}`,
    err: { 'auth/email-already-in-use': 'Diese E-Mail hat schon ein Konto. Melde dich an.', 'auth/invalid-email': 'Die E-Mail sieht nicht richtig aus.',
      'auth/weak-password': 'Das Passwort braucht mindestens 8 Zeichen.', 'auth/invalid-credential': 'E-Mail oder Passwort stimmt nicht.',
      'auth/wrong-password': 'Das Passwort stimmt nicht.', 'auth/user-not-found': 'Zu dieser E-Mail gibt es kein Konto.', 'auth/missing-password': 'Gib dein Passwort ein.',
      'auth/too-many-requests': 'Zu viele Versuche. Warte kurz.', 'auth/network-request-failed': 'Keine Verbindung. Prüf dein Internet.', x: 'Das hat nicht geklappt. Versuch es nochmal.' },
    pp: [['Was gespeichert wird', 'Dein Name, deine E-Mail, deine Routinen, dein Fortschritt und deine Einstellungen.'],
      ['Wo', 'Bei Google Firebase, Server in Frankfurt (EU). Dein Passwort sieht niemand, auch nicht der Betreiber der App.'],
      ['Wer es sieht', 'Nur du. Keine Werbung, keine Weitergabe an andere.'],
      ['Ohne Konto', 'Dann bleibt alles nur auf deinem Handy und nichts wird übertragen.'],
      ['Löschen', 'Einstellungen → Konto löschen. Dann sind dein Konto und alle Daten sofort weg.'],
      ['Kontakt', null]] },
  en: { tag: 'Stretch a little, every day.', create: 'Create account', login: 'Log in', guest: 'Continue without account',
    createP: 'Your routines and progress stay saved, even on a new phone.', name: 'Name', mail: 'Email', pw: 'Password',
    pwHint: 'At least 8 characters.', agree: 'By creating an account you agree to the <button data-au="privacy">privacy policy</button>.',
    back: 'Back', welcomeBack: 'Welcome<br>back.', forgot: 'Forgot password?', noAcc: 'No account yet?', show: 'Show password',
    acc: 'Account', saved: 'Saved', saving: 'Saving …', offline: 'Offline · will save later', logout: 'Log out', del: 'Delete account',
    noAccT: 'No account', noAccS: 'Your data is only on this phone.', privacy: 'Privacy',
    delQ: 'Really delete your account and all data? This cannot be undone.', pwAgain: 'For safety, please enter your password:',
    logoutQ: 'Log out? Your data stays saved in your account.', resetSent: 'We sent you an email to reset your password.', needMail: 'Enter your email first.',
    deleted: 'Account deleted', welcome: n => `Welcome, ${n}`,
    err: { 'auth/email-already-in-use': 'This email already has an account. Log in instead.', 'auth/invalid-email': 'That email doesn’t look right.',
      'auth/weak-password': 'The password needs at least 8 characters.', 'auth/invalid-credential': 'Email or password is wrong.',
      'auth/wrong-password': 'The password is wrong.', 'auth/user-not-found': 'There is no account for this email.', 'auth/missing-password': 'Enter your password.',
      'auth/too-many-requests': 'Too many attempts. Wait a moment.', 'auth/network-request-failed': 'No connection. Check your internet.', x: 'That didn’t work. Please try again.' },
    pp: [['What is stored', 'Your name, email, routines, progress and settings.'],
      ['Where', 'With Google Firebase, servers in Frankfurt (EU). Nobody can see your password, not even the app’s operator.'],
      ['Who sees it', 'Only you. No ads, nothing is passed on.'],
      ['Without an account', 'Everything stays on your phone and nothing is sent anywhere.'],
      ['Deleting', 'Settings → Delete account. Your account and all data are gone right away.'],
      ['Contact', null]] }
};
const t = () => L[document.documentElement.lang === 'en' ? 'en' : 'de'];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SVG = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const BACK = SVG('<path d="M15 5l-7 7 7 7"/>'), EYE = SVG('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>');
const LOGO = '<svg viewBox="250 250 540 520" aria-hidden="true"><path d="M312 420 V720 H612" fill="none" stroke="#F5EFE3" stroke-width="74" stroke-linecap="round" stroke-linejoin="round"/><path d="M312 290 A430 430 0 0 1 737.8 660.2" fill="none" stroke="#D9C8A9" stroke-width="30" stroke-linecap="round"/><circle cx="737.8" cy="660.2" r="40" fill="#E8A04A"/></svg>';
const toast = m => window.toast?.(m);
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };

// ---------- sync ----------
let user = null, status = 'saved', timer = null, applying = false;
const snapshot = () => Object.fromEntries(KEYS.map(k => [k, ls.get(k)]).filter(([, v]) => v != null));
const setStatus = s => { status = s; renderSettings(); };
async function push() {
  clearTimeout(timer); if (!user) return;
  if (!navigator.onLine) return setStatus('offline');
  setStatus('saving');
  try {
    await setDoc(doc(db, 'users', user.uid), { data: snapshot(), name: user.displayName || '', updated: Date.now() });
    ls.set('mob-dirty', null); setStatus('saved');
  } catch (e) { setStatus('offline'); }
}
const schedule = () => { ls.set('mob-dirty', '1'); clearTimeout(timer); timer = setTimeout(push, 1500); if (status !== 'saving') setStatus('saving'); };
// Every write to a personal key marks the account as changed.
const origSet = Storage.prototype.setItem;
Storage.prototype.setItem = function (k, v) { origSet.call(this, k, v); if (this === localStorage && !applying && user && KEYS.includes(k)) schedule(); };
addEventListener('online', () => { if (user && ls.get('mob-dirty')) push(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && user && ls.get('mob-dirty')) push(); });

// Merge on the first login on this phone: keep everything from both sides.
function merge(local, remote) {
  const j = s => { try { return JSON.parse(s); } catch (e) { return null; } };
  const out = { ...local, ...remote };
  const lr = j(local['mob-routines']) || {}, rr = j(remote['mob-routines']) || {};
  const ids = new Set((rr.list || []).map(r => r.id));
  out['mob-routines'] = JSON.stringify({ ...(lr.daily || rr.daily ? { daily: rr.daily || lr.daily } : {}), list: [...(rr.list || []), ...(lr.list || []).filter(r => !ids.has(r.id))] });
  const seen = new Set(), log = [...(j(remote['mob-log']) || []), ...(j(local['mob-log']) || [])].filter(e => !seen.has(e.ts) && seen.add(e.ts)).sort((a, b) => a.ts - b.ts);
  out['mob-log'] = JSON.stringify(log);
  out['mob-fav'] = JSON.stringify([...new Set([...(j(remote['mob-fav']) || []), ...(j(local['mob-fav']) || [])])]);
  out['mob-dur'] = JSON.stringify({ ...(j(local['mob-dur']) || {}), ...(j(remote['mob-dur']) || {}) });
  return out;
}
function apply(data) {
  const before = JSON.stringify(snapshot());
  applying = true; KEYS.forEach(k => ls.set(k, data[k] ?? null)); applying = false;
  return JSON.stringify(snapshot()) !== before;
}
async function pull(first) {
  let remote = null;
  try { const s = await getDoc(doc(db, 'users', user.uid)); remote = s.exists() ? s.data().data || {} : null; } catch (e) { setStatus('offline'); return; }
  if (first) { const changed = apply(merge(snapshot(), remote || {})); await push(); if (changed) location.reload(); return; }
  if (ls.get('mob-dirty') || !remote) return push();
  if (apply(remote)) location.reload(); else setStatus('saved');
}

// ---------- auth screens ----------
let screen = null, busy = false, prevScr = null;
const ov = () => $('auth');
function show(s) {
  screen = s; ov().hidden = !s; document.body.style.overflow = s ? 'hidden' : '';
  if (s) { renderAuth(); ov().scrollTop = 0; }
}
function field(id, label, type, val = '', ac = '') {
  return `<label class="au-f"><span class="kick">${label}</span><input id="${id}" type="${type}" value="${esc(val)}" autocomplete="${ac}"${type === 'email' ? ' inputmode="email" autocapitalize="off" spellcheck="false"' : ''}>${type === 'password' ? `<button type="button" class="au-eye" data-au="eye" aria-label="${t().show}">${EYE}</button>` : ''}</label>`;
}
function renderAuth(err = '') {
  const T = t(), m = $('au-mail')?.value || '';
  const top = `<div class="au-top"><button class="rt-ib" data-au="back" aria-label="${T.back}">${BACK}</button></div>`;
  const e = err ? `<p class="au-err" role="alert">${esc(err)}</p>` : '';
  let h = '';
  if (screen === 'welcome') h = `<div class="au-wel"><div class="au-logo">${LOGO}</div><p class="au-name">Lentio</p><p class="au-tag">${T.tag}</p></div>
    <i class="au-fig" aria-hidden="true"></i>
    <div class="au-bot"><button class="au-big amb" data-au="go-create">${T.create}</button><button class="au-big ghost" data-au="go-login">${T.login}</button>
    <button class="au-link" data-au="guest">${T.guest}</button></div>`;
  if (screen === 'create') h = `${top}<h1 class="au-h">${T.create}</h1><p class="au-p">${T.createP}</p>
    <form class="au-form" data-form="create">${field('au-nm', T.name, 'text', $('au-nm')?.value || '', 'given-name')}${field('au-mail', T.mail, 'email', m, 'email')}${field('au-pw', T.pw, 'password', '', 'new-password')}
    <p class="au-hint">${T.pwHint}</p>${e}<div class="au-bot"><button class="au-big amb" type="submit">${T.create}</button><p class="au-hint c">${T.agree}</p></div></form>`;
  if (screen === 'login') h = `${top}<h1 class="au-h">${T.welcomeBack}</h1>
    <form class="au-form" data-form="login">${field('au-mail', T.mail, 'email', m, 'email')}${field('au-pw', T.pw, 'password', '', 'current-password')}
    <button type="button" class="au-link r" data-au="forgot">${T.forgot}</button>${e}
    <div class="au-bot"><button class="au-big amb" type="submit">${T.login}</button><p class="au-hint c">${T.noAcc} <button type="button" data-au="go-create">${T.create}</button></p></div></form>`;
  if (screen === 'privacy') h = `${top}<h1 class="au-h">${T.privacy}</h1><div class="au-pp">${T.pp.map(([a, b]) => `<h3>${a}</h3><p>${b ?? esc(CONTACT.name + (CONTACT.mail ? ' · ' + CONTACT.mail : ''))}</p>`).join('')}</div>`;
  $('auth-body').innerHTML = h;
  ov().classList.toggle('wel', screen === 'welcome');
}
const errMsg = e => t().err[e?.code] || t().err.x;
async function submit(kind) {
  if (busy) return; const T = t();
  const mail = $('au-mail').value.trim(), pw = $('au-pw').value, nm = $('au-nm')?.value.trim();
  if (kind === 'create' && pw.length < 8) return renderAuth(T.err['auth/weak-password']);
  busy = true; ov().classList.add('busy');
  try {
    if (kind === 'create') { const c = await createUserWithEmailAndPassword(auth, mail, pw); if (nm) await updateProfile(c.user, { displayName: nm }); }
    else await signInWithEmailAndPassword(auth, mail, pw);
  } catch (e) { busy = false; ov().classList.remove('busy'); const keep = { m: mail, n: nm }; renderAuth(errMsg(e)); $('au-mail').value = keep.m; if ($('au-nm')) $('au-nm').value = keep.n || ''; return; }
  busy = false; ov().classList.remove('busy');
}

// ---------- settings section ----------
function renderSettings() {
  const box = $('set-acc'); if (!box) return;
  const T = t();
  if (!user) {
    box.innerHTML = `<h3>${T.acc}</h3><div class="acc"><i class="acc-av">–</i><div><b>${T.noAccT}</b><span>${T.noAccS}</span></div></div>
      <div class="acc-btns"><button class="pal-b" data-au="go-login">${T.login}</button><button class="pal-b" data-au="go-create">${T.create}</button></div>`;
  } else {
    const n = user.displayName || user.email.split('@')[0], st = status === 'saving' ? T.saving : status === 'offline' ? T.offline : T.saved;
    box.innerHTML = `<h3>${T.acc}</h3><div class="acc"><i class="acc-av">${esc(n[0].toUpperCase())}</i><div><b>${esc(n)}</b><span>${esc(user.email)}</span><span class="acc-st ${status}"><i></i>${st}</span></div></div>
      <div class="acc-btns"><button class="pal-b" data-au="logout">${T.logout}</button><button class="pal-b del" data-au="delete">${T.del}</button></div>`;
  }
  const pl = $('set-privacy'); if (pl) pl.textContent = T.privacy;
}
async function delAccount() {
  const T = t(); if (!confirm(T.delQ)) return;
  const u = auth.currentUser;
  try {
    await deleteDoc(doc(db, 'users', u.uid));
    try { await deleteUser(u); }
    catch (e) {
      if (e.code !== 'auth/requires-recent-login') throw e;
      const pw = prompt(T.pwAgain); if (!pw) return;
      await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, pw)); await deleteUser(u);
    }
    wipe(); toast(T.deleted); setTimeout(() => location.reload(), 600);
  } catch (e) { toast(errMsg(e)); }
}
function wipe() { applying = true; KEYS.forEach(k => ls.set(k, null)); applying = false; ls.set('mob-dirty', null); ls.set('mob-acct', null); }

// ---------- events ----------
document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-au]'); if (!b) return;
  const a = b.dataset.au, T = t();
  if (a === 'eye') { const i = b.previousElementSibling; i.type = i.type === 'password' ? 'text' : 'password'; return; }
  if (a === 'go-create') return show('create');
  if (a === 'go-login') return show('login');
  if (a === 'privacy') { prevScr = screen; show('privacy'); return; }
  if (a === 'back') { if (screen === 'privacy' && prevScr) { const p = prevScr; prevScr = null; return show(p); } return show(ls.get('mob-acct') ? null : 'welcome'); }
  if (a === 'guest') { ls.set('mob-acct', 'guest'); return show(null); }
  if (a === 'forgot') {
    const m = $('au-mail').value.trim(); if (!m) return renderAuth(T.needMail);
    try { await sendPasswordResetEmail(auth, m); toast(T.resetSent); } catch (e) { renderAuth(errMsg(e)); $('au-mail').value = m; }
    return;
  }
  if (a === 'logout') { if (!confirm(T.logoutQ)) return; if (ls.get('mob-dirty')) await push(); await signOut(auth); wipe(); location.reload(); return; }
  if (a === 'delete') return delAccount();
});
document.addEventListener('submit', ev => { const f = ev.target.closest('[data-form]'); if (!f) return; ev.preventDefault(); submit(f.dataset.form); });

onAuthStateChanged(auth, async u => {
  const prev = ls.get('mob-acct');
  user = u; renderSettings();
  if (!u) { if (prev && prev !== 'guest') { wipe(); location.reload(); } return; }
  const first = prev !== u.uid;
  ls.set('mob-acct', u.uid);
  if (screen && screen !== 'privacy') show(null);
  if (first) toast(t().welcome(u.displayName || u.email.split('@')[0]));
  pull(first);
});

window.renderAccount = () => { renderSettings(); if (screen) renderAuth(); };
renderSettings();
if (!ls.get('mob-acct')) show('welcome');
