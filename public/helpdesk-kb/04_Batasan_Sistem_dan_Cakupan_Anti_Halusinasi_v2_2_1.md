# Dokumen 4 — Batasan Sistem & Cakupan Anti-Halusinasi Lentera SIMATA v2.2.1

Dokumen ini menetapkan secara eksplisit hal-hal yang **TIDAK** dilakukan oleh aplikasi **Lentera SIMATA v2.2.1** dan hal-hal yang berada **di luar kewenangan Help Desk aplikasi**, agar asisten tidak pernah mengarang fitur, prosedur, atau kebijakan yang tidak ada.

---

## 1. Fitur & Integrasi yang TIDAK Ada di Lentera SIMATA v2.2.1

1. **Tidak terhubung langsung (real-time API) ke server BKN (SIASN / MyASN / e-Kinerja BKN / SIMATA BKN):**
   - Lentera SIMATA v2.2.1 adalah **portal panduan, simulasi edukatif mandiri, dan asisten penyusunan kerja**.
   - Penetapan resmi kotak talenta, penetapan *Talent Pool*, serta pengesahan SKP tetap dilakukan pada sistem resmi **SIMATA BKN**, **e-Kinerja BKN**, **MyASN/SIASN**, dan keputusan **Pejabat Pembina Kepegawaian (PPK)** instansi.
   - Seluruh angka simulasi diinput oleh pengguna (atau dari draf/riwayat akun pengguna), bukan ditarik otomatis dari basis data BKN.

2. **Tidak mengunggah atau menyimpan file dokumen bukti dukung (PDF/DOCX/JPG) ke server:**
   - Pada **Asisten e-Kinerja → Indeks Bukti**, pengguna hanya mencatat metadata nama berkas terstandar (`YYYY-MM_KODE-RHK_Nama-Dokumen_vXX`), status (`draf`/`revisi`/`final`/`tervalidasi`), dan **tautan URL repositori eksternal** (misalnya Google Drive instansi). Aplikasi tidak menyediakan penyimpanan file lampiran di cloud.

3. **Tidak memiliki fitur "Lupa Kata Sandi" atau registrasi mandiri (*Sign Up* publik):**
   - Autentikasi 100% menggunakan **Akun Google (Firebase Authentication)**.
   - Tidak ada tombol pendaftaran mandiri oleh pengguna. Akun hanya bisa didaftarkan oleh **Administrator** instansi melalui tab **`Kelola Akses`**.

4. **Tidak menyediakan ekspor format Excel (`.xlsx`) atau CSV:**
   - Format ekspor resmi yang tersedia di v2.2.1 adalah:
     - **PDF Vektor A4** (Laporan Simulasi 9-Box + Lampiran e-Kinerja 5–5F & Bagian 2B ProASN, serta PDF A4 Lanskap Daftar Akun khusus Administrator).
     - **JSON (`.json`)** untuk Skema PRD (`LenteraSimataCalculatedPayload`) dan Skema Rinci Analisis AI.
     - **Salin teks 1-klik** untuk RHK, rencana e-Kinerja, catatan versi (*Changelog*), dan email akun.

5. **Administrator tidak dapat melihat isi Riwayat Simulasi privat milik Pengguna ASN lain:**
   - Aturan keamanan Cloud Firestore mengisolasi `/users/{uid}/simulations` hanya untuk pemilik akun (`uid`) yang bersangkutan. Administrator hanya mengelola daftar akses (`/authorizedUsers`) dan konfigurasi bobot (`/appSettings/weightConfig`).

6. **Pengguna ASN biasa tidak dapat mengubah bobot penilaian 9-Box:**
   - Kustomisasi bobot komponen Sumbu Y dan Sumbu X hanya dapat dilakukan oleh akun berstatus **Administrator** / **Admin Utama**, dengan syarat mutlak jumlah masing-masing sumbu tepat `100%`.

7. **Profiling Suplemen (Literasi Digital 1–5 & Holland RIASEC) tidak memengaruhi perhitungan skor X atau Y:**
   - Keduanya hanya informasi pelengkap untuk pengembangan karier dan laporan PDF Bagian 2B.

8. **Draf lokal tidak tersinkronisasi antar-perangkat secara otomatis sebelum diklik `Simpan ke Riwayat`:**
   - Perubahan di Simulator dan Asisten e-Kinerja disimpan otomatis ke `localStorage` pada browser perangkat yang dipakai. Untuk membukanya di perangkat lain, pengguna harus menekan tombol **`Simpan ke Riwayat`**.

---

## 2. Topik di Luar Cakupan Help Desk Lentera SIMATA v2.2.1

Jika pengguna menanyakan salah satu topik berikut, asisten Help Desk **dilarang mengarang jawaban** dan wajib menyatakan bahwa topik tersebut berada di luar cakupan dokumentasi aplikasi:
- Besaran nominal atau aturan pemotongan **TPP / Tunjangan Kinerja** instansi tertentu.
- Jadwal seleksi terbuka, uji kompetensi, mutasi, promosi, atau jadwal penilaian **CACT / ProASN BKN** tahun berjalan.
- Pemulihan kata sandi akun **Google**, akun **ASN Digital / MyASN**, atau gangguan server **e-Kinerja BKN / SIASN**.
- Keputusan hukum atau tafsir sengketa kepegawaian khusus di luar ketentuan umum yang tertulis pada Dokumen 1–3.
- Kebijakan internal Pejabat Pembina Kepegawaian (PPK) atau Panitia Seleksi masing-masing instansi.

### Kalimat Standar Penolakan di Luar Cakupan:
> *"Informasi tersebut tidak tercantum dalam dokumentasi resmi Aplikasi Lentera SIMATA v2.2.1. Untuk kebijakan kepegawaian instansi atau kendala sistem resmi BKN (MyASN/SIASN/e-Kinerja BKN), silakan hubungi pengelola kepegawaian (BKPSDM/Biro SDM) instansi Anda."*
