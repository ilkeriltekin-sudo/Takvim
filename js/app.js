/* Takvim - pencereler, ayarlar, olaylar, başlangıç */
(function () {
'use strict';
const { S, pad, ymd, parseYmd, addDays, MONTHS, DAYS, toMin, fromMin, uid } = T;
const { U, $, esc } = A;
const fmtDur = A.fmtDur;

/* ---------- Yardımcılar ---------- */
function typing() { const a = document.activeElement; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !!a.closest('#panel,#sheet,#modal,#quick,#bar'); }
function rr(focusId) {
  const a = document.activeElement;
  const id = focusId || (a && a.id), sel = a && a.selectionStart != null && !focusId ? [a.selectionStart, a.selectionEnd] : null;
  A.renderAll();
  if (id) { const el = document.getElementById(id); if (el) { el.focus(); if (sel) try { el.setSelectionRange(sel[0], sel[1]); } catch (e) { /* sessiz */ } } }
}
A.toast = function (html, ms, action) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = html + (action ? ` <button class="btn sm" style="margin-top:6px;color:#e9f0ed;border-color:#3b5249">${esc(action.label)}</button>` : '');
  if (action) t.querySelector('button').onclick = () => { action.fn(); t.remove(); };
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), ms || 3500);
};
const toast = A.toast;
function applyTheme() { const t = S.settings.theme; if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t; }
function openModal(html) {
  const m = $('#modal');
  m.innerHTML = '<div class="mbox">' + html + '</div>';
  m.classList.add('open');
  const f = m.querySelector('[data-first]') || m.querySelector('input[type=text],textarea');
  if (f && !(window.matchMedia && matchMedia('(pointer:coarse)').matches)) f.focus();
}
function closeModal() { const m = $('#modal'); m.classList.remove('open'); m.innerHTML = ''; }
function confirmBox(text, okLabel, fn) {
  A._confirm = fn;
  openModal(`<h2>${esc(text)}</h2><div class="acts"><button class="btn" data-act="closemodal">Vazgeç</button><button class="btn danger" data-act="confirmok">${esc(okLabel)}</button></div>`);
}
function undoable(label, restore) { toast(esc(label), 5000, { label: 'Geri al', fn: () => { restore(); T.save(); rr(); } }); }
const val = id => { const el = document.getElementById(id); return el ? el.value : ''; };
const opt = (arr, cur) => arr.map(([v, n]) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(n)}</option>`).join('');

/* ---------- Gezinme ---------- */
function shift(dir) {
  const c = U.cur;
  if (U.view === 'ay' || U.view === 'uc') { const dim = new Date(c.getFullYear(), c.getMonth() + dir + 1, 0).getDate(); U.cur = new Date(c.getFullYear(), c.getMonth() + dir, Math.min(c.getDate(), dim)); }
  else U.cur = addDays(c, U.view === 'hafta' ? 7 * dir : dir);
  if (U.view === 'ay' || U.view === 'uc') U.sel = ymd(U.cur);
  A.renderAll();
}
function goDate(ds) { U.cur = parseYmd(ds); U.sel = ds; }
function setView(v) {
  if ((v === 'hafta' || v === 'gun') && (U.view === 'ay' || U.view === 'uc')) { const s = parseYmd(U.sel); if (s.getMonth() === U.cur.getMonth() && s.getFullYear() === U.cur.getFullYear()) U.cur = s; }
  U.view = v; S.settings.view = v; U.scroll = null; T.save(); A.renderAll();
}

/* ---------- Etkinlik penceresi ---------- */
const ALERTS = [['', 'Yok'], ['0', 'Başlangıçta'], ['5', '5 dakika önce'], ['10', '10 dakika önce'], ['15', '15 dakika önce'], ['30', '30 dakika önce'], ['60', '1 saat önce'], ['1440', '1 gün önce']];
const REMINDS = [['', 'Yok'], ['0|08:00', 'O gün 08:00'], ['1|09:00', '1 gün önce 09:00'], ['1|20:00', '1 gün önce 20:00'], ['7|09:00', '1 hafta önce 09:00']];
const REPEATS = [['none', 'Tekrarlama'], ['daily', 'Her gün'], ['weekly', 'Her hafta'], ['monthly', 'Her ay'], ['yearly', 'Her yıl']];
function openEvent(id, defaults) {
  const ev = id ? S.events.find(e => e.id === id) : null;
  let d;
  if (ev) d = Object.assign({}, ev);
  else {
    const now = new Date(), ds = (defaults && defaults.date) || U.sel;
    let st = defaults && defaults.time;
    if (!st) { const h = ds === ymd(now) ? Math.min(now.getHours() + 1, 22) : 9; st = pad(h) + ':00'; }
    const en = fromMin(Math.min(toMin(st) + 60, 1439));
    d = { title: '', loc: '', calId: (S.calendars[0] || {}).id, allDay: false, start: ds + 'T' + st, end: ds + 'T' + en, repeat: 'none', alert: 15, notes: '' };
  }
  const al = d.alert == null ? '' : String(d.alert);
  const rm = d.remind && d.remind.length ? (d.remind.length === 1 ? d.remind[0].d + '|' + d.remind[0].t : 'keep') : '';
  const rmOpts = REMINDS.slice(); if (rm && !rmOpts.some(r => r[0] === rm)) rmOpts.push([rm, rm === 'keep' ? 'Özel (' + d.remind.length + ' hatırlatma)' : 'Özel']);
  openModal(`<h2>${ev ? 'Etkinliği düzenle' : 'Yeni etkinlik'}</h2>
<label class="fld">Başlık<input type="text" id="ev-title" value="${esc(d.title)}" autocomplete="off" data-first></label>
<label class="fld">Konum<input type="text" id="ev-loc" value="${esc(d.loc)}" autocomplete="off"></label>
<div class="grid2"><label class="fld">Takvim<select id="ev-cal">${opt(S.calendars.map(c => [c.id, c.name]), d.calId)}</select></label><label class="fld">Tekrar<select id="ev-rep">${opt(REPEATS, d.repeat)}</select></label></div>
<label class="tgl"><input type="checkbox" id="ev-all"${d.allDay ? ' checked' : ''}> Tüm gün</label>
<div class="grid2"><label class="fld">Başlangıç<input type="date" id="ev-sd" value="${d.start.slice(0, 10)}"></label><label class="fld ev-t"${d.allDay ? ' hidden' : ''}>Saat<input type="time" id="ev-st" value="${d.start.slice(11) || '09:00'}"></label></div>
<div class="grid2"><label class="fld">Bitiş<input type="date" id="ev-ed" value="${d.end.slice(0, 10)}"></label><label class="fld ev-t"${d.allDay ? ' hidden' : ''}>Saat<input type="time" id="ev-et" value="${d.end.slice(11) || '10:00'}"></label></div>
<label class="fld ev-t"${d.allDay ? ' hidden' : ''}>Hatırlatma<select id="ev-al">${opt(ALERTS, al)}</select></label>
<label class="fld ev-d"${d.allDay ? '' : ' hidden'}>Hatırlatma<select id="ev-rm">${opt(rmOpts, rm)}</select></label>
<label class="fld">Notlar<textarea id="ev-notes">${esc(d.notes)}</textarea></label>
${ev && ev.repeat !== 'none' ? '<p class="empty">Tekrarlayan etkinlikte yapılan değişiklik tüm tekrarlara uygulanır.</p>' : ''}
<div class="err" id="ev-err" role="alert"></div>
<div class="acts">${ev ? `<button class="btn danger left" data-act="evdel" data-id="${ev.id}">Sil</button>` : ''}<button class="btn" data-act="closemodal">Vazgeç</button><button class="btn primary" data-act="evsave" data-id="${ev ? ev.id : ''}">Kaydet</button></div>`);
}
function saveEvent(id) {
  const title = val('ev-title').trim(), err = $('#ev-err');
  if (!title) { err.textContent = 'Başlık yaz.'; $('#ev-title').focus(); return; }
  const all = $('#ev-all').checked;
  let sd = val('ev-sd'), ed = val('ev-ed') || sd;
  if (!sd) { err.textContent = 'Başlangıç tarihi seç.'; return; }
  if (ed < sd) ed = sd;
  let st = val('ev-st') || '09:00', et = val('ev-et') || '10:00';
  if (!all && ed === sd && toMin(et) <= toMin(st)) et = fromMin(Math.min(toMin(st) + 60, 1439));
  const o = { title, loc: val('ev-loc').trim(), calId: val('ev-cal'), allDay: all, start: sd + 'T' + (all ? '00:00' : st), end: ed + 'T' + (all ? '00:00' : et), repeat: val('ev-rep'), alert: all || val('ev-al') === '' ? null : +val('ev-al'), notes: val('ev-notes') };
  const ev0 = id ? S.events.find(e => e.id === id) : null, rv = val('ev-rm');
  if (all && rv === 'keep' && ev0) o.remind = ev0.remind;
  else if (all && rv && rv !== 'keep') { const [dd, tt] = rv.split('|'); o.remind = [{ d: +dd, t: tt }]; }
  else o.remind = undefined;
  if (id) { const ev = S.events.find(e => e.id === id); if (ev) { Object.assign(ev, o); delete ev.sample; } }
  else S.events.push(Object.assign({ id: uid() }, o));
  T.save(); closeModal(); goDate(sd); rr();
}

/* ---------- Görev, not, ürün pencereleri ---------- */
function openTodo(id) {
  const t = S.todos.find(x => x.id === id);
  if (!t) return;
  openModal(`<h2>Görevi düzenle</h2>
<label class="fld">Görev<input type="text" id="td-e-title" value="${esc(t.title)}" autocomplete="off" data-first></label>
<div class="grid2"><label class="fld">Tarih<input type="date" id="td-e-date" value="${t.date || ''}"></label><label class="fld">Saat<input type="time" id="td-e-time" value="${t.time || ''}"></label></div>
<label class="fld">Takvim<select id="td-e-cal">${opt(S.calendars.map(c => [c.id, c.name]), t.calId)}</select></label>
<div class="acts"><button class="btn danger left" data-act="tdmdel" data-id="${t.id}">Sil</button><button class="btn" data-act="closemodal">Vazgeç</button><button class="btn primary" data-act="tdmsave" data-id="${t.id}">Kaydet</button></div>`);
}
const NOTE_COLORS = [['gold', '#d6a22a'], ['green', '#2fb585'], ['blue', '#4a86f0'], ['red', '#e0566b'], ['gray', '#8a9893']];
function noteLinks(body) { const m = body.match(/https?:\/\/[^\s<]+/g) || []; return m.map(u => `<a class="note-link" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a>`).join(''); }
function openNote(id, defaults) {
  const n = id ? S.notes.find(x => x.id === id) : null;
  const d = n || Object.assign({ title: '', body: '', color: 'gold', pinned: false, date: '' }, defaults);
  A._noteColor = d.color;
  openModal(`<h2>${n ? 'Notu düzenle' : 'Yeni not'}</h2>
<label class="fld">Başlık<input type="text" id="nt-title" value="${esc(d.title)}" autocomplete="off" data-first></label>
<label class="fld">Not<textarea id="nt-body" style="min-height:150px">${esc(d.body)}</textarea></label>
<div id="nt-links" class="linkify">${noteLinks(d.body)}</div>
<div class="grid2" style="margin-top:10px"><label class="fld">Tarihe bağla (isteğe bağlı)<input type="date" id="nt-date" value="${d.date || ''}"></label><div class="fld">Renk<div class="swatches" id="nt-sw">${NOTE_COLORS.map(([k, c]) => `<button class="sw${k === d.color ? ' on' : ''}" style="--sc:${c}" data-act="notecolor" data-c="${k}" aria-label="${k}"></button>`).join('')}</div></div></div>
<label class="tgl"><input type="checkbox" id="nt-pin"${d.pinned ? ' checked' : ''}> Üstte sabitle</label>
<div class="acts">${n ? `<button class="btn danger left" data-act="notedel" data-id="${n.id}">Sil</button>` : ''}<button class="btn" data-act="closemodal">Vazgeç</button><button class="btn primary" data-act="notesave" data-id="${n ? n.id : ''}">Kaydet</button></div>`);
}
function openItem(id) {
  const L = A.curList(), it = L && L.items.find(x => x.id === id);
  if (!it) return;
  openModal(`<h2>Ürünü düzenle</h2>
<label class="fld">Ürün<input type="text" id="it-text" value="${esc(it.text)}" autocomplete="off" data-first></label>
<div class="grid2"><label class="fld">Miktar<input type="text" id="it-qty" value="${esc(it.qty)}" autocomplete="off"></label><label class="fld">Kategori<input type="text" id="it-cat" value="${esc(it.cat)}" autocomplete="off"></label></div>
<div class="acts"><button class="btn" data-act="closemodal">Vazgeç</button><button class="btn primary" data-act="itsave" data-id="${it.id}">Kaydet</button></div>`);
}
function openName(title, cur, act, id) {
  openModal(`<h2>${esc(title)}</h2><label class="fld">Ad<input type="text" id="nm-text" value="${esc(cur)}" autocomplete="off" data-first data-enter="${act}" data-id="${id || ''}"></label><div class="acts"><button class="btn" data-act="closemodal">Vazgeç</button><button class="btn primary" data-act="${act}" data-id="${id || ''}">Tamam</button></div>`);
}

/* ---------- Vakit işaretleme penceresi ---------- */
function openVakit(ds, k) {
  const i = T.VAKITS.findIndex(x => x.k === k), now = new Date(), st = T.vakitState(ds, i, now), p = T.prayerDay(ds), v = T.VAKITS[i], dd = parseYmd(ds);
  const win = p ? p.t[v.a] + (v.b != null ? ' – ' + p.t[v.b] : ' – imsak') : '';
  const status = { k: 'Kıldım', z: 'Kaza kıldım', active: 'Vakit şu an devam ediyor', wait: 'Vakti henüz gelmedi', missed: 'Kılınmadı', old: 'Kayıt yok' }[st.st] || 'Veri yok';
  const d = `data-d="${ds}" data-v="${k}"`;
  let btns;
  if (st.st === 'k' || st.st === 'z') btns = `<button class="btn" data-act="pm" ${d} data-s="">Geri al</button>`;
  else if (st.st === 'wait' || st.st === 'nodata') btns = '';
  else if (st.st === 'active') btns = `<button class="btn primary" data-act="pm" ${d} data-s="k">Kıldım</button>`;
  else btns = `<button class="btn" data-act="pm" ${d} data-s="z">Kaza kıldım</button><button class="btn primary" data-act="pm" ${d} data-s="k">Kıldım</button>`;
  openModal(`<div class="vkm v-${k}"><h2>${esc(T.vakitName(i, ds))} &middot; ${dd.getDate()} ${MONTHS[dd.getMonth()]}</h2><p class="vk-win">${win}${st.st === 'active' ? ' &middot; ' + fmtDur(st.w[1] - now) + ' kaldı' : ''}</p><p class="vk-st">${status}${st.mark ? ' (' + st.mark.t + ')' : ''}</p><div class="acts"><button class="btn" data-act="closemodal">Kapat</button>${btns}</div></div>`);
}

/* ---------- Ayarlar ---------- */
function openSettings() {
  const old = $('#modal .mbox'), top = old ? old.scrollTop : 0, s = S.settings;
  const notif = 'Notification' in window ? ({ granted: 'izin verildi', denied: 'engellendi', default: 'izin istenmedi' }[Notification.permission] || '') : 'bu tarayıcıda yok';
  const cals = S.calendars.map(c => `<div class="calrow"><button class="colorbtn" style="--c:${c.color}" data-act="calcolor" data-id="${c.id}" aria-label="Rengi değiştir"></button><input type="text" value="${esc(c.name)}" data-calname="${c.id}" aria-label="Takvim adı"><label class="tgl" style="padding:0"><input type="checkbox" data-calvis="${c.id}"${c.visible ? ' checked' : ''}> Göster</label><button class="btn sm danger" data-act="caldel" data-id="${c.id}">Sil</button></div>`).join('');
  const hols = S.customHolidays.map(h => `<div class="hrow"><span>${esc(h.name)} &middot; ${A.fmtDMY(h.date)}${h.half ? ' (yarım gün)' : ''}</span><button class="btn sm danger" data-act="holdel" data-id="${h.id}">Sil</button></div>`).join('');
  const years = [...T.relYears].sort().join(', ') || 'yok', al = s.alarm;
  const SNDOPT = cur => TakvimSounds.LIST.map(x => `<option value="${x.id}"${x.id === cur ? ' selected' : ''}>${esc(x.name)}</option>`).join('');
  openModal(`<h2>Ayarlar</h2>
<h3>Görünüm</h3>
<div class="grid2"><label class="fld">Tema<select data-set="theme">${opt([['auto', 'Otomatik'], ['light', 'Açık'], ['dark', 'Koyu']], s.theme)}</select></label><label class="fld">Hafta başlangıcı<select data-set="weekStart">${opt([[1, 'Pazartesi'], [0, 'Pazar']], s.weekStart)}</select></label></div>
<label class="tgl"><input type="checkbox" data-set="weekNumbers"${s.weekNumbers ? ' checked' : ''}> Hafta numaralarını göster</label>
<label class="tgl"><input type="checkbox" data-set="jumuah"${s.jumuah ? ' checked' : ''}> Cuma günü Öğle yerine "Cuma" yaz</label>
<label class="fld">Namaz takibi başlangıç tarihi<input type="date" data-set="trackFrom" value="${s.trackFrom}"></label>
<p class="empty">Bu tarihten önceki işaretsiz vakitler "kılınmadı" sayılmaz ve istatistiğe girmez.</p>
<h3>Bildirim ve alarmlar</h3>
<label class="tgl"><input type="checkbox" data-set="notifyVakit"${s.notifyVakit ? ' checked' : ''}> Namaz vakti alarmları</label>
<div class="grid2"><label class="fld">Ne zaman<select data-al="vakitWhen">${opt([['at', 'Vakit girince'], ['before', 'Vakitten önce'], ['both', 'İkisi de']], al.vakitWhen)}</select></label><label class="fld">Kaç dakika önce<select data-al="vakitBefore" data-num="1">${opt([5, 10, 15, 20, 30].map(x => [x, x + ' dk']), al.vakitBefore)}</select></label></div>
<label class="fld">Vakit çıkmadan uyar (kılmadıysam)<select data-al="vakitEndWarn" data-num="1">${opt([[0, 'Kapalı'], [15, 'Çıkmadan 15 dk önce'], [30, 'Çıkmadan 30 dk önce'], [45, 'Çıkmadan 45 dk önce']], al.vakitEndWarn)}</select></label>
<div class="sndrow"><label class="fld">Namaz sesi<select data-al="vakitSound">${SNDOPT(al.vakitSound)}</select></label><button class="btn sm" data-act="snd" data-k="vakitSound">Dene</button></div>
<label class="tgl"><input type="checkbox" data-set="notifyEvents"${s.notifyEvents ? ' checked' : ''}> Etkinlik, toplantı ve görev alarmları</label>
<div class="sndrow"><label class="fld">Etkinlik ve toplantı sesi<select data-al="eventSound">${SNDOPT(al.eventSound)}</select></label><button class="btn sm" data-act="snd" data-k="eventSound">Dene</button></div>
<div class="sndrow"><label class="fld">Görev sesi<select data-al="todoSound">${SNDOPT(al.todoSound)}</select></label><button class="btn sm" data-act="snd" data-k="todoSound">Dene</button></div>
<div class="grid2"><label class="fld">Erteleme süresi<select data-al="snooze" data-num="1">${opt([5, 10, 15, 30].map(x => [x, x + ' dk']), al.snooze)}</select></label><label class="fld">Alarm çalma süresi<select data-al="ring" data-num="1">${opt([[10, '10 sn'], [30, '30 sn'], [60, '1 dk'], [120, '2 dk']], al.ring)}</select></label></div>
<label class="fld">Ses seviyesi<input type="range" min="20" max="100" step="5" value="${Math.round(al.volume * 100)}" data-al="volume" data-pct="1"></label>
<label class="tgl"><input type="checkbox" data-al="popup"${al.popup ? ' checked' : ''}> Alarm penceresi aç (Kıldım / Ertele / Kapat)</label>
<label class="tgl"><input type="checkbox" data-al="vibrate"${al.vibrate ? ' checked' : ''}> Titreşim</label>
<p class="empty">${A.native ? 'Alarmlar uygulama kapalıyken de çalar: önümüzdeki 7 gün telefona kurulur ve uygulamayı her açışında yenilenir.' : 'Tarayıcıda alarmlar yalnızca uygulama açıkken çalar. Kapalıyken çalması için APK sürümünü kur. Tarayıcı bildirimi: ' + notif + '.'}</p>
<div class="row" style="flex-wrap:wrap"><button class="btn" data-act="notifperm">${A.native ? 'Bildirim izni' : 'İzin iste'}</button>${A.native ? '<button class="btn" data-act="exactperm">Tam zamanlı alarm izni</button>' : ''}<button class="btn primary" data-act="testal">Test alarmı</button></div>
${A.native ? '<p class="empty">Alarmlar geç veya hiç çalmazsa: Android Ayarlar &gt; Uygulamalar &gt; Takvim &gt; Pil &gt; "Kısıtlama yok" seç ve "Alarmlar ve hatırlatıcılar" iznini aç.</p>' : ''}
<h3>Takvimler</h3>${cals}
<div class="row"><input type="text" id="cal-new" placeholder="Yeni takvim adı" data-enter="caladd" aria-label="Yeni takvim adı" autocomplete="off"><button class="btn" data-act="caladd">Ekle</button></div>
<h3>Resmî tatil ekle</h3>${hols || '<p class="empty">Köprü günü gibi idari izinleri buradan ekleyebilirsin.</p>'}
<div class="grid2"><input type="text" id="hol-name" placeholder="Ad" aria-label="Tatil adı" autocomplete="off"><input type="date" id="hol-date" aria-label="Tatil tarihi"></div>
<div class="row" style="margin-top:8px"><label class="tgl" style="padding:0"><input type="checkbox" id="hol-half"> Yarım gün</label><span class="grow"></span><button class="btn" data-act="holadd">Ekle</button></div>
<h3>Akademik takvim</h3>
<p class="empty">Kayıtlı yıllar: ${T.academicYears().join(', ') || 'yok'}. Selçuk her yıl Temmuz-Ağustos'ta yeni takvimi yayımlar: tarihleri bir kez girersin, sınavlara otomatik hatırlatma kurulur.</p>
<div class="row" style="flex-wrap:wrap"><button class="btn primary" data-act="acad">Akademik takvimi gir / güncelle</button><a class="btn" href="${T.ACAD_LINK}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;display:inline-flex;align-items:center">Selçuk sayfası</a></div>
<h3>Namaz vakitleri ve dini günler</h3>
<p class="empty">Namaz vakitleri: ${esc(T.city)}, ${T.range.min ? A.fmtDMY(T.range.min) + ' &ndash; ' + A.fmtDMY(T.range.max) : 'yok'}<br>Dini günler: ${years}</p>
<p class="empty">Diyanet sayfasından indirdiğin Excel dosyalarını seç. Dosya türü kendiliğinden tanınır, aynı anda ikisini de seçebilirsin.</p>
<div class="row"><button class="btn primary" data-act="xl">Excel yükle</button><a class="btn" href="${T.UPDATE_LINK}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;display:inline-flex;align-items:center">Diyanet sayfası</a></div>
<h3>Takvim dosyası (.ics)</h3>
<p class="empty">Başka bir takvimden (Google, okul, kurum) aldığın .ics dosyasındaki etkinlikleri "İçe aktarılan" takvimine ekler.</p>
<div class="row"><button class="btn" data-act="icsload">.ics yükle</button></div>
<h3>Yedek</h3>
<div class="row" style="flex-wrap:wrap"><button class="btn" data-act="bkdl">Yedek indir</button><button class="btn" data-act="bkcopy">Panoya kopyala</button><button class="btn" data-act="bkload">Yedeği yükle</button><button class="btn" data-act="sample">Örnek kayıtları sil</button></div>
<p class="empty">Veriler bu cihazın tarayıcısında saklanır. Telefon değiştirirsen veya tarayıcı verilerini silersen kaybolmaması için ara sıra yedek al.</p>
<div class="acts"><button class="btn primary" data-act="closemodal">Tamam</button></div>`);
  const nb = $('#modal .mbox'); if (nb) nb.scrollTop = top;
}

/* ---------- Akademik takvim penceresi ---------- */
function openAcademic(year) {
  const now = new Date(), cy = now.getFullYear();
  year = year || T.acadYearNow(now);
  const years = new Set(T.academicYears());
  for (let y = cy - 1; y <= cy + 2; y++) years.add(y + '-' + (y + 1));
  const ex = (S.academic || {})[year], vals = ex ? ex.vals : {};
  const unit = ex ? ex.unit : 'Selçuk Üniversitesi - Ön lisans / Lisans (genel)';
  const row = f => `<div class="acrow"><b>${esc(f.label)}</b><input type="date" id="ac-${f.k}-0" value="${vals[f.k] ? vals[f.k][0] : ''}" aria-label="${esc(f.label)} başlangıç">${f.range ? `<input type="date" id="ac-${f.k}-1" value="${vals[f.k] && vals[f.k][1] ? vals[f.k][1] : ''}" aria-label="${esc(f.label)} bitiş">` : '<span></span>'}</div>`;
  const grp = t => `<h3>${t} dönemi</h3>` + T.ACAD_FIELDS.filter(f => f.term === t).map(row).join('');
  openModal(`<h2>Akademik takvim</h2>
<div class="grid2"><label class="fld">Akademik yıl<select id="ac-year" data-acyear="1">${opt([...years].sort().map(y => [y, y]), year)}</select></label><label class="fld">Birim<input type="text" id="ac-unit" value="${esc(unit)}" autocomplete="off"></label></div>
<p class="empty">Tarihleri üniversitenin yayımladığı takvimden gir (başlangıç ve bitiş). Kaydedince bu yılın "Akademik" kayıtları yenilenir; elle değiştirdiklerin sıfırlanır. Sınavlar için 1 hafta önce 09:00, 1 gün önce 20:00 ve sınav sabahı 07:30'da hatırlatma kurulur. <a href="${T.ACAD_LINK}" target="_blank" rel="noopener noreferrer">Selçuk takvim sayfası</a></p>
${grp('Güz')}${grp('Bahar')}
<div class="err" id="ac-err" role="alert"></div>
<div class="acts">${ex ? '<button class="btn danger left" data-act="acdel">Bu yılı kaldır</button>' : ''}<button class="btn" data-act="closemodal">Vazgeç</button><button class="btn primary" data-act="acsave">Kaydet</button></div>`);
}
function saveAcademic() {
  const year = val('ac-year'), vals = {};
  for (const f of T.ACAD_FIELDS) {
    const a = val('ac-' + f.k + '-0'), b = f.range ? val('ac-' + f.k + '-1') : '';
    if (a) vals[f.k] = f.range ? [a, b || a] : [a];
    else if (b) { $('#ac-err').textContent = '"' + f.label + '" için başlangıç tarihini de gir.'; return; }
  }
  if (!Object.keys(vals).length) { $('#ac-err').textContent = 'En az bir tarih gir.'; return; }
  const n = T.applyAcademic(year, val('ac-unit').trim(), vals);
  closeModal(); A.renderAll(); toast(esc(year) + ' akademik takvimi kaydedildi (' + n + ' kayıt).'); schedSync();
}

/* ---------- Bildirim, ses ve alarm penceresi ---------- */
const Snd = TakvimSounds;
function notify(title, body, tag) {
  try {
    if (A.native) return;                                           // APK'da bildirimi telefon kendisi çalar
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const opts = { body, tag, icon: 'icons/icon-192.png', requireInteraction: true, renotify: true, vibrate: S.settings.alarm.vibrate ? [300, 150, 300, 150, 300] : undefined };
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
      navigator.serviceWorker.getRegistration().then(r => { if (r && r.showNotification) r.showNotification(title, opts); else new Notification(title, opts); }).catch(() => { /* sessiz */ });
    } else new Notification(title, opts);
  } catch (e) { /* sessiz */ }
}
A.alarmQ = [];
const KIND_LABEL = { vakit: 'Namaz vakti', 'vakit-pre': 'Namaz vakti yaklaşıyor', 'vakit-end': 'Vakit çıkıyor', event: 'Etkinlik', todo: 'Görev' };
function showAlarm(fresh) {
  const el = $('#alarm'), it = A.alarmQ[0], al = S.settings.alarm;
  if (!it) { el.classList.remove('open'); el.innerHTML = ''; Snd.stop(); return; }
  const vk = it.vk && it.kind !== 'vakit-pre';
  el.innerHTML = `<div class="albox al-${/^vakit/.test(it.kind) ? 'vakit' : it.kind}" role="alertdialog" aria-live="assertive">
<div class="al-k">${KIND_LABEL[it.kind] || 'Alarm'}</div><h2>${esc(it.title)}</h2><p>${esc(it.body)}</p>${A.alarmQ.length > 1 ? `<p class="al-more">Bekleyen ${A.alarmQ.length - 1} alarm daha var</p>` : ''}
<div class="al-acts">${vk ? '<button class="btn primary big" data-act="alk">Kıldım</button>' : ''}<button class="btn big" data-act="alsnz">${al.snooze} dk ertele</button><button class="btn big" data-act="alok">Kapat</button></div></div>`;
  el.classList.add('open');
  if (fresh) {
    if (!A.native) Snd.play(it.sound, al.volume, al.ring);
    try { if (al.vibrate && navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 400]); } catch (e) { /* sessiz */ }
  }
}
function ring(items) {
  const al = S.settings.alarm;
  for (const r of items) {
    toast(`<b>${esc(r.title)}</b>${esc(r.body)}`, 10000);
    notify(r.title, r.body, r.tag);
  }
  if (!items.length) return;
  if (al.popup) { const was = A.alarmQ.length; A.alarmQ.push(...items); showAlarm(was === 0); }
  else if (!A.native) Snd.play(items[0].sound, al.volume, 4);
}
function nextAlarm() { A.alarmQ.shift(); showAlarm(true); }
function tick() {
  const now = new Date(), ds = ymd(now);
  if (ds !== A.today) { A.today = ds; if (!typing()) A.renderAll(); }
  ring(T.dueReminders(now));
  let redo = false;
  document.querySelectorAll('[data-left]').forEach(el => { const l = +el.dataset.left - now; if (l <= 0) redo = true; else el.textContent = fmtDur(l) + ' kaldı'; });
  document.querySelectorAll('[data-left-in]').forEach(el => { const l = +el.dataset.leftIn - now; if (l <= 0) redo = true; else el.textContent = fmtDur(l) + ' sonra'; });
  if (redo && !typing() && !$('#modal').classList.contains('open')) A.renderAll();
  const nl = $('#nowline'); if (nl) nl.style.top = ((now.getHours() * 60 + now.getMinutes()) * 48 / 60) + 'px';
}
function schedSync() { if (A.native && A.nativeSync) A.nativeSync(); }

/* ---------- Dosya içe aktarma ---------- */
async function importFiles(files) {
  const ok = [], bad = [];
  for (const f of files) {
    try {
      if (/\.ics$/i.test(f.name)) {
        let c = S.calendars.find(x => x.id === 'ice');
        if (!c) { c = { id: 'ice', name: 'İçe aktarılan', color: T.PALETTE[5], visible: true }; S.calendars.push(c); }
        ok.push(T.importICS(await f.text(), c.id) + ' etkinlik içe aktarıldı (' + f.name + ').');
      } else ok.push(T.importWorkbook(await f.arrayBuffer(), f.name).msg);
    }
    catch (e) { bad.push(e.message || String(e)); }
  }
  A.renderAll();
  if ($('#modal').classList.contains('open')) openSettings();
  if (ok.length) toast(ok.map(esc).join('<br>'), 6000);
  if (bad.length) toast(bad.map(esc).join('<br>'), 8000);
}
function download(name, text) {
  try { const b = new Blob([text], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); toast('Yedek indirildi.'); }
  catch (e) { toast('İndirme engellendi. "Panoya kopyala" düğmesini kullan.'); }
}

/* ---------- Eylemler ---------- */
const ACT = {
  today() { const n = new Date(); U.cur = n; U.sel = ymd(n); U.scroll = null; A.renderAll(); },
  prev() { shift(-1); }, next() { shift(1); },
  mprev() { const c = U.cur; U.cur = new Date(c.getFullYear(), c.getMonth() - 1, 1); A.renderAll(); },
  mnext() { const c = U.cur; U.cur = new Date(c.getFullYear(), c.getMonth() + 1, 1); A.renderAll(); },
  pick(el) { goDate(el.dataset.d); A.renderAll(); },
  day(el) {
    const ds = el.dataset.d; U.sel = ds;
    // Telefonda ay tablosundan bir güne dokununca ayrıntı tablonun altında açılır
    if (A.isMobile() && U.view === 'ay' && el.classList.contains('cell')) {
      if (parseYmd(ds).getMonth() !== U.cur.getMonth()) U.cur = parseYmd(ds);
      U.sheet = null; A.renderAll(); return;
    }
    if (U.sheet !== ds) A.sheetReset = true; U.sheet = ds; A.renderAll();
  },
  sheetclose() { U.sheet = null; A.renderSheet(); },
  sheetprev() { U.sheet = ymd(addDays(parseYmd(U.sheet), -1)); U.sel = U.sheet; A.sheetReset = true; A.renderAll(); },
  sheetnext() { U.sheet = ymd(addDays(parseYmd(U.sheet), 1)); U.sel = U.sheet; A.sheetReset = true; A.renderAll(); },
  tab(el) { const k = el.dataset.tab; U.tab = k; if (k !== 'takvim') U.sideTab = k; U.sheet = null; A.renderAll(); const p = $('#panel'); if (p) p.scrollTop = 0; },
  ev(el) { openEvent(el.dataset.id); },
  newev(el) { openEvent(null, { date: el.dataset.d || U.sel }); },
  slot(el, e) { const r = el.getBoundingClientRect(), m = Math.max(0, Math.min(1410, Math.floor((e.clientY - r.top) / 48 * 2) * 30)); openEvent(null, { date: el.dataset.d, time: fromMin(m) }); },
  evsave(el) { saveEvent(el.dataset.id); },
  evdel(el) {
    if (!el.dataset.arm) { el.dataset.arm = '1'; el.textContent = 'Silmek için tekrar dokun'; return; }
    const i = S.events.findIndex(e => e.id === el.dataset.id), gone = S.events[i];
    S.events.splice(i, 1); T.save(); closeModal(); rr(); undoable('Etkinlik silindi.', () => S.events.splice(i, 0, gone));
  },
  closemodal() { closeModal(); },
  confirmok() { const f = A._confirm; closeModal(); if (f) f(); },
  settings() { openSettings(); },
  xl() { $('#xl').click(); },
  bkload() { $('#bk').click(); },
  bnclose() { try { localStorage.setItem('takvim.bn', ymd(new Date())); } catch (e) { /* sessiz */ } A.renderBanner(); },
  pm(el) {
    const { d, v, s } = el.dataset, i = T.VAKITS.findIndex(x => x.k === v);
    if (s && T.vakitState(d, i, new Date()).st === 'wait') return;
    T.setMark(d, v, s || null);
    if ($('#modal .vkm')) closeModal();
    rr();
  },
  vk(el) { openVakit(el.dataset.d, el.dataset.v); },
  gotoday() { const n = new Date(); U.view = 'gun'; S.settings.view = 'gun'; U.cur = n; U.sel = ymd(n); U.tab = 'takvim'; U.sheet = null; U.scroll = null; T.save(); A.renderAll(); },
  /* görevler */
  tdt(el) { const t = S.todos.find(x => x.id === el.dataset.id); if (t) { t.done = !t.done; delete t.sample; T.save(); rr(); } },
  tdedit(el) { openTodo(el.dataset.id); },
  tddel(el) { const i = S.todos.findIndex(x => x.id === el.dataset.id), gone = S.todos[i]; S.todos.splice(i, 1); T.save(); rr(); undoable('Görev silindi.', () => S.todos.splice(i, 0, gone)); },
  tdclear() { S.todos = S.todos.filter(t => !t.done); T.save(); rr(); },
  tdadd() { const t = val('td-text').trim(); if (!t) { $('#td-text').focus(); return; } S.todos.push({ id: uid(), title: t, date: val('td-date'), time: val('td-time'), done: false, calId: (S.calendars[0] || {}).id }); T.save(); rr('td-text'); },
  shtdadd(el) { const id = (el && el.dataset.inp) || 'sh-td', t = val(id).trim(); if (!t) return; S.todos.push({ id: uid(), title: t, date: (el && el.dataset.d) || U.sheet || U.sel, time: '', done: false, calId: (S.calendars[0] || {}).id }); T.save(); rr(id); },
  tdmsave(el) { const t = S.todos.find(x => x.id === el.dataset.id), title = val('td-e-title').trim(); if (!t || !title) return; Object.assign(t, { title, date: val('td-e-date'), time: val('td-e-time'), calId: val('td-e-cal') }); delete t.sample; T.save(); closeModal(); rr(); },
  tdmdel(el) { const i = S.todos.findIndex(x => x.id === el.dataset.id), gone = S.todos[i]; S.todos.splice(i, 1); T.save(); closeModal(); rr(); undoable('Görev silindi.', () => S.todos.splice(i, 0, gone)); },
  /* alışveriş */
  slpick(el) { U.listId = el.dataset.id; rr(); },
  slnew() { openName('Yeni liste', '', 'slnewok'); },
  slnewok() { const n = val('nm-text').trim(); if (!n) return; const l = { id: uid(), name: n, items: [] }; S.lists.push(l); U.listId = l.id; T.save(); closeModal(); rr(); },
  slren() { const L = A.curList(); if (L) openName('Liste adı', L.name, 'slrenok', L.id); },
  slrenok(el) { const L = S.lists.find(x => x.id === el.dataset.id), n = val('nm-text').trim(); if (L && n) { L.name = n; T.save(); } closeModal(); rr(); },
  sldel() { const L = A.curList(); if (L) confirmBox('"' + L.name + '" listesi silinsin mi?', 'Sil', () => { S.lists = S.lists.filter(x => x.id !== L.id); U.listId = S.lists[0] && S.lists[0].id; T.save(); rr(); }); },
  sladd() {
    const L = A.curList(), text = val('sl-text').trim(), cat = val('sl-cat').trim();
    if (!L) return; if (!text) { $('#sl-text').focus(); return; }
    L.items.push({ id: uid(), text, qty: val('sl-qty').trim(), cat, done: false }); T.save(); rr('sl-text');
    const c = $('#sl-cat'); if (c) c.value = cat;
  },
  slt(el) { const L = A.curList(), it = L && L.items.find(x => x.id === el.dataset.id); if (it) { it.done = !it.done; delete it.sample; T.save(); rr(); } },
  slx(el) { const L = A.curList(), i = L.items.findIndex(x => x.id === el.dataset.id), gone = L.items[i]; L.items.splice(i, 1); T.save(); rr(); undoable('Ürün silindi.', () => L.items.splice(i, 0, gone)); },
  sled(el) { openItem(el.dataset.id); },
  itsave(el) { const L = A.curList(), it = L && L.items.find(x => x.id === el.dataset.id), text = val('it-text').trim(); if (!it || !text) return; Object.assign(it, { text, qty: val('it-qty').trim(), cat: val('it-cat').trim() }); delete it.sample; T.save(); closeModal(); rr(); },
  slclear() { const L = A.curList(); if (!L) return; const before = L.items.slice(); L.items = L.items.filter(i => !i.done); T.save(); rr(); undoable('Alınanlar temizlendi.', () => { L.items = before; }); },
  slreset() { const L = A.curList(); if (L) { L.items.forEach(i => { i.done = false; }); T.save(); rr(); } },
  /* notlar */
  notenew(el) { openNote(null, { date: el && el.dataset.d || '' }); },
  noteopen(el) { openNote(el.dataset.id); },
  notecolor(el) { A._noteColor = el.dataset.c; document.querySelectorAll('#nt-sw .sw').forEach(b => b.classList.toggle('on', b === el)); },
  notesave(el) {
    const title = val('nt-title').trim(), body = val('nt-body');
    if (!title && !body.trim()) { closeModal(); return; }
    const o = { title, body, color: A._noteColor || 'gold', pinned: $('#nt-pin').checked, date: val('nt-date'), updated: Date.now() };
    if (el.dataset.id) Object.assign(S.notes.find(n => n.id === el.dataset.id) || {}, o); else S.notes.push(Object.assign({ id: uid() }, o));
    T.save(); closeModal(); rr();
  },
  notedel(el) {
    if (!el.dataset.arm) { el.dataset.arm = '1'; el.textContent = 'Silmek için tekrar dokun'; return; }
    const i = S.notes.findIndex(n => n.id === el.dataset.id), gone = S.notes[i]; S.notes.splice(i, 1); T.save(); closeModal(); rr(); undoable('Not silindi.', () => S.notes.splice(i, 0, gone));
  },
  /* ayarlar */
  calcolor(el) { const c = S.calendars.find(x => x.id === el.dataset.id); if (c) { c.color = T.PALETTE[(T.PALETTE.indexOf(c.color) + 1) % T.PALETTE.length]; T.save(); A.renderAll(); openSettings(); } },
  caldel(el) {
    if (S.calendars.length < 2) { toast('En az bir takvim kalmalı.'); return; }
    const c = S.calendars.find(x => x.id === el.dataset.id);
    confirmBox('"' + c.name + '" takvimi silinsin mi? Kayıtları ilk takvime taşınır.', 'Sil', () => { S.calendars = S.calendars.filter(x => x.id !== c.id); const f = S.calendars[0].id; S.events.forEach(e => { if (e.calId === c.id) e.calId = f; }); S.todos.forEach(e => { if (e.calId === c.id) e.calId = f; }); T.save(); A.renderAll(); openSettings(); });
  },
  caladd() { const n = val('cal-new').trim(); if (!n) return; S.calendars.push({ id: uid(), name: n, color: T.PALETTE[S.calendars.length % T.PALETTE.length], visible: true }); T.save(); A.renderAll(); openSettings(); },
  holadd() { const n = val('hol-name').trim(), d = val('hol-date'); if (!n || !d) { toast('Ad ve tarih gir.'); return; } S.customHolidays.push({ id: uid(), name: n, date: d, half: $('#hol-half').checked }); T.save(); A.renderAll(); openSettings(); },
  holdel(el) { S.customHolidays = S.customHolidays.filter(h => h.id !== el.dataset.id); T.save(); A.renderAll(); openSettings(); },
  notifperm() {
    if (A.native && A.nativePerm) { A.nativePerm().then(ok => { toast(ok ? 'Bildirim izni verildi.' : 'Bildirim izni verilmedi. Telefon ayarlarından aç.'); openSettings(); }); return; }
    if (!('Notification' in window)) { toast('Bu tarayıcı bildirim desteklemiyor.'); return; }
    Notification.requestPermission().then(() => openSettings()).catch(() => { /* sessiz */ });
  },
  exactperm() { if (A.nativeExact) A.nativeExact(); },
  acad() { openAcademic(); },
  acsave() { saveAcademic(); },
  acdel() { const y = val('ac-year'); confirmBox(y + ' akademik takvimi silinsin mi?', 'Sil', () => { T.removeAcademic(y); A.renderAll(); openSettings(); schedSync(); }); },
  icsload() { const x = $('#xl'); x.click(); },
  snd(el) { const k = el.dataset.k, al = S.settings.alarm; Snd.play(al[k], al.volume, 0); },
  testal() { const al = S.settings.alarm; closeModal(); A.alarmQ = []; ring([{ kind: 'event', sound: al.eventSound, title: 'Test alarmı', body: 'Ses, bildirim ve alarm penceresi böyle görünür.', tag: 'test|' + Date.now() }]); },
  alk() {
    const it = A.alarmQ[0];
    if (it && it.vk) { const i = T.VAKITS.findIndex(x => x.k === it.vk.k); if (T.vakitState(it.vk.ds, i, new Date()).st !== 'wait') { T.setMark(it.vk.ds, it.vk.k, 'k'); rr(); schedSync(); } }
    nextAlarm();
  },
  alsnz() { const it = A.alarmQ[0]; if (it) { T.snooze(it, S.settings.alarm.snooze); toast(S.settings.alarm.snooze + ' dakika sonra tekrar hatırlatılacak.'); schedSync(); } nextAlarm(); },
  alok() { nextAlarm(); },
  bkdl() { download('takvim-yedek-' + ymd(new Date()) + '.json', T.exportJSON()); },
  bkcopy() { try { navigator.clipboard.writeText(T.exportJSON()).then(() => toast('Yedek panoya kopyalandı.'), () => toast('Kopyalanamadı.')); } catch (e) { toast('Kopyalanamadı.'); } },
  sample() { confirmBox('Örnek kayıtlar silinsin mi?', 'Sil', () => { T.clearSamples(); rr(); }); },
  sr(el) {
    $('#results').classList.remove('open'); $('#search').value = '';
    const { type, id, d } = el.dataset;
    if (type === 'ev') { if (d) goDate(d); A.renderAll(); openEvent(id); }
    else if (type === 'todo') { if (d) goDate(d); A.renderAll(); openTodo(id); }
    else if (type === 'note') { if (d) goDate(d); A.renderAll(); openNote(id); }
    else { U.listId = id; U.tab = 'alisveris'; U.sideTab = 'alisveris'; A.renderAll(); }
  }
};
document.addEventListener('click', e => {
  if (e.target.id === 'modal') { closeModal(); return; }
  if (!e.target.closest('.search')) $('#results').classList.remove('open');
  const vb = e.target.closest('[data-view]');
  if (vb) { setView(vb.dataset.view); return; }
  if (e.target.closest('a[href]')) return;
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const f = ACT[el.dataset.act];
  if (f) f(el, e);
});
document.addEventListener('keydown', e => {
  const t = e.target;
  if (e.key === 'Enter' && t.dataset && t.dataset.enter) { e.preventDefault(); const f = ACT[t.dataset.enter]; if (f) f(t, e); return; }
  if ((e.key === 'Enter' || e.key === ' ') && t.getAttribute && t.getAttribute('role') === 'button' && t.dataset.act) { e.preventDefault(); ACT[t.dataset.act](t, e); return; }
  if (e.key === 'Escape') { if ($('#modal').classList.contains('open')) closeModal(); else if (U.sheet) ACT.sheetclose(); else $('#results').classList.remove('open'); return; }
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable || e.ctrlKey || e.metaKey || e.altKey || $('#modal').classList.contains('open')) return;
  if (e.key === 'n') { e.preventDefault(); openEvent(null, { date: U.sel }); }
  else if (e.key === 't') ACT.today();
  else if (e.key === 'ArrowLeft') shift(-1);
  else if (e.key === 'ArrowRight') shift(1);
  else if (e.key === '/') { e.preventDefault(); $('#search').focus(); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.set) {
    const k = el.dataset.set; let v = el.type === 'checkbox' ? el.checked : el.value;
    if (k === 'weekStart') v = +v;
    S.settings[k] = v; T.save();
    if (k === 'theme') applyTheme();
    A.renderAll();
    schedSync();
    if (k === 'notifyVakit' && v && !A.native && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().then(() => openSettings()).catch(() => { /* sessiz */ });
    return;
  }
  if (el.dataset.acyear) { openAcademic(el.value); return; }
  if (el.dataset.al) {
    const k = el.dataset.al; let v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.dataset.pct) v = Math.max(0.2, Math.min(1, +v / 100)); else if (el.dataset.num) v = +v;
    S.settings.alarm[k] = v; T.save(); schedSync();
    if (k === 'volume') Snd.play(S.settings.alarm.vakitSound, v, 0);
    return;
  }
  if (el.dataset.calname) { const c = S.calendars.find(x => x.id === el.dataset.calname); if (c && el.value.trim()) { c.name = el.value.trim(); T.save(); A.renderAll(); } return; }
  if (el.dataset.calvis) { const c = S.calendars.find(x => x.id === el.dataset.calvis); if (c) { c.visible = el.checked; T.save(); A.renderAll(); } return; }
  if (el.id === 'ev-all') { document.querySelectorAll('#modal .ev-t').forEach(x => { x.hidden = el.checked; }); document.querySelectorAll('#modal .ev-d').forEach(x => { x.hidden = !el.checked; }); return; }
  if (el.id === 'ev-sd' || el.id === 'ev-st') {
    const sd = val('ev-sd'), ed = val('ev-ed'), st = val('ev-st') || '09:00', et = val('ev-et') || '10:00';
    if (!ed || ed < sd || (ed === sd && toMin(et) <= toMin(st))) { $('#ev-ed').value = sd; $('#ev-et').value = fromMin(Math.min(toMin(st) + 60, 1439)); }
    return;
  }
  if (el.id === 'xl') { importFiles([...el.files]); el.value = ''; return; }
  if (el.id === 'bk') {
    const f = el.files[0]; el.value = '';
    if (f) f.text().then(tx => { T.importJSON(tx); applyTheme(); U.listId = S.lists[0] && S.lists[0].id; A.renderAll(); if ($('#modal').classList.contains('open')) openSettings(); toast('Yedek yüklendi.'); }).catch(err => toast(esc(err.message || 'Yedek okunamadı.'), 6000));
  }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'qa') {
    const q = T.parseQuick(el.value, parseYmd(U.sel)), pv = $('#qprev');
    if (!q || !el.value.trim()) { pv.textContent = ''; return; }
    const d = parseYmd(q.date), rep = { daily: ' · her gün', weekly: ' · her hafta', monthly: ' · her ay', yearly: ' · her yıl' }[q.repeat] || '';
    pv.textContent = `Enter ile ekle: ${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} · ${q.allDay ? 'tüm gün' : q.start + '–' + q.end} · ${q.title}${rep}`;
  } else if (el.id === 'search') {
    const r = T.search(el.value), box = $('#results');
    if (!el.value.trim()) { box.classList.remove('open'); return; }
    box.innerHTML = r.length ? r.map(x => `<button data-act="sr" data-type="${x.type}" data-id="${x.id}" data-d="${x.date || ''}">${esc(x.title)}<small>${x.date ? A.fmtDMY(x.date) + ' · ' : ''}${esc(x.sub)}</small></button>`).join('') : '<button disabled>Sonuç yok</button>';
    box.classList.add('open');
  } else if (el.id === 'nt-body') { $('#nt-links').innerHTML = noteLinks(el.value); }
});
$('#qa').addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const q = T.parseQuick(e.target.value, parseYmd(U.sel));
  if (!q) return;
  S.events.push({ id: uid(), title: q.title, loc: '', calId: (S.calendars[0] || {}).id, allDay: q.allDay, start: q.date + 'T' + (q.allDay ? '00:00' : q.start), end: q.date + 'T' + (q.allDay ? '00:00' : q.end), repeat: q.repeat, alert: q.allDay ? null : 15, remind: q.allDay ? [{ d: 0, t: '08:00' }] : undefined, notes: '' });
  T.save(); e.target.value = ''; $('#qprev').textContent = ''; goDate(q.date); A.renderAll();
  toast('Eklendi: ' + esc(q.title) + ' (' + parseYmd(q.date).getDate() + ' ' + MONTHS[parseYmd(q.date).getMonth()] + (q.allDay ? '' : ', ' + q.start) + ')');
});
document.addEventListener('scroll', e => { if (e.target && e.target.id === 'tgs') U.scroll = e.target.scrollTop; }, true);
if (window.matchMedia) { const mq = matchMedia('(max-width:859px)'); const onMq = () => { U.sheet = null; A.renderAll(); }; if (mq.addEventListener) mq.addEventListener('change', onMq); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); schedSync(); if (!typing()) A.renderAll(); } });

/* ---------- Başlangıç ---------- */
function start(data) {
  if (data && data.cur) { U.view = data.view || U.view; U.cur = parseYmd(data.cur); U.sel = data.sel || U.sel; U.tab = data.tab || U.tab; U.sideTab = data.sideTab || U.sideTab; U.sheet = data.sheet || null; }
  applyTheme();
  A.today = ymd(new Date());
  A.renderAll();
  tick();
  setInterval(tick, 20000);
  document.addEventListener('pointerdown', () => Snd.unlock(), { once: true });
  schedSync();
  if (!A.native && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) { try { navigator.serviceWorker.register('sw.js').catch(() => { /* sessiz */ }); } catch (e) { /* sessiz */ } }
}
if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ view: U.view, cur: ymd(U.cur), sel: U.sel, tab: U.tab, sideTab: U.sideTab, sheet: U.sheet }));
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
})();
