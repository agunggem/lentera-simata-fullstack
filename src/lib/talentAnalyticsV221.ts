import {
  DISIPLIN_OPTIONS,
  NINE_BOX_DEFINITIONS,
  PENDIDIKAN_OPTIONS,
  SKP_OPTIONS,
  clamp100,
  classifyScore,
  jpDiklatToScore,
  mapToNineBox,
  rubricAverageToScore,
  score100ToPotensiRaw40,
  type AsnSimulationInput,
  type DisiplinStatus,
  type KelompokJabatan,
  type SkpPredikat,
} from './simataEngine.ts';

// ============================================================================
// 1. TOGGLE MODE PEMETAAN & VALIDASI MASA BERLAKU (5 TAHUN AKTIF)
// ============================================================================

export type MappingMode = 'NILAI_DASAR' | 'PEMETAAN_SPESIFIK';

export interface SimataWeightConfig {
  // Sumbu Y — WAJIB berjumlah tepat 100
  yKinerjaUtama: number;
  yPenghargaan: number;
  yPenugasanTim: number;
  yUmpanBalik360: number;
  // Sumbu X — WAJIB berjumlah tepat 100
  xKompetensiAsesmen: number;
  xPengembanganDiklat: number;
  xPengalamanJabatan: number;
  xPotensiCact: number;
  xPendidikanFormal: number;
  xKesesuaianBidang: number;
  xIntegritasDisiplin: number;
}

export const DEFAULT_SIMATA_WEIGHTS: SimataWeightConfig = {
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

export interface WeightValidationResult {
  sumY: number;
  sumX: number;
  validY: boolean;
  validX: boolean;
  isValid: boolean;
  errors: string[];
}

export function validateWeightConfig(weights: SimataWeightConfig): WeightValidationResult {
  const yKeys: (keyof SimataWeightConfig)[] = [
    'yKinerjaUtama',
    'yPenghargaan',
    'yPenugasanTim',
    'yUmpanBalik360',
  ];
  const xKeys: (keyof SimataWeightConfig)[] = [
    'xKompetensiAsesmen',
    'xPengembanganDiklat',
    'xPengalamanJabatan',
    'xPotensiCact',
    'xPendidikanFormal',
    'xKesesuaianBidang',
    'xIntegritasDisiplin',
  ];

  const errors: string[] = [];
  for (const k of [...yKeys, ...xKeys]) {
    const v = weights[k];
    if (!Number.isFinite(v) || v < 0 || v > 100) {
      errors.push(`Bobot ${k} harus berada di rentang 0–100%.`);
    }
  }

  const sumY = Number(
    (
      weights.yKinerjaUtama +
      weights.yPenghargaan +
      weights.yPenugasanTim +
      weights.yUmpanBalik360
    ).toFixed(2),
  );
  const sumX = Number(
    (
      weights.xKompetensiAsesmen +
      weights.xPengembanganDiklat +
      weights.xPengalamanJabatan +
      weights.xPotensiCact +
      weights.xPendidikanFormal +
      weights.xKesesuaianBidang +
      weights.xIntegritasDisiplin
    ).toFixed(2),
  );

  const validY = Math.abs(sumY - 100) < 0.001;
  const validX = Math.abs(sumX - 100) < 0.001;

  if (!validY) {
    errors.push(`Total bobot Sumbu Y saat ini ${sumY}% — WAJIB tepat 100%.`);
  }
  if (!validX) {
    errors.push(`Total bobot Sumbu X saat ini ${sumX}% — WAJIB tepat 100%.`);
  }

  return {
    sumY,
    sumX,
    validY,
    validX,
    isValid: validY && validX && errors.length === 0,
    errors,
  };
}

export interface ValidityMetadata {
  evaluationYear: number;
  penghargaanYear: number | null;
  disiplinYear: number | null;
}

export interface ValidityAuditItem {
  status: 'active' | 'expired' | 'not_applicable';
  ageYears: number | null;
  message: string;
}

export interface ValidityAuditResult {
  penghargaan: ValidityAuditItem;
  disiplin: ValidityAuditItem;
  effectivePenghargaanScore: number;
  effectiveDisiplinScore: number;
}

export function evaluateFiveYearValidity(params: {
  rawPenghargaanScore: number;
  disiplinStatus: DisiplinStatus;
  validity: ValidityMetadata;
}): ValidityAuditResult {
  const evalYear = Math.round(
    Number.isFinite(params.validity.evaluationYear) ? params.validity.evaluationYear : 2026,
  );
  const rawAward = clamp100(params.rawPenghargaanScore);

  let penghargaanAudit: ValidityAuditItem;
  let effectivePenghargaanScore = rawAward;

  if (rawAward <= 0) {
    penghargaanAudit = {
      status: 'not_applicable',
      ageYears: null,
      message: 'Belum ada penghargaan aktif yang dicatatkan (skor 0).',
    };
  } else if (params.validity.penghargaanYear !== null) {
    const age = evalYear - params.validity.penghargaanYear;
    if (age > 5) {
      effectivePenghargaanScore = 0;
      penghargaanAudit = {
        status: 'expired',
        ageYears: age,
        message: `Kedaluwarsa (${age} tahun lalu, melampaui batas aktif 5 tahun SIMATA BKN) — skor dinormalisasi menjadi 0.`,
      };
    } else if (age < 0) {
      penghargaanAudit = {
        status: 'active',
        ageYears: 0,
        message: `Tahun penghargaan (${params.validity.penghargaanYear}) berada pada periode berjalan — dihitung aktif.`,
      };
    } else {
      penghargaanAudit = {
        status: 'active',
        ageYears: age,
        message: `Aktif (${age} tahun dari tahun evaluasi ${evalYear}, masih dalam batas maksimal 5 tahun).`,
      };
    }
  } else {
    penghargaanAudit = {
      status: 'active',
      ageYears: null,
      message: 'Asumsi masih dalam masa berlaku maksimal 5 tahun aktif (isi tahun perolehan untuk audit otomatis).',
    };
  }

  const disiplinOpt =
    DISIPLIN_OPTIONS.find((o) => o.value === params.disiplinStatus) ?? DISIPLIN_OPTIONS[0];
  let disiplinAudit: ValidityAuditItem;
  let effectiveDisiplinScore = disiplinOpt.score;

  if (params.disiplinStatus === 'bersih') {
    disiplinAudit = {
      status: 'not_applicable',
      ageYears: null,
      message: 'Tidak pernah dijatuhi hukuman disiplin atau telah melewati masa aktif 5 tahun (skor 100).',
    };
  } else if (params.disiplinStatus === 'sedang_menjalani') {
    disiplinAudit = {
      status: 'active',
      ageYears: 0,
      message: 'Sedang menjalani hukuman disiplin aktif — skor Integritas & Moralitas = 0.',
    };
  } else if (params.validity.disiplinYear !== null) {
    const age = evalYear - params.validity.disiplinYear;
    if (age > 5) {
      effectiveDisiplinScore = 100;
      disiplinAudit = {
        status: 'expired',
        ageYears: age,
        message: `Masa berlaku hukuman disiplin telah melewati 5 tahun (${age} tahun sejak ${params.validity.disiplinYear}) — skor Integritas pulih menjadi 100.`,
      };
    } else {
      disiplinAudit = {
        status: 'active',
        ageYears: Math.max(0, age),
        message: `Hukuman disiplin masih dalam rentang 5 tahun aktif (${Math.max(0, age)} tahun lalu) — skor Integritas = ${disiplinOpt.score}.`,
      };
    }
  } else {
    disiplinAudit = {
      status: 'active',
      ageYears: null,
      message: `Hukuman disiplin dihitung aktif dalam 5 tahun terakhir (skor ${disiplinOpt.score}).`,
    };
  }

  return {
    penghargaan: penghargaanAudit,
    disiplin: disiplinAudit,
    effectivePenghargaanScore,
    effectiveDisiplinScore,
  };
}

// ============================================================================
// 2. PROFILING SUPLEMEN: LITERASI DIGITAL (4 PILAR) & HOLLAND (RIASEC)
// ============================================================================

export interface DigitalLiteracyProfile {
  digitalSkill: number; // skala 1-5 (PRD F-04)
  digitalCulture: number; // skala 1-5 (PRD F-04)
  digitalEthics: number; // skala 1-5 (PRD F-04)
  digitalSafety: number; // skala 1-5 (PRD F-04)
}

export function normalizeDigitalLiteracyScore(raw: number): number {
  if (!Number.isFinite(raw)) return 3.0;
  // Backward-compatible migration if a legacy localStorage draft stored 0-100 scale
  const scaled = raw > 5 ? raw / 20 : raw;
  return Number(Math.max(1, Math.min(5, scaled)).toFixed(1));
}

export type RiasecKey = 'R' | 'I' | 'A' | 'S' | 'E' | 'C';

export interface HollandRiasecProfile {
  R: number; // Realistic (0-100)
  I: number; // Investigative (0-100)
  A: number; // Artistic (0-100)
  S: number; // Social (0-100)
  E: number; // Enterprising (0-100)
  C: number; // Conventional (0-100)
}

export interface SupplementalProfile {
  nip: string;
  jabatanTarget: string;
  rumpunSesuai: boolean; // Used when mappingMode === 'PEMETAAN_SPESIFIK' (true -> 100, false -> 50)
  mappingMode: MappingMode;
  diklatKegiatan3Tahun: number | null; // Optional exact count out of 9 target activities
  validity: ValidityMetadata;
  digitalLiteracy: DigitalLiteracyProfile;
  riasec: HollandRiasecProfile;
}

export const DEFAULT_SUPPLEMENTAL_PROFILE: SupplementalProfile = {
  nip: '',
  jabatanTarget: 'Umum (Baseline)',
  rumpunSesuai: true,
  mappingMode: 'NILAI_DASAR',
  diklatKegiatan3Tahun: null,
  validity: {
    evaluationYear: 2026,
    penghargaanYear: 2025,
    disiplinYear: null,
  },
  digitalLiteracy: {
    digitalSkill: 4.1,
    digitalCulture: 3.9,
    digitalEthics: 4.3,
    digitalSafety: 3.8,
  },
  riasec: {
    R: 55,
    I: 82,
    A: 60,
    S: 78,
    E: 74,
    C: 80,
  },
};

export const RIASEC_META: Record<
  RiasecKey,
  { name: string; labelId: string; careerHint: string }
> = {
  R: {
    name: 'Realistic',
    labelId: 'Realistis (Teknis & Lapangan)',
    careerHint: 'Cocok untuk tugas operasional teknis, pengawasan sarana, dan implementasi langsung.',
  },
  I: {
    name: 'Investigative',
    labelId: 'Investigatif (Analitis & Riset)',
    careerHint: 'Kuat pada analisis kebijakan, kajian regulasi, audit data, dan pemecahan masalah.',
  },
  A: {
    name: 'Artistic',
    labelId: 'Artistik (Kreatif & Desain)',
    careerHint: 'Unggul pada komunikasi publik, inovasi layanan kreatif, dan perancangan pengalaman.',
  },
  S: {
    name: 'Social',
    labelId: 'Sosial (Pelayanan & Pembinaan)',
    careerHint: 'Sesuai untuk pelayanan publik, pendampingan SDM, coaching, dan fasilitasi lintas pihak.',
  },
  E: {
    name: 'Enterprising',
    labelId: 'Enterprising (Kepemimpinan & Strategis)',
    careerHint: 'Selaras dengan peran pimpinan unit, koordinator program strategis, dan negosiasi.',
  },
  C: {
    name: 'Conventional',
    labelId: 'Konvensional (Tata Kelola & Administrasi)',
    careerHint: 'Tepat untuk pengelolaan arsip, akuntabilitas anggaran, tata naskah, dan kepatuhan SOP.',
  },
};

export function summarizeDigitalLiteracy(profile: DigitalLiteracyProfile): {
  average: number;
  tier: 'Mahir (Tinggi)' | 'Cakap (Menengah)' | 'Dasar (Perlu Penguatan)';
} {
  const avg = Number(
    (
      (normalizeDigitalLiteracyScore(profile.digitalSkill) +
        normalizeDigitalLiteracyScore(profile.digitalCulture) +
        normalizeDigitalLiteracyScore(profile.digitalEthics) +
        normalizeDigitalLiteracyScore(profile.digitalSafety)) /
      4
    ).toFixed(2),
  );
  if (avg >= 4.0) return { average: avg, tier: 'Mahir (Tinggi)' };
  if (avg >= 3.0) return { average: avg, tier: 'Cakap (Menengah)' };
  return { average: avg, tier: 'Dasar (Perlu Penguatan)' };
}

export function summarizeHollandRiasec(profile: HollandRiasecProfile): {
  topCode: string;
  ranked: { key: RiasecKey; score: number; name: string; labelId: string; careerHint: string }[];
} {
  const keys: RiasecKey[] = ['R', 'I', 'A', 'S', 'E', 'C'];
  const ranked = keys
    .map((key) => ({
      key,
      score: clamp100(profile[key]),
      ...RIASEC_META[key],
    }))
    .sort((a, b) => b.score - a.score);

  const topCode = ranked
    .slice(0, 3)
    .map((item) => item.key)
    .join('');

  return { topCode, ranked };
}

// ============================================================================
// 3. ALERT ANOMALI SIASN & STRATEGI SUKSESI (BOKS 9 vs BOKS 7 & 8)
// ============================================================================

export type SuccessionCategoryCode =
  | 'RETENSI_TALENTA'
  | 'PENGEMBANGAN_TALENTA'
  | 'NON_TALENT_POOL';

export interface AnomalyAndStrategyInsight {
  isSeniorBox1Anomaly: boolean;
  anomalyTitle: string | null;
  anomalyMessage: string | null;
  anomalyChecklist: string[];
  strategyType: SuccessionCategoryCode;
  strategyBadge: string;
  strategyTitle: string;
  strategySummary: string;
  inTalentPool: boolean;
}

export function detectAnomalyAndSuccessionStrategy(params: {
  boxNumber: number;
  kelompokJabatan: KelompokJabatan;
  jenjangFungsional: string;
  scoreX: number;
  scoreY: number;
}): AnomalyAndStrategyInsight {
  const jenjangLower = (params.jenjangFungsional || '').toLowerCase();
  const isSeniorOfficial =
    params.kelompokJabatan === 'JPT' ||
    params.kelompokJabatan === 'Administrator' ||
    params.kelompokJabatan === 'Pengawas' ||
    jenjangLower.includes('utama') ||
    jenjangLower.includes('madya');

  const isSeniorBox1Anomaly = params.boxNumber === 1 && isSeniorOfficial;

  const anomalyChecklist = isSeniorBox1Anomaly
    ? [
        'Verifikasi sinkronisasi predikat SKP Tahunan dari e-Kinerja BKN ke layanan SIASN (sering terbaca kosong/0).',
        'Periksa pencantuman ijazah terakhir, riwayat jabatan struktural/fungsional, dan sertifikat 20–24 JP/tahun di MyASN.',
        'Cek masa berlaku hasil Assessment Center / CACT BKN dan pastikan status hukuman disiplin >5 tahun sudah diperbarui.',
      ]
    : [];

  if (params.boxNumber === 9) {
    return {
      isSeniorBox1Anomaly: false,
      anomalyTitle: null,
      anomalyMessage: null,
      anomalyChecklist: [],
      strategyType: 'RETENSI_TALENTA',
      strategyBadge: 'Boks 9 · Retensi Talenta (Ready to Use)',
      strategyTitle: 'Ready to Use — Siap Penempatan Langsung & Retensi Talenta',
      strategySummary:
        'Masuk Kelompok Rencana Suksesi Utama (Talent Pool). Dapat dipertimbangkan untuk pengangkatan langsung pada jabatan strategis tanpa seleksi terbuka apabila sistem manajemen talenta instansi telah disetujui BKN. Prioritaskan strategi Retensi Talenta (penghargaan, insentif, dan penugasan strategis).',
      inTalentPool: true,
    };
  }

  if (params.boxNumber === 7 || params.boxNumber === 8) {
    const gapFocus =
      params.boxNumber === 7
        ? 'menutup gap kinerja (Sumbu Y menuju >= 80)'
        : 'menutup gap kompetensi & potensi (Sumbu X menuju >= 80)';
    return {
      isSeniorBox1Anomaly: false,
      anomalyTitle: null,
      anomalyMessage: null,
      anomalyChecklist: [],
      strategyType: 'PENGEMBANGAN_TALENTA',
      strategyBadge: `Boks ${params.boxNumber} · Pengembangan Talenta (IDP 70:20:10)`,
      strategyTitle: 'Masuk Talent Pool — Akselerasi Development (IDP 70:20:10)',
      strategySummary: `Masuk Kelompok Rencana Suksesi (Talent Pool). Fokuskan strategi pada Pengembangan Talenta melalui Akselerasi Development (IDP 70:20:10) untuk ${gapFocus} sebelum promosi ke jabatan target.`,
      inTalentPool: true,
    };
  }

  return {
    isSeniorBox1Anomaly,
    anomalyTitle: isSeniorBox1Anomaly
      ? 'Anomali Data SIASN Detected: Diperlukan Konsolidasi Riwayat Jabatan/Sertifikasi.'
      : null,
    anomalyMessage: isSeniorBox1Anomaly
      ? `Terdeteksi anomali pemetaan pada profil ${params.kelompokJabatan}${params.jenjangFungsional ? ` (${params.jenjangFungsional})` : ''} yang berada di Boks 1 (Sumbu Y ${params.scoreY}, Sumbu X ${params.scoreX}). Kondisi ini umumnya menandakan data SKP, asesmen, diklat, atau riwayat jabatan di SIASN belum tersinkronisasi.`
      : null,
    anomalyChecklist,
    strategyType: 'NON_TALENT_POOL',
    strategyBadge: `Boks ${params.boxNumber} · Non-Talent Pool`,
    strategyTitle:
      params.boxNumber <= 3
        ? 'Pembinaan Kinerja & Penguatan Kelengkapan Data'
        : 'Pengembangan & Penyesuaian Menuju Kelompok Rencana Suksesi',
    strategySummary:
      'Belum masuk Kelompok Rencana Suksesi (Boks 7, 8, atau 9). Gunakan simulasi What-If untuk mengidentifikasi tuas pengungkit tercepat menembus ambang minimal 60 atau 80 pada sumbu terkait.',
    inTalentPool: false,
  };
}

// ============================================================================
// 4. EXACT JSON SCHEMA OUTPUT BUILDER (LENTERA SIMATA v2.2.1)
// ============================================================================

export interface SimataV221JsonOutput {
  pegawai: {
    nip: string;
    nama: string;
    jabatan_target: string;
  };
  mode_pemetaan: MappingMode;
  perhitungan_skor: {
    sumbu_y_kinerja: {
      kinerja_utama: {
        predikat_skp: string;
        skor_raw: number;
        kontribusi_poin: number;
      };
      kinerja_penguat: {
        penghargaan_skor: number;
        penugasan_tim_skor: number;
        umpan_balik_360_skor: number;
        kontribusi_poin: number;
      };
      total_skor_sumbu_y: number;
    };
    sumbu_x_potensi_kompetensi: {
      kompetensi: {
        ass_center_skor: number;
        diklat_skor: number;
        pengalaman_skor: number;
        kontribusi_poin: number;
      };
      potensi: {
        skor_cact_raw: number;
        job_fit_persen: number;
        kontribusi_poin: number;
      };
      kualifikasi: {
        pendidikan_formal_skor: number;
        kesesuaian_bidang_ilmu_skor: 100 | 50;
        kontribusi_poin: number;
      };
      integritas: {
        rekam_jejak_disiplin_skor: number;
        kontribusi_poin: number;
      };
      total_skor_sumbu_x: number;
    };
  };
  hasil_matriks: {
    posisi_box: number;
    nama_box: string;
    masuk_talent_pool: boolean;
    rekomendasi_tindak_lanjut: string;
  };
  analisis_skenario_what_if: {
    fakta_ketentuan_sumber: string[];
    implikasi_skenario: string[];
  };
}

/**
 * Skema Data Terstruktur Resmi PRD Lentera SIMATA v2.2.1 (Section 6: LenteraSimataCalculatedPayload)
 */
export interface LenteraSimataCalculatedPayload {
  pegawai_info: {
    nip: string;
    nama: string;
    jabatan_saat_ini: string;
    jabatan_target: string;
  };
  mode_pemetaan: MappingMode;
  kalkulasi_sumbu_y: {
    kinerja_utama_skor: number;
    kinerja_penguat_skor: number;
    total_sumbu_y: number;
  };
  kalkulasi_sumbu_x: {
    kompetensi_skor: number;
    potensi_skor: number;
    kualifikasi_skor: number;
    integritas_skor: number;
    total_sumbu_x: number;
  };
  hasil_matriks_9box: {
    posisi_box: number;
    nama_box: string;
    is_talent_pool: boolean;
    kategori_suksesi: SuccessionCategoryCode;
  };
}

export function getOfficialV221BoxName(boxNumber: number): string {
  const def = NINE_BOX_DEFINITIONS[boxNumber];
  if (!def) return `Boks ${boxNumber}`;
  const xMap: Record<string, string> = {
    Rendah: 'Rendah',
    Menengah: 'Menengah',
    Tinggi: 'Tinggi',
  };
  return `Boks ${boxNumber} (Kinerja ${def.levelY}, Potensi & Kompetensi ${xMap[def.levelX] ?? def.levelX})`;
}

export function getKesesuaianScoreByMode(
  mappingMode: MappingMode,
  rumpunSesuai: boolean,
): 100 | 50 {
  if (mappingMode === 'NILAI_DASAR') return 100;
  return rumpunSesuai ? 100 : 50;
}

export function diklatKegiatanToScore(kegiatanCount: number): number {
  if (!Number.isFinite(kegiatanCount) || kegiatanCount <= 0) return 0;
  return Number(Math.min(100, (kegiatanCount / 9) * 100).toFixed(2));
}

function round2(val: number): number {
  return Number(val.toFixed(2));
}

export function computeSimataV221Evaluation(params: {
  input: AsnSimulationInput;
  supplemental: SupplementalProfile;
  weights?: SimataWeightConfig;
  previousBoxNumber?: number | null;
  previousScoreX?: number | null;
  previousScoreY?: number | null;
}): {
  jsonOutput: SimataV221JsonOutput;
  prdPayload: LenteraSimataCalculatedPayload;
  validityAudit: ValidityAuditResult;
  anomalyAndStrategy: AnomalyAndStrategyInsight;
  digitalSummary: ReturnType<typeof summarizeDigitalLiteracy>;
  riasecSummary: ReturnType<typeof summarizeHollandRiasec>;
  weightsUsed: SimataWeightConfig;
} {
  const weightsUsed =
    params.weights && validateWeightConfig(params.weights).isValid
      ? params.weights
      : DEFAULT_SIMATA_WEIGHTS;

  const s = params.input.snapshot;
  const isEstimated = params.input.assessmentMode === 'estimasi';

  const skpOpt = SKP_OPTIONS.find((o) => o.value === s.skpPredikat) ?? SKP_OPTIONS[1];
  const validityAudit = evaluateFiveYearValidity({
    rawPenghargaanScore: s.penghargaanScore,
    disiplinStatus: s.disiplinStatus,
    validity: params.supplemental.validity,
  });

  // Sumbu Y
  const skpRaw = skpOpt.score;
  const kinerjaUtamaPoin = round2(skpRaw * (weightsUsed.yKinerjaUtama / 100));
  const awardEff = validityAudit.effectivePenghargaanScore;
  const timRaw = clamp100(s.timKerjaScore);
  const fbRaw = clamp100(s.umpanBalik360Score);
  const kinerjaPenguatPoin = round2(
    awardEff * (weightsUsed.yPenghargaan / 100) +
      timRaw * (weightsUsed.yPenugasanTim / 100) +
      fbRaw * (weightsUsed.yUmpanBalik360 / 100),
  );
  const totalY = round2(kinerjaUtamaPoin + kinerjaPenguatPoin);

  // Sumbu X
  const assCenterRaw = isEstimated
    ? rubricAverageToScore(s.rubrikKompetensi)
    : clamp100(s.kompetensiResmi);
  const diklatRaw =
    params.supplemental.diklatKegiatan3Tahun !== null
      ? diklatKegiatanToScore(params.supplemental.diklatKegiatan3Tahun)
      : jpDiklatToScore(s.jpDiklat, params.input.statusAsn);
  const pengalamanRaw = clamp100(s.pengalamanJabatanScore);
  const kompetensiPoin = round2(
    assCenterRaw * (weightsUsed.xKompetensiAsesmen / 100) +
      diklatRaw * (weightsUsed.xPengembanganDiklat / 100) +
      pengalamanRaw * (weightsUsed.xPengalamanJabatan / 100),
  );

  const potensiJobFit = isEstimated
    ? rubricAverageToScore(s.rubrikPotensi)
    : clamp100(s.potensiResmi);
  const skorCactRaw = score100ToPotensiRaw40(potensiJobFit);
  const potensiPoin = round2(potensiJobFit * (weightsUsed.xPotensiCact / 100));

  const pendOpt = PENDIDIKAN_OPTIONS.find((o) => o.value === s.pendidikan) ?? PENDIDIKAN_OPTIONS[2];
  const kesesuaianSkor = getKesesuaianScoreByMode(
    params.supplemental.mappingMode,
    params.supplemental.rumpunSesuai,
  );
  const kualifikasiPoin = round2(
    pendOpt.score * (weightsUsed.xPendidikanFormal / 100) +
      kesesuaianSkor * (weightsUsed.xKesesuaianBidang / 100),
  );

  const integritasRaw = validityAudit.effectiveDisiplinScore;
  const integritasPoin = round2(integritasRaw * (weightsUsed.xIntegritasDisiplin / 100));

  const totalX = round2(kompetensiPoin + potensiPoin + kualifikasiPoin + integritasPoin);
  const boxNumber = mapToNineBox(totalX, totalY);
  const anomalyAndStrategy = detectAnomalyAndSuccessionStrategy({
    boxNumber,
    kelompokJabatan: params.input.kelompokJabatan,
    jenjangFungsional: params.input.jenjangFungsional,
    scoreX: totalX,
    scoreY: totalY,
  });

  // Grounded Fakta Ketentuan Sumber & Implikasi Skenario
  const faktaSumber: string[] = [];
  if (params.supplemental.mappingMode === 'NILAI_DASAR') {
    faktaSumber.push(
      `Mode Nilai Dasar (Baseline Assessment) secara otomatis memberikan nilai Kesesuaian Bidang Ilmu = 100 (Rekomendasi Utama BKN).`,
    );
  } else {
    faktaSumber.push(
      params.supplemental.rumpunSesuai
        ? `Mode Pemetaan Spesifik aktif untuk jabatan target "${params.supplemental.jabatanTarget || 'Jabatan Target'}": bidang ilmu sesuai rumpun sehingga Kesesuaian Bidang Ilmu = 100.`
        : `Mode Pemetaan Spesifik aktif untuk jabatan target "${params.supplemental.jabatanTarget || 'Jabatan Target'}": bidang ilmu tidak serumpun sehingga Kesesuaian Bidang Ilmu turun dari 100 menjadi 50 (mengurangi Sumbu X sebesar ${round2(50 * (weightsUsed.xKesesuaianBidang / 100))} poin).`,
    );
  }

  faktaSumber.push(
    `Kinerja Utama predikat "${skpOpt.label}" (${skpRaw}) berkontribusi ${kinerjaUtamaPoin} poin (bobot ${weightsUsed.yKinerjaUtama}%), ditambah Kinerja Penguat ${kinerjaPenguatPoin} poin sehingga Total Sumbu Y = ${totalY}.`,
  );

  faktaSumber.push(
    `Total Sumbu X = ${totalX} (Kompetensi ${kompetensiPoin} + Potensi ${potensiPoin} + Kualifikasi ${kualifikasiPoin} + Integritas ${integritasPoin}), dengan klasifikasi Sumbu Y = ${classifyScore(totalY)} dan Sumbu X = ${classifyScore(totalX)} -> Boks ${boxNumber}.`,
  );

  if (validityAudit.penghargaan.status === 'expired') {
    faktaSumber.push(`Validasi Masa Berlaku 5 Tahun: ${validityAudit.penghargaan.message}`);
  }
  if (validityAudit.disiplin.status === 'expired') {
    faktaSumber.push(`Validasi Masa Berlaku 5 Tahun: ${validityAudit.disiplin.message}`);
  }

  const implikasi: string[] = [];
  if (
    params.previousBoxNumber !== undefined &&
    params.previousBoxNumber !== null &&
    params.previousBoxNumber !== boxNumber
  ) {
    implikasi.push(
      `Terjadi pergeseran posisi dari Boks ${params.previousBoxNumber} ke Boks ${boxNumber} (Delta Y: ${round2(totalY - (params.previousScoreY ?? totalY))}, Delta X: ${round2(totalX - (params.previousScoreX ?? totalX))}).`,
    );
  }

  if (boxNumber === 9) {
    implikasi.push(
      'Pegawai berada di Boks 9 (Talent Pool — Ready to Use). Dapat dipertimbangkan untuk pengangkatan langsung pada jabatan strategis tanpa seleksi terbuka jika manajemen talenta instansi disetujui BKN, disertai strategi Retensi Talenta.',
    );
  } else if (boxNumber === 7 || boxNumber === 8) {
    const targetGap =
      boxNumber === 7
        ? `memerlukan tambahan ${round2(Math.max(0, 80 - totalY))} poin pada Sumbu Y (misalnya menaikkan predikat SKP ke Sangat Baik)`
        : `memerlukan tambahan ${round2(Math.max(0, 80 - totalX))} poin pada Sumbu X`;
    implikasi.push(
      `Pegawai telah masuk Kelompok Rencana Suksesi (Boks ${boxNumber}) dengan strategi Pengembangan Talenta (Akselerasi Development / IDP 70:20:10). Untuk mencapai Boks 9, pegawai ${targetGap}.`,
    );
  } else if (anomalyAndStrategy.isSeniorBox1Anomaly) {
    implikasi.push(
      'Alert Anomali SIASN aktif: Pejabat Senior berada di Boks 1. Lakukan audit kelengkapan data e-Kinerja dan MyASN/SIASN sebelum penetapan tindak lanjut pembinaan.',
    );
  } else {
    implikasi.push(
      `Pegawai berada di Boks ${boxNumber} (di luar Kelompok Rencana Suksesi). Dibutuhkan dorongan skor menuju ambang >= 80 pada salah satu sumbu (dan >= 60 pada sumbu lainnya) untuk masuk Talent Pool (Boks 7, 8, atau 9).`,
    );
  }

  const jsonOutput: SimataV221JsonOutput = {
    pegawai: {
      nip: params.supplemental.nip.trim() || '-',
      nama: params.input.pegawaiName.trim() || 'ASN (Simulasi)',
      jabatan_target:
        params.supplemental.mappingMode === 'NILAI_DASAR'
          ? 'Umum (Baseline)'
          : params.supplemental.jabatanTarget.trim() || 'Jabatan Target Spesifik',
    },
    mode_pemetaan: params.supplemental.mappingMode,
    perhitungan_skor: {
      sumbu_y_kinerja: {
        kinerja_utama: {
          predikat_skp: skpOpt.label,
          skor_raw: skpRaw,
          kontribusi_poin: kinerjaUtamaPoin,
        },
        kinerja_penguat: {
          penghargaan_skor: awardEff,
          penugasan_tim_skor: timRaw,
          umpan_balik_360_skor: fbRaw,
          kontribusi_poin: kinerjaPenguatPoin,
        },
        total_skor_sumbu_y: totalY,
      },
      sumbu_x_potensi_kompetensi: {
        kompetensi: {
          ass_center_skor: assCenterRaw,
          diklat_skor: diklatRaw,
          pengalaman_skor: pengalamanRaw,
          kontribusi_poin: kompetensiPoin,
        },
        potensi: {
          skor_cact_raw: skorCactRaw,
          job_fit_persen: potensiJobFit,
          kontribusi_poin: potensiPoin,
        },
        kualifikasi: {
          pendidikan_formal_skor: pendOpt.score,
          kesesuaian_bidang_ilmu_skor: kesesuaianSkor,
          kontribusi_poin: kualifikasiPoin,
        },
        integritas: {
          rekam_jejak_disiplin_skor: integritasRaw,
          kontribusi_poin: integritasPoin,
        },
        total_skor_sumbu_x: totalX,
      },
    },
    hasil_matriks: {
      posisi_box: boxNumber,
      nama_box: getOfficialV221BoxName(boxNumber),
      masuk_talent_pool: anomalyAndStrategy.inTalentPool,
      rekomendasi_tindak_lanjut: anomalyAndStrategy.strategySummary,
    },
    analisis_skenario_what_if: {
      fakta_ketentuan_sumber: faktaSumber,
      implikasi_skenario: implikasi,
    },
  };

  const jabatanSaatIni = `${params.input.kelompokJabatan}${
    params.input.jenjangFungsional ? ` (${params.input.jenjangFungsional})` : ''
  }`;

  const prdPayload: LenteraSimataCalculatedPayload = {
    pegawai_info: {
      nip: params.supplemental.nip.trim() || '-',
      nama: params.input.pegawaiName.trim() || 'ASN (Simulasi)',
      jabatan_saat_ini: jabatanSaatIni,
      jabatan_target:
        params.supplemental.mappingMode === 'NILAI_DASAR'
          ? 'Umum (Baseline)'
          : params.supplemental.jabatanTarget.trim() || 'Jabatan Target Spesifik',
    },
    mode_pemetaan: params.supplemental.mappingMode,
    kalkulasi_sumbu_y: {
      kinerja_utama_skor: kinerjaUtamaPoin,
      kinerja_penguat_skor: kinerjaPenguatPoin,
      total_sumbu_y: totalY,
    },
    kalkulasi_sumbu_x: {
      kompetensi_skor: kompetensiPoin,
      potensi_skor: potensiPoin,
      kualifikasi_skor: kualifikasiPoin,
      integritas_skor: integritasPoin,
      total_sumbu_x: totalX,
    },
    hasil_matriks_9box: {
      posisi_box: boxNumber,
      nama_box: getOfficialV221BoxName(boxNumber),
      is_talent_pool: anomalyAndStrategy.inTalentPool,
      kategori_suksesi: anomalyAndStrategy.strategyType,
    },
  };

  return {
    jsonOutput,
    prdPayload,
    validityAudit,
    anomalyAndStrategy,
    digitalSummary: summarizeDigitalLiteracy(params.supplemental.digitalLiteracy),
    riasecSummary: summarizeHollandRiasec(params.supplemental.riasec),
    weightsUsed,
  };
}

// ============================================================================
// 5. BUILT-IN TEST CASES (SESUAI SPESIFIKASI LENTERA SIMATA v2.2.1)
// ============================================================================

export interface V221TestCasePreset {
  id: 'kasus_1_baseline' | 'kasus_2_whatif_skp' | 'kasus_3_spesifik_arsiparis';
  badge: string;
  title: string;
  description: string;
  sampleQuestion: string;
  input: AsnSimulationInput;
  supplemental: SupplementalProfile;
}

function buildBudiBaseInput(skpPredikat: SkpPredikat, label: string): AsnSimulationInput {
  return {
    label,
    pegawaiName: 'Budi Santoso',
    statusAsn: 'PNS',
    kelompokJabatan: 'Fungsional',
    jenjangFungsional: 'Ahli Muda',
    tipeInstansi: 'Daerah',
    assessmentMode: 'resmi',
    snapshot: {
      skpPredikat,
      penghargaanScore: 25, // Instansional / Lokal = 25
      timKerjaScore: 75, // Ketua Tim = 75
      umpanBalik360Score: 80, // Umpan Balik 360 = 80
      kompetensiResmi: 80, // Ass Center = 80
      potensiResmi: 80, // CACT 32/40 = 80%
      rubrikKompetensi: [4, 4, 4, 4],
      rubrikPotensi: [4, 4, 4, 4],
      jpDiklat: 30,
      pengalamanJabatanScore: 80, // Pengalaman = 80
      pendidikan: 'd4_s1', // S1 = 80
      kesesuaianBidang: 'sangat_sesuai',
      disiplinStatus: 'bersih', // Tidak Pernah = 100
    },
  };
}

export const V221_TEST_CASES: V221TestCasePreset[] = [
  {
    id: 'kasus_1_baseline',
    badge: 'Kasus Uji 1 · Baseline',
    title: 'Evaluasi Baseline Budi Santoso (Mode Nilai Dasar)',
    description:
      'S1 Pendidikan, SKP Baik (80), Penghargaan Lokal (25), Ketua Tim (75), 360° (80), Ass Center (80), Diklat 9 Kegiatan (100), Pengalaman (80), CACT 32/40 (80%), Disiplin Bersih (100) -> Boks 7.',
    sampleQuestion:
      'Jelaskan posisi 9-Box Budi Santoso saat ini pada Mode Nilai Dasar dan apa syarat tercepat untuk naik ke Boks 9?',
    input: buildBudiBaseInput('baik', 'Kasus Uji 1: Baseline Budi Santoso'),
    supplemental: {
      ...DEFAULT_SUPPLEMENTAL_PROFILE,
      nip: '198801012015011001',
      jabatanTarget: 'Umum (Baseline)',
      mappingMode: 'NILAI_DASAR',
      rumpunSesuai: true,
      diklatKegiatan3Tahun: 9,
      validity: { evaluationYear: 2026, penghargaanYear: 2025, disiplinYear: null },
    },
  },
  {
    id: 'kasus_2_whatif_skp',
    badge: 'Kasus Uji 2 · What-If SKP',
    title: 'What-If: Kenaikan Predikat SKP Baik -> Sangat Baik',
    description:
      'Menguji dampak kenaikan SKP dari Baik (48 poin) ke Sangat Baik (60 poin) terhadap pergeseran Budi Santoso dari Boks 7 langsung ke Boks 9.',
    sampleQuestion:
      'Bagaimana jika predikat SKP Budi Santoso naik dari Baik menjadi Sangat Baik? Uraikan fakta ketentuan sumber dan implikasi pergeseran boksnya.',
    input: buildBudiBaseInput('sangat_baik', 'Kasus Uji 2: What-If SKP Sangat Baik'),
    supplemental: {
      ...DEFAULT_SUPPLEMENTAL_PROFILE,
      nip: '198801012015011001',
      jabatanTarget: 'Umum (Baseline)',
      mappingMode: 'NILAI_DASAR',
      rumpunSesuai: true,
      diklatKegiatan3Tahun: 9,
      validity: { evaluationYear: 2026, penghargaanYear: 2025, disiplinYear: null },
    },
  },
  {
    id: 'kasus_3_spesifik_arsiparis',
    badge: 'Kasus Uji 3 · Pemetaan Spesifik',
    title: 'What-If: Filter Rumpun Target Arsiparis Ahli Muda',
    description:
      'Budi Santoso (S1 Pendidikan, Boks 9) difilter pada Mode Pemetaan Spesifik untuk jabatan target Arsiparis Ahli Muda (tidak serumpun -> Kesesuaian turun 100 ke 50, Sumbu X 87 -> 82, tetap Boks 9).',
    sampleQuestion:
      'Bagaimana jika Budi Santoso (S1 Pendidikan) dipetakan secara spesifik pada jabatan target Arsiparis Ahli Muda yang bidang ilmunya tidak serumpun?',
    input: buildBudiBaseInput('sangat_baik', 'Kasus Uji 3: Pemetaan Spesifik Arsiparis'),
    supplemental: {
      ...DEFAULT_SUPPLEMENTAL_PROFILE,
      nip: '198801012015011001',
      jabatanTarget: 'Arsiparis Ahli Muda',
      mappingMode: 'PEMETAAN_SPESIFIK',
      rumpunSesuai: false,
      diklatKegiatan3Tahun: 9,
      validity: { evaluationYear: 2026, penghargaanYear: 2025, disiplinYear: null },
    },
  },
];
