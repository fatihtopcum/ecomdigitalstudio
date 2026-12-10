# Yayınlama: GitHub → Plesk (otomatik)

İki yol var. **Önerilen: A (Plesk Git).** B, Plesk Git kullanılamazsa yedek yoldur.

## A. Plesk Git ile dağıtım (önerilen)

Plesk → ecomdigitalstudio.com → **Node.js → Bir Node.js uygulaması dağıtın**:

1. **Kaynak:** Git deposu
   - Depo URL'si: `git@github.com:fatihtopcum/ecomdigitalstudio.git`
   - Şube: `main`, Uygulama kökü: `/httpdocs`
   - Plesk'in gösterdiği SSH public key'i GitHub → depo → **Settings → Deploy keys**'e
     ekle (yazma izni kapalı).
2. **Hazırlık:** paket yöneticisi `npm`, kurulum `npm install`, build `npm run build`.
3. **Yapılandırma:** Node 22.x (22.23.4+) veya 24.x, başlangıç dosyası `dist/server/entry.mjs`,
   belge kökü `/httpdocs/dist/client`, ortam değişkenleri aşağıdaki tablodan.
4. **Otomatik deploy:** Plesk'in Git ayarlarındaki **webhook URL**'sini GitHub → depo →
   **Settings → Webhooks** bölümüne ekle (Content type: `application/json`, sadece push).
   Böylece her push'ta Plesk kodu çeker, kurar, derler ve uygulamayı yeniden başlatır.

Bu yolda GitHub Actions yalnızca kontrol + build yapar (FTP secret'ları girilmediği için
yükleme adımı atlanır).

## B. GitHub Actions + FTP (yedek yol)

`main` dalına her push'ta GitHub Actions siteyi derler, kontrolleri çalıştırır ve FTP ile
Plesk'teki Node.js uygulamasına yükler. Son olarak `tmp/restart.txt` dosyasını günceller;
Plesk (Passenger) bunu görünce uygulamayı yeniden başlatır.

Sayfalar statik HTML'dir; yalnızca `/api/contact` (iletişim formu) ve `/api/newsletter`
Node'da çalışır ve e-postayı SMTP ile gönderir.

## Bir kerelik kurulum

### 1. Plesk: Node.js uygulaması

Plesk → ecomdigitalstudio.com → **Node.js**:

| Alan | Değer |
|---|---|
| Node.js sürümü | **22.x** (22.23.4 veya üzeri) ya da 24.x |
| Package manager | npm |
| Document root | `/httpdocs/dist/client` |
| Application root | `/httpdocs` |
| Application mode | production |
| Application startup file | `dist/server/entry.mjs` |

**Custom environment variables** bölümüne ekle (değerleri sadece burada gir):

| Değişken | Değer |
|---|---|
| `SITE_URL` | `https://ecomdigitalstudio.com` |
| `SMTP_HOST` | `mail.ecomdigitalstudio.com` (Plesk mail sunucusu) |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | `support@ecomdigitalstudio.com` |
| `SMTP_PASS` | *(mail şifresi)* |
| `CONTACT_TO` | `support@ecomdigitalstudio.com` |
| `CONTACT_FROM` | `Ecom Digital Studio <support@ecomdigitalstudio.com>` |
| `NEWSLETTER_SECRET` | uzun rastgele bir metin |
| `NEWSLETTER_FILE` | `/var/www/vhosts/ecomdigitalstudio.com/private/subscribers.csv` (web'den erişilemeyen bir yol) |

Ardından **Enable Node.js**. İlk deploy bittikten sonra **NPM install** düğmesine bas
(sunucuya bağımlılıkları kurar) ve **Restart App**.

> `package.json` bağımlılıkları değiştiğinde **NPM install**'a tekrar basmak gerekir. Diğer tüm
> değişiklikler (içerik, tasarım, kod) push ile otomatik gelir.

### 2. Plesk: FTP hesabı

Plesk → ecomdigitalstudio.com → **FTP Access** → bir FTP hesabı oluştur (kök dizin: domainin
kökü, yani `httpdocs`'u içeren klasör). Bilgileri bir sonraki adımda GitHub'a gireceksin.

### 3. GitHub: depo ve secret'lar

1. GitHub'da **boş** bir depo oluştur (README eklemeden), ör. `ecomdigitalstudio.com`.
2. Depo → **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Değer |
|---|---|
| `FTP_HOST` | `ecomdigitalstudio.com` veya sunucu IP'si |
| `FTP_USER` | FTP kullanıcı adı |
| `FTP_PASS` | FTP şifresi |
| `FTP_PORT` | `21` (boş bırakılabilir) |
| `FTP_REMOTE_DIR` | `/httpdocs` (FTP hesabının kökünden uygulama klasörüne giden yol) |
| `PUBLIC_GA_MEASUREMENT_ID` | *(opsiyonel)* Google Analytics |
| `GOOGLE_SITE_VERIFICATION` | *(opsiyonel)* Search Console |

3. Yereldeki projeyi depoya bağla ve gönder:

```bash
git remote add origin https://github.com/<kullanici>/ecomdigitalstudio.com.git
git push -u origin main
```

Push'tan sonra GitHub → **Actions** sekmesinde "Deploy (Plesk FTP)" çalışır.

## Günlük kullanım

Değişiklik → commit → `git push`. Gerisi otomatik.
Elle tetiklemek için: Actions → "Deploy (Plesk FTP)" → **Run workflow**.

Kendi bilgisayarından yüklemek istersen: `.env.ftp.example` → `.env.ftp` olarak kopyala,
doldur, sonra `npx pnpm@10.28.2 build` ve `python scripts/ftp-deploy.py`.

## Bülten aboneleri

Onaylanan adresler `NEWSLETTER_FILE` dosyasına eklenir; her yeni abone için `CONTACT_TO`
adresine bilgi e-postası gider.

## Sorun giderme

- **Site 502/503 veriyor:** Plesk → Node.js → NPM install, ardından Restart App. Node sürümü
  22.23.4'ten eskiyse daha yenisini seç.
- **Form "unexpected error" veriyor:** SMTP değişkenleri eksik/yanlış. Plesk → Logs'ta
  `Contact form error` satırına bak.
- **Eski dosyalar:** Deploy yalnızca yükler, silmez. `dist/client/_astro` içinde eski dosyalar
  birikirse zararsızdır; istersen arada FTP'den o klasörü temizleyip Actions'ı yeniden çalıştır
  (yükleme durumunu sıfırlamak için Actions → Caches'ten `ftp-progress` önbelleğini sil).
