/* Takvim - alarm sesleri. Hepsi kodla üretilir (telif sorunu yok); tarayıcıda ve APK için aynı tarif kullanılır. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TakvimSounds = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const SR = 22050;
  // Ad, açıklama, hangi kategori için önerilir
  const LIST = [
    { id: 'huzur', name: 'Huzur (yumuşak çan)', hint: 'sakin' },
    { id: 'ney', name: 'Ney (sakin üfleme)', hint: 'sakin' },
    { id: 'zil', name: 'Zil (ding-dong)', hint: 'toplantı' },
    { id: 'nota', name: 'Nota (kısa melodi)', hint: 'görev' }
  ];
  const TAU = Math.PI * 2;
  let seed = 12345;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };

  function bell(buf, t0, f, amp, decay, partials) {
    const i0 = Math.floor(t0 * SR);
    for (let i = i0; i < buf.length; i++) {
      const t = (i - i0) / SR;
      const env = Math.min(1, t / 0.006) * Math.exp(-t * decay);
      if (t > 0.05 && env < 0.0008) break;
      let s = 0;
      for (const [m, a, d] of partials) s += a * Math.sin(TAU * f * m * t) * Math.exp(-t * (d || 0));
      buf[i] += amp * env * s;
    }
  }
  function flute(buf, t0, dur, f, amp) {
    const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR);
    let lp = 0;
    for (let k = 0; k < n && i0 + k < buf.length; k++) {
      const t = k / SR;
      const att = Math.min(1, t / 0.22), rel = Math.min(1, (dur - t) / 0.45);
      const env = Math.max(0, Math.min(att, rel));
      const vib = 1 + 0.006 * Math.sin(TAU * 5.2 * t) * Math.min(1, t / 0.5);
      const ph = TAU * f * vib * t;
      lp += 0.08 * (rnd() - lp);                      // alçak geçiren nefes gürültüsü
      const s = Math.sin(ph) + 0.28 * Math.sin(2 * ph) + 0.1 * Math.sin(3 * ph) + 0.35 * lp;
      buf[i0 + k] += amp * env * s;
    }
  }
  function render(id, sr) {
    seed = 12345;
    const len = { huzur: 3.6, ney: 4.2, zil: 2.6, nota: 1.6 }[id];
    if (!len) return null;
    const buf = new Float32Array(Math.floor(len * SR));
    if (id === 'huzur') {
      const P = [[1, 1, 0], [2.01, 0.32, 1.5], [3.02, 0.12, 2.5], [4.15, 0.06, 4]];
      [[0, 440], [0.55, 554.37], [1.1, 659.25]].forEach(([t, f]) => bell(buf, t, f, 0.34, 1.5, P));
      bell(buf, 1.1, 220, 0.14, 1.2, [[1, 1, 0], [2, 0.2, 1]]);
    } else if (id === 'ney') {
      flute(buf, 0.0, 1.5, 392, 0.3);
      flute(buf, 1.45, 1.4, 440, 0.3);
      flute(buf, 2.8, 1.35, 587.33, 0.28);
    } else if (id === 'zil') {
      const P = [[1, 1, 0], [2.76, 0.4, 2], [5.4, 0.18, 4], [8.9, 0.07, 6]];
      [0, 1.1].forEach(t0 => { bell(buf, t0, 1318.5, 0.3, 3.2, P); bell(buf, t0 + 0.34, 1046.5, 0.3, 2.6, P); });
    } else if (id === 'nota') {
      const P = [[1, 1, 0], [2, 0.3, 6], [3, 0.12, 9], [4.2, 0.05, 12]];
      [[0, 523.25], [0.16, 659.25], [0.32, 783.99], [0.5, 1046.5]].forEach(([t, f]) => bell(buf, t, f, 0.3, 5, P));
    }
    // uç değerleri kırp
    let mx = 0; for (let i = 0; i < buf.length; i++) mx = Math.max(mx, Math.abs(buf[i]));
    const g = mx > 0 ? 0.8 / mx : 1;
    for (let i = 0; i < buf.length; i++) buf[i] *= g;
    if (sr && sr !== SR) {                              // basit doğrusal yeniden örnekleme
      const n = Math.floor(buf.length * sr / SR), out = new Float32Array(n);
      for (let i = 0; i < n; i++) { const p = i * SR / sr, a = Math.floor(p), f = p - a; out[i] = buf[a] * (1 - f) + (buf[a + 1] || 0) * f; }
      return out;
    }
    return buf;
  }
  function wav(id) {                                    // 16 bit mono WAV (Node için)
    const f = render(id), n = f.length, b = Buffer.alloc(44 + n * 2);
    b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12);
    b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28);
    b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(f[i] * 32767))), 44 + i * 2);
    return b;
  }

  /* ---- Tarayıcıda çalma ---- */
  let ctx = null, cur = null, loopTimer = null;
  const cache = {};
  function ac() {
    if (!ctx) { const C = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext); if (!C) return null; try { ctx = new C(); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume().catch(() => { /* sessiz */ });
    return ctx;
  }
  function once(id, vol) {
    const c = ac(); if (!c) return 0;
    if (!cache[id]) { const f = render(id, c.sampleRate); if (!f) return 0; const ab = c.createBuffer(1, f.length, c.sampleRate); ab.copyToChannel(f, 0); cache[id] = ab; }
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = cache[id]; g.gain.value = Math.max(0, Math.min(1, vol == null ? 0.8 : vol));
    src.connect(g); g.connect(c.destination); src.start();
    cur = src;
    return cache[id].duration;
  }
  // loop: saniye cinsinden en fazla çalma süresi; 0 ise bir kez
  function play(id, vol, loopSec) {
    stop();
    const d = once(id, vol);
    if (!d || !loopSec) return;
    const end = Date.now() + loopSec * 1000;
    const again = () => { if (Date.now() + d * 1000 > end) { loopTimer = null; return; } once(id, vol); loopTimer = setTimeout(again, (d + 1.2) * 1000); };
    loopTimer = setTimeout(again, (d + 1.2) * 1000);
  }
  function stop() { clearTimeout(loopTimer); loopTimer = null; try { if (cur) cur.stop(); } catch (e) { /* sessiz */ } cur = null; }
  function unlock() { ac(); }
  return { LIST, SR, render, wav, play, stop, unlock };
});
