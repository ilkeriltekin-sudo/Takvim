# Takvim

Takvim, akademik takvim, yapılacaklar, alışveriş listesi ve notlar. Tek klasörlük, derleme gerektirmeyen bir PWA: telefonda uygulama gibi kurulur ve internetsiz çalışır.

## GitHub Pages ile yayınlama

1. GitHub'da boş bir depo oluştur (örneğin `takvim`).
2. Bu klasörün içindekileri depoya yükle (`index.html` deponun kök dizininde olmalı).
3. Depoda **Settings > Pages > Build and deployment > Source** bölümünden **GitHub Actions**'ı seç.
4. `main` dalına yükleme yapınca `.github/workflows/pages.yml` siteyi otomatik yayınlar.
5. Adres: `https://KULLANICI-ADIN.github.io/takvim/`

## Android'e kurma

1. Adresi Chrome'da aç.
2. Üç nokta menüsünden **Uygulamayı yükle** (veya **Ana ekrana ekle**) seç.
3. Ana ekranda "Takvim" simgesi çıkar. Tam ekran açılır, internetsiz de çalışır.

## Her yıl yapılacak güncelleme

Yılda yalnızca akademik takvim güncellenir. Uygulama gerektiğinde ana ekranda uyarı gösterir.

**Resmî tatiller ve dini günler:** 2026-2032 arası bayramlar, arefeler ve kandiller uygulamanın içinde hazır (`js/data.js`), Excel yüklemek gerekmez. 2027-2030 kandilleri Hicri takvim hesabıyla üretildi ve `~` ile işaretlidir; 2033 ve sonrası da `~` ile tahmin edilir.

**Akademik takvim (Temmuz-Ağustos)**
Selçuk Üniversitesi yeni takvimi her yıl Temmuz-Ağustos'ta yayımlar. Haziran dışındaki aylarda, geçerli akademik yılın takvimi girilmemişse uyarı çıkar.
1. Resmî takvim sayfasını aç: https://selcuk.edu.tr/birim/sayfa/5360/2026-2027-egitim-ogretim-yili-genel-akademik-takvimi-17940 (yeni yılın sayfası aynı yerden bulunur).
2. **Ayarlar > Akademik takvimi gir / güncelle** ile yılı seç, tarihleri yaz (13 satır, başlangıç ve bitiş), **Kaydet**.
3. Sınavlara 1 hafta önce 09:00, 1 gün önce 20:00 ve sınav sabahı 07:30'da alarm kurulur. Aynı yılı yeniden kaydetmek o yılın "Akademik" kayıtlarını yeniler.

İçine gömülü: Selçuk 2026-2027 genel (ön lisans / lisans) takvimi. Tıp, Diş Hekimliği, Hukuk, Veteriner, Hazırlık ve enstitülerin takvimi farklıdır; kendi takviminin tarihlerini aynı formdan girersin. Başka bir takvimden `.ics` dosyan varsa **Ayarlar > .ics yükle** ile de eklenir.

**Köprü günü** gibi idari izinleri **Ayarlar > Resmî tatil ekle** ile eklersin.

## APK (uygulama kapalıyken de alarm)

APK, aynı web uygulamasını Capacitor ile Android uygulamasına sarar. Önümüzdeki 7 günün alarmlarını telefona kurar ve uygulamayı her açışında yeniler. Derleme GitHub Actions'ta yapılır, bilgisayarına Android Studio kurman gerekmez.

1. Bu klasörü GitHub deposuna yükle (`package.json` ve `capacitor.config.json` kökte olmalı).
2. Depoda **Actions > APK derle > Run workflow** de. 5-10 dakika sürer.
3. Bittiğinde çalıştırmanın altındaki **Takvim-apk** dosyasını indir, içinden `Takvim.apk` çıkar. Telefona aktar ve aç (**Bilinmeyen kaynaklardan yüklemeye izin ver** gerekir).
   Kalıcı indirme bağlantısı istersen `v1` gibi bir etiket at: APK depodaki **Releases** bölümüne de eklenir, telefondan oradan indirirsin.
4. İlk açılışta **bildirim iznini** ver. Ayarlar'daki **Tam zamanlı alarm izni** düğmesiyle alarm iznini aç. Android Ayarlar > Uygulamalar > Takvim > Pil bölümünde **Kısıtlama yok** seç; yoksa bazı telefonlar alarmı geç çalar.
5. Ayarlar > **Test alarmı** ile ses ve pencereyi dene.

Notlar:
- APK debug imzalıdır; telefona doğrudan kurulur, Play Store için değildir. Web sürümü ile APK'nın verisi ayrıdır; geçerken **Yedek indir / Yedeği yükle** kullan.
- Alarm sesleri `tools/make_sounds.js` ile üretilir ve derlemede `res/raw` içine konur. Ses değişimi Android'de bildirim kanalına bağlıdır; ayardan seçtiğin ses sonraki kurulumdan itibaren geçerli olur.
- Derleme CI'da yapılır ve burada denenemedi: ilk çalıştırmada hata verirse Actions günlüğünü gönder, düzeltiriz.

## Özellikler

- Gün, Hafta, Ay ve 3 Aylık (duvar takvimi) görünümleri; hafta numaraları
- Katmanlar menüsü (takvimin üstünde sabit): Resmî tatil, Kandil ve dini gün, Akademik, Etkinlik, Görevler. Her katmanın rengi var, kutucuğa dokununca açılıp kapanır ve seçim hatırlanır. Aynı günde birden fazla katman varsa gün o kadar renge bölünür ve çakışma sayısı yazılır. Katmanı kapatmak yalnızca görünümü etkiler, alarmlar çalmaya devam eder
- Resmî tatiller (sabit tarihliler otomatik, bayramlar ve kandiller 2026-2032 arası uygulamada hazır, yarım gün arefeler)
- Etkinlikler: tekrar, hatırlatma, birden fazla renkli takvim, çok günlü etkinlik
- Akademik takvim (ayrı renkli "Akademik" takvimi, sınav hatırlatmaları) ve .ics içe aktarma
- Alarmlar: etkinlik, toplantı, görev ve akademik takvim. Her kategori için ayrı ses (Huzur, Ney, Zil, Nota; hepsi kodla üretilmiş, telif yok), ertele, çalma süresi, ses seviyesi, titreşim ve alarm penceresi
- Hızlı ekleme: `Yarın 15:00 Ali ile kahve`, `her hafta pazartesi 09:00 toplantı`, `12 Aralık doktor`
- Yapılacaklar, alışveriş listeleri (miktar, kategori, alınanlar), notlar (renk, sabitleme, tarihe bağlama)
- Koyu/açık tema, klavye kısayolları: `N` yeni etkinlik, `T` bugün, ok tuşları, `/` arama

## Bilmen gerekenler

- Veriler cihazın tarayıcısında saklanır; cihazlar arasında eşitlenmez. **Ayarlar > Yedek indir** ile yedek al, başka cihazda **Yedeği yükle** ile geri yükle.
- Web sürümünde (tarayıcı/PWA) alarmlar yalnızca uygulama açıkken çalar. Kapalıyken de çalması için aşağıdaki APK'yı kur.
- Gömülü verisi olmayan yıllarda bayram tarihleri Hicri takvim hesabıyla tahmin edilir ve `~` ile işaretlenir.

## Klasör yapısı

```
index.html            sayfa
css/app.css           görünüm
js/data.js            gömülü dini günler (2026-2032)
js/core.js            tarih, depolama, tatiller, alarmlar, hızlı ekleme
js/views.js           görünümler ve paneller
js/app.js             pencereler, ayarlar, olaylar, alarm penceresi
js/sounds.js          alarm sesleri (kodla üretilir)
js/native.js          APK köprüsü (yalnızca Android uygulamasında çalışır)
tools/                ses üretimi, Android hazırlık betikleri
package.json, capacitor.config.json   APK ayarları
.github/workflows/    pages.yml (web), apk.yml (APK)
vendor/               boş (eski Excel okuyucu kaldırıldı)
sw.js, manifest...    çevrimdışı çalışma ve kurulum
```
