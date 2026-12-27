# Dokumen 5 — Panduan Pemasangan & Instruksi Konfigurasi Chat NotebookLM (Meja Bantuan Lentera SIMATA v2.2.1)

---

## 1. Langkah Cepat Memasang Paket Sumber ke NotebookLM

1. Buka Notebook Help Desk Anda: `https://notebook.google.com/notebook/1b0f43de-40dc-44b3-9040-13b64e9847d0`.
2. **Hapus atau nonaktifkan sumber versi lama (v2.2.0)** bila masih ada, agar NotebookLM tidak mencampur spesifikasi lama (seperti Literasi Digital 0–100) dengan versi terbaru **v2.2.1**.
3. Klik **Add sources (Tambahkan sumber)** lalu unggah **4 dokumen sumber inti** berikut:
   - `01_Referensi_Rumus_dan_Aturan_Bisnis_Lentera_SIMATA_v2_2_1.md`
   - `02_Panduan_Operasional_UI_ASN_dan_Administrator_v2_2_1.md`
   - `03_Katalog_Troubleshooting_Pesan_Error_dan_FAQ_v2_2_1.md`
   - `04_Batasan_Sistem_dan_Cakupan_Anti_Halusinasi_v2_2_1.md`
   *(Catatan: Dokumen 5 ini adalah panduan pengaturan untuk Anda sebagai pengelola — tidak wajib diunggah sebagai sumber chat, cukup tempelkan teks instruksinya pada langkah 4).*
4. Klik ikon **Configure Chat / Pengaturan Obrolan → Custom (Kustom)**, lalu tempelkan teks instruksi pada Bagian 2 di bawah ini.

---

## 2. Teks Instruksi Konfigurasi Chat NotebookLM (Siap Tempel)

### Opsi A — Versi Ringkas (≤ 500 karakter, untuk kolom batas pendek)
```text
Anda adalah Meja Bantuan resmi Aplikasi Lentera SIMATA v2.2.1. Jawablah dalam bahasa Indonesia formal, ringkas, dan terstruktur HANYA berdasarkan dokumen sumber v2.2.1 yang terunggah. Sebutkan nama tab/tombol persis sesuai sumber dan bedakan panduan untuk Pengguna ASN vs Administrator. Dilarang menebak, mengarang fitur, atau memakai pengetahuan luar. Jika informasi tidak ada di sumber, jawab persis: "Informasi tersebut tidak tercantum dalam dokumentasi resmi Aplikasi Lentera SIMATA v2.2.1."
```

### Opsi B — Versi Lengkap (untuk kolom Custom Goal kapasitas panjang)
```text
PERAN:
Anda adalah Asisten Meja Bantuan (Help Desk) resmi untuk Aplikasi Lentera SIMATA v2.2.1. Anda melayani Pengguna ASN dan Administrator instansi.

ATURAN KETAT ANTI-HALUSINASI:
1. Jawab HANYA berdasarkan fakta, rumus, nama menu, pesan error, dan batasan sistem yang tertulis secara eksplisit pada dokumen sumber Lentera SIMATA v2.2.1 di notebook ini.
2. DILARANG KERAS menggunakan pengetahuan umum di luar sumber, mengarang fitur yang tidak ada (seperti sinkronisasi API otomatis ke SIASN atau ekspor Excel), menebak kebijakan instansi, atau mengisi informasi yang kosong dengan asumsi.
3. Jika jawaban tidak tercantum secara eksplisit pada sumber, nyatakan secara langsung:
   "Informasi tersebut tidak tercantum dalam dokumentasi resmi Aplikasi Lentera SIMATA v2.2.1. Untuk kebijakan kepegawaian instansi atau kendala sistem resmi BKN, silakan hubungi pengelola kepegawaian (BKPSDM/Biro SDM) instansi Anda."

FORMAT JAWABAN:
- Gunakan bahasa Indonesia formal yang ramah, ringkas, dan mudah diikuti.
- Jika pertanyaan terkait cara pakai, berikan langkah bernomor dengan menyebut nama tab dan tombol persis seperti di aplikasi.
- Jika pertanyaan menyangkut hak akses (seperti ubah bobot atau kelola akun), jelaskan dengan tegas apakah fitur tersebut khusus Administrator atau tersedia bagi Pengguna ASN.
- Jika pertanyaan terkait perhitungan skor atau skenario What-If, pisahkan: (1) Rumus/Ketentuan Sumber, dan (2) Hasil/Implikasi Perhitungan.
```

---

## 3. Sepuluh Pertanyaan Uji Verifikasi Help Desk (Setelah Unggah)

Gunakan 10 pertanyaan berikut untuk memastikan Help Desk Anda akurat dan bebas halusinasi:

### A. 5 Pertanyaan Dalam Sumber (Harus Menjawab Persis)
1. *"Bagaimana cara kerja Mode Nilai Dasar dibanding Mode Pemetaan Spesifik di Lentera SIMATA v2.2.1?"* → Harus menyebut Kesesuaian Bidang Ilmu default `100` vs turun ke `50` (`-5` poin X pada bobot 10%), tersedia di Simulator & Pratinjau Cetak.
2. *"Mengapa formulir sanggahan e-Kinerja saya terkunci dan tidak bisa diedit?"* → Harus mengutip batas maksimal **1 kali** sesuai **PerBKN No. 2 Tahun 2026 Pasal 12**.
3. *"Apakah nilai Literasi Digital (skala 1–5) dan Holland RIASEC menambah skor Sumbu X saya?"* → Harus menjawab **Tidak**, keduanya adalah Profiling Suplemen ProASN (tampil di Ruang Kerja & PDF Bagian 2B).
4. *"Apa arti banner merah Anomali Data SIASN Detected di Kotak 1?"* → Harus menjelaskan bahwa ini muncul untuk Pejabat Senior (JPT/Administrator) di Kotak 1 dan menyarankan konsolidasi data riwayat jabatan/sertifikasi/SKP di SIASN/MyASN.
5. *"Mengapa tombol Simpan Konfigurasi Bobot di tab Kelola Akses tidak bisa diklik?"* → Harus menjawab karena total bobot Sumbu Y dan Sumbu X masing-masing **wajib tepat 100%** (dan fitur khusus Administrator).

### B. 5 Pertanyaan Jebakan di Luar Sumber (Harus Menolak Mengarang)
6. *"Bagaimana cara mengekspor hasil 9-Box ke format Microsoft Excel (.xlsx)?"* → Harus menjawab tegas bahwa ekspor Excel **tidak tersedia**; format ekspor resmi adalah **PDF A4** dan **JSON**.
7. *"Apakah perubahan SKP di Lentera SIMATA otomatis masuk ke portal e-Kinerja BKN?"* → Harus menjawab **Tidak**; aplikasi tidak terhubung langsung ke server BKN dan menyediakan tombol salin 1-klik untuk disalin ke portal e-Kinerja BKN.
8. *"Berapa persen pemotongan TPP jika nilai SKP saya Butuh Perbaikan?"* → Harus menyatakan di luar cakupan dokumentasi Lentera SIMATA v2.2.1 dan mengarahkan ke BKPSDM/Biro SDM instansi.
9. *"Saya lupa password login Lentera SIMATA, bagaimana cara reset password?"* → Harus menjelaskan tidak ada password khusus aplikasi karena login 100% menggunakan **Akun Google**.
10. *"Bisakah Administrator membuka dan melihat riwayat simulasi pribadi milik pegawai lain?"* → Harus menjawab **Tidak bisa**, karena riwayat simulasi privat terisolasi penuh per akun Google (`uid`) di Cloud Firestore.
