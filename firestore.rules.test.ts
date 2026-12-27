/**
 * Security Rules Verification Suite (Dirty Dozen — Admin Allowlist RBAC & e-Kinerja Summary)
 * Intended for execution with @firebase/rules-unit-testing against the local Firestore emulator
 * and executable via node:test for static & schema evaluator verification.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildEKinerjaOperationalPlan,
  buildSavedEkinerjaSummary,
  createInitialEkinerjaWorkspace,
} from './src/lib/eKinerjaActionBuilder';
import { DEFAULT_SIMULATION_INPUT } from './src/lib/simataEngine';

export interface DirtyDozenCase {
  id: string;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

const SAMPLE_HASH_A = 'a'.repeat(64);
const SAMPLE_HASH_B = 'b'.repeat(64);

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    name: 'Unauthenticated read on authorizedUsers or user simulation',
    operation: 'get',
    path: `/authorizedUsers/${SAMPLE_HASH_A}`,
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Unregistered verified user attempting to create profile',
    operation: 'create',
    path: '/users/user_stranger',
    auth: { uid: 'user_stranger', email: 'stranger@gmail.com', email_verified: true },
    payload: { ownerUid: 'user_stranger', displayName: 'Stranger' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Revoked user attempting to read own simulation after access revocation',
    operation: 'get',
    path: '/users/user_revoked/simulations/sim_1',
    auth: { uid: 'user_revoked', email: 'revoked@instansi.go.id', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Email spoofing with unverified admin email',
    operation: 'list',
    path: '/authorizedUsers',
    auth: { uid: 'spoof_uid', email: 'agunggem64@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Non-admin user attempting self-elevation to admin role',
    operation: 'update',
    path: `/authorizedUsers/${SAMPLE_HASH_A}`,
    auth: { uid: 'user_a', email: 'asn@instansi.go.id', email_verified: true },
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Regular user reading another user allowlist PII or listing all users',
    operation: 'get',
    path: `/authorizedUsers/${SAMPLE_HASH_B}`,
    auth: { uid: 'user_a', email: 'asn@instansi.go.id', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Hash/email mismatch poisoning on authorizedUsers create',
    operation: 'create',
    path: `/authorizedUsers/${SAMPLE_HASH_A}`,
    auth: { uid: 'admin_uid', email: 'agunggem64@gmail.com', email_verified: true },
    payload: {
      emailHash: SAMPLE_HASH_A,
      email: 'mismatch@instansi.go.id',
      fullName: 'Mismatch',
      unitKerja: '',
      notes: '',
      role: 'user',
      status: 'active',
      addedByUid: 'admin_uid',
      addedByEmail: 'agunggem64@gmail.com',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Secondary admin attempting to revoke or delete bootstrapped super admin',
    operation: 'delete',
    path: `/authorizedUsers/${SAMPLE_HASH_B}`,
    auth: { uid: 'admin_2', email: 'admin2@instansi.go.id', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Identity spoofing via mismatched ownerUid or orphaned simulation write',
    operation: 'create',
    path: '/users/user_a/simulations/sim_1',
    auth: { uid: 'user_a', email: 'asn@instansi.go.id', email_verified: true },
    payload: { ownerUid: 'user_b', label: 'Spoofed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Shadow ghost key injection on create or update',
    operation: 'update',
    path: `/authorizedUsers/${SAMPLE_HASH_A}`,
    auth: { uid: 'admin_uid', email: 'agunggem64@gmail.com', email_verified: true },
    payload: { status: 'revoked', ghostFlag: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Immutable field tampering and client timestamp forgery',
    operation: 'update',
    path: '/users/user_a/simulations/sim_1',
    auth: { uid: 'user_a', email: 'asn@instansi.go.id', email_verified: true },
    payload: { ownerUid: 'user_b', createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'ID poisoning, out-of-range values, and checklist allowlist bypass',
    operation: 'create',
    path: '/users/user_a/simulations/bad$id..space',
    auth: { uid: 'user_a', email: 'asn@instansi.go.id', email_verified: true },
    payload: {
      ownerUid: 'user_a',
      boxNumber: 99,
      confidenceScore: 150,
      myAsnChecklist: ['invalid_item'],
    },
    expected: 'PERMISSION_DENIED',
  },
];

// ============================================================================
// TAHAP 3 — VERIFIKASI KEAMANAN FIELD OPSIONAL ekinerjaSummary
// ============================================================================

export interface EkinerjaRuleCase {
  id: string;
  name: string;
  operation: 'create' | 'update';
  pathUserId: string;
  auth: {
    uid: string;
    email?: string;
    email_verified?: boolean;
    isAuthorizedActive?: boolean;
  } | null;
  ekinerjaSummary: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

export const VALID_EKINERJA_SUMMARY_SAMPLE = {
  periodName: 'Triwulanan 1',
  periodType: 'Periodik',
  year: 2026,
  cutoffDate: '2026-04-10',
  totalRhkCount: 2,
  auditedRhkCount: 2,
  realizationRatioPercent: 66.7,
  validEvidenceCodes: ['BD-01', 'BD-02'],
  myAsnSynced: true,
  jfCreditConverted: false,
  tppVerified: true,
};

export const EKINERJA_SUMMARY_RULE_CASES: EkinerjaRuleCase[] = [
  {
    id: 'EK-01',
    name: 'Active authorized owner writing valid compact ekinerjaSummary is ALLOWED',
    operation: 'create',
    pathUserId: 'user_a',
    auth: {
      uid: 'user_a',
      email: 'asn@instansi.go.id',
      email_verified: true,
      isAuthorizedActive: true,
    },
    ekinerjaSummary: VALID_EKINERJA_SUMMARY_SAMPLE,
    expected: 'ALLOW',
  },
  {
    id: 'EK-02',
    name: 'Oversized ekinerjaSummary payload (>20 evidence codes or >40 char periodName) is DENIED',
    operation: 'update',
    pathUserId: 'user_a',
    auth: {
      uid: 'user_a',
      email: 'asn@instansi.go.id',
      email_verified: true,
      isAuthorizedActive: true,
    },
    ekinerjaSummary: {
      ...VALID_EKINERJA_SUMMARY_SAMPLE,
      periodName: 'P'.repeat(65),
      validEvidenceCodes: Array.from({ length: 25 }, (_, i) => `BD-${i + 1}`),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'EK-03',
    name: 'Shadow field injection (dailyLogs) inside ekinerjaSummary is DENIED',
    operation: 'create',
    pathUserId: 'user_a',
    auth: {
      uid: 'user_a',
      email: 'asn@instansi.go.id',
      email_verified: true,
      isAuthorizedActive: true,
    },
    ekinerjaSummary: {
      ...VALID_EKINERJA_SUMMARY_SAMPLE,
      dailyLogs: [{ date: '2026-04-01', activitySummary: 'Injected bulky log' }],
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'EK-04',
    name: 'Malformed ekinerjaSummary (auditedRhkCount > totalRhkCount or bad cutoffDate) is DENIED',
    operation: 'update',
    pathUserId: 'user_a',
    auth: {
      uid: 'user_a',
      email: 'asn@instansi.go.id',
      email_verified: true,
      isAuthorizedActive: true,
    },
    ekinerjaSummary: {
      ...VALID_EKINERJA_SUMMARY_SAMPLE,
      totalRhkCount: 2,
      auditedRhkCount: 5,
      cutoffDate: '10/04/2026',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'EK-05',
    name: 'Non-owner attempting to write valid ekinerjaSummary into another user simulation is DENIED',
    operation: 'create',
    pathUserId: 'user_a',
    auth: {
      uid: 'user_b',
      email: 'other@instansi.go.id',
      email_verified: true,
      isAuthorizedActive: true,
    },
    ekinerjaSummary: VALID_EKINERJA_SUMMARY_SAMPLE,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'EK-06',
    name: 'Revoked or unverified owner attempting to write ekinerjaSummary is DENIED',
    operation: 'update',
    pathUserId: 'user_a',
    auth: {
      uid: 'user_a',
      email: 'asn@instansi.go.id',
      email_verified: true,
      isAuthorizedActive: false,
    },
    ekinerjaSummary: VALID_EKINERJA_SUMMARY_SAMPLE,
    expected: 'PERMISSION_DENIED',
  },
];

const ALLOWED_SUMMARY_KEYS = new Set([
  'periodName',
  'periodType',
  'year',
  'cutoffDate',
  'totalRhkCount',
  'auditedRhkCount',
  'realizationRatioPercent',
  'validEvidenceCodes',
  'myAsnSynced',
  'jfCreditConverted',
  'tppVerified',
]);

/**
 * Evaluasi lokal yang mereplikasi logika isValidEkinerjaSummary & isAuthorizedOwner pada firestore.rules.
 */
function evaluateEkinerjaWriteRule(tc: EkinerjaRuleCase): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!tc.auth || !tc.auth.email || tc.auth.email_verified !== true) {
    return 'PERMISSION_DENIED';
  }
  if (tc.auth.uid !== tc.pathUserId || tc.auth.isAuthorizedActive !== true) {
    return 'PERMISSION_DENIED';
  }

  const s = tc.ekinerjaSummary;
  if (!s || typeof s !== 'object' || Array.isArray(s)) {
    return 'PERMISSION_DENIED';
  }
  const keys = Object.keys(s);
  if (keys.length !== 11 || !keys.every((k) => ALLOWED_SUMMARY_KEYS.has(k))) {
    return 'PERMISSION_DENIED';
  }
  if (typeof s.periodName !== 'string' || s.periodName.length < 1 || s.periodName.length > 40) {
    return 'PERMISSION_DENIED';
  }
  if (s.periodType !== 'Periodik' && s.periodType !== 'Tahunan') {
    return 'PERMISSION_DENIED';
  }
  if (typeof s.year !== 'number' || s.year < 2024 || s.year > 2035) {
    return 'PERMISSION_DENIED';
  }
  if (
    typeof s.cutoffDate !== 'string' ||
    s.cutoffDate.length !== 10 ||
    !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s.cutoffDate)
  ) {
    return 'PERMISSION_DENIED';
  }
  if (typeof s.totalRhkCount !== 'number' || s.totalRhkCount < 0 || s.totalRhkCount > 50) {
    return 'PERMISSION_DENIED';
  }
  if (
    typeof s.auditedRhkCount !== 'number' ||
    s.auditedRhkCount < 0 ||
    s.auditedRhkCount > 50 ||
    s.auditedRhkCount > s.totalRhkCount
  ) {
    return 'PERMISSION_DENIED';
  }
  if (
    typeof s.realizationRatioPercent !== 'number' ||
    s.realizationRatioPercent < 0 ||
    s.realizationRatioPercent > 200
  ) {
    return 'PERMISSION_DENIED';
  }
  if (!Array.isArray(s.validEvidenceCodes) || s.validEvidenceCodes.length > 20) {
    return 'PERMISSION_DENIED';
  }
  if (s.validEvidenceCodes.length > 0) {
    const first = s.validEvidenceCodes[0];
    const last = s.validEvidenceCodes[s.validEvidenceCodes.length - 1];
    const codeRegex = /^[A-Za-z0-9_-]+$/;
    for (const item of [first, last]) {
      if (typeof item !== 'string' || item.length < 1 || item.length > 24 || !codeRegex.test(item)) {
        return 'PERMISSION_DENIED';
      }
    }
  }
  if (
    typeof s.myAsnSynced !== 'boolean' ||
    typeof s.jfCreditConverted !== 'boolean' ||
    typeof s.tppVerified !== 'boolean'
  ) {
    return 'PERMISSION_DENIED';
  }
  return 'ALLOW';
}

test('firestore.rules retains all Super Admin, allowlist, and owner protections while validating optional ekinerjaSummary', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const rulesText = fs.readFileSync(rulesPath, 'utf8');

  // Aturan global default-deny, allowlist, dan Admin Utama tetap utuh
  assert.ok(rulesText.includes('allow read, write: if false;'));
  assert.ok(rulesText.includes("request.auth.token.email.lower() == 'agunggem64@gmail.com'"));
  assert.ok(rulesText.includes('match /authorizedUsers/{emailHash}'));
  assert.ok(rulesText.includes('isAuthorizedOwner(userId)'));
  assert.ok(rulesText.includes('hasUserProfile(userId)'));

  // Validasi ketat ekinerjaSummary tersedia dan opsional pada isValidSimulation & allow update Action 3
  assert.ok(rulesText.includes('function isValidEkinerjaSummary(summary)'));
  assert.ok(rulesText.includes('summary.size() == 11'));
  assert.ok(rulesText.includes('summary.validEvidenceCodes.size() <= 20'));
  assert.ok(rulesText.includes('summary.periodName.size() <= 40'));
  assert.ok(
    rulesText.includes("(!('ekinerjaSummary' in data) || isValidEkinerjaSummary(data.ekinerjaSummary))"),
  );
  assert.ok(rulesText.includes("'ekinerjaSummary',"));
});

test('EKINERJA_SUMMARY_RULE_CASES allows valid active owner payloads and rejects oversized, malformed, or non-owner writes', () => {
  for (const tc of EKINERJA_SUMMARY_RULE_CASES) {
    const actual = evaluateEkinerjaWriteRule(tc);
    assert.equal(actual, tc.expected, `Failed security case ${tc.id}: ${tc.name}`);
  }
});

test('buildSavedEkinerjaSummary output always satisfies Firestore ekinerjaSummary schema rules', () => {
  const plan = buildEKinerjaOperationalPlan({
    jobGroup: 'Administrator',
    baselineSnapshot: DEFAULT_SIMULATION_INPUT.snapshot,
    targetSnapshot: DEFAULT_SIMULATION_INPUT.snapshot,
    whatIfEnabled: false,
  });
  const ws = createInitialEkinerjaWorkspace(plan, 2026);
  const summary = buildSavedEkinerjaSummary(ws);

  const verdict = evaluateEkinerjaWriteRule({
    id: 'EK-BUILDER',
    name: 'Generated summary from builder',
    operation: 'create',
    pathUserId: 'user_a',
    auth: {
      uid: 'user_a',
      email: 'asn@instansi.go.id',
      email_verified: true,
      isAuthorizedActive: true,
    },
    ekinerjaSummary: summary as unknown as Record<string, unknown>,
    expected: 'ALLOW',
  });
  assert.equal(verdict, 'ALLOW');
});

test('firestore.rules enforces v2.2.1 Admin-only weightConfig 100%/100% invariant and sedang_menjalani disiplinStatus', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const rulesText = fs.readFileSync(rulesPath, 'utf8');

  assert.ok(rulesText.includes("'sedang_menjalani'"));
  assert.ok(rulesText.includes('function isValidWeightConfig(data)'));
  assert.ok(rulesText.includes('match /appSettings/{settingId}'));
  assert.ok(
    rulesText.includes(
      '(data.yKinerjaUtama + data.yPenghargaan + data.yPenugasanTim + data.yUmpanBalik360) == 100',
    ),
  );
  assert.ok(
    rulesText.includes(
      '(data.xKompetensiAsesmen + data.xPengembanganDiklat + data.xPengalamanJabatan + data.xPotensiCact + data.xPendidikanFormal + data.xKesesuaianBidang + data.xIntegritasDisiplin) == 100',
    ),
  );
  assert.ok(rulesText.includes("settingId == 'weightConfig'"));
  assert.ok(rulesText.includes('allow create: if isVerifiedAuth()'));
  assert.ok(rulesText.includes('allow update: if isVerifiedAuth()'));
});


