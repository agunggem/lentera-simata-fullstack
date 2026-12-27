import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SIMATA_WEIGHTS,
  DEFAULT_SUPPLEMENTAL_PROFILE,
  V221_TEST_CASES,
  computeSimataV221Evaluation,
  detectAnomalyAndSuccessionStrategy,
  evaluateFiveYearValidity,
  normalizeDigitalLiteracyScore,
  summarizeDigitalLiteracy,
  summarizeHollandRiasec,
  validateWeightConfig,
} from './talentAnalyticsV221';

test('Test Case 1 (Baseline Nilai Dasar): Budi Santoso lands in Box 7 with exact Sumbu X = 87 and valid PRD Section 6 payload', () => {
  const tc1 = V221_TEST_CASES[0];
  const res = computeSimataV221Evaluation({
    input: tc1.input,
    supplemental: tc1.supplemental,
  });

  const j = res.jsonOutput;
  assert.equal(j.pegawai.nip, '198801012015011001');
  assert.equal(j.pegawai.nama, 'Budi Santoso');
  assert.equal(j.mode_pemetaan, 'NILAI_DASAR');
  assert.equal(j.perhitungan_skor.sumbu_y_kinerja.kinerja_utama.kontribusi_poin, 48);
  assert.equal(j.perhitungan_skor.sumbu_y_kinerja.kinerja_penguat.kontribusi_poin, 23);
  assert.equal(j.perhitungan_skor.sumbu_y_kinerja.total_skor_sumbu_y, 71);
  assert.equal(j.perhitungan_skor.sumbu_x_potensi_kompetensi.kompetensi.kontribusi_poin, 34);
  assert.equal(j.perhitungan_skor.sumbu_x_potensi_kompetensi.potensi.skor_cact_raw, 32);
  assert.equal(j.perhitungan_skor.sumbu_x_potensi_kompetensi.potensi.kontribusi_poin, 20);
  assert.equal(j.perhitungan_skor.sumbu_x_potensi_kompetensi.kualifikasi.kesesuaian_bidang_ilmu_skor, 100);
  assert.equal(j.perhitungan_skor.sumbu_x_potensi_kompetensi.kualifikasi.kontribusi_poin, 18);
  assert.equal(j.perhitungan_skor.sumbu_x_potensi_kompetensi.integritas.kontribusi_poin, 15);
  assert.equal(j.perhitungan_skor.sumbu_x_potensi_kompetensi.total_skor_sumbu_x, 87);
  assert.equal(j.hasil_matriks.posisi_box, 7);
  assert.equal(j.hasil_matriks.masuk_talent_pool, true);
  assert.equal(res.anomalyAndStrategy.strategyType, 'PENGEMBANGAN_TALENTA');

  // PRD Section 6 LenteraSimataCalculatedPayload schema verification
  assert.equal(res.prdPayload.pegawai_info.nip, '198801012015011001');
  assert.equal(res.prdPayload.pegawai_info.nama, 'Budi Santoso');
  assert.equal(res.prdPayload.mode_pemetaan, 'NILAI_DASAR');
  assert.equal(res.prdPayload.kalkulasi_sumbu_y.total_sumbu_y, 71);
  assert.equal(res.prdPayload.kalkulasi_sumbu_x.total_sumbu_x, 87);
  assert.equal(res.prdPayload.hasil_matriks_9box.posisi_box, 7);
  assert.equal(res.prdPayload.hasil_matriks_9box.is_talent_pool, true);
  assert.equal(res.prdPayload.hasil_matriks_9box.kategori_suksesi, 'PENGEMBANGAN_TALENTA');
});

test('Test Case 2 (What-If SKP Sangat Baik): Budi Santoso shifts from Box 7 to Box 9 with Retensi Talenta', () => {
  const tc2 = V221_TEST_CASES[1];
  const res = computeSimataV221Evaluation({
    input: tc2.input,
    supplemental: tc2.supplemental,
    previousBoxNumber: 7,
    previousScoreX: 87,
    previousScoreY: 71,
  });

  const j = res.jsonOutput;
  assert.equal(j.perhitungan_skor.sumbu_y_kinerja.kinerja_utama.kontribusi_poin, 60);
  assert.equal(j.perhitungan_skor.sumbu_y_kinerja.total_skor_sumbu_y, 83);
  assert.equal(j.perhitungan_skor.sumbu_x_potensi_kompetensi.total_skor_sumbu_x, 87);
  assert.equal(j.hasil_matriks.posisi_box, 9);
  assert.equal(j.hasil_matriks.masuk_talent_pool, true);
  assert.equal(res.anomalyAndStrategy.strategyType, 'RETENSI_TALENTA');
  assert.equal(res.prdPayload.hasil_matriks_9box.kategori_suksesi, 'RETENSI_TALENTA');
  assert.ok(j.analisis_skenario_what_if.implikasi_skenario.some((line) => line.includes('Boks 7 ke Boks 9')));
});

test('Test Case 3 (Pemetaan Spesifik Arsiparis): Kesesuaian drops 100 -> 50, Sumbu X drops 87 -> 82, stays Box 9', () => {
  const tc3 = V221_TEST_CASES[2];
  const res = computeSimataV221Evaluation({
    input: tc3.input,
    supplemental: tc3.supplemental,
  });

  const j = res.jsonOutput;
  assert.equal(j.mode_pemetaan, 'PEMETAAN_SPESIFIK');
  assert.equal(j.pegawai.jabatan_target, 'Arsiparis Ahli Muda');
  assert.equal(j.perhitungan_skor.sumbu_x_potensi_kompetensi.kualifikasi.kesesuaian_bidang_ilmu_skor, 50);
  assert.equal(j.perhitungan_skor.sumbu_x_potensi_kompetensi.kualifikasi.kontribusi_poin, 13);
  assert.equal(j.perhitungan_skor.sumbu_x_potensi_kompetensi.total_skor_sumbu_x, 82);
  assert.equal(j.hasil_matriks.posisi_box, 9);
  assert.equal(j.hasil_matriks.masuk_talent_pool, true);
  assert.equal(res.prdPayload.mode_pemetaan, 'PEMETAAN_SPESIFIK');
});

test('validateWeightConfig enforces exact 100% per axis invariant', () => {
  const ok = validateWeightConfig(DEFAULT_SIMATA_WEIGHTS);
  assert.equal(ok.isValid, true);
  assert.equal(ok.sumY, 100);
  assert.equal(ok.sumX, 100);

  const badY = validateWeightConfig({ ...DEFAULT_SIMATA_WEIGHTS, yKinerjaUtama: 55 });
  assert.equal(badY.isValid, false);
  assert.equal(badY.validY, false);
  assert.equal(badY.sumY, 95);

  const badX = validateWeightConfig({ ...DEFAULT_SIMATA_WEIGHTS, xPotensiCact: 30 });
  assert.equal(badX.isValid, false);
  assert.equal(badX.validX, false);
  assert.equal(badX.sumX, 105);
});

test('evaluateFiveYearValidity expires awards >5 years and restores expired discipline to 100', () => {
  const expiredAward = evaluateFiveYearValidity({
    rawPenghargaanScore: 75,
    disiplinStatus: 'sedang',
    validity: { evaluationYear: 2026, penghargaanYear: 2020, disiplinYear: 2019 },
  });
  assert.equal(expiredAward.penghargaan.status, 'expired');
  assert.equal(expiredAward.effectivePenghargaanScore, 0);
  assert.equal(expiredAward.disiplin.status, 'expired');
  assert.equal(expiredAward.effectiveDisiplinScore, 100);

  const activeDiscipline = evaluateFiveYearValidity({
    rawPenghargaanScore: 100,
    disiplinStatus: 'ringan',
    validity: { evaluationYear: 2026, penghargaanYear: 2023, disiplinYear: 2024 },
  });
  assert.equal(activeDiscipline.penghargaan.status, 'active');
  assert.equal(activeDiscipline.effectivePenghargaanScore, 100);
  assert.equal(activeDiscipline.disiplin.status, 'active');
  assert.equal(activeDiscipline.effectiveDisiplinScore, 75);
});

test('detectAnomalyAndSuccessionStrategy flags Senior Officials in Box 1 with exact PRD F-05 banner and uses NON_TALENT_POOL enum', () => {
  const anomaly = detectAnomalyAndSuccessionStrategy({
    boxNumber: 1,
    kelompokJabatan: 'JPT',
    jenjangFungsional: 'Kepala Dinas',
    scoreX: 42,
    scoreY: 38,
  });
  assert.equal(anomaly.isSeniorBox1Anomaly, true);
  assert.equal(
    anomaly.anomalyTitle,
    'Anomali Data SIASN Detected: Diperlukan Konsolidasi Riwayat Jabatan/Sertifikasi.',
  );
  assert.equal(anomaly.strategyType, 'NON_TALENT_POOL');
  assert.equal(anomaly.inTalentPool, false);
  assert.ok(anomaly.anomalyChecklist.length >= 3);

  const nonSeniorBox1 = detectAnomalyAndSuccessionStrategy({
    boxNumber: 1,
    kelompokJabatan: 'Pelaksana',
    jenjangFungsional: 'Pengolah Data',
    scoreX: 42,
    scoreY: 38,
  });
  assert.equal(nonSeniorBox1.isSeniorBox1Anomaly, false);
  assert.equal(nonSeniorBox1.strategyType, 'NON_TALENT_POOL');

  const box9 = detectAnomalyAndSuccessionStrategy({
    boxNumber: 9,
    kelompokJabatan: 'Administrator',
    jenjangFungsional: 'Kepala Bidang',
    scoreX: 88,
    scoreY: 85,
  });
  assert.equal(box9.strategyType, 'RETENSI_TALENTA');
  assert.equal(box9.inTalentPool, true);

  const box8 = detectAnomalyAndSuccessionStrategy({
    boxNumber: 8,
    kelompokJabatan: 'Fungsional',
    jenjangFungsional: 'Ahli Muda',
    scoreX: 74,
    scoreY: 84,
  });
  assert.equal(box8.strategyType, 'PENGEMBANGAN_TALENTA');
  assert.equal(box8.inTalentPool, true);
});

test('Supplemental Profiling summarizes 4-pillar Digital Literacy on PRD 1-5 scale (with 0-100 legacy migration) and Holland RIASEC top-3 code', () => {
  const dig = summarizeDigitalLiteracy(DEFAULT_SUPPLEMENTAL_PROFILE.digitalLiteracy);
  assert.equal(dig.average, 4.03);
  assert.equal(dig.tier, 'Mahir (Tinggi)');

  // Legacy 0-100 migration safeguard
  assert.equal(normalizeDigitalLiteracyScore(80), 4);
  assert.equal(normalizeDigitalLiteracyScore(100), 5);
  assert.equal(normalizeDigitalLiteracyScore(4.2), 4.2);

  const holland = summarizeHollandRiasec(DEFAULT_SUPPLEMENTAL_PROFILE.riasec);
  assert.equal(holland.topCode, 'ICS');
  assert.equal(holland.ranked.length, 6);
});
