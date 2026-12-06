/* Takvim - çekirdek mantık: tarih, depolama, tatiller, namaz, hızlı ekleme, Excel içe aktarma */
(function () {
'use strict';
const T = window.T = {};

/* ---------- Tarih yardımcıları ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; };
const diffDays = (a, b) => Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 864e5);
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const DAYS_S = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const fromMin = n => pad(Math.floor(n / 60)) + ':' + pad(n % 60);
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 864e5 + 1) / 7);
}
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const trTitle = s => s.toLocaleLowerCase('tr').replace(/(^|[\s(])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase('tr'));
Object.assign(T, { pad, ymd, parseYmd, addDays, diffDays, MONTHS, DAYS, DAYS_S, toMin, fromMin, isoWeek, uid, trTitle });

/* ---------- Depolama ---------- */
const KEY = 'takvim.v1';
const PALETTE = ['#2f6fed', '#1f9d6b', '#e08a1e', '#d6455d', '#8a5cf6', '#0ea5b7', '#6b7280', '#c2410c'];
T.PALETTE = PALETTE;
const UPDATE_LINK = 'https://namazvakitleri.diyanet.gov.tr/tr-TR/17871/selcuklu-icin-namaz-vakti';
T.UPDATE_LINK = UPDATE_LINK;

const ALARM_DEF = { vakitWhen: 'at', vakitBefore: 15, vakitEndWarn: 0, vakitSound: 'huzur', eventSound: 'zil', todoSound: 'nota', volume: 0.8, snooze: 10, ring: 30, vibrate: true, popup: true };
T.ALARM_DEF = ALARM_DEF;
function seed() {
  const today = new Date(), t = ymd(today), tm = ymd(addDays(today, 1));
  return {
    v: 1,
    calendars: [
      { id: 'kisisel', name: 'Kişisel', color: PALETTE[1], visible: true },
      { id: 'is', name: 'İş', color: PALETTE[0], visible: true },
      { id: 'aile', name: 'Aile', color: PALETTE[2], visible: true }
    ],
    events: [{ id: uid(), title: 'Ali ile kahve (örnek)', loc: 'Konya', calId: 'kisisel', allDay: false, start: tm + 'T15:00', end: tm + 'T16:00', repeat: 'none', alert: 15, notes: '', sample: true }],
    todos: [{ id: uid(), title: 'Faturayı öde (örnek)', date: t, time: '', done: false, calId: 'kisisel', sample: true }],
    lists: [{ id: uid(), name: 'Market', items: [
      { id: uid(), text: 'Ekmek', qty: '2', cat: 'Fırın', done: false, sample: true },
      { id: uid(), text: 'Süt', qty: '1 lt', cat: 'Süt ürünleri', done: false, sample: true },
      { id: uid(), text: 'Yumurta', qty: '10', cat: 'Süt ürünleri', done: false, sample: true }
    ] }],
    notes: [{ id: uid(), title: 'Namaz vakitlerini ve dini günleri güncelle', body: 'Yılda bir kez Diyanet sitesinden yıllık namaz vakitlerini ve dini günler listesini Excel olarak indir. Sonra Ayarlar bölümündeki "Excel yükle" ile yükle.\n\n' + UPDATE_LINK, color: 'gold', pinned: true, date: '', updated: Date.now() }],
    prayer: {}, prayerRows: {}, religiousRows: {}, customHolidays: [],
    settings: { weekStart: 1, theme: 'auto', jumuah: true, notifyVakit: true, alarmMig: 1, notifyEvents: true, city: null, weekNumbers: true, trackFrom: t, alarm: Object.assign({}, ALARM_DEF) }
  };
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      const d = seed();
      for (const k in d) if (s[k] == null) s[k] = d[k];
      s.settings = Object.assign({}, d.settings, s.settings);
      s.settings.alarm = Object.assign({}, ALARM_DEF, s.settings.alarm);
      if (!s.settings.alarmMig) { s.settings.notifyVakit = true; s.settings.alarmMig = 1; }   // namaz alarmları varsayılan açık
      if (!s.settings.trackFrom) s.settings.trackFrom = ymd(new Date());
      return s;
    }
  } catch (e) { /* depolama yok */ }
  return seed();
}
const S = T.S = load();
let saveTimer = null;
T.save = function () {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* sessiz */ } }, 150);
};
T.saveNow = function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* sessiz */ } };
T.exportJSON = () => JSON.stringify(S, null, 1);
T.importJSON = function (text) {
  const o = JSON.parse(text);
  if (!o || typeof o !== 'object' || !Array.isArray(o.events) || !Array.isArray(o.calendars)) throw new Error('Bu dosya bir Takvim yedeği gibi görünmüyor.');
  const d = seed();
  for (const k in S) delete S[k];
  Object.assign(S, d, o);
  S.settings = Object.assign({}, d.settings, o.settings);
  S.settings.alarm = Object.assign({}, ALARM_DEF, S.settings.alarm);
  rebuildData(); ensureAcademic(); T.saveNow();
};
T.clearSamples = function () {
  S.events = S.events.filter(x => !x.sample);
  S.todos = S.todos.filter(x => !x.sample);
  S.lists.forEach(l => { l.items = l.items.filter(x => !x.sample); });
  T.save();
};

/* ---------- Namaz ve dini gün verisi ---------- */
let prayerMap = {}, relMap = {};
T.range = { min: null, max: null };
T.city = 'Konya';
function rebuildData() {
  const D = window.DEFAULTS || { prayer: [], religious: [], city: 'Konya' };
  prayerMap = {};
  for (const r of D.prayer) prayerMap[r[0]] = { h: r[1], t: r.slice(2, 8) };
  for (const d in S.prayerRows) { const r = S.prayerRows[d]; prayerMap[d] = { h: r[0], t: r.slice(1, 7) }; }
  relMap = {};
  const userYears = new Set(Object.keys(S.religiousRows).map(k => k.slice(0, 4)));
  for (const [d, n] of D.religious) if (!userYears.has(d.slice(0, 4))) (relMap[d] = relMap[d] || []).push(n);
  for (const d in S.religiousRows) relMap[d] = S.religiousRows[d].slice();
  const keys = Object.keys(prayerMap).sort();
  T.range = { min: keys[0] || null, max: keys[keys.length - 1] || null };
  T.city = S.settings.city || D.city || 'Konya';
  T.relYears = new Set(Object.keys(relMap).map(k => k.slice(0, 4)));
  approxCache = {};
}
let approxCache = {};
T.rebuildData = rebuildData;

/* ---------- Tatiller ve dini günler ---------- */
const FIXED = { '01-01': 'Yılbaşı', '04-23': 'Ulusal Egemenlik ve Çocuk Bayramı', '05-01': 'Emek ve Dayanışma Günü', '05-19': "Atatürk'ü Anma, Gençlik ve Spor Bayramı", '07-15': 'Demokrasi ve Milli Birlik Günü', '08-30': 'Zafer Bayramı', '10-29': 'Cumhuriyet Bayramı' };
function hijriParts(date) {
  const f = hijriParts.f || (hijriParts.f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }));
  const o = {};
  for (const p of f.formatToParts(date)) if (p.type !== 'literal') o[p.type] = parseInt(p.value, 10);
  return o;
}
function approxYear(y) {
  if (approxCache[y]) return approxCache[y];
  const out = {};
  const add = (ds, n) => { (out[ds] = out[ds] || []).push(n); };
  try {
    for (let d = new Date(y, 0, 1); d.getFullYear() === y; d = addDays(d, 1)) {
      const h = hijriParts(d), ds = ymd(d), k = h.month * 100 + h.day;
      if (k === 726) add(ds, 'MİRAC KANDİLİ');
      else if (k === 814) add(ds, 'BERAT KANDİLİ');
      else if (k === 901) add(ds, 'RAMAZAN BAŞLANGICI');
      else if (k === 926) add(ds, 'KADİR GECESİ');
      else if (k === 1001 || k === 1002 || k === 1003) { add(ds, 'RAMAZAN BAYRAMI (' + (k - 1000) + '. Gün)'); if (k === 1001) add(ymd(addDays(d, -1)), 'AREFE'); }
      else if (k >= 1210 && k <= 1213) { add(ds, 'KURBAN BAYRAMI (' + (k - 1209) + '. Gün)'); if (k === 1210) add(ymd(addDays(d, -1)), 'AREFE'); }
      else if (k === 101) add(ds, 'HİCRİ YILBAŞI');
      else if (k === 110) add(ds, 'AŞURE GÜNÜ');
      else if (k === 311) add(ds, 'MEVLİD KANDİLİ');
    }
  } catch (e) { /* tarayıcı Hicri takvimi desteklemiyor */ }
  return (approxCache[y] = out);
}
// Bir günün resmi tatil ve dini gün bilgisi
T.dayInfo = function (ds) {
  const hol = [], rel = [];
  const md = ds.slice(5);
  if (FIXED[md]) hol.push({ name: FIXED[md], half: false });
  if (md === '10-28') hol.push({ name: 'Cumhuriyet Bayramı Arifesi', half: true });
  let names = relMap[ds], approx = false;
  if (!T.relYears.has(ds.slice(0, 4))) { names = approxYear(+ds.slice(0, 4))[ds]; approx = true; }
  for (const n of names || []) {
    const t = trTitle(n);
    if (/BAYRAMI/.test(n)) hol.push({ name: t, half: false, approx });
    else if (/^AREFE/.test(n)) hol.push({ name: 'Arefe', half: true, approx });
    else rel.push({ name: t, approx });
  }
  for (const c of S.customHolidays) if (c.date === ds) hol.push({ name: c.name, half: !!c.half, custom: true, id: c.id });
  return { hol, rel };
};
T.hicri = ds => (prayerMap[ds] ? prayerMap[ds].h : '');

/* ---------- Etkinlikler ---------- */
T.calOf = id => S.calendars.find(c => c.id === id) || S.calendars[0] || { id: 'x', name: '-', color: PALETTE[0], visible: true };
function repeatMatch(ev, sd, S0) {
  const diff = diffDays(sd, S0);
  if (diff < 0) return false;
  switch (ev.repeat) {
    case 'daily': return true;
    case 'weekly': return diff % 7 === 0;
    case 'monthly': return sd.getDate() === S0.getDate();
    case 'yearly': return sd.getDate() === S0.getDate() && sd.getMonth() === S0.getMonth();
    default: return diff === 0;
  }
}
T.eventsOn = function (ds) {
  const D = parseYmd(ds), out = [];
  for (const ev of S.events) {
    if (!T.calOf(ev.calId).visible) continue;
    const s0 = parseYmd(ev.start.slice(0, 10)), e0 = parseYmd(ev.end.slice(0, 10));
    const span = Math.max(0, diffDays(e0, s0));
    for (let k = 0; k <= span; k++) {
      const sd = addDays(D, -k);
      if (!repeatMatch(ev, sd, s0)) continue;
      const endDay = addDays(sd, span);
      const first = k === 0, last = diffDays(endDay, D) === 0;
      const sm = ev.allDay ? 0 : (first ? toMin(ev.start.slice(11)) : 0);
      const em = ev.allDay ? 1440 : (last ? toMin(ev.end.slice(11)) : 1440);
      out.push({ ev, occ: ymd(sd), allDay: ev.allDay || (!first && !last), sm, em: Math.max(em, sm + 15), first, last });
      break;
    }
  }
  out.sort((a, b) => (a.allDay === b.allDay ? a.sm - b.sm : a.allDay ? -1 : 1));
  return out;
};
T.todosOn = ds => S.todos.filter(t => t.date === ds && T.calOf(t.calId).visible).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
T.notesOn = ds => S.notes.filter(n => n.date === ds);
T.hasContent = ds => T.eventsOn(ds).length + T.todosOn(ds).length + T.notesOn(ds).length > 0;
T.search = function (q) {
  q = q.toLocaleLowerCase('tr').trim();
  if (!q) return [];
  const has = s => (s || '').toLocaleLowerCase('tr').includes(q), r = [];
  for (const e of S.events) if (has(e.title) || has(e.loc) || has(e.notes)) r.push({ type: 'ev', id: e.id, date: e.start.slice(0, 10), title: e.title, sub: (e.allDay ? 'Tüm gün' : e.start.slice(11)) + (e.loc ? ' · ' + e.loc : '') });
  for (const t of S.todos) if (has(t.title)) r.push({ type: 'todo', id: t.id, date: t.date, title: t.title, sub: 'Görev' });
  for (const n of S.notes) if (has(n.title) || has(n.body)) r.push({ type: 'note', id: n.id, date: n.date, title: n.title || '(başlıksız)', sub: 'Not' });
  for (const l of S.lists) for (const i of l.items) if (has(i.text)) r.push({ type: 'list', id: l.id, date: '', title: i.text, sub: 'Alışveriş · ' + l.name });
  r.sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  return r.slice(0, 40);
};
// Gündem: bugünden itibaren n gün
T.agenda = function (from, n) {
  const days = [];
  for (let i = 0; i < n; i++) {
    const ds = ymd(addDays(from, i)), info = T.dayInfo(ds);
    const evs = T.eventsOn(ds), tds = T.todosOn(ds).filter(t => !t.done || i === 0), nts = T.notesOn(ds);
    if (info.hol.length || info.rel.length || evs.length || tds.length || nts.length || i === 0) days.push({ ds, info, evs, tds, nts });
  }
  return days;
};
T.overdue = ds => S.todos.filter(t => !t.done && t.date && t.date < ds).sort((a, b) => a.date.localeCompare(b.date));

/* ---------- Namaz ---------- */
const VAKITS = [
  { k: 'sabah', n: 'Sabah', a: 0, b: 1 },
  { k: 'ogle', n: 'Öğle', a: 2, b: 3 },
  { k: 'ikindi', n: 'İkindi', a: 3, b: 4 },
  { k: 'aksam', n: 'Akşam', a: 4, b: 5 },
  { k: 'yatsi', n: 'Yatsı', a: 5, b: null }
];
T.VAKITS = VAKITS;
T.prayerDay = ds => prayerMap[ds] || null;
const at = (ds, hhmm) => { const [h, m] = hhmm.split(':').map(Number); const d = parseYmd(ds); d.setHours(h, m, 0, 0); return d; };
T.window = function (ds, i) {
  const p = prayerMap[ds];
  if (!p) return null;
  const v = VAKITS[i], s = at(ds, p.t[v.a]);
  let e;
  if (v.b != null) e = at(ds, p.t[v.b]);
  else {
    const nd = ymd(addDays(parseYmd(ds), 1)), np = prayerMap[nd];
    e = at(nd, (np || p).t[0]);
  }
  return [s, e];
};
T.vakitName = (i, ds) => (i === 1 && S.settings.jumuah && parseYmd(ds).getDay() === 5 ? 'Cuma' : VAKITS[i].n);
T.getMark = (ds, k) => (S.prayer[ds] && S.prayer[ds][k]) || null;
T.setMark = function (ds, k, s) {
  if (!s) { if (S.prayer[ds]) { delete S.prayer[ds][k]; if (!Object.keys(S.prayer[ds]).length) delete S.prayer[ds]; } }
  else { const n = new Date(); (S.prayer[ds] = S.prayer[ds] || {})[k] = { s, t: pad(n.getHours()) + ':' + pad(n.getMinutes()) }; }
  T.save();
};
// durum: nodata | wait | active | missed | k | z
T.vakitState = function (ds, i, now) {
  const w = T.window(ds, i);
  const m = T.getMark(ds, VAKITS[i].k);
  if (m) return { st: m.s, mark: m, w };
  if (!w) return { st: 'nodata', w };
  if (now < w[0]) return { st: 'wait', w };
  if (now < w[1]) return { st: 'active', w };
  if (ds < S.settings.trackFrom) return { st: 'old', w };   // takip başlamadan önceki işaretsiz günler "kılınmadı" sayılmaz
  return { st: 'missed', w };
};
T.monthStats = function (y, m, now) {
  let k = 0, z = 0, miss = 0;
  const last = new Date(y, m + 1, 0).getDate();
  for (let d = 1; d <= last; d++) {
    const ds = y + '-' + pad(m + 1) + '-' + pad(d);
    for (let i = 0; i < 5; i++) {
      const s = T.vakitState(ds, i, now).st;
      if (s === 'k') k++; else if (s === 'z') z++; else if (s === 'missed') miss++;
    }
  }
  const tot = k + z + miss;
  return { k, z, miss, tot, rate: tot ? Math.round(k / tot * 100) : 0 };
};
T.dayComplete = ds => VAKITS.every(v => { const m = T.getMark(ds, v.k); return m && m.s === 'k'; });
T.streak = function (now) {
  let d = new Date(now.getFullYear(), now.getMonth(), now.getDate()), n = 0;
  if (!T.dayComplete(ymd(d))) d = addDays(d, -1);
  while (n < 3650 && T.dayComplete(ymd(d))) { n++; d = addDays(d, -1); }
  return n;
};
T.dayDots = ds => VAKITS.map((v, i) => T.vakitState(ds, i, new Date()).st);
// Şu an içinde olunan vakit ve sıradaki
T.nowVakit = function (now) {
  const ds = ymd(now);
  for (const dd of [ymd(addDays(now, -1)), ds]) {
    for (let i = 0; i < 5; i++) {
      const w = T.window(dd, i);
      if (w && now >= w[0] && now < w[1]) return { ds: dd, i, w, left: w[1] - now };
    }
  }
  return null;
};
T.nextVakit = function (now) {
  for (let off = 0; off < 3; off++) {
    const dd = ymd(addDays(now, off));
    for (let i = 0; i < 5; i++) {
      const w = T.window(dd, i);
      if (w && w[0] > now) return { ds: dd, i, w, in: w[0] - now };
    }
  }
  return null;
};

/* ---------- Hatırlatmalar ve alarmlar ---------- */
function firedSet() { try { return JSON.parse(localStorage.getItem('takvim.fired') || '{}'); } catch (e) { return {}; } }
function saveFired(o) { try { localStorage.setItem('takvim.fired', JSON.stringify(o)); } catch (e) { /* sessiz */ } }
const remBody = (d, t) => d === 0 ? 'Bugün' : d === 1 ? 'Yarın' : d + ' gün sonra';
// [from, to] aralığında çalması gereken tüm alarmlar (uygulama içi ve APK için ortak kaynak)
T.alarms = function (from, to) {
  const A = S.settings.alarm, out = [], f = from.getTime(), t = to.getTime();
  const put = o => { if (o.at >= f && o.at <= t) out.push(o); };
  const d0 = new Date(from.getFullYear(), from.getMonth(), from.getDate()), nd = diffDays(to, d0);
  if (S.settings.notifyEvents) {
    for (let k = 0; k <= nd + 7; k++) {
      const ds = ymd(addDays(d0, k));
      for (const o of T.eventsOn(ds)) {
        const ev = o.ev;
        if (!o.first) continue;
        if (ev.allDay) {
          for (const r of ev.remind || []) {
            const at0 = at(ymd(addDays(parseYmd(o.occ), -r.d)), r.t).getTime();
            put({ key: 'r|' + ev.id + '|' + o.occ + '|' + r.d + '|' + r.t, at: at0, until: at0 + 2 * 3600e3, kind: 'event', sound: A.eventSound, title: ev.title, body: remBody(r.d) + (ev.loc ? ' · ' + ev.loc : '') });
          }
        } else if (ev.alert != null) {
          const start = at(o.occ, ev.start.slice(11)).getTime(), fire = start - ev.alert * 60000;
          put({ key: 'e|' + ev.id + '|' + o.occ + '|' + ev.alert, at: fire, until: start + 60000, kind: 'event', sound: A.eventSound, title: ev.title, body: (ev.alert ? ev.alert + ' dakika sonra ' : 'Şimdi başlıyor ') + ev.start.slice(11) + (ev.loc ? ' · ' + ev.loc : '') });
        }
      }
      for (const td of T.todosOn(ds)) {
        if (!td.time || td.done) continue;
        const at0 = at(ds, td.time).getTime();
        put({ key: 't|' + td.id + '|' + ds, at: at0, until: at0 + 30 * 60000, kind: 'todo', sound: A.todoSound, title: td.title, body: 'Görev saati geldi (' + td.time + ')' });
      }
    }
  }
  if (S.settings.notifyVakit) {
    for (let k = -1; k <= nd + 1; k++) {
      const ds = ymd(addDays(d0, k));
      for (let i = 0; i < 5; i++) {
        const w = T.window(ds, i);
        if (!w) continue;
        const nm = T.vakitName(i, ds), hm = pad(w[0].getHours()) + ':' + pad(w[0].getMinutes()), vk = { ds, k: VAKITS[i].k };
        if (A.vakitWhen === 'at' || A.vakitWhen === 'both') put({ key: 'v|' + ds + '|' + i, at: w[0].getTime(), until: w[0].getTime() + 3 * 60000, kind: 'vakit', sound: A.vakitSound, title: nm + ' vakti girdi', body: hm, vk });
        if (A.vakitWhen === 'before' || A.vakitWhen === 'both') put({ key: 'vb|' + ds + '|' + i + '|' + A.vakitBefore, at: w[0].getTime() - A.vakitBefore * 60000, until: w[0].getTime(), kind: 'vakit-pre', sound: A.vakitSound, title: nm + ' vaktine ' + A.vakitBefore + ' dakika var', body: hm, vk });
        if (A.vakitEndWarn > 0 && !T.getMark(ds, VAKITS[i].k)) put({ key: 've|' + ds + '|' + i + '|' + A.vakitEndWarn, at: w[1].getTime() - A.vakitEndWarn * 60000, until: w[1].getTime(), kind: 'vakit-end', sound: A.vakitSound, title: nm + ' vakti çıkıyor', body: A.vakitEndWarn + ' dakika kaldı. Kıldın mı?', vk });
      }
    }
  }
  for (const z of T.snoozes()) put(Object.assign({}, z, { until: z.at + 2 * 3600e3 }));
  out.sort((a, b) => a.at - b.at);
  return out;
};
// Ertelenenler
function snzGet() { try { return JSON.parse(localStorage.getItem('takvim.snz') || '[]'); } catch (e) { return []; } }
function snzSet(a) { try { localStorage.setItem('takvim.snz', JSON.stringify(a)); } catch (e) { /* sessiz */ } }
T.snoozes = () => snzGet().filter(z => z.at > Date.now() - 2 * 3600e3 - 60000);
T.snooze = function (item, min) {
  const a = snzGet().filter(z => z.at > Date.now() - 3 * 3600e3);
  a.push({ key: 's|' + uid(), at: Date.now() + min * 60000, kind: item.kind, sound: item.sound, title: item.title, body: item.body, vk: item.vk || null });
  snzSet(a);
};
// Şu an çalması gerekenler (bir kez çalar)
T.dueReminders = function (now) {
  const fired = firedSet(), nowMs = now.getTime(), out = [];
  for (const a of T.alarms(new Date(nowMs - 3 * 3600e3), now)) {
    if (nowMs > a.until || fired[a.key]) continue;
    if (a.vk && /^vakit/.test(a.kind) && T.getMark(a.vk.ds, a.vk.k) && a.kind !== 'vakit') continue;   // zaten kılındıysa uyarma
    fired[a.key] = nowMs; out.push(Object.assign({ tag: a.key }, a));
  }
  if (out.length) {
    for (const k in fired) if (nowMs - fired[k] > 3 * 864e5) delete fired[k];
    saveFired(fired);
  }
  return out;
};

/* ---------- Hızlı ekleme (doğal dil) ---------- */
T.parseQuick = function (text, base) {
  let orig = ' ' + text + ' ', low = orig.toLocaleLowerCase('tr');
  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const cut = (re) => {
    const m = re.exec(low);
    if (!m) return null;
    const blank = ' '.repeat(m[0].length);
    low = low.slice(0, m.index) + blank + low.slice(m.index + m[0].length);
    orig = orig.slice(0, m.index) + blank + orig.slice(m.index + m[0].length);
    return m;
  };
  let repeat = 'none', date = null, h = null, mi = 0;
  let m = cut(/(?<![\p{L}])her\s*(gün|hafta|ay|yıl)(?![\p{L}])/u);
  if (m) repeat = { 'gün': 'daily', hafta: 'weekly', ay: 'monthly', 'yıl': 'yearly' }[m[1]];
  // 12 Aralık [2026]
  m = cut(new RegExp('(?<![\\d.])(\\d{1,2})\\s+(ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)(?:\\s+(\\d{4}))?(?![\\p{L}\\d])', 'u'));
  if (m) {
    const mon = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'].indexOf(m[2]);
    let y = m[3] ? +m[3] : today.getFullYear();
    date = new Date(y, mon, +m[1]);
    if (!m[3] && date < today) date = new Date(y + 1, mon, +m[1]);
  }
  // 12.12 veya 12/12/2026 (saat olabilecek 15.30 gibi değerleri atla)
  if (!date) {
    const re = /(?<![\d:.])(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?(?![\d:])/;
    const mm = re.exec(low);
    if (mm && +mm[2] >= 1 && +mm[2] <= 12 && +mm[1] >= 1 && +mm[1] <= 31) {
      cut(re);
      let y = mm[3] ? (+mm[3] < 100 ? 2000 + +mm[3] : +mm[3]) : today.getFullYear();
      date = new Date(y, +mm[2] - 1, +mm[1]);
      if (!mm[3] && date < today) date = new Date(y + 1, +mm[2] - 1, +mm[1]);
    }
  }
  // saat
  m = cut(/(?:saat\s*)?(?<![\d.])([01]?\d|2[0-3])[:.]([0-5]\d)(?!\d)/);
  if (m) { h = +m[1]; mi = +m[2]; }
  else if ((m = cut(/saat\s*([01]?\d|2[0-3])(?!\d)/))) { h = +m[1]; mi = 0; }
  // göreli günler
  if (!date) {
    m = cut(/(?<![\p{L}])(bugün|yarın|öbür gün|ertesi gün|haftaya)(?![\p{L}])/u);
    if (m) date = addDays(today, { 'bugün': 0, 'yarın': 1, 'öbür gün': 2, 'ertesi gün': 2, haftaya: 7 }[m[1]]);
  }
  if (!date) {
    m = cut(/(?<![\p{L}])(pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)(?![\p{L}])/u);
    if (m) {
      const idx = { pazar: 0, pazartesi: 1, 'salı': 2, 'çarşamba': 3, 'perşembe': 4, cuma: 5, cumartesi: 6 }[m[1]];
      let dl = (idx - today.getDay() + 7) % 7;
      if (dl === 0 && h != null && (h * 60 + mi) <= now.getHours() * 60 + now.getMinutes()) dl = 7;
      date = addDays(today, dl);
    }
  }
  let title = orig.replace(/(^|\s)['’]\w{1,2}(?=\s|$)/g, ' ').replace(/\s+/g, ' ').replace(/^[\s,.\-–:]+|[\s,.\-–:]+$/g, '').trim();
  if (!title) return null;
  if (!date) date = base ? new Date(base) : today;
  const allDay = h == null;
  const sm = allDay ? 0 : h * 60 + mi, em = Math.min(sm + 60, 1439);
  return { title, date: ymd(date), allDay, start: allDay ? '' : fromMin(sm), end: allDay ? '' : fromMin(em), repeat };
};

/* ---------- Excel içe aktarma ---------- */
const TRM = { ocak: 1, 'şubat': 2, mart: 3, nisan: 4, 'mayıs': 5, haziran: 6, temmuz: 7, 'ağustos': 8, 'eylül': 9, ekim: 10, 'kasım': 11, 'aralık': 12 };
const norm = v => String(v == null ? '' : v).replace(/ /g, ' ').trim().toLocaleLowerCase('tr');
function serialToYM(n) { const d = new Date(Math.round((n - 25569) * 864e5)); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; }
function cellTime(v) {
  if (typeof v === 'number') { const mins = Math.round(v * 1440); return fromMin(mins % 1440); }
  const m = /(\d{1,2})[:.](\d{2})/.exec(String(v || ''));
  return m ? pad(+m[1]) + ':' + m[2] : null;
}
T.importWorkbook = function (buf, fileName) {
  if (typeof XLSX === 'undefined') throw new Error('Excel okuyucu yüklenemedi.');
  const wb = XLSX.read(buf, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });
  // Namaz vakitleri mi?
  let hi = rows.findIndex(r => r && r.some(c => norm(c) === 'imsak') && r.some(c => norm(c) === 'yatsı'));
  if (hi >= 0) {
    const hdr = rows[hi].map(norm);
    const col = n => hdr.indexOf(n);
    const cDate = col('miladi tarih'), cHic = col('hicri tarih');
    const cols = ['imsak', 'güneş', 'öğle', 'ikindi', 'akşam', 'yatsı'].map(col);
    if (cDate < 0 || cols.some(c => c < 0)) throw new Error('Namaz vakti tablosunun sütunları tanınamadı.');
    const out = {};
    for (const r of rows.slice(hi + 1)) {
      if (!r) continue;
      let ds = null;
      const c = r[cDate];
      if (typeof c === 'number') { const [y, m, d] = serialToYM(c); ds = y + '-' + pad(m) + '-' + pad(d); }
      else { const m = /(\d{1,2})\s+(\p{L}+)\s+(\d{4})/u.exec(String(c || '')); if (m && TRM[norm(m[2])]) ds = m[3] + '-' + pad(TRM[norm(m[2])]) + '-' + pad(+m[1]); }
      if (!ds) continue;
      const ts = cols.map(ci => cellTime(r[ci]));
      if (ts.some(t => !t)) continue;
      out[ds] = [String(r[cHic] || ''), ...ts];
    }
    const n = Object.keys(out).length;
    if (!n) throw new Error('Dosyada geçerli bir namaz vakti satırı bulunamadı.');
    Object.assign(S.prayerRows, out);
    const t0 = String((rows[0] || [])[0] || '');
    const cm = /^(.*?)\s+Namaz Vakitleri/i.exec(t0);
    if (cm && cm[1]) S.settings.city = cm[1].trim();
    rebuildData(); T.saveNow();
    return { kind: 'prayer', msg: T.city + ' namaz vakitleri yüklendi: ' + n + ' gün (' + T.range.min.split('-').reverse().join('.') + ' – ' + T.range.max.split('-').reverse().join('.') + ').' };
  }
  // Dini günler mi?
  hi = rows.findIndex(r => r && r.some(c => norm(c) === 'dini günler') && r.some(c => norm(c).startsWith('haf')));
  if (hi >= 0) {
    const hdr = rows[hi].map(norm);
    const cDay = hdr.lastIndexOf('gün'), cMY = hdr.indexOf('ay-yıl'), cName = hdr.indexOf('dini günler');
    if (cDay < 0 || cMY < 0 || cName < 0) throw new Error('Dini günler tablosunun sütunları tanınamadı.');
    const out = {};
    for (const r of rows.slice(hi + 1)) {
      if (!r) continue;
      const name = String(r[cName] || '').replace(/ /g, ' ').trim();
      if (!/\p{L}/u.test(name)) continue;
      let y, mo; const my = r[cMY];
      if (typeof my === 'number') { [y, mo] = serialToYM(my); }
      else if (my instanceof Date) { y = my.getFullYear(); mo = my.getMonth() + 1; }
      else { const m = /(\d{1,2})[./](\d{4})/.exec(String(my || '')); if (!m) continue; mo = +m[1]; y = +m[2]; }
      const day = parseInt(r[cDay], 10);
      if (!day) continue;
      const ds = y + '-' + pad(mo) + '-' + pad(day);
      (out[ds] = out[ds] || []).push(name);
    }
    const n = Object.keys(out).length;
    if (!n) throw new Error('Dosyada geçerli bir dini gün satırı bulunamadı.');
    const years = new Set(Object.keys(out).map(k => k.slice(0, 4)));
    for (const k of Object.keys(S.religiousRows)) if (years.has(k.slice(0, 4))) delete S.religiousRows[k];
    Object.assign(S.religiousRows, out);
    rebuildData(); T.saveNow();
    return { kind: 'religious', msg: 'Dini günler yüklendi: ' + [...years].sort().join(', ') + ' (' + n + ' gün).' };
  }
  throw new Error('"' + (fileName || 'Dosya') + '" tanınmadı. Diyanet\'ten indirilen namaz vakitleri veya dini günler Excel dosyasını yükle.');
};

/* ---------- Akademik takvim ---------- */
const REM_EXAM = [{ d: 7, t: '09:00' }, { d: 1, t: '20:00' }, { d: 0, t: '07:30' }];
const REM_START = [{ d: 1, t: '20:00' }];
const REM_REG = [{ d: 1, t: '09:00' }];
// k: anahtar, term: dönem, label: ad, range: iki tarih mi, rem: hatırlatma türü
T.ACAD_FIELDS = [
  { k: 'g_yeni', term: 'Güz', label: 'Yeni öğrenci kayıtları', range: true, rem: REM_REG },
  { k: 'g_kayit', term: 'Güz', label: 'Kayıt yenileme', range: true, rem: REM_REG },
  { k: 'g_ders', term: 'Güz', label: 'Dersler (başlangıç – bitiş)', range: true, rem: REM_START, split: 'Güz dönemi dersleri' },
  { k: 'g_ara', term: 'Güz', label: 'Ara sınavlar', range: true, rem: REM_EXAM },
  { k: 'g_final', term: 'Güz', label: 'Final sınavları', range: true, rem: REM_EXAM },
  { k: 'g_but', term: 'Güz', label: 'Bütünleme sınavları', range: true, rem: REM_EXAM },
  { k: 'g_maz', term: 'Güz', label: 'Mazeretli kayıt son gün', range: false, rem: REM_REG },
  { k: 'b_kayit', term: 'Bahar', label: 'Kayıt yenileme', range: true, rem: REM_REG },
  { k: 'b_ders', term: 'Bahar', label: 'Dersler (başlangıç – bitiş)', range: true, rem: REM_START, split: 'Bahar dönemi dersleri' },
  { k: 'b_ara', term: 'Bahar', label: 'Ara sınavlar', range: true, rem: REM_EXAM },
  { k: 'b_final', term: 'Bahar', label: 'Final sınavları', range: true, rem: REM_EXAM },
  { k: 'b_but', term: 'Bahar', label: 'Bütünleme sınavları', range: true, rem: REM_EXAM },
  { k: 'b_maz', term: 'Bahar', label: 'Mazeretli kayıt son gün', range: false, rem: REM_REG }
];
// Selçuk Üniversitesi 2026-2027 genel (ön lisans / lisans) takvimi. Kaynak: Selçuk selbis akademik takvim sayfası (Senato, 24.07.2026)
T.ACAD_2026 = {
  unit: 'Selçuk Üniversitesi - Ön lisans / Lisans (genel)',
  vals: {
    g_yeni: ['2026-08-24', '2026-08-28'], g_kayit: ['2026-09-07', '2026-09-12'], g_ders: ['2026-09-14', '2026-12-25'],
    g_ara: ['2026-10-31', '2026-11-08'], g_final: ['2026-12-26', '2027-01-03'], g_but: ['2027-01-09', '2027-01-17'], g_maz: ['2026-09-25'],
    b_kayit: ['2027-01-18', '2027-01-23'], b_ders: ['2027-01-25', '2027-05-14'], b_ara: ['2027-03-20', '2027-03-28'],
    b_final: ['2027-05-24', '2027-06-01'], b_but: ['2027-06-07', '2027-06-15'], b_maz: ['2027-02-05']
  }
};
T.ACAD_LINK = 'https://selcuk.edu.tr/birim/sayfa/5360/2026-2027-egitim-ogretim-yili-genel-akademik-takvimi-17940';
T.ACAD_CAL = 'akademik';
T.academicYears = () => Object.keys(S.academic || {}).sort();
// Bir akademik yılın etkinliklerini (yeniden) oluşturur. Aynı yılın eski kayıtlarını siler.
T.applyAcademic = function (year, unit, vals) {
  if (!S.academic) S.academic = {};
  if (!S.calendars.some(c => c.id === T.ACAD_CAL)) S.calendars.push({ id: T.ACAD_CAL, name: 'Akademik', color: PALETTE[4], visible: true });
  S.events = S.events.filter(e => e.ac !== year);
  let n = 0;
  for (const f of T.ACAD_FIELDS) {
    const v = vals[f.k];
    if (!v || !v[0]) continue;
    const a = v[0], b = f.range && v[1] ? (v[1] < a ? a : v[1]) : a;
    const mk = (title, x, y, rem) => S.events.push({ id: uid(), title, loc: unit || '', calId: T.ACAD_CAL, allDay: true, start: x + 'T00:00', end: y + 'T00:00', repeat: 'none', alert: null, remind: rem.map(r => Object.assign({}, r)), notes: year + ' akademik takvimi. Resmî duyuruyu ayrıca kontrol et.', ac: year, acKey: f.k });
    if (f.split) { mk(f.split + ' başlıyor', a, a, f.rem); if (b !== a) mk(f.split + ' bitiyor', b, b, []); }   // üç aylık uzun çubuk yerine iki ayrı gün
    else mk(f.term + ': ' + f.label, a, b, f.rem);
    n++;
  }
  S.academic[year] = { unit: unit || '', vals };
  T.saveNow();
  return n;
};
T.removeAcademic = function (year) {
  S.events = S.events.filter(e => e.ac !== year);
  if (S.academic) delete S.academic[year];
  T.saveNow();
};
function ensureAcademic() {
  if (S.academic) return;
  S.academic = {};
  try { T.applyAcademic('2026-2027', T.ACAD_2026.unit, T.ACAD_2026.vals); } catch (e) { /* sessiz */ }
}
// Bugüne göre varsayılan akademik yıl (Haziran'dan sonra yeni yıl)
T.acadYearNow = function (now) { const y = now.getFullYear(), m = now.getMonth(); const a = m >= 5 ? y : y - 1; return a + '-' + (a + 1); };

/* ---------- .ics (takvim dosyası) içe aktarma ---------- */
T.importICS = function (text, calId) {
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  let cur = null, n = 0;
  const unesc = v => v.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
  const dt = v => { const m = /(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/.exec(v); return m ? { d: m[1] + '-' + m[2] + '-' + m[3], t: m[4] ? m[4] + ':' + m[5] : null } : null; };
  for (const ln of lines) {
    if (ln === 'BEGIN:VEVENT') cur = {};
    else if (ln === 'END:VEVENT' && cur) {
      if (cur.title && cur.s) {
        const allDay = !cur.s.t;
        let e = cur.e || cur.s;
        let ed = e.d;
        if (allDay && cur.e && ed > cur.s.d) ed = ymd(addDays(parseYmd(ed), -1));   // ICS'te bitiş hariçtir
        S.events.push({ id: uid(), title: cur.title, loc: cur.loc || '', calId, allDay, start: cur.s.d + 'T' + (cur.s.t || '00:00'), end: ed + 'T' + (allDay ? '00:00' : (e.t || cur.s.t)), repeat: 'none', alert: allDay ? null : 15, remind: allDay ? [{ d: 1, t: '09:00' }] : undefined, notes: cur.notes || '' });
        n++;
      }
      cur = null;
    } else if (cur) {
      const i = ln.indexOf(':'); if (i < 0) continue;
      const key = ln.slice(0, i).split(';')[0].toUpperCase(), v = ln.slice(i + 1);
      if (key === 'SUMMARY') cur.title = unesc(v); else if (key === 'LOCATION') cur.loc = unesc(v); else if (key === 'DESCRIPTION') cur.notes = unesc(v);
      else if (key === 'DTSTART') cur.s = dt(v); else if (key === 'DTEND') cur.e = dt(v);
    }
  }
  if (!n) throw new Error('Dosyada etkinlik bulunamadı.');
  T.saveNow();
  return n;
};

rebuildData();
ensureAcademic();
})();
