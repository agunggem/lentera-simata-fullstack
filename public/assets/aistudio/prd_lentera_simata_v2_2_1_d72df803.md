# DOKUMEN SPESIFIKASI KEBUTUHAN TEKNIS (PRD)
## APLIKASI LENTERA SIMATA v2.2.1

| Parameter Dokumen | Keterangan |
| :--- | :--- |
| **Nama Aplikasi Target** | Aplikasi Lentera SIMATA v2.2.1 |
| **Versi Basis (Versi Lama)** | Aplikasi Lentera SIMATA v2.2.0 |
| **Standar Acuan Regulasi** | SIMATA BKN, Kepka BKN No. 411 Tahun 2025, PermenPANRB No. 3 Tahun 2020, PermenPANRB No. 6 Tahun 2022, PerBKN No. 2 Tahun 2026, PP No. 94 Tahun 2021 |
| **Target Pengguna** | Pengguna ASN (Pegawai) & Administrator (BKD / BKPSDM) |
| **Status Dokumen** | Draf Spesifikasi Kebutuhan Teknis (PRD) Tim Pengembang |

---

## 1. LATAR BELAKANG DAN TUJUAN PENGEMBANGAN

Pengembangan **Aplikasi Lentera SIMATA v2.2.1** dilakukan untuk menyelaraskan arsitektur perhitungan, validasi data, dan modul operasional versi v2.2.0 agar sepenuhnya patuh terhadap standar nasional **SIMATA BKN**. 

### Tujuan Utama:
1. **Peningkatan Presisi Kalkulasi 9-Box:** Menerapkan pembobotan resmi 50% Sumbu Y (Kinerja) dan 50% Sumbu X (Potensi & Kompetensi).
2. **Fleksibilitas Pemetaan:** Menyediakan modul *Toggle* antara **Mode Nilai Dasar (Baseline Assessment)** dengan **Mode Nilai Pemetaan Spesifik (Filter Rumpun Target)**.
3. **Penyempurnaan Modul Administrator:** Memfasilitasi kustomisasi bobot instansi dengan kontrol validasi mutlak 100%.
4. **Validasi Data Masa Berlaku:** Membatasi riwayat penghargaan dan hukuman disiplin secara ketat pada batas 5 tahun terakhir aktif.
5. **Diferensiasi Strategi Suksesi:** Memisahkan rekomendasi tindakan antara Boks 9 (*Retensi & Penempatan Langsung*) dan Boks 7 & 8 (*Akselerasi Development / IDP 70:20:10*).

---

## 2. MATRIKS PERBANDINGAN FITUR: VERSIS LAMA (v2.2.0) vs VERSI BARU (v2.2.1)

| Area Modul / Fitur | Spesifikasi Versi Lama (v2.2.0) | Spesifikasi Versi Baru (v2.2.1) | Implikasi & Alasan Teknis |
| :--- | :--- | :--- | :--- |
| **Mode Pemetaan Bidang Ilmu** | Kalkulasi bidang ilmu tunggal tanpa opsi pemisahan sudut pandang baseline vs spesifik. | Menyediakan **Toggle Mode Pemetaan**: <br>1. *Nilai Dasar (Default 100 - Rekomendasi BKN)* <br>2. *Nilai Pemetaan Spesifik (Filter Rumpun Target)*. | Memungkinkan simulasi pergeseran boks saat pegawai difilter terhadap rumpun jabatan target tertentu. |
| **Modul Kustomisasi Administrator** | Bobot per sumbu bersifat statis dan tidak dapat disesuaikan oleh BKD/BKPSDM. | Modul **Setting Visual & Kustomisasi Bobot Instansi** dilengkapi validator *real-time* (Wajib Total 100%). | Menyesuaikan kebijakan lokal instansi tanpa merusak konsistensi pembobotan total. |
| **Validasi Masa Berlaku Data** | Riwayat penghargaan & hukdis dihitung tanpa pembatasan tahun yang ketat. | Membatasi riwayat penghargaan & disiplin hanya **5 tahun terakhir aktif** terhitung dari pemadaman SIASN. | Mencegah penggunaan data usang yang sudah tidak relevan secara regulasi. |
| **Skala Integritas Disiplin** | Pemetaan skor disiplin belum mengacu penuh pada PP No. 94 Tahun 2021. | Menggunakan skala resmi PP 94/2021: <br>• Tidak Pernah/>5 thn = 100 <br>• Ringan = 75 <br>• Sedang = 50 <br>• Berat = 25 <br>• Sedang Menjalani = 0. | Menjamin kepatuhan standar hukum rekam jejak integritas PNS. |
| **Suplemen Profiling ProASN** | Hanya menampilkan skor total potensi dan kompetensi tanpa data pendukung. | Widget **Suplemen Profiling ASN**: <br>1. *4 Pilar Literasi Digital* <br>2. *6 Tipe Minat Holland (RIASEC)*. | Memberikan data komprehensif bagi pimpinan untuk penempatan peran yang presisi. |
| **Rekomendasi Kelompok Suksesi** | Rekomendasi suksesi bersifat homogen untuk seluruh Talent Pool (Boks 7, 8, 9). | Diferensiasi Suksesi: <br>• **Boks 9**: *Retensi Talenta (Ready to Use)* <br>• **Boks 7 & 8**: *Pengembangan Talenta (IDP 70:20:10)*. | Membedakan pegawai yang siap promosi langsung dengan yang membutuhkan pelatihan akselerasi. |
| **Deteksi Anomali Data** | Belum ada alert untuk kesalahan data pejabat senior. | Fitur **Alert Anomali Data SIASN** bagi pejabat senior (JPT/Administrator) yang terlempar ke Boks 1. | Mencegah kesalahan penilaian akibat data SIASN yang belum tersinkronisasi. |
| **Integrasi e-Kinerja & Keberatan** | Pengisian SKP dilakukan manual; belum ada batasan pengajuan keberatan. | Auto-convert predikat SKP ke Sumbu Y + Batasan pengajuan keberatan **maksimal 1 kali** (PerBKN 2/2026). | Mempercepat sinkronisasi data dan menjamin kepastian hukum hasil evaluasi kinerja. |

---

## 3. ARSITEKTUR & LOGIKA PERHITUNGAN MATRIKS 9-BOX SIMATA BKN

Seluruh kalkulasi nilai talenta dihitung berdasarkan prinsip **50% Sumbu Y (Kinerja)** dan **50% Sumbu X (Potensi & Kompetensi)**.

```
+-----------------------------------------------------------------------------------+
|                        LOGIKA FORMULA TOTAL NILAI TALENTA                         |
+-----------------------------------------------------------------------------------+
| Total Nilai Talenta = (50% × Total Skor Sumbu Y) + (50% × Total Skor Sumbu X)      |
+-----------------------------------------------------------------------------------+
```

### 3.1 Sumbu Y — Kinerja (Bobot 100% Sumbu Y)
Sumbu Y dibentuk dari 2 komponen utama:
1. **Kinerja Utama (Bobot 60% Sumbu Y):** Diambil dari Evaluasi Kinerja Tahunan (SKP):
   * *Sangat Baik:* Skor Raw = 100 (Kontribusi Sumbu Y = 60.00 poin)
   * *Baik:* Skor Raw = 80 (Kontribusi Sumbu Y = 48.00 poin)
   * *Butuh Perbaikan:* Skor Raw = 60 (Kontribusi Sumbu Y = 36.00 poin)
   * *Kurang:* Skor Raw = 40 (Kontribusi Sumbu Y = 24.00 poin)
   * *Sangat Kurang:* Skor Raw = 20 (Kontribusi Sumbu Y = 12.00 poin)
2. **Kinerja Penguat (Bobot 40% Sumbu Y):**
   * *Penghargaan / Inovasi (Bobot 15% Sumbu Y):* Internasional = 100, Nasional = 75, Regional/Lintas Instansi = 50, Instansional/Lokal = 25, Tidak Ada = 0 (Berlaku maksimal 5 tahun aktif).
   * *Penugasan Tim Kerja Strategis (Bobot 15% Sumbu Y):* Ketua Tim (termasuk Pejabat Struktural Eselon II–IV) = 75 / poin penuh.
   * *Umpan Balik Kinerja 360° BerAKHLAK (Bobot 10% Sumbu Y):* Skor Rata-rata Umpan Balik Atasan, Rekan, dan Bawahan (skala 0–100).

### 3.2 Sumbu X — Potensi & Kompetensi (Bobot 100% Sumbu X)
Sumbu X dibentuk dari 4 komponen utama:
1. **Kompetensi (Bobot 40% Sumbu X):**
   * *Penilaian Kompetensi / Job Match SKJ (20%):* Persentase capaian Assessment Center Manajerial, Sosiokultural, dan Teknis.
   * *Pengembangan Kompetensi / Diklat (10%):* Rata-rata riwayat pelatihan 3 tahun terakhir (Target 9 kegiatan untuk nilai 100; minimal 20 JP/tahun PNS atau 24 JP/tahun PPPK).
   * *Pengalaman Jabatan (10%):* Pengalaman dalam jabatan definitif/non-definitif (Plt./Plh.) yang relevan.
2. **Potensi (Bobot 25% Sumbu X):**
   * Skor 8 Aspek Potensi ProASN / CACT BKN (Job Fit = `(Total Skor Raw / 40) × 100%`).
3. **Kualifikasi (Bobot 20% Sumbu X):**
   * *Pendidikan Formal (10%):* S3 = 100, S2 = 90, S1/D4 = 80, D3 = 70, SMA/SMK = 60.
   * *Kesesuaian Bidang Ilmu (10%):* Sesuai = 100, Tidak Sesuai = 50.
4. **Integritas & Moralitas (Bobot 15% Sumbu X):**
   * Rekam jejak hukuman disiplin (PP 94/2021) 5 tahun terakhir aktif: Tidak Pernah/>5 thn = 100, Disiplin Ringan = 75, Disiplin Sedang = 50, Disiplin Berat = 25, Sedang Menjalani = 0.

### 3.3 Pemetaan Matriks 3×3 & Talent Pool
* **Baris Atas (Sumbu Y ≥ 80):** Kotak 6, Kotak 8, Kotak 9.
* **Baris Tengah (Sumbu Y 60 – < 80):** Kotak 3, Kotak 5, Kotak 7.
* **Baris Bawah (Sumbu Y < 60):** Kotak 1, Kotak 2, Kotak 4.
* **Kelompok Rencana Suksesi (Talent Pool):** **Kotak 7, Kotak 8, dan Kotak 9**.

---

## 4. SPESIFIKASI KEBUTUHAN FUNGSIONAL UTAMA (MODULE REQUIREMENTS)

### F-01: Modul Toggle Pemetaan Kesesuaian Bidang Ilmu
* **Deskripsi:** Antarmuka harus menyediakan kontrol *toggle* interaktif pada Tab Simulator dan Ekspor Dokumen.
* **Kebutuhan Logika:**
  * Mode A (*Nilai Dasar / Baseline*): Force nilai `Kesesuaian_Bidang_Ilmu = 100` secara universal.
  * Mode B (*Pemetaan Spesifik*): Jika rumpun ilmu `!= Rumpun_Jabatan_Target`, set `Kesesuaian_Bidang_Ilmu = 50`.

### F-02: Modul Administrator "Setting Visual & Kustomisasi Bobot"
* **Deskripsi:** Menu khusus Admin BKD/BKPSDM untuk mengatur bobot sub-komponent.
* **Kebutuhan Logika:**
  * Menyediakan input persentase untuk 7 komponen/sub-komponen.
  * *Real-time Validation:* `SUM(Bobot_Sumbu_Y) == 100%` DAN `SUM(Bobot_Sumbu_X) == 100%`.
  * Apabila total `!= 100%`, tombol simpan di-disable dan sistem menampilkan alert error merah.

### F-03: Filter Masa Berlaku Data (5 Tahun Active Boundary)
* **Deskripsi:** Algoritma pemrosesan data riwayat pegawai.
* **Kebutuhan Logika:**
  * Hitung `Selisih_Tahun = Tahun_Pemadaman - Tahun_Riwayat`.
  * Jika `Selisih_Tahun > 5`, riwayat Penghargaan dan Hukuman Disiplin diabaikan dari kalkulasi (set ke status default/bersih).

### F-04: Display Widget Suplemen ProASN
* **Deskripsi:** Widget visual pada profil pegawai.
* **Kebutuhan Logika:**
  * Menampilkan 4 Pilar Literasi Digital (*Skill, Culture, Ethic, Safety*) skala 1–5.
  * Menampilkan Top-3 Kode Minat Holland RIASEC (*Realistic, Investigative, Artistic, Social, Enterprising, Conventional*).

### F-05: Alert Anomali Data SIASN & Split Rekomendasi Suksesi
* **Deskripsi:** Sistem peringatan dini dan generator rekomendasi tindak lanjut.
* **Kebutuhan Logika:**
  * Jika `Eselon == JPT_Pratama | Administrator` DAN `Posisi_Box == 1`, tampilkan *Warning Banner*: "Anomali Data SIASN Detected: Diperlukan Konsolidasi Riwayat Jabatan/Sertifikasi."
  * Pada output rekomendasi:
    * Boks 9: Flag = `RETENSI_TALENTA` (Ready to Use / Direct Placement).
    * Boks 7 & 8: Flag = `PENGEMBANGAN_TALENTA` (Akselerasi Development / IDP 70:20:10).

### F-06: Asisten e-Kinerja & Prosedur Keberatan
* **Deskripsi:** Integrasi nilai SKP dan manajemen sanggahan.
* **Kebutuhan Logika:**
  * Tombol *Terapkan ke Skor Sumbu Y* mengonversi otomatis SKP ke Kinerja Utama.
  * Modul pengajuan keberatan memvalidasi flag `Jumlah_Sanggahan`. Jika `Jumlah_Sanggahan >= 1`, kunci form pengajuan dan tampilkan pesan: "Sanggahan evaluasi kinerja hanya dapat diajukan 1 kali (PerBKN No. 2 Tahun 2026 Pasal 12)."

---

## 5. FORMULA & SKENARIO SIMULASI "WHAT-IF" (ANALISIS PENGANDAIAN)

Sesuai aturan analisis skenario, formulasi pengandaian (*what-if*) pada v2.2.1 disusun dengan mengaitkan secara ketat ketentuan yang ada di dalam sumber:

### Skenario 1: Dampak Kenaikan Predikat SKP (Kinerja Utama)
* **Ketentuan Sumber:** SKP Baik = 80 (kontribusi Kinerja Utama 48 poin), SKP Sangat Baik = 100 (kontribusi Kinerja Utama 60 poin).
* **Implikasi Pengandaian:** Apabila seorang pegawai yang berada di Boks 7 (Sumbu Y = 71.25, Sumbu X = 87.00) berhasil meningkatkan predikat SKP dari *Baik* menjadi *Sangat Baik*, nilai Sumbu Y akan mendapat tambahan **12 poin** (`60% × (100 - 80)`). Tambahan ini meningkatkan Sumbu Y menjadi 83.25 (melewati ambang 80), yang secara otomatis **mendorong posisi pegawai naik dari Boks 7 ke Boks 9**.

### Skenario 2: Dampak Filter Rumpun Target (Mode Pemetaan Spesifik)
* **Ketentuan Sumber:** Nilai Dasar Kesesuaian Bidang Ilmu = 100, Pemetaan Spesifik Tidak Serumpun = 50 (Bobot Kualifikasi Bidang Ilmu = 10% Sumbu X).
* **Implikasi Pengandaian:** Apabila Admin mengaktifkan Mode Pemetaan Spesifik pada pegawai yang latar belakang pendidikannya tidak serumpun dengan jabatan target, nilai Kesesuaian Bidang Ilmu berkurang 50 poin. Hal ini mengakibatkan penurunan Sumbu X sebesar **5 poin** (`10% × (100 - 50)`). Jika pegawai awalnya memiliki Sumbu X = 82.00 (Boks 8), penurunan 5 poin akan mengubah Sumbu X menjadi 77.00, yang mengakibatkan **posisi boks pegawai turun dari Boks 8 bergeser ke Boks 5**.

---

## 6. SPESIFIKASI SKEMA DATA TERSTRUKTUR (JSON SCHEMA)

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "LenteraSimataCalculatedPayload",
  "type": "object",
  "properties": {
    "pegawai_info": {
      "type": "object",
      "properties": {
        "nip": { "type": "string" },
        "nama": { "type": "string" },
        "jabatan_saat_ini": { "type": "string" },
        "jabatan_target": { "type": "string" }
      },
      "required": ["nip", "nama"]
    },
    "mode_pemetaan": {
      "type": "string",
      "enum": ["NILAI_DASAR", "PEMETAAN_SPESIFIK"]
    },
    "kalkulasi_sumbu_y": {
      "type": "object",
      "properties": {
        "kinerja_utama_skor": { "type": "number" },
        "kinerja_penguat_skor": { "type": "number" },
        "total_sumbu_y": { "type": "number" }
      },
      "required": ["total_sumbu_y"]
    },
    "kalkulasi_sumbu_x": {
      "type": "object",
      "properties": {
        "kompetensi_skor": { "type": "number" },
        "potensi_skor": { "type": "number" },
        "kualifikasi_skor": { "type": "number" },
        "integritas_skor": { "type": "number" },
        "total_sumbu_x": { "type": "number" }
      },
      "required": ["total_sumbu_x"]
    },
    "hasil_matriks_9box": {
      "type": "object",
      "properties": {
        "posisi_box": { "type": "integer", "minimum": 1, "maximum": 9 },
        "nama_box": { "type": "string" },
        "is_talent_pool": { "type": "boolean" },
        "kategori_suksesi": { "type": "string", "enum": ["RETENSI_TALENTA", "PENGEMBANGAN_TALENTA", "NON_TALENT_POOL"] }
      },
      "required": ["posisi_box", "is_talent_pool", "kategori_suksesi"]
    }
  },
  "required": ["pegawai_info", "mode_pemetaan", "kalkulasi_sumbu_y", "kalkulasi_sumbu_x", "hasil_matriks_9box"]
}
```

---
*Dokumen ini disusun sebagai draf spesifikasi teknis resmi untuk pengembangan Aplikasi Lentera SIMATA v2.2.1.*
