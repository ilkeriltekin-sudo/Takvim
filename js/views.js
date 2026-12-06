/* Takvim - görünümler ve paneller (yalnızca HTML üretir) */
(function () {
'use strict';
const { S, pad, ymd, parseYmd, addDays, diffDays, MONTHS, DAYS, DAYS_S, toMin, fromMin, isoWeek } = T;
const A = window.A = {};
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
A.$ = $; A.esc = esc;
const U = A.U = { view: S.settings.view || 'ay', cur: new Date(), sel: ymd(new Date()), tab: 'takvim', sideTab: 'gundem', sheet: null, listId: S.lists[0] && S.lists[0].id, scroll: null };
const ws = () => S.settings.weekStart;
const startOfWeek = A.startOfWeek = d => addDays(d, -((d.getDay() - ws() + 7) % 7));
const fmtShort = ds => { const d = parseYmd(ds); return d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3); };
const fmtDMY = ds => ds.split('-').reverse().join('.');
const fmtDur = A.fmtDur = ms => { const m = Math.floor(ms / 60000), h = Math.floor(m / 60); if (m < 1) return '1 dakikadan az'; return h ? h + ' sa ' + (m % 60) + ' dk' : m + ' dk'; };
const linkify = s => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
A.linkify = linkify;
const TABS = [['gundem', 'Gündem'], ['gorev', 'Görevler'], ['alisveris', 'Alışveriş'], ['not', 'Notlar']];
A.fmtShort = fmtShort; A.fmtDMY = fmtDMY;

/* ---------- Mini takvim ---------- */
A.renderMini = function () {
  const y = U.cur.getFullYear(), m = U.cur.getMonth(), today = ymd(new Date());
  const start = startOfWeek(new Date(y, m, 1)), wn = S.settings.weekNumbers;
  let h = `<div class="mini-h"><h2>${MONTHS[m]}<span>${y}</span></h2><div class="row"><button class="btn" data-act="mprev" aria-label="Önceki ay">&#8249;</button><button class="btn" data-act="mnext" aria-label="Sonraki ay">&#8250;</button></div></div>`;
  h += `<div class="mg${wn ? '' : ' nown'}">` + (wn ? '<span class="dn"></span>' : '');
  for (let i = 0; i < 7; i++) h += `<span class="dn">${DAYS_S[(ws() + i) % 7].slice(0, 2)}</span>`;
  for (let w = 0; w < 6; w++) {
    if (wn) h += `<span class="wk">${isoWeek(addDays(start, w * 7 + (ws() === 0 ? 1 : 0)))}</span>`;
    for (let d = 0; d < 7; d++) {
      const dt = addDays(start, w * 7 + d), ds = ymd(dt), info = T.dayInfo(ds);
      const cls = ['d', dt.getMonth() !== m ? 'o' : '', dt.getDay() === 0 ? 'sun' : '', info.hol.some(x => !x.half) ? 'hol' : '', ds === today ? 't' : '', ds === U.sel ? 's' : ''].filter(Boolean).join(' ');
      const dot = T.hasContent(ds) ? '<i></i>' : (info.rel.length ? '<i class="g"></i>' : '');
      h += `<button class="${cls}" data-act="pick" data-d="${ds}" aria-label="${dt.getDate()} ${MONTHS[dt.getMonth()]}">${dt.getDate()}${dot}</button>`;
    }
  }
  $('#mini').innerHTML = h + '</div>';
};

/* ---------- Sekmeler ---------- */
A.renderTabs = function () {
  const side0 = U.tab === 'takvim' ? U.sideTab : U.tab, side = TABS.some(t => t[0] === side0) ? side0 : 'gundem';
  $('#tabs').innerHTML = TABS.map(([k, n]) => `<button class="${k === side ? 'on' : ''}" data-act="tab" data-tab="${k}">${n}</button>`).join('');
  $('#bottom').innerHTML = [['takvim', 'Takvim']].concat(TABS).map(([k, n]) => `<button class="${k === U.tab ? 'on' : ''}" data-act="tab" data-tab="${k}">${n}</button>`).join('');
  document.body.dataset.tab = U.tab;
};

/* ---------- Ortak parçalar ---------- */
const todoRow = A.todoRow = t => {
  const late = t.date && t.date < ymd(new Date()) && !t.done;
  const due = t.date ? fmtShort(t.date) + (t.time ? ' ' + t.time : '') : '';
  return `<div class="trow${t.done ? ' done' : ''}"><button class="ck${t.done ? ' on' : ''}" data-act="tdt" data-id="${t.id}" aria-label="${t.done ? 'Tamamlandı, geri al' : 'Tamamla'}"></button><div class="tb" data-act="tdedit" data-id="${t.id}"><span class="tt">${esc(t.title)}</span>${due ? `<small class="due${late ? ' late' : ''}">${due}</small>` : ''}</div><button class="x" data-act="tddel" data-id="${t.id}" aria-label="Sil">&times;</button></div>`;
};
const evRow = A.evRow = (o, ds) => {
  const c = T.calOf(o.ev.calId).color;
  return `<div class="ag-ev" data-act="ev" data-id="${o.ev.id}" data-d="${o.occ || ds}" style="--c:${c}"><span class="t">${o.allDay ? 'tüm gün' : fromMin(o.sm)}</span><span class="ti">${esc(o.ev.title)}</span>${o.ev.loc ? `<small>${esc(o.ev.loc)}</small>` : ''}</div>`;
};
const holRows = info => info.hol.map(x => `<div class="ag-hol"${x.approx ? ' title="Tahmini tarih, Diyanet teyidi bekleniyor"' : ''}>${esc(x.name)}${x.half ? ' (yarım gün)' : ''}${x.approx ? ' ~' : ''}</div>`).join('') +
  info.rel.map(x => `<div class="ag-rel"${x.approx ? ' title="Tahmini tarih"' : ''}>${esc(x.name)}${x.approx ? ' ~' : ''}</div>`).join('');
const noteCard = A.noteCard = n => `<div class="ncard nc-${n.color || 'gray'}" role="button" tabindex="0" data-act="noteopen" data-id="${n.id}"><h4><span>${esc(n.title || '(başlıksız)')}</span>${n.pinned ? '<small>Sabit</small>' : ''}</h4>${n.body ? `<p>${linkify(n.body)}</p>` : ''}${n.date ? `<small>${fmtShort(n.date)}</small>` : ''}</div>`;

// Namaz kartı (her vakit kendi renginde)
function vcard(ds, i, now, label) {
  const p = T.prayerDay(ds), v = T.VAKITS[i], st = T.vakitState(ds, i, now);
  const name = label || T.vakitName(i, ds);
  const start = p ? p.t[v.a] : '--:--', end = p && v.b != null ? p.t[v.b] : null;
  const d = `data-d="${ds}" data-v="${v.k}"`;
  let act;
  switch (st.st) {
    case 'k': act = `<button class="done-pill" data-act="pm" ${d} data-s="" aria-label="${esc(name)} işaretini geri al">&#10003; Kıldım<small>${st.mark.t}</small></button>`; break;
    case 'z': act = `<button class="done-pill z" data-act="pm" ${d} data-s="" aria-label="${esc(name)} işaretini geri al">&#10003; Kaza kıldım<small>${st.mark.t}</small></button>`; break;
    case 'active': act = `<button class="btn primary sm" data-act="pm" ${d} data-s="k">Kıldım</button><span class="left" data-left="${st.w[1].getTime()}">${fmtDur(st.w[1] - now)} kaldı</span>`; break;
    case 'missed': act = `<span class="status bad">Kılınmadı</span><button class="btn sm" data-act="pm" ${d} data-s="z">Kaza kıldım</button><button class="btn sm" data-act="pm" ${d} data-s="k">Kıldım</button>`; break;
    case 'old': act = `<span class="status">Kayıt yok</span><button class="btn sm" data-act="pm" ${d} data-s="z">Kaza kıldım</button><button class="btn sm" data-act="pm" ${d} data-s="k">Kıldım</button>`; break;
    case 'wait': act = '<span class="status">Vakti gelmedi</span>'; break;
    default: act = '<span class="status">Veri yok</span>';
  }
  return `<div class="vcard v-${v.k} pr-${st.st}"><div class="vc-h"><span class="pname">${esc(name)}</span><span class="ptime">${start}</span>${end ? `<span class="pend">&rarr; ${end}</span>` : ''}</div><div class="vc-a">${act}</div></div>`;
}
A.vcards = function (ds, grid) {
  const now = new Date();
  let h = `<div class="vcards${grid ? ' grid' : ''}">`;
  for (let i = 0; i < 5; i++) h += vcard(ds, i, now);
  return h + '</div>';
};
A.prayerRows = function (ds) {
  const p = T.prayerDay(ds);
  if (!p) return '<p class="empty">Bu gün için namaz vakti verisi yok. Ayarlar bölümünden Excel yükleyebilirsin.</p>';
  return `<p class="empty">İmsak ${p.t[0]} &middot; Güneş ${p.t[1]}</p>` + A.vcards(ds, false);
};
const dots = ds => T.dayDots(ds).map((s, i) => `<span class="pd pd-${s} v-${T.VAKITS[i].k}"></span>`).join('');

/* ---------- Paneller ---------- */
function vakitStrip() {
  const now = new Date(), ds = ymd(now), p = T.prayerDay(ds);
  if (!p) return '';
  const cur = T.nowVakit(now);
  let h = '';
  if (cur) {
    const st = T.vakitState(cur.ds, cur.i, now), name = (cur.ds !== ds ? 'Dünün ' : '') + T.vakitName(cur.i, cur.ds), d = `data-d="${cur.ds}" data-v="${T.VAKITS[cur.i].k}"`;
    h += `<div class="vnow v-${T.VAKITS[cur.i].k}"><div><small>Şu an</small><b>${esc(name)}</b><span class="left" data-left="${cur.w[1].getTime()}">${fmtDur(cur.left)} kaldı</span></div>${st.st === 'k' || st.st === 'z' ? `<button class="done-pill${st.st === 'z' ? ' z' : ''}" data-act="pm" ${d} data-s="">&#10003; ${st.st === 'z' ? 'Kaza' : 'Kıldım'}</button>` : `<button class="btn primary sm" data-act="pm" ${d} data-s="k">Kıldım</button>`}</div>`;
  } else {
    const nxt = T.nextVakit(now);
    if (nxt) h += `<div class="vnow v-${T.VAKITS[nxt.i].k}"><div><small>Sıradaki vakit</small><b>${esc(T.vakitName(nxt.i, nxt.ds))} ${T.prayerDay(nxt.ds).t[T.VAKITS[nxt.i].a]}</b><span class="left" data-left-in="${nxt.w[0].getTime()}">${fmtDur(nxt.in)} sonra</span></div></div>`;
  }
  return h + '<div class="vstrip" data-act="gotoday" title="Bugünün Gün görünümüne git">' + T.VAKITS.map((v, i) => `<div class="v-${v.k}${cur && cur.ds === ds && cur.i === i ? ' on' : ''}">${T.vakitName(i, ds)}<b>${p.t[v.a]}</b></div>`).join('') + '</div>';
}
function pGundem() {
  const now = new Date(), today = ymd(now);
  let h = vakitStrip();
  const od = T.overdue(today);
  if (od.length) h += `<div class="sec"><h3 class="red">Geciken görevler</h3>${od.map(todoRow).join('')}</div>`;
  for (const d of T.agenda(now, 21)) {
    const df = diffDays(parseYmd(d.ds), now), dt = parseYmd(d.ds);
    const lab = df === 0 ? 'Bugün' : df === 1 ? 'Yarın' : DAYS[dt.getDay()];
    h += `<div class="sec"><div class="dh" data-act="day" data-d="${d.ds}"><span>${lab}</span><small>${dt.getDate()} ${MONTHS[dt.getMonth()]}</small></div>`;
    h += holRows(d.info) + d.evs.map(o => evRow(o, d.ds)).join('') + d.tds.map(todoRow).join('') + d.nts.map(n => `<div class="ag-note" data-act="noteopen" data-id="${n.id}">Not: ${esc(n.title || n.body.slice(0, 30))}</div>`).join('');
    if (!d.info.hol.length && !d.info.rel.length && !d.evs.length && !d.tds.length && !d.nts.length) h += '<p class="empty">Bugün için kayıt yok.</p>';
    h += '</div>';
  }
  return h;
}
function pGorev() {
  const today = ymd(new Date());
  const open = S.todos.filter(t => !t.done), done = S.todos.filter(t => t.done);
  const grp = (title, arr, cls) => arr.length ? `<div class="sec"><h3${cls ? ' class="' + cls + '"' : ''}>${title}</h3>${arr.map(todoRow).join('')}</div>` : '';
  const byDate = (a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''));
  let h = `<div class="addbox"><input type="text" id="td-text" data-enter="tdadd" placeholder="Yeni görev" autocomplete="off" aria-label="Yeni görev"><div class="row"><input type="date" id="td-date" aria-label="Tarih"><input type="time" id="td-time" aria-label="Saat" style="width:110px;flex:none"></div><button class="btn primary" data-act="tdadd">Görev ekle</button></div>`;
  h += grp('Geciken', open.filter(t => t.date && t.date < today).sort(byDate), 'red');
  h += grp('Bugün', open.filter(t => t.date === today).sort(byDate));
  h += grp('Yaklaşan', open.filter(t => t.date > today).sort(byDate));
  h += grp('Tarihsiz', open.filter(t => !t.date));
  if (done.length) h += `<div class="sec"><h3>Tamamlanan<button data-act="tdclear">Temizle</button></h3>${done.slice(-15).reverse().map(todoRow).join('')}</div>`;
  if (!S.todos.length) h += '<p class="empty">Henüz görev yok. Tarih verirsen takvimde de görünür.</p>';
  return h;
}
function pAlis() {
  let h = '<div class="chips-row">' + S.lists.map(l => `<button class="pill${l.id === (A.curList() || {}).id ? ' on' : ''}" data-act="slpick" data-id="${l.id}">${esc(l.name)}</button>`).join('') + '<button class="pill" data-act="slnew">+ Liste</button></div>';
  const L = A.curList();
  if (!L) return h + '<p class="empty">Henüz liste yok. "+ Liste" ile başla.</p>';
  const total = L.items.length, done = L.items.filter(i => i.done).length;
  h += `<div class="ltitle"><h2>${esc(L.name)}</h2><button class="btn sm" data-act="slren">Adı değiştir</button><button class="btn sm danger" data-act="sldel">Sil</button></div>`;
  h += `<small class="muted">${total ? done + ' / ' + total + ' ürün alındı' : 'Liste boş'}</small><div class="prog"><i style="width:${total ? done / total * 100 : 0}%"></i></div>`;
  const cats = [...new Set(L.items.map(i => i.cat).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
  h += `<div class="addbox"><input type="text" id="sl-text" data-enter="sladd" placeholder="Ürün ekle" autocomplete="off" aria-label="Ürün adı"><div class="row"><input type="text" id="sl-qty" data-enter="sladd" class="qty" placeholder="Miktar" aria-label="Miktar" autocomplete="off"><input type="text" id="sl-cat" data-enter="sladd" list="cats" placeholder="Kategori" aria-label="Kategori" autocomplete="off"><button class="btn primary" data-act="sladd">Ekle</button></div><datalist id="cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div>`;
  const row = i => `<div class="trow${i.done ? ' done' : ''}"><button class="ck sq${i.done ? ' on' : ''}" data-act="slt" data-id="${i.id}" aria-label="${i.done ? 'Geri al' : 'Alındı'}"></button><div class="tb" data-act="sled" data-id="${i.id}"><span class="tt">${esc(i.text)}${i.qty ? `<span class="qtychip">${esc(i.qty)}</span>` : ''}</span></div><button class="x" data-act="slx" data-id="${i.id}" aria-label="Sil">&times;</button></div>`;
  const todo = L.items.filter(i => !i.done);
  const plain = todo.filter(i => !i.cat);
  h += plain.map(row).join('');
  for (const c of cats) { const arr = todo.filter(i => i.cat === c); if (arr.length) h += `<div class="catl">${esc(c)}</div>` + arr.map(row).join(''); }
  if (!todo.length && total) h += '<p class="empty">Hepsi alındı.</p>';
  if (done) h += `<div class="catl">Alınanlar (${done})</div>` + L.items.filter(i => i.done).map(row).join('') + '<div class="row" style="margin-top:12px"><button class="btn sm" data-act="slclear">Alınanları temizle</button><button class="btn sm" data-act="slreset">Hepsini sıfırla</button></div>';
  return h;
}
A.curList = () => S.lists.find(l => l.id === U.listId) || S.lists[0];
function pNot() {
  const ns = S.notes.slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updated - a.updated);
  return `<div class="addbox"><button class="btn primary" data-act="notenew">+ Yeni not</button></div>` + (ns.length ? ns.map(noteCard).join('') : '<p class="empty">Henüz not yok.</p>');
}
A.renderPanel = function () {
  const side = U.tab === 'takvim' ? U.sideTab : U.tab;
  const fn = { gundem: pGundem, gorev: pGorev, alisveris: pAlis, not: pNot }[side] || pGundem;
  $('#panel').innerHTML = fn();
};

/* ---------- Ana görünümler ---------- */
function chipsFor(ds, opt) {
  const info = T.dayInfo(ds), out = [];
  for (const x of info.hol) out.push({ c: 'hol', h: `<div class="chip hol"${x.approx ? ' title="Tahmini tarih"' : ''}>${esc(x.name)}${x.half ? ' ½' : ''}${x.approx ? ' ~' : ''}</div>`, dot: 'var(--red)' });
  for (const x of info.rel) out.push({ c: 'rel', h: `<div class="chip rel">${esc(x.name)}</div>`, dot: 'var(--gold)' });
  for (const o of T.eventsOn(ds)) {
    const c = T.calOf(o.ev.calId).color;
    out.push({ c: 'ev', h: `<div class="chip ev" data-act="ev" data-id="${o.ev.id}" data-d="${o.occ}" style="--c:${c}">${o.allDay ? '' : '<i>' + fromMin(o.sm) + '</i>'}${esc(o.ev.title)}</div>`, dot: c });
  }
  for (const t of T.todosOn(ds)) out.push({ c: 'td', h: `<div class="chip td${t.done ? ' done' : ''}" data-act="tdt" data-id="${t.id}" title="Görev: işaretlemek için dokun">${t.done ? '&#9745;' : '&#9744;'} ${esc(t.title)}</div>`, dot: 'var(--muted)' });
  return out;
}
function viewAy() {
  const y = U.cur.getFullYear(), m = U.cur.getMonth(), today = ymd(new Date()), wn = S.settings.weekNumbers;
  const first = new Date(y, m, 1), start = startOfWeek(first);
  const rows = Math.ceil(((first.getDay() - ws() + 7) % 7 + new Date(y, m + 1, 0).getDate()) / 7);
  let h = `<div class="mv${wn ? ' wn' : ''}"><div class="mv-head">${wn ? '<span></span>' : ''}`;
  for (let i = 0; i < 7; i++) h += `<span>${DAYS_S[(ws() + i) % 7]}</span>`;
  h += `</div><div class="mv-grid" style="--rows:${rows}">`;
  for (let w = 0; w < rows; w++) {
    h += '<div class="mv-week">' + (wn ? `<span class="wnum">${isoWeek(addDays(start, w * 7 + (ws() === 0 ? 1 : 0)))}</span>` : '');
    for (let d = 0; d < 7; d++) {
      const dt = addDays(start, w * 7 + d), ds = ymd(dt), info = T.dayInfo(ds);
      const ch = chipsFor(ds), cls = ['cell', dt.getMonth() !== m ? 'o' : '', dt.getDay() === 0 || dt.getDay() === 6 ? 'wk' : '', dt.getDay() === 0 ? 'sun' : '', info.hol.some(x => !x.half) ? 'hol' : '', ds === today ? 't' : '', ds === U.sel ? 's' : ''].filter(Boolean).join(' ');
      h += `<div class="${cls}" data-act="day" data-d="${ds}"><span class="num">${dt.getDate() === 1 ? dt.getDate() + ' ' + MONTHS[dt.getMonth()].slice(0, 3) : dt.getDate()}</span><div class="chips">${ch.slice(0, 3).map(x => x.h).join('')}${ch.length > 3 ? `<div class="more">+${ch.length - 3} daha</div>` : ''}</div><div class="mdots">${ch.slice(0, 4).map(x => `<s style="--c:${x.dot}"></s>`).join('')}</div><span class="pdots">${dots(ds)}</span></div>`;
    }
    h += '</div>';
  }
  h += '</div></div>';
  if (A.isMobile()) {
    const ds = U.sel, d = parseYmd(ds);
    h += `<div class="mday" id="mday"><div class="mday-h"><h2>${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}</h2><small>${esc(T.hicri(ds))}</small></div>${A.dayBody(ds, 'md')}</div>`;
  }
  return h;
}

const HH = 48;
function layoutCols(items) {
  items.sort((a, b) => a.sm - b.sm || b.em - a.em);
  let cluster = [], end = 0;
  const flush = () => { const cols = []; for (const it of cluster) { let c = 0; while (cols[c] > it.sm) c++; cols[c] = it.em; it.col = c; } cluster.forEach(it => { it.n = cols.length; }); cluster = []; end = 0; };
  for (const it of items) { if (cluster.length && it.sm >= end) flush(); cluster.push(it); end = Math.max(end, it.em); }
  if (cluster.length) flush();
  return items;
}
function viewGrid(days) {
  const n = days.length, today = ymd(new Date()), now = new Date();
  let head = '', all = '', body = '';
  for (const d of days) {
    const ds = ymd(d), info = T.dayInfo(ds);
    head += `<div class="${[d.getDay() === 0 ? 'sun' : '', ds === today ? 't' : '', info.hol.some(x => !x.half) ? 'hol' : ''].join(' ')}"><span class="dow">${n === 1 ? DAYS[d.getDay()] : DAYS_S[d.getDay()]}</span><span class="dnum" data-act="day" data-d="${ds}">${d.getDate()}</span></div>`;
    let ac = '';
    for (const x of info.hol) ac += `<div class="chip hol">${esc(x.name)}${x.half ? ' ½' : ''}</div>`;
    for (const x of info.rel) ac += `<div class="chip rel">${esc(x.name)}</div>`;
    const evs = T.eventsOn(ds), tds = T.todosOn(ds);
    for (const o of evs) if (o.allDay) ac += `<div class="chip ev" data-act="ev" data-id="${o.ev.id}" data-d="${o.occ}" style="--c:${T.calOf(o.ev.calId).color}">${esc(o.ev.title)}</div>`;
    for (const t of tds) if (!t.time) ac += `<div class="chip td${t.done ? ' done' : ''}" data-act="tdt" data-id="${t.id}">${t.done ? '&#9745;' : '&#9744;'} ${esc(t.title)}</div>`;
    all += `<div>${ac}</div>`;
    const items = [];
    for (const o of evs) if (!o.allDay) items.push({ k: 'ev', o, sm: o.sm, em: Math.max(o.em, o.sm + 30) });
    for (const t of tds) if (t.time) items.push({ k: 'td', t, sm: toMin(t.time), em: toMin(t.time) + 30 });
    layoutCols(items);
    let col = '';
    const p = T.prayerDay(ds);
    let vchips = '';
    if (p) {
      if (T.prayerDay(ymd(addDays(d, -1)))) col += `<div class="tg-vb v-yatsi" style="top:0;height:${toMin(p.t[0]) * HH / 60}px"></div>`;
      for (let i = 0; i < 5; i++) {
        const v = T.VAKITS[i], s0 = toMin(p.t[v.a]), e0 = v.b != null ? toMin(p.t[v.b]) : 1440, vs = T.vakitState(ds, i, now).st, nm = T.vakitName(i, ds);
        col += `<div class="tg-vb v-${v.k}" style="top:${s0 * HH / 60}px;height:${(e0 - s0) * HH / 60}px"></div>`;
        vchips += `<button class="tg-vl v-${v.k} st-${vs}" data-act="vk" data-d="${ds}" data-v="${v.k}" style="top:${s0 * HH / 60 + 2}px" aria-label="${esc(nm)} ${p.t[v.a]}, işaretle">${esc(nm)}${vs === 'k' ? ' &#10003;' : vs === 'z' ? ' &#10003;K' : vs === 'missed' ? ' !' : ''}</button>`;
      }
    }
    for (const it of items) {
      const top = it.sm * HH / 60, ht = Math.max(22, (it.em - it.sm) * HH / 60 - 2), st = `top:${top}px;height:${ht}px;left:calc(${it.col / it.n * 100}% + 1px);width:calc(${100 / it.n}% - 3px)`;
      if (it.k === 'ev') { const o = it.o; col += `<div class="tg-ev" data-act="ev" data-id="${o.ev.id}" data-d="${o.occ}" style="${st};--c:${T.calOf(o.ev.calId).color}"><b>${esc(o.ev.title)}</b><small>${fromMin(o.sm)}&ndash;${fromMin(o.em >= 1440 ? 1439 : o.em)}${o.ev.loc ? ' &middot; ' + esc(o.ev.loc) : ''}</small></div>`; }
      else col += `<div class="tg-ev td" data-act="tdt" data-id="${it.t.id}" style="${st}"><b>${it.t.done ? '&#9745;' : '&#9744;'} ${esc(it.t.title)}</b></div>`;
    }
    col += vchips;
    if (ds === today) col += `<div class="tg-now" id="nowline" style="top:${(now.getHours() * 60 + now.getMinutes()) * HH / 60}px"></div>`;
    body += `<div class="tg-col${d.getDay() === 0 || d.getDay() === 6 ? ' wk' : ''}" data-act="slot" data-d="${ds}">${col}</div>`;
  }
  let hours = '';
  for (let i = 1; i < 24; i++) hours += `<span style="top:${i * HH}px">${pad(i)}:00</span>`;
  const tg = `<div class="tg" style="--n:${n}"><div class="tg-row tg-head"><div></div>${head}</div><div class="tg-row tg-all"><div>tüm gün</div>${all}</div><div class="tg-scroll" id="tgs"><div class="tg-body"><div class="tg-hours">${hours}</div>${body}</div></div></div>`;
  if (n === 1 && T.prayerDay(ymd(days[0]))) {
    const d0 = days[0], st = T.monthStats(d0.getFullYear(), d0.getMonth(), now), tot = st.tot || 1;
    return `<div class="gv">${A.vcards(ymd(d0), true)}<div class="vsum"><b>${MONTHS[d0.getMonth()]}</b><span><i class="k"></i>${st.k} kılınan</span><span><i class="z"></i>${st.z} kaza</span><span><i class="m"></i>${st.miss} kılınmayan</span><span>Seri: ${T.streak(now)} gün</span><span>Zamanında: %${st.rate}</span><div class="bar3" role="img" aria-label="Zamanında oran yüzde ${st.rate}"><i class="k" style="width:${st.k / tot * 100}%"></i><i class="z" style="width:${st.z / tot * 100}%"></i><i class="m" style="width:${st.miss / tot * 100}%"></i></div></div>${tg}</div>`;
  }
  return tg;
}

function wcMonth(first) {
  const y = first.getFullYear(), m = first.getMonth(), today = ymd(new Date());
  const start = startOfWeek(first), dim = new Date(y, m + 1, 0).getDate(), rows = Math.ceil(((first.getDay() - ws() + 7) % 7 + dim) / 7);
  let names = '';
  for (let i = 0; i < 7; i++) names += `<span>${DAYS_S[(ws() + i) % 7]}</span>`;
  let h = `<section class="wc-m"><header><h2>${MONTHS[m]}</h2><span class="yr">${y}</span><div class="wc-dn">${names}</div></header>`;
  for (let w = 0; w < rows; w++) {
    h += `<div class="wc-w"><span class="wk">${isoWeek(addDays(start, w * 7 + (ws() === 0 ? 1 : 0)))}</span>`;
    for (let d = 0; d < 7; d++) {
      const dt = addDays(start, w * 7 + d);
      if (dt.getMonth() !== m) { h += '<span class="wd empty"></span>'; continue; }
      const ds = ymd(dt), info = T.dayInfo(ds), hol = info.hol.some(x => !x.half);
      const names = info.hol.concat(info.rel).map(x => x.name).join(', ');
      const cls = ['wd', dt.getDay() === 6 ? 'sat' : '', dt.getDay() === 0 ? 'sun' : '', hol ? 'hol' : '', ds === today ? 't' : ''].filter(Boolean).join(' ');
      const mk = (T.hasContent(ds) ? '<s></s>' : '') + (info.rel.length ? '<s class="g"></s>' : '');
      h += `<button class="${cls}" data-act="day" data-d="${ds}"${names ? ` title="${esc(names)}"` : ''} aria-label="${dt.getDate()} ${MONTHS[m]}${names ? ', ' + esc(names) : ''}"><b>${dt.getDate()}</b><span class="mk">${mk}</span></button>`;
    }
    h += '</div>';
  }
  return h + '</section>';
}
function viewUc() {
  const y = U.cur.getFullYear(), m = U.cur.getMonth();
  return '<div class="wc">' + [-1, 0, 1].map(k => wcMonth(new Date(y, m + k, 1))).join('') + '</div>';
}
A.title = function () {
  const c = U.cur;
  if (U.view === 'gun') return DAYS[c.getDay()] + ', ' + c.getDate() + ' ' + MONTHS[c.getMonth()] + ' ' + c.getFullYear();
  if (U.view === 'hafta') {
    const a = startOfWeek(c), b = addDays(a, 6);
    return a.getMonth() === b.getMonth() ? `${a.getDate()} – ${b.getDate()} ${MONTHS[b.getMonth()]} ${b.getFullYear()}` : `${a.getDate()} ${MONTHS[a.getMonth()].slice(0, 3)} – ${b.getDate()} ${MONTHS[b.getMonth()].slice(0, 3)} ${b.getFullYear()}`;
  }
  return MONTHS[c.getMonth()] + ' ' + c.getFullYear();
};
A.renderMain = function () {
  $('#title').textContent = A.title();
  document.querySelectorAll('#views button').forEach(b => b.classList.toggle('on', b.dataset.view === U.view));
  const el = $('#view');
  let h;
  if (U.view === 'ay') h = viewAy();
  else if (U.view === 'hafta') { const a = startOfWeek(U.cur); h = viewGrid([0, 1, 2, 3, 4, 5, 6].map(i => addDays(a, i))); }
  else if (U.view === 'gun') h = viewGrid([U.cur]);
  else h = viewUc();
  const keep = el.scrollTop;
  el.innerHTML = h;
  if (U.view === 'uc') {
    // 3 aylık görünümde ortadaki (seçili) ay açılışta üste gelir; aynı aydayken kaydırma korunur
    const key = U.cur.getFullYear() + '-' + U.cur.getMonth(), mid = el.querySelectorAll('.wc-m')[1];
    if (A.ucKey !== key && mid) { el.scrollTop = Math.max(0, mid.offsetTop - el.offsetTop - 6); A.ucKey = key; } else el.scrollTop = keep;
    return;
  }
  A.ucKey = null;
  const tgs = $('#tgs');
  if (tgs) {
    const now = new Date(), cd = ymd(U.cur);
    const todayIn = U.view === 'gun' ? cd === ymd(now) : ymd(startOfWeek(U.cur)) <= ymd(now) && ymd(now) <= ymd(addDays(startOfWeek(U.cur), 6));
    tgs.scrollTop = U.scroll != null ? U.scroll : (todayIn ? Math.max(0, now.getHours() - 2) : 6) * HH;
  } else el.scrollTop = keep;
};

/* ---------- Gün çekmecesi ---------- */
/* Bir günün ayrıntıları: tatil, namaz, etkinlik, görev, not (çekmecede ve telefondaki ay görünümünde) */
A.dayBody = function (ds, pfx) {
  const info = T.dayInfo(ds);
  let h = '';
  const badges = info.hol.map(x => `<span class="badge hol">${x.half ? 'Yarım gün tatil: ' : 'Resmî tatil: '}${esc(x.name)}${x.approx ? ' ~' : ''}</span>`).concat(info.rel.map(x => `<span class="badge rel">${esc(x.name)}${x.approx ? ' ~' : ''}</span>`));
  if (badges.length) h += `<div class="badges">${badges.join('')}</div>`;
  if (info.hol.concat(info.rel).some(x => x.approx)) h += '<p class="empty">~ işaretli tarihler Hicri takvim hesabıyla tahmin edildi. Diyanet listesini yükleyince kesinleşir.</p>';
  h += `<div class="sec"><h3>Namaz</h3>${A.prayerRows(ds)}</div>`;
  const evs = T.eventsOn(ds), tds = T.todosOn(ds), nts = T.notesOn(ds);
  h += `<div class="sec"><h3>Etkinlikler<button data-act="newev" data-d="${ds}">+ Ekle</button></h3>${evs.length ? evs.map(o => evRow(o, ds)).join('') : '<p class="empty">Etkinlik yok.</p>'}</div>`;
  h += `<div class="sec"><h3>Görevler</h3>${tds.map(todoRow).join('')}<div class="row" style="margin-top:8px"><input type="text" id="${pfx}-td" data-enter="shtdadd" data-d="${ds}" data-inp="${pfx}-td" placeholder="Bu güne görev ekle" aria-label="Bu güne görev ekle" autocomplete="off"><button class="btn" data-act="shtdadd" data-d="${ds}" data-inp="${pfx}-td">Ekle</button></div></div>`;
  h += `<div class="sec"><h3>Notlar<button data-act="notenew" data-d="${ds}">+ Ekle</button></h3>${nts.length ? nts.map(noteCard).join('') : '<p class="empty">Bu güne bağlı not yok.</p>'}</div>`;
  return h;
};
A.isMobile = () => window.matchMedia && matchMedia('(max-width:859px)').matches;

A.renderSheet = function () {
  const el = $('#sheet'), sc = $('#scrim');
  if (!U.sheet) { el.classList.remove('open'); sc.classList.remove('open'); return; }
  const ds = U.sheet, d = parseYmd(ds), info = T.dayInfo(ds);
  let h = `<div class="sh-h"><h2>${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}</h2><button class="btn ico" data-act="sheetprev" aria-label="Önceki gün">&#8249;</button><button class="btn ico" data-act="sheetnext" aria-label="Sonraki gün">&#8250;</button><button class="btn ico" data-act="sheetclose" aria-label="Kapat">&times;</button></div>`;
  h += `<div class="sh-sub">${T.hicri(ds) ? esc(T.hicri(ds)) + ' &middot; ' : ''}Hafta ${isoWeek(d)}</div>`;
  h += A.dayBody(ds, 'sh');
  const wasOpen = el.classList.contains('open');
  el.innerHTML = h;
  el.classList.add('open'); sc.classList.add('open');
  if (!wasOpen || A.sheetReset) { el.scrollTop = 0; A.sheetReset = false; }
};

/* ---------- Güncelleme şeridi ---------- */
A.renderBanner = function () {
  const el = $('#banner');
  let dismissed = '';
  try { dismissed = localStorage.getItem('takvim.bn') || ''; } catch (e) { /* sessiz */ }
  const now = new Date(), today = ymd(now);
  if (dismissed === today) { el.innerHTML = ''; return; }
  const out = [], msgs = [], max = T.range.max;
  if (!max) msgs.push('Namaz vakti verisi yok.');
  else {
    const left = diffDays(parseYmd(max), now);
    if (left < 0) msgs.push(`Namaz vakitleri ${fmtDMY(max)} tarihinde bitti.`);
    else if (left <= 30) msgs.push(`Namaz vakitleri ${fmtDMY(max)} tarihinde bitiyor (${left} gün kaldı).`);
  }
  const y = now.getFullYear();
  if (!T.relYears.has(String(y))) msgs.push(`${y} dini günleri yüklenmedi, tarihler tahmini gösteriliyor.`);
  else if (now.getMonth() === 11 && !T.relYears.has(String(y + 1))) msgs.push(`${y + 1} dini günleri henüz yüklenmedi, bayramlar tahmini gösteriliyor.`);
  if (msgs.length) out.push(`<div class="banner"><div class="grow"><b>Güncelleme zamanı.</b> ${msgs.join(' ')} <a href="${T.UPDATE_LINK}" target="_blank" rel="noopener noreferrer">Diyanet sayfasını aç</a>, yeni Excel dosyalarını indirip yükle.</div><button class="btn primary sm" data-act="xl">Excel yükle</button><button class="btn sm" data-act="bnclose">Bugünlük kapat</button></div>`);
  // Akademik yıl: Haziran dışında, geçerli akademik yılın takvimi girilmemişse hatırlat
  const ak = T.acadYearNow(now);
  if (!(S.academic || {})[ak] && now.getMonth() !== 5) out.push(`<div class="banner"><div class="grow"><b>Akademik takvim.</b> ${ak} akademik takvimi henüz girilmedi. <a href="${T.ACAD_LINK}" target="_blank" rel="noopener noreferrer">Selçuk sayfasını aç</a>, tarihleri forma gir.</div><button class="btn primary sm" data-act="acad">Takvimi gir</button><button class="btn sm" data-act="bnclose">Bugünlük kapat</button></div>`);
  el.innerHTML = out.join('');
};

A.renderAll = function () {
  A.renderTabs(); A.renderMini(); A.renderPanel(); A.renderMain(); A.renderBanner(); A.renderSheet();
};
})();
