// APK'ya girecek web dosyalarını www/ klasörüne kopyalar (service worker ve manifest APK'da gerekmez).
const fs = require('fs'), path = require('path');
const out = 'www';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const f of ['index.html', 'css', 'js', 'vendor', 'icons']) fs.cpSync(f, path.join(out, f), { recursive: true });
console.log('www hazır');
