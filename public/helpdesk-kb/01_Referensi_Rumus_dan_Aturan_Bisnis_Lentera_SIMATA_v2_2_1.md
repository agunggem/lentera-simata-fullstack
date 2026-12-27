# Dokumen 1 — Referensi Rumus & Aturan Bisnis Lentera SIMATA v2.2.1 (Single Source of Truth)

**Nama Aplikasi:** Lentera SIMATA (Portal Panduan, Simulasi 9-Box Manajemen Talenta ASN & Asisten Operasional e-Kinerja)  
**Versi:** v2.2.1 (14 Desember 2026)  
**Dasar Regulasi:** Kepka BKN No. 411 Tahun 2025 · PermenPANRB No. 3 Tahun 2020 · PermenPANRB No. 6 Tahun 2022 · PermenPANRB No. 20 Tahun 2025 · PerBKN No. 2 Tahun 2026 (Pasal 12) · PP No. 94 Tahun 2021 · SE BKN No. 18 Tahun 2024

---

## 1. Formula Pembobotan Matriks 9-Box SIMATA BKN (Standar Default)

Pemetaan 9-Box menggunakan 2 sumbu independen yang masing-masing berbobot total **100%** (kontribusi setara 50% Sumbu Y dan 50% Sumbu X dalam pemetaan dua dimensi):

### A. Sumbu Y — Kinerja (Total Bobot = 100%)
1. **Kinerja Utama — Evaluasi Kinerja Tahunan / SKP (Bobot Default: 60%):**
   - `Sangat Baik` = skor mentah **100** (kontribusi default **60** poin)
   - `Baik` = skor mentah **80** (kontribusi default **48** poin)
   - `Butuh Perbaikan` = skor mentah **60** (kontribusi default **36** poin)
   - `Kurang` = skor mentah **40** (kontribusi default **24** poin)
   - `Sangat Kurang` = skor mentah **20** (kontribusi default **12** poin)
   - *Konverter Nilai Kuantitatif SKP (0–100)* tersedia bagi pegawai yang menginput angka capaian periodik.
2. **Kinerja Penguat (Total Bobot Default: 40%):**
   - **Penghargaan / Inovasi (15%):**
     - Tingkat Internasional = **100**
     - Tingkat Nasional = **75**
     - Tingkat Regional / Lintas Instansi = **50**
     - Tingkat Instansional / Lokal = **25**
     - Tidak Ada = **0**
     - *Aturan Masa Berlaku:* Maksimal **5 tahun aktif** dari Tahun Pemadanan SIASN. Jika usia penghargaan `> 5 tahun`, skor efektif otomatis dinormalisasi menjadi **0**.
   - **Penugasan Tim Kerja Strategis (15%):**
     - Rentang skor `0–100`. Ketua Tim (termasuk Pejabat Struktural Eselon II–IV) memperoleh skor rujukan **75** (hingga 100 untuk peran strategis lintas instansi/nasional).
   - **Umpan Balik Kinerja 360° BerAKHLAK (10%):**
     - Rentang skor `0–100`.

### B. Sumbu X — Potensi & Kompetensi (Total Bobot = 100%)
1. **Kompetensi (Total Bobot Default: 40%):**
   - **Penilaian Kompetensi / Job Match SKJ (20%):** Skor resmi `0–100` (Mode Nilai Resmi BKN) atau hasil konversi 4 rubrik kompetensi skala 1–5 (Mode Estimasi Mandiri).
   - **Pengembangan Kompetensi / Diklat (10%):**
     - Target **9 kegiatan** dalam 3 tahun terakhir (`min(100, (jumlah_kegiatan / 9) × 100)`), atau berbasis JP Diklat tahunan dengan standar minimal **20 JP/tahun untuk PNS** dan **24 JP/tahun untuk PPPK**.
   - **Pengalaman Jabatan / Mutasi / Plt. / Plh. (10%):** Rentang skor `0–100`.
2. **Potensi (Bobot Default: 25%):**
   - Penilaian 8 Aspek Potensi ProASN / CACT BKN.
   - Konversi otomatis skala BKN `0–40` ke persentase Job Fit `0–100`: `Job Fit = (Total Skor CACT / 40) × 100%` (ekuivalen `skor_raw_40 × 2,5`).
   - Pada Mode Estimasi Mandiri, dihitung dari 4 rubrik potensi dengan tampilan *Confidence Score*.
3. **Kualifikasi (Total Bobot Default: 20%):**
   - **Tingkat Pendidikan Formal (10%):**
     - `S3` = **100**
     - `S2` = **90**
     - `S1 / D4` = **80**
     - `D3` = **70**
     - `SMA / SMK / D2` = **60**
   - **Kesesuaian Bidang Ilmu (10%):**
     - **Mode Nilai Dasar (*Baseline Assessment* — Rekomendasi Utama BKN):** Otomatis **100**.
     - **Mode Pemetaan Spesifik (*Target Role*):** `Sesuai Rumpun = 100`, `Tidak Sesuai Rumpun = 50` (menurunkan Sumbu X sebesar **5 poin** pada bobot standar 10%).
4. **Integritas & Moralitas — Rekam Jejak Disiplin PP No. 94 Tahun 2021 (Bobot Default: 15%):**
   - Tidak Pernah dijatuhi hukuman disiplin / sudah melewati masa aktif `> 5 tahun` (`bersih`) = **100**
   - Hukuman Disiplin Ringan dalam 5 tahun terakhir (`ringan`) = **75**
   - Hukuman Disiplin Sedang dalam 5 tahun terakhir (`sedang`) = **50**
   - Hukuman Disiplin Berat dalam 5 tahun terakhir (`berat`) = **25**
   - Sedang Menjalani Hukuman Disiplin aktif (`sedang_menjalani`) = **0**

---

## 2. Ambang Batas & Penomoran Resmi Matriks 3×3 SIMATA BKN

Klasifikasi kedua sumbu menggunakan ambang batas identik:
- **Rendah / Di Bawah Ekspektasi:** `< 60`
- **Menengah / Sesuai Ekspektasi:** `60` sampai `< 80` (`>= 60` dan `< 80`)
- **Tinggi / Di Atas Ekspektasi:** `>= 80`

Pemetaan koordinat `(Sumbu X, Sumbu Y)` ke nomor kotak:

| Sumbu Y (Kinerja) \ Sumbu X (Potensi & Kompetensi) | X `< 60` (Rendah) | X `60 – < 80` (Menengah) | X `>= 80` (Tinggi) |
|---|---|---|---|
| **Y `>= 80` (Di Atas Ekspektasi)** | **Kotak 6** | **Kotak 8** *(Talent Pool)* | **Kotak 9** *(Talent Pool)* |
| **Y `60 – < 80` (Sesuai Ekspektasi)** | **Kotak 3** | **Kotak 5** | **Kotak 7** *(Talent Pool)* |
| **Y `< 60` (Di Bawah Ekspektasi)** | **Kotak 1** | **Kotak 2** | **Kotak 4** |

### Kelompok Rencana Suksesi (*Talent Pool*) & Strategi Suksesi (F-05)
- **Kotak 9 (`RETENSI_TALENTA` — *Talent Pool*):** *Ready to Use* / Penempatan Langsung. Dapat dipertimbangkan untuk pengangkatan dalam jabatan strategis tanpa seleksi terbuka apabila sistem manajemen talenta instansi telah disetujui BKN.
- **Kotak 7 & Kotak 8 (`PENGEMBANGAN_TALENTA` — *Talent Pool*):** Akselerasi Pengembangan Talenta melalui rencana IDP pola **70:20:10** (*70% on-the-job/penugasan, 20% coaching/mentoring, 10% pelatihan formal*).
- **Kotak 1–6 (`NON_TALENT_POOL`):** Di luar Kelompok Rencana Suksesi; fokus pada pembinaan terarah atau konsolidasi data agar mencapai ambang *Talent Pool*.

---

## 3. Enam Fitur Spesifik Lentera SIMATA v2.2.1

1. **F-01 — Toggle Mode Pemetaan (`NILAI_DASAR` vs `PEMETAAN_SPESIFIK`):**
   - Tersedia di **Tab Simulator & Target** (Modul Spesifik v2.2.1) **dan** di bilah atas **Pratinjau Cetak / Ekspor PDF A4**.
2. **F-02 — Setting Visual Bobot Administrator (Invarian 100% per Sumbu):**
   - Hanya dapat diubah oleh akun berstatus **Administrator** / **Admin Utama** pada tab `Kelola Akses → Setting Visual Bobot SIMATA (v2.2.1)`.
   - Divalidasi di antarmuka dan di aturan server Cloud Firestore (`/appSettings/weightConfig`): total 4 komponen Sumbu Y **wajib tepat 100%** dan total 7 komponen Sumbu X **wajib tepat 100%**.
3. **F-03 — Validasi Masa Berlaku 5 Tahun Aktif:**
   - Menggunakan acuan **Tahun Pemadanan SIASN** (default `2026`), **Tahun Perolehan Penghargaan**, dan **Tahun Hukuman Disiplin**.
4. **F-04 — Profiling Suplemen ProASN (Non-Pembobotan 9-Box):**
   - **4 Pilar Literasi Digital** (*Digital Skill, Digital Culture, Digital Ethic, Digital Safety*) menggunakan **skala 1–5** (`1.0 – 5.0`, step `0.1`). Kategori indeks rata-rata: `>= 4.0` (**Mahir / Tinggi**), `>= 3.0` (**Cakap / Menengah**), `< 3.0` (**Dasar / Perlu Penguatan**). Draf lokal lama yang masih memakai skala `0–100` otomatis dikonversi aman (`nilai / 20`).
   - **Preferensi Karir Holland (RIASEC):** 6 dimensi (`R, I, A, S, E, C` rentang `0–100`), menghasilkan kode 3 besar (*Top-3 Code*, contoh `ICS`) dan grafik radar SVG.
   - Keduanya bersifat suplemen untuk rekomendasi karier dan laporan PDF — **tidak menambah atau mengurangi skor Sumbu X maupun Sumbu Y**.
5. **F-05 — Alert Anomali SIASN Pejabat Senior di Kotak 1:**
   - Jika pegawai berstatus kelompok jabatan **JPT** atau **Administrator** (atau Pejabat Struktural Eselon II–IV) terpetakan di **Kotak 1**, aplikasi otomatis menampilkan banner peringatan merah persis berbunyi:  
     **"Anomali Data SIASN Detected: Diperlukan Konsolidasi Riwayat Jabatan/Sertifikasi."**
6. **F-06 — Pembatasan Sanggahan e-Kinerja Maksimal 1 Kali:**
   - Pada Tab **Asisten e-Kinerja → Fase 3 (Pasca-Tindakan)**, sistem mencatat `Jumlah Sanggahan` (`0 / 1`).
   - Setelah tombol `Catat Pengajuan Sanggahan (1×)` diklik, seluruh input keberatan terkunci otomatis dan muncul peringatan resmi:  
     **"Sanggahan evaluasi kinerja hanya dapat diajukan 1 kali (PerBKN No. 2 Tahun 2026 Pasal 12)."**

---

## 4. Tiga Kasus Uji Terverifikasi (Budi Santoso — Standar v2.2.1)

Profil dasar: **Budi Santoso** (NIP `198801012015011001`), PNS, Fungsional *Analis SDM Aparatur Ahli Muda*, S1, Asesmen Kompetensi `85`, Diklat `9 kegiatan` (`100`), Pengalaman `70`, Potensi CACT `32/40` (`80%`), Disiplin Bersih (`100`), Penghargaan Instansional (`25`, tahun 2024), Tim Kerja Ketua (`75`), Umpan Balik 360° (`80`).

1. **Kasus 1 — Baseline Nilai Dasar (`NILAI_DASAR`):**
   - Sumbu Y = `48` (SKP Baik) + `23` (`3,75 + 11,25 + 8,00`) = **`71,00`**
   - Sumbu X = `34` (Kompetensi: `17 + 10 + 7`) + `20` (Potensi) + `18` (Kualifikasi: S1 `8` + Kesesuaian `10`) + `15` (Integritas) = **`87,00`**
   - Hasil: **Kotak 7** (*Talent Pool*, strategi `PENGEMBANGAN_TALENTA`).
2. **Kasus 2 — Skenario What-If SKP Naik ke Sangat Baik (`NILAI_DASAR`):**
   - Sumbu Y = `60` (SKP Sangat Baik) + `23` = **`83,00`**; Sumbu X tetap **`87,00`**.
   - Hasil: Bergeser dari **Kotak 7 → Kotak 9** (*Talent Pool*, strategi `RETENSI_TALENTA`).
3. **Kasus 3 — Pemetaan Spesifik Target `Arsiparis Ahli Muda` Tidak Serumpun (`PEMETAAN_SPESIFIK`):**
   - Kesesuaian Bidang Ilmu turun dari `100` menjadi `50` (kontribusi kualifikasi turun `18 → 13`).
   - Sumbu X turun dari `87,00` menjadi **`82,00`**; dengan Sumbu Y `83,00`, posisi tetap **Kotak 9** (`X >= 80`).

---

## 5. Skema Keluaran JSON Terstruktur (2 Tab pada Asisten AI)

1. **Tab 1 — `Skema PRD (CalculatedPayload)` (`LenteraSimataCalculatedPayload`):**
   - Kunci utama: `pegawai_info` (`nip`, `nama`, `jabatan_saat_ini`, `jabatan_target`), `mode_pemetaan`, `kalkulasi_sumbu_y` (`kinerja_utama_skor`, `kinerja_penguat_skor`, `total_sumbu_y`), `kalkulasi_sumbu_x` (`kompetensi_skor`, `potensi_skor`, `kualifikasi_skor`, `integritas_skor`, `total_sumbu_x`), `hasil_matriks_9box` (`posisi_box`, `nama_box`, `is_talent_pool`, `kategori_suksesi`).
2. **Tab 2 — `Skema Rinci Analisis AI` (`SimataV221JsonOutput`):**
   - Memuat rincian sub-komponen skor mentah & kontribusi poin, `analisis_skenario_what_if` (`fakta_ketentuan_sumber` & `implikasi_skenario`), serta `rekomendasi_tindak_lanjut`.
