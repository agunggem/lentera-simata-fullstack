# Portal Panduan & Simulasi 9-Box SIMATA BKN (Lentera Talenta ASN)

Aplikasi web interaktif yang menerjemahkan sistem Manajemen Talenta ASN 9-Box (SIMATA BKN) ke dalam panduan visual yang mudah dipahami serta simulator pemetaan talenta yang realistis berdasarkan parameter resmi **Kepka BKN No. 411 Tahun 2025** (efektif 1 Januari 2026), **PermenPANRB No. 3 Tahun 2020**, dan perubahannya dalam **PermenPANRB No. 20 Tahun 2025**. Dirancang khusus untuk membantu seluruh kategori ASN Indonesia memahami posisi kotak mereka saat ini, memetakan langkah realistis untuk naik ke *Talent Pool*, serta memutakhirkan data kepegawaian di ekosistem MyASN/SIASN dan e-Kinerja.

## Tinjauan Pengguna & Keputusan Kritis

> \[!IMPORTANT\]
> Seluruh keputusan utama di bawah ini telah diselaraskan berdasarkan jawaban Anda sebelumnya. Harap tinjau rencana ini sebelum proses pengembangan dimulai. Saat tahap pembangunan dimulai, sistem akan meminta persetujuan aktivasi **Firebase (Autentikasi Google & Database Firestore)** untuk mendukung fitur penyimpanan riwayat simulasi lintas perangkat.

* **Target Pengguna (Terkonfirmasi)**: Seluruh kategori ASN Indonesia — Jabatan Pimpinan Tinggi (JPT), Administrator, Pengawas, Jabatan Fungsional (Terampil hingga Utama), dan Jabatan Pelaksana (baik PNS maupun PPPK).

* **Metode Pengisian Skor Asesmen (Terkonfirmasi)**: Mendukung **Mode Ganda** — input nilai resmi BKN (hasil *Assessment Center* / Profiling ASN / CACT & e-Kinerja) **atau** kuesioner estimasi mandiri berbasis situasi kerja ASN bagi pegawai yang belum pernah mengikuti asesmen resmi (disertai indikator tingkat keyakinan / *Confidence Level*), dilengkapi **Preset Cepat Profil Jabatan** untuk uji coba instan.

* **Fitur Pendukung (Terkonfirmasi)**:

  1. **Ruang Kerja Hasil & Skenario Target (*What-If*) Terpadu** dalam satu layar interaktif untuk menyimulasikan strategi naik kotak pada Matriks 9-Box berbasis *Marginal Gain per Effort*.

  2. **Asisten Operasional e-Kinerja (*e-Kinerja Action & Evidence Builder*)** yang otomatis menerjemahkan tuas skenario *What-If* menjadi draf kalimat RHK/Rencana Aksi, panduan bukti dukung (*evidence packaging*), dan kartu persiapan dialog kinerja yang konsisten dengan skenario target.

  3. Rekomendasi *Individual Development Plan* (IDP) terprioritas (*Top 3 Quick Wins*) yang terhubung langsung dengan daftar cek pemutakhiran data **MyASN / SIASN & e-Kinerja**.

  4. *Auto-save* draf otomatis di browser tamu (`localStorage`) + penyimpanan riwayat simulasi lintas perangkat menggunakan Firebase Auth (Login Google) & Firestore tanpa wajib login di awal.

  5. Cetak laporan ringkas Profil Talenta & Rencana Aksi e-Kinerja siap simpan ke PDF (tata letak khusus cetak A4 yang rapi).

* **Nuansa Visual (Terkonfirmasi)**: Resmi modern ala portal instansi pemerintahan Indonesia dengan palet dominan **Biru Navy** (`#0F2744`) dan aksen **Emas Instansi** (`#B4861C`) di atas kanvas terang bersih (`#F8FAFC`).

## 1. Gambaran Umum & Konsep Inti

* **Apa yang Dilakukan Aplikasi**:
  Aplikasi bertindak sebagai jembatan edukasi dan simulasi mandiri bagi ASN yang merasa kesulitan beradaptasi dengan SIMATA BKN. Pengguna dapat mengeksplorasi arti setiap kotak pada **Matriks 9-Box** secara interaktif, lalu menjalankan **Simulator Profil Talenta Nyata (3 Langkah Terpadu)** yang menghitung skor **Sumbu X (Potensial)** dan **Sumbu Y (Kinerja)** menggunakan bobot parameter resmi Kepka BKN No. 411 Tahun 2025. Hasilnya langsung membuka **Ruang Kerja Pemetaan & Skenario Target Terpadu** yang memetakan titik koordinat ASN secara presisi pada matriks, menampilkan komponen terkuat/terlemah, menyediakan tuas simulasi target kenaikan kotak di layar yang sama, serta menghasilkan panduan operasional RHK/bukti dukung e-Kinerja, rencana aksi IDP, dan daftar cek perbaikan data di MyASN.

* **Audiens & Konteks Penggunaan**:

  * **ASN Individu (Struktural, Fungsional, Pelaksana)**: Mengukur kesiapan karier secara mandiri, memahami alasan mengapa posisi kotak mereka berada di area tertentu, menerjemahkan target skor menjadi langkah konkret di e-Kinerja BKN, dan menghilangkan stigma bahwa 9-Box adalah "label permanen".

  * **Atasan / Mentor & Tim Kepegawaian (BKPSDM / Biro SDM)**: Menggunakannya sebagai alat bantu sosialisasi visual agar pegawai memahami korelasi langsung antara kedisiplinan mengisi e-Kinerja, kelengkapan data MyASN, pemenuhan JP Diklat, dan peluang masuk Kelompok Rencana Suksesi (Kotak 7, 8, 9).

* **Hubungan Data Harian/Periodik e-Kinerja dengan Skoring SIMATA**:
  Dalam implementasi pengelolaan kinerja ASN (PermenPANRB No. 6 Tahun 2022 dan Peraturan BKN No. 2 Tahun 2026), SIMATA 9-Box **tidak menjumlahkan jumlah input aktivitas harian mentah secara langsung**, melainkan memetakan **predikat evaluasi kinerja periodik/tahunan** (Sumbu Y) terhadap **kapasitas potensial** (Sumbu X). Namun, konsistensi pengisian Rencana Aksi harian/bulanan, pengunggahan tautan bukti dukung (*evidence*), dan dialog kinerja berkelanjutan di e-Kinerja berfungsi sebagai prasyarat objektif agar pejabat penilai dapat menetapkan predikat kinerja *Baik* maupun *Sangat Baik* secara akuntabel.

* **Nilai Utama & Spesifikasi Logika Bobot Skoring (Kepka BKN No. 411 Tahun 2025 & PermenPANRB No. 20 Tahun 2025)**:
  Seluruh input mentah dinormalisasi secara eksplisit ke skala terstandar `0–100` sebelum dikalikan bobot komponen agar bebas dari pencampuran skala:

  1. **Sumbu Y — Kinerja (Total Bobot `100%`, Skala `0–100`)**:

     * **Kinerja Utama (`60%`)**: Konversi predikat evaluasi kinerja tahunan pada e-Kinerja / ASN Digital:

       * `Sangat Baik` = `100`

       * `Baik` = `80`

       * `Butuh Perbaikan` = `60`

       * `Kurang` = `40`

       * `Sangat Kurang` = `20`
         *(Tersedia opsi konversi eksplisit jika pengguna memasukkan rata-rata nilai kuantitatif periodik).*

     * **Kinerja Penguat (`40%`)**: Setiap sub-indikator dinormalisasi ke skala `0–100` sebelum dikalikan bobotnya (`15% + 15% + 10% = 40%`):

       * **Penghargaan / Prestasi Kerja (`15%`)**: Riwayat penghargaan resmi dalam kurun waktu **5 tahun terakhir** (dinormalisasi berdasarkan tingkat instansi, nasional, atau internasional).

       * **Penugasan Tim Kerja & Inovasi (`15%`)**: Keikutsertaan aktif sebagai ketua/anggota tim kerja lintas unit/strategis serta implementasi inovasi terukur.

       * **Umpan Balik Kinerja 360° (`10%`)**: Hasil penilaian perilaku kerja (BerAKHLAK) dari atasan, rekan sejawat, dan bawahan yang dinormalisasi ke `0–100`.

  2. **Sumbu X — Potensial (Total Bobot `100%`, Skala `0–100`)**:

     * **Kompetensi (`40%`)**:

       * *Penilaian Kompetensi Manajerial, Sosial Kultural & Teknis (`20%`)*: Nilai hasil uji kompetensi resmi (dinormalisasi `0–100`) atau hasil rubrik estimasi situasional.

       * *Pengembangan Kompetensi / JP Diklat & Sertifikasi (`10%`)*: Pemenuhan standar minimal `20–24 JP` per tahun, pelatihan teknis/fungsional, dan sertifikasi kompetensi relevan.

       * *Pengalaman Jabatan (`10%`)*: Masa kerja dalam rumpun jabatan, keragaman penugasan/mutasi, serta riwayat penugasan sebagai `Plt.` / `Plh.`.

     * **Potensi (`25%`)**:

       * Pada pedoman BKN, penilaian potensi mengukur 8 aspek indikator (masing-masing berskala `0–5`, total skor mentah `0–40`). Mesin hitung menerapkan rumus normalisasi eksplisit:
         

         $$
         \text{Skor Potensi}_{0\text{–}100} = \left(\frac{\text{Total Skor 8 Indikator}_{0\text{–}40}}{40}\right) \times 100
         $$

       * Jika memilih **Mode Estimasi Mandiri**, skor dihitung dari kuesioner situasional ASN yang dikalibrasi ke skala yang sama dan ditandai label transparan *"Estimasi Mandiri"*.

     * **Kualifikasi (`20%`)**:

       * *Jenjang Pendidikan Formal (`10%`)*: Konversi jenjang pendidikan terakhir yang tercatat di SIASN (`SMA/Sederajat`, `D-III`, `D-IV/S-1`, `S-2/Spesialis`, `S-3`).

       * *Kesesuaian / Linieritas Bidang Ilmu (`10%`)*: Tingkat kesesuaian program studi dengan kualifikasi syarat jabatan/rumpun tugas saat ini.

     * **Integritas & Moralitas (`15%`)**:

       * Rekam jejak disiplin pegawai sesuai **PP No. 94 Tahun 2021** (`100` jika bersih dari hukuman disiplin aktif, dengan pengurangan skor terukur apabila terdapat riwayat hukuman disiplin ringan, sedang, atau berat).

  3. **Aturan Ambang Batas (*Boundary Rule*) & Pemetaan Matriks 9-Box**:

     * Menggunakan batas inklusif pada batas bawah kategori di atasnya agar titik pada garis batas tidak ambigu:

       * **Rendah / Di Bawah Ekspektasi (`LOW`)**: `< 60` (`0 <= skor < 60`)

       * **Menengah / Sesuai Ekspektasi (`MID`)**: `60` hingga `< 80` (`60 <= skor < 80`)

       * **Tinggi / Di Atas Ekspektasi (`HIGH`)**: `>= 80` (`80 <= skor <= 100`)

     * **Pemetaan Koordinat `(X = Potensial, Y = Kinerja)` ke Kotak 1–9**:

       * **Kotak 9**: Kinerja Tinggi (`>= 80`) × Potensial Tinggi (`>= 80`) — *Kelompok Rencana Suksesi Utama*

       * **Kotak 8**: Kinerja Tinggi (`>= 80`) × Potensial Menengah (`60–<80`) — *Kelompok Rencana Suksesi*

       * **Kotak 7**: Kinerja Menengah (`60–<80`) × Potensial Tinggi (`>= 80`) — *Kelompok Rencana Suksesi*

       * **Kotak 6**: Kinerja Tinggi (`>= 80`) × Potensial Rendah (`< 60`)

       * **Kotak 5**: Kinerja Menengah (`60–<80`) × Potensial Menengah (`60–<80`)

       * **Kotak 4**: Kinerja Rendah (`< 60`) × Potensial Tinggi (`>= 80`)

       * **Kotak 3**: Kinerja Menengah (`60–<80`) × Potensial Rendah (`< 60`)

       * **Kotak 2**: Kinerja Rendah (`< 60`) × Potensial Menengah (`60–<80`)

       * **Kotak 1**: Kinerja Rendah (`< 60`) × Potensial Rendah (`< 60`)

     * **Catatan Regulasi Instansi & Uji Kompetensi Teknis**: Menyertakan informasi bahwa instansi pusat/daerah dapat memiliki penyesuaian teknis melalui Peraturan Manajemen Talenta Instansi sepanjang mengacu pada kerangka BKN, serta kandidat pada **Kotak 7, 8, dan 9** (*Talent Pool*) tetap melalui penilaian kompetensi teknis tambahan oleh Komite Talenta saat pengisian jabatan target (PermenPANRB No. 20 Tahun 2025).

## 2. Pengalaman Pengguna & Desain Visual

### Alur Utama Pengguna (Zero-State hingga Ruang Kerja Terpadu)

1. **Eksplorasi Panduan Interaktif 9-Box (Halaman Beranda / Panduan)**:

   * Pengguna langsung disambut tata letak dua zona (*Two-Zone Interactive Stage*): di sisi kiri/utama tampil **Matriks 9-Box SIMATA Interaktif** berskala penuh; di sisi kanan tampil panel penjelas kontekstual.

   * Mengklik kotak mana pun (Kotak 1–9) langsung menampilkan definisi resmi, kriteria ambang X/Y (`< 60`, `60–<80`, `>= 80`), kategori (*Talent Pool* / Pengembangan / Pembinaan), tindak lanjut kebijakan instansi, serta pelurusan miskonsepsi umum ASN (termasuk penjelasan hubungan aktivitas harian e-Kinerja vs predikat evaluasi periodik).

   * Tersedia ringkasan bobot penilaian Kepka BKN 411/2025 dan tombol CTA langsung menuju simulator.

2. **Pintu Masuk & Wizard Simulasi 3 Langkah Inti (Dengan Pra-Cek Kesiapan & Auto-Save)**:

   * **Pra-Cek Kesiapan Data & Preset Cepat**: Sebelum memulai formulir, pengguna melihat ringkasan 3 data kunci yang perlu disiapkan dari **MyASN / e-Kinerja** (predikat SKP terakhir, rekap JP Diklat, dan skor asesmen/CACT jika ada). Pengguna dapat memilih **Mulai dari Nol** atau memuat **Contoh Profil Jabatan** (*JPT / Administrator*, *Jabatan Fungsional*, atau *Pelaksana*) untuk mencoba simulasi dalam hitungan detik. Seluruh perubahan otomatis tersimpan sebagai draf lokal (`localStorage`).

   * **Langkah 1 — Profil, Kualifikasi & Rekam Jejak Dasar**: Mengisi identitas kerja (label simulasi, nama/inisial opsional, status PNS/PPPK, kelompok jabatan), tingkat pendidikan formal, kesesuaian/linieritas bidang ilmu, serta status rekam jejak disiplin PP No. 94 Tahun 2021.

   * **Langkah 2 — Sumbu Y (Kinerja Utama & Kinerja Penguat)**: Memilih predikat SKP/e-Kinerja terakhir (`60%`), riwayat penghargaan/inovasi 5 tahun terakhir (`15%`), keikutsertaan tim kerja strategis (`15%`), serta penilaian umpan balik perilaku 360° (`10%`).

   * **Langkah 3 — Sumbu X (Kompetensi, Potensi & Pengembangan)**:

     * Toggle pilihan **Mode Nilai Resmi BKN** (memasukkan angka skor asesmen CACT/Assessment Center skala `0–40` atau `0–100` & uji kompetensi) atau **Mode Estimasi Mandiri** (8 butir rubrik situasi kerja nyata ASN yang dikalibrasi secara transparan).

     * Input pemenuhan JP Diklat tahun berjalan serta pengalaman jabatan/mutasi/Plt.

3. **Ruang Kerja Hasil Pemetaan, Skenario Target & Asisten Operasional e-Kinerja (*Live Workspace*)**:

   * Begitu Langkah 3 selesai, pengguna masuk ke **Ruang Kerja Terpadu** (tata letak split dua zona tanpa perlu berpindah tab):

     * **Zona Kiri (Visualisasi Matriks 9-Box Langsung)**: Menampilkan posisi koordinat saat ini `(X, Y)` beserta indikator *Confidence Level*, dilengkapi sakelar mode untuk mengaktifkan **Simulasi Target (*What-If*)** yang memunculkan titik proyeksi kedua dan garis panah perpindahan kotak secara seketika.

     * **Zona Kanan (Panel Kontrol Target, Asisten e-Kinerja & Rencana Aksi)**:

       1. *Tuas Skenario Target (What-If)*: Slider/pilihan intervensi realistis yang diurutkan berdasarkan kenaikan poin tercepat (*Marginal Gain per Effort*), seperti menaikkan predikat SKP, melengkapi 20+ JP Diklat, atau mengikuti *Assessment Center*, disertai kalkulasi *gap analysis* menuju **Kotak 7, 8, atau 9 (*Talent Pool*)**. Setiap tuas Sumbu Y menyertakan catatan prasyarat bahwa peningkatan predikat kinerja harus ditopang oleh pemenuhan ekspektasi RHK, bukti dukung memadai, dan dialog kinerja yang konsisten.

       2. *Asisten Operasional e-Kinerja (e-Kinerja Action & Evidence Builder)*: Panel kontekstual (*context-aware*) yang otomatis menyesuaikan isi berdasarkan tuas *What-If* yang aktif. Jika pengguna menggeser tuas Sumbu Y (misalnya menaikkan predikat SKP dari *Baik* ke *Sangat Baik*, menambah tim kerja lintas unit, atau inovasi), panel ini langsung menghasilkan 3 alat bantu siap pakai:

          * **Generator Draf RHK & Rencana Aksi Periodik**: Templat kalimat RHK Utama/Tambahan dan penjabaran Rencana Aksi bulanan/triwulanan sesuai kelompok jabatan pengguna (dengan tombol *Salin Teks* satu klik untuk ditempel ke `kinerja.bkn.go.id`), membedakan secara tegas indikator standar (*Baik*) vs indikator melampaui ekspektasi/inovasi (*Sangat Baik*).

          * **Panduan & Checklist Bukti Dukung (*Evidence Packaging*)**: Daftar dokumen bukti dukung spesifik per tuas aktif (misalnya laporan capaian terverifikasi, dokumen inovasi/SOP, SK Tim Kerja lintas unit, piagam penghargaan, atau catatan tindak lanjut perilaku BerAKHLAK) yang siap diunggah ke menu *Pengisian Eviden dan Lihat Hasil*.

          * **Kartu Persiapan Dialog Kinerja (*Dialog Kinerja Cheat-Sheet*)**: Poin diskusi terstruktur untuk dibawa ASN saat dialog awal periode (klarifikasi kriteria terukur *"Di Atas Ekspektasi"*) dan evaluasi periodik (laporan progres Rencana Aksi serta mitigasi kendala lapangan).

       3. *Rencana Aksi Terprioritas (Top 3 Quick Wins IDP & Checklist MyASN)*: Menampilkan 3 rekomendasi IDP paling berdampak (khususnya saat pengguna menggeser tuas Sumbu X seperti pemenuhan JP Diklat atau uji kompetensi) yang langsung terhubung dengan item pemutakhiran data di **MyASN / SIASN & e-Kinerja**.

       4. *Rincian Transparan Skor X & Y*: Tabel angka tabular bobot per sub-komponen yang dapat dibuka/tutup (*collapsible*) untuk audit mandiri.

4. **Riwayat Simulasi Cloud & Cetak Laporan PDF A4**:

   * Pada bilah atas Ruang Kerja Hasil, tersedia tombol **Simpan ke Riwayat Akun** (satu klik untuk pengguna yang sudah login Google via Firebase Auth, atau memicu pop-up login lalu otomatis menyimpan draf lokal ke Cloud Firestore) dan tombol **Cetak / Simpan PDF**.

   * Tata letak cetak PDF A4 secara otomatis menyertakan bagian lampiran **Panduan Operasional RHK, Bukti Dukung e-Kinerja & Poin Dialog Kinerja** yang selaras dengan target skenario *What-If* pengguna sehingga dapat dicetak sebagai pegangan kerja harian/periodik.

   * Halaman **Riwayat** menampilkan daftar simulasi tersimpan antar periode, perbandingan tren skor X & Y, serta tombol muat ulang ke Ruang Kerja atau hapus catatan.

### Identitas Visual & Sistem Desain

* **Arah Estetika**: Portal Resmi Instansi Pemerintah Modern (*Institutional Editorial & Interactive Sandbox*). Mengedepankan kewibawaan, kejelasan data, dan ketenangan visual tanpa ornamen berlebihan atau elemen bergaya gim yang kekanak-kanakan.

* **Palet Warna (Disiplin 60-30-10)**:

  * *60% Kanvas Netral*: Latar terang bersih `--background` (`#F8FAFC`) dan permukaan kartu putih murni `--surface` (`#FFFFFF`).

  * *30% Permukaan Struktural*: Biru Navy Instansi `--navy` (`#0F2744`) untuk header institusional dan penekanan struktural, garis pemisah tipis (`#E2E8F0`), serta tipografi slate gelap (`#0F172A` & `#475569`).

  * *10% Aksen & Status Semantik*: Emas Instansi `--gold` (`#B4861C` / `#D4A12A`) untuk penanda utama, CTA prioritas, dan sorotan *Talent Pool* (Kotak 7–9); warna semantik Hijau Zamrud (`#0F766E` / `#15803D`), Kuning Amber (`#B45309`), dan Merah Marun (`#B91C1C`) digunakan **selalu berpasangan dengan label teks eksplisit** (tidak mengandalkan warna semata demi aksesibilitas WCAG AA).

* **Tipografi & Hierarki (Aturan 2+1 Font)**:

  * *Display / Judul*: `Plus Jakarta Sans` (SemiBold 600 / Bold 700, `text-wrap: balance`) untuk kesan resmi, modern, dan sangat ramah pembacaan bahasa Indonesia.

  * *Teks Isi / Formulir*: `Public Sans` (Regular 400 / Medium 500, ukuran 15–16px, tinggi baris 1.6) — tipografi standar portal layanan publik yang dirancang khusus untuk keterbacaan formulir dan tabel regulasi.

  * *Angka Skor & Bobot*: `IBM Plex Mono` dengan `tabular-nums` wajib pada seluruh nilai skor, bobot persentase, ambang batas, dan tabel riwayat agar angka sejajar vertikal tanpa bergeser saat slider digerakkan.

* **Struktur Komponen & Spasial**:

  * *Kontrak Bilah Atas (3 Zona)*: Merek satu baris di kiri (`Lentera SIMATA`), 3 tautan navigasi ringkas satu baris di tengah (`Panduan 9-Box`, `Simulator & Target`, `Riwayat`), dan 1 tombol aksi utama di kanan (`Masuk Akun` / menu akun saat sudah login).

  * *Kedalaman Elevasi Tunggal & Tanpa Pill Berlebih*: Menggunakan batas garis tipis `1px` dan ruang kosong lapang tanpa menumpuk kartu di dalam kartu, tanpa garis aksen kiri tebal, dan tanpa lencana *pill* untuk metadata statis (menggunakan pemisah tipografi `·`).

  * *Responsif & Interaksi Cepat*: Transisi halus $\le 200\text{ms}$ hanya pada properti `transform`/`opacity`; seluruh kontrol interaktif memenuhi target sentuh minimal `40px` pada desktop dan `44px` pada ponsel.

## 3. Keputusan Produk Utama & Pertimbangan (*Trade-Offs*)

* **Keputusan 1: Mesin Hitung Deterministik Berbasis Kepka BKN No. 411 Tahun 2025 (Bukan Skor Generik)**

  * *Pendekatan Dipilih*: Mengimplementasikan rumus bobot transparan per sub-komponen dengan normalisasi eksplisit ke skala `0–100` (Sumbu Y: `60%` Kinerja Utama + `40%` Kinerja Penguat; Sumbu X: `40%` Kompetensi + `25%` Potensi + `20%` Kualifikasi + `15%` Integritas & Moralitas) beserta aturan batas inklusif (`< 60`, `60–<80`, `>= 80`).

  * *Mengapa*: ASN sering skeptis terhadap "kotak hitam". Dengan memperlihatkan rumus bobot resmi secara terbuka, menormalisasi skor potensi 8 indikator (`0–40` ke `0–100`), dan memperhitungkan faktor nyata seperti linieritas ijazah, pemenuhan JP Diklat, pengalaman Plt., serta catatan disiplin PP 94/2021, hasil simulasi terasa kredibel dan edukatif.

  * *Alternatif yang Dipertimbangkan*: Kuis kepribadian singkat atau estimasi berbasis AI bebas — ditolak karena berisiko menghasilkan angka yang tidak konsisten dengan pedoman BKN.

* **Keputusan 2: Penyatuan Hasil Pemetaan, Skenario *What-If* & Asisten Operasional e-Kinerja dalam Satu Ruang Kerja**

  * *Pendekatan Dipilih*: Menggabungkan visualisasi hasil simulasi dengan kontrol skenario target (*What-If*) serta modul **Asisten Operasional e-Kinerja (*e-Kinerja Action & Evidence Builder*)** dalam satu layar terpadu (*Live Workspace*) setelah wizard 3 langkah selesai, serta memangkas jumlah item navigasi utama menjadi 3 tautan bersih.

  * *Mengapa*: ASN yang melihat dirinya berada di Kotak 4, 5, atau 6 tidak hanya bertanya *"Berapa poin yang kurang?"*, tetapi juga *"Kalimat RHK, bukti dukung, dan bahan dialog kinerja apa yang harus saya siapkan di e-Kinerja agar predikat saya naik?"*. Menyediakan templat operasional yang otomatis sinkron dengan tuas *What-If* membuat simulasi langsung dapat dieksekusi dalam pekerjaan sehari-hari.

  * *Alternatif yang Dipertimbangkan*: Memberikan rekomendasi umum tanpa templat RHK/bukti dukung atau memisahkan halaman skenario ke tab terpisah — ditolak karena kurang operasional bagi ASN pelaksana/fungsional dan menambah langkah klik.

* **Keputusan 3: Mode Ganda Asesmen + Preset Cepat + Auto-Save Lokal Sebelum Cloud Sync**

  * *Pendekatan Dipilih*: Menyediakan preset contoh profil jabatan, sakelar *Mode Resmi* vs *Mode Estimasi Mandiri* (dengan label *Confidence Level*), penyimpanan draf otomatis di `localStorage` untuk tamu, serta sinkronisasi opsional ke **Firebase Auth (Login Google)** dan **Cloud Firestore** untuk riwayat lintas perangkat.

  * *Mengapa*: Meminimalkan hambatan adopsi saat sosialisasi/bimtek massal (peserta bisa mencoba dengan 1 klik preset dan aman dari *refresh* browser), sekaligus menjaga integritas data bagi ASN yang menyimpan rekam jejak karier jangka panjang.

  * *Alternatif yang Dipertimbangkan*: Wajib login di halaman depan atau memaksa input angka resmi saja — ditolak karena menghalangi mayoritas ASN pemula mencoba simulasi.

* **Keputusan 4: Ekspor Laporan PDF via Tata Letak Cetak Native A4 (Termasuk Lampiran Operasional e-Kinerja)**

  * *Pendekatan Dipilih*: Menyusun tampilan khusus cetak (`@media print`) dengan tipografi dokumen dinas yang bersih, grafik vektor Matriks 9-Box yang tajam saat dicetak, serta lampiran otomatis rencana aksi e-Kinerja, daftar bukti dukung, dan poin dialog kinerja dari skenario target aktif.

  * *Mengapa*: Menghasilkan dokumen PDF vektor yang sangat tajam (teks dapat diseleksi, grafik tidak buram), cepat, andal di semua perangkat ASN tanpa risiko gagal unduh akibat pustaka *screenshot* berat, sekaligus dapat dibawa langsung sebagai bahan dialog kinerja dengan atasan.

## 4. Arsitektur Teknis & Strategi Data *(Referensi Teknis)*

### Diagram Arsitektur & Hierarki Komponen

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     Bilah Navigasi Instansi (3 Zona)                    │
│   [Lentera SIMATA]     [Panduan 9-Box · Simulator & Target · Riwayat] [Akun]│
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
         ┌───────────────────────────┼───────────────────────────┐
         ▼                           ▼                           ▼
┌─────────────────────┐   ┌─────────────────────────────────┐   ┌─────────────────────┐
│  1. Panduan 9-Box   │   │    2. Simulator & Ruang Kerja    │   │ 3. Riwayat & Laporan│
│ (Eksplorasi Kotak) │   │    (Wizard 3 Langkah + Hasil)   │   │ (Cloud + Cetak A4)  │
│                     │   │                                 │   │                     │
│ • Matriks 3×3 Klik  │   │ [Pra-Cek & Preset Jabatan]      │   │ • Firebase Auth     │
│ • Detail Tindak     │   │  └─► Langkah 1: Profil & Kualif.│   │   & Firestore Sync  │
│   Lanjut & Mitos    │   │  └─► Langkah 2: Sumbu Y Kinerja │   │ • Tren Skor X & Y   │
│ • Transparansi      │   │  └─► Langkah 3: Sumbu X Potensi │   │ • Tata Letak Cetak  │
│   Bobot Kepka 411   │   │  └─► Ruang Kerja Hasil Terpadu: │   │   A4 Native PDF     │
└─────────────────────┘   │      • Matriks 9-Box Dual-Dot   │   │   (+ Lampiran RHK & │
                          │      • Tuas What-If Real-Time   │   │    Bukti Dukung)    │
                          │      • Asisten Operasional      │   └──────────┬──────────┘
                          │        e-Kinerja (RHK, Eviden,  │              │
                          │        Dialog Kinerja)          │              │
                          │      • Top 3 Quick Wins IDP &   │              │
                          │        Checklist MyASN/SIASN    │              │
                          └────────────────┬────────────────┘              │
                                           │                               │
                                           ▼                               ▼
                          ┌───────────────────────────────────────────────────────────┐
                          │   Mesin Kalkulasi SIMATA & Pembangun Rencana e-Kinerja    │
                          │ • Normalisasi Skala 0–100 & Potensi (0–40 → 0–100)        │
                          │ • Pemetaan Kotak 1–9 + Confidence + IDP Marginal Gain     │
                          │ • Generator Templat RHK, Bukti Dukung & Dialog Kinerja    │
                          │ • Auto-Save Lokal (localStorage) ↔ Cloud Firestore        │
                          └───────────────────────────────────────────────────────────┘

```

### Referensi Struktur Modul Kalkulasi (`simataScoringEngine.ts`)

```
export type Level3 = "LOW" | "MID" | "HIGH";

export function clamp100(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function classifyScore(score: number): Level3 {
  const clamped = clamp100(score);
  if (clamped >= 80) return "HIGH";
  if (clamped >= 60) return "MID";
  return "LOW";
}

export function mapToNineBox(scoreX: number, scoreY: number): number {
  const x = classifyScore(scoreX);
  const y = classifyScore(scoreY);

  if (y === "HIGH" && x === "HIGH") return 9;
  if (y === "HIGH" && x === "MID") return 8;
  if (y === "MID" && x === "HIGH") return 7;
  if (y === "HIGH" && x === "LOW") return 6;
  if (y === "MID" && x === "MID") return 5;
  if (y === "LOW" && x === "HIGH") return 4;
  if (y === "MID" && x === "LOW") return 3;
  if (y === "LOW" && x === "MID") return 2;
  return 1;
}

// Normalisasi skor potensi 8 indikator BKN (0-40) ke skala 0-100
export function normalizePotensiRaw40(rawScore40: number): number {
  const clamped40 = Math.max(0, Math.min(40, rawScore40));
  return Number(((clamped40 / 40) * 100).toFixed(2));
}

// Sumbu Y: Kinerja Utama (60%) + Kinerja Penguat (40% = 15% + 15% + 10%)
export function calcPerformanceY(params: {
  skpScore: number;         // 0-100 (konversi predikat e-Kinerja)
  awardScore: number;       // 0-100 (penghargaan 5 tahun terakhir)
  teamWorkScore: number;    // 0-100 (tim kerja lintas unit / inovasi)
  feedback360Score: number; // 0-100 (umpan balik perilaku 360°)
}): number {
  const kinerjaUtama = clamp100(params.skpScore);
  const kinerjaPenguat =
    clamp100(params.awardScore) * (15 / 40) +
    clamp100(params.teamWorkScore) * (15 / 40) +
    clamp100(params.feedback360Score) * (10 / 40);

  return Number((kinerjaUtama * 0.6 + kinerjaPenguat * 0.4).toFixed(2));
}

// Sumbu X: Kompetensi (40%) + Potensi (25%) + Kualifikasi (20%) + Integritas (15%)
export function calcPotentialX(params: {
  competencyAssessmentScore: number; // 0-100 (bobot 20%)
  jpDevelopmentScore: number;        // 0-100 (bobot 10%)
  jobExperienceScore: number;        // 0-100 (bobot 10%)
  potentialScore100: number;         // 0-100 (bobot 25%)
  educationLevelScore: number;       // 0-100 (bobot 10%)
  degreeLinearityScore: number;      // 0-100 (bobot 10%)
  integrityScore: number;            // 0-100 (bobot 15%)
}): number {
  const kompetensi =
    clamp100(params.competencyAssessmentScore) * (20 / 40) +
    clamp100(params.jpDevelopmentScore) * (10 / 40) +
    clamp100(params.jobExperienceScore) * (10 / 40);

  const potensi = clamp100(params.potentialScore100);

  const kualifikasi =
    clamp100(params.educationLevelScore) * (10 / 20) +
    clamp100(params.degreeLinearityScore) * (10 / 20);

  const integritas = clamp100(params.integrityScore);

  return Number(
    (
      kompetensi * 0.4 +
      potensi * 0.25 +
      kualifikasi * 0.2 +
      integritas * 0.15
    ).toFixed(2)
  );
}

```

### Modul Pembangun Rencana Operasional e-Kinerja (`eKinerjaActionBuilder.ts`)

* **Input Kontekstual**: Menerima `jobGroup` (`JPT`, `Administrator`, `Pengawas`, `Fungsional`, `Pelaksana`), `currentInput` (kondisi saat ini), dan `whatIfOverrides` (perubahan pada Sumbu Y: predikat SKP, penghargaan/inovasi, tim kerja lintas unit, dan umpan balik 360°).
* **Output Terstruktur (`EKinerjaOperationalPlan`)**:
  1. `activePerformanceLevers`: Daftar tuas Sumbu Y yang mengalami peningkatan pada skenario target beserta prasyarat regulasinya.
  2. `rhkTemplates`: Array draf kalimat **Rencana Hasil Kerja (Utama / Tambahan)**, **Indikator Kinerja Individu (Kuantitas / Kualitas / Waktu)**, dan **Rencana Aksi Periodik** yang disesuaikan dengan kelompok jabatan pengguna.
  3. `evidenceChecklist`: Daftar dokumen bukti dukung spesifik (*file* laporan terverifikasi, dokumen inovasi/SOP, SK Tim Kerja, piagam penghargaan, catatan tindak lanjut BerAKHLAK) yang harus diunggah tautannya ke menu *Pengisian Eviden dan Lihat Hasil*.
  4. `dialogKinerjaPrompts`: Poin diskusi siap pakai untuk **Dialog Ekspektasi Awal Periode** dan **Dialog Evaluasi Periodik** bersama pejabat penilai.

### Model Data & Manajemen State

1. **Profil & Input Simulasi (`AsnSimulationInput`)**:

   * *Identitas & Kualifikasi (Langkah 1)*: Label simulasi (mis. *"Evaluasi Q4 2026"*), nama/inisial opsional, status ASN (`PNS` / `PPPK`), kategori jabatan (`JPT`, `Administrator`, `Pengawas`, `Fungsional`, `Pelaksana`), jenjang fungsional (opsional), tipe instansi (`Pusat` / `Daerah`), jenjang pendidikan formal (`SMA/D3/D4-S1/S2/S3`), kesesuaian bidang ilmu, dan status rekam jejak disiplin PP No. 94 Tahun 2021 (`Bersih`, `Ringan`, `Sedang`, `Berat`).

   * *Data Sumbu Y — Kinerja (Langkah 2)*: Predikat SKP terakhir (`Sangat Baik` s.d. `Sangat Kurang`), skor penghargaan/inovasi 5 tahun terakhir, skor keterlibatan tim kerja strategis, serta skor umpan balik 360°.

   * *Data Sumbu X — Kompetensi & Potensi (Langkah 3)*: Mode asesmen (`resmi` | `estimasi`), nilai kompetensi resmi atau skor 4 butir rubrik kompetensi, nilai potensi resmi (skala `0–40` atau `0–100`) atau skor 4 butir rubrik potensi, pemenuhan JP Diklat tahunan, serta rekam jejak pengalaman jabatan/Plt.

   * *Progres Daftar Cek MyASN*: Peta status centang untuk item wajib sinkronisasi data SIASN/MyASN & e-Kinerja yang terhubung langsung dengan peringatan potensi penurunan skor bila data belum dimutakhirkan.

2. **Hasil Pemetaan & State Ruang Kerja (`TalentMappingResult` & `WhatIfState`)**:

   * Dihitung secara deterministik dari input: `scoreX` (`0–100`), `scoreY` (`0–100`), `talentScore` (gabungan), `levelX` (`LOW` | `MID` | `HIGH`), `levelY` (`LOW` | `MID` | `HIGH`), `boxNumber` (`1`–`9`), `boxCategory` (*Talent Pool* / Pengembangan / Pembinaan), `isEstimated` & `confidenceScore` (`0–100%`), daftar *Top 3 Quick Wins* IDP berdasarkan *Marginal Gain per Effort*, serta selisih poin (*gap analysis*) ke Kotak 7, 8, dan 9.

   * `whatIfOverrides` menyimpan perubahan simulasi target secara terpisah dari input asli dan otomatis memicu pembaruan pada `EKinerjaOperationalPlan` setiap kali tuas Sumbu Y diubah.

3. **Persistensi Lokal & Cloud Firestore (`users/{uid}/simulations/{simId}`)**:

   * Setiap perubahan pada wizard maupun target skenario otomatis disimpan ke `localStorage` (`lentera_simata_draft_v1`) agar sesi tamu aman dari *refresh* halaman.

   * Saat pengguna masuk dengan Google (Firebase Auth) dan menekan **Simpan ke Riwayat Akun**, dokumen disimpan ke `users/{uid}/simulations/{simId}` dengan field `ownerUid`, `label`, `createdAt`, `updatedAt`, ringkasan `boxNumber`, `scoreX`, `scoreY`, `isEstimated`, `confidenceScore`, serta payload `input`, `whatIfOverrides`, dan `myAsnChecklist` yang tervalidasi ukuran dan skemanya.

   * Aturan keamanan Firestore (`firestore.rules`) membatasi seluruh operasi baca/tulis/hapus secara ketat hanya kepada pemilik dokumen terautentikasi (`request.auth.uid == userId`), dengan validasi tipe data, batas panjang string, serta kuota pembacaan efisien (`limit` kueri riwayat).

### Pemetaan Interaksi & Transisi State

* **Pemilihan Kotak pada Panduan**: Mengklik kotak `1`–`9` memperbarui state `selectedGuideBox` dan menyinkronkan panel detail di sisi kanan seketika (termasuk navigasi keyboard untuk aksesibilitas).

* **Pra-Cek & Wizard 3 Langkah**: Memilih preset contoh jabatan langsung mengisi `AsnSimulationInput` dengan profil realistis; perpindahan antar langkah memvalidasi kelengkapan input wajib sambil menyimpan draf ke `localStorage`.

* **Ruang Kerja Hasil, Skenario Target & Asisten e-Kinerja**: Menyelesaikan Langkah 3 langsung membuka Ruang Kerja Hasil. Mengaktifkan sakelar **Simulasi Target (*What-If*)** dan menggeser kontrol intervensi memperbarui `whatIfOverrides` secara *real-time*, menggerakkan titik proyeksi kedua pada Matriks 9-Box, serta menyegarkan draf RHK, daftar bukti dukung, dan kartu dialog kinerja pada modul `eKinerjaActionBuilder.ts`.

* **Sinkronisasi Riwayat & Penanganan Error**: Saat pengguna menyimpan atau memuat riwayat, UI menampilkan status pemuatan (*loading skeleton*), kondisi kosong (*empty state*) yang jelas dengan CTA *"Mulai Simulasi Pertama"*, notifikasi konfirmasi singkat, serta penanganan error terstruktur jika terjadi kendala jaringan atau izin akses Firestore.

* **Alur Cetak Laporan PDF**: Mengklik **Cetak / Simpan PDF** mengaktifkan tampilan laporan A4 yang terstruktur—lengkap dengan lampiran rencana aksi e-Kinerja dan daftar bukti dukung—lalu memicu dialog cetak browser secara bersih tanpa merusak state simulasi aktif.