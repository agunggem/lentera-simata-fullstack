import { Router } from 'express';
import {
  DEFAULT_SIMATA_WEIGHTS,
  validateWeightConfig,
  type SimataWeightConfig,
} from '../../src/lib/talentAnalyticsV221.ts';
import { asyncHandler, requireAdmin, requireAuth } from '../auth.ts';
import { type AppDatabase, type DbAppSettingRow } from '../db.ts';

function parseWeights(raw: unknown): SimataWeightConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<SimataWeightConfig>;
  return {
    yKinerjaUtama: Number(r.yKinerjaUtama ?? DEFAULT_SIMATA_WEIGHTS.yKinerjaUtama),
    yPenghargaan: Number(r.yPenghargaan ?? DEFAULT_SIMATA_WEIGHTS.yPenghargaan),
    yPenugasanTim: Number(r.yPenugasanTim ?? DEFAULT_SIMATA_WEIGHTS.yPenugasanTim),
    yUmpanBalik360: Number(r.yUmpanBalik360 ?? DEFAULT_SIMATA_WEIGHTS.yUmpanBalik360),
    xKompetensiAsesmen: Number(r.xKompetensiAsesmen ?? DEFAULT_SIMATA_WEIGHTS.xKompetensiAsesmen),
    xPengembanganDiklat: Number(r.xPengembanganDiklat ?? DEFAULT_SIMATA_WEIGHTS.xPengembanganDiklat),
    xPengalamanJabatan: Number(r.xPengalamanJabatan ?? DEFAULT_SIMATA_WEIGHTS.xPengalamanJabatan),
    xPotensiCact: Number(r.xPotensiCact ?? DEFAULT_SIMATA_WEIGHTS.xPotensiCact),
    xPendidikanFormal: Number(r.xPendidikanFormal ?? DEFAULT_SIMATA_WEIGHTS.xPendidikanFormal),
    xKesesuaianBidang: Number(r.xKesesuaianBidang ?? DEFAULT_SIMATA_WEIGHTS.xKesesuaianBidang),
    xIntegritasDisiplin: Number(r.xIntegritasDisiplin ?? DEFAULT_SIMATA_WEIGHTS.xIntegritasDisiplin),
  };
}

export function createSettingsRouter(db: AppDatabase): Router {
  const router = Router();

  router.get(
    '/weights',
    requireAuth(db),
    asyncHandler(async (_req, res) => {
      const row = await db.queryOne<DbAppSettingRow>(
        'SELECT * FROM app_settings WHERE setting_key = ?',
        ['weightConfig'],
      );

      if (!row) {
        res.json({ config: null });
        return;
      }

      try {
        const parsed = parseWeights(JSON.parse(row.value_json));
        const valid = parsed && validateWeightConfig(parsed).isValid ? parsed : DEFAULT_SIMATA_WEIGHTS;
        res.json({
          config: {
            weights: valid,
            updatedByEmail: row.updated_by_email,
            updatedAtMs: Number(row.updated_at_ms),
          },
        });
      } catch {
        res.json({ config: null });
      }
    }),
  );

  router.put(
    '/weights',
    requireAdmin(db),
    asyncHandler(async (req, res) => {
      const admin = req.authUser!;
      const body = (req.body ?? {}) as { weights?: unknown };
      const candidate = parseWeights(body.weights ?? body);
      if (!candidate) {
        res.status(400).json({ error: 'Payload konfigurasi bobot tidak valid.' });
        return;
      }

      const check = validateWeightConfig(candidate);
      if (!check.isValid) {
        res.status(400).json({ error: check.errors.join(' ') });
        return;
      }

      const now = Date.now();
      await db.execute(
        `INSERT INTO app_settings (setting_key, value_json, updated_by_uid, updated_by_email, updated_at_ms)
         VALUES ('weightConfig', ?, ?, ?, ?)
         ON CONFLICT(setting_key) DO UPDATE SET
           value_json = excluded.value_json,
           updated_by_uid = excluded.updated_by_uid,
           updated_by_email = excluded.updated_by_email,
           updated_at_ms = excluded.updated_at_ms`,
        [JSON.stringify(candidate), admin.uid, admin.email, now],
      );

      res.json({
        config: {
          weights: candidate,
          updatedByEmail: admin.email,
          updatedAtMs: now,
        },
      });
    }),
  );

  return router;
}
