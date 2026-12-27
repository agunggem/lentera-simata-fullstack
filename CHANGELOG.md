# Changelog — Lentera SIMATA

Seluruh pembaruan fitur, pengamanan akses, dan perbaikan utama pada aplikasi **Lentera SIMATA** (Portal Panduan & Simulasi 9-Box Manajemen Talenta ASN berbasis Kepka BKN No. 411 Tahun 2025, PermenPANRB No. 3 Tahun 2020, PermenPANRB No. 6 Tahun 2022, dan PermenPANRB No. 20 Tahun 2025) dicatat di berkas ini agar selalu ikut terbawa saat proyek di-Remix.

## [2.2.1] - 2026-12-14
### Fitur
- Menambahkan **5 Modul Lentera SIMATA v2.2.1** di Ruang Kerja Simulator: **Toggle Mode Pemetaan** (`Nilai Dasar` default Kesesuaian Bidang Ilmu = 100 vs `Pemetaan Spesifik` filter rumpun = 100/50), **Validasi Masa Berlaku 5 Tahun Aktif** berbasis **Tahun Pemadanan SIASN** (Penghargaan & Hukuman Disiplin PP 94/2021), **Profiling Suplemen ProASN** (4 Pilar Literasi Digital **skala 1–5** & Preferensi Karir Holland RIASEC dengan grafik radar), serta **Alert Anomali Data SIASN** (Pejabat Senior di Boks 1) dan pembedaan **Strategi Suksesi** (`RETENSI_TALENTA` Boks 9, `PENGEMBANGAN_TALENTA` Boks 7–8, `NON_TALENT_POOL` Boks 1–6).
- Menambahkan **Setting Visual Bobot SIMATA** pada panel **Kelola Akses** Administrator untuk kustomisasi bobot komponen Sumbu Y dan Sumbu X dengan syarat mutlak total bobot per sumbu tepat **100%** (tersimpan di Cloud Firestore `/appSettings/weightConfig`).
- Menghadirkan **Asisten Analisis Manajemen Talenta v2.2.1** (`POST /api/talent-assistant`) yang tergrounding ketat pada standar SIMATA BKN, memisahkan fakta sumber vs implikasi skenario What-If, menolak asumsi di luar sumber, menyediakan penampil JSON 2 tab (**`Skema PRD (LenteraSimataCalculatedPayload)`** & **`Skema Rinci Analisis AI`**) dengan Salin/Unduh `.json`, serta 3 preset cepat **Kasus Uji** (Baseline, What-If SKP, dan Pemetaan Spesifik).

### Perbaikan
- Menyelaraskan **4 Pilar Literasi Digital ProASN** (*Skill, Culture, Ethic, Safety*) ke **skala 1–5** sesuai PRD F-04 dengan konversi otomatis aman bagi draf lokal lama berskala `0–100`.
- Menambahkan **pembatasan pengajuan sanggahan maksimal 1 kali** di Asisten e-Kinerja Pasca-Tindakan dengan penguncian formulir otomatis dan pesan baku *PerBKN No. 2 Tahun 2026 Pasal 12* (PRD F-06).
- Menambahkan pengalih **Mode Pemetaan Ekspor Dokumen** pada bilah **Pratinjau Cetak** serta **Bagian 2B (Strategi Suksesi, Alert Anomali SIASN, Literasi Digital 1–5 & Top-3 RIASEC)** pada tampilan cetak dan laporan **PDF Vektor A4** (PRD F-01 & F-04).
- Menyelaraskan teks baku peringatan Anomali SIASN (`"Anomali Data SIASN Detected: Diperlukan Konsolidasi Riwayat Jabatan/Sertifikasi."`), kategori `NON_TALENT_POOL`, dan label `Tahun Pemadanan SIASN` (PRD F-03 & F-05).

### Keamanan
- Menambahkan aturan validasi sisi server `isValidWeightConfig` pada `firestore.rules` (wajib total Sumbu Y == 100 dan total Sumbu X == 100, tulis khusus Administrator), mendukung status disiplin `sedang_menjalani` (skor 0), serta menjalankan inferensi AI melalui proxy server Express dengan pembatasan laju permintaan (*rate limiting*).

## [2.2.0] - 2026-12-14
### Fitur
- Mengembangkan **Asisten e-Kinerja 3 Fase** berbasis PermenPANRB No. 6/2022 & PerBKN No. 2/2026 (**Pra-Tindakan**: cek kesiapan ASN Digital/Pejabat Penilai, editor cascading & Audit 1-Baris RHK; **Pelaksanaan**: pelacak rencana aksi & milestone, log harian mode FWA/SRIKANDI, indeks bukti terstandar anti-duplikasi & uji tautan pemeriksa, kartu dialog/pembinaan; **Pasca-Tindakan**: kalkulator realisasi & deviasi, panduan keberatan Pasal 12, checklist sinkronisasi MyASN/SIASN/AK JF/TPP, serta tombol sinkronisasi langsung ke Sumbu Y 9-Box).
- Menghadirkan menu tab tersendiri **Asisten e-Kinerja** di bilah navigasi atas yang berbagi state dan draf lokal terisolasi per akun (`lentera_simata_ekinerja_v2_{uid}`) dengan Ruang Kerja Simulator serta bebas horizontal overflow pada desktop maupun seluler.
- Menambahkan penyimpanan ringkasan e-Kinerja (`ekinerjaSummary`) pada Riwayat simulasi Cloud Firestore beserta lampiran PDF vektor A4 sub-bagian **5D** (Indeks Bukti Dukung), **5E** (Rekap Realisasi & Deviasi Periode), dan **5F** (Rencana Tindak Lanjut, Kalibrasi IDP & Sinkronisasi SIASN).

### Keamanan
- Menambahkan validasi skema ketat untuk field opsional `ekinerjaSummary` di `firestore.rules` dan mengoptimalkan jumlah evaluasi ekspresi agar selalu berada di bawah batas 1.000 ekspresi Firestore tanpa melonggarkan gerbang allowlist `/authorizedUsers`, isolasi pemilik, maupun proteksi permanen Admin Utama.

### Perbaikan
- Memperbaiki pembungkusan teks (*word-wrap*), lebar kolom, serta normalisasi karakter non-Latin-1 (`≥`, `—`, dll.) pada tabel Bagian 2 laporan PDF A4 agar seluruh baris indikator (termasuk *Pengalaman Jabatan, Mutasi & Plt./Plh.*) tampil rapi tanpa bertumpuk ke kolom Bobot dan Skor.

## [2.1.0] - 2026-12-11
### Keamanan
- Mengaktifkan **Gerbang Akses Terbatas** yang mewajibkan login Google terverifikasi dan mencocokkan alamat email (SHA-256) pada koleksi `/authorizedUsers` di Cloud Firestore, sehingga akun yang belum didaftarkan atau dinonaktifkan oleh Administrator ditolak baik di antarmuka maupun di aturan keamanan sisi server.
- Melindungi akun **Admin Utama** secara permanen agar tidak dapat dinonaktifkan, diturunkan perannya, atau dihapus, serta memisahkan penyimpanan draf lokal per akun (`uid`).

### Fitur
- Mengaktifkan tab **Kelola Akses** khusus Administrator dengan pendaftaran satuan maupun massal (hingga 20 akun per proses), pencarian dan filter status, edit detail pegawai, ubah peran (`Pengguna ASN` / `Administrator`), aktivasi/nonaktifkan akses, hapus permanen, dan tombol **Unduh PDF Daftar Akun** (A4 lanskap).

## [2.0.0] - 2026-12-11
### Perbaikan
- Menyelaraskan koordinat Matriks 9-Box (Baris Atas: `6, 8, 9`; Baris Tengah: `3, 5, 7`; Baris Bawah: `1, 2, 4`) dengan ambang batas `< 60`, `60–<80`, dan `>= 80`.
- Menambahkan konversi otomatis skor potensi BKN skala `0–40` ke `0–100` (`raw40 * 2.5`) dan konverter nilai kuantitatif SKP (0–100) ke predikat SKP.

### Fitur
- Menambahkan **Asisten Operasional e-Kinerja** (Generator Draf RHK & Rencana Aksi dengan tombol Salin 1-klik, Panduan & Checklist Bukti Dukung, serta Kartu Persiapan Dialog Kinerja) yang tersinkronisasi langsung dengan tuas What-If Sumbu Y.
- Menyatukan **Wizard 3-Langkah** + **Ruang Kerja Terpadu** (9-Box Langsung, Tingkat Keyakinan Estimasi, Tuas What-If berbasis *Marginal Gain per Effort*, Rekomendasi Top 3 IDP, Checklist MyASN tertaut, dan Ekspor Cetak A4/PDF dengan Lampiran Operasional e-Kinerja).

### Keamanan
- Membuka akses tamu langsung tanpa gerbang wajib login dengan simpan otomatis di `localStorage`, sementara penyimpanan Riwayat cloud tetap privat per akun Google terverifikasi di Cloud Firestore.

## [1.5.0] - 2026-12-10
### Fitur
- Menambahkan tampilan **Versi & Changelog** yang dapat diakses dari footer halaman gerbang masuk maupun portal utama, dilengkapi filter kategori (`Semua`, `Fitur`, `Keamanan`, `Perbaikan`) dan tombol **Salin Ringkasan**.
- Menyertakan berkas `CHANGELOG.md` di akar proyek agar informasi versi dan riwayat perubahan ikut tersimpan saat aplikasi di-Remix.

### Perbaikan
- Mengoptimalkan aturan validasi skema pada `firestore.rules` agar evaluasi pembuatan dokumen simulasi tetap berada jauh di bawah batas 1.000 ekspresi Firestore sehingga tombol **Simpan Riwayat** berjalan lancar.
- Memisahkan langkah penulisan profil pengguna dan dokumen simulasi serta menampilkan pesan umpan balik terperinci saat terjadi kendala penyimpanan.

## [1.4.0] - 2026-12-10
### Fitur
- Menambahkan fitur **Pilih Kotak Tujuan Otomatis** (Kotak 1–9 melalui tombol cepat maupun klik langsung Matriks 9-Box) pada halaman **Skenario Target**.
- Menambahkan kalkulator kekurangan poin Sumbu X & Sumbu Y beserta tombol **Simulasikan Jalur Tercepat ke Kotak Tujuan** yang langsung mengisi tuas intervensi paling realistis.

### Perbaikan
- Menambahkan dukungan `allowedHosts` pada server Vite agar pratinjau tautan berbagi (*Share*) terbuka lancar tanpa tertahan di layar pemuatan.

## [1.3.0] - 2026-12-10
### Fitur
- Menambahkan tombol **Unduh PDF Daftar Pengguna** (A4 lanskap) pada panel **Kelola Akses** berisi kop instansi, ringkasan 4 status akses, tabel lengkap pegawai terdaftar termasuk Admin Utama, dan stempel identitas pencetak.

### Perbaikan
- Menyempurnakan aturan `allow list` koleksi `/authorizedUsers` agar Administrator dapat memuat daftar pengguna secara andal sambil tetap memblokir akses daftar bagi non-admin.

## [1.2.0] - 2026-12-10
### Keamanan
- Mengunci kolom nama pemilik profil di Simulator secara permanen bagi Pengguna ASN sesuai **Nama Pegawai** terdaftar di Admin (termasuk saat memuat studi kasus, riwayat, reset, maupun menerapkan skenario).
- Menegakkan validasi kecocokan identitas pemilik di sisi server Firestore (`matchesLockedOwnerIdentity`) dan mencetak stempel nama pemilik terdaftar, unit kerja, serta email terverifikasi pada header dan footer setiap halaman PDF.

## [1.1.0] - 2026-12-10
### Fitur
- Menambahkan **Gerbang Akses Terbatas** berbasis login Google terverifikasi dan verifikasi daftar akun aktif terenkripsi SHA-256 (`/authorizedUsers/{emailHash}`).
- Membangun panel **Kelola Akses** khusus Administrator dengan pendaftaran satuan maupun massal hingga 20 akun, pencarian/filter status, pengeditan detail pegawai, perubahan peran, serta penonaktifan/penghapusan akun.

### Keamanan
- Melindungi akun **Admin Utama** secara permanen di aturan keamanan agar tidak dapat dinonaktifkan, diturunkan perannya, atau dihapus.

## [1.0.0] - 2026-12-10
### Fitur
- Meluncurkan **Panduan 9-Box** interaktif dengan definisi lengkap Kotak 1–9 sesuai Kepka BKN No. 411 Tahun 2025 dan PermenPANRB No. 3 Tahun 2020.
- Membangun **Simulator ASN 4 Tahap** dengan Mode Ganda (*Nilai Resmi BKN* vs *Estimasi Mandiri* 8 butir rubrik situasional), rekomendasi **IDP 70:20:10**, dan **Checklist MyASN / SIASN**.
- Menyediakan **Skenario Target ("Bagaimana Jika")** dengan visualisasi titik proyeksi ganda, penyimpanan **Riwayat** privat per akun di Cloud Firestore, serta ekspor dokumen **PDF Vektor A4**.
