import { esc, icon, money, fmtDay, fmtDate, fmtTime, fmtMonth, today, addDays, digits, prettyPhone, uid, num, sum, groupBy, monthKey, daysBetween, waLink, fill, csv, download, telLink, logoMark } from './util.js';
import { S, ST, STAGES, SERVICES, LANGS, PAY_MODES, ROLES, svc, all, get, put, del, batch, DB, jobBalance, jobStage, isDone, canRead, role, can, backupJSON, restoreJSON, defaultSettings, langName } from './store.js';
import { toast, openModal, closeModal, modalHead, formModal, confirmBox, barChart, hbars, donut, emptyArt, field } from './ui.js';
import { avatar, sectionHead, statTile, contactBtns, sendWA } from './common.js';

export const V = {}, ACT = {}, LIVE = {}, PAGEFORM = {};
const render = () => window.__render();

// ================= MONEY =================
const MS = { tab: 'book', date: today() };
ACT.moneyTab = el => { MS.tab = el.dataset.t; render(); };
LIVE.bookDate = el => { MS.date = el.value || today(); render(); };
V.money = {
  title: 'Money & accounts',
  render() {
    const st = ST(), pays = all('payments'), exps = canRead('expenses') ? all('expenses') : [], t = today(), mk = monthKey(t);
    const cashIn = sum(pays.filter(p => p.mode === 'Cash'), p => p.amount), cashOut = sum(exps.filter(e => e.mode === 'Cash'), e => e.amount);
    const monthIn = sum(pays.filter(p => monthKey(p.date) === mk), p => p.amount), monthOut = sum(exps.filter(e => monthKey(e.date) === mk), e => e.amount);
    const digitalMonth = sum(pays.filter(p => monthKey(p.date) === mk && p.mode !== 'Cash'), p => p.amount);
    const recv = all('jobs').filter(j => jobBalance(j) > 0);
    const tabs = [['book', 'Day book'], ['recv', `To collect (${recv.length})`], ['pays', 'All payments']];
    let body = '';
    if (MS.tab === 'book') {
      const d = MS.date, ins = pays.filter(p => p.date === d), outs = exps.filter(e => e.date === d);
      const rows = [...ins.map(p => ({ t: p.at || d, desc: `${p.jobNo} · ${p.name}`, sub: p.note || 'Payment received', mode: p.mode, amt: p.amount, in: 1 })), ...outs.map(e => ({ t: e.createdAt || d, desc: e.category, sub: e.note || 'Expense', mode: e.mode, amt: e.amount, in: 0 }))].sort((a, b) => a.t.localeCompare(b.t));
      const tin = sum(ins, p => p.amount), tout = sum(outs, e => e.amount);
      body = `<div class="toolbar"><div class="datepick"><button class="icon-btn" data-act="bookShift" data-d="-1" aria-label="Previous day">${icon('left')}</button><input type="date" value="${d}" data-live="bookDate" aria-label="Day"><button class="icon-btn" data-act="bookShift" data-d="1" aria-label="Next day">${icon('right')}</button></div><span class="grow"></span>${canRead('expenses') ? `<button class="btn ghost" data-act="addExpense">${icon('expense')}Add expense</button>` : ''}</div>
      <div class="stats three">${statTile('Money in', money(tin), ins.length + ' payments', 'download', 'good')}${canRead('expenses') ? statTile('Money out', money(tout), outs.length + ' expenses', 'upload', 'bad') + statTile('Net', money(tin - tout), fmtDate(d), 'rupee', 'gold') : ''}</div>
      <div class="split-modes">${PAY_MODES.map(m => `<span>${m}<b>${money(sum(ins.filter(p => p.mode === m), p => p.amount) - sum(outs.filter(e => e.mode === m), e => e.amount))}</b></span>`).join('')}</div>
      <div class="card"><div class="rows lined">${rows.map(r => `<div class="row"><span class="time">${r.t.length > 10 ? fmtTime(r.t) : '—'}</span><div class="grow"><b>${esc(r.desc)}</b><span class="muted">${esc(r.sub)} · ${esc(r.mode)}</span></div><b class="${r.in ? 'ok' : 'bad'}">${r.in ? '+ ' : '− '}${money(r.amt)}</b></div>`).join('') || '<p class="muted pad">No entries on this day.</p>'}</div></div>`;
    } else if (MS.tab === 'recv') {
      const g = groupBy(recv, j => j.customerId);
      const list = Object.values(g).map(js => ({ js, bal: sum(js, jobBalance), age: Math.max(...js.map(j => daysBetween(j.createdDate || t, t))) })).sort((a, b) => b.age - a.age);
      body = `<div class="stats three">${statTile('Total to collect', money(sum(recv, jobBalance)), recv.length + ' jobs', 'rupee', 'gold')}${statTile('Older than 30 days', money(sum(list.filter(x => x.age > 30), x => x.bal)), list.filter(x => x.age > 30).length + ' customers', 'clock', 'bad')}${statTile('Delivered, unpaid', money(sum(recv.filter(isDone), jobBalance)), recv.filter(isDone).length + ' jobs', 'truck')}</div>
      <div class="card"><div class="rows lined">${list.map(x => { const j = x.js[0]; return `<div class="row">${avatar(j.name)}<div class="grow"><b>${esc(j.name)}</b><span class="muted">${x.js.length > 1 ? x.js.length + ' jobs' : esc(j.no) + ' · ' + esc(j.doc)} · ${x.age} days</span></div><b class="due">${money(x.bal)}</b><button class="btn sm wa" data-act="waRemind" data-id="${j.id}" aria-label="Remind on WhatsApp">${icon('wa')}<span class="hide-sm">Remind</span></button><a class="btn sm ghost" href="#/job/${j.id}">${icon('right')}</a></div>`; }).join('') || '<p class="muted pad">Nothing to collect. 🎉</p>'}</div></div>`;
    } else {
      const list = [...pays].sort((a, b) => (b.at || b.date).localeCompare(a.at || a.date)).slice(0, 200);
      body = `<div class="card"><div class="rows lined">${list.map(p => `<a class="row" href="#/job/${p.jobId}"><span class="time">${fmtDay(p.date)}</span><div class="grow"><b>${esc(p.name)}</b><span class="muted">${esc(p.jobNo)} · ${esc(p.mode)}${p.by ? ' · by ' + esc(p.by) : ''}</span></div><b class="ok">${money(p.amount)}</b></a>`).join('') || '<p class="muted pad">No payments yet.</p>'}</div></div>`;
    }
    return `${canRead('expenses') ? `<div class="stats">${statTile('Cash in hand', money((st.openingCash || 0) + cashIn - cashOut), 'opening + cash in − cash out', 'wallet', 'gold')}${statTile('UPI / Card / Bank', money(digitalMonth), 'received this month', 'device')}${statTile('Income this month', money(monthIn), '', 'download', 'good')}${statTile('Expenses this month', money(monthOut), '', 'upload', 'bad')}</div>` : ''}
    <div class="tabs">${tabs.map(([k, l]) => `<button class="${MS.tab === k ? 'on' : ''}" data-act="moneyTab" data-t="${k}">${l}</button>`).join('')}</div>${body}`;
  }
};
ACT.bookShift = el => { MS.date = addDays(MS.date, Number(el.dataset.d)); render(); };

// ================= EXPENSES =================
const ES = { m: monthKey(today()) };
LIVE.expMonth = el => { ES.m = el.value || monthKey(today()); render(); };
ACT.addExpense = el => {
  const e = el?.dataset?.id ? get('expenses', el.dataset.id) : {}, staff = all('staff');
  formModal({
    title: e.id ? 'Edit expense' : 'Add expense',
    fields: [{ k: 'category', label: 'Category', type: 'select', options: ST().expenseCats, value: e.category || ST().expenseCats[0], half: true },
      { k: 'amount', label: 'Amount (₹)', type: 'number', value: e.amount, required: true, half: true },
      { k: 'mode', label: 'Paid by', type: 'select', options: PAY_MODES, value: e.mode || 'Cash', half: true }, { k: 'date', label: 'Date', type: 'date', value: e.date || today(), half: true },
      { k: 'staffId', label: 'Staff (for salary / advance)', type: 'select', options: [['', '— not for staff —'], ...staff.map(s => [s.id, s.name])], value: e.staffId || '' },
      { k: 'note', label: 'Note', value: e.note, placeholder: 'e.g. Bill no., shop name' }],
    danger: e.id ? `<button type="button" class="btn ghost danger-t" data-act="delExpense" data-id="${e.id}">${icon('trash')}Delete</button>` : '',
    onSubmit: fd => { const amt = num(fd.amount); if (amt <= 0) return toast('Enter an amount', 'error'); put('expenses', { ...e, category: fd.category, amount: amt, mode: fd.mode, date: fd.date || today(), staffId: fd.staffId, note: fd.note, by: S.me?.name || '' }); closeModal(); toast('Expense saved: ' + money(amt)); }
  });
};
ACT.delExpense = el => { del('expenses', el.dataset.id); closeModal(); toast('Expense deleted'); };
V.expenses = {
  title: 'Expenses',
  render() {
    const list = all('expenses').filter(e => monthKey(e.date) === ES.m).sort((a, b) => b.date.localeCompare(a.date));
    const byCat = Object.entries(groupBy(list, e => e.category)).map(([l, xs]) => ({ l, v: sum(xs, x => x.amount) })).sort((a, b) => b.v - a.v);
    return `<div class="toolbar"><input type="month" value="${ES.m}" data-live="expMonth" aria-label="Month" class="month"><span class="grow"></span><button class="btn primary" data-act="addExpense">${icon('plus')}Add expense</button></div>
    <div class="cols"><div class="col-main"><div class="card"><div class="rows lined">${list.map(e => `<button class="row" data-act="addExpense" data-id="${e.id}"><span class="time">${fmtDay(e.date)}</span><div class="grow"><b>${esc(e.category)}</b><span class="muted">${esc(e.note || '')}${e.staffId ? ' · ' + esc(get('staff', e.staffId)?.name || '') : ''} · ${esc(e.mode)}</span></div><b class="bad">${money(e.amount)}</b></button>`).join('') || emptyArt('No expenses this month', 'Add rent, fees, stationery and other spending here.', '')}</div></div></div>
    <div class="col-side"><div class="card pad">${sectionHead(fmtMonth(ES.m))}<div class="big-total"><span>Total spent</span><b>${money(sum(list, e => e.amount))}</b></div>${hbars(byCat, { money: true })}</div></div></div>`;
  }
};

// ================= STAFF =================
const SS = { tab: 'att', date: today(), m: monthKey(today()) };
ACT.staffTab = el => { SS.tab = el.dataset.t; render(); };
LIVE.attDate = el => { SS.date = el.value || today(); render(); };
LIVE.payMonth = el => { SS.m = el.value || monthKey(today()); render(); };
const ATT = { P: ['Present', 'good'], L: ['Late', 'warn'], H: ['Half day', 'warn'], A: ['Absent', 'bad'] };
V.staff = {
  title: 'Staff & payroll',
  render() {
    const staff = all('staff').filter(s => s.active !== false).sort((a, b) => a.name.localeCompare(b.name));
    const att = id => get('attendance', SS.date + '_' + id)?.status || '';
    let body;
    if (SS.tab === 'att') {
      const marked = staff.map(s => att(s.id));
      body = `<div class="toolbar"><input type="date" value="${SS.date}" data-live="attDate" aria-label="Attendance date"><span class="grow"></span><button class="btn ghost" data-act="allPresent">${icon('check')}Mark all present</button></div>
      <div class="split-modes">${Object.entries(ATT).map(([k, [l]]) => `<span>${l}<b>${marked.filter(x => x === k).length}</b></span>`).join('')}<span>Not marked<b>${marked.filter(x => !x).length}</b></span></div>
      <div class="card"><div class="rows lined">${staff.map(s => `<div class="row wrap">${avatar(s.name)}<div class="grow"><b>${esc(s.name)}</b><span class="muted">${esc(s.role)}</span></div><div class="seg sm">${Object.entries(ATT).map(([k, [l, tone]]) => `<button class="${att(s.id) === k ? 'on ' + tone : ''}" data-act="mark" data-id="${s.id}" data-s="${k}">${l}</button>`).join('')}</div></div>`).join('') || emptyArt('No staff added', 'Add your team to track attendance and salary.', '')}</div></div>`;
    } else if (SS.tab === 'pay') {
      const exps = all('expenses').filter(e => monthKey(e.date) === SS.m);
      const rows = staff.map(s => { const adv = sum(exps.filter(e => e.staffId === s.id && e.category === 'Salary advance'), e => e.amount); const paid = exps.find(e => e.staffId === s.id && e.category === 'Salaries' && e.month === SS.m);
        const days = all('attendance').filter(a => a.staffId === s.id && monthKey(a.date) === SS.m); return { s, adv, net: (s.salary || 0) - adv, paid, pres: days.filter(a => a.status !== 'A').length, abs: days.filter(a => a.status === 'A').length }; });
      body = `<div class="toolbar"><input type="month" value="${SS.m}" data-live="payMonth" aria-label="Payroll month" class="month"><span class="grow"></span></div>
      <div class="card table-wrap"><table class="tbl"><thead><tr><th>Name</th><th class="r">Salary</th><th class="r">Advance</th><th class="r">Net pay</th><th class="c">Days P / A</th><th></th></tr></thead><tbody>
      ${rows.map(r => `<tr><td><b>${esc(r.s.name)}</b><br><small class="muted">${esc(r.s.role)}</small></td><td class="r">${money(r.s.salary)}</td><td class="r">${r.adv ? money(r.adv) : '—'}</td><td class="r"><b>${money(r.net)}</b></td><td class="c">${r.pres} / ${r.abs}</td><td class="r">${r.paid ? `<span class="chip s-done">${icon('check')}Paid ${fmtDay(r.paid.date)}</span>` : `<button class="btn sm primary" data-act="paySalary" data-id="${r.s.id}" data-amt="${r.net}">Mark paid</button>`}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td>Total</td><td class="r">${money(sum(rows, r => r.s.salary))}</td><td class="r">${money(sum(rows, r => r.adv))}</td><td class="r"><b>${money(sum(rows, r => r.net))}</b></td><td></td><td></td></tr></tfoot></table></div>
      <p class="hint">${icon('help')} Record advances as an expense with category “Salary advance” and the staff name. “Mark paid” adds the salary to expenses.</p>`;
    } else {
      body = `<div class="toolbar"><span class="grow"></span><button class="btn primary" data-act="editStaff">${icon('plus')}Add staff</button></div>
      <div class="grid-cards">${all('staff').sort((a, b) => (a.active === false) - (b.active === false)).map(s => `<button class="card pad staff-card ${s.active === false ? 'off' : ''}" data-act="editStaff" data-id="${s.id}">${avatar(s.name, 'lg')}<div><b>${esc(s.name)}</b><span class="muted">${esc(s.role)}</span><span class="muted">${esc(prettyPhone(s.phone))}</span><span class="sal">${money(s.salary)} / month${s.active === false ? ' · inactive' : ''}</span></div></button>`).join('') || emptyArt('No staff added', '', '')}</div>`;
    }
    return `<div class="tabs">${[['att', 'Attendance'], ['pay', 'Payroll'], ['list', 'Team']].map(([k, l]) => `<button class="${SS.tab === k ? 'on' : ''}" data-act="staffTab" data-t="${k}">${l}</button>`).join('')}</div>${body}`;
  }
};
ACT.mark = el => put('attendance', { id: SS.date + '_' + el.dataset.id, date: SS.date, staffId: el.dataset.id, status: el.dataset.s });
ACT.allPresent = () => { batch(all('staff').filter(s => s.active !== false && !get('attendance', SS.date + '_' + s.id)).map(s => ['put', 'attendance', { id: SS.date + '_' + s.id, date: SS.date, staffId: s.id, status: 'P' }])); toast('Marked present'); };
ACT.paySalary = el => {
  const s = get('staff', el.dataset.id);
  formModal({ title: 'Pay salary', sub: s.name + ' · ' + fmtMonth(SS.m), submit: 'Mark paid', fields: [{ k: 'amount', label: 'Amount (₹)', type: 'number', value: el.dataset.amt, half: true }, { k: 'mode', label: 'Paid by', type: 'select', options: PAY_MODES, value: 'Bank transfer', half: true }, { k: 'date', label: 'Date', type: 'date', value: today() }],
    onSubmit: fd => { put('expenses', { category: 'Salaries', amount: num(fd.amount), mode: fd.mode, date: fd.date, staffId: s.id, month: SS.m, note: 'Salary ' + fmtMonth(SS.m) + ' · ' + s.name, by: S.me?.name || '' }); closeModal(); toast('Salary recorded'); } });
};
ACT.editStaff = el => {
  const s = el.dataset.id ? get('staff', el.dataset.id) : { active: true };
  formModal({ title: s.id ? 'Edit staff' : 'Add staff',
    fields: [{ k: 'name', label: 'Name', value: s.name, required: true }, { k: 'role', label: 'Role / designation', value: s.role, placeholder: 'e.g. Translator (AR/EN)', half: true }, { k: 'phone', label: 'Mobile', type: 'tel', value: s.phone, half: true },
      { k: 'salary', label: 'Monthly salary (₹)', type: 'number', value: s.salary, half: true }, { k: 'joinDate', label: 'Joining date', type: 'date', value: s.joinDate, half: true }, { k: 'active', label: 'Currently working', type: 'checkbox', value: s.active !== false }],
    onSubmit: async fd => { await put('staff', { ...s, name: fd.name.trim(), role: fd.role, phone: digits(fd.phone), salary: num(fd.salary), joinDate: fd.joinDate, active: !!fd.active }); DB.saveTeam(all('staff').filter(x => x.active !== false).map(x => x.name)); closeModal(); toast('Staff saved'); } });
};

// ================= INVENTORY =================
V.stock = {
  title: 'Inventory',
  render() {
    const items = all('items').sort((a, b) => (Number(a.qty) < Number(a.reorder) ? 0 : 1) - (Number(b.qty) < Number(b.reorder) ? 0 : 1) || a.name.localeCompare(b.name));
    const low = items.filter(x => Number(x.qty) < Number(x.reorder));
    return `${low.length ? `<div class="banner warn">${icon('alert')}<span><b>${low.length} item${low.length > 1 ? 's' : ''} below reorder level:</b> ${low.map(x => esc(x.name)).join(', ')}</span></div>` : ''}
    <div class="toolbar"><span class="grow"></span><button class="btn primary" data-act="editItem">${icon('plus')}Add item</button></div>
    <div class="grid-cards">${items.map(x => { const lw = Number(x.qty) < Number(x.reorder); return `<div class="card pad item ${lw ? 'low' : ''}"><div class="it-top"><b>${esc(x.name)}</b>${lw ? '<span class="chip s-urgent">Low</span>' : ''}</div>
      <div class="it-qty"><b>${x.qty}</b> ${esc(x.unit)}<span class="muted">reorder at ${x.reorder}</span></div><div class="hb-track"><i style="width:${Math.min(100, (x.qty / Math.max(1, x.reorder * 3)) * 100)}%;background:${lw ? '#C9A227' : '#1F4A8A'}"></i></div>
      <div class="btns"><button class="btn sm ghost" data-act="stockAdj" data-id="${x.id}" data-d="-1" aria-label="Use one">−1</button><button class="btn sm ghost" data-act="stockAdj" data-id="${x.id}" data-d="1" aria-label="Add one">+1</button><button class="btn sm ghost" data-act="purchase" data-id="${x.id}">${icon('plus')}Purchase</button><button class="icon-btn" data-act="editItem" data-id="${x.id}" aria-label="Edit">${icon('edit')}</button></div></div>`; }).join('') || emptyArt('No items', 'Track paper, stamps, toner and other supplies here.', '')}</div>`;
  }
};
ACT.stockAdj = el => { const x = get('items', el.dataset.id); put('items', { ...x, qty: Math.max(0, Number(x.qty) + Number(el.dataset.d)) }); };
ACT.purchase = el => {
  const x = get('items', el.dataset.id);
  formModal({ title: 'Record purchase', sub: x.name, fields: [{ k: 'qty', label: 'Quantity bought (' + x.unit + ')', type: 'number', required: true, half: true }, { k: 'cost', label: 'Total cost (₹)', type: 'number', half: true, hint: 'Added to expenses as Stationery & toner' }, { k: 'mode', label: 'Paid by', type: 'select', options: PAY_MODES, half: true }],
    onSubmit: fd => { const ops = [['put', 'items', { ...x, qty: Number(x.qty) + num(fd.qty) }]]; if (num(fd.cost) && canRead('expenses')) ops.push(['put', 'expenses', { category: 'Stationery & toner', amount: num(fd.cost), mode: fd.mode, date: today(), note: x.name + ' × ' + num(fd.qty) }]); batch(ops); closeModal(); toast('Stock updated'); } });
};
ACT.editItem = el => {
  const x = el.dataset.id ? get('items', el.dataset.id) : {};
  formModal({ title: x.id ? 'Edit item' : 'Add item', fields: [{ k: 'name', label: 'Item name', value: x.name, required: true }, { k: 'unit', label: 'Unit', value: x.unit || 'nos', half: true }, { k: 'qty', label: 'Quantity in stock', type: 'number', value: x.qty ?? 0, half: true }, { k: 'reorder', label: 'Reorder when below', type: 'number', value: x.reorder ?? 5, half: true }],
    danger: x.id ? `<button type="button" class="btn ghost danger-t" data-act="delItem" data-id="${x.id}">${icon('trash')}Delete</button>` : '',
    onSubmit: fd => { put('items', { ...x, name: fd.name.trim(), unit: fd.unit, qty: num(fd.qty), reorder: num(fd.reorder) }); closeModal(); toast('Item saved'); } });
};
ACT.delItem = el => { del('items', el.dataset.id); closeModal(); toast('Item deleted'); };

// ================= FREELANCERS =================
V.freelancers = {
  title: 'Freelancers',
  render() {
    const jobs = all('jobs');
    const fl = all('freelancers').map(f => { const js = jobs.filter(j => j.freelancerId === f.id && !j.flPaid && j.flAmount); return { f, js, due: sum(js, j => j.flAmount), pages: sum(js, j => j.pages) }; });
    return `<div class="stats three">${statTile('Payable now', money(sum(fl, x => x.due)), fl.filter(x => x.due).length + ' freelancers', 'rupee', 'gold')}${statTile('Freelancers', fl.length, '', 'users')}${statTile('Pending pages', sum(fl, x => x.pages), '', 'jobs')}</div>
    <div class="toolbar"><span class="grow"></span><button class="btn primary" data-act="editFl">${icon('plus')}Add freelancer</button></div>
    <div class="grid-cards">${fl.map(({ f, js, due, pages }) => `<div class="card pad staff-card">${avatar(f.name, 'lg')}<div class="grow"><b>${esc(f.name)}</b><span class="muted">${esc(f.langs)} · ₹${f.rate}/page</span><span class="muted">${js.length} unpaid job${js.length === 1 ? '' : 's'} · ${pages} pages</span><span class="sal">${money(due)} payable</span>
      <div class="btns">${due && ['owner', 'accountant'].includes(role()) ? `<button class="btn sm primary" data-act="payFl" data-id="${f.id}">${icon('rupee')}Pay ${money(due)}</button>` : ''}${contactBtns(f.phone, f.name)}<button class="icon-btn" data-act="editFl" data-id="${f.id}" aria-label="Edit">${icon('edit')}</button></div></div></div>`).join('') || emptyArt('No freelancers', 'Add outside translators and assign them to jobs to track what you owe.', '')}</div>`;
  }
};
ACT.editFl = el => {
  const f = el.dataset.id ? get('freelancers', el.dataset.id) : {};
  formModal({ title: f.id ? 'Edit freelancer' : 'Add freelancer', fields: [{ k: 'name', label: 'Name', value: f.name, required: true }, { k: 'langs', label: 'Languages', value: f.langs, placeholder: 'e.g. AR · UR', half: true }, { k: 'rate', label: 'Rate per page (₹)', type: 'number', value: f.rate, half: true }, { k: 'phone', label: 'Mobile', type: 'tel', value: f.phone, half: true }, { k: 'upi', label: 'UPI ID', value: f.upi, half: true }],
    onSubmit: fd => { put('freelancers', { ...f, name: fd.name.trim(), langs: fd.langs, rate: num(fd.rate), phone: digits(fd.phone), upi: fd.upi }); closeModal(); toast('Freelancer saved'); } });
};
ACT.payFl = el => {
  const f = get('freelancers', el.dataset.id), js = all('jobs').filter(j => j.freelancerId === f.id && !j.flPaid && j.flAmount), amt = sum(js, j => j.flAmount);
  formModal({ title: 'Pay freelancer', sub: `${f.name} · ${js.length} jobs (${js.map(j => j.no).join(', ')})`, submit: 'Mark paid', fields: [{ k: 'amount', label: 'Amount (₹)', type: 'number', value: amt, half: true }, { k: 'mode', label: 'Paid by', type: 'select', options: PAY_MODES, value: 'UPI', half: true }],
    onSubmit: fd => { batch([['put', 'expenses', { category: 'Freelancer payout', amount: num(fd.amount), mode: fd.mode, date: today(), note: f.name + ' · ' + js.map(j => j.no).join(', ') }], ...js.map(j => ['put', 'jobs', { ...j, flPaid: true }])]); closeModal(); toast('Payout recorded'); } });
};

// ================= APPOINTMENTS =================
const AS = { d: today() };
ACT.apptDay = el => { AS.d = el.dataset.d; render(); };
V.appts = {
  title: 'Appointments',
  render() {
    const days = [...Array(7)].map((_, i) => addDays(today(), i));
    const ap = all('appointments'), list = ap.filter(a => a.date === AS.d).sort((a, b) => a.time.localeCompare(b.time));
    return `<div class="toolbar"><div class="days">${days.map(d => { const x = new Date(d + 'T00:00:00'), n = ap.filter(a => a.date === d && a.status !== 'cancelled').length; return `<button class="day ${AS.d === d ? 'on' : ''}" data-act="apptDay" data-d="${d}"><span>${x.toLocaleDateString('en-IN', { weekday: 'short' })}</span><b>${x.getDate()}</b>${n ? `<i>${n}</i>` : ''}</button>`; }).join('')}</div><input type="date" value="${AS.d}" data-live="apptDate" aria-label="Pick date"></div>
    <div class="toolbar"><h3 class="grow">${fmtDate(AS.d)}</h3><button class="btn primary" data-act="addAppt">${icon('plus')}Book appointment</button></div>
    <div class="card"><div class="rows lined">${list.map(a => `<div class="row wrap ${a.status}"><span class="time">${esc(a.time)}</span><div class="grow"><b>${esc(a.name)}</b><span class="muted">${esc(a.purpose)} · ${esc(prettyPhone(a.phone))}</span></div>
      ${a.status === 'booked' ? `<a class="btn sm wa" target="_blank" rel="noopener" href="${waLink(a.phone, fill(ST().templates.appointment, { name: a.name, biz: ST().bizName, date: fmtDate(a.date), time: a.time, purpose: a.purpose, phone: prettyPhone(ST().phone) }))}">${icon('wa')}Confirm</a><button class="btn sm ghost" data-act="apptStatus" data-id="${a.id}" data-s="done">${icon('check')}Done</button><button class="btn sm ghost" data-act="apptStatus" data-id="${a.id}" data-s="cancelled">${icon('x')}Cancel</button>` : `<span class="chip ${a.status === 'done' ? 's-done' : 's-urgent'}">${a.status === 'done' ? 'Done' : 'Cancelled'}</span>`}
      <button class="icon-btn" data-act="addAppt" data-id="${a.id}" aria-label="Edit">${icon('edit')}</button></div>`).join('') || emptyArt('No appointments', 'Nothing booked for this day.', '')}</div></div>`;
  }
};
LIVE.apptDate = el => { AS.d = el.value || today(); render(); };
ACT.apptStatus = el => { const a = get('appointments', el.dataset.id); put('appointments', { ...a, status: el.dataset.s }); };
ACT.addAppt = el => {
  const a = el?.dataset?.id ? get('appointments', el.dataset.id) : { date: AS.d, time: '10:00', status: 'booked' };
  formModal({ title: a.id ? 'Edit appointment' : 'Book appointment', fields: [{ k: 'date', label: 'Date', type: 'date', value: a.date, half: true }, { k: 'time', label: 'Time', type: 'time', value: a.time, half: true }, { k: 'name', label: 'Name', value: a.name, required: true, half: true }, { k: 'phone', label: 'Mobile', type: 'tel', value: a.phone, half: true }, { k: 'purpose', label: 'Purpose', value: a.purpose, placeholder: 'e.g. Document submission' }],
    danger: a.id ? `<button type="button" class="btn ghost danger-t" data-act="delAppt" data-id="${a.id}">${icon('trash')}Delete</button>` : '',
    onSubmit: fd => { put('appointments', { ...a, date: fd.date, time: fd.time, name: fd.name.trim(), phone: digits(fd.phone), purpose: fd.purpose, status: a.status || 'booked' }); AS.d = fd.date; closeModal(); toast('Appointment saved'); } });
};
ACT.delAppt = el => { del('appointments', el.dataset.id); closeModal(); toast('Appointment deleted'); };

// ================= REPORTS =================
const RS = { p: 'month' };
ACT.repPeriod = el => { RS.p = el.dataset.p; render(); };
function period() {
  const t = today(), d = new Date();
  if (RS.p === 'today') return [t, t, 'Today'];
  if (RS.p === 'week') return [addDays(t, -6), t, 'Last 7 days'];
  if (RS.p === 'month') return [t.slice(0, 8) + '01', t, fmtMonth(monthKey(t))];
  if (RS.p === 'last') { const x = new Date(d.getFullYear(), d.getMonth() - 1, 1), k = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'); return [k + '-01', k + '-31', fmtMonth(k)]; }
  return [d.getFullYear() + '-01-01', t, 'Year ' + d.getFullYear()];
}
V.reports = {
  title: 'Reports',
  render() {
    const [a, b, label] = period(), inP = s => s && s >= a && s <= b;
    const pays = all('payments').filter(p => inP(p.date)), exps = all('expenses').filter(e => inP(e.date)), jobs = all('jobs').filter(j => inP(j.createdDate));
    const coll = sum(pays, p => p.amount), spent = sum(exps, e => e.amount), billed = sum(jobs, j => j.total);
    const deliv = all('jobs').filter(j => j.deliveredAt && inP(j.deliveredAt.slice(0, 10)));
    const tat = deliv.length ? (sum(deliv, j => daysBetween(j.createdDate, j.deliveredAt.slice(0, 10))) / deliv.length).toFixed(1) : '—';
    const onTime = deliv.length ? Math.round(deliv.filter(j => j.history?.find(h => h.stage === 6 && h.at.slice(0, 10) <= j.due)).length / deliv.length * 100) + '%' : '—';
    let series;
    if (RS.p === 'year') series = [...Array(new Date().getMonth() + 1)].map((_, i) => { const k = new Date().getFullYear() + '-' + String(i + 1).padStart(2, '0'); return { l: new Date(k + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'short' }), v: sum(pays.filter(p => monthKey(p.date) === k), p => p.amount) }; });
    else { const n = Math.min(31, daysBetween(a, b) + 1); series = [...Array(n)].map((_, i) => { const d = addDays(a, i); return { l: n > 10 ? String(new Date(d + 'T00:00:00').getDate()) : new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' }), v: sum(pays.filter(p => p.date === d), p => p.amount) }; }); }
    const mix = SERVICES.map(s => ({ l: s.label, v: jobs.filter(j => j.service === s.k).length })).filter(x => x.v);
    const pairs = Object.entries(groupBy(jobs.filter(j => ['trans', 'cert'].includes(j.service)), j => j.from + ' → ' + j.to)).map(([l, xs]) => ({ l, v: xs.length, t: xs.length + ' jobs' })).sort((x, y) => y.v - x.v).slice(0, 6);
    const byCat = Object.entries(groupBy(exps, e => e.category)).map(([l, xs]) => ({ l, v: sum(xs, x => x.amount) })).sort((x, y) => y.v - x.v);
    const byStaff = Object.entries(groupBy(jobs.filter(j => j.createdBy), j => j.createdBy)).map(([l, xs]) => ({ l, v: xs.length, t: xs.length + ' jobs' })).sort((x, y) => y.v - x.v);
    return `<div class="chips scroll">${[['today', 'Today'], ['week', '7 days'], ['month', 'This month'], ['last', 'Last month'], ['year', 'This year']].map(([k, l]) => `<button class="fchip ${RS.p === k ? 'on' : ''}" data-act="repPeriod" data-p="${k}">${l}</button>`).join('')}</div>
    <div class="stats">${statTile('Collected', money(coll), label, 'download', 'good')}${statTile('Billed (new jobs)', money(billed), jobs.length + ' jobs', 'receipt')}${statTile('Expenses', money(spent), exps.length + ' entries', 'upload', 'bad')}${statTile('Net', money(coll - spent), 'collected − expenses', 'rupee', 'gold')}</div>
    <div class="stats three">${statTile('Delivered', deliv.length, 'jobs completed', 'truck')}${statTile('Avg. turnaround', tat === '—' ? tat : tat + ' days', 'received → delivered', 'clock')}${statTile('Ready on time', onTime, 'before due date', 'check', 'good')}</div>
    <div class="card pad">${sectionHead('Collections · ' + label)}${barChart(series, { h: 170, accentLast: RS.p !== 'last' })}</div>
    <div class="cols even"><div class="card pad">${sectionHead('Jobs by service')}${mix.length ? donut(mix) : '<p class="muted">No jobs in this period.</p>'}</div>
    <div class="card pad">${sectionHead('Top language pairs')}${hbars(pairs)}</div>
    <div class="card pad">${sectionHead('Expenses by category')}${hbars(byCat, { money: true })}</div>
    <div class="card pad">${sectionHead('Jobs entered by staff')}${hbars(byStaff)}</div></div>
    <div class="card pad">${sectionHead('Export to Excel (CSV)')}<p class="muted">Downloads open in Excel or Google Sheets. Exports include everything loaded in the app (last 13 months).</p>
    <div class="btns"><button class="btn ghost" data-act="exp" data-w="jobs">${icon('download')}Jobs</button><button class="btn ghost" data-act="exp" data-w="payments">${icon('download')}Payments</button><button class="btn ghost" data-act="exp" data-w="expenses">${icon('download')}Expenses</button><button class="btn ghost" data-act="exp" data-w="customers">${icon('download')}Customers</button></div></div>`;
  }
};
ACT.exp = el => {
  const w = el.dataset.w, d = today(); let rows;
  if (w === 'jobs') rows = [['Job no', 'Date', 'Customer', 'Phone', 'Place', 'Document', 'Service', 'From', 'To', 'Pages', 'Stage', 'Due', 'Total', 'Paid', 'Balance', 'Translator', 'Typist', 'Entered by'], ...all('jobs').sort((a, b) => (a.createdDate || '').localeCompare(b.createdDate || '')).map(j => [j.no, j.createdDate, j.name, j.phone, j.place, j.doc, svc(j.service).label, j.from, j.to, j.pages, STAGES[jobStage(j)], j.due, j.total, j.paid, jobBalance(j), j.translator, j.typist, j.createdBy])];
  if (w === 'payments') rows = [['Date', 'Job no', 'Customer', 'Amount', 'Mode', 'Received by', 'Note'], ...all('payments').sort((a, b) => a.date.localeCompare(b.date)).map(p => [p.date, p.jobNo, p.name, p.amount, p.mode, p.by, p.note])];
  if (w === 'expenses') rows = [['Date', 'Category', 'Amount', 'Mode', 'Staff', 'Note'], ...all('expenses').sort((a, b) => a.date.localeCompare(b.date)).map(e => [e.date, e.category, e.amount, e.mode, get('staff', e.staffId)?.name || '', e.note])];
  if (w === 'customers') rows = [['Name', 'Phone', 'Place', 'Type', 'Email', 'Notes'], ...all('customers').map(c => [c.name, c.phone, c.place, c.type, c.email, c.notes])];
  download(`transovia-${w}-${d}.csv`, '﻿' + csv(rows), 'text/csv');
};

// ================= SETTINGS =================
const SET = { tab: 'data' };
ACT.setTab = el => { SET.tab = el.dataset.t; render(); };
V.settings = {
  title: 'Settings', noAuto: true,
  render() {
    const st = ST(), owner = role() === 'owner';
    const tabs = [['data', 'Data & storage'], ...(owner ? [['biz', 'Business'], ['rates', 'Rate card'], ['tpl', 'WhatsApp messages'], ['users', S.mode === 'cloud' ? 'Users & access' : 'Security']] : []), ['acct', 'My account']];
    if (!tabs.find(t => t[0] === SET.tab)) SET.tab = 'data';
    let body = '';
    if (SET.tab === 'data') body = dataPanel();
    if (SET.tab === 'biz') body = `<form class="card pad" data-form="saveBiz">${sectionHead('Business profile', '<span class="muted">Printed on bills and sent in messages</span>')}<div class="fgrid">
      ${[{ k: 'bizName', label: 'Business name', value: st.bizName, required: true }, { k: 'tagline', label: 'Tagline', value: st.tagline }, { k: 'address', label: 'Address', value: st.address }, { k: 'phone', label: 'Shop phone', type: 'tel', value: st.phone, half: true }, { k: 'whatsapp', label: 'WhatsApp number', type: 'tel', value: st.whatsapp, half: true }, { k: 'email', label: 'Email', type: 'email', value: st.email, half: true }, { k: 'hours', label: 'Working hours', value: st.hours, half: true },
        { k: 'upi', label: 'UPI ID (for QR payments)', value: st.upi, placeholder: 'name@okaxis', half: true }, { k: 'upiName', label: 'UPI account name', value: st.upiName, half: true }, { k: 'jobPrefix', label: 'Job number prefix', value: st.jobPrefix, half: true }, { k: 'startJobNo', label: 'Start job numbers from', type: 'number', value: st.startJobNo, half: true }, { k: 'openingCash', label: 'Opening cash in hand (₹)', type: 'number', value: st.openingCash, half: true },
        { k: 'gstOn', label: 'GST registered — print Tax Invoice', type: 'checkbox', value: st.gstOn, half: true }, { k: 'gstin', label: 'GSTIN', value: st.gstin, half: true }, { k: 'gstRate', label: 'GST rate %', type: 'number', value: st.gstRate, half: true },
        { k: 'billFooter', label: 'Bill footer note', type: 'textarea', value: st.billFooter, rows: 2 }, { k: 'expenseCats', label: 'Expense categories (one per line)', type: 'textarea', value: st.expenseCats.join('\n'), rows: 5 }].map(field).join('')}
      </div><div class="btns end"><button class="btn primary">${icon('check')}Save</button></div></form>`;
    if (SET.tab === 'rates') body = `<form class="card pad" data-form="saveRates">${sectionHead('Translation rate per page')}<div class="rate-grid">${LANGS.map(([k, l]) => `<label class="rate"><span>${l}</span><input type="number" name="lr_${k}" value="${st.langRates[k] ?? 0}" inputmode="decimal"></label>`).join('')}</div>
      <p class="hint">For a pair, the higher of the two language rates is used (e.g. Malayalam → Arabic uses the Arabic rate).</p>
      ${sectionHead('Typing rate per page')}<div class="rate-grid">${[['EN', 'English'], ['ML', 'Malayalam'], ['OT', 'Other']].map(([k, l]) => `<label class="rate"><span>${l}</span><input type="number" name="tr_${k}" value="${st.typingRates[k] ?? 0}"></label>`).join('')}<label class="rate"><span>Visa / passport service</span><input type="number" name="visaFee" value="${st.visaFee}"></label><label class="rate"><span>Urgent surcharge %</span><input type="number" name="urgentPct" value="${st.urgentPct}"></label></div>
      ${sectionHead('Add-ons')}<div class="rate-grid">${st.addons.map((a, i) => `<label class="rate"><span>${esc(a.label)}</span><input type="number" name="ad_${i}" value="${a.price}"></label>`).join('')}</div>
      <div class="btns end"><button class="btn primary">${icon('check')}Save rates</button></div></form>`;
    if (SET.tab === 'tpl') body = `<form class="card pad" data-form="saveTpl">${sectionHead('WhatsApp message templates')}<p class="muted">Placeholders: {name} {job} {document} {due} {total} {paid} {balance} {stage} {link} {upi} {biz} {phone} {amount} {mode}</p>
      <div class="fgrid">${Object.entries({ received: 'Job received', progress: 'Progress update', ready: 'Ready for collection', reminder: 'Payment reminder', receipt: 'Payment receipt', delivered: 'Delivered', appointment: 'Appointment confirmation' }).map(([k, l]) => field({ k: 't_' + k, label: l, type: 'textarea', value: st.templates[k], rows: 3 })).join('')}</div>
      <p class="hint">${icon('help')} Messages open in WhatsApp with the text ready — staff tap Send. Fully automatic sending needs the paid WhatsApp Business API.</p><div class="btns end"><button class="btn primary">${icon('check')}Save templates</button></div></form>`;
    if (SET.tab === 'users') body = S.mode === 'cloud' ? usersPanel() : `<form class="card pad" data-form="changePin">${sectionHead('Change PIN')}<div class="fgrid">${field({ k: 'old', label: 'Current PIN', type: 'password', required: true, half: true })}${field({ k: 'pin', label: 'New PIN (4–8 digits)', type: 'password', required: true, half: true, pattern: '\\d{4,8}' })}</div><div class="btns end"><button class="btn primary">Change PIN</button></div></form>
      <div class="card pad">${sectionHead('Multiple users & roles')}<p class="muted">Separate logins for front desk, accountant and delivery staff are available after connecting the app to the cloud (Data & storage tab).</p></div>`;
    if (SET.tab === 'acct') body = `<div class="card pad">${sectionHead('Signed in')}<div class="row">${avatar(S.me?.name)}<div class="grow"><b>${esc(S.me?.name)}</b><span class="muted">${esc(ROLES[role()]?.label)}${S.me?.email ? ' · ' + esc(S.me.email) : ''}</span></div><button class="btn ghost" data-act="logout">${icon('logout')}Sign out</button></div>
      ${S.mode === 'cloud' && S.me?.email ? `<p class="muted mt">To change your password, use “Forgot password” on the sign-in screen — a reset link is emailed to ${esc(S.me.email)}.</p>` : ''}</div>`;
    return `<div class="tabs scroll">${tabs.map(([k, l]) => `<button class="${SET.tab === k ? 'on' : ''}" data-act="setTab" data-t="${k}">${l}</button>`).join('')}</div>${body}`;
  }
};
function dataPanel() {
  const cloud = S.mode === 'cloud', owner = role() === 'owner';
  const counts = ['customers', 'jobs', 'payments', 'expenses', 'staff', 'items', 'freelancers', 'appointments'].filter(canRead).map(c => `<span>${c}<b>${all(c).length}</b></span>`).join('');
  return `<div class="card pad storage ${cloud ? 'cloud' : 'device'}">
    <div class="sto-head"><span class="sto-ic">${icon(cloud ? 'cloud' : 'device')}</span><div><h3>${cloud ? 'Cloud + this device' : 'This device only'}</h3><p>${cloud ? `Saved in the business's own Google Firebase project <b>${esc(DB.projectId())}</b> (Cloud Firestore). A copy is kept on this phone/computer, so the app keeps working without internet and syncs automatically when the connection is back.` : `Saved only inside this browser on this device (browser storage). Other phones cannot see it, and clearing browser data or losing the device deletes it. Use this mode only for trial — connect the cloud before real use.`}</p></div></div>
    <div class="sto-status">${cloud ? (S.online ? (S.pending ? `<span class="pill warn">${icon('refresh')}Uploading changes…</span>` : `<span class="pill good">${icon('check')}All changes saved to cloud</span>`) : `<span class="pill warn">${icon('cloudOff')}Offline — changes are saved on this device and will upload automatically</span>`) : `<span class="pill">${icon('device')}Browser storage used: ${(DB.usage() / 1024).toFixed(0)} KB of about 5,000 KB</span>`}</div>
    <div class="split-modes">${counts}</div></div>
  <div class="card pad">${sectionHead('Backup')}<p class="muted">Download a complete copy of all records as a file. Keep it in Google Drive or a pen drive. ${cloud ? 'The cloud already keeps your data safe; a monthly backup file is extra protection.' : '<b>In device mode, download a backup every day.</b>'}</p>
    <div class="btns"><button class="btn primary" data-act="backup">${icon('download')}Download backup</button>${owner ? `<label class="btn ghost">${icon('upload')}Restore from backup<input type="file" accept=".json,application/json" hidden data-live="restore"></label>` : ''}</div></div>
  ${!cloud && owner ? `<div class="card pad">${sectionHead('Trial data')}<p class="muted">Load realistic sample jobs, customers and payments to explore the app. Remove them before real use with “Erase all data”.</p><div class="btns"><button class="btn ghost" data-act="sample">${icon('star')}Load sample data</button><button class="btn ghost danger-t" data-act="wipe">${icon('trash')}Erase all data on this device</button></div></div>
  <div class="card pad hint-card">${icon('cloud')}<div><b>How to switch to cloud</b><p>Create a free Firebase project with the business's Google account, paste its config into <code>firebase-config.js</code>, publish the rules file and reload. Then restore the backup file here to move your trial data. Full steps are in the user guide.</p></div></div>` : ''}`;
}
function usersPanel() {
  const users = all('users').sort((a, b) => (a.active === false) - (b.active === false));
  return `<div class="card pad">${sectionHead('App users', `<button class="btn sm primary" data-act="addUser">${icon('plus')}Add user</button>`)}
  <div class="rows lined">${users.map(u => `<div class="row wrap ${u.active === false ? 'off' : ''}">${avatar(u.name)}<div class="grow"><b>${esc(u.name)}${u.id === S.me.uid ? ' (you)' : ''}</b><span class="muted">${esc(u.email)} · ${esc(ROLES[u.role]?.label || u.role)}${u.active === false ? ' · disabled' : ''}</span></div>${u.id !== S.me.uid ? `<button class="btn sm ghost" data-act="editUser" data-id="${u.id}">${icon('edit')}Change</button>` : ''}</div>`).join('')}</div></div>
  <div class="card pad">${sectionHead('What each role can do')}<div class="rows lined">${Object.entries(ROLES).map(([k, r]) => `<div class="row"><span class="tag">${esc(r.label)}</span><span class="grow muted">${esc(r.desc)}</span></div>`).join('')}</div></div>`;
}
ACT.addUser = () => formModal({ title: 'Add app user', sub: 'They sign in with this email and password', fields: [{ k: 'name', label: 'Name', required: true }, { k: 'email', label: 'Email', type: 'email', required: true, half: true, auto: 'off' }, { k: 'password', label: 'Temporary password (min 6)', type: 'text', required: true, half: true, minlength: 6, auto: 'new-password' }, { k: 'role', label: 'Role', type: 'select', options: Object.entries(ROLES).map(([k, r]) => [k, r.label + ' — ' + r.desc]), value: 'front' }],
  submit: 'Create login', onSubmit: async (fd, form) => { if (String(fd.password).length < 6) return toast('Password must be at least 6 characters', 'error'); const b = form.querySelector('[type=submit]'); b.disabled = true; try { await DB.addUser({ name: fd.name.trim(), email: fd.email.trim(), password: fd.password, role: fd.role }); closeModal(); toast('Login created for ' + fd.name); } catch (e) { b.disabled = false; toast(e.code === 'auth/email-already-in-use' ? 'This email already has a login' : e.message, 'error'); } } });
ACT.editUser = el => { const u = get('users', el.dataset.id); formModal({ title: 'Change user', sub: u.email, fields: [{ k: 'name', label: 'Name', value: u.name }, { k: 'role', label: 'Role', type: 'select', options: Object.entries(ROLES).map(([k, r]) => [k, r.label]), value: u.role, half: true }, { k: 'active', label: 'Allowed to sign in', type: 'checkbox', value: u.active !== false, half: true }],
  onSubmit: fd => { put('users', { ...u, name: fd.name, role: fd.role, active: !!fd.active }); closeModal(); toast('User updated'); } }); };
ACT.backup = () => { download(`transovia-backup-${today()}.json`, backupJSON(), 'application/json'); toast('Backup downloaded'); };
LIVE.restore = el => {
  const f = el.files[0]; if (!f) return;
  const r = new FileReader(); r.onload = () => { try { const data = JSON.parse(r.result); confirmBox('Restore backup?', `Records from ${fmtDate(String(data.exportedAt).slice(0, 10))} will be added. Records with the same ID will be overwritten.`, 'Restore', async () => { try { const n = await restoreJSON(data); toast(n + ' records restored'); } catch (e) { toast(e.message, 'error'); } }, 'primary'); } catch { toast('Not a valid backup file', 'error'); } };
  r.readAsText(f); el.value = '';
};
ACT.sample = async () => { const { loadSample } = await import('./store.js'); await loadSample(); toast('Sample data loaded'); location.hash = '#/dash'; };
ACT.wipe = () => confirmBox('Erase everything on this device?', 'All jobs, customers, payments and settings stored in this browser will be deleted. Download a backup first if you need it.', 'Erase all', () => DB.wipe());
PAGEFORM.saveBiz = async form => {
  const fd = Object.fromEntries(new FormData(form)), st = ST();
  await DB.saveSettings({ ...st, bizName: fd.bizName, tagline: fd.tagline, address: fd.address, phone: digits(fd.phone), whatsapp: digits(fd.whatsapp), email: fd.email, hours: fd.hours, upi: fd.upi.trim(), upiName: fd.upiName, jobPrefix: fd.jobPrefix || 'TRV-', startJobNo: num(fd.startJobNo) || 1001, openingCash: num(fd.openingCash), gstOn: !!form.querySelector('[name=gstOn]').checked, gstin: fd.gstin, gstRate: num(fd.gstRate) || 18, billFooter: fd.billFooter, expenseCats: fd.expenseCats.split('\n').map(s => s.trim()).filter(Boolean) });
  toast('Business profile saved');
};
PAGEFORM.saveRates = async form => {
  const fd = Object.fromEntries(new FormData(form)), st = ST();
  const langRates = {}; LANGS.forEach(([k]) => (langRates[k] = num(fd['lr_' + k])));
  await DB.saveSettings({ ...st, langRates, typingRates: { EN: num(fd.tr_EN), ML: num(fd.tr_ML), OT: num(fd.tr_OT) }, visaFee: num(fd.visaFee), urgentPct: num(fd.urgentPct), addons: st.addons.map((a, i) => ({ ...a, price: num(fd['ad_' + i]) })) });
  toast('Rate card saved — applies to new jobs');
};
PAGEFORM.saveTpl = async form => { const fd = Object.fromEntries(new FormData(form)), st = ST(), t = { ...st.templates }; Object.keys(t).forEach(k => { if (fd['t_' + k] != null) t[k] = fd['t_' + k]; }); await DB.saveSettings({ ...st, templates: t }); toast('Templates saved'); };
PAGEFORM.changePin = async form => {
  const fd = Object.fromEntries(new FormData(form)); const { sha } = await import('./util.js');
  if ((await sha('transovia|' + fd.old)) !== ST().pinHash) return toast('Current PIN is wrong', 'error');
  if (!/^\d{4,8}$/.test(fd.pin)) return toast('PIN must be 4–8 digits', 'error');
  await DB.saveSettings({ ...ST(), pinHash: await sha('transovia|' + fd.pin) }); form.reset(); toast('PIN changed');
};

// ================= MORE & HELP =================
export const MODULES = [
  ['customers', 'Customers', 'History, dues, contacts', 'users', 'm1'], ['money', 'Money', 'Day book, to collect', 'wallet', 'm2'], ['expenses', 'Expenses', 'Rent, fees, supplies', 'expense', 'm3'],
  ['staff', 'Staff & payroll', 'Attendance, salary', 'staff', 'm4'], ['stock', 'Inventory', 'Paper, stamps, toner', 'box', 'm5'], ['freelancers', 'Freelancers', 'Rates & payouts', 'pen', 'm6'],
  ['appts', 'Appointments', 'Bookings by day', 'calendar', 'm7'], ['delivery', 'Deliveries', 'Doorstep drops', 'truck', 'm8'], ['reports', 'Reports', 'Revenue, exports', 'chart', 'm9'],
  ['settings', 'Settings', 'Business, rates, users', 'settings', 'm10'], ['help', 'Help', 'How to use', 'help', 'm11']
];
V.more = {
  title: 'All modules',
  render() { return `<div class="mod-grid">${MODULES.filter(m => can(m[0])).map(m => `<a class="mod ${m[4]}" href="#/${m[0]}"><span class="mod-ic">${icon(m[3])}</span><b>${m[1]}</b><small>${m[2]}</small></a>`).join('')}</div>
  <div class="card pad mt"><div class="row">${avatar(S.me?.name)}<div class="grow"><b>${esc(S.me?.name)}</b><span class="muted">${esc(ROLES[role()]?.label)}</span></div><button class="btn ghost" data-act="logout">${icon('logout')}Sign out</button></div></div>`; }
};
V.help = {
  title: 'Help',
  render() {
    const steps = [['New job', 'Tap + New. Type the mobile number — returning customers fill in automatically. Pick the service, languages, pages and add-ons; the estimate updates live. Enter any advance and Save. Print the token and send the WhatsApp confirmation.'],
      ['Move a job forward', 'Open the job → “Move to …”. Each step is time-stamped with your name. When it reaches Ready, the app offers to WhatsApp the customer.'],
      ['Take payment', 'Open the job → Record payment. Choose Cash / UPI / Card / Bank. With UPI, show the QR code. Print the cash memo or send the receipt on WhatsApp.'],
      ['Day book & dues', 'Money → Day book shows every rupee in and out for a day. “To collect” lists customers with balance — tap Remind to WhatsApp them.'],
      ['Expenses & staff', 'Add rent, fees and purchases in Expenses. Mark attendance daily in Staff; at month end use Payroll → Mark paid.'],
      ['Backups', 'Settings → Data & storage → Download backup. Do this monthly (daily in device-only mode).']];
    return `<div class="card pad help-hero"><div>${logoMark(56)}</div><div><h2>How to use ${esc(ST().bizName)} ERP</h2><p class="muted">A quick guide. The full printed guide was handed over with the app.</p></div></div>
    <div class="grid-cards">${steps.map((s, i) => `<div class="card pad help-step"><span class="hs-n">${i + 1}</span><b>${s[0]}</b><p>${s[1]}</p></div>`).join('')}</div>
    <div class="card pad">${sectionHead('Where is my data saved?')}${dataPanel().split('<div class="card pad">')[0].replace('<div class="card pad storage', '<div class="storage')}</div>`;
  }
};
