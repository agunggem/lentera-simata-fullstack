# Dokumen 2 — Panduan Operasional UI Lentera SIMATA v2.2.1 (Pengguna ASN & Administrator)

Dokumen ini memetakan alur kerja aplikasi **sesuai nama tab, label, dan tombol aktual** yang tampil di layar **Lentera SIMATA v2.2.1**.

---

## 1. Gerbang Akses Terbatas & Autentikasi

1. Buka aplikasi **Lentera SIMATA**. Sebelum masuk, muncul halaman **Gerbang Akses Terbatas** bertajuk *"Masuk untuk Mengakses Portal Lentera SIMATA"*.
2. Klik tombol **`Masuk dengan Akun Google`**.
3. Pilih akun Google yang emailnya telah didaftarkan aktif oleh Administrator instansi.
4. Jika muncul layar status **Belum Terdaftar** atau **Dinonaktifkan**:
   - Klik **`Salin Email`** untuk menyalin alamat email Google Anda dan kirimkan ke Administrator instansi.
   - Setelah didaftarkan/diaktifkan, klik **`Cek Ulang Status Akses`**, atau klik **`Ganti Akun Google`** bila salah memilih akun.
5. Pada bagian bawah (footer) halaman Gerbang Akses maupun portal utama selalu tersedia tautan **`Meja Bantuan`** (membuka Help Desk resmi) dan **`v2.2.1 · Versi & Changelog`**.

---

## 2. Struktur Bilah Navigasi Utama

- **Pengguna ASN (4 Tab):**
  1. `Panduan 9-Box` *(di ponsel: `Panduan`)*
  2. `Simulator & Target` *(di ponsel: `Simulator`)*
  3. `Asisten e-Kinerja` *(di ponsel: `e-Kinerja`)*
  4. `Riwayat`
- **Administrator & Admin Utama (5 Tab):** keempat tab di atas ditambah:
  5. `Kelola Akses` *(di ponsel: `Akses`)*
- **Pojok Kanan Atas:**
  - Tombol **`Meja Bantuan`** (membuka pusat bantuan NotebookLM di tab baru).
  - Tombol **Akun & Keluar** (menampilkan nama depan akun, label `Admin` bagi Administrator, dan ikon keluar untuk *sign out*).

---

## 3. Tab 1 — `Panduan 9-Box`

- **Matriks 9-Box Interaktif:** Klik salah satu kotak (`Kotak 1` s.d. `Kotak 9`) untuk melihat definisi resmi, zona kebijakan (*Talent Pool*, *Pengembangan*, atau *Pembinaan*), rekomendasi tindak lanjut instansi, serta pelurusan miskonsepsi umum ASN.
- **Ringkasan Bobot Resmi:** Menampilkan komposisi Sumbu Y (60% + 40%) dan Sumbu X (40% + 25% + 20% + 15%).
- **Tombol Aksi:** Gunakan tombol **`Mulai Simulasi 9-Box`** untuk berpindah ke Wizard Langkah 1, atau pilih salah satu **Contoh Profil ASN** untuk langsung membuka hasil simulasi di Ruang Kerja.

---

## 4. Tab 2 — `Simulator & Target`

### A. Wizard 3-Langkah
1. **Langkah 1 — Profil & Kualifikasi ASN:**
   - Isi **Label Simulasi**, **Nama Pegawai** *(catatan: bagi Pengguna ASN biasa, nama pemilik profil dikunci sesuai nama terdaftar pada Administrator agar tidak dipalsukan di PDF)*, **Status ASN** (`PNS` / `PPPK`), **Kelompok Jabatan** (`JPT`, `Administrator`, `Pengawas`, `Fungsional`, `Pelaksana`), jenjang fungsional, **Tipe Instansi** (`Pusat` / `Daerah`), **Pendidikan Formal**, dan **Kesesuaian Bidang Ilmu**.
2. **Langkah 2 — Sumbu Y (Kinerja & Penguat):**
   - Pilih predikat **SKP / e-Kinerja** (atau buka konverter nilai kuantitatif `0–100`), **Penghargaan / Inovasi**, **Penugasan Tim Kerja Strategis**, dan **Umpan Balik 360° BerAKHLAK**.
3. **Langkah 3 — Sumbu X (Kompetensi, Potensi & Integritas):**
   - Pilih mode asesmen: **`Mode Nilai Resmi BKN`** (mendukung input skor potensi skala `0–100` atau konverter skala BKN `0–40`) atau **`Mode Estimasi Mandiri`** (4 rubrik kompetensi & 4 rubrik potensi dengan indikator *Confidence Score*).
   - Lengkapi **JP Diklat**, **Pengalaman Jabatan**, dan **Rekam Jejak Disiplin** (`Bersih`, `Ringan`, `Sedang`, `Berat`, atau `Sedang Menjalani`).

### B. Ruang Kerja Hasil, Modul v2.2.1 & Asisten AI (Langkah 4)
1. **Matriks 9-Box Langsung & Skenario Target (*What-If*):**
   - Aktifkan sakelar **Skenario Target (*What-If*)**, pilih kotak tujuan (`Kotak 1–9`) atau geser tuas perbaikan untuk melihat titik proyeksi emas, panah perpindahan, dan rekomendasi jalur tercepat.
   - Klik **`Terapkan ke Profil Utama`** jika ingin menjadikan skenario target sebagai profil dasar.
2. **Top 3 Quick Wins IDP (70:20:10) & Checklist MyASN:**
   - Tinjau 3 aksi prioritas dengan rasio dampak tertinggi dan centang 7 item pemutakhiran data MyASN/SIASN.
3. **Panel `Modul Spesifik SIMATA BKN · Lentera SIMATA v2.2.1`:**
   - **Toggle Mode Pemetaan:** Pilih **`Nilai Dasar (Baseline)`** (Kesesuaian = `100`) atau **`Pemetaan Spesifik`** (isi **Jabatan Target** & pilih status **`Sesuai Rumpun (100)`** / **`Tidak Serumpun (50)`**).
   - **Validasi Masa Berlaku 5 Tahun:** Isi **`Tahun Pemadanan SIASN`**, **Tahun Penghargaan**, dan **Tahun Hukuman Disiplin** untuk audit otomatis masa berlaku 5 tahun.
   - **Alert Anomali SIASN & Strategi Suksesi:** Menampilkan status *Talent Pool*, kategori strategi (`RETENSI_TALENTA` / `PENGEMBANGAN_TALENTA` / `NON_TALENT_POOL`), serta peringatan merah jika Pejabat Senior berada di Kotak 1.
   - **Profiling Suplemen ProASN:** Atur slider **4 Pilar Literasi Digital (skala `1.0 – 5.0`)** dan **6 Dimensi Holland RIASEC (`0–100`)** beserta grafik radar SVG dan kode Top-3.
4. **Panel `Asisten Analisis Manajemen Talenta · v2.2.1`:**
   - Klik salah satu dari **3 Kasus Pengujian Resmi** (*Kasus 1 Baseline*, *Kasus 2 What-If SKP*, *Kasus 3 Pemetaan Spesifik Arsiparis*) untuk langsung menguji perhitungan, atau ketik pertanyaan *What-If* lalu klik **`Tanya Asisten AI`**.
   - Pada kotak **Struktur Output Terstandar (JSON Schema v2.2.1)**, pilih tab **`Skema PRD (CalculatedPayload)`** atau **`Skema Rinci Analisis AI`**, lalu klik **`Salin JSON`** atau **`Unduh .json`**.
5. **Simpan & Ekspor:**
   - Klik **`Simpan ke Riwayat`** untuk menyimpan ke akun Cloud Firestore Anda.
   - Klik **`Pratinjau Cetak / PDF A4`** atau **`Unduh PDF A4`** untuk mencetak laporan lengkap.

---

## 5. Tab 3 — `Asisten e-Kinerja` (Siklus 3 Fase)

1. **Header Siklus:** Pilih tipe periode (**`Periodik`** Bulanan 1–14 / Triwulanan 1–4, atau **`Tahunan`**), tahun evaluasi, dan tanggal **Batas Pengisian (*Cutoff*)** untuk melihat hitung mundur otomatis.
2. **Sub-tab `1. Pra-Tindakan`:**
   - Centang kesiapan ASN Digital & Pejabat Penilai (tersedia templat salin laporan kendala jika Pejabat Penilai belum sesuai).
   - Susun **Cascading & Editor RHK** dengan tombol **Salin 1-Klik**, lalu cek hasil **`Audit 1-Baris RHK`** (mendeteksi kata kerja aktivitas seperti *"Mengumpulkan..."* dan memberi saran rumusan hasil).
3. **Sub-tab `2. Pelaksanaan`:**
   - Kelola **Pelacak Rencana Aksi & Milestone**, **Log Kinerja Harian** (penanda mode **FWA** dan nomor surat **SRIKANDI**), **Tabel Indeks Bukti** (format otomatis `YYYY-MM_KODE-RHK_Nama-Dokumen_vXX`, centang **Uji Tautan Pemeriksa**, otomatis mengecualikan `draf`/`revisi` dan mencegah hitung ganda saat tutup data), serta **Kartu Dialog & Pembinaan** (`coaching`/`mentoring`/`konseling`).
4. **Sub-tab `3. Pasca-Tindakan`:**
   - Pantau **Kalkulator Realisasi & Deviasi** (Rasio Capaian %, Deviasi Absolut, dan Deviasi Poin Persentase).
   - Pilih **Predikat Evaluasi Resmi** dan kelola **Pengajuan Keberatan / Sanggahan**:
     - Indikator menampilkan **`Jumlah Sanggahan: 0 / 1`**.
     - Setelah mencatat sanggahan lewat tombol **`Catat Pengajuan Sanggahan (1×)`**, formulir terkunci otomatis dan menampilkan peringatan resmi **PerBKN No. 2 Tahun 2026 Pasal 12**.
   - Centang **Sinkronisasi MyASN/SIASN** (Mutasi/KP, Angka Kredit JF, TPP).
   - Klik **`Terapkan ke Skor Sumbu Y 9-Box`** untuk langsung menyinkronkan predikat ke Simulator 9-Box, lalu klik **`Simpan ke Riwayat`**.

---

## 6. Tab 4 — `Riwayat` & Pratinjau Cetak / Ekspor PDF A4

- **Riwayat Privat:** Gunakan kotak pencarian dan filter zona (**`Semua`**, **`Kotak 7–9`**, **`Kotak 4–6`**, **`Kotak 1–3`**). Setiap baris menampilkan posisi kotak, skor X/Y, **Ringkasan e-Kinerja**, *Confidence Score*, dan progres MyASN. Klik **`Muat`**, **`PDF`**, atau ikon **Hapus**.
- **Pratinjau Cetak (`PrintPreviewModal`) & PDF A4:**
  - Di bilah atas pratinjau cetak tersedia pengalih **`Mode Pemetaan Ekspor Dokumen`** (`Nilai Dasar` vs `Pemetaan Spesifik`, dan `Serumpun 100` vs `Tidak Serumpun 50`) sebelum mengunduh.
  - Isi Laporan PDF A4 (`Laporan_SIMATA_9Box_<Nama>_<Tanggal>.pdf`):
    - Ringkasan Profil, Mode Pemetaan, Strategi Suksesi & Proyeksi *What-If*.
    - **Bagian 1:** Matriks 9-Box Vektor.
    - **Bagian 2:** Rincian Perhitungan Sumbu Y & Sumbu X.
    - **Bagian 2B:** Strategi Suksesi, Peringatan Anomali SIASN (bila aktif), 4 Pilar Literasi Digital (1–5) & Top-3 Holland RIASEC.
    - **Bagian 3 & 4:** Top 3 Quick Wins IDP (70:20:10) & Checklist MyASN.
    - **Bagian 5–5F:** Lampiran Operasional e-Kinerja (RHK, Bukti Dukung, Dialog, Indeks Bukti 5D, Rekap Realisasi & Deviasi 5E, dan Tindak Lanjut/Sinkronisasi SIASN 5F).

---

## 7. Tab 5 — `Kelola Akses` (Khusus Administrator)

Terdiri dari 2 sub-tab:
1. **Daftar Akun Terdaftar:**
   - **Tambah Akun Satuan:** Isi Email Google, Nama Pegawai, Unit Kerja, Peran (`Pengguna ASN` / `Administrator`), dan Catatan → klik **`Daftarkan Akun`**.
   - **Pendaftaran Massal (*Batch*):** Tempel hingga **20 baris** (format `email, nama, unit kerja`) untuk pendaftaran serentak.
   - **Manajemen Akun:** Cari, filter status (`Aktif`/`Nonaktif`), edit detail pegawai, ubah peran, aktifkan/nonaktifkan akses, atau hapus permanen. *(Akun Admin Utama dilindungi permanen dan tidak bisa dinonaktifkan, diturunkan perannya, atau dihapus).*
   - **Ekspor Daftar Akun:** Klik **`Unduh PDF Daftar Akun`** untuk mencetak rekap A4 Lanskap.
2. **`Setting Visual Bobot SIMATA (v2.2.1)`:**
   - Atur persentase 4 komponen Sumbu Y dan 7 komponen Sumbu X.
   - Pastikan total Sumbu Y = **`100%`** dan total Sumbu X = **`100%`**, lalu klik **`Simpan Konfigurasi Bobot`**, atau klik **`Reset Default BKN`** untuk kembali ke standar Kepka BKN No. 411/2025.
