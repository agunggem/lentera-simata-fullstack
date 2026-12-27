# Implementation Plan: Optimalisasi Asisten e-Kinerja pada Lentera SIMATA v2.1.0

Pengelolaan kinerja Aparatur Sipil Negara (ASN) tidak lagi berdiri sebagai administrasi tahunan yang terpisah, melainkan menjadi fondasi langsung bagi pemetaan talenta, konversi angka kredit, pembayaran tunjangan, dan percepatan layanan kepegawaian nasional. Pada aplikasi **Lentera SIMATA v2.1.0**, komponen **Kinerja Utama** yang bersumber dari predikat Sasaran Kinerja Pegawai (SKP) dan e-Kinerja menyumbang bobot **60%** pada **Sumbu Y — Kinerja** dalam matriks **9-Box Manajemen Talenta ASN (SIMATA BKN)** sesuai Keputusan Kepala BKN Nomor 411 Tahun 2025. Modul `eKinerjaActionBuilder.ts` yang telah tersedia saat ini menghasilkan draf Rencana Hasil Kerja (RHK), rencana aksi untuk lima kelompok jabatan ASN, daftar bukti dukung (*Evidence Packaging*), dan kartu persiapan dialog kinerja yang terhubung ke tuas simulasi *What-If*.

Dokumen rencana implementasi ini merancang perluasan modul Asisten e-Kinerja pada Lentera SIMATA v2.1.0 agar mampu memandu pengguna ASN secara menyeluruh dari **fase pra-tindakan**, **fase saat tindakan**, hingga **fase pasca-tindakan**. Seluruh rancangan antarmuka, skema tipe data TypeScript, aturan keamanan Cloud Firestore, dan daftar uji coba disusun selaras dengan regulasi terbaru—mencakup **Peraturan BKN Nomor 2 Tahun 2026**, **PermenPANRB Nomor 6 Tahun 2022**, **PermenPANRB Nomor 20 Tahun 2025**, serta **Surat Edaran Kepala BKN Nomor 18 Tahun 2024**—agar siap diterapkan langsung di lingkungan pengembangan **Google AI Studio**.

---

## 1. Landasan Regulasi dan Peta Integrasi Ekosistem BKN

Pengembangan Asisten e-Kinerja harus mematuhi standar data, siklus penilaian, dan mekanisme pelaporan resmi Badan Kepegawaian Negara (BKN) agar keluaran panduan di Lentera SIMATA v2.1.0 dapat langsung diterapkan pada portal resmi `kinerja.bkn.go.id` maupun platform tunggal **ASN Digital**. Berdasarkan Peraturan BKN Nomor 2 Tahun 2026 yang diundangkan pada 8 April 2026, seluruh instansi pemerintah diwajibkan memanfaatkan Layanan e-Kinerja BKN melalui platform ASN Digital dalam jangka waktu paling lama 12 bulan sejak diundangkan.

Tabel berikut memetakan ketentuan dari setiap regulasi dan panduan resmi BKN ke dalam kebutuhan fitur operasional pada Lentera SIMATA v2.1.0.

| Sumber Regulasi / Panduan Resmi BKN | Ketentuan Kunci yang Diadopsi | Implementasi pada Asisten e-Kinerja |
| :--- | :--- | :--- |
| **Peraturan BKN No. 2 Tahun 2026** | Layanan e-Kinerja diakses melalui ASN Digital (Pasal 4); cakupan perencanaan, pelaksanaan/pemantauan/pembinaan (*coaching*, *mentoring*, konseling - Pasal 10), evaluasi periodik & tahunan (Pasal 11), serta pengajuan keberatan ke atasan Pejabat Penilai (Pasal 12). | Menambahkan verifikasi kesiapan ASN Digital pada fase Pra-Tindakan, log dokumentasi pembinaan pada fase Saat Tindakan, serta panduan telaah evaluasi dan pengajuan keberatan pada fase Pasca-Tindakan. |
| **PermenPANRB No. 6 Tahun 2022** | Siklus pengelolaan kinerja mencakup perencanaan dan klarifikasi ekspektasi, pemantauan dengan umpan balik berkelanjutan, evaluasi hasil kerja serta perilaku kerja, dan tindak lanjut. | Memisahkan perumusan hasil kerja dari aktivitas aksi, menyediakan pencatatan ekspektasi perilaku kerja konkret, dan mengaitkan umpan balik ke tindak lanjut periode berikutnya. |
| **SE Kepala BKN No. 18 Tahun 2024** | Menggantikan SE No. 11/2023; mengatur penamaan periode (`Periodik` Bulanan 1–14 / Triwulanan 1–4, serta `Tahunan`) dan parameter **Batas Pengisian** (*cutoff*) bagi pegawai maupun Pejabat Penilai. | Menyediakan konfigurator periode SKP sesuai standar BKN dan pengingat tenggat *Batas Pengisian* sebelum penutupan data periode berjalan. |
| **Publikasi BKN Fitur Kinerja Harian** | Fitur Kinerja Harian terintegrasi dengan SIASN dan SRIKANDI untuk meminimalisir input ganda, mendukung *Flexible Working Arrangement* (FWA), dan menjadi basis data objektif menuju penerapan nasional 2026. | Menambahkan templat log aktivitas kinerja harian yang tertaut langsung ke RHK periodik dan referensi nomor naskah/surat SRIKANDI. |
| **PermenPANRB No. 20 Tahun 2025 & Kepka BKN No. 411/2025** | Integrasi pemetaan 9-Box Manajemen Talenta ASN ke sistem informasi terintegrasi SIASN/SIMATA dengan bobot Kinerja Utama 60% pada Sumbu Y. | Menghubungkan hasil evaluasi e-Kinerja pada fase Pasca-Tindakan langsung ke kalkulator Sumbu Y dan rencana pengembangan **IDP (Model 70:20:10)**. |
| **E-Book Panduan Administrasi e-Kinerja ASN 2026** | Metodologi praktis *cascading* RHK, audit satu baris RHK, pemecahan *milestone* rencana aksi, indeks bukti dengan kendali versi (`draf` vs `final`), uji tautan, serta perhitungan rasio dan deviasi. | Menjadi kerangka inti bagi formulir terpandu, generator indeks bukti dukung, kalkulator deviasi tutup data, dan paket arsip periode pada PDF A4. |

Pemetaan di atas memastikan bahwa Lentera SIMATA v2.1.0 tidak sekadar berfungsi sebagai kalkulator skor simulasi, melainkan juga sebagai alat bantu kepatuhan prosedural yang menjembatani pekerjaan harian ASN dengan sistem talenta nasional.

---

## 2. Desain Alur Kerja Fase Pra-Tindakan: Kesiapan Akses, Cascading, dan Audit RHK

Sebagian besar kendala administratif pada Layanan e-Kinerja BKN terjadi sebelum pengisian RHK dimulai, seperti ketidaksesuaian pemetaan atasan penilai, kekeliruan memilih jenis periode, atau rumusan RHK yang masih berupa aktivitas sehingga sulit diverifikasi di akhir periode. Fase **Pra-Tindakan** dirancang sebagai gerbang persiapan sebelum pengguna membuka portal `kinerja.bkn.go.id`.

### 2.1 Verifikasi Platform ASN Digital dan Profil Penilai

Sebelum menyusun draf SKP, pengguna diarahkan melewati daftar periksa kesiapan akun dan profil kepegawaian. Mengacu pada E-Book Panduan Administrasi e-Kinerja ASN 2026 dan SE Kepala BKN Nomor 18 Tahun 2024, sistem menyediakan panduan langkah verifikasi yang mencakup empat pemeriksaan wajib:

1. **Kesiapan Akses Platform**: Memastikan akun **ASN Digital** (`asndigital.bkn.go.id` / `myasn.bkn.go.id`) aktif dan dapat mengakses tautan `https://kinerja.bkn.go.id`.
2. **Validasi Identitas, Unit, dan Jabatan**: Mencocokkan data NIP, unit kerja, serta kelompok jabatan (JPT, Administrator, Pengawas, Fungsional, atau Pelaksana) dengan Surat Pernyataan Melaksanakan Tugas (SPMT) atau penugasan aktif, khususnya bagi CPNS, PPPK, dan PPPK Paruh Waktu sesuai Pasal 6 ayat (2) Peraturan BKN Nomor 2 Tahun 2026.
3. **Pemeriksaan Pemetaan Pejabat Penilai Kinerja**: Memastikan atasan langsung yang tercantum pada profil aplikasi sesuai dengan penugasan berjalan. Apabila ditemukan perbedaan atau kendala teknis akses, Asisten e-Kinerja menyediakan templat catatan laporan kendala (mencantumkan periode, gejala, dan tangkapan layar yang disamarkan) untuk disampaikan kepada pengelola kepegawaian instansi atau kanal resmi **Helpdesk SIASN BKN** (`https://support-siasn.bkn.go.id`) sebelum pengajuan SKP dilakukan.
4. **Konfigurasi Periode SKP Standar BKN**: Pengguna memilih struktur periode sesuai SE Kepala BKN Nomor 18 Tahun 2024, yaitu **Periodik Bulanan** (angka 1 sampai 14), **Periodik Triwulanan** (angka 1 sampai 4), atau **Tahunan**, lengkap dengan tanggal mulai, tanggal akhir, dan tanggal **Batas Pengisian**.

### 2.2 Penurunan Kontribusi (Cascading) dan Pemisahan Peran

Untuk mencegah klaim ganda atas capaian unit kerja sebagai capaian individu, Asisten e-Kinerja menambahkan langkah *cascading* terstruktur sebelum pembuatan draf RHK. Mengacu pada model matriks pembagian peran dan hasil dalam Peraturan BKN Nomor 2 Tahun 2026 serta panduan E-Book 2026, pengguna diminta mengisi tiga elemen konteks:

* **Dokumen Sumber dan Versi**: Pencatatan sasaran unit atau hasil kerja pimpinan yang menjadi rujukan (misalnya dokumen rencana strategis unit versi disahkan atau notula dialog ekspektasi), termasuk penandaan apakah dokumen tersebut sudah disahkan atau masih dalam pembahasan.
* **Batas Kontribusi Individu**: Penegasan bagian spesifik yang menjadi tanggung jawab pegawai dan siapa pengguna akhir dari keluaran tersebut, sehingga hasil tim tidak tumpang tindih antarpegawai.
* **Kategori Hasil dan Ekspektasi Perilaku**: Penentuan klasifikasi RHK sebagai **Hasil Utama** atau **Hasil Tambahan**, disertai catatan contoh perilaku kerja konkret yang dapat diamati (mengikuti kerangka *Core Values* ASN) agar pimpinan dan pegawai memiliki acuan situasi yang sama saat dialog kinerja.

### 2.3 Audit Satu Baris RHK dan Uji Definisi Selesai

Setiap draf RHK yang dihasilkan oleh `eKinerjaActionBuilder.ts` untuk lima kelompok jabatan ASN wajib melewati **Audit Satu Baris RHK** otomatis sebelum siap disalin ke portal e-Kinerja. Logika validasi memeriksa empat syarat utama:

* **Pemisahan Hasil dan Aksi**: Mendeteksi kata kerja aktivitas (seperti "mengumpulkan" atau "menghadiri") pada kolom rumusan hasil dan menyarankan bentuk keluaran yang dapat diamati (misalnya "Tersedianya laporan layanan bulanan tervalidasi").
* **Kelengkapan Indikator, Satuan, dan Aturan Agregasi**: Memastikan setiap indikator memiliki target bernilai jelas, satuan konsisten (dokumen, layanan, hari kerja, atau persentase), sumber verifikasi, serta aturan agregasi (dijumlahkan per bulan, kumulatif, atau rasio pembilang/penyebut).
* **Definisi Selesai (Definition of Done)**: Mengunci syarat pengakuan hasil agar pemeriksa dapat membedakan status selesai, sedang dikerjakan, dan perlu koreksi—sebagai contoh, sebuah laporan hanya dihitung satu kali setelah berstatus *final tervalidasi*, bukan saat masih berstatus *draf*.
* **Sinkronisasi Tuas Sumbu Y**: Memastikan target RHK selaras dengan target predikat SKP (**Sangat Baik = 100**, **Baik = 80**, **Butuh Perbaikan = 60**) yang sedang disimulasikan pada tuas *What-If* di Lentera SIMATA.

Setelah seluruh pemeriksaan Pra-Tindakan terpenuhi, pengguna memiliki paket rencana RHK yang teraudit dan siap dieksekusi pada periode berjalan.

---

## 3. Desain Alur Kerja Fase Saat Tindakan: Eksekusi Periodik, Kinerja Harian, dan Indeks Bukti

Selama periode kinerja berlangsung, risiko terbesar bagi ASN adalah keterlambatan pengumpulan bukti menjelang tanggal *cutoff* atau penolakan bukti dukung akibat tautan tidak dapat diakses dan versi berkas yang membingungkan. Fase **Saat Tindakan** mendampingi eksekusi harian hingga pelaporan periodik.

### 3.1 Pengatur Rencana Aksi, Milestone, dan Batas Pengisian

Pengembangan pada `eKinerjaActionBuilder.ts` memperluas rencana aksi generik menjadi rangkaian langkah yang dapat dipantau secara operasional. Setiap RHK dapat dipecah menjadi beberapa aksi berurutan maupun berulang dengan atribut berikut:

* **Milestone dan Ketergantungan**: Penandaan titik capaian antara (misalnya pengumpulan data, rekonsiliasi selisih, penyusunan draf, dan validasi akhir) beserta identifikasi peran **Pelaksana**, **Pemilik Data**, dan **Pemeriksa**. Jika aksi kedua bergantung pada keluaran aksi pertama atau melibatkan unit lain, sistem menandai ketergantungan tersebut agar jadwal eskalasi dapat disiapkan lebih awal.
* **Penandaan Batas Pengisian (Cutoff)**: Menampilkan hitung mundur terhadap tanggal **Batas Pengisian** yang ditetapkan Admin e-Kinerja instansi sesuai SE Kepala BKN Nomor 18 Tahun 2024, dengan penekanan bahwa pengajuan validasi ke pemeriksa harus dijadwalkan beberapa hari kerja sebelum tanggal tutup data.
* **Status Progres dan Riwayat Penyesuaian**: Setiap aksi menggunakan status baku yang dapat ditelusuri, yaitu `belum_mulai`, `berjalan`, `menunggu_validasi`, `selesai`, dan `perlu_koreksi`. Apabila terjadi perubahan penugasan atau keterlambatan pemeriksa, pengguna dapat mencatat penyesuaian rencana aksi beserta alasan, tanggal perubahan, pihak yang menyepakati, dan dampaknya tanpa menghapus catatan awal.

### 3.2 Modul Catatan Kinerja Harian (Selaras FWA dan SRIKANDI)

Menindaklanjuti uji coba fitur **Kinerja Harian** oleh BKN yang terintegrasi dengan SIASN dan SRIKANDI serta mendukung kebijakan *Flexible Working Arrangement* (FWA), Asisten e-Kinerja menyediakan templat pencatatan aktivitas harian ringan. Catatan harian ini menghubungkan aktivitas kerja nyata (termasuk nomor referensi naskah dinas SRIKANDI atau tautan draf kerja) langsung ke kode RHK dan kode aksi terkait. Dengan demikian, ASN memiliki rekam jejak kontribusi objektif harian yang tidak bergantung semata-mata pada catatan kehadiran, sekaligus mempermudah penyusunan rekap realisasi periodik tanpa input berulang.

### 3.3 Indeks Bukti Dukung, Kendali Versi, dan Uji Akses

Fitur *Evidence Packaging* yang sudah ada pada Lentera SIMATA v2.1.0 ditingkatkan menjadi **Indeks Bukti Dukung** terstruktur sesuai standar Bab 4 E-Book Panduan Administrasi e-Kinerja ASN 2026. Pembuatan indeks bukti menerapkan empat kaidah pengendalian mutu:

1. **Pola Penamaan dan Kendali Versi**: Menyediakan generator nama berkas konsisten dengan pola `YYYY-MM_KODE-RHK_Nama-Dokumen_vXX` serta pelabelan status (`draf`, `final`, `tervalidasi`, `revisi`).
2. **Pencegahan Penghitungan Ganda**: Apabila satu keluaran memiliki berkas draf dan berkas final, atau mendukung lebih dari satu konteks RHK, indeks menandai versi sah yang masuk hitungan realisasi agar satu dokumen tidak dihitung dua kali pada indikator yang sama.
3. **Verifikasi Tautan dan Izin Akses**: Menyediakan daftar periksa uji tautan pada repositori yang disetujui instansi untuk memastikan tautan mengarah langsung ke berkas (bukan folder induk yang sulit ditelusuri) dan dapat dibuka oleh Pejabat Penilai sesuai kewenangannya.
4. **Perlindungan Informasi Sensitif**: Mengingatkan pengguna untuk membatasi akses atau menggunakan salinan tersamarkan/data agregat apabila bukti kerja memuat identitas pribadi atau informasi layanan yang bersifat rahasia, sembari tetap menjaga keterkaitan ke arsip resmi internal.

### 3.4 Kartu Dialog Kinerja dan Dokumentasi Pembinaan

Kartu Persiapan Dialog Kinerja diperkaya agar tidak hanya berisi poin capaian angka, tetapi juga mendukung **umpan balik berkelanjutan** dan **pembinaan kinerja** sesuai Pasal 9 dan Pasal 10 Peraturan BKN Nomor 2 Tahun 2026. Pengguna dapat mencatat observasi perilaku dan hasil kerja menggunakan struktur empat kolom—**Situasi, Observasi, Dampak, dan Komitmen**—serta menandai bentuk pembinaan yang diterima (`coaching`, `mentoring`, atau `konseling`) lengkap dengan tanggal pelaksanaan dan dukungan yang dibutuhkan dari pimpinan.

---

## 4. Desain Alur Kerja Fase Pasca-Tindakan: Evaluasi, Sinkronisasi SIASN/SIMATA, dan Tindak Lanjut

Berakhirnya periode pelaporan bukanlah akhir dari siklus kinerja. Pada fase **Pasca-Tindakan**, fokus pengguna adalah memastikan angka realisasi sah saat tutup data, menelaah kesesuaian predikat kinerja dari Pejabat Penilai, memverifikasi aliran data ke SIASN/MyASN, dan menerjemahkan hasil evaluasi ke pemetaan 9-Box SIMATA.

### 4.1 Kalkulator Realisasi, Deviasi, dan Audit Tutup Data

Asisten e-Kinerja menyediakan kalkulator pasca-periode untuk menyiapkan bahan telaah evaluasi sebelum atau sesudah penilaian Pejabat Penilai:

* **Pemisahan Status Saat Tutup Data**: Hanya bukti berstatus `tervalidasi` atau `final` yang memenuhi definisi selesai hingga tanggal tutup data yang dihitung ke dalam realisasi periode. Bukti yang masih berstatus `draf` pada tanggal *cutoff* (atau baru disahkan setelahnya) dicatat secara terpisah sebagai peristiwa setelah tutup data tanpa mengubah tanggal historis periode lalu.
* **Perhitungan Rasio dan Deviasi**: Untuk indikator kuantitatif positif, sistem menghitung rasio capaian ($\text{Realisasi} / \text{Target} \times 100\%$) dan deviasi absolut ($\text{Realisasi} - \text{Target}$) dalam satuan asli dokumen/layanan. Untuk indikator persentase, sistem menghitung selisih dalam **poin persentase** serta menandai secara eksplisit perbedaan antara nilai nol (tidak ada hasil memenuhi syarat) dan status belum diverifikasi.

### 4.2 Telaah Hasil Evaluasi dan Jalur Pengajuan Keberatan

Setelah Pejabat Penilai Kinerja ASN menetapkan predikat hasil kerja dan perilaku kerja pada Layanan e-Kinerja BKN, pengguna dipandu melakukan telaah silang antara rencana, realisasi, indeks bukti, dan catatan umpan balik sepanjang periode. Apabila ditemukan ketidaksesuaian data atau versi bukti yang belum terbaca, Asisten e-Kinerja menyajikan panduan prosedural pengajuan **keberatan kepada atasan Pejabat Penilai Kinerja ASN** melalui Layanan e-Kinerja BKN sebagaimana diatur dalam **Pasal 12 Peraturan BKN Nomor 2 Tahun 2026**.

### 4.3 Verifikasi Sinkronisasi SIASN, MyASN, dan Pembaruan 9-Box

Mengacu pada Pasal 13 Peraturan BKN Nomor 2 Tahun 2026 dan SE Kepala BKN Nomor 18 Tahun 2024, data evaluasi dari e-Kinerja menjadi basis bagi berbagai layanan manajemen ASN tanpa perlu unggah dokumen ulang. Modul **Checklist MyASN / SIASN** pada Lentera SIMATA v2.1.0 diperluas untuk memverifikasi empat pemanfaatan pasca-evaluasi:

1. **Sinkronisasi Profil SIASN & MyASN**: Memastikan predikat SKP periodik dan tahunan telah tercatat pada riwayat kinerja di MyASN untuk mendukung layanan mutasi dan kenaikan pangkat.
2. **Konversi Angka Kredit (Khusus Jabatan Fungsional)**: Mengonfirmasi pemanfaatan predikat kinerja periodik atau tahunan untuk konversi Angka Kredit kenaikan jenjang/pangkat.
3. **Dasar Pembayaran Tunjangan Kinerja / TPP**: Memastikan rekap periodik telah sesuai dengan ketentuan batas pengisian instansi sebelum penarikan data pembayaran tunjangan.
4. **Pembaruan Bobot 60% Sumbu Y pada Simulator 9-Box**: Menyediakan tombol satu klik untuk menyinkronkan predikat kinerja akhir yang telah ditetapkan ke dalam skor **Kinerja Utama (60%)** di `simataEngine.ts`, sehingga posisi ASN pada matriks 9-Box terbarui secara akurat.

### 4.4 Paket Arsip Periode dan Kalibrasi IDP (70:20:10)

Sebagai penutup siklus, sistem menyusun **Paket Arsip Periode** yang merangkum versi RHK yang disepakati, rekap status rencana aksi, indeks bukti dengan lokasi tautan sah, kalkulasi realisasi dan deviasi, catatan dialog kinerja, serta rencana tindakan perbaikan yang memuat penanggung jawab, tenggat, dan bukti penutupan. Kendala yang terdokumentasi selama periode berjalan (misalnya keterlambatan validasi pemeriksa atau kesenjangan kompetensi teknis) langsung diterjemahkan ke dalam rekomendasi **Top 3 Quick Wins IDP (Model 70:20:10)** untuk dieksekusi pada periode berikutnya.

---

## 5. Struktur Antarmuka dan Integrasi Navigasi pada Lentera SIMATA v2.1.0

Agar pengguna tidak merasa terbebani oleh formulir baru yang terpisah, perluasan Asisten e-Kinerja diintegrasikan langsung ke dalam **Ruang Kerja Terpadu (Tahap 4)** pada `src/components/SimulatorView.tsx`, mempertahankan sistem visual instansi (Biru Navy `#0F2744`, Emas Instansi `#B4861C` / `#C99724`, kanvas `#F8FAFC`, serta tipografi Plus Jakarta Sans, Public Sans, dan IBM Plex Mono dengan `tabular-nums` untuk seluruh angka skor dan deviasi).

Struktur navigasi di dalam tab **Asisten e-Kinerja** ditata menggunakan pola *stepper* tiga fase yang tetap tersinkronisasi dengan panel Matriks 9-Box dan tuas *What-If* Sumbu Y. Tabel berikut merinci hierarki komponen antarmuka yang perlu dibangun atau diperbarui.

| Zona Antarmuka | Komponen / Sub-Panel | Elemen Interaktif & Fungsi Utama |
| :--- | :--- | :--- |
| **Header Konteks Siklus** (`SimulatorView.tsx`) | Bar Identitas Periode & Kesiapan | Pemilih jenis periode (`Bulanan 1–14`, `Triwulanan 1–4`, `Tahunan`), indikator hitung mundur *Batas Pengisian*, badge kelompok jabatan (JPT/Administrator/Pengawas/Fungsional/Pelaksana), dan indikator sinkronisasi target Sumbu Y. |
| **Tab 1: Pra-Tindakan** (`EKinerjaPreActionPanel.tsx`) | 1. Checklist ASN Digital & Penilai | Sakelar verifikasi akses `kinerja.bkn.go.id`, kesesuaian unit/jabatan, kesesuaian Pejabat Penilai, dan generator laporan kendala admin jika penilai berbeda. |
| **Tab 1: Pra-Tindakan** (`EKinerjaPreActionPanel.tsx`) | 2. Cascading & Editor RHK | Input sasaran unit/versi dokumen rujukan, kategori Hasil Utama/Tambahan, rumusan hasil, indikator, satuan, target, aturan agregasi, definisi selesai, ekspektasi perilaku, serta tombol **Salin 1-Klik**. |
| **Tab 1: Pra-Tindakan** (`EKinerjaPreActionPanel.tsx`) | 3. Panel Audit 1-Baris RHK | Indikator lulus/peringatan otomatis apabila rumusan masih berbentuk aktivitas, satuan belum konsisten, atau definisi selesai belum terdefinisi. |
| **Tab 2: Saat Tindakan** (`EKinerjaExecutionPanel.tsx`) | 1. Pelacak Rencana Aksi & Milestone | Daftar aksi dengan *milestone*, pelaksana, pemilik data, pemeriksa, status (`belum_mulai` hingga `perlu_koreksi`), serta log riwayat penyesuaian aksi. |
| **Tab 2: Saat Tindakan** (`EKinerjaExecutionPanel.tsx`) | 2. Log Kinerja Harian (FWA/SRIKANDI) | Formulir ringkas pencatatan aktivitas harian tertaut kode RHK dan nomor referensi naskah dinas SRIKANDI. |
| **Tab 2: Saat Tindakan** (`EKinerjaExecutionPanel.tsx`) | 3. Tabel Indeks Bukti & Uji Akses | Generator nama berkas terstandar, penanda versi (`draf`/`final`/`tervalidasi`), detektor potensi hitung ganda, status uji tautan pemeriksa, dan pengingat penyamaran data sensitif. |
| **Tab 2: Saat Tindakan** (`EKinerjaExecutionPanel.tsx`) | 4. Kartu Dialog & Pembinaan | Catatan *Situasi–Observasi–Dampak–Komitmen* serta pilihan dokumentasi pembinaan (`coaching`, `mentoring`, `konseling`). |
| **Tab 3: Pasca-Tindakan** (`EKinerjaPostActionPanel.tsx`) | 1. Kalkulator Realisasi & Deviasi | Input realisasi sah saat tutup data, perhitungan otomatis rasio capaian (`%`), deviasi absolut/poin persentase, dan pemisahan bukti pasca-*cutoff*. |
| **Tab 3: Pasca-Tindakan** (`EKinerjaPostActionPanel.tsx`) | 2. Telaah Evaluasi & Keberatan | Checklist kesesuaian predikat kinerja dan panduan pengajuan keberatan ke atasan Pejabat Penilai sesuai Pasal 12 PerBKN No. 2/2026. |
| **Tab 3: Pasca-Tindakan** (`EKinerjaPostActionPanel.tsx`) | 3. Sinkronisasi SIASN/SIMATA & Tindak Lanjut | Checklist MyASN/SIASN (Mutasi/KP, Angka Kredit JF, TPP), tombol **Terapkan ke Skor Sumbu Y 9-Box**, daftar tindakan perbaikan dengan tenggat, dan tautan ke IDP 70:20:10. |
| **Pratinjau & Ekspor PDF** (`PrintPreviewModal.tsx`, `PrintableReport.tsx`, `pdfExporter.ts`) | Lampiran Operasional e-Kinerja (A4) | Penambahan sub-bagian **Ringkasan Indeks Bukti Dukung**, **Rekap Realisasi & Deviasi Periode**, serta **Rencana Tindak Lanjut & Kalibrasi IDP** ke dokumen PDF vektor A4 yang dapat diunduh langsung maupun dicetak dari browser. |

Penataan berbasis tiga tab fase di atas menjaga layar Ruang Kerja Terpadu tetap ringkas pada perangkat desktop maupun seluler, sekaligus memastikan pengguna dapat menelusuri setiap tahapan siklus e-Kinerja tanpa meninggalkan konteks pemetaan 9-Box.

---

## 6. Skema Tipe Data TypeScript dan Penyesuaian Keamanan Firestore

Untuk menjaga keandalan kompilasi TypeScript dan kepatuhan terhadap aturan keamanan Cloud Firestore yang sudah diterapkan pada `firestore.rules`, seluruh struktur data Asisten e-Kinerja didefinisikan secara eksplisit dan terbatasi ukurannya.

### 6.1 Skema Tipe Data TypeScript (`src/lib/eKinerjaActionBuilder.ts`)

Skema berikut memperluas struktur data modul `eKinerjaActionBuilder.ts` agar mencakup parameter periode SE Kepala BKN Nomor 18 Tahun 2024, alur Pra–Saat–Pasca Tindakan, indeks bukti, log harian, serta kalkulasi deviasi. Seluruh rentang angka dan enumerasi dirancang agar mudah divalidasi oleh unit test maupun aturan server.

```typescript
export type AsnRoleGroup =
  | 'JPT'
  | 'Administrator'
  | 'Pengawas'
  | 'Fungsional'
  | 'Pelaksana';

export type EkinerjaPeriodType = 'Periodik' | 'Tahunan';
export type EkinerjaPeriodicMode = 'Bulanan' | 'Triwulanan';

export interface EkinerjaPeriodConfig {
  periodName: string; // Contoh: "Triwulanan 1" atau "Bulanan 4"
  periodType: EkinerjaPeriodType;
  periodicMode?: EkinerjaPeriodicMode;
  periodicNumber?: number; // 1-14 untuk Bulanan, 1-4 untuk Triwulanan
  year: number;
  startDate: string; // Format ISO YYYY-MM-DD
  endDate: string;
  cutoffDate: string; // Batas Pengisian sesuai SE BKN No. 18/2024
}

export interface PreActionReadiness {
  asnDigitalActive: boolean;
  profileUnitRoleMatched: boolean;
  evaluatorMappingVerified: boolean;
  evaluatorMismatchNote?: string;
  sourceDocTitle: string;
  sourceDocVersion: string;
  sourceDocApproved: boolean;
}

export type AggregationRule = 'sum' | 'cumulative' | 'ratio' | 'qualitative';
export type RhkCategory = 'Utama' | 'Tambahan';

export interface RhkDraftItem {
  rhkCode: string; // Contoh: "RHK-01"
  category: RhkCategory;
  unitObjectiveRef: string;
  individualContribution: string;
  resultConsumers: string;
  outcomeStatement: string;
  indicator: string;
  unitMeasure: string;
  targetValue: number;
  aggregationRule: AggregationRule;
  definitionOfDone: string;
  expectedBehaviorNote: string;
  auditPassed: boolean;
  auditWarnings: string[];
}

export type ActionStatus =
  | 'belum_mulai'
  | 'berjalan'
  | 'menunggu_validasi'
  | 'selesai'
  | 'perlu_koreksi';

export interface ActionAdjustmentLog {
  adjustedAt: string;
  reason: string;
  agreedBy: string;
  deadlineImpact: string;
}

export interface ActionPlanStep {
  actionCode: string; // Contoh: "A-01"
  rhkCode: string;
  title: string;
  milestoneLabel: string;
  executorRole: string;
  dataOwnerRole: string;
  reviewerRole: string;
  dueDate: string;
  completionCriteria: string;
  status: ActionStatus;
  blockerNote?: string;
  adjustments: ActionAdjustmentLog[];
}

export interface DailyActivityLog {
  id: string;
  date: string;
  rhkCode: string;
  actionCode?: string;
  activitySummary: string;
  srikandiRef?: string;
  isFwaMode: boolean;
}

export type EvidenceStatus =
  | 'belum_tersedia'
  | 'draf'
  | 'final'
  | 'tervalidasi'
  | 'revisi';

export interface EvidenceIndexItem {
  evidenceCode: string; // Contoh: "BD-01"
  rhkCode: string;
  periodLabel: string;
  standardizedFileName: string; // YYYY-MM_RHK-01_Judul_v01
  version: string;
  status: EvidenceStatus;
  repositoryUrl: string;
  accessOwner: string;
  linkTestedByReviewer: boolean;
  sensitiveDataMasked: boolean;
  countedForRealization: boolean;
  postCutoffNote?: string;
}

export type CoachingType = 'coaching' | 'mentoring' | 'konseling';

export interface PerformanceDialogCard {
  id: string;
  date: string;
  situation: string;
  observation: string;
  impact: string;
  commitment: string;
  coachingType?: CoachingType;
}

export interface PostActionEvaluation {
  rhkCode: string;
  targetValue: number;
  realizedValueAtCutoff: number;
  achievementRatioPercent: number;
  absoluteDeviation: number;
  deviationUnit: string;
  isPercentagePoint: boolean;
  officialPredicate?:
    | 'Sangat Baik'
    | 'Baik'
    | 'Butuh Perbaikan'
    | 'Kurang'
    | 'Sangat Kurang';
  objectionFiledPerBkn2_2026: boolean;
  objectionSummary?: string;
  myAsnSynced: boolean;
  jfCreditConverted: boolean;
  tppVerified: boolean;
  correctiveAction: string;
  correctiveOwner: string;
  correctiveDeadline: string;
}

export interface EkinerjaAssistantWorkspace {
  roleGroup: AsnRoleGroup;
  period: EkinerjaPeriodConfig;
  readiness: PreActionReadiness;
  rhkList: RhkDraftItem[];
  actionSteps: ActionPlanStep[];
  dailyLogs: DailyActivityLog[];
  evidenceIndex: EvidenceIndexItem[];
  dialogCards: PerformanceDialogCard[];
  postEvaluations: PostActionEvaluation[];
  updatedAt: string;
}
```

### 6.2 Strategi Penyimpanan Lokal dan Validasi Cloud Firestore

Pada Lentera SIMATA v2.1.0, draf kerja di `localStorage` diisolasi per UID (`lentera_simata_draft_v2_{uid}`), sedangkan riwayat simulasi disimpan secara privat pada koleksi `/users/{userId}/simulations/{simId}` dengan validasi ketat pada `firestore.rules` (lolos `@firebase/eslint-plugin-security-rules`). Untuk menjaga agar penambahan data Asisten e-Kinerja tidak merusak aturan keamanan maupun batas ukuran dokumen Firestore:

* **Penyimpanan Draf Operasional Harian**: Data `EkinerjaAssistantWorkspace` yang bersifat rinci (seperti `dailyLogs` dan catatan draf berulang) disimpan terlebih dahulu pada `localStorage` terisolasi per UID dengan kunci `lentera_simata_ekinerja_v2_{uid}` agar perubahan ketikan pengguna berjalan instan tanpa membebani kuota tulis Firestore.
* **Ringkasan Tersimpan di Dokumen Simulasi Cloud**: Saat pengguna menekan tombol **Simpan ke Riwayat**, hanya ringkasan terstruktur (konfigurasi periode, jumlah RHK lulus audit, rasio realisasi, daftar kode bukti sah, dan status sinkronisasi SIASN) yang disertakan sebagai objek opsional `ekinerjaSummary` pada `/users/{userId}/simulations/{simId}`.
* **Pembaruan `firestore.rules` dan `firebase-blueprint.json`**: Menambahkan kunci opsional `ekinerjaSummary` ke dalam daftar kunci yang diizinkan (`hasOnly` / `affectedKeys().hasOnly`) pada fungsi validasi skema `TalentSimulation` dan memperbarui dokumentasi `firebase-blueprint.json`, dengan batasan tipe `map`, batas jumlah entri/ukuran string yang ketat, larangan mengubah field permanen, serta tetap mensyaratkan `isAuthorizedOwner(userId)`.

---

## 7. Tahapan Implementasi di Google AI Studio dan Checklist Uji Coba

Eksekusi pengembangan di Google AI Studio dilakukan secara bertahap agar setiap perubahan logika bisnis dapat langsung diuji melalui unit test sebelum digabungkan ke komponen antarmuka dan ekspor PDF.

### 7.1 Urutan Langkah Implementasi

1. **Tahap 1 — Pembaruan Mesin Logika (`src/lib/eKinerjaActionBuilder.ts`)**: Menambahkan tipe data baru, fungsi `auditRhkDraft()` (pemeriksa kalimat hasil vs aktivitas dan definisi selesai), fungsi `buildStandardEvidenceFileName()`, fungsi `calculateRealizationDeviation()` (menghitung rasio, deviasi absolut, dan deviasi poin persentase sambil mengabaikan bukti berstatus `draf` atau ganda), serta generator draf RHK yang sudah mencakup ekspektasi perilaku kerja.
2. **Tahap 2 — Penambahan Unit Test (`src/lib/eKinerjaActionBuilder.test.ts`)**: Menulis skenario uji berbasis `node:test` (dijalankan via `tsx`) untuk memverifikasi audit RHK, pencegahan penghitungan ganda pada indeks bukti, dan kalkulasi deviasi tutup data.
3. **Tahap 3 — Pembangunan Panel Antarmuka (`src/components/SimulatorView.tsx` & Sub-komponen)**: Membangun tiga panel fase (`EKinerjaPreActionPanel`, `EKinerjaExecutionPanel`, `EKinerjaPostActionPanel`) di dalam tab Asisten e-Kinerja pada Ruang Kerja Terpadu, serta menyambungkan tombol sinkronisasi hasil evaluasi ke tuas *What-If* Sumbu Y pada `simataEngine.ts`.
4. **Tahap 4 — Pembaruan Draf Lokal, Firestore Rules, dan Ekspor PDF A4**: Memperbarui `HistoryView.tsx`, `firebase-blueprint.json`, `firestore.rules` (serta `firestore.rules.test.ts`), dan menambahkan tabel **Indeks Bukti** serta **Rekap Realisasi & Tindak Lanjut** ke dalam `PrintableReport.tsx` dan `pdfExporter.ts`.

### 7.2 Checklist Uji Coba Menyeluruh

Sebelum pembaruan dirilis sebagai versi lanjutan Lentera SIMATA, seluruh butir pengujian pada tabel berikut harus dijalankan dan dinyatakan lulus.

| Kategori Uji | Skenario & Kriteria Keberhasilan | Metode / Berkas Verifikasi |
| :--- | :--- | :--- |
| **Logika Audit RHK** | Input rumusan RHK diawali kata kerja aktivitas (misalnya *"Mengumpulkan log layanan"*) memicu peringatan audit dan saran perbaikan menjadi rumusan keluaran tervalidasi. | `node:test` pada `eKinerjaActionBuilder.test.ts` |
| **Logika Indeks Bukti & Anti-Duplikasi** | Diberikan `BD-01a` (v01/draf), `BD-01` (v02/tervalidasi), `BD-02` (v02/tervalidasi), dan `BD-03` (v01/draf) pada tutup data periode; fungsi hanya menghitung 2 dokumen sah (`BD-01` dan `BD-02`). | `node:test` pada `eKinerjaActionBuilder.test.ts` |
| **Kalkulator Realisasi & Deviasi** | Target 3 dokumen dengan realisasi sah 2 dokumen menghasilkan rasio `66.7%` dan deviasi `-1 dokumen`; target `95%` dengan capaian `92%` menghasilkan deviasi `-3 poin persentase`. | `node:test` pada `eKinerjaActionBuilder.test.ts` |
| **Sinkronisasi Sumbu Y 9-Box** | Memilih predikat SKP pada fase Pasca-Tindakan dan menekan tombol terapkan memperbarui skor **Kinerja Utama (60%)** serta memindahkan posisi titik proyeksi pada `NineBoxMatrix.tsx`. | Uji interaktif pada `SimulatorView.tsx` |
| **Kompilasi TypeScript** | Seluruh berkas `.ts` dan `.tsx` terkompilasi tanpa error tipe data (`tsc --noEmit`). | Perintah kompilasi TypeScript |
| **Keamanan Cloud Firestore** | Penambahan field opsional `ekinerjaSummary` pada `/users/{uid}/simulations/{simId}` tetap menolak akses pengguna non-pemilik/non-allowlist, menolak payload melebihi batas ukuran, dan menghasilkan **0 error serta 0 warning** pada audit keamanan. | `@firebase/eslint-plugin-security-rules` & `firestore.rules.test.ts` |
| **Isolasi Draf Multi-Akun** | Login dengan dua UID berbeda memastikan `localStorage` draf Asisten e-Kinerja (`lentera_simata_ekinerja_v2_{uid}`) tidak saling tertukar atau terbaca antar-akun. | Uji browser dua akun Google terotorisasi |
| **Pratinjau & Ekspor PDF A4** | Tombol **Cetak / PDF A4** merender pratinjau utuh di dalam aplikasi dan mengunduh file PDF vektor berisi Lampiran Operasional e-Kinerja (RHK, Indeks Bukti, Deviasi, dan Tindak Lanjut) tanpa terpotong di dalam iframe maupun layar seluler. | Uji visual desktop & seluler pada `PrintPreviewModal.tsx` dan `pdfExporter.ts` |

Dengan mengikuti alur implementasi dan daftar uji coba tersebut, pengembangan Asisten e-Kinerja pada Lentera SIMATA v2.1.0 dapat diselesaikan secara terukur, aman di sisi server, dan langsung memberikan panduan praktis bagi ASN di seluruh siklus pengelolaan kinerja.
