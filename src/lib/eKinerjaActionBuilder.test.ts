import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SIMULATION_INPUT, type KelompokJabatan } from './simataEngine';
import {
  applyAuditToRhkDraft,
  auditRhkDraft,
  buildEKinerjaOperationalPlan,
  buildStandardEvidenceFileName,
  calculateRealizationDeviation,
  formatFullEKinerjaPlanText,
  summarizeValidEvidenceForCutoff,
  type EvidenceIndexItem,
  type RhkDraftItem,
} from './eKinerjaActionBuilder';

test('buildEKinerjaOperationalPlan activates dynamic levers, RHK, evidence, and dialog prompts when Sumbu Y levers increase', () => {
  const baseline = DEFAULT_SIMULATION_INPUT.snapshot;
  const target = {
    ...baseline,
    skpPredikat: 'sangat_baik' as const,
    timKerjaScore: 85,
    penghargaanScore: 85,
    umpanBalik360Score: 90,
  };

  const plan = buildEKinerjaOperationalPlan({
    jobGroup: 'Fungsional',
    jenjangFungsional: 'Analis SDM Aparatur Ahli Muda',
    baselineSnapshot: baseline,
    targetSnapshot: target,
    whatIfEnabled: true,
  });

  assert.equal(plan.activePerformanceLevers.length, 4);
  const leverIds = plan.activePerformanceLevers.map((l) => l.id);
  assert.deepEqual(leverIds, ['skp', 'tim_kerja', 'penghargaan_inovasi', 'umpan_balik_360']);

  // RHK templates should include Utama + Tambahan Tim + Tambahan Inovasi
  assert.equal(plan.rhkTemplates.length, 3);
  assert.ok(plan.rhkTemplates.every((t) => t.copyableText.includes('Rencana Hasil Kerja:')));
  assert.ok(plan.rhkTemplates.every((t) => t.standardBaikCriteria.length > 10));
  assert.ok(plan.rhkTemplates.every((t) => t.exceedingSangatBaikCriteria.length > 10));

  // Evidence checklist covers all active Y levers
  assert.ok(plan.evidenceChecklist.length >= 4);
  assert.ok(plan.evidenceChecklist.some((ev) => ev.id === 'ev_sk_tim'));
  assert.ok(plan.evidenceChecklist.some((ev) => ev.id === 'ev_penghargaan'));
  assert.ok(plan.evidenceChecklist.some((ev) => ev.id === 'ev_berakhlak'));

  // Dialog prompts populated for both phases
  assert.ok(plan.dialogKinerjaPrompts.awalPeriode.length >= 3);
  assert.ok(plan.dialogKinerjaPrompts.evaluasiPeriodik.length >= 3);

  const plainText = formatFullEKinerjaPlanText(plan);
  assert.ok(plainText.includes('PANDUAN OPERASIONAL E-KINERJA BKN'));
  assert.ok(plainText.includes('PermenPANRB No. 6/2022'));
});

test('buildEKinerjaOperationalPlan adapts RHK wording across all 5 ASN job groups', () => {
  const groups: KelompokJabatan[] = ['JPT', 'Administrator', 'Pengawas', 'Fungsional', 'Pelaksana'];
  const statements = new Set<string>();

  for (const group of groups) {
    const plan = buildEKinerjaOperationalPlan({
      jobGroup: group,
      baselineSnapshot: DEFAULT_SIMULATION_INPUT.snapshot,
      targetSnapshot: DEFAULT_SIMULATION_INPUT.snapshot,
      whatIfEnabled: false,
    });
    assert.equal(plan.activePerformanceLevers.length, 0);
    assert.ok(plan.rhkTemplates.length >= 1);
    statements.add(plan.rhkTemplates[0].rhkStatement);
  }

  assert.equal(statements.size, 5);
});

// ============================================================================
// BAGIAN 7.2 BARIS 1 — LOGIKA AUDIT RHK
// ============================================================================

test('auditRhkDraft detects leading activity verb ("Mengumpulkan log layanan") and suggests validated outcome wording', () => {
  const result = auditRhkDraft({
    outcomeStatement: 'Mengumpulkan log layanan',
    indicator: 'Jumlah laporan log layanan bulanan',
    unitMeasure: 'dokumen',
    targetValue: 3,
    aggregationRule: 'sum',
    definitionOfDone: 'Laporan berstatus final tervalidasi Pejabat Penilai sebelum batas pengisian.',
  });

  assert.equal(result.auditPassed, false);
  assert.equal(result.hasActivityVerb, true);
  assert.equal(result.detectedActivityVerb, 'Mengumpulkan');
  assert.equal(result.checks.outcomeResultOriented, false);
  assert.ok(result.suggestedOutcomeStatement);
  assert.match(result.suggestedOutcomeStatement, /^Tersedianya log layanan.*tervalidasi$/i);
  assert.ok(
    result.auditWarnings.some((w) => w.includes('kata kerja aktivitas') && w.includes('Mengumpulkan')),
  );
});

test('auditRhkDraft flags incomplete unitMeasure, invalid target, and weak Definition of Done, and passes compliant RHK drafts', () => {
  const incomplete = auditRhkDraft({
    outcomeStatement: 'Tersedianya laporan layanan bulanan tervalidasi',
    indicator: 'Jumlah laporan layanan bulanan',
    unitMeasure: '',
    targetValue: 0,
    aggregationRule: 'sum',
    definitionOfDone: 'Sudah dikerjakan pegawai.',
  });

  assert.equal(incomplete.auditPassed, false);
  assert.equal(incomplete.checks.outcomeResultOriented, true);
  assert.equal(incomplete.checks.indicatorAndTargetComplete, false);
  assert.equal(incomplete.checks.unitAndAggregationValid, false);
  assert.equal(incomplete.checks.definitionOfDoneComplete, false);
  assert.ok(incomplete.auditWarnings.length >= 3);

  const validDraft: RhkDraftItem = {
    rhkCode: 'RHK-01',
    category: 'Utama',
    unitObjectiveRef: 'Perjanjian Kinerja Bidang Layanan 2026 (Versi Disahkan)',
    individualContribution: 'Menyusun dan memvalidasi laporan log layanan bulanan unit',
    resultConsumers: 'Kepala Bidang & Pejabat Penilai',
    outcomeStatement: 'Tersedianya laporan log layanan bulanan tervalidasi',
    indicator: 'Jumlah laporan log layanan bulanan tervalidasi tepat waktu',
    unitMeasure: 'dokumen',
    targetValue: 3,
    aggregationRule: 'sum',
    definitionOfDone: 'Laporan berstatus final dan tervalidasi Pejabat Penilai sebelum batas pengisian.',
    expectedBehaviorNote: 'Responsif mengklarifikasi selisih data dengan pemilik data sebelum tanggal 25.',
    auditPassed: false,
    auditWarnings: ['placeholder'],
  };

  const audited = applyAuditToRhkDraft(validDraft);
  assert.equal(audited.auditPassed, true);
  assert.deepEqual(audited.auditWarnings, []);
});

// ============================================================================
// BAGIAN 7.2 BARIS 2 — PENAMAAN BUKTI TERSTANDAR & ANTI-DUPLIKASI TUTUP DATA
// ============================================================================

test('buildStandardEvidenceFileName produces consistent YYYY-MM_KODE-RHK_Nama-Dokumen_vXX pattern', () => {
  const fileName = buildStandardEvidenceFileName({
    periodYearMonth: '2026-04-30',
    rhkCode: 'rhk 01',
    documentTitle: 'Laporan Layanan Bulanan (Triwulan 1)',
    version: 2,
  });
  assert.equal(fileName, '2026-04_RHK-01_Laporan-Layanan-Bulanan-Triwulan-1_v02');

  const withExt = buildStandardEvidenceFileName({
    periodYearMonth: '2026-04',
    rhkCode: 'RHK-02',
    documentTitle: 'Rekap_Tindak_Lanjut',
    version: 'v1',
    extension: '.PDF',
  });
  assert.equal(withExt, '2026-04_RHK-02_Rekap-Tindak-Lanjut_v01.pdf');
});

test('summarizeValidEvidenceForCutoff counts only 2 valid documents (BD-01 and BD-02) and excludes draf/revisi/duplicates', () => {
  const baseItem = {
    rhkCode: 'RHK-01',
    periodLabel: 'Triwulanan 1',
    accessOwner: 'Analis SDM',
    linkTestedByReviewer: true,
    sensitiveDataMasked: true,
    countedForRealization: true,
  };

  // Skenario eksplisit Bagian 7.2: BD-01a (v01/draf), BD-01 (v02/tervalidasi),
  // BD-02 (v02/tervalidasi), BD-03 (v01/draf)
  const cutoffDataset: EvidenceIndexItem[] = [
    {
      ...baseItem,
      evidenceCode: 'BD-01a',
      standardizedFileName: '2026-01_RHK-01_Laporan-Layanan-Januari_v01',
      version: 'v01',
      status: 'draf',
      repositoryUrl: 'https://drive.instansi.go.id/file/bd-01a',
    },
    {
      ...baseItem,
      evidenceCode: 'BD-01',
      standardizedFileName: '2026-01_RHK-01_Laporan-Layanan-Januari_v02',
      version: 'v02',
      status: 'tervalidasi',
      repositoryUrl: 'https://drive.instansi.go.id/file/bd-01',
    },
    {
      ...baseItem,
      evidenceCode: 'BD-02',
      standardizedFileName: '2026-02_RHK-01_Laporan-Layanan-Februari_v02',
      version: 'v02',
      status: 'tervalidasi',
      repositoryUrl: 'https://drive.instansi.go.id/file/bd-02',
    },
    {
      ...baseItem,
      evidenceCode: 'BD-03',
      standardizedFileName: '2026-03_RHK-01_Laporan-Layanan-Maret_v01',
      version: 'v01',
      status: 'draf',
      repositoryUrl: 'https://drive.instansi.go.id/file/bd-03',
    },
  ];

  const summary = summarizeValidEvidenceForCutoff(cutoffDataset, 'RHK-01');
  assert.equal(summary.validCount, 2);
  assert.deepEqual(summary.validCodes, ['BD-01', 'BD-02']);
  assert.equal(summary.excludedDraftOrRevisionItems.length, 2);
  assert.deepEqual(
    summary.excludedDraftOrRevisionItems.map((i) => i.evidenceCode),
    ['BD-01a', 'BD-03'],
  );

  // Skenario tambahan: pencegahan hitung ganda saat dua versi sama-sama berstatus final/tervalidasi,
  // pengabaian status revisi, dan pemisahan bukti pasca-cutoff
  const extendedDataset: EvidenceIndexItem[] = [
    ...cutoffDataset,
    {
      ...baseItem,
      evidenceCode: 'BD-01b',
      standardizedFileName: '2026-01_RHK-01_Laporan-Layanan-Januari_v01',
      version: 'v01',
      status: 'final',
      repositoryUrl: 'https://drive.instansi.go.id/file/bd-01b',
    },
    {
      ...baseItem,
      evidenceCode: 'BD-04',
      standardizedFileName: '2026-03_RHK-01_Laporan-Layanan-Maret_v02',
      version: 'v02',
      status: 'revisi',
      repositoryUrl: 'https://drive.instansi.go.id/file/bd-04',
    },
    {
      ...baseItem,
      evidenceCode: 'BD-05',
      standardizedFileName: '2026-03_RHK-01_Laporan-Susulan_v01',
      version: 'v01',
      status: 'tervalidasi',
      repositoryUrl: 'https://drive.instansi.go.id/file/bd-05',
      postCutoffNote: 'Disahkan 2 hari setelah Batas Pengisian periode Triwulanan 1.',
    },
  ];

  const extendedSummary = summarizeValidEvidenceForCutoff(extendedDataset, 'RHK-01');
  assert.equal(extendedSummary.validCount, 2);
  assert.deepEqual(extendedSummary.validCodes, ['BD-01', 'BD-02']);
  assert.equal(extendedSummary.duplicateExcludedItems.length, 1);
  assert.equal(extendedSummary.duplicateExcludedItems[0].evidenceCode, 'BD-01b');
  assert.equal(extendedSummary.excludedDraftOrRevisionItems.length, 3);
  assert.equal(extendedSummary.postCutoffItems.length, 1);
  assert.equal(extendedSummary.postCutoffItems[0].evidenceCode, 'BD-05');
});

// ============================================================================
// BAGIAN 7.2 BARIS 3 — KALKULATOR REALISASI & DEVIASI
// ============================================================================

test('calculateRealizationDeviation computes ratio %, absolute deviation, percentage points, and distinguishes zero vs unverified', () => {
  // Skenario 1 (Bagian 7.2): Target 3 dokumen, realisasi sah 2 dokumen -> 66.7% dan -1 dokumen
  const docResult = calculateRealizationDeviation({
    targetValue: 3,
    realizedValueAtCutoff: 2,
    unitMeasure: 'dokumen',
  });
  assert.equal(docResult.achievementRatioPercent, 66.7);
  assert.equal(docResult.formattedRatio, '66.7%');
  assert.equal(docResult.absoluteDeviation, -1);
  assert.equal(docResult.deviationUnit, 'dokumen');
  assert.equal(docResult.isPercentagePoint, false);
  assert.equal(docResult.formattedDeviation, '-1 dokumen');
  assert.equal(docResult.verificationState, 'terverifikasi_sah');

  // Skenario 2 (Bagian 7.2): Target 95%, capaian 92% -> -3 poin persentase
  const pctResult = calculateRealizationDeviation({
    targetValue: 95,
    realizedValueAtCutoff: 92,
    unitMeasure: '%',
  });
  assert.equal(pctResult.isPercentagePoint, true);
  assert.equal(pctResult.absoluteDeviation, -3);
  assert.equal(pctResult.deviationUnit, 'poin persentase');
  assert.equal(pctResult.formattedDeviation, '-3 poin persentase');
  assert.equal(pctResult.achievementRatioPercent, 96.8);
  assert.equal(pctResult.verificationState, 'terverifikasi_sah');

  // Skenario 3 (Bagian 4.1): Pembedaan eksplisit nilai 0 sah vs belum diverifikasi
  const zeroResult = calculateRealizationDeviation({
    targetValue: 3,
    realizedValueAtCutoff: 0,
    unitMeasure: 'dokumen',
    isVerified: true,
  });
  assert.equal(zeroResult.verificationState, 'nol_memenuhi_syarat');
  assert.equal(zeroResult.achievementRatioPercent, 0);
  assert.equal(zeroResult.absoluteDeviation, -3);
  assert.equal(zeroResult.formattedDeviation, '-3 dokumen');

  const unverifiedResult = calculateRealizationDeviation({
    targetValue: 3,
    realizedValueAtCutoff: null,
    unitMeasure: 'dokumen',
  });
  assert.equal(unverifiedResult.verificationState, 'belum_diverifikasi');
  assert.equal(unverifiedResult.formattedRatio, 'Belum diverifikasi');
  assert.equal(unverifiedResult.formattedDeviation, 'Belum diverifikasi');
});

// ============================================================================
// TAHAP 2 — SIKLUS PERIODE (SE BKN 18/2024) & SINKRONISASI SUMBU Y 9-BOX
// ============================================================================

test('buildEkinerjaPeriodConfig and getCutoffCountdown support Bulanan 1-14, Triwulanan 1-4, and Tahunan', async () => {
  const { buildEkinerjaPeriodConfig, getCutoffCountdown } = await import('./eKinerjaActionBuilder');

  const bulanan14 = buildEkinerjaPeriodConfig({
    periodType: 'Periodik',
    periodicMode: 'Bulanan',
    periodicNumber: 14,
    year: 2026,
  });
  assert.equal(bulanan14.periodName, 'Bulanan 14');
  assert.equal(bulanan14.periodicNumber, 14);

  const triwulan2 = buildEkinerjaPeriodConfig({
    periodType: 'Periodik',
    periodicMode: 'Triwulanan',
    periodicNumber: 2,
    year: 2026,
  });
  assert.equal(triwulan2.periodName, 'Triwulanan 2');
  assert.equal(triwulan2.startDate, '2026-04-01');
  assert.equal(triwulan2.endDate, '2026-06-30');
  assert.equal(triwulan2.cutoffDate, '2026-07-10');

  const tahunan = buildEkinerjaPeriodConfig({
    periodType: 'Tahunan',
    year: 2026,
  });
  assert.equal(tahunan.periodName, 'Tahunan 2026');
  assert.equal(tahunan.startDate, '2026-01-01');
  assert.equal(tahunan.endDate, '2026-12-31');

  const countdownAman = getCutoffCountdown('2026-07-10', new Date('2026-06-25T00:00:00Z'));
  assert.equal(countdownAman.status, 'aman');
  assert.equal(countdownAman.daysRemaining, 15);

  const countdownMendekati = getCutoffCountdown('2026-07-10', new Date('2026-07-06T00:00:00Z'));
  assert.equal(countdownMendekati.status, 'mendekati');
  assert.equal(countdownMendekati.daysRemaining, 4);
});

test('officialPredicateToSkpPredikat syncs Post-Action predicate directly into simataEngine Sumbu Y (60%) and shifts 9-Box position', async () => {
  const { officialPredicateToSkpPredikat, createInitialEkinerjaWorkspace } = await import(
    './eKinerjaActionBuilder'
  );
  const { calculateTalentMapping } = await import('./simataEngine');

  const baselineResult = calculateTalentMapping(DEFAULT_SIMULATION_INPUT, ['skp_ekinerja']);
  const mappedSkp = officialPredicateToSkpPredikat('Sangat Baik');
  assert.equal(mappedSkp, 'sangat_baik');

  const syncedInput = {
    ...DEFAULT_SIMULATION_INPUT,
    snapshot: {
      ...DEFAULT_SIMULATION_INPUT.snapshot,
      skpPredikat: mappedSkp,
    },
  };
  const syncedResult = calculateTalentMapping(syncedInput, ['skp_ekinerja']);

  // Kenaikan dari Baik (80) ke Sangat Baik (100) dengan bobot 60% = +12 poin Sumbu Y
  assert.equal(Math.round((syncedResult.scoreY - baselineResult.scoreY) * 10) / 10, 12);
  assert.ok(syncedResult.boxNumber >= baselineResult.boxNumber);

  // Verifikasi workspace awal teraudit bersih
  const plan = buildEKinerjaOperationalPlan({
    jobGroup: 'Fungsional',
    baselineSnapshot: DEFAULT_SIMULATION_INPUT.snapshot,
    targetSnapshot: syncedInput.snapshot,
    whatIfEnabled: true,
  });
  const ws = createInitialEkinerjaWorkspace(plan, 2026);
  assert.equal(ws.roleGroup, 'Fungsional');
  assert.ok(ws.rhkList.length >= 1);
  assert.equal(ws.rhkList[0].auditPassed, true);
  assert.equal(summarizeValidEvidenceForCutoff(ws.evidenceIndex, 'RHK-01').validCount, 2);
});

// ============================================================================
// TAHAP 3 — ISOLASI DRAF LOKAL PER UID & RINGKASAN EKINERJA FIRESTORE
// ============================================================================

test('getEkinerjaDraftStorageKey isolates drafts per UID and parseEkinerjaWorkspaceDraft safely restores or resets state', async () => {
  const {
    createInitialEkinerjaWorkspace,
    getEkinerjaDraftStorageKey,
    parseEkinerjaWorkspaceDraft,
  } = await import('./eKinerjaActionBuilder');

  const keyA = getEkinerjaDraftStorageKey('uid_asn_alpha');
  const keyB = getEkinerjaDraftStorageKey('uid_asn_beta');
  assert.equal(keyA, 'lentera_simata_ekinerja_v2_uid_asn_alpha');
  assert.equal(keyB, 'lentera_simata_ekinerja_v2_uid_asn_beta');
  assert.notEqual(keyA, keyB);

  const plan = buildEKinerjaOperationalPlan({
    jobGroup: 'Pelaksana',
    baselineSnapshot: DEFAULT_SIMULATION_INPUT.snapshot,
    targetSnapshot: DEFAULT_SIMULATION_INPUT.snapshot,
    whatIfEnabled: false,
  });

  // Simulasi penyimpanan terisolasi pada storage tiruan
  const store = new Map<string, string>();
  const wsA = createInitialEkinerjaWorkspace(plan, 2026);
  wsA.readiness.sourceDocTitle = 'PK Rahasia Akun Alpha';
  store.set(keyA, JSON.stringify(wsA));

  // Akun B tidak boleh membaca draf milik Akun A
  const loadedForB = parseEkinerjaWorkspaceDraft(store.get(keyB), plan);
  assert.notEqual(loadedForB.readiness.sourceDocTitle, 'PK Rahasia Akun Alpha');

  // Akun A berhasil memulihkan draf miliknya sendiri
  const loadedForA = parseEkinerjaWorkspaceDraft(store.get(keyA), plan);
  assert.equal(loadedForA.readiness.sourceDocTitle, 'PK Rahasia Akun Alpha');

  // JSON rusak jatuh kembali ke default tanpa crash
  const corrupted = parseEkinerjaWorkspaceDraft('{bad-json', plan);
  assert.equal(corrupted.roleGroup, 'Pelaksana');
});

test('buildSavedEkinerjaSummary produces compact bounded Firestore summary without daily logs', async () => {
  const { buildSavedEkinerjaSummary, createInitialEkinerjaWorkspace } = await import(
    './eKinerjaActionBuilder'
  );

  const plan = buildEKinerjaOperationalPlan({
    jobGroup: 'Fungsional',
    baselineSnapshot: DEFAULT_SIMULATION_INPUT.snapshot,
    targetSnapshot: DEFAULT_SIMULATION_INPUT.snapshot,
    whatIfEnabled: false,
  });

  const ws = createInitialEkinerjaWorkspace(plan, 2026);
  ws.postEvaluations[0].myAsnSynced = true;
  ws.postEvaluations[0].jfCreditConverted = true;
  ws.postEvaluations[0].tppVerified = false;

  const summary = buildSavedEkinerjaSummary(ws);

  assert.equal(Object.keys(summary).length, 11);
  assert.equal(summary.periodType, 'Periodik');
  assert.equal(summary.year, 2026);
  assert.match(summary.cutoffDate, /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/);
  assert.equal(summary.totalRhkCount, ws.rhkList.length);
  assert.equal(summary.auditedRhkCount, ws.rhkList.length);
  assert.equal(summary.realizationRatioPercent, 66.7);
  assert.deepEqual(summary.validEvidenceCodes, ['BD-01', 'BD-02']);
  assert.equal(summary.myAsnSynced, true);
  assert.equal(summary.jfCreditConverted, true);
  assert.equal(summary.tppVerified, false);
  // Pastikan tidak membawa field dailyLogs atau payload besar
  assert.equal('dailyLogs' in summary, false);
});

test('evaluateObjectionSubmissionLimit enforces max 1 objection submission per PerBKN No. 2 Tahun 2026 Pasal 12 (PRD F-06)', async () => {
  const {
    MAX_OBJECTION_SUBMISSIONS_PER_BKN_2_2026,
    OBJECTION_LIMIT_LOCK_MESSAGE,
    evaluateObjectionSubmissionLimit,
  } = await import('./eKinerjaActionBuilder');

  assert.equal(MAX_OBJECTION_SUBMISSIONS_PER_BKN_2_2026, 1);

  const initial = evaluateObjectionSubmissionLimit(0);
  assert.equal(initial.isLocked, false);
  assert.equal(initial.count, 0);
  assert.equal(initial.remainingAttempts, 1);
  assert.equal(initial.lockMessage, null);

  const afterOne = evaluateObjectionSubmissionLimit(1);
  assert.equal(afterOne.isLocked, true);
  assert.equal(afterOne.count, 1);
  assert.equal(afterOne.remainingAttempts, 0);
  assert.equal(
    afterOne.lockMessage,
    'Sanggahan evaluasi kinerja hanya dapat diajukan 1 kali (PerBKN No. 2 Tahun 2026 Pasal 12).',
  );
  assert.equal(afterOne.lockMessage, OBJECTION_LIMIT_LOCK_MESSAGE);

  const afterMany = evaluateObjectionSubmissionLimit(3);
  assert.equal(afterMany.isLocked, true);
  assert.equal(afterMany.remainingAttempts, 0);
});



