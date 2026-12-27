import {
  PENGHARGAAN_OPTIONS,
  SKP_OPTIONS,
  TIM_KERJA_OPTIONS,
  UMPAN_BALIK_360_OPTIONS,
  type InputSnapshot,
  type KelompokJabatan,
  type SkpPredikat,
} from './simataEngine';

export type PerformanceLeverId = 'skp' | 'tim_kerja' | 'penghargaan_inovasi' | 'umpan_balik_360';

export interface ActivePerformanceLever {
  id: PerformanceLeverId;
  title: string;
  fromLabel: string;
  toLabel: string;
  pointGainY: number;
  regulatoryPrerequisite: string;
}

export interface RhkTemplateItem {
  id: string;
  category: 'Utama' | 'Tambahan';
  triggerLeverId: PerformanceLeverId | 'baseline';
  title: string;
  rhkStatement: string;
  indicators: {
    kuantitas: string;
    kualitas: string;
    waktu: string;
  };
  standardBaikCriteria: string;
  exceedingSangatBaikCriteria: string;
  periodicActionPlan: string[];
  copyableText: string;
}

export interface EvidenceChecklistItem {
  id: string;
  triggerLeverId: PerformanceLeverId | 'baseline';
  leverLabel: string;
  documentName: string;
  formatHint: string;
  uploadDestination: string;
  verificationTip: string;
}

export interface DialogKinerjaPrompt {
  id: string;
  topic: string;
  talkingPoint: string;
  expectedOutput: string;
}

export interface EKinerjaOperationalPlan {
  jobGroup: KelompokJabatan;
  jenjangFungsional: string;
  isWhatIfActive: boolean;
  targetSkpPredikat: SkpPredikat;
  activePerformanceLevers: ActivePerformanceLever[];
  rhkTemplates: RhkTemplateItem[];
  evidenceChecklist: EvidenceChecklistItem[];
  dialogKinerjaPrompts: {
    awalPeriode: DialogKinerjaPrompt[];
    evaluasiPeriodik: DialogKinerjaPrompt[];
  };
}

export interface EKinerjaBuilderParams {
  jobGroup: KelompokJabatan;
  jenjangFungsional?: string;
  baselineSnapshot: InputSnapshot;
  targetSnapshot: InputSnapshot;
  whatIfEnabled: boolean;
}

const SKP_ORDER: SkpPredikat[] = [
  'sangat_kurang',
  'kurang',
  'butuh_perbaikan',
  'baik',
  'sangat_baik',
];

function getSkpMeta(predikat: SkpPredikat) {
  return SKP_OPTIONS.find((o) => o.value === predikat) ?? SKP_OPTIONS[1];
}

function getTimLabel(score: number): string {
  return TIM_KERJA_OPTIONS.find((o) => o.score === score)?.label ?? `Skor ${score}`;
}

function getPenghLabel(score: number): string {
  return PENGHARGAAN_OPTIONS.find((o) => o.score === score)?.label ?? `Skor ${score}`;
}

function getFeedbackLabel(score: number): string {
  return UMPAN_BALIK_360_OPTIONS.find((o) => o.score === score)?.label ?? `Skor ${score}`;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function formatRhkCopyText(item: Omit<RhkTemplateItem, 'copyableText'>): string {
  const rencana = item.periodicActionPlan.map((step, idx) => `  ${idx + 1}. ${step}`).join('\n');
  return [
    `[RHK ${item.category.toUpperCase()} — ${item.title}]`,
    `Rencana Hasil Kerja: ${item.rhkStatement}`,
    `Indikator Kuantitas: ${item.indicators.kuantitas}`,
    `Indikator Kualitas: ${item.indicators.kualitas}`,
    `Indikator Waktu: ${item.indicators.waktu}`,
    `Standar Baik (Sesuai Ekspektasi): ${item.standardBaikCriteria}`,
    `Target Sangat Baik (Di Atas Ekspektasi): ${item.exceedingSangatBaikCriteria}`,
    `Rencana Aksi Periodik:`,
    rencana,
  ].join('\n');
}

interface JobGroupProfileCopy {
  rhkUtamaTitle: string;
  rhkUtamaStatement: string;
  kuantitas: string;
  kualitas: string;
  waktu: string;
  baikCriteria: string;
  sangatBaikCriteria: string;
  periodicSteps: string[];
  timKerjaStatement: string;
  inovasiStatement: string;
  dialogAwalQuestion: string;
  dialogPeriodikQuestion: string;
}

const JOB_GROUP_TEMPLATES: Record<KelompokJabatan, JobGroupProfileCopy> = {
  JPT: {
    rhkUtamaTitle: 'Pencapaian Indikator Kinerja Utama (IKU) & Reformasi Birokrasi Instansi',
    rhkUtamaStatement:
      'Tercapainya sasaran strategis unit pimpinan tinggi secara akuntabel dengan percepatan reformasi layanan publik berbasis digital.',
    kuantitas: '100% Perjanjian Kinerja (PK) strategis unit terealisasi beserta minimal 1 terobosan kebijakan lintas sektor.',
    kualitas: 'Laporan akuntabilitas kinerja (SAKIP) bernilai minimal BB/A dan seluruh rekomendasi pengawasan ditindaklanjuti tepat waktu.',
    waktu: 'Evaluasi capaian triwulanan selesai maksimal minggu ke-2 pasca akhir triwulan.',
    baikCriteria: 'Seluruh target Perjanjian Kinerja (PK) tercapai 100% sesuai jadwal dan pagu anggaran tanpa temuan kepatuhan.',
    sangatBaikCriteria: 'Target PK terlampaui disertai kebijakan kolaboratif lintas instansi yang terukur dampaknya pada indeks layanan publik.',
    periodicSteps: [
      'Triwulan I: Menetapkan cascading Perjanjian Kinerja ke seluruh Administrator/Fungsional dan menyepakati ekspektasi khusus pimpinan.',
      'Triwulan II–III: Memimpin rapat pengendalian realisasi kinerja bulanan dan meluncurkan inisiatif penyederhanaan proses bisnis.',
      'Triwulan IV: Memvalidasi laporan dampak kebijakan, publikasi hasil inovasi instansi, dan konsolidasi bukti dukung e-Kinerja.',
    ],
    timKerjaStatement:
      'Terlaksananya kepemimpinan komite/tim kerja strategis lintas perangkat daerah atau kementerian guna mempercepat program prioritas.',
    inovasiStatement:
      'Terwujudnya kebijakan/inovasi tata kelola layanan instansi yang terdokumentasi resmi dan direplikasi pada unit kerja terkait.',
    dialogAwalQuestion:
      'Menyepakati ukuran konkret dampak strategis di atas target PK agar predikat Sangat Baik terjustifikasi secara objektif oleh PPK.',
    dialogPeriodikQuestion:
      'Memaparkan dasbor capaian IKU triwulanan, efisiensi anggaran, serta mitigasi hambatan koordinasi lintas instansi.',
  },
  Administrator: {
    rhkUtamaTitle: 'Pengendalian Program Bidang & Peningkatan Kualitas Layanan Unit',
    rhkUtamaStatement:
      'Terselenggaranya program dan kegiatan bidang/bagian secara tepat sasaran dengan peningkatan efisiensi layanan lintas tim kerja.',
    kuantitas: '100% paket kegiatan/output bidang selesai sesuai DPA dan 4 laporan evaluasi kinerja triwulanan terverifikasi.',
    kualitas: 'Tingkat ketepatan mutu dokumen program >= 95% tanpa revisi substantif berulang dan survei kepuasan layanan meningkat.',
    waktu: 'Pelaporan progres bulanan tepat waktu maksimal tanggal 5 setiap bulan.',
    baikCriteria: 'Seluruh kegiatan bidang terlaksana 100% sesuai jadwal, anggaran, dan SOP yang berlaku.',
    sangatBaikCriteria: 'Capaian output bidang melampaui target waktu/mutu melalui perbaikan alur kerja (SOP baru/digitalisasi) yang memotong waktu layanan.',
    periodicSteps: [
      'Bulan 1–3: Menyusun pembagian RHK tim secara jelas (matriks peran-hasil) dan mengidentifikasi 1 proses layanan yang bisa dipercepat.',
      'Bulan 4–9: Melaksanakan pemantauan berkala, coaching staf/fungsional, dan mengunggah laporan kendali mutu bulanan di e-Kinerja.',
      'Bulan 10–12: Menyusun laporan perbandingan kinerja sebelum-sesudah perbaikan proses bisnis sebagai bukti dukung predikat Di Atas Ekspektasi.',
    ],
    timKerjaStatement:
      'Terlaksananya peran koordinator/ketua tim kerja lintas bidang untuk menyelesaikan agenda prioritas instansi sesuai SK penugasan.',
    inovasiStatement:
      'Tersusun dan diterapkannya inovasi simplifikasi prosedur kerja atau dasbor kendali layanan tingkat instansi.',
    dialogAwalQuestion:
      'Meminta arahan JPT mengenai target pembeda (ekspektasi khusus) pada mutu layanan bidang yang menjadi acuan predikat Sangat Baik.',
    dialogPeriodikQuestion:
      'Menyajikan progres realisasi matriks peran-hasil tim, bukti percepatan SLA layanan, serta usulan solusi atas kendala lintas bidang.',
  },
  Pengawas: {
    rhkUtamaTitle: 'Pengendalian Operasional Harian & Ketepatan Standar Pelayanan Unit',
    rhkUtamaStatement:
      'Terlaksananya pengawasan operasional dan pengendalian mutu layanan teknis secara konsisten sesuai Standar Pelayanan (SP).',
    kuantitas: '12 laporan pengendalian operasional bulanan dan 100% berkas layanan unit terverifikasi tanpa tunggakan.',
    kualitas: 'Tingkat kesalahan administrasi < 2% dan seluruh pengaduan layanan ditindaklanjuti sesuai SLA.',
    waktu: 'Verifikasi layanan selesai sesuai standar waktu operasional setiap minggu/bulan.',
    baikCriteria: 'Operasional harian berjalan tertib, target volume layanan terpenuhi 100%, dan tidak ada keterlambatan laporan rutin.',
    sangatBaikCriteria: 'Zero tunggakan berkas disertai inisiatif instrumen cek mutu/pemantauan otomatis yang menurunkan waktu tunggu layanan minimal 20%.',
    periodicSteps: [
      'Bulan 1–3: Memetakan titik antrean/kendala operasional dan menyepakati standar mutu bersama staf pelaksana.',
      'Bulan 4–9: Melakukan audit kepatuhan mingguan, menyusun rekap bukti dukung bulanan, dan mendokumentasikan penurunan kesalahan proses.',
      'Bulan 10–12: Menyusun laporan evaluasi tahunan peningkatan kualitas pelayanan disertai testimoni/rekap kepuasan pengguna layanan.',
    ],
    timKerjaStatement:
      'Terlaksananya kontribusi aktif dalam tim kerja lintas subbagian/seksi guna menyinkronkan layanan operasional instansi.',
    inovasiStatement:
      'Tersedianya instrumen kerja/SOP perbaikan kendali mutu operasional yang disahkan pimpinan unit.',
    dialogAwalQuestion:
      'Mengonfirmasi indikator percepatan layanan atau pengurangan kesalahan administrasi yang dinilai pimpinan sebagai capaian Di Atas Ekspektasi.',
    dialogPeriodikQuestion:
      'Melaporkan tren volume layanan, kepatuhan SLA, dan langkah pembinaan staf untuk menjaga konsistensi mutu.',
  },
  Fungsional: {
    rhkUtamaTitle: 'Penyelesaian Kajian / Layanan Teknis Fungsional Berdampak Terukur',
    rhkUtamaStatement:
      'Tersusunnya rekomendasi teknis, kajian analisis, atau layanan fungsional sesuai jenjang jabatan yang dimanfaatkan langsung dalam pengambilan keputusan unit.',
    kuantitas: '100% target output teknis fungsional (dokumen kajian/layanan/naskah) terselesaikan sesuai rencana kinerja tahunan.',
    kualitas: 'Dokumen teknis disetujui pejabat penilai/pimpinan tanpa revisi mayor dan menjadi rujukan kebijakan atau praktik kerja unit.',
    waktu: 'Setiap tahapan output periodik selesai tepat waktu atau lebih cepat dari tenggat triwulanan.',
    baikCriteria: 'Seluruh output teknis fungsional selesai tepat jumlah, tepat mutu standar, dan tepat waktu sesuai angka kredit/RHK.',
    sangatBaikCriteria: 'Output teknis melampaui standar dengan menyajikan rekomendasi berbasis data/instrumen baru yang diadopsi unit kerja dan mempercepat kinerja organisasi.',
    periodicSteps: [
      'Triwulan I: Menyepakati spesifikasi keluaran teknis dan kriteria pemanfaatan rekomendasi bersama ketua tim/pejabat penilai.',
      'Triwulan II–III: Mempublikasikan draf/prototipe solusi teknis, mengumpulkan umpan balik pengguna, dan mengunggah tautan dokumen final di e-Kinerja.',
      'Triwulan IV: Mendokumentasikan bukti pemanfaatan hasil kerja (nota dinas adopsi, paparan, atau dampak efisiensi) untuk evaluasi akhir.',
    ],
    timKerjaStatement:
      'Terlaksananya peran narasumber/anggota aktif tim kerja lintas unit dalam penyusunan standar teknis atau program prioritas instansi.',
    inovasiStatement:
      'Terciptanya metode kerja, templat analisis, atau inovasi layanan fungsional tervalidasi yang meningkatkan efisiensi proses bisnis.',
    dialogAwalQuestion:
      'Menyepakati ukuran konkret kualitas "Di Atas Ekspektasi" pada produk fungsional (misalnya adopsi kebijakan, inovasi metode, atau publikasi internal).',
    dialogPeriodikQuestion:
      'Memaparkan tautan bukti dukung produk teknis yang sudah dimanfaatkan unit beserta rencana penyempurnaan di periode berikutnya.',
  },
  Pelaksana: {
    rhkUtamaTitle: 'Ketepatan Pengolahan Data, Administrasi & Dukungan Layanan Unit',
    rhkUtamaStatement:
      'Terlaksananya pengolahan data, penataan arsip, dan dukungan layanan administrasi secara akurat, cepat, dan bebas tunggakan.',
    kuantitas: '100% berkas administrasi/layanan harian dan 12 rekap laporan bulanan diselesaikan sesuai target.',
    kualitas: 'Tingkat akurasi data dan kelengkapan berkas >= 98% tanpa kesalahan input berulang.',
    waktu: 'Penyelesaian berkas rutin tepat waktu sesuai standar layanan harian/mingguan.',
    baikCriteria: 'Tugas administrasi dan dukungan teknis harian selesai 100% akurat dan tepat waktu sesuai arahan atasan.',
    sangatBaikCriteria: 'Penyelesaian tugas rutin lebih cepat dari SLA disertai inisiatif perapian sistem arsip/templat digital yang memudahkan seluruh tim unit.',
    periodicSteps: [
      'Bulan 1–3: Menyusun daftar cek berkas harian/mingguan dan memastikan arsip digital tersimpan rapi di folder tautan bukti dukung.',
      'Bulan 4–9: Mengisi realisasi rencana aksi setiap bulan secara disiplin dan membuat 1 alat bantu kerja (mis. rekap otomatis/templat formulir) untuk mempercepat tugas tim.',
      'Bulan 10–12: Menghimpun seluruh bukti dukung tautan laporan, rekap zero tunggakan, dan apresiasi atasan/rekan pada e-Kinerja.',
    ],
    timKerjaStatement:
      'Terlaksananya dukungan aktif sebagai anggota tim kegiatan/panitia lintas unit sesuai surat tugas resmi instansi.',
    inovasiStatement:
      'Tersedianya perbaikan alat bantu administrasi/digitalisasi arsip sederhana yang mempercepat pekerjaan unit dan diakui atasan.',
    dialogAwalQuestion:
      'Menanyakan langsung kepada atasan contoh perilaku kerja dan inisiatif perbaikan administrasi yang dinilai melampaui ekspektasi.',
    dialogPeriodikQuestion:
      'Menunjukkan log penyelesaian tugas tepat waktu, kerapian folder bukti dukung, serta kendala teknis yang membutuhkan dukungan atasan.',
  },
};

export function buildEKinerjaOperationalPlan(
  params: EKinerjaBuilderParams,
): EKinerjaOperationalPlan {
  const { jobGroup, baselineSnapshot, targetSnapshot, whatIfEnabled } = params;
  const jenjangFungsional = params.jenjangFungsional?.trim() || '';
  const activeSnap = whatIfEnabled ? targetSnapshot : baselineSnapshot;
  const profileCopy = JOB_GROUP_TEMPLATES[jobGroup];

  const activePerformanceLevers: ActivePerformanceLever[] = [];

  if (whatIfEnabled) {
    const baseSkpIdx = SKP_ORDER.indexOf(baselineSnapshot.skpPredikat);
    const targetSkpIdx = SKP_ORDER.indexOf(targetSnapshot.skpPredikat);
    if (targetSkpIdx > baseSkpIdx) {
      const baseMeta = getSkpMeta(baselineSnapshot.skpPredikat);
      const targetMeta = getSkpMeta(targetSnapshot.skpPredikat);
      activePerformanceLevers.push({
        id: 'skp',
        title: 'Kenaikan Predikat SKP / e-Kinerja (Bobot 60% Y)',
        fromLabel: baseMeta.label,
        toLabel: targetMeta.label,
        pointGainY: round1((targetMeta.score - baseMeta.score) * 0.6),
        regulatoryPrerequisite:
          'PermenPANRB No. 6/2022 & PerBKN No. 2/2026: Kenaikan predikat hanya dapat ditetapkan pejabat penilai apabila ekspektasi RHK disepakati di awal, bukti dukung periodik lengkap, dan umpan balik berkelanjutan positif.',
      });
    }

    if (targetSnapshot.timKerjaScore > baselineSnapshot.timKerjaScore) {
      activePerformanceLevers.push({
        id: 'tim_kerja',
        title: 'Penguatan Penugasan Tim Kerja & Inovasi (Bobot 15% Y)',
        fromLabel: getTimLabel(baselineSnapshot.timKerjaScore),
        toLabel: getTimLabel(targetSnapshot.timKerjaScore),
        pointGainY: round1((targetSnapshot.timKerjaScore - baselineSnapshot.timKerjaScore) * 0.15),
        regulatoryPrerequisite:
          'Wajib didukung SK Tim Kerja / Surat Tugas resmi lintas unit dan output nyata yang ditautkan sebagai RHK Tambahan atau bukti dukung di e-Kinerja.',
      });
    }

    if (targetSnapshot.penghargaanScore > baselineSnapshot.penghargaanScore) {
      activePerformanceLevers.push({
        id: 'penghargaan_inovasi',
        title: 'Penghargaan & Prestasi 5 Tahun Terakhir (Bobot 15% Y)',
        fromLabel: getPenghLabel(baselineSnapshot.penghargaanScore),
        toLabel: getPenghLabel(targetSnapshot.penghargaanScore),
        pointGainY: round1(
          (targetSnapshot.penghargaanScore - baselineSnapshot.penghargaanScore) * 0.15,
        ),
        regulatoryPrerequisite:
          'Penghargaan atau inovasi layanan publik harus memiliki piagam/SK penetapan resmi dalam 5 tahun terakhir dan diunggah ke riwayat penghargaan MyASN/SIASN.',
      });
    }

    if (targetSnapshot.umpanBalik360Score > baselineSnapshot.umpanBalik360Score) {
      activePerformanceLevers.push({
        id: 'umpan_balik_360',
        title: 'Peningkatan Umpan Balik Perilaku 360° BerAKHLAK (Bobot 10% Y)',
        fromLabel: getFeedbackLabel(baselineSnapshot.umpanBalik360Score),
        toLabel: getFeedbackLabel(targetSnapshot.umpanBalik360Score),
        pointGainY: round1(
          (targetSnapshot.umpanBalik360Score - baselineSnapshot.umpanBalik360Score) * 0.1,
        ),
        regulatoryPrerequisite:
          'Perilaku kerja BerAKHLAK dinilai melalui umpan balik berkelanjutan atasan, rekan sejawat, dan pemangku kepentingan di menu Umpan Balik e-Kinerja.',
      });
    }
  }

  const hasLever = (id: PerformanceLeverId) =>
    activePerformanceLevers.some((lever) => lever.id === id);

  // --- 1. RHK Templates ---
  const rhkTemplates: RhkTemplateItem[] = [];

  const mainRhkDraft: Omit<RhkTemplateItem, 'copyableText'> = {
    id: 'rhk_utama_core',
    category: 'Utama',
    triggerLeverId: hasLever('skp') ? 'skp' : 'baseline',
    title: profileCopy.rhkUtamaTitle,
    rhkStatement: profileCopy.rhkUtamaStatement,
    indicators: {
      kuantitas: profileCopy.kuantitas,
      kualitas: profileCopy.kualitas,
      waktu: profileCopy.waktu,
    },
    standardBaikCriteria: profileCopy.baikCriteria,
    exceedingSangatBaikCriteria: profileCopy.sangatBaikCriteria,
    periodicActionPlan: profileCopy.periodicSteps,
  };
  rhkTemplates.push({
    ...mainRhkDraft,
    copyableText: formatRhkCopyText(mainRhkDraft),
  });

  if (hasLever('tim_kerja') || activeSnap.timKerjaScore >= 85) {
    const timDraft: Omit<RhkTemplateItem, 'copyableText'> = {
      id: 'rhk_tambahan_tim',
      category: 'Tambahan',
      triggerLeverId: hasLever('tim_kerja') ? 'tim_kerja' : 'baseline',
      title: 'Kolaborasi Tim Kerja Lintas Unit / Program Prioritas',
      rhkStatement: profileCopy.timKerjaStatement,
      indicators: {
        kuantitas: 'Minimal 1 SK penugasan tim kerja lintas unit/strategis beserta laporan hasil pelaksanaan.',
        kualitas: 'Output tim diterima dan ditandatangani ketua tim/pimpinan unit lintas bidang.',
        waktu: 'Terselesaikan sesuai jadwal penugasan proyek (evaluasi triwulanan).',
      },
      standardBaikCriteria: 'Hadir aktif dalam rapat koordinasi dan menyelesaikan bagian tugas yang ditetapkan dalam SK tim.',
      exceedingSangatBaikCriteria: 'Mengambil inisiatif koordinasi lintas unit, merumuskan solusi hambatan utama, dan mendokumentasikan dampak terukur bagi instansi.',
      periodicActionPlan: [
        'Tahap 1: Memastikan nama dan peran Anda tercantum eksplisit pada SK Tim Kerja resmi dan menyepakati pembagian deliverables.',
        'Tahap 2: Menyimpan notulensi, daftar hadir, dan draf output kolaborasi sebagai bukti kontribusi periodik.',
        'Tahap 3: Mengunggah laporan final tim kerja yang telah disahkan ke menu Pengisian Eviden e-Kinerja.',
      ],
    };
    rhkTemplates.push({
      ...timDraft,
      copyableText: formatRhkCopyText(timDraft),
    });
  }

  if (hasLever('penghargaan_inovasi') || activeSnap.skpPredikat === 'sangat_baik') {
    const inovasiDraft: Omit<RhkTemplateItem, 'copyableText'> = {
      id: 'rhk_tambahan_inovasi',
      category: 'Tambahan',
      triggerLeverId: hasLever('penghargaan_inovasi') ? 'penghargaan_inovasi' : 'skp',
      title: 'Inovasi Layanan / Perbaikan Proses Bisnis Terdokumentasi',
      rhkStatement: profileCopy.inovasiStatement,
      indicators: {
        kuantitas: '1 dokumen inovasi/perbaikan SOP/alat bantu kerja beserta laporan uji coba implementasi.',
        kualitas: 'Menunjukkan bukti efisiensi terukur (penghematan waktu/biaya/kesalahan) dan disetujui pimpinan unit.',
        waktu: 'Perancangan di Semester I dan implementasi serta evaluasi dampak pada Semester II.',
      },
      standardBaikCriteria: 'Menyusun usulan perbaikan prosedur kerja internal yang relevan dengan tugas harian.',
      exceedingSangatBaikCriteria: 'Inovasi diterapkan resmi di unit/instansi, dilengkapi data sebelum-sesudah, serta diusulkan pada kompetisi inovasi atau penghargaan PPK.',
      periodicActionPlan: [
        'Triwulan I–II: Identifikasi masalah kerja berulang, ukur baseline waktu/mutu saat ini, dan ajukan proposal inovasi singkat ke atasan.',
        'Triwulan III: Terapkan perbaikan SOP/alat kerja dan kumpulkan bukti testimoni pengguna atau data percepatan layanan.',
        'Triwulan IV: Ajukan pengesahan nota dinas/SK inovasi agar dapat diunggah ke e-Kinerja dan Riwayat Penghargaan MyASN.',
      ],
    };
    rhkTemplates.push({
      ...inovasiDraft,
      copyableText: formatRhkCopyText(inovasiDraft),
    });
  }

  // --- 2. Evidence Packaging Checklist ---
  const evidenceChecklist: EvidenceChecklistItem[] = [
    {
      id: 'ev_laporan_utama',
      triggerLeverId: hasLever('skp') ? 'skp' : 'baseline',
      leverLabel: 'Kinerja Utama (SKP 60%)',
      documentName: 'Laporan Capaian Periodik Terverifikasi & Tautan Folder Bukti Dukung',
      formatHint: 'PDF bertanda tangan/nota dinas + tautan Google Drive/cloud instansi berizin baca publik-internal',
      uploadDestination: 'e-Kinerja BKN · Menu Pengisian Eviden dan Lihat Hasil',
      verificationTip:
        'Beri nama berkas sesuai nomor RHK dan triwulan (mis. RHK1_TW2_LaporanCapaian.pdf) agar pejabat penilai cepat memverifikasi.',
    },
  ];

  if (hasLever('skp') || activeSnap.skpPredikat === 'sangat_baik') {
    evidenceChecklist.push({
      id: 'ev_perbandingan_dampak',
      triggerLeverId: 'skp',
      leverLabel: 'Syarat Predikat Sangat Baik',
      documentName: 'Ringkasan Bukti Melampaui Ekspektasi (Data Sebelum vs Sesudah)',
      formatHint: '1–2 halaman matriks capaian target vs realisasi (percepatan waktu, efisiensi, atau peningkatan mutu)',
      uploadDestination: 'e-Kinerja BKN · Lampiran Bukti Dukung RHK Utama',
      verificationTip:
        'Sertakan angka konkret (misal: waktu layanan turun dari 5 hari menjadi 2 hari) sebagai dasar objektif predikat Di Atas Ekspektasi.',
    });
  }

  if (hasLever('tim_kerja') || activeSnap.timKerjaScore >= 70) {
    evidenceChecklist.push({
      id: 'ev_sk_tim',
      triggerLeverId: hasLever('tim_kerja') ? 'tim_kerja' : 'baseline',
      leverLabel: 'Tim Kerja Lintas Unit (15%)',
      documentName: 'SK Tim Kerja / Surat Tugas Lintas Unit & Laporan Output Tim',
      formatHint: 'Salinan PDF SK resmi + notulensi/daftar hadir + produk akhir tim',
      uploadDestination: 'e-Kinerja BKN (RHK Tambahan) & arsip pendukung SDM',
      verificationTip:
        'Pastikan SK mencantumkan peran spesifik Anda (Ketua/Koordinator/Anggota) dan periode penugasan yang jelas.',
    });
  }

  if (hasLever('penghargaan_inovasi') || activeSnap.penghargaanScore >= 70) {
    evidenceChecklist.push({
      id: 'ev_penghargaan',
      triggerLeverId: hasLever('penghargaan_inovasi') ? 'penghargaan_inovasi' : 'baseline',
      leverLabel: 'Penghargaan & Inovasi (15%)',
      documentName: 'Piagam Penghargaan / SK Inovasi / SOP Baru yang Disahkan (5 Tahun Terakhir)',
      formatHint: 'Scan PDF sertifikat/SK penetapan PPK atau sertifikat kompetisi inovasi instansi/nasional',
      uploadDestination: 'MyASN / SIASN · Menu Riwayat Penghargaan + e-Kinerja Eviden',
      verificationTip:
        'Periksa kesesuaian tahun penetapan (maksimal 5 tahun terakhir) dan pastikan sudah diverifikasi admin kepegawaian.',
    });
  }

  if (hasLever('umpan_balik_360') || activeSnap.umpanBalik360Score < 90) {
    evidenceChecklist.push({
      id: 'ev_berakhlak',
      triggerLeverId: hasLever('umpan_balik_360') ? 'umpan_balik_360' : 'baseline',
      leverLabel: 'Umpan Balik 360° BerAKHLAK (10%)',
      documentName: 'Catatan Tindak Lanjut Umpan Balik Perilaku Kerja BerAKHLAK',
      formatHint: 'Rekap tindak lanjut saran atasan/rekan sejawat, bukti coaching, atau survei kepuasan layanan internal',
      uploadDestination: 'e-Kinerja BKN · Menu Umpan Balik Berkelanjutan',
      verificationTip:
        'Respons umpan balik secara profesional dan dokumentasikan perbaikan nyata dalam koordinasi tim.',
    });
  }

  // --- 3. Dialog Kinerja Cheat-Sheet ---
  const awalPeriode: DialogKinerjaPrompt[] = [
    {
      id: 'dk_awal_1',
      topic: 'Klarifikasi Kriteria "Di Atas Ekspektasi"',
      talkingPoint: profileCopy.dialogAwalQuestion,
      expectedOutput: 'Kesepakatan tertulis pada kolom Ekspektasi Khusus Pimpinan di SKP awal tahun.',
    },
    {
      id: 'dk_awal_2',
      topic: 'Kesepakatan Jenis Bukti Dukung & Jadwal Evaluasi',
      talkingPoint:
        'Mohon konfirmasi format dokumen bukti dukung yang Bapak/Ibu harapkan untuk setiap RHK agar saat penilaian periodik tidak ada eviden yang kurang.',
      expectedOutput: 'Daftar dokumen eviden standar dan jadwal unggah rutin (bulanan/triwulanan).',
    },
  ];

  if (hasLever('tim_kerja') || hasLever('penghargaan_inovasi')) {
    awalPeriode.push({
      id: 'dk_awal_3',
      topic: 'Pengajuan Peran Tim Lintas Unit / Inisiatif Inovasi',
      talkingPoint:
        'Saya berencana berkontribusi pada tim kerja lintas unit / menyusun inovasi perbaikan proses kerja berikut. Apakah inisiatif ini dapat dicatat sebagai RHK Tambahan dan diterbitkan surat tugasnya?',
      expectedOutput: 'Persetujuan RHK Tambahan dan penerbitan SK/Surat Tugas resmi.',
    });
  }

  const evaluasiPeriodik: DialogKinerjaPrompt[] = [
    {
      id: 'dk_eval_1',
      topic: 'Laporan Progres Rencana Aksi & Capaian Terukur',
      talkingPoint: profileCopy.dialogPeriodikQuestion,
      expectedOutput: 'Umpan balik positif pejabat penilai tercatat pada kolom Umpan Balik Berkelanjutan e-Kinerja.',
    },
    {
      id: 'dk_eval_2',
      topic: 'Mitigasi Kendala Lapangan & Dukungan Sumber Daya',
      talkingPoint:
        'Berikut kendala lapangan yang muncul pada periode ini beserta dua opsi mitigasi yang sudah saya siapkan; mohon arahan Bapak/Ibu agar target kualitas akhir tahun tetap terjaga.',
      expectedOutput: 'Keputusan tindak lanjut atasan dan penyesuaian rencana aksi bila diperlukan.',
    },
  ];

  if (hasLever('umpan_balik_360')) {
    evaluasiPeriodik.push({
      id: 'dk_eval_3',
      topic: 'Permintaan Umpan Balik Perilaku BerAKHLAK (360°)',
      talkingPoint:
        'Dari sisi perilaku kerja BerAKHLAK dan kolaborasi lintas tim, aspek komunikasi atau pelayanan apa yang perlu saya tingkatkan pada periode berikutnya?',
      expectedOutput: 'Rekomendasi konkret penguatan perilaku kerja untuk meningkatkan skor umpan balik 360°.',
    });
  }

  return {
    jobGroup,
    jenjangFungsional,
    isWhatIfActive: whatIfEnabled,
    targetSkpPredikat: activeSnap.skpPredikat,
    activePerformanceLevers,
    rhkTemplates,
    evidenceChecklist,
    dialogKinerjaPrompts: {
      awalPeriode,
      evaluasiPeriodik,
    },
  };
}

export function formatFullEKinerjaPlanText(plan: EKinerjaOperationalPlan): string {
  const header = [
    `PANDUAN OPERASIONAL E-KINERJA BKN — KELOMPOK JABATAN: ${plan.jobGroup.toUpperCase()}${
      plan.jenjangFungsional ? ` (${plan.jenjangFungsional})` : ''
    }`,
    `Acuan: PermenPANRB No. 6/2022, Peraturan BKN No. 2/2026 & Kepka BKN No. 411/2025`,
    `================================================================`,
  ].join('\n');

  const leversSection =
    plan.activePerformanceLevers.length > 0
      ? [
          `\n1. TUAS KINERJA (SUMBU Y) YANG DIAKTIFKAN:`,
          ...plan.activePerformanceLevers.map(
            (l, i) =>
              `${i + 1}. ${l.title}: ${l.fromLabel} -> ${l.toLabel} (+${l.pointGainY} poin Y)\n   Prasyarat: ${l.regulatoryPrerequisite}`,
          ),
        ].join('\n')
      : `\n1. FOKUS KINERJA: Pemeliharaan & Penguatan Konsistensi Bukti Dukung e-Kinerja.`;

  const rhkSection = [
    `\n2. DRAF RHK & RENCANA AKSI PERIODIK:`,
    ...plan.rhkTemplates.map((t) => `\n${t.copyableText}`),
  ].join('\n');

  const evSection = [
    `\n3. DAFTAR BUKTI DUKUNG (EVIDENCE PACKAGING):`,
    ...plan.evidenceChecklist.map(
      (ev, i) =>
        `${i + 1}. [${ev.leverLabel}] ${ev.documentName}\n   Format: ${ev.formatHint}\n   Unggah ke: ${ev.uploadDestination}`,
    ),
  ].join('\n');

  const dialogSection = [
    `\n4. PERSIAPAN DIALOG KINERJA:`,
    `A. Dialog Ekspektasi Awal Periode:`,
    ...plan.dialogKinerjaPrompts.awalPeriode.map(
      (d, i) => `  ${i + 1}. ${d.topic}: ${d.talkingPoint}`,
    ),
    `B. Dialog Evaluasi Periodik:`,
    ...plan.dialogKinerjaPrompts.evaluasiPeriodik.map(
      (d, i) => `  ${i + 1}. ${d.topic}: ${d.talkingPoint}`,
    ),
  ].join('\n');

  return `${header}\n${leversSection}\n${rhkSection}\n${evSection}\n${dialogSection}\n`;
}

// ============================================================================
// TAHAP 1: SKEMA SIKLUS OPERASIONAL E-KINERJA (PRA — SAAT — PASCA TINDAKAN)
// Acuan: PerBKN No. 2/2026, PermenPANRB No. 6/2022, SE Kepala BKN No. 18/2024
// ============================================================================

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
  objectionSubmissionCount?: number;
  objectionSubmittedAt?: string;
  myAsnSynced: boolean;
  jfCreditConverted: boolean;
  tppVerified: boolean;
  correctiveAction: string;
  correctiveOwner: string;
  correctiveDeadline: string;
}

export const MAX_OBJECTION_SUBMISSIONS_PER_BKN_2_2026 = 1;
export const OBJECTION_LIMIT_LOCK_MESSAGE =
  'Sanggahan evaluasi kinerja hanya dapat diajukan 1 kali (PerBKN No. 2 Tahun 2026 Pasal 12).';

export function evaluateObjectionSubmissionLimit(submissionCount = 0): {
  count: number;
  isLocked: boolean;
  remainingAttempts: number;
  lockMessage: string | null;
} {
  const safeCount =
    Number.isFinite(submissionCount) && submissionCount > 0 ? Math.floor(submissionCount) : 0;
  const isLocked = safeCount >= MAX_OBJECTION_SUBMISSIONS_PER_BKN_2_2026;
  return {
    count: safeCount,
    isLocked,
    remainingAttempts: Math.max(0, MAX_OBJECTION_SUBMISSIONS_PER_BKN_2_2026 - safeCount),
    lockMessage: isLocked ? OBJECTION_LIMIT_LOCK_MESSAGE : null,
  };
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

// ============================================================================
// BAGIAN 2.3 — AUDIT SATU BARIS RHK & UJI DEFINISI SELESAI
// ============================================================================

export type RhkAuditInput = Pick<
  RhkDraftItem,
  | 'outcomeStatement'
  | 'indicator'
  | 'unitMeasure'
  | 'targetValue'
  | 'aggregationRule'
  | 'definitionOfDone'
>;

export interface RhkAuditResult {
  auditPassed: boolean;
  auditWarnings: string[];
  hasActivityVerb: boolean;
  detectedActivityVerb?: string;
  suggestedOutcomeStatement?: string;
  checks: {
    outcomeResultOriented: boolean;
    indicatorAndTargetComplete: boolean;
    unitAndAggregationValid: boolean;
    definitionOfDoneComplete: boolean;
  };
}

const ACTIVITY_VERBS = new Set<string>([
  'mengumpulkan',
  'menghadiri',
  'melakukan',
  'melaksanakan',
  'membuat',
  'menyusun',
  'mengikuti',
  'menyiapkan',
  'mengolah',
  'merekap',
  'merekapitulasi',
  'mengunggah',
  'mengirim',
  'mengirimkan',
  'mengelola',
  'memproses',
  'membantu',
  'berkoordinasi',
  'mencatat',
  'menginput',
  'mendata',
  'memeriksa',
  'mengawasi',
  'mengarsipkan',
  'menjalankan',
  'melaporkan',
  'memantau',
  'menindaklanjuti',
  'mengkoordinasikan',
  'mengoordinasikan',
  'menyelenggarakan',
  'rapat',
]);

const VALID_AGGREGATION_RULES: readonly AggregationRule[] = [
  'sum',
  'cumulative',
  'ratio',
  'qualitative',
];

const DOD_VERIFICATION_KEYWORDS = [
  'final',
  'tervalidasi',
  'validasi',
  'disahkan',
  'disetujui',
  'diverifikasi',
  'verifikasi',
  'ditetapkan',
  'ditandatangani',
  'tanda tangan',
  'pejabat penilai',
  'pimpinan',
  'sah',
];

function isPercentageUnit(unitMeasure: string): boolean {
  const normalized = unitMeasure.trim().toLowerCase();
  return (
    normalized === '%' ||
    normalized === 'persen' ||
    normalized === 'persentase' ||
    normalized.includes('persen')
  );
}

function buildSuggestedOutcome(statement: string, detectedVerb: string): string {
  const trimmed = statement.trim();
  const remainder = trimmed
    .replace(new RegExp(`^${detectedVerb}\\b\\s*`, 'i'), '')
    .replace(/[.]+$/, '')
    .trim();

  if (!remainder) {
    return 'Tersedianya keluaran kinerja yang tervalidasi sesuai standar unit.';
  }
  const hasValidationTerm = /(tervalidasi|terverifikasi|disahkan|final)/i.test(remainder);
  return hasValidationTerm
    ? `Tersedianya ${remainder}`
    : `Tersedianya ${remainder} yang tervalidasi`;
}

/**
 * Mengaudit satu baris draf RHK sesuai Bagian 2.3:
 * 1) Pemisahan hasil dan aksi (deteksi kata kerja aktivitas pada rumusan hasil)
 * 2) Kelengkapan indikator, nilai target, satuan, dan aturan agregasi
 * 3) Kelengkapan Definisi Selesai (Definition of Done) yang dapat diverifikasi pemeriksa
 */
export function auditRhkDraft(draft: RhkAuditInput): RhkAuditResult {
  const auditWarnings: string[] = [];

  const outcome = (draft.outcomeStatement ?? '').trim();
  const indicator = (draft.indicator ?? '').trim();
  const unitMeasure = (draft.unitMeasure ?? '').trim();
  const definitionOfDone = (draft.definitionOfDone ?? '').trim();
  const aggregationRule = draft.aggregationRule;
  const targetValue = draft.targetValue;

  // 1. Pemisahan Hasil dan Aksi
  let hasActivityVerb = false;
  let detectedActivityVerb: string | undefined;
  let suggestedOutcomeStatement: string | undefined;
  let outcomeResultOriented = true;

  if (outcome.length < 10) {
    outcomeResultOriented = false;
    auditWarnings.push(
      'Rumusan hasil (RHK) terlalu singkat atau kosong; tuliskan keluaran yang dapat diamati dan diverifikasi.',
    );
  } else {
    const firstWordMatch = outcome.match(/^([A-Za-zÀ-ÿ]+)/);
    const firstWord = firstWordMatch ? firstWordMatch[1].toLowerCase() : '';
    if (firstWord && ACTIVITY_VERBS.has(firstWord)) {
      hasActivityVerb = true;
      detectedActivityVerb = firstWordMatch![1];
      suggestedOutcomeStatement = buildSuggestedOutcome(outcome, detectedActivityVerb);
      outcomeResultOriented = false;
      auditWarnings.push(
        `Rumusan hasil diawali kata kerja aktivitas ("${detectedActivityVerb}"). Ubah menjadi rumusan keluaran tervalidasi, misalnya: "${suggestedOutcomeStatement}".`,
      );
    }
  }

  // 2. Kelengkapan Indikator dan Nilai Target
  let indicatorAndTargetComplete = true;
  if (indicator.length < 5) {
    indicatorAndTargetComplete = false;
    auditWarnings.push(
      'Indikator kinerja belum lengkap; uraikan ukuran capaian yang dapat diverifikasi.',
    );
  }

  const isQualitative = aggregationRule === 'qualitative';
  if (!Number.isFinite(targetValue) || (!isQualitative && targetValue <= 0)) {
    indicatorAndTargetComplete = false;
    auditWarnings.push(
      'Nilai target kuantitatif harus berupa angka lebih besar dari 0 sesuai indikator yang ditetapkan.',
    );
  } else if (
    aggregationRule === 'ratio' &&
    isPercentageUnit(unitMeasure) &&
    targetValue > 100
  ) {
    indicatorAndTargetComplete = false;
    auditWarnings.push(
      'Target indikator rasio persentase tidak boleh melebihi 100%.',
    );
  }

  // 3. Kelengkapan Satuan dan Aturan Agregasi
  let unitAndAggregationValid = true;
  if (!unitMeasure) {
    unitAndAggregationValid = false;
    auditWarnings.push(
      'Satuan ukuran belum diisi (contoh: dokumen, layanan, hari kerja, atau %).',
    );
  }
  if (!VALID_AGGREGATION_RULES.includes(aggregationRule)) {
    unitAndAggregationValid = false;
    auditWarnings.push(
      'Aturan agregasi tidak valid; pilih salah satu dari sum, cumulative, ratio, atau qualitative.',
    );
  }

  // 4. Definisi Selesai (Definition of Done)
  let definitionOfDoneComplete = true;
  if (definitionOfDone.length < 12) {
    definitionOfDoneComplete = false;
    auditWarnings.push(
      'Definisi Selesai (Definition of Done) belum memadai; cantumkan syarat pengakuan hasil agar jelas batas status selesai vs draf.',
    );
  } else {
    const dodLower = definitionOfDone.toLowerCase();
    const hasVerificationMarker = DOD_VERIFICATION_KEYWORDS.some((kw) =>
      dodLower.includes(kw),
    );
    if (!hasVerificationMarker) {
      definitionOfDoneComplete = false;
      auditWarnings.push(
        'Definisi Selesai perlu mencantumkan syarat status/verifikasi akhir (misalnya: berstatus final, tervalidasi, atau disahkan Pejabat Penilai) agar tidak rancu dengan draf.',
      );
    }
  }

  const auditPassed =
    outcomeResultOriented &&
    indicatorAndTargetComplete &&
    unitAndAggregationValid &&
    definitionOfDoneComplete;

  return {
    auditPassed,
    auditWarnings,
    hasActivityVerb,
    detectedActivityVerb,
    suggestedOutcomeStatement,
    checks: {
      outcomeResultOriented,
      indicatorAndTargetComplete,
      unitAndAggregationValid,
      definitionOfDoneComplete,
    },
  };
}

export function applyAuditToRhkDraft(item: RhkDraftItem): RhkDraftItem {
  const audit = auditRhkDraft(item);
  return {
    ...item,
    auditPassed: audit.auditPassed,
    auditWarnings: audit.auditWarnings,
  };
}

// ============================================================================
// BAGIAN 3.3 — PENAMAAN BUKTI TERSTANDAR & REKAP ANTI-DUPLIKASI TUTUP DATA
// ============================================================================

export interface StandardEvidenceFileNameParams {
  periodYearMonth: string; // Contoh: "2026-04" atau ISO "2026-04-30"
  rhkCode: string; // Contoh: "RHK-01"
  documentTitle: string; // Contoh: "Laporan Layanan Bulanan"
  version: string | number; // Contoh: 1, "v01", "2"
  extension?: string; // Opsional, contoh: "pdf"
}

function normalizeYearMonth(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(\d{4})-(\d{1,2})/);
  if (match) {
    const year = match[1];
    const month = match[2].padStart(2, '0');
    return `${year}-${month}`;
  }
  return trimmed.replace(/[^0-9A-Za-z-]/g, '') || 'YYYY-MM';
}

function normalizeCodeSegment(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

function normalizeTitleSegment(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^A-Za-z0-9\s-]+/g, ' ')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'Dokumen-Bukti';
}

function parseVersionNumber(version: string | number): number {
  if (typeof version === 'number' && Number.isFinite(version) && version > 0) {
    return Math.floor(version);
  }
  const match = String(version).match(/(\d+)/);
  if (match) {
    const parsed = Number.parseInt(match[1], 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return 1;
}

function normalizeVersionSegment(version: string | number): string {
  const num = parseVersionNumber(version);
  return `v${String(num).padStart(2, '0')}`;
}

/**
 * Menghasilkan nama berkas bukti dukung terstandar sesuai Bagian 3.3:
 * Pola: YYYY-MM_KODE-RHK_Nama-Dokumen_vXX[.ext]
 */
export function buildStandardEvidenceFileName(
  params: StandardEvidenceFileNameParams,
): string {
  const ym = normalizeYearMonth(params.periodYearMonth);
  const rhk = normalizeCodeSegment(params.rhkCode, 'RHK-01');
  const title = normalizeTitleSegment(params.documentTitle);
  const ver = normalizeVersionSegment(params.version);
  const baseName = `${ym}_${rhk}_${title}_${ver}`;

  const ext = params.extension?.trim().replace(/^\.+/, '').toLowerCase();
  return ext ? `${baseName}.${ext}` : baseName;
}

export interface EvidenceCutoffSummary {
  validCount: number;
  validItems: EvidenceIndexItem[];
  validCodes: string[];
  excludedDraftOrRevisionItems: EvidenceIndexItem[];
  postCutoffItems: EvidenceIndexItem[];
  duplicateExcludedItems: EvidenceIndexItem[];
  uncountedFlagItems: EvidenceIndexItem[];
  untestedLinkWarnings: string[];
  unmaskedSensitiveWarnings: string[];
}

const VALID_EVIDENCE_STATUSES: ReadonlySet<EvidenceStatus> = new Set([
  'final',
  'tervalidasi',
]);

function extractBaseEvidenceCode(evidenceCode: string): string {
  const normalized = evidenceCode.trim().toUpperCase();
  // Menyatukan varian revisi kode seperti BD-01a / BD-01b ke induk BD-01
  const match = normalized.match(/^([A-Z]+-\d+)[A-Z]+$/);
  return match ? match[1] : normalized;
}

function extractFileNameStem(standardizedFileName: string): string {
  const trimmed = standardizedFileName.trim().toLowerCase();
  if (!trimmed) return '';
  return trimmed
    .replace(/\.[a-z0-9]{1,6}$/i, '')
    .replace(/_v\d+$/i, '');
}

function getEvidencePriorityScore(item: EvidenceIndexItem): number {
  const statusWeight = item.status === 'tervalidasi' ? 1_000_000 : 500_000;
  const versionWeight = parseVersionNumber(item.version) * 100;
  const linkWeight = item.linkTestedByReviewer ? 10 : 0;
  return statusWeight + versionWeight + linkWeight;
}

/**
 * Merekap bukti dukung sah saat tutup data periode (Bagian 3.3 & 4.1):
 * - Mengabaikan status `draf`, `revisi`, dan `belum_tersedia`
 * - Memisahkan bukti dengan catatan pasca-cutoff (`postCutoffNote`)
 * - Menghormati penanda `countedForRealization === false`
 * - Mencegah hitung ganda untuk keluaran yang sama (berdasarkan kode induk bukti,
 *   stem nama berkas lintas versi, atau URL repositori identik dalam RHK yang sama)
 */
export function summarizeValidEvidenceForCutoff(
  items: readonly EvidenceIndexItem[],
  rhkCodeFilter?: string,
): EvidenceCutoffSummary {
  const normalizedFilter = rhkCodeFilter?.trim().toUpperCase();
  const scopedItems = normalizedFilter
    ? items.filter((item) => item.rhkCode.trim().toUpperCase() === normalizedFilter)
    : [...items];

  const excludedDraftOrRevisionItems: EvidenceIndexItem[] = [];
  const postCutoffItems: EvidenceIndexItem[] = [];
  const uncountedFlagItems: EvidenceIndexItem[] = [];
  const eligibleCandidates: EvidenceIndexItem[] = [];

  for (const item of scopedItems) {
    if (item.postCutoffNote && item.postCutoffNote.trim().length > 0) {
      postCutoffItems.push(item);
      continue;
    }
    if (!VALID_EVIDENCE_STATUSES.has(item.status)) {
      excludedDraftOrRevisionItems.push(item);
      continue;
    }
    if (!item.countedForRealization) {
      uncountedFlagItems.push(item);
      continue;
    }
    eligibleCandidates.push(item);
  }

  // Deduplikasi keluaran yang sama pada RHK yang sama, mempertahankan versi sah tertinggi
  const duplicateExcludedItems: EvidenceIndexItem[] = [];
  const winners: EvidenceIndexItem[] = [];

  const getIdentityKeys = (item: EvidenceIndexItem): string[] => {
    const rhkKey = item.rhkCode.trim().toUpperCase();
    const keys: string[] = [];
    const baseCode = extractBaseEvidenceCode(item.evidenceCode);
    if (baseCode) keys.push(`code:${rhkKey}::${baseCode}`);

    const stem = extractFileNameStem(item.standardizedFileName);
    if (stem) keys.push(`stem:${rhkKey}::${stem}`);

    const url = item.repositoryUrl.trim().toLowerCase();
    if (url) keys.push(`url:${rhkKey}::${url}`);
    return keys;
  };

  for (const candidate of eligibleCandidates) {
    const candidateKeys = getIdentityKeys(candidate);
    const existingIndex = winners.findIndex((existing) => {
      const existingKeys = getIdentityKeys(existing);
      return candidateKeys.some((k) => existingKeys.includes(k));
    });

    if (existingIndex === -1) {
      winners.push(candidate);
    } else {
      const existing = winners[existingIndex];
      if (getEvidencePriorityScore(candidate) > getEvidencePriorityScore(existing)) {
        duplicateExcludedItems.push(existing);
        winners[existingIndex] = candidate;
      } else {
        duplicateExcludedItems.push(candidate);
      }
    }
  }

  const untestedLinkWarnings = winners
    .filter((item) => !item.linkTestedByReviewer)
    .map(
      (item) =>
        `Tautan bukti ${item.evidenceCode} (${item.standardizedFileName || item.rhkCode}) belum diuji aksesnya oleh Pejabat Penilai.`,
    );

  const unmaskedSensitiveWarnings = winners
    .filter((item) => !item.sensitiveDataMasked)
    .map(
      (item) =>
        `Pastikan data sensitif/pribadi pada bukti ${item.evidenceCode} telah disamarkan atau dibatasi izin aksesnya.`,
    );

  return {
    validCount: winners.length,
    validItems: winners,
    validCodes: winners.map((item) => item.evidenceCode),
    excludedDraftOrRevisionItems,
    postCutoffItems,
    duplicateExcludedItems,
    uncountedFlagItems,
    untestedLinkWarnings,
    unmaskedSensitiveWarnings,
  };
}

// ============================================================================
// BAGIAN 4.1 — KALKULATOR REALISASI, DEVIASI ABSOLUT & POIN PERSENTASE
// ============================================================================

export type RealizationVerificationState =
  | 'terverifikasi_sah'
  | 'nol_memenuhi_syarat'
  | 'belum_diverifikasi';

export interface RealizationDeviationInput {
  targetValue: number;
  realizedValueAtCutoff: number | null | undefined;
  unitMeasure: string;
  isPercentageIndicator?: boolean;
  isVerified?: boolean;
}

export interface RealizationDeviationResult {
  targetValue: number;
  realizedValueAtCutoff: number;
  achievementRatioPercent: number;
  absoluteDeviation: number;
  deviationUnit: string;
  isPercentagePoint: boolean;
  formattedRatio: string;
  formattedDeviation: string;
  verificationState: RealizationVerificationState;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

/**
 * Menghitung rasio capaian (%), deviasi absolut, serta deviasi poin persentase
 * sesuai Bagian 4.1 dan membedakan secara eksplisit nilai 0 sah vs belum diverifikasi.
 */
export function calculateRealizationDeviation(
  params: RealizationDeviationInput,
): RealizationDeviationResult {
  const safeTarget = Number.isFinite(params.targetValue) ? params.targetValue : 0;
  const rawUnit = (params.unitMeasure ?? '').trim();
  const isPercentagePoint =
    params.isPercentageIndicator ?? isPercentageUnit(rawUnit);
  const deviationUnit = isPercentagePoint
    ? 'poin persentase'
    : rawUnit || 'unit';

  const hasNumericRealization =
    typeof params.realizedValueAtCutoff === 'number' &&
    Number.isFinite(params.realizedValueAtCutoff);
  const isVerified = params.isVerified ?? hasNumericRealization;

  if (!isVerified || !hasNumericRealization) {
    return {
      targetValue: safeTarget,
      realizedValueAtCutoff: 0,
      achievementRatioPercent: 0,
      absoluteDeviation: 0,
      deviationUnit,
      isPercentagePoint,
      formattedRatio: 'Belum diverifikasi',
      formattedDeviation: 'Belum diverifikasi',
      verificationState: 'belum_diverifikasi',
    };
  }

  const realized = params.realizedValueAtCutoff as number;
  const verificationState: RealizationVerificationState =
    realized === 0 ? 'nol_memenuhi_syarat' : 'terverifikasi_sah';

  const achievementRatioPercent =
    safeTarget > 0
      ? round1((realized / safeTarget) * 100)
      : realized > 0
        ? 100
        : 0;

  const absoluteDeviation = round2(realized - safeTarget);
  const sign = absoluteDeviation > 0 ? '+' : '';
  const formattedRatio = `${achievementRatioPercent}%`;
  const formattedDeviation = `${sign}${absoluteDeviation} ${deviationUnit}`;

  return {
    targetValue: safeTarget,
    realizedValueAtCutoff: realized,
    achievementRatioPercent,
    absoluteDeviation,
    deviationUnit,
    isPercentagePoint,
    formattedRatio,
    formattedDeviation,
    verificationState,
  };
}

// ============================================================================
// HELPER SIKLUS PERIODE (SE BKN 18/2024), SINKRONISASI SUMBU Y & WORKSPACE AWAL
// ============================================================================

export type OfficialEvaluationPredicate = NonNullable<
  PostActionEvaluation['officialPredicate']
>;

export const OFFICIAL_PREDICATE_OPTIONS: ReadonlyArray<{
  predicate: OfficialEvaluationPredicate;
  skpValue: SkpPredikat;
  score: number;
  weightedY: number;
}> = [
  { predicate: 'Sangat Baik', skpValue: 'sangat_baik', score: 100, weightedY: 60 },
  { predicate: 'Baik', skpValue: 'baik', score: 80, weightedY: 48 },
  { predicate: 'Butuh Perbaikan', skpValue: 'butuh_perbaikan', score: 60, weightedY: 36 },
  { predicate: 'Kurang', skpValue: 'kurang', score: 40, weightedY: 24 },
  { predicate: 'Sangat Kurang', skpValue: 'sangat_kurang', score: 20, weightedY: 12 },
];

export function officialPredicateToSkpPredikat(
  predicate: OfficialEvaluationPredicate,
): SkpPredikat {
  return (
    OFFICIAL_PREDICATE_OPTIONS.find((item) => item.predicate === predicate)?.skpValue ?? 'baik'
  );
}

export function skpPredikatToOfficialPredicate(
  skp: SkpPredikat,
): OfficialEvaluationPredicate {
  return (
    OFFICIAL_PREDICATE_OPTIONS.find((item) => item.skpValue === skp)?.predicate ?? 'Baik'
  );
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function lastDayOfMonth(year: number, month1Based: number): number {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

/**
 * Membangun konfigurasi periode SKP standar sesuai SE Kepala BKN No. 18/2024:
 * - Periodik Bulanan: angka 1 sampai 14
 * - Periodik Triwulanan: angka 1 sampai 4
 * - Tahunan
 */
export function buildEkinerjaPeriodConfig(params: {
  periodType: EkinerjaPeriodType;
  periodicMode?: EkinerjaPeriodicMode;
  periodicNumber?: number;
  year: number;
}): EkinerjaPeriodConfig {
  const year = Number.isFinite(params.year) ? Math.max(2024, Math.min(2035, Math.floor(params.year))) : 2026;

  if (params.periodType === 'Tahunan') {
    return {
      periodName: `Tahunan ${year}`,
      periodType: 'Tahunan',
      year,
      startDate: `${year}-01-01`,
      endDate: `${year}-12-31`,
      cutoffDate: `${year + 1}-01-15`,
    };
  }

  const mode: EkinerjaPeriodicMode = params.periodicMode ?? 'Triwulanan';
  if (mode === 'Bulanan') {
    const num = Math.max(1, Math.min(14, Math.floor(params.periodicNumber ?? 1)));
    const clampedMonth = Math.min(12, num);
    const endDay = lastDayOfMonth(year, clampedMonth);
    const nextMonthYear = clampedMonth === 12 ? year + 1 : year;
    const nextMonth = clampedMonth === 12 ? 1 : clampedMonth + 1;
    return {
      periodName: `Bulanan ${num}`,
      periodType: 'Periodik',
      periodicMode: 'Bulanan',
      periodicNumber: num,
      year,
      startDate: `${year}-${pad2(clampedMonth)}-01`,
      endDate: `${year}-${pad2(clampedMonth)}-${pad2(endDay)}`,
      cutoffDate: `${nextMonthYear}-${pad2(nextMonth)}-05`,
    };
  }

  // Triwulanan 1–4
  const num = Math.max(1, Math.min(4, Math.floor(params.periodicNumber ?? 1)));
  const startMonth = (num - 1) * 3 + 1;
  const endMonth = num * 3;
  const endDay = lastDayOfMonth(year, endMonth);
  const cutoffYear = endMonth === 12 ? year + 1 : year;
  const cutoffMonth = endMonth === 12 ? 1 : endMonth + 1;
  return {
    periodName: `Triwulanan ${num}`,
    periodType: 'Periodik',
    periodicMode: 'Triwulanan',
    periodicNumber: num,
    year,
    startDate: `${year}-${pad2(startMonth)}-01`,
    endDate: `${year}-${pad2(endMonth)}-${pad2(endDay)}`,
    cutoffDate: `${cutoffYear}-${pad2(cutoffMonth)}-10`,
  };
}

export interface CutoffCountdownResult {
  daysRemaining: number;
  status: 'aman' | 'mendekati' | 'hari_ini' | 'terlewat';
  label: string;
}

export function getCutoffCountdown(
  cutoffDateIso: string,
  referenceDate: Date = new Date(),
): CutoffCountdownResult {
  const match = cutoffDateIso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return {
      daysRemaining: 0,
      status: 'mendekati',
      label: 'Tanggal batas belum valid',
    };
  }
  const cutoffUtc = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  const refUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const diffDays = Math.round((cutoffUtc - refUtc) / 86_400_000);

  if (diffDays > 7) {
    return {
      daysRemaining: diffDays,
      status: 'aman',
      label: `H-${diffDays} menuju batas pengisian`,
    };
  }
  if (diffDays > 0) {
    return {
      daysRemaining: diffDays,
      status: 'mendekati',
      label: `H-${diffDays} (segera ajukan validasi)`,
    };
  }
  if (diffDays === 0) {
    return {
      daysRemaining: 0,
      status: 'hari_ini',
      label: 'Hari ini batas pengisian (cutoff)',
    };
  }
  return {
    daysRemaining: diffDays,
    status: 'terlewat',
    label: `Lewat ${Math.abs(diffDays)} hari dari batas`,
  };
}

export function createInitialEkinerjaWorkspace(
  plan: EKinerjaOperationalPlan,
  year: number = new Date().getFullYear(),
): EkinerjaAssistantWorkspace {
  const period = buildEkinerjaPeriodConfig({
    periodType: 'Periodik',
    periodicMode: 'Triwulanan',
    periodicNumber: 1,
    year,
  });

  const primaryTpl = plan.rhkTemplates[0];
  const primaryRhk = applyAuditToRhkDraft({
    rhkCode: 'RHK-01',
    category: 'Utama',
    unitObjectiveRef: `Perjanjian Kinerja Unit ${year} — ${primaryTpl?.title ?? 'Kinerja Utama'}`,
    individualContribution: `Kontribusi individu ${plan.jobGroup} pada penyelesaian keluaran prioritas unit.`,
    resultConsumers: 'Pejabat Penilai Kinerja & Pimpinan Unit Kerja',
    outcomeStatement:
      primaryTpl?.rhkStatement ??
      'Tersedianya laporan capaian layanan periodik yang tervalidasi tepat waktu.',
    indicator: primaryTpl?.indicators.kuantitas ?? 'Jumlah laporan periodik tervalidasi',
    unitMeasure: 'dokumen',
    targetValue: 3,
    aggregationRule: 'sum',
    definitionOfDone:
      'Dokumen laporan berstatus final dan tervalidasi oleh Pejabat Penilai sebelum tanggal batas pengisian.',
    expectedBehaviorNote:
      'Responsif menindaklanjuti catatan koreksi dan menjaga komunikasi proaktif lintas tim.',
    auditPassed: false,
    auditWarnings: [],
  });

  const secondaryTpl = plan.rhkTemplates[1];
  const rhkList: RhkDraftItem[] = [primaryRhk];
  if (secondaryTpl) {
    rhkList.push(
      applyAuditToRhkDraft({
        rhkCode: 'RHK-02',
        category: secondaryTpl.category,
        unitObjectiveRef: `Agenda Prioritas Lintas Unit ${year}`,
        individualContribution: `Peran aktif ${plan.jobGroup} sesuai SK Tim Kerja / penugasan resmi.`,
        resultConsumers: 'Ketua Tim Kerja & Pimpinan Instansi',
        outcomeStatement: secondaryTpl.rhkStatement,
        indicator: secondaryTpl.indicators.kuantitas,
        unitMeasure: 'dokumen',
        targetValue: 1,
        aggregationRule: 'cumulative',
        definitionOfDone:
          'Output kolaborasi berstatus final dan disahkan ketua tim/pimpinan unit sebelum tutup data.',
        expectedBehaviorNote:
          'Kolaboratif, terbuka terhadap masukan rekan sejawat, dan disiplin tenggat bersama.',
        auditPassed: false,
        auditWarnings: [],
      }),
    );
  }

  const ymStart = period.startDate.slice(0, 7);
  const evidenceIndex: EvidenceIndexItem[] = [
    {
      evidenceCode: 'BD-01',
      rhkCode: 'RHK-01',
      periodLabel: period.periodName,
      standardizedFileName: buildStandardEvidenceFileName({
        periodYearMonth: ymStart,
        rhkCode: 'RHK-01',
        documentTitle: 'Laporan Capaian Bulan 1',
        version: 2,
      }),
      version: 'v02',
      status: 'tervalidasi',
      repositoryUrl: 'https://drive.instansi.go.id/eviden/rhk-01-bulan-1-final',
      accessOwner: `Pegawai (${plan.jobGroup})`,
      linkTestedByReviewer: true,
      sensitiveDataMasked: true,
      countedForRealization: true,
    },
    {
      evidenceCode: 'BD-02',
      rhkCode: 'RHK-01',
      periodLabel: period.periodName,
      standardizedFileName: buildStandardEvidenceFileName({
        periodYearMonth: ymStart,
        rhkCode: 'RHK-01',
        documentTitle: 'Laporan Capaian Bulan 2',
        version: 2,
      }),
      version: 'v02',
      status: 'tervalidasi',
      repositoryUrl: 'https://drive.instansi.go.id/eviden/rhk-01-bulan-2-final',
      accessOwner: `Pegawai (${plan.jobGroup})`,
      linkTestedByReviewer: true,
      sensitiveDataMasked: true,
      countedForRealization: true,
    },
    {
      evidenceCode: 'BD-03',
      rhkCode: 'RHK-01',
      periodLabel: period.periodName,
      standardizedFileName: buildStandardEvidenceFileName({
        periodYearMonth: ymStart,
        rhkCode: 'RHK-01',
        documentTitle: 'Laporan Capaian Bulan 3',
        version: 1,
      }),
      version: 'v01',
      status: 'draf',
      repositoryUrl: 'https://drive.instansi.go.id/eviden/rhk-01-bulan-3-draf',
      accessOwner: `Pegawai (${plan.jobGroup})`,
      linkTestedByReviewer: false,
      sensitiveDataMasked: true,
      countedForRealization: true,
    },
  ];

  const initialEvidenceSummary = summarizeValidEvidenceForCutoff(evidenceIndex, 'RHK-01');
  const initialDev = calculateRealizationDeviation({
    targetValue: primaryRhk.targetValue,
    realizedValueAtCutoff: initialEvidenceSummary.validCount,
    unitMeasure: primaryRhk.unitMeasure,
  });

  const actionSteps: ActionPlanStep[] = [
    {
      actionCode: 'A-01',
      rhkCode: 'RHK-01',
      title: primaryTpl?.periodicActionPlan[0] ?? 'Pengumpulan data sumber & verifikasi awal',
      milestoneLabel: 'Milestone 1 · Konsolidasi Data',
      executorRole: plan.jobGroup,
      dataOwnerRole: 'Pengelola Data Unit',
      reviewerRole: 'Pejabat Penilai Kinerja',
      dueDate: period.endDate,
      completionCriteria: 'Rekap data sumber terverifikasi tanpa selisih.',
      status: 'selesai',
      adjustments: [],
    },
    {
      actionCode: 'A-02',
      rhkCode: 'RHK-01',
      title: primaryTpl?.periodicActionPlan[1] ?? 'Penyusunan laporan periodik & pengajuan validasi',
      milestoneLabel: 'Milestone 2 · Validasi Pemeriksa',
      executorRole: plan.jobGroup,
      dataOwnerRole: plan.jobGroup,
      reviewerRole: 'Pejabat Penilai Kinerja',
      dueDate: period.cutoffDate,
      completionCriteria: 'Tautan berkas final diuji pemeriksa minimal H-3 sebelum cutoff.',
      status: 'menunggu_validasi',
      adjustments: [],
    },
  ];

  const dailyLogs: DailyActivityLog[] = [
    {
      id: 'log-init-1',
      date: period.startDate,
      rhkCode: 'RHK-01',
      actionCode: 'A-01',
      activitySummary: 'Rekonsiliasi data capaian bulanan dan penyusunan draf laporan periodik unit.',
      srikandiRef: `ND-014/UNIT/${year}`,
      isFwaMode: false,
    },
  ];

  const dialogCards: PerformanceDialogCard[] = [
    {
      id: 'dlg-init-1',
      date: period.startDate,
      situation: 'Dialog klarifikasi ekspektasi awal periode bersama Pejabat Penilai.',
      observation:
        'Format bukti dukung dan kriteria "Di Atas Ekspektasi" telah disepakati di awal siklus.',
      impact: 'Meminimalkan revisi dokumen menjelang batas pengisian e-Kinerja.',
      commitment: 'Mengajukan validasi berkas final maksimal 3 hari kerja sebelum tanggal cutoff.',
      coachingType: 'coaching',
    },
  ];

  const postEvaluations: PostActionEvaluation[] = [
    {
      rhkCode: 'RHK-01',
      targetValue: primaryRhk.targetValue,
      realizedValueAtCutoff: initialDev.realizedValueAtCutoff,
      achievementRatioPercent: initialDev.achievementRatioPercent,
      absoluteDeviation: initialDev.absoluteDeviation,
      deviationUnit: initialDev.deviationUnit,
      isPercentagePoint: initialDev.isPercentagePoint,
      officialPredicate: skpPredikatToOfficialPredicate(plan.targetSkpPredikat),
      objectionFiledPerBkn2_2026: false,
      objectionSubmissionCount: 0,
      myAsnSynced: false,
      jfCreditConverted: false,
      tppVerified: false,
      correctiveAction:
        'Menjadwalkan pemeriksaan draf final pada minggu ke-3 setiap bulan agar tidak tertunda menjelang batas pengisian.',
      correctiveOwner: plan.jobGroup,
      correctiveDeadline: period.cutoffDate,
    },
  ];

  return {
    roleGroup: plan.jobGroup,
    period,
    readiness: {
      asnDigitalActive: true,
      profileUnitRoleMatched: true,
      evaluatorMappingVerified: true,
      sourceDocTitle: `Perjanjian Kinerja Unit ${year}`,
      sourceDocVersion: 'v1.0 (Disahkan)',
      sourceDocApproved: true,
    },
    rhkList,
    actionSteps,
    dailyLogs,
    evidenceIndex,
    dialogCards,
    postEvaluations,
    updatedAt: new Date().toISOString(),
  };
}

// ============================================================================
// TAHAP 3 — ISOLASI DRAF LOKAL PER UID & RINGKASAN RINGKAS FIRESTORE
// ============================================================================

export interface SavedEkinerjaSummary {
  periodName: string;
  periodType: EkinerjaPeriodType;
  year: number;
  cutoffDate: string;
  totalRhkCount: number;
  auditedRhkCount: number;
  realizationRatioPercent: number;
  validEvidenceCodes: string[];
  myAsnSynced: boolean;
  jfCreditConverted: boolean;
  tppVerified: boolean;
}

const VALID_EVIDENCE_CODE_PATTERN = /^[A-Za-z0-9_-]{1,24}$/;
const ISO_DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

/**
 * Menghasilkan kunci localStorage yang terisolasi ketat per UID pengguna
 * (mengikuti pola lentera_simata_draft_v2_{uid}).
 */
export function getEkinerjaDraftStorageKey(uid: string): string {
  const safeUid = uid.trim();
  return `lentera_simata_ekinerja_v2_${safeUid}`;
}

/**
 * Memulihkan draf EkinerjaAssistantWorkspace dari JSON tersimpan dengan fallback aman
 * jika data kosong/rusak agar tidak terjadi kebocoran lintas akun atau error runtime.
 */
export function parseEkinerjaWorkspaceDraft(
  rawJson: string | null | undefined,
  fallbackPlan: EKinerjaOperationalPlan,
): EkinerjaAssistantWorkspace {
  const fallback = createInitialEkinerjaWorkspace(fallbackPlan);
  if (!rawJson) return fallback;

  try {
    const parsed = JSON.parse(rawJson) as Partial<EkinerjaAssistantWorkspace>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const period =
      parsed.period && typeof parsed.period === 'object'
        ? {
            ...fallback.period,
            ...parsed.period,
          }
        : fallback.period;

    const readiness =
      parsed.readiness && typeof parsed.readiness === 'object'
        ? {
            ...fallback.readiness,
            ...parsed.readiness,
          }
        : fallback.readiness;

    const validRoleGroups: AsnRoleGroup[] = [
      'JPT',
      'Administrator',
      'Pengawas',
      'Fungsional',
      'Pelaksana',
    ];
    const roleGroup =
      parsed.roleGroup && validRoleGroups.includes(parsed.roleGroup)
        ? parsed.roleGroup
        : fallback.roleGroup;

    return {
      roleGroup,
      period,
      readiness,
      rhkList: Array.isArray(parsed.rhkList)
        ? parsed.rhkList.map((item) => applyAuditToRhkDraft(item))
        : fallback.rhkList,
      actionSteps: Array.isArray(parsed.actionSteps) ? parsed.actionSteps : fallback.actionSteps,
      dailyLogs: Array.isArray(parsed.dailyLogs) ? parsed.dailyLogs : fallback.dailyLogs,
      evidenceIndex: Array.isArray(parsed.evidenceIndex)
        ? parsed.evidenceIndex
        : fallback.evidenceIndex,
      dialogCards: Array.isArray(parsed.dialogCards) ? parsed.dialogCards : fallback.dialogCards,
      postEvaluations: Array.isArray(parsed.postEvaluations)
        ? parsed.postEvaluations
        : fallback.postEvaluations,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : fallback.updatedAt,
    };
  } catch {
    return fallback;
  }
}

/**
 * Menyusun ringkasan ringkas dan tervalidasi untuk disimpan pada field opsional
 * `ekinerjaSummary` di Firestore (tanpa menyertakan log harian rinci atau payload besar).
 */
export function buildSavedEkinerjaSummary(
  workspace: EkinerjaAssistantWorkspace,
): SavedEkinerjaSummary {
  const safeYear = Number.isFinite(workspace.period.year)
    ? Math.max(2024, Math.min(2035, Math.round(workspace.period.year)))
    : 2026;

  const periodType: EkinerjaPeriodType =
    workspace.period.periodType === 'Tahunan' ? 'Tahunan' : 'Periodik';

  const periodNameRaw = (workspace.period.periodName || '').trim().slice(0, 40);
  const periodName = periodNameRaw || (periodType === 'Tahunan' ? `Tahunan ${safeYear}` : 'Triwulanan 1');

  const cutoffDateRaw = (workspace.period.cutoffDate || '').trim();
  const cutoffDate = ISO_DATE_PATTERN.test(cutoffDateRaw) ? cutoffDateRaw : `${safeYear}-04-10`;

  const totalRhkCount = Math.max(0, Math.min(50, workspace.rhkList.length));
  const auditedRhkCount = Math.max(
    0,
    Math.min(
      totalRhkCount,
      workspace.rhkList.filter((item) => auditRhkDraft(item).auditPassed).length,
    ),
  );

  // Hitung rata-rata rasio capaian dari RHK pada workspace (berbasis bukti sah cutoff / realisasi tercatat)
  let realizationRatioPercent = 0;
  if (workspace.rhkList.length > 0) {
    const ratios = workspace.rhkList.map((rhk) => {
      const existingEval = workspace.postEvaluations.find(
        (ev) => ev.rhkCode.trim().toUpperCase() === rhk.rhkCode.trim().toUpperCase(),
      );
      const validEvidence = summarizeValidEvidenceForCutoff(workspace.evidenceIndex, rhk.rhkCode);
      const realized =
        existingEval !== undefined ? existingEval.realizedValueAtCutoff : validEvidence.validCount;
      const dev = calculateRealizationDeviation({
        targetValue: rhk.targetValue,
        realizedValueAtCutoff: realized,
        unitMeasure: rhk.unitMeasure,
      });
      return dev.achievementRatioPercent ?? 0;
    });
    const avg = ratios.reduce((acc, v) => acc + v, 0) / ratios.length;
    realizationRatioPercent = Math.max(0, Math.min(200, round1(avg)));
  }

  const cutoffEvidence = summarizeValidEvidenceForCutoff(workspace.evidenceIndex);
  const validEvidenceCodes = Array.from(
    new Set(
      cutoffEvidence.validCodes
        .map((code) => code.trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24))
        .filter((code) => VALID_EVIDENCE_CODE_PATTERN.test(code)),
    ),
  ).slice(0, 20);

  const myAsnSynced = workspace.postEvaluations.some((ev) => Boolean(ev.myAsnSynced));
  const jfCreditConverted = workspace.postEvaluations.some((ev) => Boolean(ev.jfCreditConverted));
  const tppVerified = workspace.postEvaluations.some((ev) => Boolean(ev.tppVerified));

  return {
    periodName,
    periodType,
    year: safeYear,
    cutoffDate,
    totalRhkCount,
    auditedRhkCount,
    realizationRatioPercent,
    validEvidenceCodes,
    myAsnSynced,
    jfCreditConverted,
    tppVerified,
  };
}



