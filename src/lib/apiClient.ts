import { type SavedEkinerjaSummary } from './eKinerjaActionBuilder';
import {
  type AsnSimulationInput,
  type AssessmentMode,
  type KelompokJabatan,
  type MyAsnChecklistItem,
  type StatusAsn,
  type TalentMappingResult,
  type TipeInstansi,
} from './simataEngine';
import { type SimataWeightConfig } from './talentAnalyticsV221';

export type AuthorizedRole = 'admin' | 'user';
export type AuthorizedStatus = 'active' | 'revoked';

export interface AppUser {
  uid: string;
  email: string;
  nip: string | null;
  displayName: string;
  unitKerja: string;
  role: AuthorizedRole;
  status: AuthorizedStatus;
  isSuperAdmin: boolean;
}

export interface AuthorizedUserRecord {
  uid?: string;
  emailHash: string;
  email: string;
  nip?: string | null;
  fullName: string;
  unitKerja: string;
  notes: string;
  role: AuthorizedRole;
  status: AuthorizedStatus;
  hasPassword?: boolean;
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

export interface AuthSessionPayload {
  authenticated: boolean;
  allowSelfRegistration?: boolean;
  user: AppUser | null;
  accessState: UserAccessState | null;
}

export interface RegisterUserInput {
  email: string;
  fullName: string;
  unitKerja?: string;
  notes?: string;
  role?: AuthorizedRole;
  nip?: string;
  password?: string;
}

export interface BatchRegisterResult {
  succeeded: string[];
  failed: { email: string; reason: string }[];
}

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

export interface SavedWeightConfigRecord {
  weights: SimataWeightConfig;
  updatedByEmail: string;
  updatedAtMs: number;
}

export interface ServerDraftsPayload {
  simulatorDraft: unknown | null;
  ekinerjaWorkspace: unknown | null;
  updatedAtMs: number | null;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const text = await response.text();
  let parsed: Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = {};
    }
  }

  if (!response.ok) {
    const message =
      typeof parsed.error === 'string'
        ? parsed.error
        : `Permintaan gagal dengan kode status ${response.status}.`;
    const code = typeof parsed.code === 'string' ? parsed.code : undefined;
    throw new ApiError(message, response.status, code);
  }

  return parsed as T;
}

// --- Auth API ---

export async function fetchCurrentSession(): Promise<AuthSessionPayload> {
  return apiRequest<AuthSessionPayload>('/api/auth/me', { method: 'GET' });
}

export async function loginWithCredentials(payload: {
  identifier: string;
  password: string;
}): Promise<AuthSessionPayload> {
  return apiRequest<AuthSessionPayload>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function registerAccount(payload: {
  email: string;
  nip?: string;
  fullName: string;
  unitKerja?: string;
  password: string;
}): Promise<AuthSessionPayload> {
  return apiRequest<AuthSessionPayload>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function logoutAccount(): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
}

export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string,
): Promise<{ ok: boolean; message: string }> {
  return apiRequest<{ ok: boolean; message: string }>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

// --- Admin Users API ---

export async function listAuthorizedUsers(): Promise<AuthorizedUserRecord[]> {
  const res = await apiRequest<{ users: AuthorizedUserRecord[] }>('/api/admin/users', {
    method: 'GET',
  });
  return res.users;
}

export async function registerAuthorizedUser(
  input: RegisterUserInput,
): Promise<AuthorizedUserRecord> {
  const res = await apiRequest<{ user: AuthorizedUserRecord }>('/api/admin/users', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.user;
}

export async function registerBatchAuthorizedUsers(
  entries: RegisterUserInput[],
): Promise<BatchRegisterResult> {
  return apiRequest<BatchRegisterResult>('/api/admin/users/batch', {
    method: 'POST',
    body: JSON.stringify({ entries }),
  });
}

export async function updateAuthorizedUserDetails(
  emailHash: string,
  updates: { fullName: string; unitKerja: string; notes: string; nip?: string },
): Promise<void> {
  await apiRequest<{ user: AuthorizedUserRecord }>(
    `/api/admin/users/${encodeURIComponent(emailHash)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    },
  );
}

export async function updateAuthorizedUserStatus(
  emailHash: string,
  status: AuthorizedStatus,
): Promise<void> {
  await apiRequest<{ user: AuthorizedUserRecord }>(
    `/api/admin/users/${encodeURIComponent(emailHash)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  );
}

export async function updateAuthorizedUserRole(
  emailHash: string,
  role: AuthorizedRole,
): Promise<void> {
  await apiRequest<{ user: AuthorizedUserRecord }>(
    `/api/admin/users/${encodeURIComponent(emailHash)}/role`,
    {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    },
  );
}

export async function resetAuthorizedUserPassword(
  emailHash: string,
  password: string,
): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/admin/users/${encodeURIComponent(emailHash)}/password`,
    {
      method: 'PATCH',
      body: JSON.stringify({ password }),
    },
  );
}

export async function deleteAuthorizedUser(emailHash: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/admin/users/${encodeURIComponent(emailHash)}`,
    {
      method: 'DELETE',
    },
  );
}

// --- Simulations & Drafts API ---

export async function listUserSimulations(): Promise<SavedSimulationRecord[]> {
  const res = await apiRequest<{ records: SavedSimulationRecord[] }>('/api/simulations', {
    method: 'GET',
  });
  return res.records;
}

export async function saveSimulationToServer(
  input: AsnSimulationInput,
  result: TalentMappingResult,
  checklist: MyAsnChecklistItem['id'][],
  existingSimId?: string | null,
  ekinerjaSummary?: SavedEkinerjaSummary | null,
): Promise<string> {
  const body = JSON.stringify({
    input,
    result,
    checklist,
    ekinerjaSummary: ekinerjaSummary ?? undefined,
  });

  if (existingSimId) {
    try {
      const res = await apiRequest<{ id: string }>(
        `/api/simulations/${encodeURIComponent(existingSimId)}`,
        {
          method: 'PUT',
          body,
        },
      );
      return res.id;
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 404)) {
        throw err;
      }
      // Fall through to create if previous record was deleted
    }
  }

  const res = await apiRequest<{ id: string }>('/api/simulations', {
    method: 'POST',
    body,
  });
  return res.id;
}

export async function updateSavedChecklist(
  simId: string,
  checklist: MyAsnChecklistItem['id'][],
): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/simulations/${encodeURIComponent(simId)}/checklist`,
    {
      method: 'PATCH',
      body: JSON.stringify({ checklist }),
    },
  );
}

export async function deleteUserSimulation(simId: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/simulations/${encodeURIComponent(simId)}`, {
    method: 'DELETE',
  });
}

export async function fetchUserDrafts(): Promise<ServerDraftsPayload> {
  return apiRequest<ServerDraftsPayload>('/api/drafts', { method: 'GET' });
}

export async function saveUserDrafts(payload: {
  simulatorDraft?: unknown;
  ekinerjaWorkspace?: unknown;
}): Promise<void> {
  await apiRequest<{ ok: boolean }>('/api/drafts', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

// --- Admin Weight Settings API ---

export async function fetchSimataWeightConfig(): Promise<SavedWeightConfigRecord | null> {
  const res = await apiRequest<{ config: SavedWeightConfigRecord | null }>(
    '/api/settings/weights',
    { method: 'GET' },
  );
  return res.config;
}

export async function saveSimataWeightConfig(
  weights: SimataWeightConfig,
): Promise<SavedWeightConfigRecord> {
  const res = await apiRequest<{ config: SavedWeightConfigRecord }>('/api/settings/weights', {
    method: 'PUT',
    body: JSON.stringify({ weights }),
  });
  return res.config;
}
