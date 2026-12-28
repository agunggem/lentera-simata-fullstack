import assert from 'node:assert/strict';
import { type AddressInfo } from 'node:net';
import test from 'node:test';
import { DEFAULT_SIMULATION_INPUT } from '../src/lib/simataEngine.ts';
import { DEFAULT_SIMATA_WEIGHTS } from '../src/lib/talentAnalyticsV221.ts';
import { createApp } from './app.ts';
import { convertPlaceholdersToPg, createDatabase, resolvePostgresUrl } from './db.ts';

test('resolvePostgresUrl supports quoted URLs and Vercel prefixed Marketplace env vars', () => {
  assert.equal(
    resolvePostgresUrl({ DATABASE_URL: '"postgresql://u:p@host:5432/db"' }),
    'postgresql://u:p@host:5432/db',
  );
  assert.equal(
    resolvePostgresUrl({ STORAGE_POSTGRES_URL: 'postgres://u:p@host:6543/postgres' }),
    'postgres://u:p@host:6543/postgres',
  );
  assert.equal(resolvePostgresUrl({ DATABASE_URL: 'https://abc.supabase.co' }), null);
});

test('convertPlaceholdersToPg converts ? placeholders to $1..$n safely', () => {
  assert.equal(
    convertPlaceholdersToPg("SELECT * FROM users WHERE email = ? AND notes != 'siapa?' AND role = ?"),
    "SELECT * FROM users WHERE email = $1 AND notes != 'siapa?' AND role = $2",
  );
  assert.equal(
    convertPlaceholdersToPg("SELECT 'it''s ok?' AS q, ? AS a, ? AS b"),
    "SELECT 'it''s ok?' AS q, $1 AS a, $2 AS b",
  );
});

function extractCookie(res: Response): string {
  const raw = res.headers.get('set-cookie') || '';
  return raw.split(';')[0] || '';
}

test('Full-stack API end-to-end: Auth, RBAC, Admin, Simulations, Drafts, Weights', async () => {
  const db = createDatabase(':memory:');
  const app = createApp(db);

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const req = async (
    path: string,
    opts: { method?: string; cookie?: string; body?: unknown } = {},
  ) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (opts.cookie) headers.Cookie = opts.cookie;
    const res = await fetch(`${baseUrl}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    const json = (await res.json()) as Record<string, unknown>;
    return { res, json, cookie: extractCookie(res) };
  };

  try {
    // 1. Health check
    const health = await req('/api/health');
    assert.equal(health.res.status, 200);
    assert.equal(health.json.status, 'ok');
    assert.equal(health.json.mode, 'fullstack-sqlite');
    assert.equal(health.json.usersCount, 1);

    // 2. Unauthenticated check
    const meAnon = await req('/api/auth/me');
    assert.equal(meAnon.res.status, 200);
    assert.equal(meAnon.json.authenticated, false);

    // 3. Super Admin login
    const adminLogin = await req('/api/auth/login', {
      method: 'POST',
      body: { identifier: db.superAdminEmail, password: process.env.ADMIN_PASSWORD || 'AdminSimata2026!' },
    });
    assert.equal(adminLogin.res.status, 200);
    assert.ok(adminLogin.cookie.startsWith('lentera_session='));
    const adminCookie = adminLogin.cookie;

    const adminMe = await req('/api/auth/me', { cookie: adminCookie });
    assert.equal(adminMe.json.authenticated, true);
    assert.equal((adminMe.json.user as { role: string }).role, 'admin');

    // 4. ASN Self-Registration with Email + NIP
    const regAsn = await req('/api/auth/register', {
      method: 'POST',
      body: {
        email: 'rina.wijayanti@instansi.go.id',
        nip: '199005152015032001',
        fullName: 'Rina Wijayanti, S.AP',
        unitKerja: 'Biro SDM',
        password: 'PasswordAsn2026!',
      },
    });
    assert.equal(regAsn.res.status, 201);
    const asnCookie = regAsn.cookie;
    assert.ok(asnCookie.startsWith('lentera_session='));

    // 5. Login with NIP works
    const nipLogin = await req('/api/auth/login', {
      method: 'POST',
      body: { identifier: '199005152015032001', password: 'PasswordAsn2026!' },
    });
    assert.equal(nipLogin.res.status, 200);
    assert.equal((nipLogin.json.user as { email: string }).email, 'rina.wijayanti@instansi.go.id');

    // 6. RBAC: ASN cannot access admin routes or save weights
    const asnAdminCheck = await req('/api/admin/users', { cookie: asnCookie });
    assert.equal(asnAdminCheck.res.status, 403);

    const asnWeightsPut = await req('/api/settings/weights', {
      method: 'PUT',
      cookie: asnCookie,
      body: { weights: DEFAULT_SIMATA_WEIGHTS },
    });
    assert.equal(asnWeightsPut.res.status, 403);

    // 7. Admin pre-registers user without password, then user activates via /api/auth/register
    const preReg = await req('/api/admin/users', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        email: 'budi.santoso@instansi.go.id',
        fullName: 'Budi Santoso',
        unitKerja: 'BKD Provinsi',
        role: 'user',
      },
    });
    assert.equal(preReg.res.status, 201);
    const budiHash = (preReg.json.user as { emailHash: string }).emailHash;

    // Login before setting password gives 403 PASSWORD_NOT_SET
    const budiEarlyLogin = await req('/api/auth/login', {
      method: 'POST',
      body: { identifier: 'budi.santoso@instansi.go.id', password: 'PasswordBudi2026!' },
    });
    assert.equal(budiEarlyLogin.res.status, 403);
    assert.equal(budiEarlyLogin.json.code, 'PASSWORD_NOT_SET');

    // Activate password via register
    const budiActivate = await req('/api/auth/register', {
      method: 'POST',
      body: {
        email: 'budi.santoso@instansi.go.id',
        fullName: 'Budi Santoso, M.Si',
        password: 'PasswordBudi2026!',
      },
    });
    assert.equal(budiActivate.res.status, 200);
    const budiCookie = budiActivate.cookie;

    // 8. Simulations CRUD & ownership isolation
    const createSim = await req('/api/simulations', {
      method: 'POST',
      cookie: asnCookie,
      body: {
        input: { ...DEFAULT_SIMULATION_INPUT, label: 'Simulasi TW1 2026' },
        result: {
          scoreX: 82.5,
          scoreY: 85.0,
          talentScore: 83.75,
          boxNumber: 9,
          isEstimated: false,
          confidenceScore: 95,
        },
        checklist: ['skp_ekinerja', 'jp_diklat'],
      },
    });
    assert.equal(createSim.res.status, 201);
    const simId = String(createSim.json.id);

    // List ASN's simulations
    const listSim = await req('/api/simulations', { cookie: asnCookie });
    assert.equal(listSim.res.status, 200);
    assert.equal((listSim.json.records as unknown[]).length, 1);

    // Budi cannot delete Rina's simulation
    const crossDelete = await req(`/api/simulations/${simId}`, {
      method: 'DELETE',
      cookie: budiCookie,
    });
    assert.equal(crossDelete.res.status, 404);

    // Checklist patch
    const patchCheck = await req(`/api/simulations/${simId}/checklist`, {
      method: 'PATCH',
      cookie: asnCookie,
      body: { checklist: ['skp_ekinerja', 'jp_diklat', 'penghargaan'] },
    });
    assert.equal(patchCheck.res.status, 200);

    // Delete own simulation
    const ownDelete = await req(`/api/simulations/${simId}`, {
      method: 'DELETE',
      cookie: asnCookie,
    });
    assert.equal(ownDelete.res.status, 200);

    // 9. Drafts sync
    const saveDraft = await req('/api/drafts', {
      method: 'PUT',
      cookie: asnCookie,
      body: {
        simulatorDraft: { input: DEFAULT_SIMULATION_INPUT },
        ekinerjaWorkspace: { phase: 'pra' },
      },
    });
    assert.equal(saveDraft.res.status, 200);
    const getDraft = await req('/api/drafts', { cookie: asnCookie });
    assert.equal(getDraft.res.status, 200);
    assert.ok(getDraft.json.simulatorDraft);

    // 10. Weight Settings validation & persistence
    const badWeights = await req('/api/settings/weights', {
      method: 'PUT',
      cookie: adminCookie,
      body: { weights: { ...DEFAULT_SIMATA_WEIGHTS, yKinerjaUtama: 99 } },
    });
    assert.equal(badWeights.res.status, 400);

    const customWeights = {
      ...DEFAULT_SIMATA_WEIGHTS,
      yKinerjaUtama: 55,
      yPenghargaan: 20,
    };
    const goodWeights = await req('/api/settings/weights', {
      method: 'PUT',
      cookie: adminCookie,
      body: { weights: customWeights },
    });
    assert.equal(goodWeights.res.status, 200);

    const readWeights = await req('/api/settings/weights', { cookie: asnCookie });
    assert.equal(readWeights.res.status, 200);
    assert.equal(
      ((readWeights.json.config as { weights: { yKinerjaUtama: number } }).weights).yKinerjaUtama,
      55,
    );

    // 11. Admin revokes Budi -> Budi's active session is invalidated immediately
    const revokeBudi = await req(`/api/admin/users/${budiHash}/status`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { status: 'revoked' },
    });
    assert.equal(revokeBudi.res.status, 200);

    const budiAfterRevoke = await req('/api/simulations', { cookie: budiCookie });
    assert.equal(budiAfterRevoke.res.status, 401);

    // 12. Super Admin cannot be revoked or deleted
    const adminList = await req('/api/admin/users', { cookie: adminCookie });
    const superRow = (adminList.json.users as { email: string; emailHash: string }[]).find(
      (u) => u.email === db.superAdminEmail,
    );
    assert.ok(superRow);
    const tryRevokeSuper = await req(`/api/admin/users/${superRow.emailHash}/status`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { status: 'revoked' },
    });
    assert.equal(tryRevokeSuper.res.status, 403);

    // 13. Logout invalidates session
    const logoutRes = await req('/api/auth/logout', { method: 'POST', cookie: asnCookie });
    assert.equal(logoutRes.res.status, 200);
    const afterLogout = await req('/api/simulations', { cookie: asnCookie });
    assert.equal(afterLogout.res.status, 401);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await db.close();
  }
});
