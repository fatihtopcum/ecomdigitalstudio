# Yayınlama: GitHub → Plesk (statik site)

Site tamamen statiktir. Sunucuda Node.js, paket kurulumu veya derleme **çalışmaz**.

```
main'e push → GitHub Actions: kontrol + build → dist/ içeriği `deploy` dalına
           → GitHub webhook → Plesk Git `deploy` dalını /httpdocs'a çeker
```

İletişim formu `contact.php` ile çalışır (Plesk'te PHP); mail, sunucunun kendi mail servisiyle
`support@ecomdigitalstudio.com` adresine gider. Kodda şifre yoktur.

## Bir kerelik kurulum (Plesk)

1. **Node.js'yi kapat:** Web Siteleri → ecomdigitalstudio.com → Node.js → *Node.js'yi devre dışı bırak*.
2. **httpdocs'u temizle:** Dosya Yöneticisi → `httpdocs` içindeki eski dosyaları sil
   (Node denemesinden kalan kaynak kodu, `node_modules` vb.).
3. **Barındırma ayarları:** belge kökü `httpdocs`, **PHP desteği açık** (8.x).
4. **Git:** Web Siteleri → ecomdigitalstudio.com → **Git**
   - Depo: `git@github.com:fatihtopcum/ecomdigitalstudio.git` (deploy key zaten ekli)
   - Şube: **`deploy`**
   - Dağıtım modu: **Otomatik**, dağıtım yolu: `/httpdocs`
   - Ek dağıtım eylemleri: boş
5. **Webhook:** Plesk Git ekranındaki *Web kancası URL'si*ni kopyala → GitHub → depo →
   Settings → Webhooks → Add webhook: Payload URL = o adres, Content type =
   `application/json`, "Just the push event", Add. (Plesk sertifikası kendinden imzalıysa
   "Disable SSL verification" seçilmeli.)
6. **Mail:** Plesk → Mail → `support@ecomdigitalstudio.com` kutusunun var olduğundan emin ol.

## Günlük kullanım

Değişiklik → commit → `git push`. 1–3 dakika içinde site güncellenir.
Elle: GitHub → Actions → "Build & Publish" → Run workflow; Plesk Git → "Şimdi dağıt".

## Sorun giderme

- **Site güncellenmiyor:** GitHub → Actions'ta son çalışma yeşil mi? GitHub → Settings →
  Webhooks → son teslimat 200 mü? Plesk Git → "Şimdi dağıt".
- **Actions "Permission denied" (deploy dalına push):** GitHub → Settings → Actions →
  General → Workflow permissions → *Read and write permissions* → Save.
- **Form hata veriyor:** Plesk → Logs'ta `contact.php` satırları; PHP açık mı, mail servisi
  çalışıyor mu kontrol et.
