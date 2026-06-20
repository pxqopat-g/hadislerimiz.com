# Hadislerimiz.com

Hadis-i şerifler, Kuran, namaz vakitleri ve ilgili içerikler için Vite + React + TypeScript + Tailwind CSS tabanlı web uygulaması. Veri katmanı kendi hostinginizdeki **MySQL + PHP REST API** ile sağlanır.

## Mimari

- **Frontend:** `hadislerimiz.com` — Vite SPA (`npm run build` → `httpdocs/`)
- **API:** `api.hadislerimiz.com` — PHP REST API (`api/public/`)
- **Veritabanı:** MySQL

## Gereksinimler

### Frontend geliştirme
- Node.js (LTS)
- npm

### API / production
- PHP 8.1+
- MySQL 8+
- Composer
- Apache veya Nginx (mod_rewrite)

## Kurulum

### 1. Frontend

```bash
npm install
cp .env.example .env
# VITE_API_URL değerini düzenleyin
npm run dev
```

### 2. API

```bash
cd api
composer install
cp config/.env.example config/.env
# DB ve JWT ayarlarını düzenleyin
```

MySQL'de veritabanı oluşturup şemayı yükleyin:

```bash
mysql -u root -p hadislerimiz < api/database/schema.sql
```

### 3. İçerik taşıma (Supabase'den, tek seferlik)

Supabase env değişkenleriyle export:

```bash
# .env.local veya ortam değişkenleri: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
npm run export:supabase
php api/database/import_content.php
```

### 4. İlk admin

SSH ile:

```bash
php api/database/create_admin.php admin@example.com GucluSifre123!
```

Paylaşımlı hosting (web) ile: `api/config/.env` içine `SETUP_TOKEN=uzun-rastgele-deger` ekleyin, ardından tarayıcıda:

```
https://hadislerimiz.com/api/database/create_admin.php?token=TOKEN&email=admin@hadislerimiz.com&password=GucluSifre123!
```

(Kurulumdan sonra `SETUP_TOKEN` satırını `.env` dosyasından silin.)

## Ortam değişkenleri

### Frontend (`.env`)

| Değişken | Açıklama |
|----------|----------|
| `VITE_API_URL` | PHP API base URL (örn. `https://api.hadislerimiz.com`) |

### API (`api/config/.env`)

| Değişken | Açıklama |
|----------|----------|
| `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS` | MySQL bağlantısı |
| `JWT_SECRET` | JWT imza anahtarı (uzun rastgele string) |
| `CORS_ORIGIN` | Frontend origin (`https://hadislerimiz.com`) |
| `SMTP_*` | E-posta doğrulama ve şifre sıfırlama |

## Deployment

### API (`api.hadislerimiz.com`)
- Document root: `api/public/`
- `api/config/.env` web erişimine kapalı olmalı

### Frontend (`hadislerimiz.com`)
- `npm run build` çıktısını (`httpdocs/`) site köküne yükleyin
- `public/.htaccess` SPA routing için dahildir

## Komutlar

| Komut | Açıklama |
|-------|----------|
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Üretim derlemesi |
| `npm run export:supabase` | Supabase içerik export (migration) |
| `npm run lint` | ESLint |

## Proje yapısı

- `src/services/` — API istemci servisleri
- `src/lib/apiClient.ts` — HTTP + JWT wrapper
- `api/src/` — PHP controllers ve middleware
- `api/database/schema.sql` — MySQL şema
