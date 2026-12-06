// Alarm seslerini .wav olarak üretir (Android bildirim kanalları için).
// Kullanım: node tools/make_sounds.js <hedef-klasör>
const fs = require('fs'), path = require('path');
const S = require('../js/sounds.js');
const out = process.argv[2] || 'android-assets/raw';
fs.mkdirSync(out, { recursive: true });
for (const s of S.LIST) { fs.writeFileSync(path.join(out, s.id + '.wav'), S.wav(s.id)); console.log('yazıldı', s.id + '.wav'); }
