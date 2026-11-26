// Data layer. Two storage modes:
//  • CLOUD  – firebase-config.js is filled in. Data lives in the business's own Firebase (Firestore)
//             project and is also kept on each phone/computer (offline cache) so the app works without
//             internet and syncs when the connection is back.
//  • DEVICE – no Firebase config. Data is kept only in this browser's storage on this one device.
import { firebaseConfig } from '../firebase-config.js';
import { uid, randToken, today, ymd, addDays } from './util.js';

export const COLS = ['customers', 'jobs', 'payments', 'expenses', 'staff', 'attendance', 'items', 'freelancers', 'appointments', 'users'];
export const S = { settings: null, team: [], me: null, mode: 'device', online: navigator.onLine, pending: false, fromCache: false, ready: false, authError: '', setupDone: null };
COLS.forEach(c => (S[c] = new Map()));
export const all = c => [...S[c].values()];
export const get = (c, id) => S[c].get(id);

let changeHook = () => {};
export const onChange = f => (changeHook = f);
const changed = () => changeHook();

export const STAGES = ['Received', 'Translation', 'Typing / DTP', 'Proofreading', 'Notary', 'Attestation', 'Ready', 'Delivered'];
export const SERVICES = [
  { k: 'trans', label: 'Legal translation', steps: [0, 1, 2, 3, 6, 7], pricing: 'lang', icon: 'globe' },
  { k: 'cert', label: 'Certified translation + Notary', steps: [0, 1, 2, 3, 4, 6, 7], pricing: 'lang', addons: ['notary'], icon: 'stamp' },
  { k: 'attest', label: 'MEA / Embassy attestation', steps: [0, 5, 6, 7], pricing: 'none', addons: ['mea'], icon: 'shield' },
  { k: 'typing', label: 'Typing & DTP', steps: [0, 2, 3, 6, 7], pricing: 'typing', icon: 'jobs' },
  { k: 'visa', label: 'Visa / Passport service', steps: [0, 2, 6, 7], pricing: 'visa', icon: 'globe' },
  { k: 'other', label: 'Other service', steps: [0, 6, 7], pricing: 'manual', icon: 'star' }
];
export const svc = k => SERVICES.find(s => s.k === k) || SERVICES[5];
export const LANGS = [['ML', 'Malayalam'], ['EN', 'English'], ['AR', 'Arabic'], ['HI', 'Hindi'], ['TA', 'Tamil'], ['UR', 'Urdu'], ['FR', 'French'], ['DE', 'German'], ['OT', 'Other']];
export const langName = k => (LANGS.find(l => l[0] === k) || [k, k])[1];
export const PAY_MODES = ['Cash', 'UPI', 'Card', 'Bank transfer'];
export const ROLES = {
  owner: { label: 'Owner / Admin', desc: 'Full access, settings, users' },
  front: { label: 'Front desk', desc: 'Jobs, customers, bills, appointments' },
  accountant: { label: 'Accountant', desc: 'Money, expenses, staff & payroll, reports' },
  delivery: { label: 'Delivery staff', desc: 'Deliveries & cash collection only' }
};
export const ACCESS = {
  owner: ['dash', 'jobs', 'job', 'new', 'customers', 'customer', 'money', 'expenses', 'staff', 'stock', 'freelancers', 'appts', 'reports', 'settings', 'delivery', 'more', 'help'],
  front: ['dash', 'jobs', 'job', 'new', 'customers', 'customer', 'money', 'stock', 'appts', 'delivery', 'more', 'help', 'settings'],
  accountant: ['dash', 'jobs', 'job', 'customers', 'customer', 'money', 'expenses', 'staff', 'stock', 'freelancers', 'reports', 'more', 'help', 'settings'],
  delivery: ['delivery', 'help', 'settings']
};
const READS = {
  owner: COLS,
  front: ['customers', 'jobs', 'payments', 'items', 'freelancers', 'appointments'],
  accountant: ['customers', 'jobs', 'payments', 'expenses', 'staff', 'attendance', 'items', 'freelancers', 'appointments'],
  delivery: ['customers', 'jobs']
};
export const role = () => S.me?.role || 'owner';
export const can = view => (ACCESS[role()] || []).includes(view);
export const canRead = c => (READS[role()] || []).includes(c);

export const DOC_TYPES = ['Birth certificate', 'Marriage certificate', 'Death certificate', 'Degree certificate', 'Mark list / Transcript', 'Experience certificate', 'Police clearance certificate', 'Driving licence', 'Passport', 'Aadhaar card', 'Affidavit', 'Power of attorney', 'Sale deed', 'Rental agreement', 'Medical report', 'Court document', 'Commercial invoice', 'Bank statement'];

export function defaultSettings(o = {}) {
  return {
    bizName: o.bizName || 'TRANSOVIA', tagline: 'Legal Translation Services', address: 'Puthanathani, Malappuram, Kerala',
    phone: o.phone || '', whatsapp: '', email: '', hours: 'Mon–Sat · 9:00 AM – 7:30 PM', upi: '', upiName: '',
    gstOn: false, gstin: '', gstRate: 18, jobPrefix: 'TRV-', startJobNo: 1001, nextJobNo: 1001, openingCash: 0,
    langRates: { ML: 450, EN: 450, HI: 450, TA: 450, AR: 600, UR: 600, FR: 1200, DE: 1200, OT: 1000 },
    typingRates: { EN: 40, ML: 50, OT: 60 }, visaFee: 350, urgentPct: 50,
    addons: [
      { k: 'notary', label: 'Notary attestation', price: 300, stage: 4 },
      { k: 'mea', label: 'MEA attestation (service)', price: 1500, stage: 5 },
      { k: 'embassy', label: 'Embassy attestation (service)', price: 3500, stage: 5 },
      { k: 'lamination', label: 'Lamination', price: 30, stage: null },
      { k: 'courier', label: 'Courier / doorstep delivery', price: 100, stage: null }
    ],
    expenseCats: ['Rent', 'Salaries', 'Salary advance', 'Govt / embassy fees', 'Notary fees', 'Freelancer payout', 'Stationery & toner', 'Electricity & internet', 'Courier & travel', 'Refreshments', 'Maintenance', 'Other'],
    templates: {
      received: 'Dear {name}, we have received your {document}. Job No: {job}. Expected ready: {due}. Total {total}, paid {paid}. {link}\n– {biz}, {phone}',
      progress: 'Dear {name}, update on Job {job}: your document is now at "{stage}". {link}\n– {biz}',
      ready: 'Dear {name}, your Job {job} ({document}) is READY for collection. Balance due: {balance}. {upi}\n– {biz}, {phone}',
      reminder: 'Dear {name}, a gentle reminder that {balance} is pending for Job {job}. {upi}\nThank you – {biz}',
      receipt: 'Payment received: {amount} for Job {job} ({mode}). Balance: {balance}. Thank you – {biz}',
      delivered: 'Dear {name}, Job {job} has been delivered. Thank you for choosing {biz}!',
      appointment: 'Dear {name}, your appointment at {biz} is confirmed for {date} at {time}. Purpose: {purpose}. Call {phone} to change.'
    },
    billFooter: 'Govt. / embassy fees are charged at actuals. Please bring this memo when collecting documents.',
    pinHash: o.pinHash || '', ownerName: o.ownerName || 'Owner', createdAt: new Date().toISOString()
  };
}
export const ST = () => S.settings || defaultSettings();

// ---------- domain helpers ----------
export const jobBalance = j => Math.max(0, (j.total || 0) - (j.paid || 0));
export const jobStage = j => j.steps[j.cur] ?? 0;
export const isDone = j => jobStage(j) === 7;
export const isReadyOrDone = j => jobStage(j) >= 6;
export const isOverdue = j => !isReadyOrDone(j) && j.due && j.due < today();
export const custJobs = cid => all('jobs').filter(j => j.customerId === cid);
export function findCustomerByPhone(p) {
  const d = String(p || '').replace(/\D/g, '').slice(-10); if (d.length < 10) return null;
  return all('customers').find(c => String(c.phone || '').replace(/\D/g, '').slice(-10) === d) || null;
}
export function estimate(f) {
  const st = ST(), s = svc(f.service), lines = [];
  const pages = Math.max(1, Number(f.pages) || 1);
  let base = 0;
  if (s.pricing === 'lang') {
    const r = Math.max(st.langRates[f.from] || 0, st.langRates[f.to] || 0);
    base = r * pages; lines.push({ label: `Translation ${f.from}→${f.to} · ${pages} pg × ₹${r}`, amount: base });
  } else if (s.pricing === 'typing') {
    const r = st.typingRates[f.from] ?? st.typingRates.OT; base = r * pages;
    lines.push({ label: `Typing (${langName(f.from)}) · ${pages} pg × ₹${r}`, amount: base });
  } else if (s.pricing === 'visa') { base = st.visaFee; lines.push({ label: 'Visa / passport service charge', amount: base }); }
  else if (s.pricing === 'manual' && Number(f.manual)) { base = Number(f.manual); lines.push({ label: 'Service charge', amount: base }); }
  if (f.urgent && base) lines.push({ label: `Urgent surcharge ${st.urgentPct}%`, amount: Math.round(base * st.urgentPct / 100) });
  const addons = new Set([...(f.addons || []), ...(s.addons || [])]);
  st.addons.forEach(a => { if (addons.has(a.k)) lines.push({ label: a.label, amount: Number(a.price) || 0 }); });
  if (Number(f.extra)) lines.push({ label: f.extraLabel || 'Additional charge', amount: Number(f.extra) });
  let sub = lines.reduce((a, l) => a + l.amount, 0);
  if (Number(f.discount)) { lines.push({ label: 'Discount', amount: -Number(f.discount) }); sub -= Number(f.discount); }
  let tax = 0; if (st.gstOn && sub > 0) { tax = Math.round(sub * st.gstRate / 100); lines.push({ label: `GST ${st.gstRate}%`, amount: tax, tax: true }); }
  const govt = Number(f.govt) || 0; if (govt) lines.push({ label: 'Govt / embassy fees (at actuals)', amount: govt, govt: true });
  const stepSet = new Set(s.steps); st.addons.forEach(a => { if (addons.has(a.k) && a.stage != null) stepSet.add(a.stage); });
  return { lines, total: Math.max(0, sub + tax + govt), steps: [...stepSet].sort((a, b) => a - b), addons: [...addons] };
}
export function trackData(j) {
  const st = ST();
  return { no: j.no, name: (j.name || '').split(' ')[0], doc: j.doc, service: svc(j.service).label, steps: j.steps.map(i => STAGES[i]), cur: j.cur,
    history: (j.history || []).map(h => ({ stage: STAGES[h.stage], at: h.at })), due: j.due, total: j.total || 0, paid: j.paid || 0,
    biz: st.bizName, phone: st.phone, whatsapp: st.whatsapp || st.phone, upi: st.upi, upiName: st.upiName || st.bizName, hours: st.hours, updatedAt: new Date().toISOString() };
}
export const trackUrl = j => S.mode === 'cloud' && j.trackToken ? new URL('track.html?t=' + j.trackToken, location.href).href : '';

// ---------- device (local) backend ----------
const LS = 'transovia:';
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { alert('Could not save on this device: storage is full. Download a backup and switch to Cloud mode.'); return false; } };
const device = {
  async init() {
    COLS.forEach(c => (lsGet(LS + c) || []).forEach(o => S[c].set(o.id, o)));
    S.settings = lsGet(LS + 'settings'); S.setupDone = !!S.settings;
    S.team = all('staff').filter(s => s.active !== false).map(s => s.name);
    S.me = S.settings && sessionStorage.getItem(LS + 'unlocked') === '1' ? { uid: 'local', name: S.settings.ownerName, role: 'owner' } : null;
    S.ready = true; changed();
  },
  persist(c) { lsSet(LS + c, all(c)); },
  async batch(ops) {
    const t = new Set();
    ops.forEach(([op, c, o]) => { if (c === 'track') return; op === 'put' ? S[c].set(o.id, o) : S[c].delete(o); t.add(c); });
    t.forEach(c => this.persist(c)); if (t.has('staff')) S.team = all('staff').filter(s => s.active !== false).map(s => s.name); changed();
  },
  async saveSettings(s) { S.settings = s; lsSet(LS + 'settings', s); changed(); },
  async saveTeam() {},
  async nextJobNo() { const s = { ...ST() }; const n = Math.max(s.nextJobNo || 0, s.startJobNo || 1001); s.nextJobNo = n + 1; await this.saveSettings(s); return (s.jobPrefix || 'TRV-') + n; },
  async setup({ bizName, ownerName, pin, phone }) { const pinHash = await shaPin(pin); await this.saveSettings(defaultSettings({ bizName, ownerName, pinHash, phone })); S.setupDone = true; this.unlock(); },
  async login(pin) { if ((await shaPin(pin)) !== ST().pinHash) throw new Error('Wrong PIN'); this.unlock(); },
  unlock() { sessionStorage.setItem(LS + 'unlocked', '1'); S.me = { uid: 'local', name: ST().ownerName, role: 'owner' }; changed(); },
  async logout() { sessionStorage.removeItem(LS + 'unlocked'); S.me = null; changed(); },
  usage() { let b = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(LS)) b += (localStorage.getItem(k) || '').length * 2; } return b; },
  async wipe() { Object.keys(localStorage).filter(k => k.startsWith(LS)).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); location.reload(); }
};
async function shaPin(pin) { const { sha } = await import('./util.js'); return sha('transovia|' + pin); }

// ---------- cloud (Firebase) backend ----------
const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
const cloud = {
  unsubs: [],
  async init() {
    const [A, Au, F] = await Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js')]);
    Object.assign(this, { A, Au, F });
    this.app = A.initializeApp(firebaseConfig);
    this.auth = Au.getAuth(this.app);
    try { this.db = F.initializeFirestore(this.app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
    catch { this.db = F.getFirestore(this.app); }
    try { const sd = await F.getDoc(F.doc(this.db, 'meta', 'setup')); S.setupDone = sd.exists(); } catch { S.setupDone = true; }
    Au.onAuthStateChanged(this.auth, u => this.onUser(u));
  },
  async onUser(u) {
    if (this.settingUp) return;
    this.stop();
    if (!u) { S.me = null; S.ready = true; changed(); return; }
    try {
      const ud = await this.F.getDoc(this.F.doc(this.db, 'users', u.uid));
      if (!ud.exists() || ud.data().active === false) { S.authError = 'This login is not active. Please ask the owner to enable it.'; await this.Au.signOut(this.auth); return; }
      S.me = { uid: u.uid, email: u.email, ...ud.data() }; S.authError = '';
      this.listen();
    } catch (e) { S.authError = 'Could not load your account (' + (e.code || e.message) + ').'; S.me = null; }
    S.ready = true; changed();
  },
  listen() {
    const F = this.F, db = this.db, since = ymd(new Date(Date.now() - 400 * 864e5));
    const col = c => F.collection(db, c);
    const Q = { customers: col('customers'), staff: col('staff'), items: col('items'), freelancers: col('freelancers'),
      jobs: F.query(col('jobs'), F.where('createdDate', '>=', since)), payments: F.query(col('payments'), F.where('date', '>=', since)),
      expenses: F.query(col('expenses'), F.where('date', '>=', since)), attendance: F.query(col('attendance'), F.where('date', '>=', since)),
      appointments: F.query(col('appointments'), F.where('date', '>=', since)), users: col('users') };
    const pend = {};
    Object.entries(Q).forEach(([c, q]) => {
      if (!canRead(c)) return;
      this.unsubs.push(F.onSnapshot(q, { includeMetadataChanges: true }, snap => {
        snap.docChanges().forEach(ch => ch.type === 'removed' ? S[c].delete(ch.doc.id) : S[c].set(ch.doc.id, { ...ch.doc.data(), id: ch.doc.id }));
        pend[c] = snap.metadata.hasPendingWrites; S.pending = Object.values(pend).some(Boolean); S.fromCache = snap.metadata.fromCache; changed();
      }, err => { console.warn(c, err); window.dispatchEvent(new CustomEvent('app-error', { detail: 'Sync problem (' + c + '): ' + err.code })); }));
    });
    this.unsubs.push(F.onSnapshot(F.doc(db, 'settings', 'main'), d => { S.settings = d.exists() ? { ...defaultSettings(), ...d.data() } : defaultSettings(); changed(); }));
    this.unsubs.push(F.onSnapshot(F.doc(db, 'meta', 'team'), d => { S.team = d.exists() ? d.data().names || [] : []; changed(); }, () => {}));
  },
  stop() { this.unsubs.forEach(u => u()); this.unsubs = []; COLS.forEach(c => S[c].clear()); },
  clean(o) { const x = {}; Object.entries(o).forEach(([k, v]) => { if (v !== undefined) x[k] = v; }); delete x.id; return x; },
  async batch(ops) {
    const F = this.F, b = F.writeBatch(this.db);
    ops.forEach(([op, c, o]) => {
      const ref = F.doc(this.db, c, op === 'put' ? o.id : o);
      if (op === 'put') { b.set(ref, this.clean(o)); if (c !== 'track') S[c].set(o.id, o); } else { b.delete(ref); if (c !== 'track') S[c].delete(o); }
    });
    changed();
    b.commit().catch(e => window.dispatchEvent(new CustomEvent('app-error', { detail: 'Not saved: ' + (e.code === 'permission-denied' ? 'your role is not allowed to do this' : e.message) })));
  },
  async saveSettings(s) { S.settings = s; changed(); return this.F.setDoc(this.F.doc(this.db, 'settings', 'main'), this.clean(s)); },
  async saveTeam(names) { return this.F.setDoc(this.F.doc(this.db, 'meta', 'team'), { names }).catch(() => {}); },
  async nextJobNo() {
    const F = this.F, ref = F.doc(this.db, 'counters', 'jobs'), st = ST();
    if (!navigator.onLine) return (st.jobPrefix || 'TRV-') + 'X' + Date.now().toString(36).slice(-5).toUpperCase();
    return F.runTransaction(this.db, async tx => {
      const d = await tx.get(ref); const n = Math.max(d.exists() ? d.data().next : 0, st.startJobNo || 1001);
      tx.set(ref, { next: n + 1 }); return (st.jobPrefix || 'TRV-') + n;
    });
  },
  async setup({ bizName, ownerName, email, password, phone }) {
    this.settingUp = true;
    try {
      const cr = await this.Au.createUserWithEmailAndPassword(this.auth, email, password);
      const F = this.F, b = F.writeBatch(this.db);
      b.set(F.doc(this.db, 'users', cr.user.uid), { name: ownerName, email, role: 'owner', active: true, createdAt: new Date().toISOString() });
      b.set(F.doc(this.db, 'meta', 'setup'), { done: true, at: new Date().toISOString() });
      b.set(F.doc(this.db, 'settings', 'main'), this.clean(defaultSettings({ bizName, ownerName, phone })));
      await b.commit(); S.setupDone = true;
    } finally { this.settingUp = false; }
    await this.onUser(this.auth.currentUser);
  },
  async login(email, password) { await this.Au.signInWithEmailAndPassword(this.auth, email, password); },
  async reset(email) { await this.Au.sendPasswordResetEmail(this.auth, email); },
  async logout() { await this.Au.signOut(this.auth); },
  async addUser({ name, email, password, role }) {
    const sec = this.A.initializeApp(firebaseConfig, 'sec-' + Date.now());
    const sa = this.Au.initializeAuth(sec, { persistence: this.Au.inMemoryPersistence });
    try {
      const cr = await this.Au.createUserWithEmailAndPassword(sa, email, password);
      await this.F.setDoc(this.F.doc(this.db, 'users', cr.user.uid), { name, email, role, active: true, createdAt: new Date().toISOString() });
    } finally { try { await this.Au.signOut(sa); await this.A.deleteApp(sec); } catch {} }
  },
  usage() { return 0; },
  projectId: () => firebaseConfig?.projectId || ''
};

const hasConfig = !!(firebaseConfig && firebaseConfig.apiKey && !String(firebaseConfig.apiKey).startsWith('PASTE'));
S.mode = hasConfig ? 'cloud' : 'device';
export const DB = hasConfig ? cloud : device;
window.addEventListener('online', () => { S.online = true; changed(); });
window.addEventListener('offline', () => { S.online = false; changed(); });

// ---------- write helpers ----------
const stamp = o => ({ ...o, updatedAt: new Date().toISOString(), updatedBy: S.me?.name || '' });
export const put = (c, o) => DB.batch([['put', c, stamp({ id: o.id || uid(), createdAt: o.createdAt || new Date().toISOString(), ...o })]]);
export const del = (c, id) => DB.batch([['del', c, id]]);
export const batch = ops => DB.batch(ops.map(([op, c, o]) => op === 'put' ? ['put', c, c === 'track' ? o : stamp({ id: o.id || uid(), createdAt: o.createdAt || new Date().toISOString(), ...o })] : [op, c, o]));
export const trackOp = j => S.mode === 'cloud' && j.trackToken ? [['put', 'track', { id: j.trackToken, ...trackData(j) }]] : [];
export const newToken = () => randToken(22);

// ---------- backup ----------
export function backupJSON() {
  const out = { app: 'TRANSOVIA ERP', version: 1, exportedAt: new Date().toISOString(), mode: S.mode, settings: S.settings };
  COLS.filter(c => c !== 'users').forEach(c => (out[c] = all(c)));
  return JSON.stringify(out, null, 1);
}
export async function restoreJSON(data) {
  if (data.app !== 'TRANSOVIA ERP') throw new Error('This is not a TRANSOVIA backup file');
  const ops = [];
  COLS.filter(c => c !== 'users').forEach(c => (data[c] || []).forEach(o => ops.push(['put', c, o])));
  for (let i = 0; i < ops.length; i += 400) await DB.batch(ops.slice(i, i + 400));
  if (data.settings) await DB.saveSettings({ ...defaultSettings(), ...data.settings, pinHash: ST().pinHash || data.settings.pinHash });
  return ops.length;
}

// ---------- sample data for a trial run (device mode) ----------
export async function loadSample() {
  const t = today(), d = n => addDays(t, n), iso = (n, h = 10, m = 0) => { const x = new Date(d(n) + 'T00:00:00'); x.setHours(h, m); return x.toISOString(); };
  const C = [['Muhammed Shafi', '9847021456', 'Kottakkal', 'Individual'], ['Adv. Rajeev & Associates', '9447011290', 'Tirur', 'Advocate'], ['Gulf Line Travels', '9495377120', 'Valanchery', 'Agency'], ['Fathima Rinsha', '9562288310', 'Valanchery', 'Individual'], ['Abdul Latheef', '9745630122', 'Tirur', 'Individual'], ['Al Noor Hajj & Umrah', '9048022356', 'Puthanathani', 'Agency'], ['Anjali Menon', '9496355018', 'Puthanathani', 'Individual'], ['Sneha Nair', '8129544602', 'Kuttippuram', 'Individual'], ['Noushad P', '9895570231', 'Edappal', 'Individual'], ['Rashid K', '9037211874', 'Athavanad', 'Individual']]
    .map((c, i) => ({ id: 'c' + i, name: c[0], phone: c[1], place: c[2], type: c[3], createdAt: iso(-60 + i) }));
  const ops = C.map(c => ['put', 'customers', c]);
  const st = ST(); let no = st.nextJobNo || 1001;
  const J = [[0, 'Birth certificate', 'cert', 'ML', 'AR', 2, ['mea', 'embassy'], 5, 2, 6500, 'Sajna K', 'Ajmal P', -3],
    [3, 'Degree certificate', 'cert', 'EN', 'AR', 3, [], 1, 1, 2700, 'Dr. Haris M', 'Nihal T', -1], [4, 'Marriage certificate', 'cert', 'ML', 'AR', 1, ['mea'], 0, 6, 2000, '', '', 0],
    [6, 'Affidavit', 'typing', 'EN', 'EN', 2, [], 1, 0, 0, '', 'Ajmal P', -1], [9, 'Passport', 'visa', 'EN', 'EN', 1, [], 1, 0, 350, '', 'Shameema V', 0],
    [7, 'Driving licence', 'cert', 'EN', 'DE', 1, [], 3, 3, 500, 'Anoop R', 'Nihal T', -2], [8, 'Police clearance certificate', 'cert', 'EN', 'AR', 1, [], 5, -1, 0, 'Sajna K', 'Ajmal P', -5],
    [1, 'Sale deed', 'typing', 'ML', 'ML', 14, [], 3, -3, 980, '', 'Nihal T', -9], [2, 'Experience certificate', 'trans', 'EN', 'AR', 2, [], 5, -2, 0, 'Sajna K', 'Ajmal P', -12],
    [5, 'Commercial invoice', 'trans', 'EN', 'AR', 4, [], 2, 2, 1000, 'Dr. Haris M', 'Nihal T', -2], [0, 'Mark list / Transcript', 'trans', 'ML', 'EN', 3, [], 5, -20, 1350, 'Sajna K', 'Ajmal P', -24],
    [3, 'Medical report', 'trans', 'EN', 'AR', 2, [], 5, -30, 1200, 'Sajna K', 'Nihal T', -35]];
  J.forEach((r, i) => {
    const c = C[r[0]], e = estimate({ service: r[2], from: r[3], to: r[4], pages: r[5], addons: r[6], govt: r[6].length ? 1200 : 0 });
    const cur = Math.min(r[7], e.steps.length - 1), created = r[12], id = 'j' + i, jn = (st.jobPrefix || 'TRV-') + (no++);
    const total = e.total, paid = Math.min(total, r[9]);
    const history = e.steps.slice(0, cur + 1).map((s, k) => ({ stage: s, at: iso(created + Math.min(k, -created), 10 + k, 15), by: 'Shameema V' }));
    ops.push(['put', 'jobs', { id, no: jn, customerId: c.id, name: c.name, phone: c.phone, place: c.place, doc: r[1], service: r[2], from: r[3], to: r[4], pages: r[5], urgent: false, addons: e.addons, lines: e.lines, total, paid, steps: e.steps, cur, due: d(r[8]), translator: r[10], typist: r[11], delivery: i % 3 === 0 ? 'doorstep' : 'counter', history, createdAt: iso(created, 10, 5), createdDate: d(created), notes: '', freelancerId: r[10] === 'Dr. Haris M' ? 'f0' : r[10] === 'Anoop R' ? 'f1' : '', flAmount: r[10] === 'Dr. Haris M' ? 250 * r[5] : r[10] === 'Anoop R' ? 700 * r[5] : 0, flPaid: false, ...(e.steps[cur] === 7 ? { deliveredAt: history.at(-1).at } : {}) }]);
    if (paid) ops.push(['put', 'payments', { id: 'p' + i, jobId: id, jobNo: jn, customerId: c.id, name: c.name, amount: paid, mode: i % 2 ? 'Cash' : 'UPI', date: d(Math.max(created, -6 + (i % 7))), at: iso(Math.max(created, -6 + (i % 7)), 11 + (i % 6), 10), by: 'Shameema V', note: '' }]);
  });
  [['Rent', 18000, -20, 'Bank transfer'], ['Stationery & toner', 2500, 0, 'Cash'], ['Courier & travel', 420, 0, 'UPI'], ['Notary fees', 1200, -1, 'Cash'], ['Electricity & internet', 2140, -8, 'UPI'], ['Govt / embassy fees', 3600, -3, 'UPI'], ['Refreshments', 260, -2, 'Cash']]
    .forEach((x, i) => ops.push(['put', 'expenses', { id: 'e' + i, category: x[0], amount: x[1], date: d(x[2]), mode: x[3], note: '', createdAt: iso(x[2], 15) }]));
  [['Shameema V', 'Front desk', '9846012345', 14000], ['Sajna K', 'Translator (AR / EN)', '9846023456', 18000], ['Ajmal P', 'Typist · DTP', '9846034567', 13000], ['Nihal T', 'Typist', '9846045678', 12000], ['Hiba N', 'Accountant', '9846056789', 14500], ['Riyas M', 'Delivery', '9846067890', 11000]]
    .forEach((x, i) => { ops.push(['put', 'staff', { id: 's' + i, name: x[0], role: x[1], phone: x[2], salary: x[3], joinDate: d(-400), active: true }]); ops.push(['put', 'attendance', { id: t + '_s' + i, date: t, staffId: 's' + i, status: i === 3 ? 'A' : i === 2 ? 'L' : 'P' }]); });
  [['A4 bond paper (75 GSM)', 'reams', 2, 5], ['Legal size paper', 'reams', 8, 4], ['Court fee stamps ₹10', 'nos', 40, 50], ['Toner – HP 88A', 'nos', 1, 2], ['Lamination pouches', 'nos', 180, 100], ['A4 envelopes', 'nos', 95, 50], ['Stamp pad ink', 'bottles', 3, 2]]
    .forEach((x, i) => ops.push(['put', 'items', { id: 'i' + i, name: x[0], unit: x[1], qty: x[2], reorder: x[3] }]));
  [['Dr. Haris M', 'AR · UR', 250, '9447099887'], ['Anoop R', 'DE', 700, '9447088776'], ['Marie Thomas', 'FR', 700, '9447077665'], ['Revathi S', 'TA · HI', 200, '9447066554']]
    .forEach((x, i) => ops.push(['put', 'freelancers', { id: 'f' + i, name: x[0], langs: x[1], rate: x[2], phone: x[3] }]));
  [['09:30', 'Fathima Rinsha', '9562288310', 'Document submission', 0], ['11:00', 'Adv. Rajeev', '9447011290', 'Court documents typing', 0], ['16:30', 'Shabeer Ali', '9895011223', 'Embassy attestation enquiry', 0], ['10:00', 'Al Noor Hajj & Umrah', '9048022356', 'Bulk visa documents', 1]]
    .forEach((x, i) => ops.push(['put', 'appointments', { id: 'a' + i, date: d(x[4]), time: x[0], name: x[1], phone: x[2], purpose: x[3], status: 'booked' }]));
  ops.forEach(o => { o[2].createdAt = o[2].createdAt || new Date().toISOString(); });
  await DB.batch(ops);
  await DB.saveSettings({ ...ST(), nextJobNo: no });
}
