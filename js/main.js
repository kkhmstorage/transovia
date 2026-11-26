import { $, esc, icon, logoMark, digits } from './util.js';
import { S, ST, DB, onChange, can, role, ROLES, DOC_TYPES, ACCESS } from './store.js';
import { toast, closeModal, modalSubmitHandler } from './ui.js';
import * as A from './views1.js';
import * as B from './views2.js';

const V = { ...A.V, ...B.V }, ACT = { ...A.ACT, ...B.ACT }, LIVE = { ...A.LIVE, ...B.LIVE }, PAGEFORM = { ...A.PAGEFORM, ...B.PAGEFORM };
const NAV = [['dash', 'Dashboard', 'home'], ['jobs', 'Jobs', 'jobs'], ['new', 'New job', 'plus'], ['customers', 'Customers', 'users'], ['money', 'Money', 'wallet'], ['expenses', 'Expenses', 'expense'], ['staff', 'Staff & payroll', 'staff'], ['stock', 'Inventory', 'box'], ['freelancers', 'Freelancers', 'pen'], ['appts', 'Appointments', 'calendar'], ['delivery', 'Deliveries', 'truck'], ['reports', 'Reports', 'chart'], ['settings', 'Settings', 'settings'], ['help', 'Help', 'help']];
const TABS = [['dash', 'Home', 'home'], ['jobs', 'Jobs', 'jobs'], ['new', 'New', 'plus'], ['money', 'Money', 'wallet'], ['more', 'More', 'grid']];

const home = () => (ACCESS[role()] || ['dash'])[0];
function route() { const [n, id] = location.hash.replace(/^#\/?/, '').split('/'); return { name: n || home(), id }; }

let last = '';
function render() {
  const app = $('#app');
  if (!S.ready) { app.innerHTML = splash(); return; }
  if (!S.me) { app.innerHTML = S.setupDone ? loginScreen() : setupScreen(); last = 'auth'; return; }
  let { name, id } = route();
  if (!V[name] || !can(name)) { location.replace('#/' + home()); return; }
  const v = V[name], key = name + '/' + (id || '');
  if (last === key && v.noAuto && document.querySelector('#main')) { renderStatus(); return; }
  const y = last === key ? window.scrollY : 0; last = key;
  app.innerHTML = shell(name, v, id);
  document.title = (v.title === 'Dashboard' ? '' : v.title + ' · ') + ST().bizName + ' ERP';
  v.after && v.after(id);
  window.scrollTo(0, y);
}
window.__render = () => { last = ''; render(); };

let queued = false, deferred = false;
function schedule() {
  if (queued) return; queued = true;
  requestAnimationFrame(() => {
    queued = false;
    const a = document.activeElement;
    if (a && a.closest('#main') && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) { deferred = true; renderStatus(); return; }
    if (document.querySelector('#modal-root.open')) { deferred = true; renderStatus(); return; }
    render();
  });
}
onChange(schedule);
document.addEventListener('focusout', () => { if (deferred) setTimeout(() => { const a = document.activeElement; if (!(a && a.closest('#main') && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) && !document.querySelector('#modal-root.open')) { deferred = false; const k = last; last = ''; const v = V[route().name]; if (v?.noAuto) { last = k; renderStatus(); } else render(); } }, 50); });

function statusPill() {
  if (S.mode === 'device') return `<span class="pill sync device" title="Data is saved only in this browser">${icon('device')}<span>On this device</span></span>`;
  if (!S.online) return `<span class="pill sync warn" title="Changes are saved on this device and will upload when internet is back">${icon('cloudOff')}<span>Offline · saved on device</span></span>`;
  if (S.pending) return `<span class="pill sync warn">${icon('refresh', 'spin')}<span>Syncing…</span></span>`;
  return `<span class="pill sync good" title="All changes are saved in the cloud">${icon('cloud')}<span>Synced</span></span>`;
}
function renderStatus() { const el = $('#syncPill'); if (el) el.innerHTML = statusPill(); }

function shell(name, v, id) {
  const st = ST(), active = { job: 'jobs', customer: 'customers' }[name] || name;
  const tabs = role() === 'delivery' ? [['delivery', 'Deliveries', 'truck'], ['help', 'Help', 'help'], ['settings', 'Account', 'settings']] : TABS.filter(t => can(t[0]));
  const tabActive = TABS.some(t => t[0] === active) ? active : 'more';
  return `<div class="layout">
  <aside class="side" aria-label="Main menu">
    <div class="brand">${logoMark(40)}<div><b>${esc(st.bizName)}</b><small>${esc(st.tagline)}</small></div></div>
    <nav>${NAV.filter(n => can(n[0])).map(n => `<a href="#/${n[0]}" class="${active === n[0] ? 'on' : ''} ${n[0] === 'new' ? 'cta' : ''}">${icon(n[2])}<span>${n[1]}</span></a>`).join('')}</nav>
    <div class="side-foot"><div class="me"><span class="av" style="--h:210">${esc((S.me.name || '?')[0])}</span><div><b>${esc(S.me.name)}</b><small>${esc(ROLES[role()]?.label)}</small></div></div><button class="icon-btn light" data-act="logout" aria-label="Sign out" title="Sign out">${icon('logout')}</button></div>
  </aside>
  <div class="content">
    <header class="top">
      ${v.back ? `<a class="icon-btn back" href="${v.back}" aria-label="Back">${icon('left')}</a>` : `<span class="m-brand">${logoMark(32)}</span>`}
      <div class="top-t"><h1>${esc(v.title)}</h1><small>${esc(st.bizName)} · ${esc((st.address || '').split(',')[0])}</small></div>
      <span id="syncPill">${statusPill()}</span>
    </header>
    ${S.mode === 'device' && can('settings') && role() === 'owner' ? `<a class="banner info" href="#/settings">${icon('device')}<span><b>Device-only mode.</b> Data is saved only in this browser. Connect the cloud before real use · Settings → Data & storage</span>${icon('right')}</a>` : ''}
    <main id="main" class="v-${name}">${v.render(id)}</main>
  </div>
  <nav class="tabbar" aria-label="Quick menu">${tabs.map(t => `<a href="#/${t[0]}" class="${tabActive === t[0] ? 'on' : ''} ${t[0] === 'new' ? 'fab' : ''}">${icon(t[2])}<span>${t[1]}</span></a>`).join('')}</nav>
  </div>
  <datalist id="docTypes">${DOC_TYPES.map(d => `<option value="${esc(d)}">`).join('')}</datalist>
  <datalist id="teamList">${(S.team || []).map(n => `<option value="${esc(n)}">`).join('')}</datalist>`;
}

// ---------- auth screens ----------
const authArt = () => `<svg viewBox="0 0 360 300" class="auth-art" aria-hidden="true">
<defs><linearGradient id="aG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2D27A"/><stop offset="1" stop-color="#C08F1E"/></linearGradient></defs>
<circle cx="180" cy="150" r="120" fill="none" stroke="rgba(255,255,255,.10)" stroke-width="2"/><ellipse cx="180" cy="150" rx="50" ry="120" fill="none" stroke="rgba(255,255,255,.10)" stroke-width="2"/><ellipse cx="180" cy="150" rx="120" ry="40" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="2"/>
<g transform="rotate(-9 150 160)"><rect x="92" y="78" width="118" height="150" rx="10" fill="rgba(255,255,255,.92)"/><path d="M110 108h70M110 126h82M110 144h56M110 162h76" stroke="#C9D3E3" stroke-width="7" stroke-linecap="round"/><text x="112" y="206" font-family="serif" font-size="22" fill="#8C9BB0">അ ع A</text></g>
<g><rect x="150" y="62" width="122" height="156" rx="10" fill="#fff"/><path d="M168 92h76M168 110h86M168 128h60M168 146h80" stroke="#1F4A8A" stroke-width="7" stroke-linecap="round" opacity=".8"/><path d="M168 186h44" stroke="#C9A227" stroke-width="7" stroke-linecap="round"/></g>
<circle cx="262" cy="206" r="32" fill="url(#aG)" stroke="#fff" stroke-width="5"/><path d="m247 206 10 10 20-21" stroke="#0E2347" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<g fill="#F2D27A"><circle cx="64" cy="70" r="4"/><circle cx="310" cy="64" r="3"/><circle cx="300" cy="262" r="4"/><circle cx="56" cy="236" r="3"/></g></svg>`;
const authWrap = inner => `<div class="auth"><div class="auth-side"><div class="auth-brand">${logoMark(52)}<div><b>${esc(S.settings?.bizName || 'TRANSOVIA')}</b><small>Business Management System</small></div></div>${authArt()}
  <ul class="auth-points"><li>${icon('jobs')}Jobs, bills & payments in one place</li><li>${icon('wa')}One-tap WhatsApp updates to customers</li><li>${icon(S.mode === 'cloud' ? 'cloud' : 'device')}${S.mode === 'cloud' ? 'Cloud sync with offline support' : 'Runs on this device — cloud ready'}</li></ul></div>
  <div class="auth-main"><div class="auth-card">${inner}</div><p class="auth-foot">${icon('lock')} ${S.mode === 'cloud' ? 'Secured with Google Firebase' : 'Device-only mode · data stays in this browser'}</p></div></div>`;
function loginScreen() {
  return authWrap(S.mode === 'cloud' ? `<h2>Sign in</h2><p class="muted">Use the email and password given by the owner.</p>
  ${S.authError ? `<div class="banner bad">${icon('alert')}<span>${esc(S.authError)}</span></div>` : ''}
  <form data-form="login" class="fgrid"><div class="fld"><label for="l_email">Email</label><input id="l_email" name="email" type="email" autocomplete="username" required></div>
  <div class="fld"><label for="l_pass">Password</label><input id="l_pass" name="password" type="password" autocomplete="current-password" required></div>
  <button class="btn primary block lg">${icon('lock')}Sign in</button><button type="button" class="link center" data-act="forgot">Forgot password?</button></form>`
  : `<h2>Welcome back</h2><p class="muted">Enter your PIN to open ${esc(ST().bizName)}.</p>
  <form data-form="pin" class="fgrid"><div class="fld"><label for="l_pin">PIN</label><input id="l_pin" name="pin" type="password" inputmode="numeric" autocomplete="current-password" required class="pin" maxlength="8"></div>
  <button class="btn primary block lg">${icon('lock')}Unlock</button><button type="button" class="link center" data-act="forgotPin">Forgot PIN?</button></form>`);
}
function setupScreen() {
  return authWrap(`<span class="eyebrow dark">First-time setup</span><h2>Create the owner account</h2><p class="muted">${S.mode === 'cloud' ? 'This is done once. The owner can then add logins for staff.' : 'This app is not connected to the cloud yet, so data will be saved on this device only. You can connect the cloud later without losing data.'}</p>
  <form data-form="setup" class="fgrid">
    <div class="fld"><label for="s_biz">Business name</label><input id="s_biz" name="bizName" value="TRANSOVIA" required></div>
    <div class="fld half"><label for="s_name">Owner name</label><input id="s_name" name="ownerName" required placeholder="Your name"></div>
    <div class="fld half"><label for="s_phone">Shop phone</label><input id="s_phone" name="phone" type="tel" placeholder="Mobile number"></div>
    ${S.mode === 'cloud' ? `<div class="fld"><label for="s_email">Owner email (login)</label><input id="s_email" name="email" type="email" required autocomplete="username"></div>
    <div class="fld"><label for="s_pass">Password (min 6 characters)</label><input id="s_pass" name="password" type="password" minlength="6" required autocomplete="new-password"></div>`
    : `<div class="fld half"><label for="s_pin">Choose a PIN (4–8 digits)</label><input id="s_pin" name="pin" type="password" inputmode="numeric" pattern="\\d{4,8}" required class="pin"></div>
    <div class="fld half"><label for="s_pin2">Repeat PIN</label><input id="s_pin2" name="pin2" type="password" inputmode="numeric" required class="pin"></div>
    <label class="check"><input type="checkbox" name="sample"><span>Fill with sample data so I can try the app</span></label>`}
    <button class="btn primary block lg">${icon('check')}Create & open</button></form>`);
}
const splash = () => `<div class="splash">${logoMark(72)}<div class="loader"></div><p>Loading…</p></div>`;

const AUTH = {
  async login(fd) { try { S.authError = ''; await DB.login(fd.email.trim(), fd.password); } catch (e) { S.authError = /invalid|wrong|not-found|credential/.test(e.code || '') ? 'Email or password is incorrect.' : (e.code === 'auth/too-many-requests' ? 'Too many attempts. Wait a few minutes.' : e.message); render(); } },
  async pin(fd) { try { await DB.login(fd.pin); } catch { toast('Wrong PIN', 'error'); $('#l_pin').value = ''; } },
  async setup(fd, form) {
    const b = form.querySelector('button'); b.disabled = true;
    try {
      if (S.mode === 'cloud') await DB.setup({ bizName: fd.bizName, ownerName: fd.ownerName, email: fd.email.trim(), password: fd.password, phone: digits(fd.phone) });
      else {
        if (!/^\d{4,8}$/.test(fd.pin)) throw new Error('PIN must be 4–8 digits');
        if (fd.pin !== fd.pin2) throw new Error('PINs do not match');
        await DB.setup({ bizName: fd.bizName, ownerName: fd.ownerName, pin: fd.pin, phone: digits(fd.phone) });
        if (form.querySelector('[name=sample]')?.checked) { const { loadSample } = await import('./store.js'); await loadSample(); }
      }
      location.hash = '#/dash'; render();
    } catch (e) { b.disabled = false; toast(e.code === 'auth/email-already-in-use' ? 'This email already has an account — sign in instead.' : e.message, 'error'); }
  }
};
ACT.forgot = async () => { const e = $('#l_email')?.value.trim(); if (!e) return toast('Type your email first', 'error'); try { await DB.reset(e); toast('Password reset link sent to ' + e); } catch (x) { toast(x.message, 'error'); } };
ACT.forgotPin = () => toast('Ask the owner. If the PIN is lost, restore from a backup on a fresh setup.', 'error');
ACT.logout = async () => { closeModal(); await DB.logout(); location.hash = ''; render(); };
ACT.closeModal = () => { closeModal(); if (deferred) { deferred = false; const v = V[route().name]; if (!v?.noAuto) window.__render(); } };

// ---------- events ----------
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const f = ACT[el.dataset.act]; if (!f) return;
  if (el.tagName !== 'A' || !el.getAttribute('href')) e.preventDefault();
  try { const r = f(el, e); r?.catch?.(err => toast(err.message, 'error')); } catch (err) { console.error(err); toast(err.message, 'error'); }
});
const onLive = e => { const el = e.target.closest('[data-live]'); if (!el) return; const f = LIVE[el.dataset.live]; if (f) f(el, e); };
document.addEventListener('input', onLive);
document.addEventListener('change', e => { if (e.target.type === 'file' || e.target.tagName === 'SELECT' || e.target.type === 'radio' || e.target.type === 'checkbox') onLive(e); });
document.addEventListener('submit', e => {
  const form = e.target.closest('[data-form]'); if (!form) return; e.preventDefault();
  const n = form.dataset.form;
  if (!form.checkValidity()) { const bad = form.querySelector(':invalid'); bad?.focus(); toast((bad?.labels?.[0]?.textContent || 'A field').replace('*', '').trim() + ': please check this field', 'error'); return; }
  try {
    let r;
    if (n === 'modal') r = modalSubmitHandler(form);
    else if (AUTH[n]) r = AUTH[n](Object.fromEntries(new FormData(form)), form);
    else if (PAGEFORM[n]) r = PAGEFORM[n](form);
    r?.catch?.(err => toast(err.message, 'error'));
  } catch (err) { console.error(err); toast(err.message, 'error'); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#modal-root.open')) ACT.closeModal(); });
window.addEventListener('hashchange', () => { closeModal(); render(); });
window.addEventListener('app-error', e => toast(e.detail, 'error'));

// ---------- boot ----------
render();
DB.init().then(() => render()).catch(err => {
  console.error(err);
  $('#app').innerHTML = `<div class="splash">${logoMark(72)}<h2>Could not start</h2><p>${esc(err.message)}</p><p class="muted">Check the internet connection for the first start, and the settings in firebase-config.js.</p><button class="btn primary" onclick="location.reload()">Try again</button></div>`;
});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
