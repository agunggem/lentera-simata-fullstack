import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  SUPER_ADMIN_EMAIL,
  hashEmailSha256,
  isSuperAdminEmail,
  isValidEmailFormat,
  normalizeEmail,
} from './accessControl';
import {
  type AsnSimulationInput,
  type AssessmentMode,
  type KelompokJabatan,
  type MyAsnChecklistItem,
  type StatusAsn,
  type TalentMappingResult,
  type TipeInstansi,
} from './simataEngine';
import { type SavedEkinerjaSummary } from './eKinerjaActionBuilder';
import {
  DEFAULT_SIMATA_WEIGHTS,
  validateWeightConfig,
  type SimataWeightConfig,
} from './talentAnalyticsV221';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

// --- Admin Allowlist & Access Control (/authorizedUsers/{emailHash}) ---

export type AuthorizedRole = 'admin' | 'user';
export type AuthorizedStatus = 'active' | 'revoked';

export interface AuthorizedUserRecord {
  emailHash: string;
  email: string;
  fullName: string;
  unitKerja: string;
  notes: string;
  role: AuthorizedRole;
  status: AuthorizedStatus;
  addedByUid: string;
  addedByEmail: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserAccessState {
  status: 'authorized' | 'unregistered' | 'revoked' | 'unverified';
  role: AuthorizedRole | null;
  isSuperAdmin: boolean;
  record: AuthorizedUserRecord | null;
}

export interface RegisterUserInput {
  email: string;
  fullName: string;
  unitKerja?: string;
  notes?: string;
  role?: AuthorizedRole;
}

export interface BatchRegisterResult {
  succeeded: string[];
  failed: { email: string; reason: string }[];
}

function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

function parseAuthorizedUserDoc(
  docId: string,
  data: Record<string, unknown>,
): AuthorizedUserRecord {
  const createdAt = data.createdAt as Timestamp | undefined;
  const updatedAt = data.updatedAt as Timestamp | undefined;
  return {
    emailHash: String(data.emailHash ?? docId),
    email: normalizeEmail(String(data.email ?? '')),
    fullName: String(data.fullName ?? ''),
    unitKerja: String(data.unitKerja ?? ''),
    notes: String(data.notes ?? ''),
    role: data.role === 'admin' ? 'admin' : 'user',
    status: data.status === 'revoked' ? 'revoked' : 'active',
    addedByUid: String(data.addedByUid ?? ''),
    addedByEmail: normalizeEmail(String(data.addedByEmail ?? '')),
    createdAtMs: createdAt ? createdAt.toMillis() : Date.now(),
    updatedAtMs: updatedAt ? updatedAt.toMillis() : Date.now(),
  };
}

export async function checkUserAccess(user: User): Promise<UserAccessState> {
  if (!user.email || !user.emailVerified) {
    return {
      status: 'unverified',
      role: null,
      isSuperAdmin: false,
      record: null,
    };
  }

  const normalized = normalizeEmail(user.email);
  const superAdmin = isSuperAdminEmail(normalized);
  const emailHash = await hashEmailSha256(normalized);
  const path = `authorizedUsers/${emailHash}`;

  try {
    const snap = await getDoc(doc(db, 'authorizedUsers', emailHash));
    if (snap.exists()) {
      const record = parseAuthorizedUserDoc(snap.id, snap.data() as Record<string, unknown>);
      if (superAdmin) {
        return {
          status: 'authorized',
          role: 'admin',
          isSuperAdmin: true,
          record: { ...record, role: 'admin', status: 'active' },
        };
      }
      if (record.status === 'revoked') {
        return {
          status: 'revoked',
          role: record.role,
          isSuperAdmin: false,
          record,
        };
      }
      return {
        status: 'authorized',
        role: record.role,
        isSuperAdmin: false,
        record,
      };
    }

    if (superAdmin) {
      return {
        status: 'authorized',
        role: 'admin',
        isSuperAdmin: true,
        record: {
          emailHash,
          email: SUPER_ADMIN_EMAIL,
          fullName: sanitizeString(user.displayName || 'Admin Utama', 120) || 'Admin Utama',
          unitKerja: 'Administrator Portal',
          notes: 'Admin Utama Sistem',
          role: 'admin',
          status: 'active',
          addedByUid: user.uid,
          addedByEmail: SUPER_ADMIN_EMAIL,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        },
      };
    }

    return {
      status: 'unregistered',
      role: null,
      isSuperAdmin: false,
      record: null,
    };
  } catch (error) {
    if (superAdmin) {
      return {
        status: 'authorized',
        role: 'admin',
        isSuperAdmin: true,
        record: {
          emailHash,
          email: SUPER_ADMIN_EMAIL,
          fullName: sanitizeString(user.displayName || 'Admin Utama', 120) || 'Admin Utama',
          unitKerja: 'Administrator Portal',
          notes: 'Admin Utama Sistem',
          role: 'admin',
          status: 'active',
          addedByUid: user.uid,
          addedByEmail: SUPER_ADMIN_EMAIL,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        },
      };
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listAuthorizedUsers(): Promise<AuthorizedUserRecord[]> {
  const colPath = 'authorizedUsers';
  try {
    const q = query(collection(db, 'authorizedUsers'), limit(200));
    const snap = await getDocs(q);
    const records = snap.docs.map((docSnap) =>
      parseAuthorizedUserDoc(docSnap.id, docSnap.data() as Record<string, unknown>),
    );
    return records.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function registerAuthorizedUser(
  adminUser: User,
  input: RegisterUserInput,
): Promise<AuthorizedUserRecord> {
  const email = normalizeEmail(input.email);
  if (!isValidEmailFormat(email)) {
    throw new Error('Format alamat email Google tidak valid.');
  }

  const emailHash = await hashEmailSha256(email);
  const path = `authorizedUsers/${emailHash}`;
  const docRef = doc(db, 'authorizedUsers', emailHash);

  const isTargetSuperAdmin = isSuperAdminEmail(email);
  const role: AuthorizedRole = isTargetSuperAdmin
    ? 'admin'
    : input.role === 'admin'
      ? 'admin'
      : 'user';
  const fullName =
    sanitizeString(input.fullName || email.split('@')[0], 120) || 'Pengguna ASN';
  const unitKerja = sanitizeString(input.unitKerja || '', 160);
  const notes = sanitizeString(input.notes || '', 240);
  const addedByEmail = normalizeEmail(adminUser.email || SUPER_ADMIN_EMAIL);

  let existingSnap = null;
  try {
    existingSnap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existingSnap.exists()) {
    try {
      await updateDoc(docRef, {
        fullName,
        unitKerja,
        notes,
        role,
        status: 'active',
        updatedAt: serverTimestamp(),
      });
      const prev = parseAuthorizedUserDoc(
        existingSnap.id,
        existingSnap.data() as Record<string, unknown>,
      );
      return {
        ...prev,
        fullName,
        unitKerja,
        notes,
        role,
        status: 'active',
        updatedAtMs: Date.now(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  try {
    await setDoc(docRef, {
      emailHash,
      email,
      fullName,
      unitKerja,
      notes,
      role,
      status: 'active',
      addedByUid: adminUser.uid,
      addedByEmail,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      emailHash,
      email,
      fullName,
      unitKerja,
      notes,
      role,
      status: 'active',
      addedByUid: adminUser.uid,
      addedByEmail,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function registerBatchAuthorizedUsers(
  adminUser: User,
  entries: RegisterUserInput[],
): Promise<BatchRegisterResult> {
  const succeeded: string[] = [];
  const failed: { email: string; reason: string }[] = [];

  for (const entry of entries.slice(0, 20)) {
    const email = normalizeEmail(entry.email);
    try {
      await registerAuthorizedUser(adminUser, entry);
      succeeded.push(email);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan akun';
      failed.push({
        email,
        reason: msg.includes('Missing or insufficient permissions')
          ? 'Ditolak aturan izin Firestore'
          : msg,
      });
    }
  }

  return { succeeded, failed };
}

export async function updateAuthorizedUserDetails(
  emailHash: string,
  updates: { fullName: string; unitKerja: string; notes: string },
): Promise<void> {
  const path = `authorizedUsers/${emailHash}`;
  try {
    await updateDoc(doc(db, 'authorizedUsers', emailHash), {
      fullName: sanitizeString(updates.fullName, 120) || 'Pengguna ASN',
      unitKerja: sanitizeString(updates.unitKerja, 160),
      notes: sanitizeString(updates.notes, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAuthorizedUserStatus(
  emailHash: string,
  status: AuthorizedStatus,
): Promise<void> {
  const path = `authorizedUsers/${emailHash}`;
  try {
    await updateDoc(doc(db, 'authorizedUsers', emailHash), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAuthorizedUserRole(
  emailHash: string,
  role: AuthorizedRole,
): Promise<void> {
  const path = `authorizedUsers/${emailHash}`;
  try {
    await updateDoc(doc(db, 'authorizedUsers', emailHash), {
      role,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAuthorizedUser(emailHash: string): Promise<void> {
  const path = `authorizedUsers/${emailHash}`;
  try {
    await deleteDoc(doc(db, 'authorizedUsers', emailHash));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Simulations Persistence ---

export interface SavedSimulationRecord {
  id: string;
  ownerUid: string;
  label: string;
  pegawaiName: string;
  statusAsn: StatusAsn;
  kelompokJabatan: KelompokJabatan;
  jenjangFungsional: string;
  tipeInstansi: TipeInstansi;
  assessmentMode: AssessmentMode;
  scoreX: number;
  scoreY: number;
  talentScore: number;
  boxNumber: number;
  isEstimated: boolean;
  confidenceScore: number;
  inputSnapshot: AsnSimulationInput['snapshot'];
  myAsnChecklist: MyAsnChecklistItem['id'][];
  ekinerjaSummary?: SavedEkinerjaSummary;
  createdAtMs: number;
  updatedAtMs: number;
}

const VALID_CHECKLIST_IDS = new Set<MyAsnChecklistItem['id']>([
  'skp_ekinerja',
  'jp_diklat',
  'ijazah_gelar',
  'riwayat_jabatan',
  'penghargaan',
  'sk_tim_kerja',
  'hasil_asesmen',
]);

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function sanitizeChecklist(list: MyAsnChecklistItem['id'][]): MyAsnChecklistItem['id'][] {
  const unique = Array.from(new Set(list)).filter((item) => VALID_CHECKLIST_IDS.has(item));
  return unique.slice(0, 7);
}

function generateValidDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

const VALID_STATUS_ASN: StatusAsn[] = ['PNS', 'PPPK'];
const VALID_KELOMPOK_JABATAN: KelompokJabatan[] = [
  'JPT',
  'Administrator',
  'Pengawas',
  'Fungsional',
  'Pelaksana',
];
const VALID_TIPE_INSTANSI: TipeInstansi[] = ['Pusat', 'Daerah'];
const VALID_ASSESSMENT_MODE: AssessmentMode[] = ['resmi', 'estimasi'];
const VALID_SKP_PREDIKAT = [
  'sangat_baik',
  'baik',
  'butuh_perbaikan',
  'kurang',
  'sangat_kurang',
] as const;
const VALID_PENDIDIKAN = ['sma_d2', 'd3', 'd4_s1', 's2', 's3'] as const;
const VALID_KESESUAIAN = [
  'sangat_sesuai',
  'sesuai',
  'cukup_sesuai',
  'kurang_sesuai',
] as const;
const VALID_DISIPLIN = ['bersih', 'ringan', 'sedang', 'berat', 'sedang_menjalani'] as const;

const ISO_DATE_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const EVIDENCE_CODE_RE = /^[A-Za-z0-9_-]{1,24}$/;

function sanitizeEkinerjaSummary(
  summary?: SavedEkinerjaSummary | null,
): SavedEkinerjaSummary | undefined {
  if (!summary || typeof summary !== 'object') return undefined;

  const year = Math.round(clamp(Number(summary.year), 2024, 2035));
  const periodType = summary.periodType === 'Tahunan' ? 'Tahunan' : 'Periodik';
  const periodName =
    sanitizeString(String(summary.periodName || ''), 40) ||
    (periodType === 'Tahunan' ? `Tahunan ${year}` : 'Triwulanan 1');
  const rawCutoff = String(summary.cutoffDate || '').trim();
  const cutoffDate = ISO_DATE_RE.test(rawCutoff) ? rawCutoff : `${year}-04-10`;

  const totalRhkCount = Math.round(clamp(Number(summary.totalRhkCount), 0, 50));
  const auditedRhkCount = Math.round(clamp(Number(summary.auditedRhkCount), 0, totalRhkCount));
  const realizationRatioPercent =
    Math.round(clamp(Number(summary.realizationRatioPercent), 0, 200) * 10) / 10;

  const validEvidenceCodes = Array.isArray(summary.validEvidenceCodes)
    ? Array.from(
        new Set(
          summary.validEvidenceCodes
            .map((code) => String(code || '').trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24))
            .filter((code) => EVIDENCE_CODE_RE.test(code)),
        ),
      ).slice(0, 20)
    : [];

  return {
    periodName,
    periodType,
    year,
    cutoffDate,
    totalRhkCount,
    auditedRhkCount,
    realizationRatioPercent,
    validEvidenceCodes,
    myAsnSynced: Boolean(summary.myAsnSynced),
    jfCreditConverted: Boolean(summary.jfCreditConverted),
    tppVerified: Boolean(summary.tppVerified),
  };
}

export async function saveSimulationToFirestore(
  user: User,
  input: AsnSimulationInput,
  result: TalentMappingResult,
  checklist: MyAsnChecklistItem['id'][],
  existingSimId?: string | null,
  ekinerjaSummary?: SavedEkinerjaSummary | null,
): Promise<string> {
  const uid = user.uid;
  const userDocRef = doc(db, 'users', uid);
  const simId = existingSimId || generateValidDocId('sim');
  const simDocPath = `users/${uid}/simulations/${simId}`;
  const simDocRef = doc(db, 'users', uid, 'simulations', simId);

  const sanitizedLabel =
    sanitizeString(input.label || 'Simulasi 9-Box SIMATA', 120) || 'Simulasi 9-Box SIMATA';
  const sanitizedPegawai = sanitizeString(input.pegawaiName || '', 100);
  const sanitizedJenjang = sanitizeString(input.jenjangFungsional || '', 60);
  const displayName = sanitizeString(user.displayName || 'Pengguna ASN', 100) || 'Pengguna ASN';

  const statusAsn: StatusAsn = VALID_STATUS_ASN.includes(input.statusAsn)
    ? input.statusAsn
    : 'PNS';
  const kelompokJabatan: KelompokJabatan = VALID_KELOMPOK_JABATAN.includes(input.kelompokJabatan)
    ? input.kelompokJabatan
    : 'Fungsional';
  const tipeInstansi: TipeInstansi = VALID_TIPE_INSTANSI.includes(input.tipeInstansi)
    ? input.tipeInstansi
    : 'Daerah';
  const assessmentMode: AssessmentMode = VALID_ASSESSMENT_MODE.includes(input.assessmentMode)
    ? input.assessmentMode
    : 'estimasi';

  const skpPredikat = VALID_SKP_PREDIKAT.includes(input.snapshot.skpPredikat)
    ? input.snapshot.skpPredikat
    : 'baik';
  const pendidikan = VALID_PENDIDIKAN.includes(input.snapshot.pendidikan)
    ? input.snapshot.pendidikan
    : 'd4_s1';
  const kesesuaianBidang = VALID_KESESUAIAN.includes(input.snapshot.kesesuaianBidang)
    ? input.snapshot.kesesuaianBidang
    : 'sesuai';
  const disiplinStatus = VALID_DISIPLIN.includes(input.snapshot.disiplinStatus)
    ? input.snapshot.disiplinStatus
    : 'bersih';

  const rawRubrikKomp = Array.isArray(input.snapshot.rubrikKompetensi)
    ? input.snapshot.rubrikKompetensi
    : [3, 3, 3, 3];
  const rawRubrikPot = Array.isArray(input.snapshot.rubrikPotensi)
    ? input.snapshot.rubrikPotensi
    : [3, 3, 3, 3];

  const sanitizedSnapshot: AsnSimulationInput['snapshot'] = {
    skpPredikat,
    penghargaanScore: clamp(Number(input.snapshot.penghargaanScore), 0, 100),
    timKerjaScore: clamp(Number(input.snapshot.timKerjaScore), 0, 100),
    umpanBalik360Score: clamp(Number(input.snapshot.umpanBalik360Score), 0, 100),
    kompetensiResmi: clamp(Number(input.snapshot.kompetensiResmi), 0, 100),
    potensiResmi: clamp(Number(input.snapshot.potensiResmi), 0, 100),
    rubrikKompetensi: [
      clamp(Math.round(Number(rawRubrikKomp[0] ?? 3)), 1, 5),
      clamp(Math.round(Number(rawRubrikKomp[1] ?? 3)), 1, 5),
      clamp(Math.round(Number(rawRubrikKomp[2] ?? 3)), 1, 5),
      clamp(Math.round(Number(rawRubrikKomp[3] ?? 3)), 1, 5),
    ],
    rubrikPotensi: [
      clamp(Math.round(Number(rawRubrikPot[0] ?? 3)), 1, 5),
      clamp(Math.round(Number(rawRubrikPot[1] ?? 3)), 1, 5),
      clamp(Math.round(Number(rawRubrikPot[2] ?? 3)), 1, 5),
      clamp(Math.round(Number(rawRubrikPot[3] ?? 3)), 1, 5),
    ],
    jpDiklat: clamp(Number(input.snapshot.jpDiklat), 0, 200),
    pengalamanJabatanScore: clamp(Number(input.snapshot.pengalamanJabatanScore), 0, 100),
    pendidikan,
    kesesuaianBidang,
    disiplinStatus,
  };

  const sanitizedChecklist = sanitizeChecklist(checklist);

  // Step 1: Ensure parent user profile document exists BEFORE writing subcollection doc
  let profileExists = false;
  try {
    const profileSnap = await getDoc(userDocRef);
    profileExists = profileSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  if (!profileExists) {
    try {
      await setDoc(userDocRef, {
        ownerUid: uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
    }
  }

  const sanitizedEkinerjaSummary = sanitizeEkinerjaSummary(ekinerjaSummary);

  // Step 2: Save or update simulation document under /users/{uid}/simulations/{simId}
  const basePayload: Record<string, unknown> = {
    label: sanitizedLabel,
    pegawaiName: sanitizedPegawai,
    statusAsn,
    kelompokJabatan,
    jenjangFungsional: sanitizedJenjang,
    tipeInstansi,
    assessmentMode,
    scoreX: clamp(Number(result.scoreX), 0, 100),
    scoreY: clamp(Number(result.scoreY), 0, 100),
    talentScore: clamp(Number(result.talentScore), 0, 100),
    boxNumber: Math.round(clamp(Number(result.boxNumber), 1, 9)),
    isEstimated: Boolean(result.isEstimated),
    confidenceScore: Math.round(clamp(Number(result.confidenceScore), 0, 100)),
    inputSnapshot: sanitizedSnapshot,
    myAsnChecklist: sanitizedChecklist,
    updatedAt: serverTimestamp(),
  };

  if (sanitizedEkinerjaSummary) {
    basePayload.ekinerjaSummary = sanitizedEkinerjaSummary;
  }

  let shouldUpdate = Boolean(existingSimId);
  if (shouldUpdate) {
    try {
      const existingSnap = await getDoc(simDocRef);
      if (!existingSnap.exists()) {
        shouldUpdate = false;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, simDocPath);
    }
  }

  if (shouldUpdate) {
    try {
      await updateDoc(simDocRef, basePayload);
      return simId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, simDocPath);
    }
  }

  try {
    await setDoc(simDocRef, {
      ownerUid: uid,
      ...basePayload,
      createdAt: serverTimestamp(),
    });
    return simId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, simDocPath);
  }
}

export async function updateSavedChecklist(
  user: User,
  simId: string,
  checklist: MyAsnChecklistItem['id'][],
): Promise<void> {
  const path = `users/${user.uid}/simulations/${simId}`;
  try {
    await updateDoc(doc(db, 'users', user.uid, 'simulations', simId), {
      myAsnChecklist: sanitizeChecklist(checklist),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listUserSimulations(uid: string): Promise<SavedSimulationRecord[]> {
  const colPath = `users/${uid}/simulations`;
  try {
    const q = query(
      collection(db, 'users', uid, 'simulations'),
      where('ownerUid', '==', uid),
      limit(25),
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((docSnap) => {
      const data = docSnap.data();
      const createdAt = data.createdAt as Timestamp | undefined;
      const updatedAt = data.updatedAt as Timestamp | undefined;
      return {
        id: docSnap.id,
        ownerUid: String(data.ownerUid ?? uid),
        label: String(data.label ?? 'Simulasi'),
        pegawaiName: String(data.pegawaiName ?? ''),
        statusAsn: (data.statusAsn as StatusAsn) ?? 'PNS',
        kelompokJabatan: (data.kelompokJabatan as KelompokJabatan) ?? 'Fungsional',
        jenjangFungsional: String(data.jenjangFungsional ?? ''),
        tipeInstansi: (data.tipeInstansi as TipeInstansi) ?? 'Daerah',
        assessmentMode: (data.assessmentMode as AssessmentMode) ?? 'estimasi',
        scoreX: Number(data.scoreX ?? 0),
        scoreY: Number(data.scoreY ?? 0),
        talentScore: Number(data.talentScore ?? 0),
        boxNumber: Number(data.boxNumber ?? 5),
        isEstimated: Boolean(data.isEstimated),
        confidenceScore: Number(data.confidenceScore ?? (data.isEstimated ? 55 : 85)),
        inputSnapshot: data.inputSnapshot as AsnSimulationInput['snapshot'],
        myAsnChecklist: Array.isArray(data.myAsnChecklist)
          ? (data.myAsnChecklist as MyAsnChecklistItem['id'][])
          : [],
        ekinerjaSummary:
          data.ekinerjaSummary && typeof data.ekinerjaSummary === 'object'
            ? sanitizeEkinerjaSummary(data.ekinerjaSummary as SavedEkinerjaSummary)
            : undefined,
        createdAtMs: createdAt ? createdAt.toMillis() : Date.now(),
        updatedAtMs: updatedAt ? updatedAt.toMillis() : Date.now(),
      };
    });
    return items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function deleteUserSimulation(uid: string, simId: string): Promise<void> {
  const path = `users/${uid}/simulations/${simId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'simulations', simId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin Visual Weight Config (/appSettings/weightConfig) ---

export interface SavedWeightConfigRecord {
  weights: SimataWeightConfig;
  updatedByEmail: string;
  updatedAtMs: number;
}

export async function fetchSimataWeightConfig(): Promise<SavedWeightConfigRecord | null> {
  const path = 'appSettings/weightConfig';
  try {
    const snap = await getDoc(doc(db, 'appSettings', 'weightConfig'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    const candidate: SimataWeightConfig = {
      yKinerjaUtama: Number(data.yKinerjaUtama ?? DEFAULT_SIMATA_WEIGHTS.yKinerjaUtama),
      yPenghargaan: Number(data.yPenghargaan ?? DEFAULT_SIMATA_WEIGHTS.yPenghargaan),
      yPenugasanTim: Number(data.yPenugasanTim ?? DEFAULT_SIMATA_WEIGHTS.yPenugasanTim),
      yUmpanBalik360: Number(data.yUmpanBalik360 ?? DEFAULT_SIMATA_WEIGHTS.yUmpanBalik360),
      xKompetensiAsesmen: Number(data.xKompetensiAsesmen ?? DEFAULT_SIMATA_WEIGHTS.xKompetensiAsesmen),
      xPengembanganDiklat: Number(data.xPengembanganDiklat ?? DEFAULT_SIMATA_WEIGHTS.xPengembanganDiklat),
      xPengalamanJabatan: Number(data.xPengalamanJabatan ?? DEFAULT_SIMATA_WEIGHTS.xPengalamanJabatan),
      xPotensiCact: Number(data.xPotensiCact ?? DEFAULT_SIMATA_WEIGHTS.xPotensiCact),
      xPendidikanFormal: Number(data.xPendidikanFormal ?? DEFAULT_SIMATA_WEIGHTS.xPendidikanFormal),
      xKesesuaianBidang: Number(data.xKesesuaianBidang ?? DEFAULT_SIMATA_WEIGHTS.xKesesuaianBidang),
      xIntegritasDisiplin: Number(data.xIntegritasDisiplin ?? DEFAULT_SIMATA_WEIGHTS.xIntegritasDisiplin),
    };
    const valid = validateWeightConfig(candidate).isValid ? candidate : DEFAULT_SIMATA_WEIGHTS;
    const updatedAt = data.updatedAt as Timestamp | undefined;
    return {
      weights: valid,
      updatedByEmail: String(data.updatedByEmail ?? ''),
      updatedAtMs: updatedAt ? updatedAt.toMillis() : Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSimataWeightConfig(
  adminUser: User,
  weights: SimataWeightConfig,
): Promise<SavedWeightConfigRecord> {
  const check = validateWeightConfig(weights);
  if (!check.isValid) {
    throw new Error(check.errors.join(' '));
  }
  const path = 'appSettings/weightConfig';
  const updatedByEmail = normalizeEmail(adminUser.email || SUPER_ADMIN_EMAIL);
  try {
    await setDoc(doc(db, 'appSettings', 'weightConfig'), {
      yKinerjaUtama: weights.yKinerjaUtama,
      yPenghargaan: weights.yPenghargaan,
      yPenugasanTim: weights.yPenugasanTim,
      yUmpanBalik360: weights.yUmpanBalik360,
      xKompetensiAsesmen: weights.xKompetensiAsesmen,
      xPengembanganDiklat: weights.xPengembanganDiklat,
      xPengalamanJabatan: weights.xPengalamanJabatan,
      xPotensiCact: weights.xPotensiCact,
      xPendidikanFormal: weights.xPendidikanFormal,
      xKesesuaianBidang: weights.xKesesuaianBidang,
      xIntegritasDisiplin: weights.xIntegritasDisiplin,
      updatedByUid: adminUser.uid,
      updatedByEmail,
      updatedAt: serverTimestamp(),
    });
    return {
      weights: { ...weights },
      updatedByEmail,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
