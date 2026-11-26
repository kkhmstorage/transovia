import { $, esc, icon, money } from './util.js';

export function toast(msg, kind = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind; t.setAttribute('role', 'status');
  t.innerHTML = icon(kind === 'error' ? 'alert' : 'check') + '<span>' + esc(msg) + '</span>';
  $('#toasts').appendChild(t);
  setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 3700);
}

let modalSubmit = null;
export function openModal(inner, { onSubmit, wide } = {}) {
  const root = $('#modal-root');
  root.innerHTML = `<div class="backdrop" data-act="closeModal"></div><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${inner}</div>`;
  root.classList.add('open'); document.body.classList.add('noscroll');
  modalSubmit = onSubmit || null;
  const f = root.querySelector('input:not([type=hidden]):not([type=radio]):not([type=checkbox]),select,textarea');
  if (f && matchMedia('(min-width:700px)').matches) setTimeout(() => f.focus(), 40);
}
export function closeModal() { const r = $('#modal-root'); r.classList.remove('open'); r.innerHTML = ''; document.body.classList.remove('noscroll'); modalSubmit = null; }
export function modalSubmitHandler(form) { if (modalSubmit) { const fd = Object.fromEntries(new FormData(form)); form.querySelectorAll('input[type=checkbox]').forEach(c => { if (!c.name.endsWith('[]')) fd[c.name] = c.checked; }); const multi = {}; form.querySelectorAll('input[type=checkbox]:checked').forEach(c => { if (c.name.endsWith('[]')) (multi[c.name.slice(0, -2)] ||= []).push(c.value); }); Object.assign(fd, multi); return modalSubmit(fd, form); } }

export const modalHead = (title, sub = '') => `<div class="m-head"><div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div><button type="button" class="icon-btn" data-act="closeModal" aria-label="Close">${icon('x')}</button></div>`;

export function field(f) {
  const id = 'f_' + f.k, v = f.value ?? '', req = f.required ? 'required' : '';
  const lab = `<label for="${id}">${esc(f.label)}${f.required ? ' <span class="req">*</span>' : ''}</label>`;
  let input;
  if (f.type === 'select') input = `<select id="${id}" name="${f.k}" ${req}>${(f.options || []).map(o => { const [val, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
  else if (f.type === 'textarea') input = `<textarea id="${id}" name="${f.k}" rows="${f.rows || 3}" placeholder="${esc(f.placeholder || '')}" ${req}>${esc(v)}</textarea>`;
  else if (f.type === 'checkbox') return `<label class="check ${f.half ? 'half' : ''}"><input type="checkbox" name="${f.k}" ${v ? 'checked' : ''}><span>${esc(f.label)}</span></label>`;
  else input = `<input id="${id}" name="${f.k}" type="${f.type || 'text'}" value="${esc(v)}" placeholder="${esc(f.placeholder || '')}" ${f.type === 'number' ? 'inputmode="decimal" step="any" min="' + (f.min ?? 0) + '"' : ''} ${f.list ? 'list="' + f.list + '"' : ''} ${f.minlength ? 'minlength="' + f.minlength + '"' : ''} ${f.pattern ? 'pattern="' + f.pattern + '"' : ''} ${f.auto ? 'autocomplete="' + f.auto + '"' : ''} ${req}>`;
  return `<div class="fld ${f.half ? 'half' : ''}">${lab}${input}${f.hint ? `<small>${esc(f.hint)}</small>` : ''}</div>`;
}

export function formModal({ title, sub, fields, submit = 'Save', onSubmit, extra = '', danger = '' }) {
  openModal(`<form class="m-form" data-form="modal" novalidate>${modalHead(title, sub)}<div class="m-body"><div class="fgrid">${fields.map(field).join('')}</div>${extra}</div>
  <div class="m-foot">${danger}<span class="sp"></span><button type="button" class="btn ghost" data-act="closeModal">Cancel</button><button class="btn primary" type="submit">${icon('check')}${esc(submit)}</button></div></form>`, { onSubmit });
}

export function confirmBox(title, text, okLabel, onOk, kind = 'danger') {
  openModal(`<form class="m-form" data-form="modal">${modalHead(title)}<div class="m-body"><p class="lead">${esc(text)}</p></div>
  <div class="m-foot"><span class="sp"></span><button type="button" class="btn ghost" data-act="closeModal">Cancel</button><button class="btn ${kind}" type="submit">${esc(okLabel)}</button></div></form>`, { onSubmit: () => { closeModal(); onOk(); } });
}

// ---------- charts (plain SVG) ----------
export function barChart(data, { h = 150, money: m = true, accentLast = true } = {}) {
  if (!data.length) return '';
  const max = Math.max(1, ...data.map(d => d.v)), many = data.length > 12;
  return `<div class="bars${many ? ' many' : ''}" style="height:${h}px" role="img" aria-label="Bar chart">${data.map((d, i) => `<div class="bar-col" title="${esc(d.l)}: ${m ? money(d.v) : d.v}">
    <span class="bar-v">${d.v ? (m ? shortMoney(d.v) : d.v) : ''}</span><div class="bar-track"><i class="${accentLast && i === data.length - 1 ? 'gold' : ''}" style="height:${d.v ? Math.max(3, d.v / max * 100) : 0}%"></i></div><span class="bar-l">${!many || i % 5 === 0 || i === data.length - 1 ? esc(d.l) : ''}</span></div>`).join('')}</div>`;
}
export const shortMoney = v => v >= 100000 ? '₹' + (v / 100000).toFixed(v >= 1e6 ? 0 : 1) + 'L' : v >= 1000 ? '₹' + (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'k' : '₹' + Math.round(v);
export function hbars(rows, { money: m = false } = {}) {
  const max = Math.max(1, ...rows.map(r => r.v));
  return `<div class="hbars">${rows.map((r, i) => `<div class="hb"><div class="hb-top"><span>${esc(r.l)}</span><b>${m ? money(r.v) : esc(r.t ?? r.v)}</b></div><div class="hb-track"><i style="width:${(r.v / max) * 100}%;background:${PAL[i % PAL.length]}"></i></div></div>`).join('') || '<p class="muted">No data for this period.</p>'}</div>`;
}
export const PAL = ['#1F4A8A', '#C9A227', '#2E8B7A', '#7A5BB5', '#D9734E', '#4F7FC4', '#8C9BB0'];
export function donut(rows, size = 132) {
  const tot = rows.reduce((a, r) => a + r.v, 0) || 1; let acc = 0; const r = 52, c = 2 * Math.PI * r;
  const segs = rows.map((x, i) => { const len = (x.v / tot) * c, s = `<circle r="${r}" cx="66" cy="66" fill="none" stroke="${PAL[i % PAL.length]}" stroke-width="18" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-acc}" transform="rotate(-90 66 66)"><title>${esc(x.l)}: ${x.v}</title></circle>`; acc += len; return s; }).join('');
  return `<div class="donut-wrap"><svg width="${size}" height="${size}" viewBox="0 0 132 132" role="img" aria-label="Share chart"><circle r="${r}" cx="66" cy="66" fill="none" stroke="#EEF1F6" stroke-width="18"/>${segs}<text x="66" y="62" text-anchor="middle" class="dn-n">${rows.reduce((a, r) => a + r.v, 0)}</text><text x="66" y="80" text-anchor="middle" class="dn-l">jobs</text></svg>
  <ul class="legend">${rows.map((x, i) => `<li><i style="background:${PAL[i % PAL.length]}"></i>${esc(x.l)}<b>${Math.round(x.v / tot * 100)}%</b></li>`).join('')}</ul></div>`;
}
export function sparkline(vals, w = 120, h = 36) {
  const max = Math.max(1, ...vals), step = w / Math.max(1, vals.length - 1);
  const pts = vals.map((v, i) => [i * step, h - 4 - (v / max) * (h - 8)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d} L${w} ${h} L0 ${h}z" fill="rgba(240,203,98,.18)"/><path d="${d}" fill="none" stroke="#F0CB62" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${pts.length ? `<circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="3" fill="#F0CB62"/>` : ''}</svg>`;
}

export function printHTML(html) {
  const p = $('#print'); p.innerHTML = html; document.body.classList.add('printing');
  setTimeout(() => { window.print(); setTimeout(() => { document.body.classList.remove('printing'); p.innerHTML = ''; }, 300); }, 120);
}

// Empty-state illustration
export const emptyArt = (title, text, action = '') => `<div class="empty"><svg width="150" height="110" viewBox="0 0 150 110" aria-hidden="true">
<ellipse cx="75" cy="100" rx="56" ry="7" fill="#E8ECF3"/><rect x="38" y="14" width="62" height="78" rx="8" fill="#fff" stroke="#C9D3E3" stroke-width="2"/>
<rect x="50" y="8" width="62" height="78" rx="8" fill="#fff" stroke="#1F4A8A" stroke-width="2"/><path d="M61 28h40M61 38h40M61 48h28" stroke="#C9D3E3" stroke-width="4" stroke-linecap="round"/>
<circle cx="104" cy="70" r="15" fill="#F6E7B6" stroke="#C9A227" stroke-width="2"/><path d="m97 70 5 5 9-10" stroke="#9A7414" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
<h3>${esc(title)}</h3><p>${esc(text)}</p>${action}</div>`;
