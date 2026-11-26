import { esc, icon, money, fmtDay, fmtDate, fmtTime, today, initials, prettyPhone, waLink, telLink, upiLink, fill, uid, num } from './util.js';
import { S, ST, STAGES, svc, jobBalance, jobStage, isOverdue, all, get, batch, trackOp, trackUrl, PAY_MODES, langName } from './store.js';
import { formModal, closeModal, toast, printHTML } from './ui.js';

export const STAGE_TONE = ['s-new', 's-work', 's-work', 's-work', 's-work', 's-att', 's-ready', 's-done'];
export const stageChip = j => { const s = jobStage(j); return `<span class="chip ${STAGE_TONE[s]}">${esc(STAGES[s])}</span>`; };
export const avatar = (name, cls = '') => `<span class="av ${cls}" style="--h:${hue(name)}">${esc(initials(name))}</span>`;
const hue = s => { let h = 0; for (const c of String(s || '')) h = (h * 17 + c.charCodeAt(0)) % 360; return h; };

export function jobCard(j) {
  const bal = jobBalance(j), od = isOverdue(j);
  const langs = ['trans', 'cert'].includes(j.service) ? `${j.from} → ${j.to} · ` : '';
  return `<a class="card job-card" href="#/job/${j.id}">
  <div class="jc-top"><span class="jno">${esc(j.no)}</span>${j.urgent ? '<span class="chip s-urgent">Urgent</span>' : ''}${stageChip(j)}</div>
  <div class="jc-main">${avatar(j.name)}<div class="grow"><b>${esc(j.name)}</b><span class="muted">${esc(j.doc)} · ${langs}${j.pages || 1} pg</span></div></div>
  <div class="jc-foot"><span class="${od ? 'bad' : 'muted'}">${icon('clock')} ${od ? 'Overdue · ' : 'Due '}${fmtDay(j.due)}</span><span class="${bal ? 'due' : 'ok'}">${bal ? 'Balance ' + money(bal) : 'Paid ' + icon('check')}</span></div></a>`;
}

export function tplData(j, extra = {}) {
  const st = ST();
  return { name: j.name, job: j.no, document: j.doc, due: fmtDate(j.due), total: money(j.total), paid: money(j.paid), balance: money(jobBalance(j)),
    stage: STAGES[jobStage(j)], biz: st.bizName, phone: st.phone ? prettyPhone(st.phone) : '', link: trackUrl(j) ? 'Track: ' + trackUrl(j) : '',
    upi: st.upi && jobBalance(j) ? 'Pay by UPI: ' + st.upi : '', ...extra };
}
export function sendWA(j, key, extra) {
  const text = fill(ST().templates[key], tplData(j, extra)).replace(/\n\s*\n/g, '\n').replace(/ {2,}/g, ' ');
  window.open(waLink(j.phone, text), '_blank', 'noopener');
}

export function paymentModal(j, { amount, mode = 'Cash', after } = {}) {
  const bal = jobBalance(j), st = ST();
  const qr = st.upi ? `<div class="upi-box" id="upiBox" data-vpa="${esc(st.upi)}" data-name="${esc(st.upiName || st.bizName)}" data-note="${esc(j.no)}"></div>` : `<p class="hint">${icon('help')} Add your UPI ID in Settings → Business profile to show a payment QR here.</p>`;
  formModal({
    title: 'Record payment', sub: `${j.no} · ${j.name} · Balance ${money(bal)}`, submit: 'Save payment',
    fields: [
      { k: 'amount', label: 'Amount received (₹)', type: 'number', value: amount ?? bal, required: true, half: true },
      { k: 'mode', label: 'Payment mode', type: 'select', options: PAY_MODES, value: mode, half: true },
      { k: 'date', label: 'Date', type: 'date', value: today(), half: true },
      { k: 'note', label: 'Note (optional)', placeholder: 'e.g. UPI ref no.', half: true },
      { k: 'send', label: 'Open WhatsApp receipt after saving', type: 'checkbox', value: true }
    ],
    extra: qr,
    onSubmit: fd => {
      const amt = num(fd.amount); if (amt <= 0) return toast('Enter an amount', 'error');
      const p = { id: uid(), jobId: j.id, jobNo: j.no, customerId: j.customerId, name: j.name, amount: amt, mode: fd.mode, date: fd.date || today(), at: new Date().toISOString(), by: S.me?.name || '', note: fd.note || '' };
      const nj = { ...j, paid: (j.paid || 0) + amt };
      batch([['put', 'payments', p], ['put', 'jobs', nj], ...trackOp(nj)]);
      closeModal(); toast(money(amt) + ' received for ' + j.no);
      if (fd.send && j.phone) sendWA(nj, 'receipt', { amount: money(amt), mode: fd.mode });
      after && after(nj);
    }
  });
  setTimeout(() => drawUPI(), 30);
  const amtEl = document.querySelector('#f_amount'), modeEl = document.querySelector('#f_mode');
  amtEl?.addEventListener('input', drawUPI); modeEl?.addEventListener('change', drawUPI);
}
export function drawUPI() {
  const box = document.querySelector('#upiBox'); if (!box) return;
  const mode = document.querySelector('#f_mode')?.value, amt = num(document.querySelector('#f_amount')?.value);
  if (mode !== 'UPI') { box.innerHTML = ''; box.hidden = true; return; }
  box.hidden = false;
  const link = upiLink(box.dataset.vpa, box.dataset.name, amt, box.dataset.note);
  box.innerHTML = `<div class="qr">${qrSVG(link)}</div><div><b>Scan to pay ${money(amt)}</b><span class="muted">${esc(box.dataset.vpa)}</span><small>Customer scans with GPay / PhonePe / Paytm. Save the payment after you see the money arrive.</small></div>`;
}
export function qrSVG(text, cell = 4) {
  if (!window.qrcode) return '<small>QR unavailable offline</small>';
  const q = window.qrcode(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: cell, margin: 2, scalable: true });
}

// ---------- printable documents ----------
const printHead = st => `<div class="p-head"><div class="p-brand"><div class="p-logo">${esc((st.bizName || 'T')[0])}</div><div><h1>${esc(st.bizName)}</h1><p>${esc(st.tagline)}</p><p>${esc(st.address)}${st.phone ? ' · ' + esc(prettyPhone(st.phone)) : ''}</p>${st.gstOn && st.gstin ? `<p>GSTIN: ${esc(st.gstin)}</p>` : ''}</div></div></div>`;
export function printMemo(j) {
  const st = ST(), pays = all('payments').filter(p => p.jobId === j.id).sort((a, b) => (a.at || '').localeCompare(b.at || ''));
  printHTML(`<div class="p-doc">${printHead(st)}
  <div class="p-title"><h2>${st.gstOn ? 'TAX INVOICE' : 'CASH MEMO'}</h2><div><b>${esc(j.no)}</b><br>Date: ${fmtDate(j.createdDate || today())}</div></div>
  <div class="p-meta"><div><span>Customer</span><b>${esc(j.name)}</b><br>${esc(prettyPhone(j.phone))}${j.place ? ' · ' + esc(j.place) : ''}</div><div><span>Document</span><b>${esc(j.doc)}</b><br>${esc(svc(j.service).label)}${['trans', 'cert'].includes(j.service) ? ' · ' + langName(j.from) + ' → ' + langName(j.to) : ''}</div><div><span>Ready by</span><b>${fmtDate(j.due)}</b></div></div>
  <table class="p-table"><thead><tr><th>#</th><th>Description</th><th class="r">Amount</th></tr></thead><tbody>
  ${(j.lines || []).map((l, i) => `<tr><td>${i + 1}</td><td>${esc(l.label)}</td><td class="r">${money(l.amount)}</td></tr>`).join('')}</tbody>
  <tfoot><tr><td></td><td>Total</td><td class="r">${money(j.total)}</td></tr><tr><td></td><td>Paid${pays.length ? ' (' + pays.map(p => p.mode).filter((v, i, a) => a.indexOf(v) === i).join(', ') + ')' : ''}</td><td class="r">${money(j.paid)}</td></tr><tr class="bal"><td></td><td>Balance</td><td class="r">${money(jobBalance(j))}</td></tr></tfoot></table>
  ${!st.gstOn ? '<p class="p-note">GST not applicable.</p>' : ''}
  <div class="p-foot">${st.upi && jobBalance(j) ? `<div class="p-qr">${qrSVG(upiLink(st.upi, st.upiName || st.bizName, jobBalance(j), j.no), 3)}<small>Scan to pay<br>${esc(st.upi)}</small></div>` : '<div></div>'}<div class="p-sign"><span></span>Authorised signatory</div></div>
  <p class="p-small">${esc(st.billFooter)}</p></div>`);
}
export function printToken(j) {
  const st = ST(), url = trackUrl(j);
  printHTML(`<div class="p-token"><h1>${esc(st.bizName)}</h1><p>${esc(st.phone ? prettyPhone(st.phone) : st.address)}</p><div class="tk-no">${esc(j.no)}</div>
  <p><b>${esc(j.name)}</b><br>${esc(j.doc)} · ${j.pages || 1} pg</p><p>Ready by: <b>${fmtDate(j.due)}</b></p><p>Total ${money(j.total)} · Paid ${money(j.paid)}<br><b>Balance ${money(jobBalance(j))}</b></p>
  ${url ? `<div class="tk-qr">${qrSVG(url, 3)}</div><small>Scan to track your document</small>` : ''}<p class="p-small">Please bring this token when collecting. ${esc(st.hours || '')}</p></div>`);
}

export const contactBtns = (phone, name) => phone ? `<a class="btn sm ghost" href="${telLink(phone)}">${icon('phone')}Call</a><a class="btn sm wa" target="_blank" rel="noopener" href="${waLink(phone, 'Hello ' + (name || '') + ', ')}">${icon('wa')}WhatsApp</a>` : '';
export const sectionHead = (t, right = '') => `<div class="sec-head"><h3>${esc(t)}</h3>${right}</div>`;
export const statTile = (label, value, sub, ic, tone = '') => `<div class="stat ${tone}"><span class="st-ic">${icon(ic)}</span><div><span class="st-l">${esc(label)}</span><b class="st-v">${value}</b>${sub ? `<span class="st-s">${sub}</span>` : ''}</div></div>`;
export const staffName = id => get('staff', id)?.name || '';
export { fmtTime };
