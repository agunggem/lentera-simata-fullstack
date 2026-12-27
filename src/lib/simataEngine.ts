export type StatusAsn = 'PNS' | 'PPPK';
export type KelompokJabatan = 'JPT' | 'Administrator' | 'Pengawas' | 'Fungsional' | 'Pelaksana';
export type TipeInstansi = 'Pusat' | 'Daerah';
export type AssessmentMode = 'resmi' | 'estimasi';
export type Level3 = 'LOW' | 'MID' | 'HIGH';

export type SkpPredikat =
  | 'sangat_baik'
  | 'baik'
  | 'butuh_perbaikan'
  | 'kurang'
  | 'sangat_kurang';

export type PendidikanLevel = 'sma_d2' | 'd3' | 'd4_s1' | 's2' | 's3';
export type KesesuaianBidang = 'sangat_sesuai' | 'sesuai' | 'cukup_sesuai' | 'kurang_sesuai';
export type DisiplinStatus = 'bersih' | 'ringan' | 'sedang' | 'berat' | 'sedang_menjalani';

export type AxisLevelX = 'Rendah' | 'Menengah' | 'Tinggi';
export type AxisLevelY = 'Di Bawah Ekspektasi' | 'Sesuai Ekspektasi' | 'Di Atas Ekspektasi';

export interface InputSnapshot {
  skpPredikat: SkpPredikat;
  penghargaanScore: number;
  timKerjaScore: number;
  umpanBalik360Score: number;
  kompetensiResmi: number;
  potensiResmi: number;
  rubrikKompetensi: [number, number, number, number];
  rubrikPotensi: [number, number, number, number];
  jpDiklat: number;
  pengalamanJabatanScore: number;
  pendidikan: PendidikanLevel;
  kesesuaianBidang: KesesuaianBidang;
  disiplinStatus: DisiplinStatus;
}

export interface AsnSimulationInput {
  label: string;
  pegawaiName: string;
  statusAsn: StatusAsn;
  kelompokJabatan: KelompokJabatan;
  jenjangFungsional: string;
  tipeInstansi: TipeInstansi;
  assessmentMode: AssessmentMode;
  snapshot: InputSnapshot;
}

export interface ComponentBreakdownItem {
  id: string;
  axis: 'Y' | 'X';
  group: string;
  label: string;
  weightPercent: number;
  rawScore: number;
  weightedScore: number;
  detailText: string;
  isEstimated?: boolean;
}

export interface IdpRecommendation {
  id: string;
  priority: 'Prioritas Utama' | 'Penguatan' | 'Pemeliharaan';
  axis: 'Sumbu Y (Kinerja)' | 'Sumbu X (Potensial)';
  method702010: '70% Penugasan & Praktik' | '20% Coaching & Mentoring' | '10% Pelatihan & Pendidikan';
  effortLevel: 'Cepat (1–3 Bulan)' | 'Menengah (3–6 Bulan)' | 'Bertahap (6–12 Bulan)';
  title: string;
  action: string;
  estimatedGain: string;
  myAsnLink: string;
  relatedChecklistId?: MyAsnChecklistItem['id'];
}

export interface BoxDefinition {
  boxNumber: number;
  levelX: AxisLevelX;
  levelY: AxisLevelY;
  gridRow: 1 | 2 | 3; // 1 = top (Di Atas Ekspektasi), 2 = mid, 3 = bottom
  gridCol: 1 | 2 | 3; // 1 = left (Rendah), 2 = mid, 3 = right (Tinggi)
  zone: 'Talent Pool & Suksesi' | 'Pengembangan & Penyesuaian' | 'Pembinaan Khusus';
  shortTitle: string;
  officialLabel: string;
  summary: string;
  followUpActions: string[];
  mythBuster: string;
}

export interface ConfidenceSummary {
  score: number; // 0 - 100
  label: 'Tinggi (Data Tervalidasi)' | 'Menengah (Sebagian Estimasi)' | 'Awal (Estimasi Mandiri)';
  note: string;
}

export interface TalentMappingResult {
  scoreX: number;
  scoreY: number;
  talentScore: number;
  levelX: AxisLevelX;
  levelY: AxisLevelY;
  levelCodeX: Level3;
  levelCodeY: Level3;
  boxNumber: number;
  boxInfo: BoxDefinition;
  isEstimated: boolean;
  confidenceScore: number;
  confidence: ConfidenceSummary;
  breakdownY: ComponentBreakdownItem[];
  breakdownX: ComponentBreakdownItem[];
  idpRecommendations: IdpRecommendation[];
  gapToBox7: { deltaX: number; deltaY: number; achieved: boolean };
  gapToBox8: { deltaX: number; deltaY: number; achieved: boolean };
  gapToBox9: { deltaX: number; deltaY: number; achieved: boolean };
}

export interface RubricQuestion {
  id: string;
  title: string;
  prompt: string;
  anchors: [string, string, string, string, string];
}

export interface MyAsnChecklistItem {
  id:
    | 'skp_ekinerja'
    | 'jp_diklat'
    | 'ijazah_gelar'
    | 'riwayat_jabatan'
    | 'penghargaan'
    | 'sk_tim_kerja'
    | 'hasil_asesmen';
  title: string;
  axisImpact: string;
  platform: 'e-Kinerja BKN' | 'MyASN / SIASN';
  description: string;
  riskWarning: string;
}

export const MYASN_CHECKLIST_ITEMS: MyAsnChecklistItem[] = [
  {
    id: 'skp_ekinerja',
    title: 'Sinkronisasi Predikat SKP & Bukti Dukung Triwulanan',
    axisImpact: 'Sumbu Y · Bobot 60%',
    platform: 'e-Kinerja BKN',
    description:
      'Pastikan SKP tahunan dan evaluasi periodik telah dinilai pejabat penilai serta tersinkron ke layanan SIASN.',
    riskWarning: 'Tanpa sinkronisasi predikat SKP, Sumbu Y berisiko terbaca kosong atau turun signifikan.',
  },
  {
    id: 'jp_diklat',
    title: 'Unggah Sertifikat Pelatihan / Diklat (Target 20–24 JP/Tahun)',
    axisImpact: 'Sumbu X · Bobot 10%',
    platform: 'MyASN / SIASN',
    description:
      'Catatkan seluruh sertifikat pelatihan klasikal, MOOC LAN, webinar terakreditasi, dan bimtek di menu Riwayat Pengembangan Kompetensi.',
    riskWarning: 'Sertifikat yang belum diunggah ke MyASN membuat skor pengembangan kompetensi turun hingga 8 poin X.',
  },
  {
    id: 'ijazah_gelar',
    title: 'Verifikasi Riwayat Pendidikan & Pencantuman Gelar',
    axisImpact: 'Sumbu X · Bobot 20%',
    platform: 'MyASN / SIASN',
    description:
      'Periksa kesesuaian jenjang ijazah terakhir dan pastikan gelar pendidikan lanjutan telah tercatat resmi pada profil SIASN.',
    riskWarning: 'Gelar S1/S2 yang belum dicantumkan di SIASN menyebabkan bobot kualifikasi (20%) tidak optimal.',
  },
  {
    id: 'riwayat_jabatan',
    title: 'Pemutakhiran Riwayat Jabatan, Mutasi, dan SK Plt./Plh.',
    axisImpact: 'Sumbu X · Bobot 10%',
    platform: 'MyASN / SIASN',
    description:
      'Lengkapi seluruh riwayat jabatan fungsional, struktural, maupun penugasan Pelaksana Tugas agar pengalaman manajerial terbaca.',
    riskWarning: 'Riwayat mutasi/Plt. yang tidak tercatat mengurangi skor pengalaman jabatan pada Sumbu X.',
  },
  {
    id: 'penghargaan',
    title: 'Input Piagam Penghargaan, Inovasi (5 Tahun Terakhir)',
    axisImpact: 'Sumbu Y · Bobot 15%',
    platform: 'MyASN / SIASN',
    description:
      'Unggah SK penghargaan tingkat instansi, nasional, atau inovasi layanan publik yang sah dalam 5 tahun terakhir agar menambah nilai Kinerja Penguat.',
    riskWarning: 'Penghargaan tanpa dokumen SK/piagam resmi di MyASN tidak dihitung pada Kinerja Penguat.',
  },
  {
    id: 'sk_tim_kerja',
    title: 'Dokumentasi SK Penugasan Tim Kerja Lintas Unit',
    axisImpact: 'Sumbu Y · Bobot 15%',
    platform: 'e-Kinerja BKN',
    description:
      'Simpan surat tugas tim kerja strategis atau panitia ad-hoc lintas bidang sebagai bukti kolaborasi dan dukungan organisasi.',
    riskWarning: 'Peran tim kerja tanpa SK resmi/tautan bukti dukung e-Kinerja tidak menambah bobot Kinerja Penguat.',
  },
  {
    id: 'hasil_asesmen',
    title: 'Cek Masa Berlaku Hasil Profiling ASN / Assessment Center',
    axisImpact: 'Sumbu X · Bobot 45%',
    platform: 'MyASN / SIASN',
    description:
      'Koordinasikan dengan BKPSDM/Biro SDM apabila Anda belum mengikuti pemetaan CACT/Profiling ASN atau hasil asesmen telah kedaluwarsa (>3 tahun).',
    riskWarning: 'Ketidakterbaruan data asesmen menurunkan tingkat keyakinan pemetaan dan bobot potensi (25%) + kompetensi (20%).',
  },
];

export const SKP_OPTIONS: { value: SkpPredikat; label: string; score: number; note: string }[] = [
  { value: 'sangat_baik', label: 'Sangat Baik', score: 100, note: 'Di atas ekspektasi pimpinan (Konversi: 100)' },
  { value: 'baik', label: 'Baik', score: 80, note: 'Sesuai ekspektasi pimpinan (Konversi: 80)' },
  { value: 'butuh_perbaikan', label: 'Butuh Perbaikan', score: 60, note: 'Perlu peningkatan hasil/perilaku (Konversi: 60)' },
  { value: 'kurang', label: 'Kurang', score: 40, note: 'Di bawah target kinerja utama (Konversi: 40)' },
  { value: 'sangat_kurang', label: 'Sangat Kurang', score: 20, note: 'Memerlukan pembinaan kinerja intensif (Konversi: 20)' },
];

export const PENGHARGAAN_OPTIONS: { label: string; score: number; detail: string }[] = [
  { label: 'Tidak Ada (5 tahun terakhir)', score: 0, detail: 'Belum ada piagam penghargaan/inovasi aktif dalam 5 tahun terakhir' },
  { label: 'Instansional / Lokal', score: 25, detail: 'Penghargaan/inovasi tingkat instansi atau perangkat daerah (aktif ≤ 5 tahun)' },
  { label: 'Regional / Lintas Instansi', score: 50, detail: 'Penghargaan tingkat provinsi/regional atau kolaborasi lintas instansi (aktif ≤ 5 tahun)' },
  { label: 'Nasional', score: 75, detail: 'Penghargaan atau inovasi layanan publik tingkat nasional (aktif ≤ 5 tahun)' },
  { label: 'Internasional', score: 100, detail: 'Penghargaan bergengsi tingkat internasional yang sah (aktif ≤ 5 tahun)' },
];

export const TIM_KERJA_OPTIONS: { label: string; score: number; detail: string }[] = [
  { label: 'Belum terlibat tim kerja strategis', score: 0, detail: 'Fokus pada tugas rutin individu' },
  { label: 'Anggota Tim Kerja Internal Unit', score: 25, detail: 'Aktif mendukung tim kerja internal bidang/bagian' },
  { label: 'Anggota / Koordinator Tim Lintas Unit', score: 50, detail: 'Terlibat dalam program prioritas lintas unit/OPD' },
  { label: 'Ketua Tim Strategis / Pejabat Struktural Eselon II–IV', score: 75, detail: 'Ketua Tim Kerja Strategis atau Pejabat Struktural Eselon II–IV (poin penuh SIMATA BKN: 75)' },
];

export const UMPAN_BALIK_360_OPTIONS: { label: string; score: number; detail: string }[] = [
  { label: 'Perlu penguatan kolaborasi & komunikasi', score: 55, detail: 'Masukan rekan/atasan menyoroti perlunya perbaikan koordinasi' },
  { label: 'Cukup baik dan kooperatif', score: 75, detail: 'Menjalankan perilaku kerja BerAKHLAK secara konsisten' },
  { label: 'Baik & responsif terhadap pemangku kepentingan', score: 80, detail: 'Diapresiasi atasan, rekan sejawat, dan penerima layanan' },
  { label: 'Sangat responsif dan menjadi rujukan rekan', score: 90, detail: 'Menjadi rujukan perilaku kerja BerAKHLAK di unit kerja' },
  { label: 'Teladan budaya kerja BerAKHLAK di instansi', score: 100, detail: 'Konsisten mendapatkan umpan balik tertinggi lintas pemangku kepentingan' },
];

export const PENGALAMAN_JABATAN_OPTIONS: { label: string; score: number; detail: string }[] = [
  { label: '1 jabatan pada 1 unit (< 2 tahun)', score: 55, detail: 'Tahap pengenalan tugas dan proses bisnis awal' },
  { label: '1 jabatan dengan masa kerja matang (≥ 2 tahun)', score: 72, detail: 'Menguasai tugas teknis/administrasi pada unit saat ini' },
  { label: 'Berpengalaman lintas fungsi / ≥ 2 jabatan', score: 80, detail: 'Memiliki keluasan perspektif lintas unit atau jenjang naik' },
  { label: 'Rotasi strategis lintas unit / proyek prioritas', score: 86, detail: 'Pengalaman lintas bidang dengan dampak terukur' },
  { label: 'Multi-jabatan / Pengalaman Plt., Plh., atau lintas instansi', score: 100, detail: 'Rekam jejak kepemimpinan dan mobilitas talenta teruji' },
];

export const PENDIDIKAN_OPTIONS: { value: PendidikanLevel; label: string; score: number }[] = [
  { value: 'sma_d2', label: 'SMA / SMK / Sederajat', score: 60 },
  { value: 'd3', label: 'Diploma III (D-III)', score: 70 },
  { value: 'd4_s1', label: 'Sarjana (S-1) / Diploma IV (D-IV)', score: 80 },
  { value: 's2', label: 'Magister (S-2) / Profesi Spesialis', score: 90 },
  { value: 's3', label: 'Doktor (S-3)', score: 100 },
];

export const KESESUAIAN_BIDANG_OPTIONS: {
  value: KesesuaianBidang;
  label: string;
  score: number;
  note: string;
}[] = [
  { value: 'sangat_sesuai', label: 'Sesuai Rumpun / Nilai Dasar BKN', score: 100, note: 'Program studi serumpun dengan jabatan target atau Mode Nilai Dasar (100)' },
  { value: 'sesuai', label: 'Sesuai / Serumpun', score: 100, note: 'Bidang ilmu mendukung langsung rumpun jabatan target (100)' },
  { value: 'cukup_sesuai', label: 'Lintas Disiplin (Pemetaan Spesifik)', score: 50, note: 'Tidak serumpun pada Mode Pemetaan Spesifik (50)' },
  { value: 'kurang_sesuai', label: 'Tidak Sesuai Rumpun Jabatan Target', score: 50, note: 'Pendidikan tidak serumpun dengan jabatan target (50)' },
];

export const DISIPLIN_OPTIONS: {
  value: DisiplinStatus;
  label: string;
  score: number;
  note: string;
}[] = [
  { value: 'bersih', label: 'Tidak Pernah / > 5 Tahun Berlalu', score: 100, note: 'Memenuhi standar integritas penuh PP No. 94 Tahun 2021 (100)' },
  { value: 'ringan', label: 'Hukuman Disiplin Ringan (≤ 5 Tahun Aktif)', score: 75, note: 'Teguran lisan/tertulis atau pernyataan tidak puas dalam 5 tahun terakhir (75)' },
  { value: 'sedang', label: 'Hukuman Disiplin Sedang (≤ 5 Tahun Aktif)', score: 50, note: 'Pemotongan tukin/penundaan tertentu sesuai PP 94/2021 (50)' },
  { value: 'berat', label: 'Hukuman Disiplin Berat (≤ 5 Tahun Aktif)', score: 25, note: 'Sanksi berat dalam 5 tahun terakhir memengaruhi Sumbu X (25)' },
  { value: 'sedang_menjalani', label: 'Sedang Menjalani Hukuman Disiplin', score: 0, note: 'Sedang menjalani sanksi disiplin aktif (0)' },
];

export const RUBRIK_KOMPETENSI_QUESTIONS: RubricQuestion[] = [
  {
    id: 'komp_manajerial',
    title: 'Kompetensi Manajerial & Pengambilan Keputusan',
    prompt: 'Sejauh mana Anda merencanakan target kerja, mengelola sumber daya, dan menyelesaikan masalah layanan tanpa harus terus diarahkan?',
    anchors: [
      'Masih menunggu arahan rinci',
      'Mandiri untuk tugas rutin harian',
      'Mampu menata prioritas & mitigasi kendala',
      'Mengkoordinasi tim & solusi lintas kendala',
      'Merancang strategi & perbaikan sistem kerja',
    ],
  },
  {
    id: 'komp_soskul',
    title: 'Kompetensi Sosial Kultural (Perekat Bangsa)',
    prompt: 'Bagaimana kemampuan Anda berkolaborasi secara inklusif dengan rekan/masyarakat dari beragam latar belakang saat terjadi perbedaan pandangan?',
    anchors: [
      'Cenderung bekerja sendiri',
      'Kooperatif di lingkaran kerja dekat',
      'Aktif menjaga harmoni & komunikasi tim',
      'Mampu menjembatani perbedaan lintas unit',
      'Menjadi penengah & penggerak kolaborasi luas',
    ],
  },
  {
    id: 'komp_teknis',
    title: 'Penguasaan Kompetensi Teknis Jabatan',
    prompt: 'Bagaimana tingkat penguasaan regulasi, proses bisnis, dan perangkat kerja teknis sesuai jabatan Anda saat ini?',
    anchors: [
      'Tahap belajar dasar proses kerja',
      'Memahami prosedur standar dengan pendampingan',
      'Menguasai tugas teknis secara mandiri & akurat',
      'Menjadi rujukan teknis bagi rekan seunit',
      'Mengembangkan standar/inovasi teknis instansi',
    ],
  },
  {
    id: 'komp_digital',
    title: 'Literasi Digital & Tata Kelola SPBE',
    prompt: 'Seberapa terampil Anda memanfaatkan aplikasi layanan ASN (e-Kinerja, MyASN, Srikandi, pengolahan data) untuk mempercepat pekerjaan?',
    anchors: [
      'Sering terkendala pengoperasian aplikasi',
      'Mampu memakai fitur dasar dengan bantuan',
      'Lancar mengoperasikan aplikasi wajib ASN',
      'Mengolah data/dashboard untuk efisiensi unit',
      'Menginisiasi digitalisasi alur kerja instansi',
    ],
  },
];

export const RUBRIK_POTENSI_QUESTIONS: RubricQuestion[] = [
  {
    id: 'pot_analisis',
    title: 'Daya Analisis & Pemecahan Masalah Kompleks',
    prompt: 'Ketika menghadapi aturan baru atau masalah mendadak di luar SOP rutin, bagaimana cara Anda meresponsnya?',
    anchors: [
      'Menunggu petunjuk teknis tertulis',
      'Mencari contoh penyelesaian sebelumnya',
      'Menganalisis akar masalah & opsi solusi',
      'Menyusun rekomendasi berbasis data & risiko',
      'Merumuskan kebijakan/terobosan berdampak luas',
    ],
  },
  {
    id: 'pot_belajar',
    title: 'Kelincahan Belajar (Learning Agility)',
    prompt: 'Seberapa cepat Anda beradaptasi apabila ditugaskan di bidang baru, aplikasi baru, atau struktur organisasi baru?',
    anchors: [
      'Membutuhkan waktu adaptasi sangat lama',
      'Beradaptasi perlahan dengan bimbingan rutin',
      'Cukup cepat mempelajari pola kerja baru',
      'Proaktif belajar mandiri & langsung produktif',
      'Cepat menguasai hal baru lalu membimbing rekan',
    ],
  },
  {
    id: 'pot_kepemimpinan',
    title: 'Kapasitas Menggerakkan & Mempengaruhi Orang Lain',
    prompt: 'Saat tim menghadapi tenggat ketat atau perubahan kebijakan (seperti SIMATA/e-Kinerja), peran apa yang biasanya Anda ambil?',
    anchors: [
      'Mengikuti arus keputusan tim saja',
      'Menyelesaikan bagian tugas pribadi tepat waktu',
      'Membantu rekan yang kesulitan di sekitar',
      'Menginisiasi pembagian peran agar target tercapai',
      'Memimpin perubahan & menjaga motivasi lintas tim',
    ],
  },
  {
    id: 'pot_resiliensi',
    title: 'Ketangguhan & Orientasi Pertumbuhan Karier',
    prompt: 'Bagaimana sikap Anda saat menerima umpan balik kritis dari pimpinan atau hasil evaluasi kinerja yang belum memuaskan?',
    anchors: [
      'Cenderung defensif atau patah semangat',
      'Menerima masukan namun bingung tindak lanjutnya',
      'Mengevaluasi kekurangan & memperbaiki bertahap',
      'Menjadikan masukan dasar rencana belajar terukur',
      'Konsisten mencari umpan balik untuk naik level',
    ],
  },
];

/**
 * Definisi resmi Kotak 1–9 berdasarkan Kepka BKN No. 411 Tahun 2025,
 * PermenPANRB No. 3 Tahun 2020, dan PermenPANRB No. 20 Tahun 2025:
 * Baris Atas   (Y >= 80, HIGH): [6, 8, 9]
 * Baris Tengah (60 <= Y < 80, MID): [3, 5, 7]
 * Baris Bawah  (Y < 60, LOW):  [1, 2, 4]
 */
export const NINE_BOX_DEFINITIONS: Record<number, BoxDefinition> = {
  1: {
    boxNumber: 1,
    levelX: 'Rendah',
    levelY: 'Di Bawah Ekspektasi',
    gridRow: 3,
    gridCol: 1,
    zone: 'Pembinaan Khusus',
    shortTitle: 'Evaluasi & Pembinaan Dasar',
    officialLabel: 'Kinerja Rendah (< 60) · Potensial Rendah (< 60)',
    summary:
      'Capaian kinerja periodik dan kesiapan potensial masih berada di bawah standar jabatan saat ini. Fokus utama adalah mengaudit kelengkapan data MyASN/e-Kinerja, mengevaluasi kesesuaian penempatan, serta menjalani bimbingan kinerja intensif.',
    followUpActions: [
      'Audit kelengkapan data riwayat pendidikan, JP Diklat, dan sinkronisasi predikat SKP di MyASN/SIASN.',
      'Bimbingan kinerja intensif (performance coaching) dan penyesuaian target RHK bersama atasan langsung.',
      'Evaluasi kesesuaian penempatan jabatan atau diproses sesuai peraturan perundang-undangan bila tidak ada perbaikan.',
    ],
    mythBuster:
      'Masuk Kotak 1 pada simulasi awal sering kali dipicu data e-Kinerja, ijazah, atau sertifikat diklat yang belum dimutakhirkan di SIASN—bukan vonis karier permanen.',
  },
  2: {
    boxNumber: 2,
    levelX: 'Menengah',
    levelY: 'Di Bawah Ekspektasi',
    gridRow: 3,
    gridCol: 2,
    zone: 'Pembinaan Khusus',
    shortTitle: 'Potensi Cukup, Kinerja Perlu Dorongan',
    officialLabel: 'Kinerja Rendah (< 60) · Potensial Menengah (60–<80)',
    summary:
      'Pegawai memiliki modal kompetensi dan potensi yang memadai (Sumbu X 60–<80), tetapi realisasi kinerja periodik pada e-Kinerja masih di bawah ekspektasi (< 60).',
    followUpActions: [
      'Dialog dan konseling kinerja bersama pejabat penilai untuk memetakan hambatan realisasi RHK.',
      'Penyesuaian beban kerja atau penempatan tugas agar selaras dengan kekuatan kompetensi.',
      'Disiplin pengisian rencana aksi bulanan dan pengunggahan tautan bukti dukung di e-Kinerja BKN.',
    ],
    mythBuster:
      'Modal potensial Anda sudah cukup kuat! Menata ulang disiplin bukti dukung e-Kinerja dan menaikkan predikat SKP ke Baik langsung membawa Anda naik ke Kotak 5.',
  },
  3: {
    boxNumber: 3,
    levelX: 'Rendah',
    levelY: 'Sesuai Ekspektasi',
    gridRow: 2,
    gridCol: 1,
    zone: 'Pembinaan Khusus',
    shortTitle: 'Pelaksana Stabil Perlu Penguatan Potensi',
    officialLabel: 'Kinerja Menengah (60–<80) · Potensial Rendah (< 60)',
    summary:
      'Pegawai mampu memenuhi ekspektasi kinerja rutin (Sumbu Y 60–<80), namun skor potensial (uji kompetensi, potensi asesmen, JP Diklat, atau kualifikasi) masih di bawah ambang 60.',
    followUpActions: [
      'Pengembangan kompetensi teknis dan manajerial dasar minimal 20–24 JP per tahun melalui Corporate University/MOOC LAN.',
      'Pemutakhiran data ijazah, gelar, dan riwayat jabatan pada MyASN/SIASN serta pengajuan Profiling ASN/CACT.',
      'Bimbingan kinerja agar hasil kerja terdokumentasi lebih terukur dan konsisten.',
    ],
    mythBuster:
      'Kinerja harian Anda sudah sesuai ekspektasi! Fokus peningkatan bukan menambah jam lembur, melainkan melengkapi sertifikat JP Diklat, data kualifikasi, dan kesiapan asesmen pada Sumbu X.',
  },
  4: {
    boxNumber: 4,
    levelX: 'Tinggi',
    levelY: 'Di Bawah Ekspektasi',
    gridRow: 3,
    gridCol: 3,
    zone: 'Pengembangan & Penyesuaian',
    shortTitle: 'Potensi Tinggi Belum Optimal',
    officialLabel: 'Kinerja Rendah (< 60) · Potensial Tinggi (>= 80)',
    summary:
      'Pegawai memiliki kapabilitas, kompetensi, dan potensi tinggi (Sumbu X >= 80), tetapi capaian kinerja aktual di e-Kinerja belum mencerminkan kapasitas tersebut—sering akibat ketidakcocokan peran atau dokumentasi SKP yang kurang optimal.',
    followUpActions: [
      'Evaluasi kesesuaian penempatan jabatan agar potensi tinggi tersalurkan pada tugas strategis.',
      'Dialog ekspektasi kinerja dan penyusunan RHK yang terukur bersama atasan langsung.',
      'Pendampingan eksekusi rencana aksi periodik dan pengunggahan eviden agar predikat SKP naik.',
    ],
    mythBuster:
      'Kapasitas potensial Anda sudah berada di level puncak (>= 80)! Begitu predikat SKP mencapai Baik atau Sangat Baik, Anda langsung melompat ke Kotak 7 atau Kotak 9 (Talent Pool).',
  },
  5: {
    boxNumber: 5,
    levelX: 'Menengah',
    levelY: 'Sesuai Ekspektasi',
    gridRow: 2,
    gridCol: 2,
    zone: 'Pengembangan & Penyesuaian',
    shortTitle: 'Tulang Punggung Organisasi',
    officialLabel: 'Kinerja Menengah (60–<80) · Potensial Menengah (60–<80)',
    summary:
      'Kategori inti (core employee) tempat mayoritas ASN berada pada fase awal penerapan SIMATA. Kinerja stabil sesuai ekspektasi dan potensial berada pada level menengah yang siap didorong naik.',
    followUpActions: [
      'Susun RHK dan rencana aksi terukur yang melampaui ekspektasi agar predikat e-Kinerja naik dari Baik ke Sangat Baik (menuju Kotak 8).',
      'Lengkapi 20–24+ JP Diklat, aktif di tim kerja lintas unit, dan siapkan uji kompetensi/Profiling ASN (menuju Kotak 7).',
      'Pastikan seluruh bukti dukung e-Kinerja dan riwayat MyASN tersinkronisasi penuh.',
    ],
    mythBuster:
      'Berada di Kotak 5 adalah posisi yang sehat dan sangat wajar! Anda cukup menembus skor >= 80 pada salah satu sumbu (Kinerja ke Kotak 8, atau Potensial ke Kotak 7) untuk masuk Talent Pool.',
  },
  6: {
    boxNumber: 6,
    levelX: 'Rendah',
    levelY: 'Di Atas Ekspektasi',
    gridRow: 1,
    gridCol: 1,
    zone: 'Pengembangan & Penyesuaian',
    shortTitle: 'Pekerja Andal Berkinerja Tinggi',
    officialLabel: 'Kinerja Tinggi (>= 80) · Potensial Rendah (< 60)',
    summary:
      'Pegawai sangat berprestasi pada tugas saat ini (Sumbu Y >= 80), tetapi kapasitas potensial untuk memikul tanggung jawab jenjang lebih tinggi masih di bawah ambang 60.',
    followUpActions: [
      'Pertahankan prestasi kerja dan berikan apresiasi atas kontribusi kinerja di atas ekspektasi.',
      'Rotasi tugas terukur dan pemenuhan JP Diklat untuk memperluas wawasan lintas fungsi.',
      'Lengkapi asesmen kompetensi/potensi resmi BKN serta pencantuman gelar/kualifikasi agar Sumbu X menembus >= 60 (Kotak 8).',
    ],
    mythBuster:
      'Kinerja Anda sudah luar biasa! Untuk masuk Kelompok Rencana Suksesi (Kotak 8), Anda tinggal mendorong Sumbu X melewati angka 60 lewat JP Diklat, pemutakhiran MyASN, dan asesmen resmi.',
  },
  7: {
    boxNumber: 7,
    levelX: 'Tinggi',
    levelY: 'Sesuai Ekspektasi',
    gridRow: 2,
    gridCol: 3,
    zone: 'Talent Pool & Suksesi',
    shortTitle: 'Kader Suksesi Berpotensi Tinggi',
    officialLabel: 'Kinerja Menengah (60–<80) · Potensial Tinggi (>= 80)',
    summary:
      'Masuk dalam Kelompok Rencana Suksesi Instansi (Talent Pool). Pegawai memiliki kesiapan kompetensi, kualifikasi, dan potensi kepemimpinan tinggi dengan kinerja stabil sesuai ekspektasi.',
    followUpActions: [
      'Dipertahankan dalam Kelompok Rencana Suksesi Instansi (tetap mengikuti uji kompetensi teknis tambahan oleh Komite Talenta sesuai PermenPANRB 20/2025 saat pengisian jabatan target).',
      'Perluasan jabatan (job enlargement) atau penugasan tim strategis untuk menguji daya dorong output.',
      'Dialog kinerja dan peningkatan RHK/inovasi agar Sumbu Y menembus >= 80 menuju Kotak 9.',
    ],
    mythBuster:
      'Kotak 7 sudah termasuk Talent Pool prioritas! Dengan Sumbu X sudah >= 80, memperkuat predikat SKP menjadi Sangat Baik serta dokumentasi inovasi/tim kerja langsung membawa Anda ke Kotak 9.',
  },
  8: {
    boxNumber: 8,
    levelX: 'Menengah',
    levelY: 'Di Atas Ekspektasi',
    gridRow: 1,
    gridCol: 2,
    zone: 'Talent Pool & Suksesi',
    shortTitle: 'Talenta Suksesi Berkinerja Unggul',
    officialLabel: 'Kinerja Tinggi (>= 80) · Potensial Menengah (60–<80)',
    summary:
      'Masuk dalam Kelompok Rencana Suksesi Instansi (Talent Pool). Pegawai konsisten melampaui ekspektasi kerja (Sumbu Y >= 80) dengan potensi menengah yang siap dikembangkan ke jenjang berikutnya.',
    followUpActions: [
      'Dipertahankan dalam Kelompok Rencana Suksesi Instansi dan disiapkan uji kompetensi teknis tambahan (PermenPANRB 20/2025) saat pengisian jabatan target.',
      'Rotasi atau pengayaan jabatan (job enrichment) untuk memperkaya rekam jejak lintas fungsi.',
      'Prioritas pengembangan kompetensi lanjutan, sertifikasi, dan asesmen agar Sumbu X menembus >= 80 (Kotak 9).',
    ],
    mythBuster:
      'Kotak 8 sudah berada di jalur Kelompok Rencana Suksesi! Menambah jam pelatihan, pengalaman rotasi/Plt., dan skor asesmen resmi akan mengangkat Anda ke puncak Kotak 9.',
  },
  9: {
    boxNumber: 9,
    levelX: 'Tinggi',
    levelY: 'Di Atas Ekspektasi',
    gridRow: 1,
    gridCol: 3,
    zone: 'Talent Pool & Suksesi',
    shortTitle: 'Kelompok Rencana Suksesi Utama',
    officialLabel: 'Kinerja Tinggi (>= 80) · Potensial Tinggi (>= 80)',
    summary:
      'Posisi puncak Manajemen Talenta ASN (Kelompok Rencana Suksesi Utama). Pegawai memadukan prestasi kinerja di atas ekspektasi dengan kapasitas kompetensi, potensi, kualifikasi, dan integritas yang sangat kuat.',
    followUpActions: [
      'Diprioritaskan dalam Kelompok Rencana Suksesi Utama Instansi/Nasional dan penempatan pada Jabatan Target (melalui verifikasi kompetensi teknis Komite Talenta sesuai PermenPANRB 20/2025).',
      'Diberikan penghargaan, penugasan strategis lintas unit/instansi (mobilitas talenta), serta peran mentor.',
      'Pertahankan konsistensi bukti dukung e-Kinerja, kepatuhan disiplin PP 94/2021, dan pemutakhiran JP Diklat.',
    ],
    mythBuster:
      'Kotak 9 bersifat dinamis per periode evaluasi—konsistensi e-Kinerja, kelengkapan data MyASN, dan integritas tetap wajib dijaga setiap tahun.',
  },
};

export const GRID_BOX_ORDER: number[][] = [
  [6, 8, 9], // Baris Atas: Di Atas Ekspektasi (Y >= 80)
  [3, 5, 7], // Baris Tengah: Sesuai Ekspektasi (60 <= Y < 80)
  [1, 2, 4], // Baris Bawah: Di Bawah Ekspektasi (Y < 60)
];

export const DEFAULT_SIMULATION_INPUT: AsnSimulationInput = {
  label: 'Simulasi Evaluasi 2026',
  pegawaiName: '',
  statusAsn: 'PNS',
  kelompokJabatan: 'Fungsional',
  jenjangFungsional: 'Ahli Muda',
  tipeInstansi: 'Daerah',
  assessmentMode: 'estimasi',
  snapshot: {
    skpPredikat: 'baik',
    penghargaanScore: 25,
    timKerjaScore: 50,
    umpanBalik360Score: 75,
    kompetensiResmi: 76,
    potensiResmi: 75,
    rubrikKompetensi: [3, 4, 4, 3],
    rubrikPotensi: [3, 3, 3, 4],
    jpDiklat: 16,
    pengalamanJabatanScore: 72,
    pendidikan: 'd4_s1',
    kesesuaianBidang: 'sesuai',
    disiplinStatus: 'bersih',
  },
};

export interface AsnPresetScenario {
  id: string;
  title: string;
  shortLabel: string;
  subtitle: string;
  input: AsnSimulationInput;
  checkedMyAsn: MyAsnChecklistItem['id'][];
}

export const ASN_PRESET_SCENARIOS: AsnPresetScenario[] = [
  {
    id: 'jpt_administrator',
    title: 'JPT / Administrator (Kandidat Suksesi)',
    shortLabel: 'JPT / Administrator',
    subtitle: 'Memiliki skor resmi Assessment Center BKN, S2 linier, rekam jejak multi-jabatan & SKP Sangat Baik',
    input: {
      label: 'Contoh Profil: Administrator / Kandidat JPT',
      pegawaiName: 'Hendra Wijaya (Contoh)',
      statusAsn: 'PNS',
      kelompokJabatan: 'Administrator',
      jenjangFungsional: 'Kepala Bidang Perencanaan',
      tipeInstansi: 'Daerah',
      assessmentMode: 'resmi',
      snapshot: {
        skpPredikat: 'sangat_baik',
        penghargaanScore: 85,
        timKerjaScore: 100,
        umpanBalik360Score: 90,
        kompetensiResmi: 86,
        potensiResmi: 85,
        rubrikKompetensi: [4, 5, 4, 4],
        rubrikPotensi: [4, 4, 5, 4],
        jpDiklat: 32,
        pengalamanJabatanScore: 100,
        pendidikan: 's2',
        kesesuaianBidang: 'sangat_sesuai',
        disiplinStatus: 'bersih',
      },
    },
    checkedMyAsn: [
      'skp_ekinerja',
      'jp_diklat',
      'ijazah_gelar',
      'riwayat_jabatan',
      'penghargaan',
      'sk_tim_kerja',
      'hasil_asesmen',
    ],
  },
  {
    id: 'jabatan_fungsional',
    title: 'Jabatan Fungsional Ahli Muda',
    shortLabel: 'Jabatan Fungsional',
    subtitle: 'SKP Baik, aktif di tim kerja, menguji jalur realistis naik ke Kotak 8 atau Kotak 9 (Talent Pool)',
    input: {
      label: 'Contoh Profil: Jabatan Fungsional Ahli Muda',
      pegawaiName: 'Nadia Kusuma (Contoh)',
      statusAsn: 'PNS',
      kelompokJabatan: 'Fungsional',
      jenjangFungsional: 'Analis SDM Aparatur Ahli Muda',
      tipeInstansi: 'Pusat',
      assessmentMode: 'estimasi',
      snapshot: {
        skpPredikat: 'baik',
        penghargaanScore: 70,
        timKerjaScore: 85,
        umpanBalik360Score: 90,
        kompetensiResmi: 78,
        potensiResmi: 75,
        rubrikKompetensi: [4, 4, 4, 4],
        rubrikPotensi: [4, 4, 3, 4],
        jpDiklat: 20,
        pengalamanJabatanScore: 86,
        pendidikan: 'd4_s1',
        kesesuaianBidang: 'sangat_sesuai',
        disiplinStatus: 'bersih',
      },
    },
    checkedMyAsn: ['skp_ekinerja', 'jp_diklat', 'ijazah_gelar', 'riwayat_jabatan'],
  },
  {
    id: 'jabatan_pelaksana',
    title: 'Jabatan Pelaksana / PPPK Awal Karier',
    shortLabel: 'Pelaksana',
    subtitle: 'SKP Baik, belum ikut Assessment Center, JP Diklat & data MyASN masih perlu dilengkapi',
    input: {
      label: 'Contoh Profil: Jabatan Pelaksana Awal Karier',
      pegawaiName: 'Raka Pratama (Contoh)',
      statusAsn: 'PPPK',
      kelompokJabatan: 'Pelaksana',
      jenjangFungsional: 'Pengolah Data & Informasi',
      tipeInstansi: 'Daerah',
      assessmentMode: 'estimasi',
      snapshot: {
        skpPredikat: 'baik',
        penghargaanScore: 40,
        timKerjaScore: 50,
        umpanBalik360Score: 75,
        kompetensiResmi: 64,
        potensiResmi: 65,
        rubrikKompetensi: [2, 3, 3, 4],
        rubrikPotensi: [3, 4, 2, 3],
        jpDiklat: 8,
        pengalamanJabatanScore: 55,
        pendidikan: 'd3',
        kesesuaianBidang: 'cukup_sesuai',
        disiplinStatus: 'bersih',
      },
    },
    checkedMyAsn: ['skp_ekinerja'],
  },
];

// --- Core Pure Scoring Primitives (Kepka BKN No. 411/2025) ---

export function clamp100(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function classifyScore(score: number): Level3 {
  const clamped = clamp100(score);
  if (clamped >= 80) return 'HIGH';
  if (clamped >= 60) return 'MID';
  return 'LOW';
}

export function mapToNineBox(scoreX: number, scoreY: number): number {
  const x = classifyScore(scoreX);
  const y = classifyScore(scoreY);

  if (y === 'HIGH' && x === 'HIGH') return 9;
  if (y === 'HIGH' && x === 'MID') return 8;
  if (y === 'MID' && x === 'HIGH') return 7;
  if (y === 'HIGH' && x === 'LOW') return 6;
  if (y === 'MID' && x === 'MID') return 5;
  if (y === 'LOW' && x === 'HIGH') return 4;
  if (y === 'MID' && x === 'LOW') return 3;
  if (y === 'LOW' && x === 'MID') return 2;
  return 1;
}

export const determineBoxNumber = mapToNineBox;

/** Normalisasi skor potensi 8 indikator BKN (0–40) ke skala 0–100 */
export function normalizePotensiRaw40(rawScore40: number): number {
  if (!Number.isFinite(rawScore40)) return 0;
  const clamped40 = Math.max(0, Math.min(40, rawScore40));
  return Number(((clamped40 / 40) * 100).toFixed(2));
}

/** Konversi balik skala 0–100 ke skala 0–40 (untuk sinkronisasi tampilan input 0–40) */
export function score100ToPotensiRaw40(score100: number): number {
  const clamped = clamp100(score100);
  return Math.round(((clamped / 100) * 40) * 10) / 10;
}

/** Konversi opsional rata-rata nilai kuantitatif periodik (0–100) ke predikat SKP */
export function quantitativeScoreToSkp(numericScore: number): SkpPredikat {
  const clamped = clamp100(numericScore);
  if (clamped >= 90) return 'sangat_baik';
  if (clamped >= 75) return 'baik';
  if (clamped >= 60) return 'butuh_perbaikan';
  if (clamped >= 45) return 'kurang';
  return 'sangat_kurang';
}

/** Sumbu Y: Kinerja Utama (60%) + Kinerja Penguat (40% = 15% + 15% + 10%) */
export function calcPerformanceY(params: {
  skpScore: number;
  awardScore: number;
  teamWorkScore: number;
  feedback360Score: number;
}): number {
  const kinerjaUtama = clamp100(params.skpScore);
  const kinerjaPenguat =
    clamp100(params.awardScore) * (15 / 40) +
    clamp100(params.teamWorkScore) * (15 / 40) +
    clamp100(params.feedback360Score) * (10 / 40);

  return Number((kinerjaUtama * 0.6 + kinerjaPenguat * 0.4).toFixed(2));
}

/** Sumbu X: Kompetensi (40%) + Potensi (25%) + Kualifikasi (20%) + Integritas (15%) */
export function calcPotentialX(params: {
  competencyAssessmentScore: number;
  jpDevelopmentScore: number;
  jobExperienceScore: number;
  potentialScore100: number;
  educationLevelScore: number;
  degreeLinearityScore: number;
  integrityScore: number;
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
    (kompetensi * 0.4 + potensi * 0.25 + kualifikasi * 0.2 + integritas * 0.15).toFixed(2),
  );
}

export function rubricAverageToScore(values: [number, number, number, number]): number {
  const mapLevel = (v: number): number => {
    const clamped = Math.max(1, Math.min(5, Math.round(v)));
    const table: Record<number, number> = { 1: 35, 2: 52, 3: 68, 4: 82, 5: 94 };
    return table[clamped] ?? 68;
  };
  const sum = values.reduce((acc, v) => acc + mapLevel(v), 0);
  return Math.round((sum / values.length) * 10) / 10;
}

export function jpDiklatToScore(jp: number, statusAsn: StatusAsn): number {
  const target = statusAsn === 'PPPK' ? 24 : 20;
  if (jp <= 0) return 20;
  if (jp < target * 0.5) return 45;
  if (jp < target) return 68;
  if (jp < target * 1.5) return 86;
  return 100;
}

export function getAxisLevelX(scoreX: number): AxisLevelX {
  const code = classifyScore(scoreX);
  if (code === 'HIGH') return 'Tinggi';
  if (code === 'MID') return 'Menengah';
  return 'Rendah';
}

export function getAxisLevelY(scoreY: number): AxisLevelY {
  const code = classifyScore(scoreY);
  if (code === 'HIGH') return 'Di Atas Ekspektasi';
  if (code === 'MID') return 'Sesuai Ekspektasi';
  return 'Di Bawah Ekspektasi';
}

export function calculateConfidenceSummary(
  assessmentMode: AssessmentMode,
  checkedMyAsnIds?: MyAsnChecklistItem['id'][],
): ConfidenceSummary {
  const base = assessmentMode === 'resmi' ? 75 : 48;
  const totalItems = MYASN_CHECKLIST_ITEMS.length;
  const checkedCount = Array.isArray(checkedMyAsnIds)
    ? Math.min(totalItems, new Set(checkedMyAsnIds).size)
    : assessmentMode === 'resmi'
      ? 5
      : 2;
  const bonus = Math.round((checkedCount / totalItems) * 25);
  const score = Math.min(100, base + bonus);

  if (assessmentMode === 'resmi' && score >= 85) {
    return {
      score,
      label: 'Tinggi (Data Tervalidasi)',
      note: 'Menggunakan nilai resmi BKN dan mayoritas data MyASN/e-Kinerja telah terverifikasi.',
    };
  }
  if (score >= 68) {
    return {
      score,
      label: 'Menengah (Sebagian Estimasi)',
      note:
        assessmentMode === 'resmi'
          ? 'Nilai asesmen resmi sudah diisi; lengkapi sisa checklist pemutakhiran data MyASN agar makin akurat.'
          : 'Kelengkapan data MyASN baik, namun komponen kompetensi & potensi masih menggunakan Estimasi Mandiri.',
    };
  }
  return {
    score,
    label: 'Awal (Estimasi Mandiri)',
    note: 'Berbasis kuesioner Estimasi Mandiri. Lengkapi asesmen resmi CACT/Profiling ASN dan checklist MyASN untuk akurasi penuh.',
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export interface TalentMappingOverrides {
  weights?: {
    yKinerjaUtama: number;
    yPenghargaan: number;
    yPenugasanTim: number;
    yUmpanBalik360: number;
    xKompetensiAsesmen: number;
    xPengembanganDiklat: number;
    xPengalamanJabatan: number;
    xPotensiCact: number;
    xPendidikanFormal: number;
    xKesesuaianBidang: number;
    xIntegritasDisiplin: number;
  };
  effectivePenghargaanScore?: number;
  effectiveDisiplinScore?: number;
  effectiveKesesuaianScore?: number;
  kesesuaianDetailOverride?: string;
  diklatScoreOverride?: number;
  diklatDetailOverride?: string;
}

export function calculateTalentMapping(
  input: AsnSimulationInput,
  checkedMyAsnIds?: MyAsnChecklistItem['id'][],
  overrides?: TalentMappingOverrides,
): TalentMappingResult {
  const s = input.snapshot;
  const isEstimated = input.assessmentMode === 'estimasi';

  const w = overrides?.weights ?? {
    yKinerjaUtama: 60,
    yPenghargaan: 15,
    yPenugasanTim: 15,
    yUmpanBalik360: 10,
    xKompetensiAsesmen: 20,
    xPengembanganDiklat: 10,
    xPengalamanJabatan: 10,
    xPotensiCact: 25,
    xPendidikanFormal: 10,
    xKesesuaianBidang: 10,
    xIntegritasDisiplin: 15,
  };

  // --- SUMBU Y: KINERJA (Total 100%) ---
  const skpOpt = SKP_OPTIONS.find((o) => o.value === s.skpPredikat) ?? SKP_OPTIONS[1];
  const skpRaw = skpOpt.score;
  const penghRaw = clamp100(
    overrides?.effectivePenghargaanScore !== undefined
      ? overrides.effectivePenghargaanScore
      : s.penghargaanScore,
  );
  const timRaw = clamp100(s.timKerjaScore);
  const feedbackRaw = clamp100(s.umpanBalik360Score);

  const penguatTotalWeight = w.yPenghargaan + w.yPenugasanTim + w.yUmpanBalik360;

  const breakdownY: ComponentBreakdownItem[] = [
    {
      id: 'y_skp',
      axis: 'Y',
      group: `Kinerja Utama (${w.yKinerjaUtama}%)`,
      label: 'Evaluasi Kinerja Tahunan (SKP / e-Kinerja)',
      weightPercent: w.yKinerjaUtama,
      rawScore: skpRaw,
      weightedScore: round1(skpRaw * (w.yKinerjaUtama / 100)),
      detailText: `Predikat ${skpOpt.label}`,
    },
    {
      id: 'y_penghargaan',
      axis: 'Y',
      group: `Kinerja Penguat (${penguatTotalWeight}%)`,
      label: 'Penghargaan & Prestasi Kerja (5 Tahun Aktif)',
      weightPercent: w.yPenghargaan,
      rawScore: penghRaw,
      weightedScore: round1(penghRaw * (w.yPenghargaan / 100)),
      detailText:
        PENGHARGAAN_OPTIONS.find((o) => o.score === penghRaw)?.label ?? `Skor ${penghRaw}`,
    },
    {
      id: 'y_timkerja',
      axis: 'Y',
      group: `Kinerja Penguat (${penguatTotalWeight}%)`,
      label: 'Penugasan Tim Kerja Strategis',
      weightPercent: w.yPenugasanTim,
      rawScore: timRaw,
      weightedScore: round1(timRaw * (w.yPenugasanTim / 100)),
      detailText: TIM_KERJA_OPTIONS.find((o) => o.score === timRaw)?.label ?? `Skor ${timRaw}`,
    },
    {
      id: 'y_feedback',
      axis: 'Y',
      group: `Kinerja Penguat (${penguatTotalWeight}%)`,
      label: 'Umpan Balik Kinerja 360° (BerAKHLAK)',
      weightPercent: w.yUmpanBalik360,
      rawScore: feedbackRaw,
      weightedScore: round1(feedbackRaw * (w.yUmpanBalik360 / 100)),
      detailText:
        UMPAN_BALIK_360_OPTIONS.find((o) => o.score === feedbackRaw)?.label ?? `Skor ${feedbackRaw}`,
    },
  ];

  const scoreY = round1(
    skpRaw * (w.yKinerjaUtama / 100) +
      penghRaw * (w.yPenghargaan / 100) +
      timRaw * (w.yPenugasanTim / 100) +
      feedbackRaw * (w.yUmpanBalik360 / 100),
  );

  // --- SUMBU X: POTENSIAL (Total 100%) ---
  const kompRaw = isEstimated
    ? rubricAverageToScore(s.rubrikKompetensi)
    : clamp100(s.kompetensiResmi);
  const jpRaw =
    overrides?.diklatScoreOverride !== undefined
      ? clamp100(overrides.diklatScoreOverride)
      : jpDiklatToScore(s.jpDiklat, input.statusAsn);
  const expRaw = clamp100(s.pengalamanJabatanScore);
  const potRaw = isEstimated
    ? rubricAverageToScore(s.rubrikPotensi)
    : clamp100(s.potensiResmi);

  const pendOpt = PENDIDIKAN_OPTIONS.find((o) => o.value === s.pendidikan) ?? PENDIDIKAN_OPTIONS[2];
  const bidangOpt =
    KESESUAIAN_BIDANG_OPTIONS.find((o) => o.value === s.kesesuaianBidang) ??
    KESESUAIAN_BIDANG_OPTIONS[0];
  const bidangScore =
    overrides?.effectiveKesesuaianScore !== undefined
      ? clamp100(overrides.effectiveKesesuaianScore)
      : bidangOpt.score;
  const disiplinOpt =
    DISIPLIN_OPTIONS.find((o) => o.value === s.disiplinStatus) ?? DISIPLIN_OPTIONS[0];
  const disiplinScore =
    overrides?.effectiveDisiplinScore !== undefined
      ? clamp100(overrides.effectiveDisiplinScore)
      : disiplinOpt.score;

  const targetJp = input.statusAsn === 'PPPK' ? 24 : 20;
  const kompGroupWeight = w.xKompetensiAsesmen + w.xPengembanganDiklat + w.xPengalamanJabatan;
  const kualGroupWeight = w.xPendidikanFormal + w.xKesesuaianBidang;

  const breakdownX: ComponentBreakdownItem[] = [
    {
      id: 'x_kompetensi',
      axis: 'X',
      group: `Kompetensi (${kompGroupWeight}%)`,
      label: 'Penilaian Kompetensi / Job Match SKJ',
      weightPercent: w.xKompetensiAsesmen,
      rawScore: kompRaw,
      weightedScore: round1(kompRaw * (w.xKompetensiAsesmen / 100)),
      detailText: isEstimated
        ? `Estimasi mandiri rubrik 4 dimensi (${kompRaw})`
        : `Nilai resmi uji kompetensi (${kompRaw})`,
      isEstimated,
    },
    {
      id: 'x_jp',
      axis: 'X',
      group: `Kompetensi (${kompGroupWeight}%)`,
      label: 'Pengembangan Kompetensi / Diklat (3 Tahun Terakhir)',
      weightPercent: w.xPengembanganDiklat,
      rawScore: jpRaw,
      weightedScore: round1(jpRaw * (w.xPengembanganDiklat / 100)),
      detailText:
        overrides?.diklatDetailOverride ??
        `${s.jpDiklat} JP tercatat (standar ${input.statusAsn}: ${targetJp} JP/tahun)`,
    },
    {
      id: 'x_pengalaman',
      axis: 'X',
      group: `Kompetensi (${kompGroupWeight}%)`,
      label: 'Pengalaman Jabatan, Mutasi & Plt./Plh.',
      weightPercent: w.xPengalamanJabatan,
      rawScore: expRaw,
      weightedScore: round1(expRaw * (w.xPengalamanJabatan / 100)),
      detailText:
        PENGALAMAN_JABATAN_OPTIONS.find((o) => o.score === expRaw)?.label ?? `Skor ${expRaw}`,
    },
    {
      id: 'x_potensi',
      axis: 'X',
      group: `Potensi (${w.xPotensiCact}%)`,
      label: 'Penilaian 8 Aspek Potensi ProASN / CACT BKN',
      weightPercent: w.xPotensiCact,
      rawScore: potRaw,
      weightedScore: round1(potRaw * (w.xPotensiCact / 100)),
      detailText: isEstimated
        ? `Estimasi mandiri rubrik potensi (${potRaw})`
        : `Job Fit ${potRaw}% (CACT ${score100ToPotensiRaw40(potRaw)}/40)`,
      isEstimated,
    },
    {
      id: 'x_pendidikan',
      axis: 'X',
      group: `Kualifikasi (${kualGroupWeight}%)`,
      label: 'Tingkat Pendidikan Formal (SIASN)',
      weightPercent: w.xPendidikanFormal,
      rawScore: pendOpt.score,
      weightedScore: round1(pendOpt.score * (w.xPendidikanFormal / 100)),
      detailText: pendOpt.label,
    },
    {
      id: 'x_bidang',
      axis: 'X',
      group: `Kualifikasi (${kualGroupWeight}%)`,
      label: 'Kesesuaian Bidang Ilmu',
      weightPercent: w.xKesesuaianBidang,
      rawScore: bidangScore,
      weightedScore: round1(bidangScore * (w.xKesesuaianBidang / 100)),
      detailText: overrides?.kesesuaianDetailOverride ?? bidangOpt.label,
    },
    {
      id: 'x_integritas',
      axis: 'X',
      group: `Integritas & Moralitas (${w.xIntegritasDisiplin}%)`,
      label: 'Rekam Jejak Disiplin (PP No. 94 Tahun 2021 · 5 Tahun Aktif)',
      weightPercent: w.xIntegritasDisiplin,
      rawScore: disiplinScore,
      weightedScore: round1(disiplinScore * (w.xIntegritasDisiplin / 100)),
      detailText: disiplinOpt.label,
    },
  ];

  const scoreX = round1(
    kompRaw * (w.xKompetensiAsesmen / 100) +
      jpRaw * (w.xPengembanganDiklat / 100) +
      expRaw * (w.xPengalamanJabatan / 100) +
      potRaw * (w.xPotensiCact / 100) +
      pendOpt.score * (w.xPendidikanFormal / 100) +
      bidangScore * (w.xKesesuaianBidang / 100) +
      disiplinScore * (w.xIntegritasDisiplin / 100),
  );

  const talentScore = round1(scoreY * 0.5 + scoreX * 0.5);
  const levelCodeX = classifyScore(scoreX);
  const levelCodeY = classifyScore(scoreY);
  const levelX = getAxisLevelX(scoreX);
  const levelY = getAxisLevelY(scoreY);
  const boxNumber = mapToNineBox(scoreX, scoreY);
  const boxInfo = NINE_BOX_DEFINITIONS[boxNumber];
  const confidence = calculateConfidenceSummary(input.assessmentMode, checkedMyAsnIds);

  const idpRecommendations = generateIdpRecommendations(input, scoreX, scoreY, boxNumber, {
    skpRaw,
    penghRaw,
    timRaw,
    kompRaw,
    jpRaw,
    expRaw,
    potRaw,
    pendScore: pendOpt.score,
    bidangScore,
    disiplinScore,
    targetJp,
  });

  // Kotak 7 = Y MID (>=60) x X HIGH (>=80)
  const gapToBox7 = {
    deltaX: round1(Math.max(0, 80 - scoreX)),
    deltaY: round1(Math.max(0, 60 - scoreY)),
    achieved: scoreX >= 80 && scoreY >= 60,
  };
  // Kotak 8 = Y HIGH (>=80) x X MID (>=60)
  const gapToBox8 = {
    deltaX: round1(Math.max(0, 60 - scoreX)),
    deltaY: round1(Math.max(0, 80 - scoreY)),
    achieved: scoreX >= 60 && scoreY >= 80,
  };
  // Kotak 9 = Y HIGH (>=80) x X HIGH (>=80)
  const gapToBox9 = {
    deltaX: round1(Math.max(0, 80 - scoreX)),
    deltaY: round1(Math.max(0, 80 - scoreY)),
    achieved: scoreX >= 80 && scoreY >= 80,
  };

  return {
    scoreX,
    scoreY,
    talentScore,
    levelX,
    levelY,
    levelCodeX,
    levelCodeY,
    boxNumber,
    boxInfo,
    isEstimated,
    confidenceScore: confidence.score,
    confidence,
    breakdownY,
    breakdownX,
    idpRecommendations,
    gapToBox7,
    gapToBox8,
    gapToBox9,
  };
}

interface RawScoresBag {
  skpRaw: number;
  penghRaw: number;
  timRaw: number;
  kompRaw: number;
  jpRaw: number;
  expRaw: number;
  potRaw: number;
  pendScore: number;
  bidangScore: number;
  disiplinScore: number;
  targetJp: number;
}

/** Menghasilkan Top 3 Quick Wins IDP diurutkan berdasarkan Marginal Gain per Effort */
function generateIdpRecommendations(
  input: AsnSimulationInput,
  scoreX: number,
  scoreY: number,
  boxNumber: number,
  raw: RawScoresBag,
): IdpRecommendation[] {
  const candidates: (IdpRecommendation & { marginalGainPerEffort: number })[] = [];

  if (raw.skpRaw < 100) {
    const potentialDelta = round1((100 - raw.skpRaw) * 0.6);
    const effortDivisor = raw.skpRaw < 80 ? 1.1 : 1.4;
    candidates.push({
      id: 'idp_skp',
      priority: raw.skpRaw < 80 ? 'Prioritas Utama' : 'Penguatan',
      axis: 'Sumbu Y (Kinerja)',
      method702010: '20% Coaching & Mentoring',
      effortLevel: 'Cepat (1–3 Bulan)',
      title: 'Tingkatkan Predikat SKP e-Kinerja ke Sangat Baik',
      action:
        'Lakukan dialog ekspektasi awal periode bersama pejabat penilai, tajamkan indikator RHK yang melampaui ekspektasi, dan unggah bukti dukung tepat waktu setiap triwulan.',
      estimatedGain: `Potensi +${potentialDelta} poin Sumbu Y`,
      myAsnLink: 'e-Kinerja BKN · Evaluasi Periodik',
      relatedChecklistId: 'skp_ekinerja',
      marginalGainPerEffort: potentialDelta / effortDivisor,
    });
  }

  if (raw.jpRaw < 86) {
    const potentialDelta = round1((86 - raw.jpRaw) * 0.1);
    const maxDelta = round1((100 - raw.jpRaw) * 0.1);
    candidates.push({
      id: 'idp_jp',
      priority: raw.jpRaw <= 45 ? 'Prioritas Utama' : 'Penguatan',
      axis: 'Sumbu X (Potensial)',
      method702010: '10% Pelatihan & Pendidikan',
      effortLevel: 'Cepat (1–3 Bulan)',
      title: `Penuhi Standar ${raw.targetJp}+ JP Pengembangan Kompetensi`,
      action: `Selesaikan pelatihan teknis/manajerial melalui Corporate University instansi atau MOOC LAN/BKN hingga minimal ${raw.targetJp} JP lalu unggah sertifikatnya ke MyASN.`,
      estimatedGain: `Potensi +${potentialDelta} hingga +${maxDelta} poin Sumbu X`,
      myAsnLink: 'MyASN · Riwayat Pengembangan Kompetensi',
      relatedChecklistId: 'jp_diklat',
      marginalGainPerEffort: maxDelta / 0.65,
    });
  }

  if (raw.timRaw < 85 || raw.penghRaw < 85) {
    const deltaY = round1(
      (85 - Math.min(85, raw.timRaw)) * 0.15 + (85 - Math.min(85, raw.penghRaw)) * 0.15,
    );
    candidates.push({
      id: 'idp_tim_inovasi',
      priority: scoreY < 80 ? 'Prioritas Utama' : 'Penguatan',
      axis: 'Sumbu Y (Kinerja)',
      method702010: '70% Penugasan & Praktik',
      effortLevel: 'Menengah (3–6 Bulan)',
      title: 'Aktif dalam Tim Kerja Lintas Unit & Dokumentasi Inovasi',
      action:
        'Ambil peran koordinator/anggota tim kerja lintas unit atau luncurkan perbaikan SOP/inovasi terukur yang didukung SK resmi untuk mendongkrak Kinerja Penguat (40%).',
      estimatedGain: `Potensi +${Math.max(2.2, deltaY)} poin Sumbu Y`,
      myAsnLink: 'e-Kinerja & MyASN · SK Tim Kerja & Penghargaan',
      relatedChecklistId: 'sk_tim_kerja',
      marginalGainPerEffort: Math.max(2.2, deltaY) / 1.15,
    });
  }

  if (input.assessmentMode === 'estimasi' || raw.potRaw < 80 || raw.kompRaw < 80) {
    const deltaPot = Math.max(0, 84 - raw.potRaw) * 0.25;
    const deltaKomp = Math.max(0, 84 - raw.kompRaw) * 0.2;
    const totalDelta = round1(Math.max(2.5, deltaPot + deltaKomp));
    candidates.push({
      id: 'idp_asesmen',
      priority: scoreX < 60 ? 'Prioritas Utama' : 'Penguatan',
      axis: 'Sumbu X (Potensial)',
      method702010: '20% Coaching & Mentoring',
      effortLevel: 'Menengah (3–6 Bulan)',
      title:
        input.assessmentMode === 'estimasi'
          ? 'Ajukan Pemetaan Profiling ASN / CACT BKN Resmi'
          : 'Tutup Kesenjangan Kompetensi Manajerial & Teknis',
      action:
        input.assessmentMode === 'estimasi'
          ? 'Koordinasikan dengan BKPSDM/Biro SDM untuk mengikuti pemetaan potensi dan kompetensi resmi BKN agar skor Sumbu X tervalidasi (meningkatkan Confidence Level).'
          : 'Pelajari umpan balik hasil asesmen terakhir, latih dimensi kompetensi terendah lewat coaching atasan dan simulasi studi kasus.',
      estimatedGain: `Potensi +${totalDelta} poin Sumbu X`,
      myAsnLink: 'MyASN / SIASN · Profil Kompetensi & Potensi',
      relatedChecklistId: 'hasil_asesmen',
      marginalGainPerEffort: totalDelta / 1.35,
    });
  }

  if (raw.expRaw < 86) {
    const deltaX = round1((86 - raw.expRaw) * 0.1);
    candidates.push({
      id: 'idp_mobilitas',
      priority: 'Penguatan',
      axis: 'Sumbu X (Potensial)',
      method702010: '70% Penugasan & Praktik',
      effortLevel: 'Bertahap (6–12 Bulan)',
      title: 'Perluas Pengalaman melalui Rotasi / Penugasan Lintas Fungsi',
      action:
        'Ajukan magang lintas bidang, penugasan koordinator, atau pelaksana tugas (Plt./Plh.) dan pastikan seluruh SK riwayat jabatan tercatat di SIASN.',
      estimatedGain: `Potensi +${deltaX} poin Sumbu X`,
      myAsnLink: 'MyASN · Riwayat Jabatan',
      relatedChecklistId: 'riwayat_jabatan',
      marginalGainPerEffort: deltaX / 1.6,
    });
  }

  if (raw.disiplinScore < 100) {
    const deltaX = round1((100 - raw.disiplinScore) * 0.15);
    candidates.push({
      id: 'idp_disiplin',
      priority: 'Prioritas Utama',
      axis: 'Sumbu X (Potensial)',
      method702010: '20% Coaching & Mentoring',
      effortLevel: 'Bertahap (6–12 Bulan)',
      title: 'Pemulihan Rekam Jejak Integritas & Kepatuhan Disiplin',
      action:
        'Jaga kepatuhan penuh terhadap kode etik dan jam kerja sesuai PP No. 94 Tahun 2021 hingga masa berlaku hukuman disiplin selesai serta verifikasi pembaruan status di SIASN.',
      estimatedGain: `Pemulihan hingga +${deltaX} poin Sumbu X`,
      myAsnLink: 'MyASN · Status Hukuman Disiplin',
      marginalGainPerEffort: deltaX / 1.2,
    });
  }

  if (
    raw.pendScore < 92 &&
    (input.kelompokJabatan === 'Administrator' ||
      input.kelompokJabatan === 'JPT' ||
      input.kelompokJabatan === 'Fungsional')
  ) {
    const deltaX = round1((92 - raw.pendScore) * 0.1);
    candidates.push({
      id: 'idp_kualifikasi',
      priority: 'Pemeliharaan',
      axis: 'Sumbu X (Potensial)',
      method702010: '10% Pelatihan & Pendidikan',
      effortLevel: 'Bertahap (6–12 Bulan)',
      title: 'Rencanakan Tugas Belajar / Pencantuman Gelar Linier',
      action:
        'Verifikasi pencantuman gelar pendidikan terakhir pada MyASN/SIASN atau rencanakan pendidikan lanjutan linier melalui Tugas Belajar instansi.',
      estimatedGain: `Potensi +${deltaX} poin Sumbu X`,
      myAsnLink: 'MyASN · Riwayat Pendidikan',
      relatedChecklistId: 'ijazah_gelar',
      marginalGainPerEffort: deltaX / 2.2,
    });
  }

  if (candidates.length === 0 || boxNumber === 9) {
    candidates.push({
      id: 'idp_suksesi',
      priority: 'Pemeliharaan',
      axis: 'Sumbu X (Potensial)',
      method702010: '70% Penugasan & Praktik',
      effortLevel: 'Menengah (3–6 Bulan)',
      title: 'Kesiapan Uji Kompetensi Teknis Suksesi & Peran Mentor',
      action:
        'Pertahankan konsistensi eviden e-Kinerja dan siapkan portofolio kompetensi teknis untuk penilaian Komite Talenta (PermenPANRB No. 20 Tahun 2025) menuju Jabatan Target.',
      estimatedGain: 'Menjaga posisi puncak Kotak 9 (Suksesi Utama)',
      myAsnLink: 'SIMATA BKN · Kelompok Rencana Suksesi',
      relatedChecklistId: 'skp_ekinerja',
      marginalGainPerEffort: 0.5,
    });
  }

  candidates.sort((a, b) => b.marginalGainPerEffort - a.marginalGainPerEffort);
  return candidates.slice(0, 3).map(({ marginalGainPerEffort: _m, ...rec }) => rec);
}

// --- Target Box Automatic Path Planner ---

export interface TargetBoxStep {
  axis: 'Y' | 'X';
  label: string;
  fromText: string;
  toText: string;
  estimatedDelta: number;
}

export interface TargetBoxPlan {
  targetBox: number;
  requiredMinX: number;
  requiredMinY: number;
  gapX: number;
  gapY: number;
  alreadyMeetsOrExceeds: boolean;
  isSameBox: boolean;
  recommendedSnapshot: InputSnapshot;
  projectedResult: TalentMappingResult;
  steps: TargetBoxStep[];
  canReachTarget: boolean;
}

export function getDefaultTargetBox(currentBox: number): number {
  const map: Record<number, number> = {
    1: 5,
    2: 5,
    3: 5,
    4: 7, // X sudah HIGH (>=80), naikkan Y ke MID -> Kotak 7 (Talent Pool)
    5: 8, // Naikkan Y ke HIGH -> Kotak 8 (Talent Pool)
    6: 8, // Y sudah HIGH (>=80), naikkan X ke MID -> Kotak 8 (Talent Pool)
    7: 9,
    8: 9,
    9: 9,
  };
  return map[currentBox] ?? 8;
}

export function buildTargetBoxPlan(
  baselineInput: AsnSimulationInput,
  baselineResult: TalentMappingResult,
  targetBox: number,
): TargetBoxPlan {
  const clampedBox = Math.max(1, Math.min(9, Math.round(targetBox)));
  const def = NINE_BOX_DEFINITIONS[clampedBox] ?? NINE_BOX_DEFINITIONS[8];

  const requiredMinX = def.gridCol === 3 ? 80 : def.gridCol === 2 ? 60 : 0;
  const requiredMinY = def.gridRow === 1 ? 80 : def.gridRow === 2 ? 60 : 0;

  const gapX = round1(Math.max(0, requiredMinX - baselineResult.scoreX));
  const gapY = round1(Math.max(0, requiredMinY - baselineResult.scoreY));
  const isSameBox = baselineResult.boxNumber === clampedBox;
  const alreadyMeetsOrExceeds = gapX === 0 && gapY === 0;

  const baseSnap = baselineInput.snapshot;
  const startKomp =
    baselineInput.assessmentMode === 'estimasi'
      ? Math.round(rubricAverageToScore(baseSnap.rubrikKompetensi))
      : Math.round(baseSnap.kompetensiResmi);
  const startPot =
    baselineInput.assessmentMode === 'estimasi'
      ? Math.round(rubricAverageToScore(baseSnap.rubrikPotensi))
      : Math.round(baseSnap.potensiResmi);

  const work: InputSnapshot = {
    ...baseSnap,
    rubrikKompetensi: [...baseSnap.rubrikKompetensi] as [number, number, number, number],
    rubrikPotensi: [...baseSnap.rubrikPotensi] as [number, number, number, number],
    kompetensiResmi: Math.max(30, Math.min(100, startKomp)),
    potensiResmi: Math.max(30, Math.min(100, startPot)),
  };

  const evaluate = (snap: InputSnapshot): TalentMappingResult =>
    calculateTalentMapping({
      ...baselineInput,
      assessmentMode: 'resmi',
      snapshot: snap,
    });

  const steps: TargetBoxStep[] = [];
  let cur = evaluate(work);

  if (alreadyMeetsOrExceeds) {
    return {
      targetBox: clampedBox,
      requiredMinX,
      requiredMinY,
      gapX,
      gapY,
      alreadyMeetsOrExceeds: true,
      isSameBox,
      recommendedSnapshot: work,
      projectedResult: cur,
      steps: [],
      canReachTarget: true,
    };
  }

  // --- Phase 1: Close Sumbu Y (Kinerja) gap with realistic ordered actions ---
  const skpOrder: SkpPredikat[] = [
    'sangat_kurang',
    'kurang',
    'butuh_perbaikan',
    'baik',
    'sangat_baik',
  ];
  const getSkpLabel = (v: SkpPredikat) => SKP_OPTIONS.find((o) => o.value === v)?.label ?? v;
  const getTimLabel = (s: number) => TIM_KERJA_OPTIONS.find((o) => o.score === s)?.label ?? `Skor ${s}`;
  const getPenghLabel = (s: number) =>
    PENGHARGAAN_OPTIONS.find((o) => o.score === s)?.label ?? `Skor ${s}`;
  const getFeedbackLabel = (s: number) =>
    UMPAN_BALIK_360_OPTIONS.find((o) => o.score === s)?.label ?? `Skor ${s}`;

  const trySetSkp = (targetSkp: SkpPredikat) => {
    const curIdx = skpOrder.indexOf(work.skpPredikat);
    const nextIdx = skpOrder.indexOf(targetSkp);
    if (nextIdx <= curIdx) return;
    const prevScoreY = cur.scoreY;
    const prevLabel = getSkpLabel(work.skpPredikat);
    work.skpPredikat = targetSkp;
    cur = evaluate(work);
    const delta = round1(cur.scoreY - prevScoreY);
    if (delta > 0) {
      const existingStep = steps.find((st) => st.label === 'Predikat SKP / e-Kinerja');
      if (existingStep) {
        existingStep.toText = getSkpLabel(targetSkp);
        existingStep.estimatedDelta = round1(existingStep.estimatedDelta + delta);
      } else {
        steps.push({
          axis: 'Y',
          label: 'Predikat SKP / e-Kinerja',
          fromText: prevLabel,
          toText: getSkpLabel(targetSkp),
          estimatedDelta: delta,
        });
      }
    }
  };

  const tryStepTimKerja = (maxTargetScore: number) => {
    const scores = TIM_KERJA_OPTIONS.map((o) => o.score).filter(
      (sc) => sc > work.timKerjaScore && sc <= maxTargetScore,
    );
    for (const nextScore of scores) {
      if (cur.scoreY >= requiredMinY) break;
      const prevScoreY = cur.scoreY;
      const prevLabel = getTimLabel(work.timKerjaScore);
      work.timKerjaScore = nextScore;
      cur = evaluate(work);
      const delta = round1(cur.scoreY - prevScoreY);
      if (delta > 0) {
        const existingStep = steps.find((st) => st.label === 'Penugasan Tim Kerja');
        if (existingStep) {
          existingStep.toText = getTimLabel(nextScore);
          existingStep.estimatedDelta = round1(existingStep.estimatedDelta + delta);
        } else {
          steps.push({
            axis: 'Y',
            label: 'Penugasan Tim Kerja',
            fromText: prevLabel,
            toText: getTimLabel(nextScore),
            estimatedDelta: delta,
          });
        }
      }
    }
  };

  const tryStepPenghargaan = (maxTargetScore: number) => {
    const scores = PENGHARGAAN_OPTIONS.map((o) => o.score).filter(
      (sc) => sc > work.penghargaanScore && sc <= maxTargetScore,
    );
    for (const nextScore of scores) {
      if (cur.scoreY >= requiredMinY) break;
      const prevScoreY = cur.scoreY;
      const prevLabel = getPenghLabel(work.penghargaanScore);
      work.penghargaanScore = nextScore;
      cur = evaluate(work);
      const delta = round1(cur.scoreY - prevScoreY);
      if (delta > 0) {
        const existingStep = steps.find((st) => st.label === 'Penghargaan & Inovasi');
        if (existingStep) {
          existingStep.toText = getPenghLabel(nextScore);
          existingStep.estimatedDelta = round1(existingStep.estimatedDelta + delta);
        } else {
          steps.push({
            axis: 'Y',
            label: 'Penghargaan & Inovasi',
            fromText: prevLabel,
            toText: getPenghLabel(nextScore),
            estimatedDelta: delta,
          });
        }
      }
    }
  };

  if (cur.scoreY < requiredMinY) {
    const baikIdx = skpOrder.indexOf('baik');
    for (let i = skpOrder.indexOf(work.skpPredikat) + 1; i <= baikIdx; i += 1) {
      if (cur.scoreY >= requiredMinY) break;
      trySetSkp(skpOrder[i]);
    }

    if (cur.scoreY < requiredMinY && requiredMinY - cur.scoreY <= 5.5) {
      tryStepTimKerja(85);
      if (cur.scoreY < requiredMinY) {
        tryStepPenghargaan(70);
      }
    }

    if (cur.scoreY < requiredMinY) {
      trySetSkp('sangat_baik');
    }

    if (cur.scoreY < requiredMinY) {
      tryStepTimKerja(100);
    }
    if (cur.scoreY < requiredMinY) {
      tryStepPenghargaan(100);
    }
    if (cur.scoreY < requiredMinY) {
      const fbScores = UMPAN_BALIK_360_OPTIONS.map((o) => o.score).filter(
        (sc) => sc > work.umpanBalik360Score,
      );
      for (const nextScore of fbScores) {
        if (cur.scoreY >= requiredMinY) break;
        const prevScoreY = cur.scoreY;
        const prevLabel = getFeedbackLabel(work.umpanBalik360Score);
        work.umpanBalik360Score = nextScore;
        cur = evaluate(work);
        const delta = round1(cur.scoreY - prevScoreY);
        if (delta > 0) {
          const existingStep = steps.find((st) => st.label === 'Umpan Balik Kinerja 360°');
          if (existingStep) {
            existingStep.toText = getFeedbackLabel(nextScore);
            existingStep.estimatedDelta = round1(existingStep.estimatedDelta + delta);
          } else {
            steps.push({
              axis: 'Y',
              label: 'Umpan Balik Kinerja 360°',
              fromText: prevLabel,
              toText: getFeedbackLabel(nextScore),
              estimatedDelta: delta,
            });
          }
        }
      }
    }
  }

  // --- Phase 2: Close Sumbu X (Potensial) gap ---
  const targetJp = baselineInput.statusAsn === 'PPPK' ? 24 : 20;
  const maxTierJp = Math.ceil(targetJp * 1.5);

  const recordXStep = (label: string, fromText: string, toText: string, delta: number) => {
    if (delta <= 0) return;
    const existingStep = steps.find((st) => st.label === label);
    if (existingStep) {
      existingStep.toText = toText;
      existingStep.estimatedDelta = round1(existingStep.estimatedDelta + delta);
    } else {
      steps.push({ axis: 'X', label, fromText, toText, estimatedDelta: delta });
    }
  };

  if (cur.scoreX < requiredMinX) {
    for (const jpTarget of [targetJp, maxTierJp]) {
      if (cur.scoreX >= requiredMinX) break;
      if (work.jpDiklat < jpTarget) {
        const prevScoreX = cur.scoreX;
        const prevJp = work.jpDiklat;
        work.jpDiklat = jpTarget;
        cur = evaluate(work);
        recordXStep(
          'Pemenuhan JP Diklat',
          `${prevJp} JP`,
          `${jpTarget} JP`,
          round1(cur.scoreX - prevScoreX),
        );
      }
    }

    if (cur.scoreX < requiredMinX && work.disiplinStatus !== 'bersih') {
      const prevScoreX = cur.scoreX;
      const prevLabel =
        DISIPLIN_OPTIONS.find((o) => o.value === work.disiplinStatus)?.label ?? work.disiplinStatus;
      work.disiplinStatus = 'bersih';
      cur = evaluate(work);
      recordXStep(
        'Rekam Jejak Disiplin',
        prevLabel,
        'Bersih (Tanpa Hukuman Disiplin)',
        round1(cur.scoreX - prevScoreX),
      );
    }

    const bumpAssessment = (capScore: number, maxIncrement: number) => {
      const startK = work.kompetensiResmi;
      const startP = work.potensiResmi;
      const limitK = Math.min(capScore, startK + maxIncrement);
      const limitP = Math.min(capScore, startP + maxIncrement);

      while (cur.scoreX < requiredMinX && (work.kompetensiResmi < limitK || work.potensiResmi < limitP)) {
        if (work.potensiResmi < limitP && (work.potensiResmi <= work.kompetensiResmi || work.kompetensiResmi >= limitK)) {
          work.potensiResmi += 1;
        } else if (work.kompetensiResmi < limitK) {
          work.kompetensiResmi += 1;
        } else {
          break;
        }
        cur = evaluate(work);
      }

      if (work.kompetensiResmi > startK) {
        recordXStep(
          'Skor Uji Kompetensi',
          `${startK}`,
          `${work.kompetensiResmi}`,
          round1((work.kompetensiResmi - startK) * 0.2),
        );
      }
      if (work.potensiResmi > startP) {
        recordXStep(
          'Skor Potensi Asesmen',
          `${startP}`,
          `${work.potensiResmi}`,
          round1((work.potensiResmi - startP) * 0.25),
        );
      }
    };

    if (cur.scoreX < requiredMinX) {
      bumpAssessment(88, 12);
    }

    if (cur.scoreX < requiredMinX) {
      const expScores = PENGALAMAN_JABATAN_OPTIONS.map((o) => o.score).filter(
        (sc) => sc > work.pengalamanJabatanScore,
      );
      for (const nextScore of expScores) {
        if (cur.scoreX >= requiredMinX) break;
        const prevScoreX = cur.scoreX;
        const prevLabel =
          PENGALAMAN_JABATAN_OPTIONS.find((o) => o.score === work.pengalamanJabatanScore)?.label ??
          `Skor ${work.pengalamanJabatanScore}`;
        const nextLabel =
          PENGALAMAN_JABATAN_OPTIONS.find((o) => o.score === nextScore)?.label ??
          `Skor ${nextScore}`;
        work.pengalamanJabatanScore = nextScore;
        cur = evaluate(work);
        recordXStep('Pengalaman & Rotasi Jabatan', prevLabel, nextLabel, round1(cur.scoreX - prevScoreX));
      }
    }

    if (cur.scoreX < requiredMinX) {
      const pendOrder: PendidikanLevel[] = ['sma_d2', 'd3', 'd4_s1', 's2', 's3'];
      const curPendIdx = pendOrder.indexOf(work.pendidikan);
      for (let i = curPendIdx + 1; i < pendOrder.length; i += 1) {
        if (cur.scoreX >= requiredMinX) break;
        const nextPend = pendOrder[i];
        const prevScoreX = cur.scoreX;
        const prevLabel =
          PENDIDIKAN_OPTIONS.find((o) => o.value === work.pendidikan)?.label ?? work.pendidikan;
        const nextLabel = PENDIDIKAN_OPTIONS.find((o) => o.value === nextPend)?.label ?? nextPend;
        work.pendidikan = nextPend;
        cur = evaluate(work);
        recordXStep('Kualifikasi Pendidikan', prevLabel, nextLabel, round1(cur.scoreX - prevScoreX));
      }
    }

    if (cur.scoreX < requiredMinX) {
      bumpAssessment(100, 70);
    }
  }

  return {
    targetBox: clampedBox,
    requiredMinX,
    requiredMinY,
    gapX,
    gapY,
    alreadyMeetsOrExceeds: false,
    isSameBox,
    recommendedSnapshot: work,
    projectedResult: cur,
    steps,
    canReachTarget: cur.scoreX >= requiredMinX && cur.scoreY >= requiredMinY,
  };
}
