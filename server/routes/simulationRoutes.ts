import { Router } from 'express';
import { type SavedEkinerjaSummary } from '../../src/lib/eKinerjaActionBuilder.ts';
import {
  DEFAULT_SIMULATION_INPUT,
  type AsnSimulationInput,
  type AssessmentMode,
  type KelompokJabatan,
  type MyAsnChecklistItem,
  type StatusAsn,
  type TipeInstansi,
} from '../../src/lib/simataEngine.ts';
import { asyncHandler, requireAuth } from '../auth.ts';
import {
  type AppDatabase,
  type DbSimulationRow,
  type DbUserDraftRow,
  generateId,
} from '../db.ts';

const VALID_CHECKLIST_IDS = new Set<MyAsnChecklistItem['id']>([
  'skp_ekinerja',
  'jp_diklat',
  'ijazah_gelar',
  'riwayat_jabatan',
  'penghargaan',
  'sk_tim_kerja',
  'hasil_asesmen',
]);

const VALID_STATUS_ASN = new Set<StatusAsn>(['PNS', 'PPPK']);
const VALID_KELOMPOK_JABATAN = new Set<KelompokJabatan>([
  'JPT',
  'Administrator',
  'Pengawas',
  'Fungsional',
  'Pelaksana',
]);
const VALID_TIPE_INSTANSI = new Set<TipeInstansi>(['Pusat', 'Daerah']);
const VALID_ASSESSMENT_MODE = new Set<AssessmentMode>(['resmi', 'estimasi']);
const VALID_SKP = new Set([
  'sangat_baik',
  'baik',
  'butuh_perbaikan',
  'kurang',
  'sangat_kurang',
]);
const VALID_PENDIDIKAN = new Set(['sma_d2', 'd3', 'd4_s1', 's2', 's3']);
const VALID_KESESUAIAN = new Set([
  'sangat_sesuai',
  'sesuai',
  'cukup_sesuai',
  'kurang_sesuai',
]);
const VALID_DISIPLIN = new Set([
  'bersih',
  'ringan',
  'sedang',
  'berat',
  'sedang_menjalani',
]);
const ISO_DATE_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const EVIDENCE_CODE_RE = /^[A-Za-z0-9_-]{1,24}$/;

function clamp(val: unknown, fallback: number, min: number, max: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function sanitizeStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function sanitizeChecklist(raw: unknown): MyAsnChecklistItem['id'][] {
  if (!Array.isArray(raw)) return [];
  const unique = Array.from(new Set(raw)).filter((item): item is MyAsnChecklistItem['id'] =>
    typeof item === 'string' && VALID_CHECKLIST_IDS.has(item as MyAsnChecklistItem['id']),
  );
  return unique.slice(0, 7);
}

function sanitizeSnapshot(raw: unknown): AsnSimulationInput['snapshot'] {
  const def = DEFAULT_SIMULATION_INPUT.snapshot;
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<AsnSimulationInput['snapshot']>;
  const rawKomp = Array.isArray(obj.rubrikKompetensi) ? obj.rubrikKompetensi : def.rubrikKompetensi;
  const rawPot = Array.isArray(obj.rubrikPotensi) ? obj.rubrikPotensi : def.rubrikPotensi;

  return {
    skpPredikat:
      typeof obj.skpPredikat === 'string' && VALID_SKP.has(obj.skpPredikat)
        ? (obj.skpPredikat as AsnSimulationInput['snapshot']['skpPredikat'])
        : def.skpPredikat,
    penghargaanScore: clamp(obj.penghargaanScore, def.penghargaanScore, 0, 100),
    timKerjaScore: clamp(obj.timKerjaScore, def.timKerjaScore, 0, 100),
    umpanBalik360Score: clamp(obj.umpanBalik360Score, def.umpanBalik360Score, 0, 100),
    kompetensiResmi: clamp(obj.kompetensiResmi, def.kompetensiResmi, 0, 100),
    potensiResmi: clamp(obj.potensiResmi, def.potensiResmi, 0, 100),
    rubrikKompetensi: [
      Math.round(clamp(rawKomp[0], 3, 1, 5)),
      Math.round(clamp(rawKomp[1], 3, 1, 5)),
      Math.round(clamp(rawKomp[2], 3, 1, 5)),
      Math.round(clamp(rawKomp[3], 3, 1, 5)),
    ],
    rubrikPotensi: [
      Math.round(clamp(rawPot[0], 3, 1, 5)),
      Math.round(clamp(rawPot[1], 3, 1, 5)),
      Math.round(clamp(rawPot[2], 3, 1, 5)),
      Math.round(clamp(rawPot[3], 3, 1, 5)),
    ],
    jpDiklat: clamp(obj.jpDiklat, def.jpDiklat, 0, 200),
    pengalamanJabatanScore: clamp(obj.pengalamanJabatanScore, def.pengalamanJabatanScore, 0, 100),
    pendidikan:
      typeof obj.pendidikan === 'string' && VALID_PENDIDIKAN.has(obj.pendidikan)
        ? (obj.pendidikan as AsnSimulationInput['snapshot']['pendidikan'])
        : def.pendidikan,
    kesesuaianBidang:
      typeof obj.kesesuaianBidang === 'string' && VALID_KESESUAIAN.has(obj.kesesuaianBidang)
        ? (obj.kesesuaianBidang as AsnSimulationInput['snapshot']['kesesuaianBidang'])
        : def.kesesuaianBidang,
    disiplinStatus:
      typeof obj.disiplinStatus === 'string' && VALID_DISIPLIN.has(obj.disiplinStatus)
        ? (obj.disiplinStatus as AsnSimulationInput['snapshot']['disiplinStatus'])
        : def.disiplinStatus,
  };
}

function sanitizeEkinerjaSummary(raw: unknown): SavedEkinerjaSummary | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const s = raw as Partial<SavedEkinerjaSummary>;
  const year = Math.round(clamp(s.year, 2026, 2024, 2035));
  const periodType = s.periodType === 'Tahunan' ? 'Tahunan' : 'Periodik';
  const periodName =
    sanitizeStr(s.periodName, 40) ||
    (periodType === 'Tahunan' ? `Tahunan ${year}` : 'Triwulanan 1');
  const rawCutoff = sanitizeStr(s.cutoffDate, 10);
  const cutoffDate = ISO_DATE_RE.test(rawCutoff) ? rawCutoff : `${year}-04-10`;
  const totalRhkCount = Math.round(clamp(s.totalRhkCount, 0, 0, 50));
  const auditedRhkCount = Math.round(clamp(s.auditedRhkCount, 0, 0, totalRhkCount));
  const realizationRatioPercent = Math.round(clamp(s.realizationRatioPercent, 0, 0, 200) * 10) / 10;
  const validEvidenceCodes = Array.isArray(s.validEvidenceCodes)
    ? Array.from(
        new Set(
          s.validEvidenceCodes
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
    myAsnSynced: Boolean(s.myAsnSynced),
    jfCreditConverted: Boolean(s.jfCreditConverted),
    tppVerified: Boolean(s.tppVerified),
  };
}

function mapSimulationRow(row: DbSimulationRow) {
  let inputSnapshot = DEFAULT_SIMULATION_INPUT.snapshot;
  let myAsnChecklist: MyAsnChecklistItem['id'][] = [];
  let ekinerjaSummary: SavedEkinerjaSummary | undefined;

  try {
    inputSnapshot = JSON.parse(row.input_snapshot_json);
  } catch {
    // keep default
  }
  try {
    myAsnChecklist = JSON.parse(row.my_asn_checklist_json);
  } catch {
    // keep empty
  }
  if (row.ekinerja_summary_json) {
    try {
      ekinerjaSummary = JSON.parse(row.ekinerja_summary_json);
    } catch {
      ekinerjaSummary = undefined;
    }
  }

  return {
    id: row.id,
    ownerUid: row.owner_uid,
    label: row.label,
    pegawaiName: row.pegawai_name,
    statusAsn: row.status_asn as StatusAsn,
    kelompokJabatan: row.kelompok_jabatan as KelompokJabatan,
    jenjangFungsional: row.jenjang_fungsional,
    tipeInstansi: row.tipe_instansi as TipeInstansi,
    assessmentMode: row.assessment_mode as AssessmentMode,
    scoreX: Number(row.score_x),
    scoreY: Number(row.score_y),
    talentScore: Number(row.talent_score),
    boxNumber: Number(row.box_number),
    isEstimated: Boolean(row.is_estimated),
    confidenceScore: Number(row.confidence_score),
    inputSnapshot,
    myAsnChecklist,
    ekinerjaSummary,
    createdAtMs: Number(row.created_at_ms),
    updatedAtMs: Number(row.updated_at_ms),
  };
}

function parseSimulationBody(body: Record<string, unknown>) {
  const rawInput = (body.input && typeof body.input === 'object' ? body.input : body) as Record<
    string,
    unknown
  >;
  const rawResult = (body.result && typeof body.result === 'object'
    ? body.result
    : body) as Record<string, unknown>;

  const label = sanitizeStr(rawInput.label, 120) || 'Simulasi 9-Box SIMATA';
  const pegawaiName = sanitizeStr(rawInput.pegawaiName, 100);
  const statusAsn: StatusAsn = VALID_STATUS_ASN.has(rawInput.statusAsn as StatusAsn)
    ? (rawInput.statusAsn as StatusAsn)
    : 'PNS';
  const kelompokJabatan: KelompokJabatan = VALID_KELOMPOK_JABATAN.has(
    rawInput.kelompokJabatan as KelompokJabatan,
  )
    ? (rawInput.kelompokJabatan as KelompokJabatan)
    : 'Fungsional';
  const jenjangFungsional = sanitizeStr(rawInput.jenjangFungsional, 60);
  const tipeInstansi: TipeInstansi = VALID_TIPE_INSTANSI.has(rawInput.tipeInstansi as TipeInstansi)
    ? (rawInput.tipeInstansi as TipeInstansi)
    : 'Daerah';
  const assessmentMode: AssessmentMode = VALID_ASSESSMENT_MODE.has(
    rawInput.assessmentMode as AssessmentMode,
  )
    ? (rawInput.assessmentMode as AssessmentMode)
    : 'estimasi';

  const inputSnapshot = sanitizeSnapshot(rawInput.snapshot ?? rawInput.inputSnapshot);
  const myAsnChecklist = sanitizeChecklist(body.checklist ?? body.myAsnChecklist);
  const ekinerjaSummary = sanitizeEkinerjaSummary(body.ekinerjaSummary);

  const scoreX = clamp(rawResult.scoreX, 0, 0, 100);
  const scoreY = clamp(rawResult.scoreY, 0, 0, 100);
  const talentScore = clamp(rawResult.talentScore, 0, 0, 100);
  const boxNumber = Math.round(clamp(rawResult.boxNumber, 5, 1, 9));
  const isEstimated = Boolean(rawResult.isEstimated);
  const confidenceScore = Math.round(clamp(rawResult.confidenceScore, isEstimated ? 55 : 85, 0, 100));

  return {
    label,
    pegawaiName,
    statusAsn,
    kelompokJabatan,
    jenjangFungsional,
    tipeInstansi,
    assessmentMode,
    scoreX,
    scoreY,
    talentScore,
    boxNumber,
    isEstimated,
    confidenceScore,
    inputSnapshot,
    myAsnChecklist,
    ekinerjaSummary,
  };
}

export function createSimulationRouter(db: AppDatabase): Router {
  const router = Router();
  router.use(requireAuth(db));

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const uid = req.authUser!.uid;
      const rows = await db.queryAll<DbSimulationRow>(
        `SELECT * FROM simulations
         WHERE owner_uid = ?
         ORDER BY updated_at_ms DESC
         LIMIT 50`,
        [uid],
      );

      res.json({ records: rows.map(mapSimulationRow) });
    }),
  );

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const uid = req.authUser!.uid;
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const parsed = parseSimulationBody(body);
      const id = generateId('sim');
      const now = Date.now();

      await db.execute(
        `INSERT INTO simulations (
          id, owner_uid, label, pegawai_name, status_asn, kelompok_jabatan, jenjang_fungsional,
          tipe_instansi, assessment_mode, score_x, score_y, talent_score, box_number,
          is_estimated, confidence_score, input_snapshot_json, my_asn_checklist_json,
          ekinerja_summary_json, supplemental_json, created_at_ms, updated_at_ms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
        [
          id,
          uid,
          parsed.label,
          parsed.pegawaiName,
          parsed.statusAsn,
          parsed.kelompokJabatan,
          parsed.jenjangFungsional,
          parsed.tipeInstansi,
          parsed.assessmentMode,
          parsed.scoreX,
          parsed.scoreY,
          parsed.talentScore,
          parsed.boxNumber,
          parsed.isEstimated ? 1 : 0,
          parsed.confidenceScore,
          JSON.stringify(parsed.inputSnapshot),
          JSON.stringify(parsed.myAsnChecklist),
          parsed.ekinerjaSummary ? JSON.stringify(parsed.ekinerjaSummary) : null,
          now,
          now,
        ],
      );

      const saved = (await db.queryOne<DbSimulationRow>('SELECT * FROM simulations WHERE id = ?', [
        id,
      ]))!;

      res.status(201).json({ id, record: mapSimulationRow(saved) });
    }),
  );

  router.put(
    '/:id',
    asyncHandler(async (req, res) => {
      const uid = req.authUser!.uid;
      const simId = String(req.params.id || '');
      const existing = await db.queryOne<{ id: string }>(
        'SELECT id FROM simulations WHERE id = ? AND owner_uid = ?',
        [simId, uid],
      );

      if (!existing) {
        res.status(404).json({ error: 'Riwayat simulasi tidak ditemukan.' });
        return;
      }

      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const parsed = parseSimulationBody(body);
      const now = Date.now();

      await db.execute(
        `UPDATE simulations
         SET label = ?, pegawai_name = ?, status_asn = ?, kelompok_jabatan = ?,
             jenjang_fungsional = ?, tipe_instansi = ?, assessment_mode = ?,
             score_x = ?, score_y = ?, talent_score = ?, box_number = ?,
             is_estimated = ?, confidence_score = ?, input_snapshot_json = ?,
             my_asn_checklist_json = ?, ekinerja_summary_json = ?, updated_at_ms = ?
         WHERE id = ? AND owner_uid = ?`,
        [
          parsed.label,
          parsed.pegawaiName,
          parsed.statusAsn,
          parsed.kelompokJabatan,
          parsed.jenjangFungsional,
          parsed.tipeInstansi,
          parsed.assessmentMode,
          parsed.scoreX,
          parsed.scoreY,
          parsed.talentScore,
          parsed.boxNumber,
          parsed.isEstimated ? 1 : 0,
          parsed.confidenceScore,
          JSON.stringify(parsed.inputSnapshot),
          JSON.stringify(parsed.myAsnChecklist),
          parsed.ekinerjaSummary ? JSON.stringify(parsed.ekinerjaSummary) : null,
          now,
          simId,
          uid,
        ],
      );

      const saved = (await db.queryOne<DbSimulationRow>('SELECT * FROM simulations WHERE id = ?', [
        simId,
      ]))!;

      res.json({ id: simId, record: mapSimulationRow(saved) });
    }),
  );

  router.patch(
    '/:id/checklist',
    asyncHandler(async (req, res) => {
      const uid = req.authUser!.uid;
      const simId = String(req.params.id || '');
      const existing = await db.queryOne<{ id: string }>(
        'SELECT id FROM simulations WHERE id = ? AND owner_uid = ?',
        [simId, uid],
      );

      if (!existing) {
        res.status(404).json({ error: 'Riwayat simulasi tidak ditemukan.' });
        return;
      }

      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
        checklist?: unknown;
      };
      const checklist = sanitizeChecklist(body.checklist);
      const now = Date.now();

      await db.execute(
        'UPDATE simulations SET my_asn_checklist_json = ?, updated_at_ms = ? WHERE id = ? AND owner_uid = ?',
        [JSON.stringify(checklist), now, simId, uid],
      );

      res.json({ ok: true, checklist });
    }),
  );

  router.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      const uid = req.authUser!.uid;
      const simId = String(req.params.id || '');
      const result = await db.execute(
        'DELETE FROM simulations WHERE id = ? AND owner_uid = ?',
        [simId, uid],
      );

      if (result.changes === 0) {
        res.status(404).json({ error: 'Riwayat simulasi tidak ditemukan.' });
        return;
      }
      res.json({ ok: true });
    }),
  );

  return router;
}

export function createDraftsRouter(db: AppDatabase): Router {
  const router = Router();
  router.use(requireAuth(db));

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const uid = req.authUser!.uid;
      const row = await db.queryOne<DbUserDraftRow>('SELECT * FROM user_drafts WHERE user_id = ?', [
        uid,
      ]);

      if (!row) {
        res.json({ simulatorDraft: null, ekinerjaWorkspace: null, updatedAtMs: null });
        return;
      }

      let simulatorDraft = null;
      let ekinerjaWorkspace = null;
      try {
        if (row.simulator_draft_json) simulatorDraft = JSON.parse(row.simulator_draft_json);
      } catch {
        simulatorDraft = null;
      }
      try {
        if (row.ekinerja_workspace_json) ekinerjaWorkspace = JSON.parse(row.ekinerja_workspace_json);
      } catch {
        ekinerjaWorkspace = null;
      }

      res.json({
        simulatorDraft,
        ekinerjaWorkspace,
        updatedAtMs: Number(row.updated_at_ms),
      });
    }),
  );

  router.put(
    '/',
    asyncHandler(async (req, res) => {
      const uid = req.authUser!.uid;
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
        simulatorDraft?: unknown;
        ekinerjaWorkspace?: unknown;
      };

      const existing = await db.queryOne<DbUserDraftRow>(
        'SELECT * FROM user_drafts WHERE user_id = ?',
        [uid],
      );

      const nextSimJson =
        body.simulatorDraft !== undefined
          ? JSON.stringify(body.simulatorDraft)
          : (existing?.simulator_draft_json ?? null);
      const nextEkJson =
        body.ekinerjaWorkspace !== undefined
          ? JSON.stringify(body.ekinerjaWorkspace)
          : (existing?.ekinerja_workspace_json ?? null);

      if ((nextSimJson?.length ?? 0) > 100_000 || (nextEkJson?.length ?? 0) > 200_000) {
        res.status(413).json({ error: 'Ukuran draf melebihi batas maksimum.' });
        return;
      }

      const now = Date.now();
      await db.execute(
        `INSERT INTO user_drafts (user_id, simulator_draft_json, ekinerja_workspace_json, updated_at_ms)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           simulator_draft_json = excluded.simulator_draft_json,
           ekinerja_workspace_json = excluded.ekinerja_workspace_json,
           updated_at_ms = excluded.updated_at_ms`,
        [uid, nextSimJson, nextEkJson, now],
      );

      res.json({ ok: true, updatedAtMs: now });
    }),
  );

  return router;
}
