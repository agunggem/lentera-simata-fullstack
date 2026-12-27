import { Router } from 'express';
import {
  MAX_BATCH_REGISTER_COUNT,
  isValidEmailFormat,
  normalizeEmail,
} from '../../src/lib/accessControl.ts';
import {
  asyncHandler,
  normalizeNip,
  requireAdmin,
  revokeAllUserSessions,
  toPublicUserPayload,
  validatePasswordStrength,
} from '../auth.ts';
import {
  type AppDatabase,
  type DbUserRow,
  generateId,
  hashPassword,
  sha256Hex,
} from '../db.ts';

function sanitizeStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

interface UpsertUserPayload {
  email?: unknown;
  fullName?: unknown;
  unitKerja?: unknown;
  notes?: unknown;
  role?: unknown;
  nip?: unknown;
  password?: unknown;
}

async function upsertUserRecord(
  db: AppDatabase,
  adminUid: string,
  adminEmail: string,
  payload: UpsertUserPayload,
): Promise<DbUserRow> {
  const email = typeof payload.email === 'string' ? normalizeEmail(payload.email) : '';
  if (!isValidEmailFormat(email)) {
    throw new Error('Format alamat email tidak valid.');
  }

  const isTargetSuper = email === db.superAdminEmail;
  const role: 'admin' | 'user' = isTargetSuper
    ? 'admin'
    : payload.role === 'admin'
      ? 'admin'
      : 'user';
  const fullName =
    sanitizeStr(payload.fullName, 120) ||
    email.split('@')[0].replace(/[._-]+/g, ' ').trim() ||
    'Pengguna ASN';
  const unitKerja = sanitizeStr(payload.unitKerja, 160);
  const notes = sanitizeStr(payload.notes, 240);
  const nip = normalizeNip(payload.nip);

  let passwordHash: string | null | undefined = undefined;
  if (typeof payload.password === 'string' && payload.password.trim().length > 0) {
    passwordHash = hashPassword(validatePasswordStrength(payload.password));
  }

  const emailHash = sha256Hex(email);
  const existing = await db.queryOne<DbUserRow>('SELECT * FROM users WHERE email_hash = ?', [
    emailHash,
  ]);

  if (nip) {
    const nipOwner = await db.queryOne<{ id: string }>('SELECT id FROM users WHERE nip = ?', [nip]);
    if (nipOwner && (!existing || nipOwner.id !== existing.id)) {
      throw new Error('NIP tersebut sudah digunakan oleh akun lain.');
    }
  }

  const now = Date.now();
  if (existing) {
    await db.execute(
      `UPDATE users
       SET full_name = ?, unit_kerja = ?, notes = ?, role = ?, status = 'active',
           nip = COALESCE(?, nip),
           password_hash = COALESCE(?, password_hash),
           updated_at_ms = ?
       WHERE id = ?`,
      [
        fullName,
        unitKerja,
        notes,
        existing.is_super_admin ? 'admin' : role,
        nip,
        passwordHash ?? null,
        now,
        existing.id,
      ],
    );
    return (await db.queryOne<DbUserRow>('SELECT * FROM users WHERE id = ?', [existing.id]))!;
  }

  const newId = generateId('usr');
  await db.execute(
    `INSERT INTO users (
      id, email, email_hash, nip, password_hash, full_name, unit_kerja, notes,
      role, status, is_super_admin, added_by_uid, added_by_email, created_at_ms, updated_at_ms
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?)`,
    [
      newId,
      email,
      emailHash,
      nip,
      passwordHash ?? null,
      fullName,
      unitKerja,
      notes,
      role,
      isTargetSuper ? 1 : 0,
      adminUid,
      adminEmail,
      now,
      now,
    ],
  );

  return (await db.queryOne<DbUserRow>('SELECT * FROM users WHERE id = ?', [newId]))!;
}

export function createAdminRouter(db: AppDatabase): Router {
  const router = Router();
  router.use(requireAdmin(db));

  router.get(
    '/users',
    asyncHandler(async (_req, res) => {
      const rows = await db.queryAll<DbUserRow>(
        'SELECT * FROM users ORDER BY is_super_admin DESC, updated_at_ms DESC LIMIT 500',
      );
      res.json({ users: rows.map(toPublicUserPayload) });
    }),
  );

  router.post(
    '/users',
    asyncHandler(async (req, res) => {
      const admin = req.authUser!;
      try {
        const saved = await upsertUserRecord(
          db,
          admin.uid,
          admin.email,
          (req.body ?? {}) as UpsertUserPayload,
        );
        res.status(201).json({ user: toPublicUserPayload(saved) });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Gagal mendaftarkan akun.',
        });
      }
    }),
  );

  router.post(
    '/users/batch',
    asyncHandler(async (req, res) => {
      const admin = req.authUser!;
      const body = req.body as { entries?: unknown };
      if (!Array.isArray(body?.entries)) {
        res.status(400).json({ error: 'Daftar akun batch wajib berupa array.' });
        return;
      }

      const succeeded: string[] = [];
      const failed: { email: string; reason: string }[] = [];

      for (const rawEntry of body.entries.slice(0, MAX_BATCH_REGISTER_COUNT)) {
        const entry = (rawEntry && typeof rawEntry === 'object' ? rawEntry : {}) as UpsertUserPayload;
        const email = typeof entry.email === 'string' ? normalizeEmail(entry.email) : '';
        try {
          await upsertUserRecord(db, admin.uid, admin.email, entry);
          succeeded.push(email);
        } catch (err) {
          failed.push({
            email: email || '(kosong)',
            reason: err instanceof Error ? err.message : 'Gagal menyimpan akun',
          });
        }
      }

      res.json({ succeeded, failed });
    }),
  );

  router.patch(
    '/users/:emailHash',
    asyncHandler(async (req, res) => {
      const emailHash = String(req.params.emailHash || '');
      const target = await db.queryOne<DbUserRow>('SELECT * FROM users WHERE email_hash = ?', [
        emailHash,
      ]);

      if (!target) {
        res.status(404).json({ error: 'Akun tidak ditemukan.' });
        return;
      }

      const body = (req.body ?? {}) as {
        fullName?: unknown;
        unitKerja?: unknown;
        notes?: unknown;
        nip?: unknown;
      };

      const fullName = sanitizeStr(body.fullName, 120) || target.full_name;
      const unitKerja = sanitizeStr(body.unitKerja, 160);
      const notes = sanitizeStr(body.notes, 240);

      let nextNip = target.nip;
      if (body.nip !== undefined) {
        try {
          nextNip = normalizeNip(body.nip);
        } catch (err) {
          res.status(400).json({
            error: err instanceof Error ? err.message : 'Format NIP tidak valid.',
          });
          return;
        }
        if (nextNip) {
          const clash = await db.queryOne<{ id: string }>(
            'SELECT id FROM users WHERE nip = ? AND id != ?',
            [nextNip, target.id],
          );
          if (clash) {
            res.status(409).json({ error: 'NIP tersebut sudah digunakan oleh akun lain.' });
            return;
          }
        }
      }

      const now = Date.now();
      await db.execute(
        `UPDATE users
         SET full_name = ?, unit_kerja = ?, notes = ?, nip = ?, updated_at_ms = ?
         WHERE id = ?`,
        [fullName, unitKerja, notes, nextNip, now, target.id],
      );

      const updated = (await db.queryOne<DbUserRow>('SELECT * FROM users WHERE id = ?', [
        target.id,
      ]))!;

      res.json({ user: toPublicUserPayload(updated) });
    }),
  );

  router.patch(
    '/users/:emailHash/status',
    asyncHandler(async (req, res) => {
      const emailHash = String(req.params.emailHash || '');
      const target = await db.queryOne<DbUserRow>('SELECT * FROM users WHERE email_hash = ?', [
        emailHash,
      ]);

      if (!target) {
        res.status(404).json({ error: 'Akun tidak ditemukan.' });
        return;
      }
      if (target.is_super_admin) {
        res
          .status(403)
          .json({ error: 'Akun Admin Utama dilindungi permanen dan tidak dapat dinonaktifkan.' });
        return;
      }

      const status = (req.body as { status?: unknown })?.status;
      if (status !== 'active' && status !== 'revoked') {
        res.status(400).json({ error: 'Status harus bernilai active atau revoked.' });
        return;
      }

      await db.execute('UPDATE users SET status = ?, updated_at_ms = ? WHERE id = ?', [
        status,
        Date.now(),
        target.id,
      ]);

      if (status === 'revoked') {
        await revokeAllUserSessions(db, target.id);
      }

      const updated = (await db.queryOne<DbUserRow>('SELECT * FROM users WHERE id = ?', [
        target.id,
      ]))!;
      res.json({ user: toPublicUserPayload(updated) });
    }),
  );

  router.patch(
    '/users/:emailHash/role',
    asyncHandler(async (req, res) => {
      const emailHash = String(req.params.emailHash || '');
      const target = await db.queryOne<DbUserRow>('SELECT * FROM users WHERE email_hash = ?', [
        emailHash,
      ]);

      if (!target) {
        res.status(404).json({ error: 'Akun tidak ditemukan.' });
        return;
      }
      if (target.is_super_admin) {
        res
          .status(403)
          .json({ error: 'Peran Admin Utama dilindungi permanen dan tidak dapat diubah.' });
        return;
      }

      const role = (req.body as { role?: unknown })?.role;
      if (role !== 'admin' && role !== 'user') {
        res.status(400).json({ error: 'Peran harus bernilai admin atau user.' });
        return;
      }

      await db.execute('UPDATE users SET role = ?, updated_at_ms = ? WHERE id = ?', [
        role,
        Date.now(),
        target.id,
      ]);

      const updated = (await db.queryOne<DbUserRow>('SELECT * FROM users WHERE id = ?', [
        target.id,
      ]))!;
      res.json({ user: toPublicUserPayload(updated) });
    }),
  );

  router.patch(
    '/users/:emailHash/password',
    asyncHandler(async (req, res) => {
      const emailHash = String(req.params.emailHash || '');
      const target = await db.queryOne<DbUserRow>('SELECT * FROM users WHERE email_hash = ?', [
        emailHash,
      ]);

      if (!target) {
        res.status(404).json({ error: 'Akun tidak ditemukan.' });
        return;
      }
      if (target.is_super_admin && req.authUser!.uid !== target.id) {
        res.status(403).json({
          error: 'Kata sandi Admin Utama hanya dapat diubah oleh Admin Utama sendiri.',
        });
        return;
      }

      let validPassword: string;
      try {
        validPassword = validatePasswordStrength((req.body as { password?: unknown })?.password);
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Kata sandi baru tidak valid.',
        });
        return;
      }

      await db.execute('UPDATE users SET password_hash = ?, updated_at_ms = ? WHERE id = ?', [
        hashPassword(validPassword),
        Date.now(),
        target.id,
      ]);
      await revokeAllUserSessions(db, target.id);

      res.json({ ok: true });
    }),
  );

  router.delete(
    '/users/:emailHash',
    asyncHandler(async (req, res) => {
      const emailHash = String(req.params.emailHash || '');
      const target = await db.queryOne<DbUserRow>('SELECT * FROM users WHERE email_hash = ?', [
        emailHash,
      ]);

      if (!target) {
        res.status(404).json({ error: 'Akun tidak ditemukan.' });
        return;
      }
      if (target.is_super_admin) {
        res
          .status(403)
          .json({ error: 'Akun Admin Utama dilindungi permanen dan tidak dapat dihapus.' });
        return;
      }
      if (target.id === req.authUser!.uid) {
        res
          .status(400)
          .json({ error: 'Anda tidak dapat menghapus akun Anda sendiri saat sedang masuk.' });
        return;
      }

      await db.execute('DELETE FROM users WHERE id = ?', [target.id]);
      res.json({ ok: true });
    }),
  );

  return router;
}
