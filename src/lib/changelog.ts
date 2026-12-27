export type ChangeCategory = 'fitur' | 'keamanan' | 'perbaikan';

export interface ChangeItem {
  category: ChangeCategory;
  summary: string;
}

export interface ChangelogRelease {
  version: string;
  date: string;
  title: string;
  highlight: string;
  isLatest?: boolean;
  changes: ChangeItem[];
}

export const APP_SERIES_NAME = 'Lentera SIMATA';
export const APP_VERSION = '2.2.1';
export const APP_RELEASE_DATE = '14 Desember 2026';
export const HELP_DESK_URL =
  'https://notebook.google.com/notebook/1b0f43de-40dc-44b3-9040-13b64e9847d0/preview';

export const CHANGE_CATEGORY_LABELS: Record<ChangeCategory, string> = {
  fitur: 'Fitur',
  keamanan: 'Keamanan',
  perbaikan: 'Perbaikan',
};

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: '2.2.1',
    date: '14 Desember 2026',
    title: '5 Modul v2.2.1, Setting Visual Bobot Admin, Asisten Analisis AI & Penyelarasan PRD',
    highlight:
      'Menghadirkan Toggle Mode Pemetaan (Simulator & Ekspor Cetak/PDF), Setting Visual Bobot Administrator (tepat 100% per sumbu), Validasi Masa Berlaku 5 Tahun (Tahun Pemadanan SIASN), Profiling Suplemen ProASN Literasi Digital skala 1–5 & Holland RIASEC, Alert Anomali SIASN & Strategi Suksesi, batas sanggahan e-Kinerja 1× (PerBKN 2/2026 Pasal 12), serta Asisten Analisis Talenta AI dengan skema JSON PRD & AI.',
    isLatest: true,
    changes: [
      {
        category: 'fitur',
        summary:
          'Menambahkan 5 modul v2.2.1 terpadu di Ruang Kerja Simulator: Toggle Mode Pemetaan (Nilai Dasar default Kesesuaian Bidang Ilmu = 100 vs Pemetaan Spesifik = 100/50), Validasi Masa Berlaku aktif 5 tahun berdasarkan Tahun Pemadanan SIASN, Alert Anomali Data SIASN untuk Pejabat Senior di Boks 1, pembedaan Strategi Suksesi (RETENSI_TALENTA, PENGEMBANGAN_TALENTA, NON_TALENT_POOL), serta Profiling Suplemen Literasi Digital 4 pilar (skala 1–5) dan Holland RIASEC (radar SVG).',
      },
      {
        category: 'fitur',
        summary:
          'Menghadirkan sub-tab Setting Visual Bobot SIMATA pada panel Kelola Akses Administrator dengan validasi ketat jumlah bobot Sumbu Y tepat 100% dan Sumbu X tepat 100%, disimpan ke Cloud Firestore (/appSettings/weightConfig).',
      },
      {
        category: 'fitur',
        summary:
          'Menambahkan Asisten Analisis Manajemen Talenta v2.2.1 (server-side Gemini AI + pemilih 2 tab JSON: Skema PRD LenteraSimataCalculatedPayload & Skema Rinci Analisis AI + 3 tombol muat cepat Kasus Uji Budi Santoso) yang patuh ketat pada formula SIMATA BKN dan menolak asumsi di luar sumber.',
      },
      {
        category: 'perbaikan',
        summary:
          'Menyelaraskan seluruh detail PRD v2.2.1: skala 4 Pilar Literasi Digital ke 1–5 (dengan migrasi aman draf lama 0–100), penguncian otomatis form sanggahan e-Kinerja maksimal 1 kali (PerBKN No. 2 Tahun 2026 Pasal 12), toggle Mode Pemetaan & Bagian 2B ProASN/Suksesi pada Pratinjau Cetak dan PDF A4, serta teks baku Alert Anomali SIASN dan enum NON_TALENT_POOL.',
      },
      {
        category: 'keamanan',
        summary:
          'Memperbarui aturan keamanan firestore.rules untuk memvalidasi bobot Sumbu Y dan Sumbu X tepat 100% di sisi server (khusus Administrator), menambahkan status disiplin sedang_menjalani (skor 0), dan mengeksekusi permintaan AI secara aman lewat endpoint /api/talent-assistant dengan rate limiting.',
      },
    ],
  },
  {
    version: '2.2.0',
    date: '14 Desember 2026',
    title: 'Asisten e-Kinerja 3 Fase, Tab Navigasi Tersendiri & Penyempurnaan Firestore/PDF',
    highlight:
      'Menghadirkan siklus kerja penuh Asisten e-Kinerja (Pra-Tindakan, Pelaksanaan, Pasca-Tindakan) pada tab tersendiri di navigasi atas, sinkronisasi langsung ke Sumbu Y 9-Box, ringkasan e-Kinerja di Riwayat Firestore, serta perbaikan tata letak ekspor PDF A4.',
    changes: [
      {
        category: 'fitur',
        summary:
          'Membangun Asisten e-Kinerja 3 fase (Pra-Tindakan dengan Audit 1-Baris RHK, Pelaksanaan dengan Indeks Bukti anti-duplikasi & log harian FWA/SRIKANDI, serta Pasca-Tindakan dengan Kalkulator Realisasi/Deviasi, panduan keberatan PerBKN 2/2026, dan tombol sinkronisasi ke Sumbu Y 9-Box).',
      },
      {
        category: 'fitur',
        summary:
          'Menambahkan menu tab Asisten e-Kinerja tersendiri pada bilah navigasi atas yang berbagi state dan draf lokal terisolasi per akun (UID) dengan Simulator, serta menyertakan ringkasan e-Kinerja pada Riwayat dan lampiran PDF A4 (Bagian 5D–5F).',
      },
      {
        category: 'keamanan',
        summary:
          'Memperketat validasi skema field opsional ekinerjaSummary dan mengoptimalkan jumlah evaluasi ekspresi di firestore.rules agar berada jauh di bawah batas 1.000 ekspresi Firestore sambil mempertahankan seluruh proteksi akun dan Admin Utama.',
      },
      {
        category: 'perbaikan',
        summary:
          'Memperbaiki pembungkusan teks (word-wrap), lebar kolom, dan normalisasi simbol non-Latin-1 pada tabel Bagian 2 ekspor PDF A4 agar teks Kondisi Input tidak bertumpuk ke kolom Bobot dan Skor.',
      },
    ],
  },
  {
    version: '2.1.0',
    date: '11 Desember 2026',
    title: 'Gerbang Akses Terbatas Akun Terdaftar & Panel Kelola Akses Admin',
    highlight:
      'Mengaktifkan pembatasan akses menyeluruh sehingga hanya akun Google berstatus Aktif yang didaftarkan oleh Administrator yang dapat membuka portal, disertai panel Kelola Akses dan ekspor PDF daftar akun.',
    changes: [
      {
        category: 'keamanan',
        summary:
          'Mewajibkan masuk akun Google terverifikasi dan mencocokkan hash SHA-256 email terhadap koleksi /authorizedUsers di Cloud Firestore baik di antarmuka Gerbang Akses maupun di aturan keamanan sisi server.',
      },
      {
        category: 'fitur',
        summary:
          'Menghadirkan tab Kelola Akses khusus Administrator untuk mendaftarkan akun secara satuan maupun massal (hingga 20 akun sekaligus), mencari dan menyaring status, mengubah detail/peran, menonaktifkan sementara, atau menghapus akun.',
      },
      {
        category: 'fitur',
        summary:
          'Menambahkan ekspor PDF A4 lanskap Daftar Akun Terdaftar lengkap dengan rekap jumlah aktif/nonaktif/admin dan identitas pencetak.',
      },
      {
        category: 'keamanan',
        summary:
          'Melindungi akun Admin Utama secara permanen agar tidak dapat dinonaktifkan, diturunkan perannya, atau dihapus, serta mengisolasi draf lokal per akun pengguna.',
      },
    ],
  },
  {
    version: '2.0.0',
    date: '11 Desember 2026',
    title: 'Penyelarasan Penuh 9-Box SIMATA BKN & Asisten Operasional e-Kinerja',
    highlight:
      'Menyelaraskan pemetaan koordinat 9-Box sesuai Kepka BKN No. 411/2025, menyatukan Simulator 3-Langkah + Skenario Target (What-If) secara langsung, menghadirkan Asisten Operasional e-Kinerja, serta membuka akses tamu mandiri tanpa gerbang wajib login.',
    changes: [
      {
        category: 'perbaikan',
        summary:
          'Menyelaraskan koordinat Matriks 9-Box (Baris Atas: 6, 8, 9; Tengah: 3, 5, 7; Bawah: 1, 2, 4) dengan ambang < 60, 60–<80, dan >= 80 serta konversi otomatis skor potensi BKN skala 0–40 ke 0–100 dan konverter kuantitatif SKP.',
      },
      {
        category: 'fitur',
        summary:
          'Menambahkan Asisten Operasional e-Kinerja (Draf RHK & Rencana Aksi dengan salin 1-klik, Panduan & Checklist Bukti Dukung, serta Kartu Persiapan Dialog Kinerja) yang sinkron langsung dengan tuas What-If Sumbu Y.',
      },
      {
        category: 'fitur',
        summary:
          'Menyatukan Wizard 3-Langkah + Ruang Kerja Terpadu (9-Box Langsung, Tingkat Keyakinan Estimasi, Tuas What-If berbasis Marginal Gain per Effort, Rekomendasi Top 3 IDP, Checklist MyASN tertaut, dan Ekspor Cetak A4/PDF dengan Lampiran e-Kinerja).',
      },
      {
        category: 'keamanan',
        summary:
          'Membuka akses tamu langsung dengan simpan otomatis di perangkat lokal (localStorage), sementara penyimpanan Riwayat cloud tetap privat per akun Google terverifikasi di Cloud Firestore.',
      },
    ],
  },
  {
    version: '1.5.0',
    date: '10 Desember 2026',
    title: 'Tampilan Versi & Changelog serta Stabilisasi Simpan Riwayat',
    highlight:
      'Menambahkan catatan versi bawaan aplikasi yang ikut terbawa saat Remix dan mengoptimalkan validasi penyimpanan riwayat di Cloud Firestore.',
    changes: [
      {
        category: 'fitur',
        summary:
          'Menambahkan jendela Versi & Changelog yang dapat dibuka dari footer halaman gerbang masuk maupun portal utama, dilengkapi filter kategori dan tombol salin ringkasan.',
      },
      {
        category: 'fitur',
        summary:
          'Menyertakan berkas CHANGELOG.md di akar proyek sehingga catatan versi tetap terdokumentasi otomatis saat aplikasi di-Remix.',
      },
      {
        category: 'perbaikan',
        summary:
          'Mengoptimalkan aturan validasi skema pada firestore.rules agar evaluasi pembuatan dokumen simulasi tetap jauh di bawah batas 1.000 ekspresi Firestore dan tombol Simpan Riwayat berjalan lancar.',
      },
      {
        category: 'perbaikan',
        summary:
          'Memisahkan langkah penulisan profil pengguna dan dokumen simulasi serta menampilkan pesan umpan balik yang lebih spesifik saat terjadi kendala penyimpanan.',
      },
    ],
  },
  {
    version: '1.4.0',
    date: '10 Desember 2026',
    title: 'Pemilih Kotak Tujuan Otomatis & Kesiapan Tautan Berbagi',
    highlight:
      'Mempermudah perencanaan kenaikan kotak talenta lewat kalkulator kekurangan poin otomatis dan memperbaiki pemuatan pratinjau tautan berbagi.',
    changes: [
      {
        category: 'fitur',
        summary:
          'Menambahkan fitur Pilih Kotak Tujuan Otomatis (Kotak 1–9 melalui tombol cepat maupun klik langsung pada Matriks 9-Box) di halaman Skenario Target.',
      },
      {
        category: 'fitur',
        summary:
          'Menambahkan kalkulator kekurangan poin Sumbu X & Sumbu Y beserta tombol Simulasikan Jalur Tercepat ke Kotak Tujuan yang langsung mengisi tuas intervensi paling realistis.',
      },
      {
        category: 'perbaikan',
        summary:
          'Mengaktifkan dukungan host pratinjau berbagi pada konfigurasi server Vite agar aplikasi yang dibagikan terbuka normal tanpa tertahan pada layar pemuatan.',
      },
    ],
  },
  {
    version: '1.3.0',
    date: '10 Desember 2026',
    title: 'Ekspor PDF Daftar Pengguna & Perbaikan Kueri Daftar Admin',
    highlight:
      'Administrator kini dapat mencetak daftar akun terdaftar dalam format PDF A4 lanskap serta memuat daftar pengguna tanpa hambatan izin.',
    changes: [
      {
        category: 'fitur',
        summary:
          'Menambahkan tombol Unduh PDF Daftar Pengguna pada tab Kelola Akses berisi kop instansi, 4 rekap status akses, tabel lengkap pegawai terdaftar termasuk Admin Utama, dan stempel identitas pencetak.',
      },
      {
        category: 'perbaikan',
        summary:
          'Menyempurnakan aturan izin daftar (allow list) pada koleksi akun terdaftar sehingga Administrator dapat memuat daftar pengguna secara andal sambil tetap menutup akses bagi non-admin.',
      },
    ],
  },
  {
    version: '1.2.0',
    date: '10 Desember 2026',
    title: 'Kunci Identitas Pemilik pada Simulator & Laporan PDF',
    highlight:
      'Memastikan laporan simulasi dan PDF pengguna non-admin selalu merepresentasikan identitas resmi yang didaftarkan Administrator.',
    changes: [
      {
        category: 'keamanan',
        summary:
          'Mengunci kolom nama pemilik profil di Simulator secara permanen bagi Pengguna ASN sesuai Nama Pegawai terdaftar (termasuk saat memuat studi kasus, riwayat, reset, atau menerapkan skenario).',
      },
      {
        category: 'keamanan',
        summary:
          'Menegakkan validasi kecocokan identitas pemilik di sisi server Firestore serta mencetak stempel nama terdaftar, unit kerja, dan email terverifikasi pada header dan footer setiap halaman PDF.',
      },
    ],
  },
  {
    version: '1.1.0',
    date: '10 Desember 2026',
    title: 'Gerbang Akses Terbatas & Panel Kelola Akses Administrator',
    highlight:
      'Mengubah portal menjadi akses terkendali berbasis daftar akun Google terverifikasi yang dikelola penuh oleh Administrator.',
    changes: [
      {
        category: 'fitur',
        summary:
          'Menambahkan Gerbang Akses Terbatas berbasis login Google dan verifikasi daftar akun aktif terenkripsi SHA-256.',
      },
      {
        category: 'fitur',
        summary:
          'Membangun tab Kelola Akses khusus Administrator dengan pendaftaran satuan maupun massal hingga 20 akun, pencarian, filter status, edit detail pegawai, ubah peran, dan nonaktifkan/hapus akun.',
      },
      {
        category: 'keamanan',
        summary:
          'Melindungi akun Admin Utama secara permanen di aturan keamanan agar tidak dapat dinonaktifkan, diturunkan perannya, atau dihapus.',
      },
    ],
  },
  {
    version: '1.0.0',
    date: '10 Desember 2026',
    title: 'Rilis Awal Lentera SIMATA v1',
    highlight:
      'Portal panduan dan simulasi mandiri pemetaan 9-Box Manajemen Talenta ASN berbasis Kepka BKN No. 411 Tahun 2025 dan PermenPANRB No. 3 Tahun 2020.',
    changes: [
      {
        category: 'fitur',
        summary:
          'Meluncurkan Panduan 9-Box interaktif dengan definisi lengkap Kotak 1–9, ambang batas Sumbu X dan Y, serta contoh studi kasus cepat.',
      },
      {
        category: 'fitur',
        summary:
          'Membangun Simulator ASN 4 tahap dengan Mode Ganda (Nilai Resmi BKN dan Estimasi Mandiri 8 butir rubrik situasional), rekomendasi IDP model 70:20:10, dan Checklist MyASN / SIASN.',
      },
      {
        category: 'fitur',
        summary:
          'Menyediakan Skenario Target (Bagaimana Jika) dengan visualisasi titik proyeksi ganda, penyimpanan Riwayat privat di Cloud Firestore, serta ekspor dokumen PDF Vektor A4.',
      },
    ],
  },
];

export function formatChangelogAsPlainText(releases: ChangelogRelease[] = CHANGELOG_RELEASES): string {
  const header = `${APP_SERIES_NAME} — Versi ${APP_VERSION} (${APP_RELEASE_DATE})\nRiwayat Pembaruan (Changelog)\n========================================\n`;
  const body = releases
    .map((release) => {
      const items = release.changes
        .map((item) => `- [${CHANGE_CATEGORY_LABELS[item.category]}] ${item.summary}`)
        .join('\n');
      return `v${release.version} (${release.date}) — ${release.title}\n${release.highlight}\n${items}`;
    })
    .join('\n\n');
  return `${header}\n${body}\n`;
}
