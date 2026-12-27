# Lentera SIMATA v2.2.1 (Full-Stack Edition)

Portal Panduan, Simulator 9-Box Manajemen Talenta ASN (Kepka BKN No. 411/2025), Asisten e-Kinerja 3 Fase, dan Panel Administrator berbasis **Express REST API + SQLite (`node:sqlite`) + Autentikasi Mandiri (JWT Cookie + scrypt)**.

## Arsitektur Full-Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, jsPDF (Laporan Vektor A4)
- **Backend API (`server/`):** Express 4 + TypeScript
  - **Autentikasi Mandiri (`/api/auth/*`):** Registrasi & Login via **Email atau NIP** + Kata Sandi (`scrypt` + salt acak), sesi aman `HttpOnly` JWT Cookie dengan pencabutan sesi instan di database (`sessions` table), dan Ubah Kata Sandi.
  - **Simulasi & Draf (`/api/simulations/*`, `/api/drafts`):** Penyimpanan privat riwayat simulasi 9-Box, checklist MyASN, serta sinkronisasi otomatis draf Simulator & Asisten e-Kinerja per akun.
  - **Panel Administrator (`/api/admin/*`, `/api/settings/weights`):** Pendaftaran akun satuan & massal (hingga 20 akun), aktivasi/penonaktifan akses, ubah peran (`Administrator` / `Pengguna ASN`), reset sandi, proteksi permanen Admin Utama, dan kustomisasi Bobot Visual SIMATA (validasi mutlak 100% Sumbu Y & 100% Sumbu X).
  - **Asisten Analisis AI (`/api/talent-assistant`):** Endpoint terautentikasi & rate-limited ke Gemini API (opsional, aktif bila `GEMINI_API_KEY` diisi).
- **Database (Dual-Mode):**
  - **Produksi Cloud / Vercel:** PostgreSQL (**Supabase** atau **Neon Postgres**) melalui `pg.Pool` + `attachDatabasePool` (`@vercel/functions`) — aktif otomatis saat `DATABASE_URL` / `POSTGRES_URL` / `DATABASE_URL_POOLED` disetel (skema tabel dibuat otomatis saat cold start, tersedia juga di `supabase/schema.sql`).
  - **Pengembangan Lokal / Docker VPS:** SQLite (`data/lentera-simata.db`) menggunakan modul standar `node:sqlite` (aktif otomatis bila `DATABASE_URL` kosong).

## Menjalankan Secara Lokal

**Prasyarat:** Node.js v22.5+ (direkomendasikan v24/v26).

1. Instal dependensi:
   ```bash
   npm install
   ```
2. Salin konfigurasi lingkungan dari `.env.example` ke `.env`:
   ```bash
   cp .env.example .env
   ```
3. Jalankan aplikasi dalam mode pengembangan (Backend API + Frontend Vite terpadu pada port `3000`):
   ```bash
   npm run dev
   ```
4. Buka di browser: `http://localhost:3000`

### Akun Admin Utama Bawaan (Seed Otomatis)

Saat server dijalankan pertama kali, akun Admin Utama dibuat otomatis sesuai `.env` (default bila belum diubah):
- **Email:** `agunggem64@gmail.com`
- **Kata Sandi:** `AdminSimata2026!`

> **Penting:** Segera ubah kata sandi Admin Utama melalui tombol ikon kunci di bilah atas atau melalui variabel `ADMIN_PASSWORD` di `.env` sebelum deployment produksi.

## Build Produksi & Pengujian

- **Type-check:** `npm run lint`
- **Pengujian Unit & Integrasi Full-Stack:** `npm test`
- **Build Produksi (Frontend + Bundle Server `dist/server.mjs`):** `npm run build`
- **Jalankan Mode Produksi:**
  ```bash
  NODE_ENV=production npm start
  ```

## Deployment via GitHub + Vercel + PostgreSQL (Supabase / Neon)

Proyek ini sudah dikonfigurasi untuk deployment otomatis di **Vercel** melalui `vercel.json` dan `api/index.ts`.

1. **Siapkan Database PostgreSQL (pilih salah satu):**
   - **Supabase:** Buat proyek di [supabase.com](https://supabase.com) → buka **Connect / Database Settings** → salin **Connection String (Transaction / Session Pooler)** sebagai `DATABASE_URL` (atau hubungkan langsung dari **Vercel Marketplace → Supabase**).
   - **Neon Postgres:** Di dashboard Vercel → tab **Storage / Integrations** → tambahkan **Neon** (otomatis menyuntikkan `DATABASE_URL` & `POSTGRES_URL`).
   - *(Opsional)* Skema tabel akan dibuat otomatis oleh server saat pertama kali diakses, atau Anda bisa meninjau/menjalankan `supabase/schema.sql` secara manual.
2. **Push kode ke GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Lentera SIMATA v2.2.1 Full-Stack (Vercel + Postgres)"
   git branch -M main
   git remote add origin https://github.com/<username>/<repo>.git
   git push -u origin main
   ```
3. **Import ke Vercel:**
   - Buka [vercel.com/new](https://vercel.com/new) → pilih repository GitHub Anda.
   - Tambahkan **Environment Variables** pada Project Settings:
     - `DATABASE_URL` *(atau otomatis dari integrasi Neon/Supabase)*
     - `JWT_SECRET` *(string acak panjang, minimal 32 karakter)*
     - `ADMIN_EMAIL` & `ADMIN_PASSWORD` *(kredensial Admin Utama)*
     - `ALLOW_SELF_REGISTRATION` (`true` atau `false`)
     - `GEMINI_API_KEY` *(opsional, untuk Asisten AI)*
   - Klik **Deploy**. Setiap `git push` ke branch `main` akan otomatis ter-deploy ulang!

## Deployment dengan Docker

Proyek ini menyediakan `Dockerfile` multi-stage berbasis `node:24-alpine` (non-root user `node` + healthcheck `/api/health`) serta `docker-compose.yml` dengan volume persisten `simata_data` untuk database SQLite.

1. Siapkan berkas `.env` dari `.env.example` dan ubah minimal `JWT_SECRET` serta `ADMIN_PASSWORD`.
   - Jika dijalankan di balik reverse proxy HTTPS (Nginx/Caddy/Cloudflare), setel `COOKIE_SECURE="true"`.
2. Build dan jalankan kontainer di latar belakang:
   ```bash
   docker compose up -d --build
   ```
3. Cek status health & log server:
   ```bash
   docker compose ps
   docker compose logs -f lentera-simata
   ```
4. **Backup database SQLite dari volume Docker:**
   ```bash
   docker compose exec lentera-simata node -e "const fs=require('fs'); fs.copyFileSync('/app/data/lentera-simata.db','/app/data/backup.db')"
   docker cp lentera-simata:/app/data/backup.db ./backup-lentera-simata.db
   ```
5. **Update aplikasi tanpa kehilangan data:**
   ```bash
   docker compose up -d --build
   ```
   *(Volume `simata_data` tetap menyimpan seluruh akun, simulasi, dan pengaturan bobot Anda.)*
