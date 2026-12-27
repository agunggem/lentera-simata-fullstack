# Dokumen 3 — Katalog Troubleshooting, Pesan Error & FAQ Aktual Lentera SIMATA v2.2.1

Dokumen ini berisi daftar **pesan error/peringatan persis seperti yang tampil di aplikasi** beserta penyebab pasti dan langkah penyelesaian untuk digunakan tim Help Desk.

---

## 1. Kendala Masuk (Login) & Akses Akun

### Q1. Muncul layar: *"Akun Google Anda Belum Terdaftar di Portal Ini"*
- **Penyebab:** Alamat email Google yang dipakai login belum didaftarkan di koleksi `/authorizedUsers` oleh Administrator instansi.
- **Solusi:**
  1. Klik tombol **`Salin Email`** di layar tersebut dan kirimkan ke Administrator instansi.
  2. Administrator membuka tab **`Kelola Akses`**, lalu mendaftarkan alamat email tersebut persis (tanpa spasi berlebih).
  3. Setelah didaftarkan, pengguna klik **`Cek Ulang Status Akses`** (tidak perlu keluar akun).

### Q2. Muncul layar: *"Akses Akun Ini Sedang Dinonaktifkan oleh Administrator"*
- **Penyebab:** Status akun pada tab `Kelola Akses` sedang diubah menjadi `Nonaktif` (*revoked*).
- **Solusi:** Hubungi Administrator instansi untuk mengaktifkan kembali status akun pada tab **`Kelola Akses`**, lalu klik **`Cek Ulang Status Akses`**.

### Q3. Muncul layar: *"Alamat Email Google Belum Terverifikasi"*
- **Penyebab:** Akun Google yang digunakan memiliki status `email_verified = false`.
- **Solusi:** Klik **`Ganti Akun Google`** dan gunakan akun Google yang alamat emailnya sudah terverifikasi.

### Q4. Popup login Google gagal / error `auth/unauthorized-domain` pada URL publikasi Cloud Run baru
- **Penyebab:** Domain `.run.app` (atau domain kustom instansi) hasil publikasi Cloud Run belum didaftarkan pada *Authorized domains* di Firebase Authentication.
- **Solusi (Administrator / Pemilik Proyek):** Buka Firebase Console → **Authentication → Settings → Authorized domains** → klik **Add domain** → tambahkan nama domain tanpa `https://` lalu simpan.

### Q5. Mengapa Pengguna ASN tidak bisa mengubah kolom Nama Pegawai di Simulator?
- **Penyebab:** Ini **fitur keamanan yang disengaja**. Untuk mencegah pemalsuan laporan PDF, nama pemilik profil dikunci otomatis mengikuti **Nama Pegawai** yang didaftarkan Administrator pada tab `Kelola Akses`.
- **Solusi:** Jika ada kesalahan penulisan nama atau unit kerja, minta Administrator memperbaruinya melalui tombol **Edit** pada tab **`Kelola Akses`**.

### Q6. Mengapa akun Admin Utama tidak bisa dinonaktifkan atau dihapus di tab `Kelola Akses`?
- **Penyebab:** Akun Admin Utama dilindungi secara permanen baik di antarmuka maupun di aturan keamanan server Cloud Firestore (`firestore.rules`) untuk mencegah instansi kehilangan akses administrasi.

---

## 2. Kendala Perhitungan 9-Box & Modul v2.2.1

### Q7. Mengapa skor Kesesuaian Bidang Ilmu tetap 100 padahal bidang pendidikan tidak sesuai jabatan?
- **Penyebab:** Aplikasi sedang berada pada **Mode Nilai Dasar (*Baseline Assessment*)**, yang sesuai rekomendasi utama BKN secara otomatis menetapkan skor Kesesuaian Bidang Ilmu = `100`.
- **Solusi:** Pada panel **Modul Spesifik SIMATA BKN v2.2.1** (atau di bilah atas **Pratinjau Cetak**), alihkan toggle ke **`Pemetaan Spesifik`**, isi **Jabatan Target**, lalu pilih **`Tidak Serumpun (50)`**. Sumbu X akan langsung turun 5 poin (pada bobot default 10%).

### Q8. Mengapa skor Penghargaan tiba-tiba menjadi 0, atau skor Integritas kembali menjadi 100?
- **Penyebab:** Fitur **Validasi Masa Berlaku 5 Tahun Aktif (F-03)** bekerja otomatis berdasarkan selisih antara **`Tahun Pemadanan SIASN`** dan Tahun Penghargaan / Tahun Hukuman Disiplin.
  - Penghargaan berusia `> 5 tahun` otomatis kedaluwarsa (skor efektif = `0`).
  - Hukuman disiplin berusia `> 5 tahun` otomatis selesai masa aktifnya (skor Integritas pulih menjadi `100`).
- **Solusi:** Periksa kembali input **`Tahun Pemadanan SIASN`** dan tahun dokumen Anda.

### Q9. Muncul banner merah: *"Anomali Data SIASN Detected: Diperlukan Konsolidasi Riwayat Jabatan/Sertifikasi."*
- **Penyebab:** Pegawai dengan kelompok jabatan **JPT** atau **Administrator** (Pejabat Senior) terpetakan ke **Kotak 1** (`X < 60` dan `Y < 60`). Dalam praktik SIMATA BKN, kondisi ini sering disebabkan data riwayat jabatan, diklat, atau SKP belum termutakhirkan di SIASN/MyASN.
- **Solusi:** Ikuti daftar periksa konsolidasi data SIASN yang tampil pada banner (verifikasi sinkronisasi SKP e-Kinerja, riwayat jabatan, sertifikat kompetensi/diklat, dan hasil CACT di MyASN) sebelum menetapkan tindak lanjut pembinaan.

### Q10. Mengapa tombol `Simpan Konfigurasi Bobot` di Panel Administrator tidak bisa diklik?
- **Penyebab:** Jumlah bobot komponen pada Sumbu Y dan/atau Sumbu X **belum tepat 100%**. Baik antarmuka maupun aturan keamanan server Firestore menolak konfigurasi bobot yang jumlahnya tidak tepat `100%` per sumbu.
- **Solusi:** Sesuaikan angka komponen hingga indikator Sumbu Y menunjukkan `100%` dan Sumbu X menunjukkan `100%`, atau klik **`Reset Default BKN`** untuk mengembalikan bobot standar Kepka BKN No. 411/2025.

### Q11. Apakah slider Literasi Digital (1–5) dan Holland RIASEC mengubah skor atau posisi Kotak 9-Box?
- **Jawaban:** **Tidak.** Literasi Digital 4 pilar (skala `1.0–5.0`) dan Holland RIASEC adalah **Profiling Suplemen ProASN** yang ditampilkan di Ruang Kerja dan Bagian 2B Laporan Cetak/PDF A4 tanpa memengaruhi skor Sumbu X maupun Sumbu Y.
- **Catatan draf lama:** Jika sebelumnya Anda menyimpan draf lokal pada skala `0–100`, aplikasi otomatis mengonversinya secara aman ke skala `1–5` (`nilai / 20`).

---

## 3. Kendala Asisten e-Kinerja

### Q12. Muncul peringatan merah: *"Sanggahan evaluasi kinerja hanya dapat diajukan 1 kali (PerBKN No. 2 Tahun 2026 Pasal 12)."* dan form sanggahan terkunci
- **Penyebab:** Anda sudah menekan tombol **`Catat Pengajuan Sanggahan (1×)`** pada periode evaluasi aktif sehingga `Jumlah Sanggahan` tercatat `1 / 1`. Sesuai **PerBKN No. 2 Tahun 2026 Pasal 12**, keberatan evaluasi kinerja hanya boleh diajukan **maksimal 1 kali**.
- **Solusi:** Ini adalah aturan validasi resmi yang bekerja normal. Gunakan catatan sanggahan yang sudah tercatat untuk proses tindak lanjut ke atasan pejabat penilai.

### Q13. Mengapa bukti dukung berstatus `draf` atau `revisi` tidak masuk hitungan realisasi di Asisten e-Kinerja?
- **Penyebab:** Sesuai aturan tutup data (*cutoff*) Asisten e-Kinerja, sistem hanya menghitung bukti dukung berstatus **`final`** atau **`tervalidasi`** dan otomatis mencegah hitung ganda pada keluaran RHK yang sama.
- **Solusi:** Ubah status bukti dukung yang sudah disahkan menjadi `final` atau `tervalidasi`, serta centang **Uji Tautan Pemeriksa**.

### Q14. Mengapa perubahan predikat di Asisten e-Kinerja belum mengubah posisi 9-Box di Simulator?
- **Solusi:** Pada **Asisten e-Kinerja → Fase 3 (Pasca-Tindakan)**, klik tombol **`Terapkan ke Skor Sumbu Y 9-Box`**, lalu klik **`Simpan ke Riwayat`** bila ingin menyimpan hasilnya ke cloud.

---

## 4. Kendala Riwayat, Penyimpanan Cloud & Asisten AI

### Q15. Mengapa Riwayat tampil kosong saat masuk memakai akun Google lain?
- **Penyebab:** **Perilaku normal.** Riwayat simulasi di Cloud Firestore (`/users/{uid}/simulations`) dan draf lokal (`localStorage`) terisolasi penuh per akun Google (`uid`). Pegawai A tidak dapat melihat riwayat Pegawai B (dan sebaliknya).

### Q16. Muncul error: *"Gagal menyimpan karena izin Firestore ditolak..."* atau *"Kuota penyimpanan harian tercapai..."*
- **Solusi:**
  - Jika izin ditolak: pastikan status akun Anda masih **Aktif** di Administrator, muat ulang halaman, lalu coba klik **`Simpan ke Riwayat`** kembali.
  - Jika kuota harian penuh: draf Anda tetap aman tersimpan di browser perangkat saat ini; coba simpan ke cloud kembali keesokan hari atau unduh dulu laporan **PDF A4** sebagai arsip.

### Q17. Asisten Analisis AI menampilkan pesan *"Layanan Asisten AI tidak dapat memproses permintaan saat ini..."* atau *"Terlalu banyak permintaan..."*
- **Penyebab:** Terjadi batas laju permintaan (*rate limit* maksimal 25 permintaan per menit per IP) atau gangguan sementara koneksi layanan AI.
- **Solusi:** Tunggu 1 menit lalu ulangi pertanyaan Anda. Seluruh perhitungan deterministik Matriks 9-Box, 3 Kasus Uji, dan keluaran JSON tetap berjalan 100% tanpa bergantung pada panggilan AI.
