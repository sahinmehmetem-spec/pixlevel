# Pixlevel

Oyun ekranını seviye raporuna çeviren, mobil öncelikli web uygulaması. Arayüz tek bir statik sayfa, analiz ve yapılandırma iki küçük sunucusuz fonksiyon, hesap ve veri Supabase'de.

```
public/index.html          arayüz (tüm Türkçe metinler burada)
public/manifest.webmanifest, icon-*.png   ana ekrana ekleme
api/analyze.js             görseli Anthropic API'ye iletir, günlük sınırı uygular
api/config.js              tarayıcıya herkese açık Supabase değerlerini verir
api/delete-account.js      kullanıcının kendi hesabını ve tüm verilerini siler
supabase/schema.sql        reports ve usage tabloları, güvenlik kuralları
vercel.json                yayın ayarı
```

## Kurulum

### 1. Supabase
1. [supabase.com](https://supabase.com) üzerinde yeni bir proje aç.
2. **SQL Editor**'e `supabase/schema.sql` içeriğini yapıştırıp çalıştır.
3. **Project Settings > API** sayfasından şunları not al: Project URL, `anon` anahtarı, `service_role` anahtarı. `service_role` anahtarı gizlidir; yalnızca Vercel ortam değişkenine konur, koda ya da tarayıcıya asla yazılmaz.

### 2. Giriş ayarları (Supabase > Authentication)
- **Providers > Email**: açık. **Confirm email** açıksa kayıttan sonra kullanıcıya onay e-postası gider; uygulama bunu "Onay bağlantısını e-postana gönderdik" mesajıyla gösterir. Kapatırsan kayıt olan hemen girer.
- **URL Configuration**: *Site URL* olarak yayın adresini (örn. `https://pixlevel.vercel.app`) gir. *Redirect URLs* listesine aynı adresi ekle.
- **Providers > Google**:
  1. [Google Cloud Console](https://console.cloud.google.com) > APIs & Services > Credentials > **OAuth client ID** (türü: Web application) oluştur.
  2. *Authorized redirect URIs* alanına Supabase'in Google sayfasında gösterdiği **Callback URL**'i yapıştır (`https://<proje>.supabase.co/auth/v1/callback`).
  3. Verilen Client ID ve Client Secret'ı Supabase'deki Google ayarına gir ve etkinleştir.
  4. OAuth onay ekranını (consent screen) doldur; yayına almadan önce "Production" durumuna geçir.

### 3. Anthropic
[console.anthropic.com](https://console.anthropic.com) üzerinden bir API anahtarı al. Harcama sınırı belirlemeni öneririm.

### 4. Vercel
1. Bu klasörü bir Git deposuna koy, Vercel'de **Add New > Project** ile içe aktar. (Ya da klasörde `npx vercel` çalıştır.)
2. **Settings > Environment Variables** bölümüne ekle:

| Değişken | Değer |
|---|---|
| `ANTHROPIC_API_KEY` | Anthropic anahtarın |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_ANON_KEY` | `anon` anahtarı |
| `SUPABASE_SERVICE_KEY` | `service_role` anahtarı |
| `DAILY_LIMIT_ANON` | (isteğe bağlı, varsayılan 5) girişsiz kullanıcı başına günlük analiz |
| `DAILY_LIMIT_USER` | (isteğe bağlı, varsayılan 30) hesap başına günlük analiz |
| `ANTHROPIC_MODEL` | (isteğe bağlı, varsayılan `claude-sonnet-5-5`) |
| `IP_SALT` | (isteğe bağlı) IP sayacı için rastgele bir metin |

3. Yayına al, adresi Supabase'deki *Site URL*'ye yaz, telefonda aç ve "Ana ekrana ekle" ile dene.

Yerelde denemek için: `npx vercel dev` (ortam değişkenlerini `.env.local` dosyasına yaz).

## Bilmen gerekenler

- **Günlük sınır** `bump_usage` fonksiyonuyla Supabase'de sayılır. `SUPABASE_SERVICE_KEY` tanımlı değilse sınır uygulanmaz ve günlüğe uyarı yazılır; yayında mutlaka tanımla, yoksa maliyet kontrolsüz artar. Sayaç kurulumu eksikse analiz `Bir sorun oldu.` hatası verir (bilerek: maliyeti korur).
- **Girişsiz analiz açık**, çünkü önizleme akışı kayıttan önce analiz gerektirir. Kötüye kullanımı IP başına sınır azaltır, ama tamamen engellemez. Gerekirse Vercel'in bot/rate-limit korumasını ekle.
- **Süre**: `vercel.json` analiz fonksiyonuna 30 sn tanır. Planın daha kısa süreye izin veriyorsa bu değer düşer.
- **Supabase tarayıcı kütüphanesi** `esm.sh` üzerinden yüklenir (`public/index.html`, `boot` fonksiyonu). Kararlı sürüm istersen adreste `@2` yerine bir sürüm numarası sabitle.
- **Veri**: raporlar `reports` tablosunda, satır düzeyinde güvenlikle yalnızca sahibine açıktır. Her raporla birlikte 480 px'lik küçük önizleme saklanır; yüklenen tam görsel sunucuda **saklanmaz**, yalnızca analiz için modele gönderilir.
- **KVKK / gizlilik**: Uygulamada bir "Gizlilik" ekranı (aydınlatma metni) ve silme düğmeleri var: girişli kullanıcı hesabını ve tüm raporlarını kalıcı siler (`api/delete-account.js`), girişsiz kullanıcı cihazdaki verilerini siler. **Yayından önce** `public/index.html` içindeki `LEGAL` sabitine veri sorumlusu adını ve iletişim e-postanı yaz. Metin genel bir şablondur; bir avukata ya da KVKK uzmanına okutmanı öneririm (özellikle yurt dışına aktarım ve açık rıza bölümleri).
- **Paylaş** düğmesi destekleyen telefonlarda sistem paylaşım menüsünü, diğerlerinde PNG indirmeyi kullanır.
