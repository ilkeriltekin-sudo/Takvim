/* Takvim - APK köprüsü (Capacitor). Tarayıcıda hiçbir şey yapmaz.
   Uygulama kapalıyken bile çalması için önümüzdeki 7 günün alarmlarını telefona kurar. */
(function () {
'use strict';
const C = window.Capacitor;
const isNative = !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
A.native = isNative;
if (!isNative) return;
const LN = C.Plugins && C.Plugins.LocalNotifications;
if (!LN) { A.native = false; return; }
let busy = false, again = false, timer = null, chDone = false;

async function perm(ask) {
  let p = await LN.checkPermissions();
  if (p.display !== 'granted' && ask) p = await LN.requestPermissions();
  return p.display === 'granted';
}
async function channels() {
  if (chDone) return;
  for (const s of TakvimSounds.LIST) {
    await LN.createChannel({ id: 'al_' + s.id, name: 'Alarm: ' + s.name, description: 'Takvim alarm sesi', importance: 5, visibility: 1, sound: s.id + '.wav', vibration: true, lights: true });
  }
  chDone = true;
}
async function sync() {
  if (busy) { again = true; return; }
  busy = true;
  try {
    if (!(await perm(true))) return;
    await channels();
    const pend = await LN.getPending();
    if (pend.notifications && pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
    const now = Date.now(), list = T.alarms(new Date(now + 5000), new Date(now + 7 * 864e5)).slice(0, 400);
    if (!list.length) return;
    const notifications = list.map((a, i) => ({
      id: i + 1, title: a.title, body: a.body,
      schedule: { at: new Date(a.at), allowWhileIdle: true },
      channelId: 'al_' + (a.sound || 'huzur'), autoCancel: true,
      extra: { key: a.key }
    }));
    await LN.schedule({ notifications });
  } catch (e) { try { console.warn('alarm kurulamadı', e); } catch (x) { /* sessiz */ } }
  finally { busy = false; if (again) { again = false; setTimeout(sync, 800); } }
}
// Veri değiştikçe (kaydetme) alarmları kısa gecikmeyle yeniden kur
const origSave = T.save;
T.save = function () { origSave(); clearTimeout(timer); timer = setTimeout(sync, 2500); };
A.nativeSync = () => { clearTimeout(timer); timer = setTimeout(sync, 400); };
A.nativePerm = async () => { const ok = await perm(true); if (ok) A.nativeSync(); return ok; };
A.nativeExact = async () => {
  try {
    const r = await LN.checkExactNotificationSetting();
    if (r.exact_alarm === 'granted') A.toast('Tam zamanlı alarm izni zaten açık.');
    else await LN.changeExactNotificationSetting();
  } catch (e) { A.toast('Bu Android sürümünde ayrı bir izin gerekmiyor.'); }
};
})();
