#!/usr/bin/env python3
"""`npx cap add android` sonrası Android projesini hazırlar:
alarm sesleri (res/raw), bildirim küçük simgesi, uygulama simgesi, alarm izinleri.
Kullanım: python3 tools/android_patch.py <depo-kökü>"""
import os, re, subprocess, sys
from PIL import Image, ImageDraw

root = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
res = os.path.join(root, 'android/app/src/main/res')
man = os.path.join(root, 'android/app/src/main/AndroidManifest.xml')
assert os.path.isdir(res), 'android/ projesi yok: önce "npx cap add android" çalıştır.'

# 1) Alarm sesleri (kodla üretilir)
raw = os.path.join(res, 'raw')
subprocess.check_call(['node', os.path.join(root, 'tools/make_sounds.js'), raw])

# 2) Bildirim küçük simgesi: şeffaf zemin üzerinde beyaz takvim
S = 96
im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
d.rounded_rectangle((14, 20, 82, 84), 10, fill=(255, 255, 255, 255))
d.rectangle((14, 34, 82, 40), fill=(0, 0, 0, 0))
d.rounded_rectangle((28, 10, 36, 28), 4, fill=(255, 255, 255, 255))
d.rounded_rectangle((60, 10, 68, 28), 4, fill=(255, 255, 255, 255))
for (x, y) in [(26, 48), (44, 48), (62, 48), (26, 64), (44, 64)]:
    d.rounded_rectangle((x, y, x + 10, y + 10), 2, fill=(0, 0, 0, 0))
os.makedirs(os.path.join(res, 'drawable'), exist_ok=True)
im.save(os.path.join(res, 'drawable/ic_stat_takvim.png'))

# 3) Uygulama simgesi
ico = Image.open(os.path.join(root, 'icons/icon-512.png')).convert('RGBA')
mask = Image.open(os.path.join(root, 'icons/icon-maskable-512.png')).convert('RGBA')
for dens, a, f in [('mdpi', 48, 108), ('hdpi', 72, 162), ('xhdpi', 96, 216), ('xxhdpi', 144, 324), ('xxxhdpi', 192, 432)]:
    p = os.path.join(res, 'mipmap-' + dens)
    if not os.path.isdir(p): continue
    ico.resize((a, a), Image.LANCZOS).save(os.path.join(p, 'ic_launcher.png'))
    ico.resize((a, a), Image.LANCZOS).save(os.path.join(p, 'ic_launcher_round.png'))
    mask.resize((f, f), Image.LANCZOS).save(os.path.join(p, 'ic_launcher_foreground.png'))
bg = os.path.join(res, 'values/ic_launcher_background.xml')
if os.path.exists(bg):
    t = open(bg).read(); open(bg, 'w').write(re.sub(r'#[0-9A-Fa-f]{6}', '#0F3D36', t))

# 4) Alarm izinleri
t = open(man, encoding='utf-8').read()
need = ['android.permission.SCHEDULE_EXACT_ALARM', 'android.permission.USE_EXACT_ALARM', 'android.permission.VIBRATE', 'android.permission.POST_NOTIFICATIONS', 'android.permission.RECEIVE_BOOT_COMPLETED', 'android.permission.WAKE_LOCK']
add = ''.join('    <uses-permission android:name="%s" />\n' % n for n in need if n not in t)
if add:
    t = t.replace('</manifest>', add + '</manifest>')
    open(man, 'w', encoding='utf-8').write(t)
print('Android projesi hazırlandı.')
