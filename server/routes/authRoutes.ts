import { Router, type Response } from 'express';
import { isValidEmailFormat, normalizeEmail } from '../../src/lib/accessControl.ts';
import {
  asyncHandler,
  checkAuthRateLimit,
  clearSessionCookie,
  createUserSession,
  normalizeNip,
  requireAuth,
  resolveAuthUser,
  revokeAllUserSessions,
  revokeSessionById,
  setSessionCookie,
  toPublicUserPayload,
  validatePasswordStrength,
} from '../auth.ts';
import {
  type AppDatabase,
  type DbUserRow,
  generateId,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from '../db.ts';

function buildAccessStateFromUser(row: DbUserRow) {
  const pub = toPublicUserPayload(row);
  return {
    status: pub.status === 'revoked' ? ('revoked' as const) : ('authorized' as const),
    role: pub.role,
    isSuperAdmin: pub.isSuperAdmin,
    record: {
      emailHash: pub.emailHash,
      email: pub.email,
      nip: pub.nip,
      fullName: pub.fullName,
      unitKerja: pub.unitKerja,
      notes: pub.notes,
      role: pub.role,
      status: pub.status,
      hasPassword: pub.hasPassword,
      addedByUid: pub.addedByUid,
      addedByEmail: pub.addedByEmail,
      createdAtMs: pub.createdAtMs,
      updatedAtMs: pub.updatedAtMs,
    },
  };
}

function isSelfRegistrationAllowed(): boolean {
  return process.env.ALLOW_SELF_REGISTRATION !== 'false';
}

function sendAuthResponse(res: Response, row: DbUserRow, statusCode = 200) {
  const pub = toPublicUserPayload(row);
  res.status(statusCode).json({
    authenticated: true,
    allowSelfRegistration: isSelfRegistrationAllowed(),
    user: {
      uid: pub.uid,
      email: pub.email,
      nip: pub.nip,
      displayName: pub.fullName,
      unitKerja: pub.unitKerja,
      role: pub.role,
      status: pub.status,
      isSuperAdmin: pub.isSuperAdmin,
    },
    accessState: buildAccessStateFromUser(row),
  });
}

export function createAuthRouter(db: AppDatabase): Router {
  const router = Router();

  router.get(
    '/me',
    asyncHandler(async (req, res) => {
      const authUser = await resolveAuthUser(req, db);
      if (!authUser) {
        res.json({
          authenticated: false,
          allowSelfRegistration: isSelfRegistrationAllowed(),
          user: null,
          accessState: null,
        });
        return;
      }
      const row = await db.queryOne<DbUserRow>('SELECT * FROM users WHERE id = ?', [authUser.uid]);
      if (!row) {
        clearSessionCookie(res);
        res.json({
          authenticated: false,
          allowSelfRegistration: isSelfRegistrationAllowed(),
          user: null,
          accessState: null,
        });
        return;
      }
      sendAuthResponse(res, row, 200);
    }),
  );

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      if (!checkAuthRateLimit(clientIp)) {
        res.status(429).json({
          error: 'Terlalu banyak percobaan masuk. Silakan tunggu beberapa menit lalu coba kembali.',
        });
        return;
      }

      const body = req.body as { identifier?: unknown; email?: unknown; password?: unknown };
      const rawIdentifier =
        typeof body?.identifier === 'string'
          ? body.identifier.trim()
          : typeof body?.email === 'string'
            ? body.email.trim()
            : '';
      const password = typeof body?.password === 'string' ? body.password : '';

      if (!rawIdentifier || !password) {
        res.status(400).json({
          error: 'Email atau NIP dan kata sandi wajib diisi.',
        });
        return;
      }

      const isEmail = rawIdentifier.includes('@');
      let row: DbUserRow | undefined;

      if (isEmail) {
        const normalized = normalizeEmail(rawIdentifier);
        row = await db.queryOne<DbUserRow>('SELECT * FROM users WHERE email = ?', [normalized]);
      } else {
        const nipDigits = rawIdentifier.replace(/[\s.-]+/g, '');
        row = await db.queryOne<DbUserRow>('SELECT * FROM users WHERE nip = ?', [nipDigits]);
      }

      if (!row) {
        res.status(401).json({
          error: 'Email/NIP atau kata sandi tidak valid.',
        });
        return;
      }

      if (!row.password_hash) {
        res.status(403).json({
          code: 'PASSWORD_NOT_SET',
          error:
            'Akun Anda sudah didaftarkan oleh Administrator namun belum memiliki kata sandi. Silakan buka tab "Daftar / Aktivasi Akun" untuk membuat kata sandi pertama Anda.',
        });
        return;
      }

      if (!verifyPassword(password, row.password_hash)) {
        res.status(401).json({
          error: 'Email/NIP atau kata sandi tidak valid.',
        });
        return;
      }

      if (!row.is_super_admin && row.status === 'revoked') {
        res.status(403).json({
          code: 'ACCOUNT_REVOKED',
          error:
            'Akses akun Anda sedang dinonaktifkan oleh Administrator. Hubungi Administrator instansi untuk mengaktifkan kembali.',
        });
        return;
      }

      const session = await createUserSession(db, row);
      setSessionCookie(res, session.token);
      sendAuthResponse(res, row, 200);
    }),
  );

  router.post(
    '/register',
    asyncHandler(async (req, res) => {
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      if (!checkAuthRateLimit(clientIp)) {
        res.status(429).json({
          error: 'Terlalu banyak permintaan pendaftaran. Silakan tunggu beberapa menit.',
        });
        return;
      }

      const body = req.body as {
        email?: unknown;
        nip?: unknown;
        fullName?: unknown;
        unitKerja?: unknown;
        password?: unknown;
      };

      const rawEmail = typeof body?.email === 'string' ? normalizeEmail(body.email) : '';
      if (!isValidEmailFormat(rawEmail)) {
        res.status(400).json({ error: 'Format alamat email tidak valid.' });
        return;
      }

      const fullName =
        typeof body?.fullName === 'string' ? body.fullName.trim().slice(0, 120) : '';
      if (fullName.length < 2) {
        res.status(400).json({ error: 'Nama lengkap pegawai minimal 2 karakter.' });
        return;
      }

      const unitKerja =
        typeof body?.unitKerja === 'string' ? body.unitKerja.trim().slice(0, 160) : '';

      let nip: string | null = null;
      try {
        nip = normalizeNip(body?.nip);
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Format NIP tidak valid.',
        });
        return;
      }

      let validPassword: string;
      try {
        validPassword = validatePasswordStrength(body?.password);
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Kata sandi tidak memenuhi syarat.',
        });
        return;
      }

      const existingByEmail = await db.queryOne<DbUserRow>('SELECT * FROM users WHERE email = ?', [
        rawEmail,
      ]);

      if (nip) {
        const existingByNip = await db.queryOne<{ id: string }>(
          'SELECT id FROM users WHERE nip = ?',
          [nip],
        );
        if (existingByNip && (!existingByEmail || existingByNip.id !== existingByEmail.id)) {
          res.status(409).json({
            error: 'NIP tersebut sudah digunakan oleh akun lain.',
          });
          return;
        }
      }

      const now = Date.now();
      const passwordHash = hashPassword(validPassword);

      // Case 1: Pre-registered by Admin (no password yet) -> activate account
      if (existingByEmail) {
        if (existingByEmail.password_hash) {
          res.status(409).json({
            error: 'Alamat email ini sudah terdaftar. Silakan masuk menggunakan kata sandi Anda.',
          });
          return;
        }

        await db.execute(
          `UPDATE users
           SET password_hash = ?,
               nip = COALESCE(?, nip),
               full_name = CASE WHEN length(trim(?)) > 0 THEN ? ELSE full_name END,
               unit_kerja = CASE WHEN length(trim(?)) > 0 THEN ? ELSE unit_kerja END,
               updated_at_ms = ?
           WHERE id = ?`,
          [passwordHash, nip, fullName, fullName, unitKerja, unitKerja, now, existingByEmail.id],
        );

        const updated = (await db.queryOne<DbUserRow>('SELECT * FROM users WHERE id = ?', [
          existingByEmail.id,
        ]))!;

        if (!updated.is_super_admin && updated.status === 'revoked') {
          res.status(403).json({
            code: 'ACCOUNT_REVOKED',
            error:
              'Kata sandi berhasil disimpan, namun akun Anda saat ini berstatus nonaktif. Hubungi Administrator untuk mengaktifkan akses.',
          });
          return;
        }

        const session = await createUserSession(db, updated);
        setSessionCookie(res, session.token);
        sendAuthResponse(res, updated, 200);
        return;
      }

      // Case 2: Brand-new self-registration
      if (process.env.ALLOW_SELF_REGISTRATION === 'false') {
        res.status(403).json({
          error:
            'Pendaftaran mandiri sedang ditutup. Hubungi Administrator agar alamat email Anda didaftarkan terlebih dahulu.',
        });
        return;
      }

      const newId = generateId('usr');
      const emailHash = sha256Hex(rawEmail);
      await db.execute(
        `INSERT INTO users (
          id, email, email_hash, nip, password_hash, full_name, unit_kerja, notes,
          role, status, is_super_admin, added_by_uid, added_by_email, created_at_ms, updated_at_ms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, '', 'user', 'active', 0, ?, ?, ?, ?)`,
        [
          newId,
          rawEmail,
          emailHash,
          nip,
          passwordHash,
          fullName,
          unitKerja,
          newId,
          rawEmail,
          now,
          now,
        ],
      );

      const created = (await db.queryOne<DbUserRow>('SELECT * FROM users WHERE id = ?', [newId]))!;
      const session = await createUserSession(db, created);
      setSessionCookie(res, session.token);
      sendAuthResponse(res, created, 201);
    }),
  );

  router.post(
    '/logout',
    asyncHandler(async (req, res) => {
      const authUser = await resolveAuthUser(req, db);
      if (authUser) {
        await revokeSessionById(db, authUser.sessionId);
      }
      clearSessionCookie(res);
      res.json({ ok: true });
    }),
  );

  router.post(
    '/change-password',
    requireAuth(db),
    asyncHandler(async (req, res) => {
      const authUser = req.authUser!;
      const body = req.body as { currentPassword?: unknown; newPassword?: unknown };
      const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';

      let newPassword: string;
      try {
        newPassword = validatePasswordStrength(body?.newPassword);
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Kata sandi baru tidak valid.',
        });
        return;
      }

      const row = await db.queryOne<DbUserRow>('SELECT * FROM users WHERE id = ?', [authUser.uid]);
      if (!row || !verifyPassword(currentPassword, row.password_hash)) {
        res.status(400).json({ error: 'Kata sandi saat ini tidak sesuai.' });
        return;
      }

      const now = Date.now();
      await db.execute('UPDATE users SET password_hash = ?, updated_at_ms = ? WHERE id = ?', [
        hashPassword(newPassword),
        now,
        row.id,
      ]);

      await revokeAllUserSessions(db, row.id);
      const freshRow = (await db.queryOne<DbUserRow>('SELECT * FROM users WHERE id = ?', [row.id]))!;
      const session = await createUserSession(db, freshRow);
      setSessionCookie(res, session.token);

      res.json({ ok: true, message: 'Kata sandi berhasil diperbarui.' });
    }),
  );

  return router;
}
