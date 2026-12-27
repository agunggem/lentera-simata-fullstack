# Portal Panduan & Simulasi 9-Box SIMATA BKN (Lentera Talenta ASN)

Aplikasi web interaktif yang menerjemahkan sistem Manajemen Talenta ASN 9-Box (SIMATA BKN) ke dalam panduan visual yang mudah dipahami serta simulator pemetaan talenta yang realistis berdasarkan parameter resmi **Kepka BKN No. 411 Tahun 2025** dan **PermenPANRB No. 3 Tahun 2020**. Dirancang khusus untuk membantu seluruh kategori ASN Indonesia memahami posisi kotak mereka saat ini, memetakan langkah realistis untuk naik ke *Talent Pool*, serta memutakhirkan data kepegawaian di ekosistem MyASN/SIASN.

---

## Tinjauan Pengguna & Keputusan Kritis

> [!IMPORTANT]
> Seluruh keputusan utama di bawah ini telah diselaraskan berdasarkan jawaban Anda sebelumnya. Harap tinjau rencana ini sebelum proses pengembangan dimulai. Saat tahap pembangunan dimulai, sistem akan meminta persetujuan aktivasi **Firebase (Autentikasi Google & Database Firestore)** untuk mendukung fitur penyimpanan riwayat simulasi lintas perangkat.

- **Target Pengguna (Terkonfirmasi)**: Seluruh kategori ASN Indonesia — Jabatan Pimpinan Tinggi (JPT), Administrator, Pengawas, Jabatan Fungsional (Terampil hingga Utama), dan Jabatan Pelaksana (baik PNS maupun PPPK).
- **Metode Pengisian Skor Asesmen (Terkonfirmasi)**: Mendukung **Mode Ganda** — input nilai resmi BKN (hasil *Assessment Center* / Profiling ASN / CACT & e-Kinerja) **atau** kuesioner estimasi mandiri berbasis situasi kerja ASN bagi pegawai yang belum pernah mengikuti asesmen resmi.
- **Fitur Pendukung (Terkonfirmasi)**:
  1. Simulasi skenario *Bagaimana Jika* (*What-If*) untuk menyimulasikan strategi naik kotak pada Matriks 9-Box.
  2. Rekomendasi *Individual Development Plan* (IDP) yang dipersonalisasi + daftar cek interaktif pemutakhiran data **MyASN / SIASN & e-Kinerja**.
  3. Penyimpanan riwayat simulasi per akun pengguna menggunakan Firebase Auth (Login Google) & Firestore, dengan akses simulasi instan bagi tamu tanpa wajib login di awal.
  4. Cetak laporan ringkas Profil Talenta siap simpan ke PDF (tata letak khusus cetak A4 yang rapi).
- **Nuansa Visual (Terkonfirmasi)**: Resmi modern ala portal instansi pemerintahan Indonesia dengan palet dominan **Biru Navy** (`#0F2744`) dan aksen **Emas Instansi** (`#B4861C`) di atas kanvas terang bersih (`#F8FAFC`).

---

## 1. Gambaran Umum & Konsep Inti

- **Apa yang Dilakukan Aplikasi**:
  Aplikasi bertindak sebagai jembatan edukasi dan simulasi mandiri bagi ASN yang merasa kesulitan beradaptasi dengan SIMATA BKN. Pengguna dapat mengeksplorasi arti setiap kotak pada **Matriks 9-Box** secara interaktif, lalu menjalankan **Simulator Profil Talenta Nyata** yang menghitung skor **Sumbu X (Potensial)** dan **Sumbu Y (Kinerja)** menggunakan bobot parameter resmi Kepka BKN No. 411 Tahun 2025. Hasilnya tidak sekadar menampilkan angka, tetapi memetakan titik koordinat ASN secara presisi pada matriks, menjelaskan komponen terkuat/terlemah, menyediakan *sandbox* simulasi target kenaikan kotak, dan menghasilkan rencana tindak lanjut IDP serta daftar cek perbaikan data di MyASN.

- **Audiens & Konteks Penggunaan**:
  - **ASN Individu (Struktural, Fungsional, Pelaksana)**: Mengukur kesiapan karier secara mandiri, memahami alasan mengapa posisi kotak mereka berada di area tertentu, dan menghilangkan stigma bahwa 9-Box adalah "label permanen".
  - **Atasan / Mentor & Tim Kepegawaian (BKPSDM / Biro SDM)**: Menggunakannya sebagai alat bantu sosialisasi visual agar pegawai memahami korelasi langsung antara kedisiplinan mengisi e-Kinerja, kelengkapan data MyASN, pemenuhan JP Diklat, dan peluang masuk Kelompok Rencana Suksesi (Kotak 7, 8, 9).

- **Nilai Utama (Kenapa Simulasinya Nyata bagi ASN Indonesia)**:
  Simulasi tidak menggunakan skor tebakan generik, melainkan mereplikasi struktur bobot **Kepka BKN No. 411 Tahun 2025**:
  - **Sumbu Y — Kinerja (Total 100%)**:
    - *Kinerja Utama (60%)*: Konversi predikat SKP / e-Kinerja (`Sangat Baik = 100`, `Baik = 80`, `Butuh Perbaikan = 60`, `Kurang = 40`, `Sangat Kurang = 20`).
    - *Kinerja Penguat (40%)*: Penghargaan/Inovasi (`15%`), Penugasan Tim Kerja Lintas Unit/Strategis (`15%`), dan Umpan Balik Kinerja 360° (`10%`).
  - **Sumbu X — Potensial (Total 100%)**:
    - *Kompetensi (40%)*: Uji Kompetensi Manajerial/Sosial Kultural/Teknis (`20%`), Pengembangan Kompetensi / pemenuhan 20–24 JP Diklat (`10%`), dan Pengalaman Jabatan termasuk Plt./Plh. (`10%`).
    - *Potensi (25%)*: Hasil *Assessment Center* / Profiling ASN / CACT (`25%`), atau estimasi terkalibrasi dari kuesioner situasional ASN.
    - *Kualifikasi (20%)*: Jenjang Pendidikan Formal (`10%`) dan Kesesuaian/Linieritas Bidang Ilmu dengan Rumpun Jabatan (`10%`).
    - *Integritas & Moralitas (15%)*: Rekam jejak disiplin sesuai PP No. 94 Tahun 2021 (bersih dari hukuman disiplin vs riwayat hukuman ringan/sedang/berat).
  - **Ambang Batas Pemetaan 9-Box**: Kategori Rendah / Di Bawah Ekspektasi (`< 60`), Menengah / Sesuai Ekspektasi (`60 – < 80`), dan Tinggi / Di Atas Ekspektasi (`80 – 100`), dipetakan pada penomoran diagonal resmi Kotak 1–9.

---

## 2. Pengalaman Pengguna & Desain Visual

### Alur Utama Pengguna (Zero-State hingga Selesai)

1. **Eksplorasi Panduan Interaktif 9-Box (Halaman Beranda / Panduan)**:
   - Pengguna langsung disambut tata letak dua zona (*Two-Zone Interactive Stage*): di sisi kiri/utama tampil **Matriks 9-Box SIMATA Interaktif** berskala penuh; di sisi kanan tampil panel penjelas kontekstual.
   - Mengklik kotak mana pun (Kotak 1–9) langsung menampilkan definisi resmi, kriteria ambang X/Y, kategori (*Talent Pool* / Pengembangan / Pembinaan), tindak lanjut kebijakan instansi, serta pelurusan miskonsepsi umum ASN.
   - Tersedia juga ringkasan bobot penilaian Kepka BKN 411/2025 yang transparan sebelum memulai simulasi.

2. **Wizard Simulasi Kondisi ASN Nyata (4 Tahap Terstruktur)**:
   - **Tahap 1 — Profil & Kualifikasi ASN**: Nama/inisial (opsional), jenis kepegawaian (PNS/PPPK), kelompok jabatan (JPT, Administrator, Pengawas, Fungsional + jenjang, Pelaksana), tingkat pendidikan formal, dan kesesuaian bidang ilmu.
   - **Tahap 2 — Sumbu Y (Kinerja & Penguat)**: Memilih predikat SKP/e-Kinerja terakhir, riwayat penghargaan/inovasi, keikutsertaan tim kerja strategis, serta penilaian umpan balik 360°.
   - **Tahap 3 — Sumbu X (Kompetensi, Potensi & Rekam Jejak)**:
     - Toggle pilihan **Mode Nilai Resmi BKN** (memasukkan angka skor asesmen CACT/Assessment Center & uji kompetensi jika sudah punya) atau **Mode Estimasi Mandiri** (8 butir rubrik kondisi kerja nyata ASN mencakup kompetensi manajerial, sosial kultural, teknis, adaptabilitas digital, dan orientasi belajar).
     - Input pemenuhan JP Diklat tahun berjalan, pengalaman jabatan/mutasi/Plt., serta verifikasi status rekam jejak disiplin.
   - **Tahap 4 — Hasil Pemetaan 9-Box & Rencana Aksi**:
     - Menampilkan posisi koordinat presisi `(X, Y)` sebagai titik penanda pada Matriks 9-Box, rincian bobot setiap indikator dalam tabel angka tabular, status estimasi vs nilai resmi, rekomendasi **IDP (Individual Development Plan)** yang ditargetkan tepat ke komponen skor terlemah, serta **Checklist Pemutakhiran Data MyASN / SIASN**.

3. **Sandbox Skenario "Bagaimana Jika" (*What-If Target Naik Kotak*)**:
   - Langsung terhubung dengan hasil simulasi pengguna dalam tata letak split dua zona: Matriks 9-Box di sisi kiri menampilkan **dua titik** (posisi saat ini vs proyeksi skenario beserta garis panah perpindahan), sementara sisi kanan berisi tuas/pilihan realistis (*misal: menaikkan predikat SKP ke Sangat Baik, melengkapi 20+ JP Diklat, terlibat Tim Kerja Strategis, atau mengikuti Assessment Center*).
   - Menampilkan kalkulasi selisih poin (*gap analysis*) secara seketika menuju **Kotak 7, 8, atau 9 (*Talent Pool*)**.

4. **Riwayat Simulasi & Cetak Laporan PDF**:
   - Pengguna dapat masuk dengan akun Google kapan saja untuk menyimpan hasil simulasi (dengan label periode, misalnya *"Evaluasi Semester II 2026"*), membandingkan tren skor Sumbu X & Y antar periode, memuat ulang skenario lama, atau menghapus data.
   - Tombol **Cetak / Simpan PDF** membuka tata letak dokumen cetak formal A4 yang bersih (menyembunyikan tombol navigasi web) berisi identitas simulasi, matriks 9-Box, rincian komponen skor, rencana IDP, dan daftar cek MyASN.

### Identitas Visual & Sistem Desain

- **Arah Estetika**: Portal Resmi Instansi Pemerintah Modern (*Institutional Editorial & Interactive Sandbox*). Mengedepankan kewibawaan, kejelasan data, dan ketenangan visual tanpa ornamen berlebihan atau elemen bergaya gim yang kekanak-kanakan.
- **Palet Warna (Disiplin 60-30-10)**:
  - *60% Kanvas Netral*: Latar terang bersih `--background` (`#F8FAFC`) dan permukaan kartu putih murni `--surface` (`#FFFFFF`).
  - *30% Permukaan Struktural*: Biru Navy Instansi `--navy` (`#0F2744`) untuk header institusional dan penekanan struktural, garis pemisah tipis (`#E2E8F0`), serta tipografi slate gelap (`#0F172A` & `#475569`).
  - *10% Aksen & Status Semantik*: Emas Instansi `--gold` (`#B4861C` / `#D4A12A`) untuk penanda utama, CTA prioritas, dan sorotan *Talent Pool* (Kotak 7–9); warna semantik Hijau Zamrud (`#0F766E` / `#15803D`), Kuning Amber (`#B45309`), dan Merah Marun (`#B91C1C`) digunakan **selalu berpasangan dengan label teks eksplisit** (tidak mengandalkan warna semata demi aksesibilitas WCAG AA).
- **Tipografi & Hierarki (Aturan 2+1 Font)**:
  - *Display / Judul*: `Plus Jakarta Sans` (SemiBold 600 / Bold 700, `text-wrap: balance`) untuk kesan resmi, modern, dan sangat ramah pembacaan bahasa Indonesia.
  - *Teks Isi / Formulir*: `Public Sans` (Regular 400 / Medium 500, ukuran 15–16px, tinggi baris 1.6) — tipografi standar portal layanan publik yang dirancang khusus untuk keterbacaan formulir dan tabel regulasi.
  - *Angka Skor & Bobot*: `IBM Plex Mono` dengan `tabular-nums` wajib pada seluruh nilai skor, bobot persentase, ambang batas, dan tabel riwayat agar angka sejajar vertikal tanpa bergeser saat slider digerakkan.
- **Struktur Komponen & Spasial**:
  - *Kontrak Bilah Atas (3 Zona)*: Merek satu baris di kiri (`Lentera SIMATA`), 4 tautan navigasi bersih satu baris di tengah (`Panduan 9-Box`, `Simulator ASN`, `Skenario Target`, `Riwayat`), dan 1 tombol aksi utama di kanan (`Masuk Akun` / menu akun saat sudah login).
  - *Kedalaman Elevasi Tunggal & Tanpa Pill Berlebih*: Menggunakan batas garis tipis `1px` dan ruang kosong lapang tanpa menumpuk kartu di dalam kartu, tanpa garis aksen kiri tebal, dan tanpa lencana *pill* untuk metadata statis (menggunakan pemisah tipografi `·`).
  - *Responsif & Interaksi Cepat*: Transisi halus $\le 200\text{ms}$ hanya pada properti `transform`/`opacity`; seluruh kontrol interaktif memenuhi target sentuh minimal `40px` pada desktop dan `44px` pada ponsel.

---

## 3. Keputusan Produk Utama & Pertimbangan (*Trade-Offs*)

- **Keputusan 1: Mesin Hitung Deterministik Berbasis Kepka BKN No. 411 Tahun 2025 (Bukan Skor Generik)**
  - *Pendekatan Dipilih*: Mengimplementasikan rumus bobot transparan per sub-komponen (Sumbu Y: 60% Kinerja Utama + 40% Kinerja Penguat; Sumbu X: 40% Kompetensi + 25% Potensi + 20% Kualifikasi + 15% Integritas & Moralitas) dengan tabel konversi yang dapat dilihat langsung oleh pengguna.
  - *Mengapa*: ASN sering skeptis terhadap "kotak hitam". Dengan memperlihatkan rumus bobot resmi secara terbuka dan memperhitungkan faktor nyata seperti linieritas ijazah, pemenuhan JP Diklat, pengalaman Plt., dan catatan disiplin PP 94/2021, hasil simulasi terasa kredibel dan edukatif.
  - *Alternatif yang Dipertimbangkan*: Kuis kepribadian singkat atau estimasi berbasis AI bebas — ditolak karena berisiko menghasilkan angka yang tidak konsisten dengan pedoman BKN.

- **Keputusan 2: Mode Ganda untuk Nilai Asesmen (Resmi vs Estimasi Mandiri)**
  - *Pendekatan Dipilih*: Menyediakan sakelar per kategori input agar ASN yang sudah memiliki nilai *Assessment Center*/CACT bisa memasukkan skor aslinya, sedangkan ASN yang belum pernah diasesmen bisa mengisi rubrik kondisi kerja nyata untuk mendapatkan estimasi yang diberi label transparan *"Estimasi Mandiri"*.
  - *Mengapa*: Realitas di banyak instansi pusat maupun daerah adalah belum seluruh ASN (terutama Pelaksana dan Fungsional baru) telah mengikuti pemetaan kompetensi BKN. Mode ganda memastikan aplikasi tetap realistis untuk semua golongan.
  - *Alternatif yang Dipertimbangkan*: Memaksa input angka resmi saja — ditolak karena akan menghalangi mayoritas ASN pemula mencoba simulasi.

- **Keputusan 3: Akses Tamu Instan + Penyimpanan Riwayat Cloud via Firebase**
  - *Pendekatan Dipilih*: Pengguna dapat langsung mencoba panduan, simulator, skenario *What-If*, dan cetak PDF tanpa login (tersimpan sementara di sesi lokal). Jika ingin menyimpan riwayat lintas perangkat dan melacak perkembangan antar semester, pengguna dapat masuk menggunakan **Firebase Authentication (Login Google Pop-up)** dan menyimpan catatan ke **Cloud Firestore** dengan aturan keamanan ketat berbasis kepemilikan `uid`.
  - *Mengapa*: Meminimalkan hambatan adopsi saat sosialisasi massal (ASN bisa langsung mencoba di rapat/bimtek), sekaligus memenuhi kebutuhan pelacakan karier jangka panjang secara aman.
  - *Alternatif yang Dipertimbangkan*: Wajib login di halaman depan — ditolak karena menambah friksi untuk pengguna yang baru ingin mengenal SIMATA.

- **Keputusan 4: Ekspor Laporan PDF via Tata Letak Cetak Native A4**
  - *Pendekatan Dipilih*: Menyusun tampilan khusus cetak (`@media print`) dengan tipografi dokumen dinas yang bersih, grafik vektor Matriks 9-Box yang tajam saat dicetak, serta tombol pemicu cetak/simpan PDF langsung dari browser.
  - *Mengapa*: Menghasilkan dokumen PDF vektor yang sangat tajam (teks dapat diseleksi, grafik tidak buram), cepat, andal di semua perangkat ASN tanpa risiko gagal unduh akibat pustaka *screenshot* berat.

---

## 4. Arsitektur Teknis & Strategi Data *(Referensi Teknis)*

### Diagram Arsitektur & Hierarki Komponen

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     Bilah Navigasi Instansi (3 Zona)                    │
│   [Lentera SIMATA]     [Panduan · Simulator · Skenario · Riwayat]  [Akun]│
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
         ┌───────────────────────────┼───────────────────────────┐
         ▼                           ▼                           ▼
┌─────────────────────┐   ┌─────────────────────┐   ┌─────────────────────┐
│  1. Panduan 9-Box   │   │  2. Simulator ASN   │   │ 3. Skenario What-If │
│  (Eksplorasi Kotak) │   │ (Wizard 4 Tahap)    │   │ (Target Naik Kotak) │
│                     │   │                     │   │                     │
│ • Matriks 3×3 Klik  │   │ • Profil & Jabatan  │   │ • Matriks Dual-Dot  │
│ • Detail Tindak     │   │ • Sumbu Y (Kinerja) │   │   (Asal → Target)   │
│   Lanjut & Mitos    │   │ • Sumbu X (Resmi /  │   │ • Slider Intervensi │
│ • Transparansi      │   │   Estimasi Mandiri) │   │   Realistis ASN     │
│   Bobot Kepka 411   │   │ • Hasil + IDP +     │   │ • Analisis Selisih  │
│                     │   │   Checklist MyASN   │   │   ke Kotak 7/8/9    │
└─────────────────────┘   └──────────┬──────────┘   └──────────┬──────────┘
                                     │                         │
                                     ▼                         ▼
                  ┌───────────────────────────────────────────────────────┐
                  │         Mesin Kalkulasi SIMATA (Kepka 411/2025)       │
                  │ • Konversi SKP & Penguat → Skor Y (0–100) + Kategori  │
                  │ • Konversi Kompetensi, Potensi/Rubrik, Kualifikasi,   │
                  │   Integritas → Skor X (0–100) + Kategori              │
                  │ • Pemetaan Koordinat & Kotak 1–9 + Generator IDP      │
                  └──────────────┬──────────────────────────┬─────────────┘
                                 │                          │
                                 ▼                          ▼
                  ┌──────────────────────────┐  ┌─────────────────────────┐
                  │  4. Riwayat & Akun ASN   │  │  5. Modul Cetak A4 PDF  │
                  │  (Firebase Auth +        │  │  • Ringkasan Identitas  │
                  │   Cloud Firestore)       │  │  • Matriks 9-Box Vektor │
                  │  • users/{uid}/          │  │  • Rincian Skor X & Y   │
                  │    simulations/{simId}   │  │  • Rencana IDP & MyASN  │
                  └──────────────────────────┘  └─────────────────────────┘
```

### Model Data & Manajemen State

1. **Profil & Input Simulasi (`AsnSimulationInput`)**:
   - *Identitas Kerja*: Label simulasi (mis. *"Evaluasi Q4 2026"*), nama/inisial opsional, status ASN (`PNS` / `PPPK`), kategori jabatan (`JPT`, `Administrator`, `Pengawas`, `Fungsional`, `Pelaksana`), jenjang fungsional (opsional), dan tipe instansi (`Pusat` / `Daerah`).
   - *Data Sumbu Y (Kinerja)*: Predikat SKP terakhir (`Sangat Baik` s.d. `Sangat Kurang`), skor penghargaan/inovasi, skor keterlibatan tim kerja strategis, serta skor umpan balik 360°.
   - *Data Sumbu X (Potensial)*: Mode asesmen (`resmi` | `estimasi`), nilai kompetensi resmi atau skor 4 butir rubrik kompetensi, nilai potensi resmi atau skor 4 butir rubrik potensi, pemenuhan JP Diklat tahunan, rekam jejak pengalaman jabatan/Plt., jenjang pendidikan formal (`SMA/D3/D4-S1/S2/S3`), kesesuaian bidang ilmu, dan status rekam jejak disiplin (`Bersih`, `Ringan`, `Sedang`, `Berat`).
   - *Progres Daftar Cek MyASN*: Peta status centang untuk 7 item wajib sinkronisasi data SIASN/MyASN & e-Kinerja.

2. **Hasil Pemetaan & Analisis (`TalentMappingResult`)**:
   - Dihitung secara deterministik dari input: `scoreX` (0–100), `scoreY` (0–100), `talentScore` (gabungan), `levelX` (`Rendah` | `Menengah` | `Tinggi`), `levelY` (`Di Bawah Ekspektasi` | `Sesuai Ekspektasi` | `Di Atas Ekspektasi`), `boxNumber` (`1`–`9`), `boxCategory` (*Talent Pool* / Pengembangan / Pembinaan), `isEstimated` (penanda transparansi mode estimasi), daftar 3 prioritas rekomendasi IDP paling berdampak berdasarkan gap komponen terendah, serta daftar selisih poin ke Kotak 7, 8, dan 9.

3. **Penyimpanan Cloud Firestore (`users/{uid}/simulations/{simId}`)**:
   - Setiap dokumen menyimpan `ownerUid`, `label`, `createdAt`, `updatedAt`, ringkasan `boxNumber`, `scoreX`, `scoreY`, `isEstimated`, serta payload `input` dan `myAsnChecklist` yang tervalidasi ukuran dan skemanya.
   - Aturan keamanan Firestore (`firestore.rules`) membatasi seluruh operasi baca/tulis/hapus secara ketat hanya kepada pemilik dokumen terautentikasi (`request.auth.uid == userId`), dengan validasi tipe data, batas panjang string, serta kuota pembacaan efisien (`limit` kueri riwayat).

### Pemetaan Interaksi & Transisi State

- **Pemilihan Kotak pada Panduan**: Mengklik kotak `1`–`9` memperbarui state `selectedGuideBox` dan menyinkronkan panel detail di sisi kanan seketika (termasuk navigasi keyboard untuk aksesibilitas).
- **Wizard Simulator & Validasi**: Perpindahan antar tahap memvalidasi kelengkapan input wajib; beralih antara *Mode Resmi* dan *Mode Estimasi Mandiri* otomatis mengaktifkan kontrol yang relevan sambil mempertahankan isian sebelumnya bila pengguna ingin membandingkan.
- **Pratinjau Langsung & Skenario What-If**: Setiap perubahan slider/pilihan di tab Skenario memperbarui state `whatIfOverrides`, menghitung ulang titik proyeksi secara *real-time*, dan menggerakkan penanda proyeksi pada Matriks 9-Box disertai tombol **Reset ke Kondisi Awal** dan **Terapkan sebagai Simulasi Baru**.
- **Sinkronisasi Riwayat & Penanganan Error**: Saat pengguna menyimpan atau memuat riwayat, UI menampilkan status pemuatan (*loading skeleton*), kondisi kosong (*empty state*) yang jelas dengan CTA *"Mulai Simulasi Pertama"*, notifikasi konfirmasi singkat, serta penanganan error terstruktur jika terjadi kendala jaringan atau izin akses Firestore.
- **Alur Cetak Laporan PDF**: Mengklik **Cetak / Simpan PDF** mengaktifkan tampilan laporan A4 yang terstruktur dan memicu dialog cetak browser secara bersih tanpa merusak state simulasi aktif.
