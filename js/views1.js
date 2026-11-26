import { esc, icon, money, fmtDay, fmtDate, fmtTime, today, addDays, digits, prettyPhone, uid, num, sum, greeting, telLink, waLink, monthKey, daysBetween } from './util.js';
import { S, ST, STAGES, SERVICES, LANGS, DOC_TYPES, PAY_MODES, svc, all, get, put, del, batch, trackOp, trackUrl, estimate, jobBalance, jobStage, isDone, isOverdue, isReadyOrDone, findCustomerByPhone, custJobs, DB, newToken, canRead, role, langName, can } from './store.js';
import { toast, openModal, closeModal, modalHead, formModal, confirmBox, barChart, sparkline, emptyArt } from './ui.js';
import { stageChip, jobCard, avatar, paymentModal, sendWA, printMemo, printToken, contactBtns, sectionHead, statTile, qrSVG } from './common.js';

export const V = {}, ACT = {}, LIVE = {}, PAGEFORM = {};
const go = h => (location.hash = h);

// ================= DASHBOARD =================
V.dash = {
  title: 'Dashboard',
  render() {
    const st = ST(), t = today(), pays = canRead('payments') ? all('payments') : [];
    const todayPays = pays.filter(p => p.date === t), coll = sum(todayPays, p => p.amount);
    const byMode = m => sum(todayPays.filter(p => p.mode === m), p => p.amount);
    const days = [...Array(7)].map((_, i) => addDays(t, i - 6));
    const series = days.map(d => sum(pays.filter(p => p.date === d), p => p.amount));
    const jobs = all('jobs'), open = jobs.filter(j => !isDone(j));
    const due = open.filter(j => !isReadyOrDone(j) && j.due && j.due <= t);
    const toCollect = sum(jobs, jobBalance);
    const month = sum(pays.filter(p => monthKey(p.date) === monthKey(t)), p => p.amount);
    const pipe = [0, 1, 2, 3, 4, 5, 6].map(i => ({ i, n: open.filter(j => jobStage(j) === i).length }));
    const low = all('items').filter(x => Number(x.qty) < Number(x.reorder));
    const appts = all('appointments').filter(a => a.date === t && a.status !== 'cancelled').sort((a, b) => a.time.localeCompare(b.time));
    const attn = [
      ...due.slice(0, 4).map(j => ({ ic: 'clock', tone: 'bad', text: `${j.no} · ${j.name} — ${j.due < t ? 'overdue since ' + fmtDay(j.due) : 'due today'}`, href: '#/job/' + j.id })),
      ...open.filter(j => jobStage(j) === 5 && j.history?.length && daysBetween(j.history.at(-1).at.slice(0, 10), t) >= 7).slice(0, 2).map(j => ({ ic: 'shield', tone: 'warn', text: `${j.no} at attestation for ${daysBetween(j.history.at(-1).at.slice(0, 10), t)} days`, href: '#/job/' + j.id })),
      ...low.slice(0, 2).map(x => ({ ic: 'box', tone: 'warn', text: `${x.name} low — ${x.qty} ${x.unit} left`, href: '#/stock' })),
      ...jobs.filter(j => jobBalance(j) && isDone(j)).slice(0, 2).map(j => ({ ic: 'rupee', tone: 'warn', text: `${j.name} owes ${money(jobBalance(j))} (delivered job ${j.no})`, href: '#/job/' + j.id }))
    ];
    const recent = [...jobs].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 5);
    return `
    <section class="hero">
      <div class="hero-art" aria-hidden="true">${heroArt()}</div>
      <div class="hero-txt"><span class="eyebrow">${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
      <h1>${greeting()}, ${esc((S.me?.name || 'there').split(' ')[0])}</h1>
      ${canRead('payments') ? `<div class="hero-num"><span>Collected today</span><b>${money(coll)}</b><em>${todayPays.length} payment${todayPays.length === 1 ? '' : 's'}</em></div>
      <div class="hero-split"><span>Cash <b>${money(byMode('Cash'))}</b></span><span>UPI <b>${money(byMode('UPI'))}</b></span><span>Card/Bank <b>${money(byMode('Card') + byMode('Bank transfer'))}</b></span></div>` : ''}
      </div>
      ${canRead('payments') ? `<div class="hero-spark"><small>Last 7 days</small>${sparkline(series, 150, 46)}</div>` : ''}
    </section>
    <div class="stats">
      ${statTile('Open jobs', open.length, `${pipe[6].n} ready to deliver`, 'jobs')}
      ${statTile('Due / overdue', due.length, due.length ? 'needs action today' : 'all on track', 'clock', due.length ? 'bad' : 'good')}
      ${statTile('To collect', money(toCollect), `${jobs.filter(jobBalance).length} jobs with balance`, 'rupee', 'gold')}
      ${canRead('payments') ? statTile('This month', money(month), new Date().toLocaleDateString('en-IN', { month: 'long' }) + ' collections', 'chart') : ''}
    </div>
    <div class="cols">
      <div class="col-main">
        <div class="card pad">${sectionHead('Job pipeline', `<a class="link" href="#/jobs">All jobs ${icon('right')}</a>`)}
          <div class="pipe">${pipe.map(p => `<button class="pipe-st ${['s-new', 's-work', 's-work', 's-work', 's-work', 's-att', 's-ready'][p.i]}" data-act="jobsFilter" data-f="st${p.i}"><b>${p.n}</b><span>${STAGES[p.i]}</span></button>`).join('')}</div>
        </div>
        ${canRead('payments') ? `<div class="card pad">${sectionHead('Collections · last 7 days', `<a class="link" href="#/money">Day book ${icon('right')}</a>`)}${barChart(days.map((d, i) => ({ l: i === 6 ? 'Today' : new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' }), v: series[i] })))}</div>` : ''}
        <div class="card pad">${sectionHead('Recent jobs', `<a class="link" href="#/new">${icon('plus')} New job</a>`)}
          <div class="rows">${recent.map(j => `<a class="row" href="#/job/${j.id}">${avatar(j.name)}<div class="grow"><b>${esc(j.name)}</b><span class="muted">${esc(j.no)} · ${esc(j.doc)}</span></div>${stageChip(j)}</a>`).join('') || '<p class="muted">No jobs yet. Tap “New job” to add the first one.</p>'}</div></div>
      </div>
      <div class="col-side">
        <div class="card pad">${sectionHead('Quick actions')}
          <div class="quick">
            <a class="qa q1" href="#/new">${icon('plus')}<span>New job</span></a>
            <a class="qa q2" href="#/jobs">${icon('search')}<span>Find job</span></a>
            ${role() !== 'front' ? `<button class="qa q3" data-act="addExpense">${icon('expense')}<span>Add expense</span></button>` : `<a class="qa q3" href="#/customers">${icon('users')}<span>Customers</span></a>`}
            ${role() !== 'accountant' ? `<button class="qa q4" data-act="addAppt">${icon('calendar')}<span>Appointment</span></button>` : `<a class="qa q4" href="#/reports">${icon('chart')}<span>Reports</span></a>`}
          </div></div>
        <div class="card pad">${sectionHead('Needs attention')}
          <div class="attn">${attn.map(a => `<a class="at ${a.tone}" href="${a.href}">${icon(a.ic)}<span>${esc(a.text)}</span>${icon('right', 'chev')}</a>`).join('') || `<div class="allgood">${icon('shield')}<span>Nothing urgent. Everything is on track.</span></div>`}</div></div>
        ${canRead('appointments') ? `<div class="card pad">${sectionHead("Today's appointments", `<a class="link" href="#/appts">All ${icon('right')}</a>`)}
          <div class="rows">${appts.map(a => `<div class="row"><span class="time">${esc(a.time)}</span><div class="grow"><b>${esc(a.name)}</b><span class="muted">${esc(a.purpose)}</span></div></div>`).join('') || '<p class="muted">No appointments today.</p>'}</div></div>` : ''}
      </div>
    </div>`;
  }
};
const heroArt = () => `<svg viewBox="0 0 220 160" width="220" height="160"><g opacity=".9">
<circle cx="150" cy="70" r="58" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="2"/><ellipse cx="150" cy="70" rx="24" ry="58" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="2"/><path d="M92 70h116M100 40h100M100 100h100" stroke="rgba(255,255,255,.1)" stroke-width="2"/>
<rect x="104" y="44" width="58" height="74" rx="6" fill="rgba(255,255,255,.95)" transform="rotate(-8 133 81)"/><path d="M114 62h34M114 72h38M114 82h26" stroke="#C9D3E3" stroke-width="4" stroke-linecap="round" transform="rotate(-8 133 81)"/>
<rect x="132" y="52" width="58" height="74" rx="6" fill="#fff"/><path d="M142 70h36M142 80h38M142 90h24" stroke="#1F4A8A" stroke-width="4" stroke-linecap="round" opacity=".75"/>
<circle cx="182" cy="116" r="17" fill="#E6BE4F" stroke="#fff" stroke-width="3"/><path d="m174 116 5.5 5.5L190 111" stroke="#14305E" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;

// ================= JOBS =================
const JS = { f: 'open', q: '' };
const FILTERS = [['open', 'Open'], ['st0', 'Received'], ['work', 'In work'], ['st5', 'Attestation'], ['st6', 'Ready'], ['overdue', 'Overdue'], ['unpaid', 'Balance due'], ['done', 'Delivered'], ['all', 'All']];
const FN = {
  open: j => !isDone(j), all: () => true, done: isDone, overdue: isOverdue, unpaid: j => jobBalance(j) > 0, work: j => jobStage(j) >= 1 && jobStage(j) <= 4,
  st0: j => jobStage(j) === 0, st1: j => jobStage(j) === 1, st2: j => jobStage(j) === 2, st3: j => jobStage(j) === 3, st4: j => jobStage(j) === 4, st5: j => jobStage(j) === 5, st6: j => jobStage(j) === 6
};
ACT.jobsFilter = el => { JS.f = el.dataset.f; if (location.hash.startsWith('#/jobs')) window.__render(); else go('#/jobs'); };
LIVE.jobsSearch = el => { JS.q = el.value; document.querySelector('#jobList').innerHTML = jobsList(); };
function jobsList() {
  const q = JS.q.trim().toLowerCase(), fn = FN[JS.f] || FN.open;
  const list = all('jobs').filter(fn).filter(j => !q || [j.no, j.name, j.phone, j.doc, j.place].join(' ').toLowerCase().includes(q))
    .sort((a, b) => JS.f === 'done' || JS.f === 'all' ? (b.createdAt || '').localeCompare(a.createdAt || '') : (a.due || '9').localeCompare(b.due || '9'));
  return list.length ? `<div class="grid-cards">${list.slice(0, 300).map(jobCard).join('')}</div>${list.length > 300 ? '<p class="muted center">Showing first 300 — use search to narrow.</p>' : ''}` : emptyArt('No jobs here', q ? 'Nothing matches your search.' : 'Jobs in this group will appear here.', `<a class="btn primary" href="#/new">${icon('plus')}New job</a>`);
}
V.jobs = {
  title: 'Jobs',
  render() {
    const jobs = all('jobs');
    return `<div class="toolbar"><label class="search">${icon('search')}<input type="search" placeholder="Search job no., name, phone, document" value="${esc(JS.q)}" data-live="jobsSearch" aria-label="Search jobs"></label>
      ${can('new') ? `<a class="btn primary" href="#/new">${icon('plus')}New job</a>` : ''}</div>
    <div class="chips scroll">${FILTERS.map(([k, l]) => `<button class="fchip ${JS.f === k ? 'on' : ''}" data-act="jobsFilter" data-f="${k}">${l}<b>${jobs.filter(FN[k]).length}</b></button>`).join('')}</div>
    <div id="jobList">${jobsList()}</div>`;
  }
};

// ================= JOB DETAIL =================
V.job = {
  title: 'Job details', back: '#/jobs',
  render(id) {
    const j = get('jobs', id); if (!j) return emptyArt('Job not found', 'It may have been deleted, or is older than 13 months (see Reports → Export).', '<a class="btn" href="#/jobs">Back to jobs</a>');
    const s = jobStage(j), bal = jobBalance(j), nextS = j.cur < j.steps.length - 1 ? STAGES[j.steps[j.cur + 1]] : null;
    const pays = canRead('payments') ? all('payments').filter(p => p.jobId === j.id).sort((a, b) => (b.at || '').localeCompare(a.at || '')) : [];
    const hist = {}; (j.history || []).forEach(h => (hist[h.stage] = h));
    const tUrl = trackUrl(j), fl = j.freelancerId ? get('freelancers', j.freelancerId) : null;
    const isStaff = role() !== 'delivery';
    return `<div class="cols">
    <div class="col-main">
      <div class="card job-head">
        <div class="jh-top"><div><span class="jno big">${esc(j.no)}</span>${j.urgent ? ' <span class="chip s-urgent">Urgent</span>' : ''}</div>${stageChip(j)}</div>
        <div class="jh-cust">${avatar(j.name, 'lg')}<div class="grow"><h2>${esc(j.name)}</h2><span class="muted">${esc(prettyPhone(j.phone))}${j.place ? ' · ' + esc(j.place) : ''}</span></div>
          <div class="btns">${contactBtns(j.phone, j.name)}${j.customerId ? `<a class="btn sm ghost" href="#/customer/${j.customerId}">${icon('users')}Profile</a>` : ''}</div></div>
        <dl class="facts">
          <div><dt>Document</dt><dd>${esc(j.doc)}</dd></div><div><dt>Service</dt><dd>${esc(svc(j.service).label)}</dd></div>
          ${['trans', 'cert', 'typing'].includes(j.service) ? `<div><dt>Language</dt><dd>${j.service === 'typing' ? langName(j.from) : langName(j.from) + ' → ' + langName(j.to)}</dd></div>` : ''}
          <div><dt>Pages</dt><dd>${j.pages || 1}</dd></div><div><dt>Ready by</dt><dd class="${isOverdue(j) ? 'bad' : ''}">${fmtDate(j.due)}${isOverdue(j) ? ' · overdue' : ''}</dd></div>
          <div><dt>Delivery</dt><dd>${j.delivery === 'doorstep' ? 'Doorstep delivery' : 'Counter pickup'}</dd></div>
          <div><dt>Translator</dt><dd>${esc(fl ? fl.name + ' (freelance)' : j.translator || '—')}</dd></div><div><dt>Typist</dt><dd>${esc(j.typist || '—')}</dd></div>
          <div><dt>Received</dt><dd>${fmtDate(j.createdDate)} ${j.createdBy ? '· by ' + esc(j.createdBy) : ''}</dd></div>
        </dl>
        ${j.notes ? `<div class="note">${icon('pen')}<span>${esc(j.notes)}</span></div>` : ''}
        ${j.driveLink ? `<a class="filelink" href="${esc(j.driveLink)}" target="_blank" rel="noopener">${icon('link')}<span>Open document files (Drive)</span>${icon('right')}</a>` : ''}
        ${isStaff ? `<div class="btns end"><button class="btn sm ghost" data-act="editJob" data-id="${j.id}">${icon('edit')}Edit details</button>${role() === 'owner' ? `<button class="btn sm ghost danger-t" data-act="delJob" data-id="${j.id}">${icon('trash')}Delete</button>` : ''}</div>` : ''}
      </div>
      <div class="card pad">${sectionHead('Progress')}
        <ol class="timeline">${j.steps.map((st, i) => `<li class="${i < j.cur || isDone(j) ? 'done' : i === j.cur ? 'cur' : ''}"><span class="dot">${i < j.cur || isDone(j) ? icon('check') : ''}</span><div><b>${STAGES[st]}</b><small>${hist[st] && i <= j.cur ? new Date(hist[st].at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) + (hist[st].by ? ' · ' + esc(hist[st].by) : '') : i === j.cur ? 'In progress' : ''}</small></div></li>`).join('')}</ol>
        <div class="btns">
          ${nextS ? `<button class="btn primary" data-act="advance" data-id="${j.id}">${icon('right')}Move to “${nextS}”</button>` : `<span class="chip s-done">${icon('check')} Completed</span>`}
          ${j.cur > 0 && isStaff ? `<button class="btn ghost" data-act="stepBack" data-id="${j.id}">${icon('back1')}Step back</button>` : ''}
          <button class="btn wa" data-act="waUpdate" data-id="${j.id}">${icon('wa')}WhatsApp update</button>
        </div>
      </div>
    </div>
    <div class="col-side">
      <div class="card pad money-card">${sectionHead('Bill')}
        <div class="mc-lines">${(j.lines || []).map(l => `<div><span>${esc(l.label)}</span><b>${money(l.amount)}</b></div>`).join('')}</div>
        <div class="mc-tot"><div><span>Total</span><b>${money(j.total)}</b></div><div><span>Paid</span><b class="ok">${money(j.paid)}</b></div><div class="mc-bal ${bal ? '' : 'zero'}"><span>Balance</span><b>${money(bal)}</b></div></div>
        <div class="btns col">
          ${bal ? `<button class="btn primary" data-act="pay" data-id="${j.id}">${icon('rupee')}Record payment</button>` : ''}
          <div class="btns"><button class="btn ghost" data-act="printMemo" data-id="${j.id}">${icon('print')}${ST().gstOn ? 'Invoice' : 'Cash memo'}</button><button class="btn ghost" data-act="printToken" data-id="${j.id}">${icon('receipt')}Token</button></div>
          ${bal ? `<button class="btn ghost" data-act="waRemind" data-id="${j.id}">${icon('wa')}Send payment reminder</button>` : ''}
        </div>
        ${pays.length ? `<div class="paylist"><small>Payments</small>${pays.map(p => `<div><span>${fmtDay(p.date)} · ${esc(p.mode)}${p.by ? ' · ' + esc(p.by) : ''}</span><b>${money(p.amount)}</b>${['owner', 'accountant'].includes(role()) ? `<button class="icon-btn xs" data-act="delPayment" data-id="${p.id}" aria-label="Delete payment">${icon('trash')}</button>` : ''}</div>`).join('')}</div>` : ''}
      </div>
      ${tUrl ? `<div class="card pad track-card">${sectionHead('Customer tracking link')}<div class="tc">${qrSVG(tUrl, 3)}<div><p class="muted">Customer can open this link to see live status and pay by UPI. It is included in WhatsApp messages.</p><button class="btn sm ghost" data-act="copy" data-text="${esc(tUrl)}">${icon('copy')}Copy link</button></div></div></div>`
      : S.mode === 'device' ? `<div class="card pad hint-card">${icon('cloud')}<p>Customer tracking links work after the app is connected to the cloud (Settings → Data & storage).</p></div>` : ''}
    </div></div>`;
  }
};
ACT.advance = el => {
  const j = get('jobs', el.dataset.id); if (!j || j.cur >= j.steps.length - 1) return;
  const ns = j.steps[j.cur + 1];
  const doIt = () => {
    const nj = { ...j, cur: j.cur + 1, history: [...(j.history || []), { stage: ns, at: new Date().toISOString(), by: S.me?.name || '' }] };
    if (ns === 7) nj.deliveredAt = new Date().toISOString();
    batch([['put', 'jobs', nj], ...trackOp(nj)]);
    if (ns === 6 || ns === 7) notifyModal(nj, ns === 6 ? 'ready' : 'delivered');
    else toast('Moved to ' + STAGES[ns]);
  };
  if (ns === 7 && jobBalance(j) > 0) confirmBox('Balance still pending', `${j.name} still has ${money(jobBalance(j))} to pay. Mark as delivered anyway? The balance will stay in “To collect”.`, 'Mark delivered', doIt, 'primary');
  else doIt();
};
function notifyModal(j, key) {
  openModal(`<div class="m-form">${modalHead(key === 'ready' ? 'Job is ready' : 'Job delivered', j.no + ' · ' + j.name)}<div class="m-body center"><div class="big-ic ${key}">${icon(key === 'ready' ? 'check' : 'truck')}</div><p class="lead">Let ${esc(j.name.split(' ')[0])} know on WhatsApp?</p></div>
  <div class="m-foot"><span class="sp"></span><button class="btn ghost" data-act="closeModal">Not now</button><button class="btn wa" data-act="waSend" data-id="${j.id}" data-key="${key}">${icon('wa')}Send on WhatsApp</button></div></div>`);
}
ACT.waSend = el => { const j = get('jobs', el.dataset.id); closeModal(); if (j) sendWA(j, el.dataset.key); };
ACT.stepBack = el => {
  const j = get('jobs', el.dataset.id); if (!j || j.cur <= 0) return;
  const nj = { ...j, cur: j.cur - 1, history: [...(j.history || []), { stage: j.steps[j.cur - 1], at: new Date().toISOString(), by: S.me?.name || '', back: true }] };
  batch([['put', 'jobs', nj], ...trackOp(nj)]); toast('Moved back to ' + STAGES[nj.steps[nj.cur]]);
};
ACT.waUpdate = el => { const j = get('jobs', el.dataset.id); if (!j) return; const s = jobStage(j); sendWA(j, s === 0 ? 'received' : s === 6 ? 'ready' : s === 7 ? 'delivered' : 'progress'); };
ACT.waRemind = el => { const j = get('jobs', el.dataset.id); j && sendWA(j, 'reminder'); };
ACT.pay = el => { const j = get('jobs', el.dataset.id); j && paymentModal(j); };
ACT.printMemo = el => { const j = get('jobs', el.dataset.id); j && printMemo(j); };
ACT.printToken = el => { const j = get('jobs', el.dataset.id); j && printToken(j); };
ACT.copy = el => { navigator.clipboard?.writeText(el.dataset.text).then(() => toast('Link copied'), () => prompt('Copy this link', el.dataset.text)); };
ACT.delPayment = el => {
  const p = get('payments', el.dataset.id); if (!p) return;
  confirmBox('Delete payment?', `${money(p.amount)} on ${fmtDate(p.date)} will be removed and the job balance will increase.`, 'Delete', () => {
    const j = get('jobs', p.jobId); const ops = [['del', 'payments', p.id]];
    if (j) { const nj = { ...j, paid: Math.max(0, (j.paid || 0) - p.amount) }; ops.push(['put', 'jobs', nj], ...trackOp(nj)); }
    batch(ops); toast('Payment deleted');
  });
};
ACT.delJob = el => {
  const j = get('jobs', el.dataset.id);
  confirmBox('Delete this job?', `${j.no} (${j.name}) and its payments will be deleted permanently. This cannot be undone.`, 'Delete job', () => {
    batch([['del', 'jobs', j.id], ...all('payments').filter(p => p.jobId === j.id).map(p => ['del', 'payments', p.id]), ...(S.mode === 'cloud' && j.trackToken ? [['del', 'track', j.trackToken]] : [])]);
    toast('Job deleted'); go('#/jobs');
  });
};
ACT.editJob = el => {
  const j = get('jobs', el.dataset.id), fls = all('freelancers');
  const canMoney = ['owner', 'accountant'].includes(role());
  formModal({
    title: 'Edit job', sub: j.no,
    fields: [
      { k: 'doc', label: 'Document', value: j.doc, required: true, list: 'docTypes' },
      { k: 'due', label: 'Ready by', type: 'date', value: j.due, half: true },
      { k: 'pages', label: 'Pages', type: 'number', value: j.pages, half: true },
      { k: 'translator', label: 'Translator (staff)', value: j.translator, list: 'teamList', half: true },
      { k: 'typist', label: 'Typist', value: j.typist, list: 'teamList', half: true },
      { k: 'freelancerId', label: 'Freelance translator', type: 'select', options: [['', '— none —'], ...fls.map(f => [f.id, f.name + ' · ' + f.langs])], value: j.freelancerId || '', half: true },
      { k: 'flAmount', label: 'Freelancer payable (₹)', type: 'number', value: j.flAmount || '', half: true },
      { k: 'delivery', label: 'Delivery', type: 'select', options: [['counter', 'Counter pickup'], ['doorstep', 'Doorstep delivery']], value: j.delivery, half: true },
      { k: 'urgent', label: 'Urgent job', type: 'checkbox', value: j.urgent, half: true },
      ...(canMoney ? [{ k: 'total', label: 'Bill total (₹)', type: 'number', value: j.total, hint: 'Change only if the price was agreed differently. Bill lines stay as created.' }] : []),
      { k: 'driveLink', label: 'Document files link (Google Drive)', type: 'url', value: j.driveLink, placeholder: 'https://drive.google.com/...' },
      { k: 'notes', label: 'Notes', type: 'textarea', value: j.notes }
    ],
    onSubmit: fd => {
      const nj = { ...j, doc: fd.doc, due: fd.due, pages: num(fd.pages) || j.pages, translator: fd.translator, typist: fd.typist, freelancerId: fd.freelancerId, flAmount: num(fd.flAmount), delivery: fd.delivery, urgent: !!fd.urgent, driveLink: fd.driveLink, notes: fd.notes };
      if (canMoney && num(fd.total) !== j.total) { nj.total = num(fd.total); nj.lines = [...(j.lines || []).filter(l => !l.adjust), { label: 'Price adjustment', amount: num(fd.total) - sum((j.lines || []).filter(l => !l.adjust), l => l.amount), adjust: true }].filter(l => l.amount !== 0 || !l.adjust); }
      batch([['put', 'jobs', nj], ...trackOp(nj)]); closeModal(); toast('Job updated');
    }
  });
};

// ================= NEW JOB =================
V.new = {
  title: 'New job', noAuto: true, back: '#/jobs',
  render() {
    const st = ST(), fls = all('freelancers');
    const langOpts = sel => LANGS.map(([k, l]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${l}</option>`).join('');
    return `<form id="newjob" data-form="newjob" data-live="newjob" class="cols" novalidate autocomplete="off">
    <div class="col-main">
      <div class="card pad">${sectionHead('1 · Customer')}
        <div class="fgrid">
          <div class="fld half"><label for="nj_phone">Mobile number <span class="req">*</span></label><input id="nj_phone" name="phone" type="tel" inputmode="tel" placeholder="10-digit mobile" required></div>
          <div class="fld half"><label for="nj_name">Customer name <span class="req">*</span></label><input id="nj_name" name="name" required placeholder="Full name"></div>
          <div class="fld half"><label for="nj_place">Place</label><input id="nj_place" name="place" placeholder="e.g. Kottakkal"></div>
          <div class="fld half"><label for="nj_ctype">Customer type</label><select id="nj_ctype" name="ctype"><option>Individual</option><option>Advocate</option><option>Agency</option><option>Business</option></select></div>
        </div>
        <div id="custHint"></div>
      </div>
      <div class="card pad">${sectionHead('2 · Service')}
        <div class="svc-grid">${SERVICES.map((s, i) => `<label class="svc"><input type="radio" name="service" value="${s.k}" ${i === 0 ? 'checked' : ''}><span>${icon(s.icon)}<b>${s.label}</b></span></label>`).join('')}</div>
        <div class="fgrid mt">
          <div class="fld"><label for="nj_doc">Document <span class="req">*</span></label><input id="nj_doc" name="doc" list="docTypes" required placeholder="e.g. Birth certificate"></div>
          <div class="fld half" data-show="lang typing"><label for="nj_from" id="fromLab">From language</label><select id="nj_from" name="from">${langOpts('ML')}</select></div>
          <div class="fld half" data-show="lang"><label for="nj_to">To language</label><select id="nj_to" name="to">${langOpts('EN')}</select></div>
          <div class="fld half"><label for="nj_pages">Pages</label><div class="stepper"><button type="button" data-act="step" data-d="-1" aria-label="Fewer pages">−</button><input id="nj_pages" name="pages" type="number" min="1" value="1" inputmode="numeric"><button type="button" data-act="step" data-d="1" aria-label="More pages">+</button></div></div>
          <div class="fld half" data-show="manual"><label for="nj_manual">Service charge (₹)</label><input id="nj_manual" name="manual" type="number" inputmode="decimal" placeholder="0"></div>
          <label class="check half urgent"><input type="checkbox" name="urgent"><span>${icon('bolt')} Urgent (+${st.urgentPct}%)</span></label>
        </div>
        <h4 class="sub">Add-ons</h4>
        <div class="addons">${st.addons.map(a => `<label class="addon"><input type="checkbox" name="addons" value="${a.k}"><span><b>${esc(a.label)}</b><em>${money(a.price)}</em></span></label>`).join('')}</div>
        <div class="fgrid mt">
          <div class="fld half"><label for="nj_govt">Govt / embassy fees (₹)</label><input id="nj_govt" name="govt" type="number" inputmode="decimal" placeholder="At actuals"></div>
          <div class="fld half"><label for="nj_disc">Discount (₹)</label><input id="nj_disc" name="discount" type="number" inputmode="decimal" placeholder="0"></div>
        </div>
      </div>
      <div class="card pad">${sectionHead('3 · Work & delivery')}
        <div class="fgrid">
          <div class="fld half"><label for="nj_due">Ready by</label><input id="nj_due" name="due" type="date" value="${addDays(today(), 3)}"></div>
          <div class="fld half"><label>Delivery</label><div class="seg"><label><input type="radio" name="delivery" value="counter" checked><span>Counter pickup</span></label><label><input type="radio" name="delivery" value="doorstep"><span>Doorstep</span></label></div></div>
          <div class="fld half"><label for="nj_tr">Translator (staff)</label><input id="nj_tr" name="translator" list="teamList" placeholder="Optional"></div>
          <div class="fld half"><label for="nj_ty">Typist</label><input id="nj_ty" name="typist" list="teamList" placeholder="Optional"></div>
          ${fls.length ? `<div class="fld half"><label for="nj_fl">Freelance translator</label><select id="nj_fl" name="freelancerId"><option value="">— none —</option>${fls.map(f => `<option value="${f.id}" data-rate="${f.rate}">${esc(f.name)} · ${esc(f.langs)} · ₹${f.rate}/pg</option>`).join('')}</select></div>
          <div class="fld half"><label for="nj_fla">Freelancer payable (₹)</label><input id="nj_fla" name="flAmount" type="number" inputmode="decimal" placeholder="auto"></div>` : ''}
          <div class="fld"><label for="nj_drive">Document files link (optional)</label><input id="nj_drive" name="driveLink" type="url" placeholder="Google Drive folder link for scans"></div>
          <div class="fld"><label for="nj_notes">Notes</label><textarea id="nj_notes" name="notes" rows="2" placeholder="Special instructions, original documents received, etc."></textarea></div>
        </div>
      </div>
    </div>
    <div class="col-side"><div class="card pad est sticky">${sectionHead('Estimate')}
      <div id="estLines"></div>
      <div class="fgrid mt">
        <div class="fld half"><label for="nj_adv">Advance received (₹)</label><input id="nj_adv" name="adv" type="number" inputmode="decimal" placeholder="0"></div>
        <div class="fld half"><label for="nj_advm">Mode</label><select id="nj_advm" name="advMode">${PAY_MODES.map(m => `<option>${m}</option>`).join('')}</select></div>
      </div>
      <div class="adv-chips"><button type="button" class="fchip" data-act="advPct" data-p="0">None</button><button type="button" class="fchip" data-act="advPct" data-p="50">50%</button><button type="button" class="fchip" data-act="advPct" data-p="100">Full</button></div>
      <button class="btn primary block lg" type="submit">${icon('check')}Save job</button>
      <p class="hint center">Saving creates the job number, bill and customer record.</p>
    </div></div>
    </form>`;
  },
  after() { LIVE.newjob(document.querySelector('#newjob')); }
};
function readNJ(form) {
  const fd = new FormData(form), o = Object.fromEntries(fd);
  o.addons = fd.getAll('addons'); o.urgent = !!fd.get('urgent'); o.pages = Math.max(1, num(o.pages) || 1);
  return o;
}
LIVE.newjob = form => {
  if (!form) return;
  const f = readNJ(form), s = svc(f.service);
  form.querySelectorAll('[data-show]').forEach(el => { const k = el.dataset.show.split(' '); el.hidden = !(k.includes(s.pricing) || (k.includes('typing') && s.pricing === 'typing')); });
  form.querySelector('#fromLab').textContent = s.pricing === 'typing' ? 'Language' : 'From language';
  (s.addons || []).forEach(k => { const c = form.querySelector(`input[name=addons][value=${k}]`); if (c) { c.checked = true; } });
  const e = estimate(f); form.__est = e.total;
  document.querySelector('#estLines').innerHTML = `<div class="mc-lines">${e.lines.map(l => `<div><span>${esc(l.label)}</span><b>${money(l.amount)}</b></div>`).join('') || '<p class="muted">Choose service and pages.</p>'}</div>
    <div class="est-total"><span>Total</span><b>${money(e.total)}</b></div><div class="est-steps">${e.steps.map(i => `<span>${STAGES[i]}</span>`).join(icon('right'))}</div>`;
  const c = findCustomerByPhone(f.phone), hint = document.querySelector('#custHint');
  if (c) {
    const cj = custJobs(c.id), bal = sum(cj, jobBalance);
    hint.innerHTML = `<div class="known">${avatar(c.name)}<div><b>Returning customer · ${esc(c.name)}</b><span>${cj.length} earlier job${cj.length === 1 ? '' : 's'} · ${bal ? 'balance ' + money(bal) : 'no dues'}</span></div></div>`;
    const n = form.querySelector('#nj_name'); if (!n.value || n.dataset.auto) { n.value = c.name; n.dataset.auto = '1'; }
    const p = form.querySelector('#nj_place'); if (!p.value) p.value = c.place || '';
    form.querySelector('#nj_ctype').value = c.type || 'Individual';
  } else hint.innerHTML = digits(f.phone).length >= 10 ? '<div class="known new">New customer — will be added automatically.</div>' : '';
  const fl = form.querySelector('#nj_fl'), fla = form.querySelector('#nj_fla');
  if (fl && fla && (!fla.value || fla.dataset.auto)) { const r = num(fl.selectedOptions[0]?.dataset.rate); fla.value = r ? r * f.pages : ''; fla.dataset.auto = '1'; }
};
document.addEventListener('input', e => { if (e.target.id === 'nj_name') delete e.target.dataset.auto; if (e.target.id === 'nj_fla') delete e.target.dataset.auto; });
ACT.step = el => { const i = document.querySelector('#nj_pages'); i.value = Math.max(1, num(i.value) + Number(el.dataset.d)); LIVE.newjob(i.form); };
ACT.advPct = el => { const f = document.querySelector('#newjob'); f.querySelector('#nj_adv').value = Math.round((f.__est || 0) * Number(el.dataset.p) / 100) || ''; };
PAGEFORM.newjob = async form => {
  const f = readNJ(form), ph = digits(f.phone).slice(-10);
  if (ph.length !== 10) return toast('Enter a 10-digit mobile number', 'error'), form.querySelector('#nj_phone').focus();
  if (!f.name.trim()) return toast('Enter customer name', 'error'), form.querySelector('#nj_name').focus();
  if (!f.doc.trim()) return toast('Enter the document name', 'error'), form.querySelector('#nj_doc').focus();
  const e = estimate(f); if (e.total <= 0 && svc(f.service).pricing !== 'none' && !confirm('The bill total is ₹0. Save anyway?')) return;
  const btn = form.querySelector('[type=submit]'); btn.disabled = true;
  try {
    const ops = [], now = new Date().toISOString();
    let c = findCustomerByPhone(ph);
    if (!c) { c = { id: uid(), name: f.name.trim(), phone: ph, place: f.place, type: f.ctype, createdAt: now }; ops.push(['put', 'customers', c]); }
    else if (c.name !== f.name.trim() || (f.place && c.place !== f.place) || c.type !== f.ctype) { c = { ...c, name: f.name.trim(), place: f.place || c.place, type: f.ctype }; ops.push(['put', 'customers', c]); }
    const no = await DB.nextJobNo(), adv = Math.min(num(f.adv), e.total);
    const j = { id: uid(), no, customerId: c.id, name: c.name, phone: ph, place: c.place || '', doc: f.doc.trim(), service: f.service, from: f.from, to: svc(f.service).pricing === 'typing' ? f.from : f.to, pages: f.pages, urgent: f.urgent,
      addons: e.addons, lines: e.lines, total: e.total, paid: adv, steps: e.steps, cur: 0, due: f.due || addDays(today(), 3), translator: f.translator || '', typist: f.typist || '',
      freelancerId: f.freelancerId || '', flAmount: num(f.flAmount), flPaid: false, delivery: f.delivery || 'counter', notes: f.notes || '', driveLink: f.driveLink || '',
      history: [{ stage: 0, at: now, by: S.me?.name || '' }], createdDate: today(), createdBy: S.me?.name || '', trackToken: S.mode === 'cloud' ? newToken() : '' };
    if (adv > 0) ops.push(['put', 'payments', { id: uid(), jobId: j.id, jobNo: no, customerId: c.id, name: c.name, amount: adv, mode: f.advMode, date: today(), at: now, by: S.me?.name || '', note: 'Advance' }]);
    ops.push(['put', 'jobs', j], ...trackOp(j));
    await batch(ops);
    go('#/job/' + j.id);
    setTimeout(() => openModal(`<div class="m-form">${modalHead('Job saved', no + ' · ' + j.name)}<div class="m-body center"><div class="big-ic ready">${icon('check')}</div><p class="lead">Total ${money(j.total)} · Paid ${money(j.paid)} · Balance ${money(jobBalance(j))}</p></div>
      <div class="m-foot wrap"><button class="btn ghost" data-act="printToken" data-id="${j.id}">${icon('receipt')}Print token</button><button class="btn ghost" data-act="printMemo" data-id="${j.id}">${icon('print')}Print bill</button><span class="sp"></span><button class="btn wa" data-act="waSend" data-id="${j.id}" data-key="received">${icon('wa')}Send WhatsApp</button><button class="btn primary" data-act="closeModal">Done</button></div></div>`), 60);
  } catch (err) { toast('Could not save: ' + err.message, 'error'); btn.disabled = false; }
};

// ================= CUSTOMERS =================
const CS = { q: '', t: 'All' };
LIVE.custSearch = el => { CS.q = el.value; document.querySelector('#custList').innerHTML = custList(); };
ACT.custType = el => { CS.t = el.dataset.t; window.__render(); };
function custList() {
  const q = CS.q.toLowerCase(), jobs = all('jobs'), by = {};
  jobs.forEach(j => { const b = (by[j.customerId] ||= { n: 0, bal: 0, last: '' }); b.n++; b.bal += jobBalance(j); if ((j.createdDate || '') > b.last) b.last = j.createdDate; });
  const list = all('customers').filter(c => CS.t === 'All' || (CS.t === 'Has balance' ? (by[c.id]?.bal || 0) > 0 : c.type === CS.t)).filter(c => !q || [c.name, c.phone, c.place].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (by[b.id]?.last || '').localeCompare(by[a.id]?.last || '') || a.name.localeCompare(b.name));
  return list.length ? `<div class="card"><div class="rows lined">${list.slice(0, 400).map(c => { const b = by[c.id] || { n: 0, bal: 0 }; return `<a class="row" href="#/customer/${c.id}">${avatar(c.name)}<div class="grow"><b>${esc(c.name)}</b><span class="muted">${esc(prettyPhone(c.phone))}${c.place ? ' · ' + esc(c.place) : ''}</span></div><span class="tag">${esc(c.type || 'Individual')}</span><div class="r"><b class="${b.bal ? 'due' : 'ok'}">${b.bal ? money(b.bal) : 'No dues'}</b><span class="muted">${b.n} job${b.n === 1 ? '' : 's'}</span></div></a>`; }).join('')}</div></div>`
    : emptyArt('No customers yet', 'Customers are added automatically when you create a job.', '');
}
V.customers = {
  title: 'Customers',
  render() {
    return `<div class="toolbar"><label class="search">${icon('search')}<input type="search" placeholder="Search name, phone, place" value="${esc(CS.q)}" data-live="custSearch" aria-label="Search customers"></label><button class="btn primary" data-act="editCust">${icon('plus')}Add customer</button></div>
    <div class="chips scroll">${['All', 'Individual', 'Advocate', 'Agency', 'Business', 'Has balance'].map(t => `<button class="fchip ${CS.t === t ? 'on' : ''}" data-act="custType" data-t="${t}">${t}</button>`).join('')}</div><div id="custList">${custList()}</div>`;
  }
};
V.customer = {
  title: 'Customer', back: '#/customers',
  render(id) {
    const c = get('customers', id); if (!c) return emptyArt('Customer not found', '', '<a class="btn" href="#/customers">Back</a>');
    const js = custJobs(id).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    const billed = sum(js, j => j.total), paid = sum(js, j => j.paid), bal = billed - paid;
    return `<div class="card job-head"><div class="jh-cust">${avatar(c.name, 'lg')}<div class="grow"><h2>${esc(c.name)}</h2><span class="muted">${esc(prettyPhone(c.phone))}${c.place ? ' · ' + esc(c.place) : ''} · ${esc(c.type || 'Individual')}</span></div>
      <div class="btns">${contactBtns(c.phone, c.name)}<button class="btn sm ghost" data-act="editCust" data-id="${c.id}">${icon('edit')}Edit</button></div></div>
      ${c.notes ? `<div class="note">${icon('pen')}<span>${esc(c.notes)}</span></div>` : ''}</div>
    <div class="stats">${statTile('Jobs', js.length, 'since ' + fmtDate(c.createdAt?.slice(0, 10)), 'jobs')}${statTile('Billed', money(billed), '', 'receipt')}${statTile('Paid', money(paid), '', 'check', 'good')}${statTile('Balance', money(bal), bal ? 'pending' : 'all clear', 'rupee', bal ? 'gold' : '')}</div>
    <div class="toolbar"><h3 class="grow">Jobs</h3>${can('new') ? `<a class="btn primary" href="#/new" data-act="newFor" data-phone="${esc(c.phone)}">${icon('plus')}New job</a>` : ''}</div>
    ${js.length ? `<div class="grid-cards">${js.map(jobCard).join('')}</div>` : '<p class="muted">No jobs yet.</p>'}`;
  }
};
ACT.newFor = el => { const ph = el.dataset.phone; setTimeout(() => { const i = document.querySelector('#nj_phone'); if (i) { i.value = ph; LIVE.newjob(i.form); document.querySelector('#nj_doc')?.focus(); } }, 80); };
ACT.editCust = el => {
  const c = el.dataset.id ? get('customers', el.dataset.id) : {};
  formModal({
    title: c.id ? 'Edit customer' : 'Add customer',
    fields: [{ k: 'name', label: 'Name', value: c.name, required: true }, { k: 'phone', label: 'Mobile', type: 'tel', value: c.phone, required: true, half: true }, { k: 'place', label: 'Place', value: c.place, half: true },
      { k: 'type', label: 'Type', type: 'select', options: ['Individual', 'Advocate', 'Agency', 'Business'], value: c.type || 'Individual', half: true }, { k: 'email', label: 'Email', type: 'email', value: c.email, half: true }, { k: 'notes', label: 'Notes', type: 'textarea', value: c.notes }],
    danger: c.id && role() === 'owner' && !custJobs(c.id).length ? `<button type="button" class="btn ghost danger-t" data-act="delCust" data-id="${c.id}">${icon('trash')}Delete</button>` : '',
    onSubmit: fd => {
      const ph = digits(fd.phone).slice(-10); if (ph.length !== 10) return toast('Enter a 10-digit mobile number', 'error');
      const dup = findCustomerByPhone(ph); if (dup && dup.id !== c.id) return toast('This number belongs to ' + dup.name, 'error');
      put('customers', { ...c, name: fd.name.trim(), phone: ph, place: fd.place, type: fd.type, email: fd.email, notes: fd.notes }); closeModal(); toast('Customer saved');
    }
  });
};
ACT.delCust = el => { del('customers', el.dataset.id); closeModal(); toast('Customer deleted'); go('#/customers'); };

// ================= DELIVERY =================
V.delivery = {
  title: 'Deliveries',
  render() {
    const t = today(), jobs = all('jobs');
    const todo = jobs.filter(j => jobStage(j) === 6 && j.delivery === 'doorstep').sort((a, b) => (a.due || '').localeCompare(b.due || ''));
    const done = jobs.filter(j => isDone(j) && j.delivery === 'doorstep' && (j.deliveredAt || '').slice(0, 10) === t);
    const cash = sum(todo, jobBalance);
    return `<section class="hero slim"><div class="hero-txt"><span class="eyebrow">${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</span><h1>Today's deliveries</h1>
      <div class="hero-split"><span>To deliver <b>${todo.length}</b></span><span>Done today <b>${done.length}</b></span><span>Cash to collect <b>${money(cash)}</b></span></div></div><div class="hero-art sm">${icon('truck')}</div></section>
    ${todo.length ? `<div class="grid-cards">${todo.map(j => `<div class="card pad run">
      <div class="jc-top"><span class="jno">${esc(j.no)}</span><span class="chip s-ready">Ready</span></div>
      <h3>${esc(j.name)}</h3><p class="muted">${icon('pin')} ${esc(j.place || '—')} · ${esc(j.doc)}</p>
      <p class="${jobBalance(j) ? 'due' : 'ok'}"><b>${jobBalance(j) ? 'Collect ' + money(jobBalance(j)) : 'Fully paid — no cash'}</b></p>
      <div class="btns">${contactBtns(j.phone, j.name)}<a class="btn sm ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/search/${encodeURIComponent((j.place || '') + ', Kerala')}">${icon('pin')}Map</a></div>
      <div class="btns">${jobBalance(j) ? `<button class="btn ghost" data-act="pay" data-id="${j.id}">${icon('rupee')}Collect cash</button>` : ''}<button class="btn primary" data-act="advance" data-id="${j.id}">${icon('check')}Delivered</button></div></div>`).join('')}</div>`
      : emptyArt('No deliveries waiting', 'Jobs marked “Doorstep delivery” appear here once they are Ready.', '')}
    ${done.length ? `${sectionHead('Delivered today')}<div class="card"><div class="rows lined">${done.map(j => `<div class="row">${avatar(j.name)}<div class="grow"><b>${esc(j.name)}</b><span class="muted">${esc(j.no)} · ${fmtTime(j.deliveredAt)}</span></div><span class="chip s-done">Delivered</span></div>`).join('')}</div></div>` : ''}`;
  }
};
