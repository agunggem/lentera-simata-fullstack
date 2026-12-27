import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SIMULATION_INPUT,
  GRID_BOX_ORDER,
  NINE_BOX_DEFINITIONS,
  buildTargetBoxPlan,
  calcPerformanceY,
  calcPotentialX,
  calculateConfidenceSummary,
  calculateTalentMapping,
  classifyScore,
  getDefaultTargetBox,
  mapToNineBox,
  normalizePotensiRaw40,
  quantitativeScoreToSkp,
} from './simataEngine';

test('Boundary rules classifyScore and mapToNineBox cover all 9 boxes accurately', () => {
  assert.equal(classifyScore(-5), 'LOW');
  assert.equal(classifyScore(0), 'LOW');
  assert.equal(classifyScore(59.99), 'LOW');
  assert.equal(classifyScore(60), 'MID');
  assert.equal(classifyScore(79.99), 'MID');
  assert.equal(classifyScore(80), 'HIGH');
  assert.equal(classifyScore(100), 'HIGH');
  assert.equal(classifyScore(150), 'HIGH');

  // Verify exact 3x3 spec grid:
  // Row 0 (Y HIGH >= 80): [6, 8, 9]
  assert.equal(mapToNineBox(59.9, 80.0), 6);
  assert.equal(mapToNineBox(60.0, 80.0), 8);
  assert.equal(mapToNineBox(79.9, 95.0), 8);
  assert.equal(mapToNineBox(80.0, 80.0), 9);

  // Row 1 (Y MID 60..<80): [3, 5, 7]
  assert.equal(mapToNineBox(59.9, 60.0), 3);
  assert.equal(mapToNineBox(60.0, 60.0), 5);
  assert.equal(mapToNineBox(79.9, 79.9), 5);
  assert.equal(mapToNineBox(80.0, 60.0), 7);
  assert.equal(mapToNineBox(92.0, 79.9), 7);

  // Row 2 (Y LOW <60): [1, 2, 4]
  assert.equal(mapToNineBox(0, 0), 1);
  assert.equal(mapToNineBox(59.9, 59.9), 1);
  assert.equal(mapToNineBox(60.0, 59.9), 2);
  assert.equal(mapToNineBox(79.9, 30.0), 2);
  assert.equal(mapToNineBox(80.0, 59.9), 4);
  assert.equal(mapToNineBox(100.0, 0), 4);

  // GRID_BOX_ORDER matches NINE_BOX_DEFINITIONS coordinates
  assert.deepEqual(GRID_BOX_ORDER, [
    [6, 8, 9],
    [3, 5, 7],
    [1, 2, 4],
  ]);

  GRID_BOX_ORDER.forEach((row, rIdx) => {
    row.forEach((boxNum, cIdx) => {
      const def = NINE_BOX_DEFINITIONS[boxNum];
      assert.equal(def.gridRow, rIdx + 1);
      assert.equal(def.gridCol, cIdx + 1);
    });
  });
});

test('normalizePotensiRaw40 normalizes 0-40 BKN scale to 0-100 cleanly', () => {
  assert.equal(normalizePotensiRaw40(0), 0);
  assert.equal(normalizePotensiRaw40(20), 50);
  assert.equal(normalizePotensiRaw40(32), 80);
  assert.equal(normalizePotensiRaw40(40), 100);
  assert.equal(normalizePotensiRaw40(48), 100);
  assert.equal(normalizePotensiRaw40(-3), 0);
});

test('calcPerformanceY and calcPotentialX obey exact Kepka BKN 411/2025 weights', () => {
  const y = calcPerformanceY({
    skpScore: 80, // 80 * 0.6 = 48
    awardScore: 100, // 100 * 0.15 = 15
    teamWorkScore: 80, // 80 * 0.15 = 12
    feedback360Score: 50, // 50 * 0.1 = 5
  });
  assert.equal(y, 80);

  const x = calcPotentialX({
    competencyAssessmentScore: 80, // 16
    jpDevelopmentScore: 100, // 10
    jobExperienceScore: 70, // 7
    potentialScore100: 80, // 20
    educationLevelScore: 90, // 9
    degreeLinearityScore: 80, // 8
    integrityScore: 100, // 15
  });
  assert.equal(x, 85);
});

test('quantitativeScoreToSkp maps periodic numeric scores properly', () => {
  assert.equal(quantitativeScoreToSkp(95), 'sangat_baik');
  assert.equal(quantitativeScoreToSkp(80), 'baik');
  assert.equal(quantitativeScoreToSkp(65), 'butuh_perbaikan');
  assert.equal(quantitativeScoreToSkp(50), 'kurang');
  assert.equal(quantitativeScoreToSkp(30), 'sangat_kurang');
});

test('calculateTalentMapping computes gaps for Box 7, 8, 9 and confidence accurately', () => {
  const res = calculateTalentMapping(
    {
      ...DEFAULT_SIMULATION_INPUT,
      assessmentMode: 'resmi',
      snapshot: {
        ...DEFAULT_SIMULATION_INPUT.snapshot,
        skpPredikat: 'baik',
        penghargaanScore: 70,
        timKerjaScore: 70,
        umpanBalik360Score: 75,
        kompetensiResmi: 85,
        potensiResmi: 85,
        jpDiklat: 24,
        pengalamanJabatanScore: 86,
        pendidikan: 's2',
        kesesuaianBidang: 'sangat_sesuai',
        disiplinStatus: 'bersih',
      },
    },
    ['skp_ekinerja', 'jp_diklat', 'ijazah_gelar', 'riwayat_jabatan', 'hasil_asesmen'],
  );

  // Y = 80*0.6 + 70*0.15 + 70*0.15 + 75*0.10 = 48 + 10.5 + 10.5 + 7.5 = 76.5 (MID)
  assert.equal(res.scoreY, 76.5);
  assert.equal(res.levelCodeY, 'MID');
  // X >= 80 (HIGH) -> Kotak 7!
  assert.ok(res.scoreX >= 80);
  assert.equal(res.boxNumber, 7);
  assert.equal(res.gapToBox7.achieved, true);
  assert.equal(res.gapToBox8.achieved, false);
  assert.equal(res.gapToBox8.deltaY, 3.5);
  assert.equal(res.gapToBox9.deltaY, 3.5);
  assert.ok(res.confidenceScore >= 85);

  const estConf = calculateConfidenceSummary('estimasi', ['skp_ekinerja']);
  assert.ok(estConf.score < res.confidenceScore);
});

test('buildTargetBoxPlan plans a valid path from Kotak 5 to Kotak 8 and Kotak 9', () => {
  const baseRes = calculateTalentMapping(DEFAULT_SIMULATION_INPUT);
  assert.equal(baseRes.boxNumber, 5);
  assert.equal(getDefaultTargetBox(5), 8);

  const plan8 = buildTargetBoxPlan(DEFAULT_SIMULATION_INPUT, baseRes, 8);
  assert.equal(plan8.canReachTarget, true);
  assert.ok(plan8.projectedResult.scoreY >= 80);
  assert.ok(plan8.projectedResult.scoreX >= 60);
  assert.ok(plan8.steps.length > 0);

  const plan9 = buildTargetBoxPlan(DEFAULT_SIMULATION_INPUT, baseRes, 9);
  assert.equal(plan9.canReachTarget, true);
  assert.equal(plan9.projectedResult.boxNumber, 9);
});
