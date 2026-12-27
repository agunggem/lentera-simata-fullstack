import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  Shield,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';
import {
  MAX_BATCH_REGISTER_COUNT,
  SUPER_ADMIN_EMAIL,
  isSuperAdminEmail,
  isValidEmailFormat,
  parseBatchUserLines,
} from '../lib/accessControl';
import {
  type AuthorizedRole,
  type AuthorizedStatus,
  type AuthorizedUserRecord,
  type BatchRegisterResult,
  type RegisterUserInput,
} from '../lib/apiClient';
import { type SimataWeightConfig } from '../lib/talentAnalyticsV221';
import { AdminWeightSettingsPanel } from './AdminWeightSettingsPanel';

interface AdminAccessViewProps {
  currentUserEmail: string;
  currentUserName: string;
  users: AuthorizedUserRecord[];
  isLoading: boolean;
  errorText: string | null;
  onRefresh: () => void;
  onRegisterSingle: (input: RegisterUserInput) => Promise<void>;
  onRegisterBatch: (entries: RegisterUserInput[]) => Promise<BatchRegisterResult>;
  onUpdateDetails: (
    emailHash: string,
    updates: { fullName: string; unitKerja: string; notes: string; nip?: string },
  ) => Promise<void>;
  onUpdateStatus: (emailHash: string, status: AuthorizedStatus) => Promise<void>;
  onUpdateRole: (emailHash: string, role: AuthorizedRole) => Promise<void>;
  onResetPassword: (emailHash: string, newPassword: string) => Promise<void>;
  onDeleteUser: (emailHash: string) => Promise<void>;
  onExportUsersPdf: (allDisplayUsers: AuthorizedUserRecord[]) => void;
  simataWeights: SimataWeightConfig;
  weightUpdatedByEmail: string | null;
  weightUpdatedAtMs: number | null;
  onSaveWeights: (next: SimataWeightConfig) => Promise<void>;
}

type AdminSectionTab = 'users' | 'weights';
type StatusFilter = 'all' | 'active' | 'revoked';
type RegisterTab = 'single' | 'batch';

function formatShortDate(ms: number): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}

export const AdminAccessView: React.FC<AdminAccessViewProps> = ({
  currentUserEmail,
  users,
  isLoading,
  errorText,
  onRefresh,
  onRegisterSingle,
  onRegisterBatch,
  onUpdateDetails,
  onUpdateStatus,
  onUpdateRole,
  onResetPassword,
  onDeleteUser,
  onExportUsersPdf,
  simataWeights,
  weightUpdatedByEmail,
  weightUpdatedAtMs,
  onSaveWeights,
}) => {
  const [adminSectionTab, setAdminSectionTab] = useState<AdminSectionTab>('users');
  const [registerTab, setRegisterTab] = useState<RegisterTab>('single');

  // Single registration form
  const [email, setEmail] = useState('');
  const [nip, setNip] = useState('');
  const [fullName, setFullName] = useState('');
  const [unitKerja, setUnitKerja] = useState('');
  const [notes, setNotes] = useState('');
  const [initialPassword, setInitialPassword] = useState('');
  const [role, setRole] = useState<AuthorizedRole>('user');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmittingSingle, setIsSubmittingSingle] = useState(false);

  // Batch registration form
  const [batchText, setBatchText] = useState('');
  const [batchRole, setBatchRole] = useState<AuthorizedRole>('user');
  const [isSubmittingBatch, setIsSubmittingBatch] = useState(false);
  const [batchSummary, setBatchSummary] = useState<BatchRegisterResult | null>(null);

  // Directory filters & inline editing
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [busyHash, setBusyHash] = useState<string | null>(null);
  const [confirmDeleteHash, setConfirmDeleteHash] = useState<string | null>(null);
  const [resetPasswordHash, setResetPasswordHash] = useState<string | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [editingHash, setEditingHash] = useState<string | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editNip, setEditNip] = useState('');
  const [editUnitKerja, setEditUnitKerja] = useState('');
  const [editNotes, setEditNotes] = useState('');

  // Merge virtual Super Admin row if not yet stored in Firestore so Admin always sees full list
  const displayUsers = useMemo<AuthorizedUserRecord[]>(() => {
    const hasSuperAdminDoc = users.some((u) => isSuperAdminEmail(u.email));
    if (hasSuperAdminDoc) return users;
    const superAdminRow: AuthorizedUserRecord = {
      emailHash: 'super_admin_bootstrapped',
      email: SUPER_ADMIN_EMAIL,
      fullName: 'Admin Utama Sistem',
      unitKerja: 'Administrator Portal',
      notes: 'Akun Admin Utama bawaan sistem (terlindungi permanen)',
      role: 'admin',
      status: 'active',
      addedByUid: 'system',
      addedByEmail: SUPER_ADMIN_EMAIL,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
    return [superAdminRow, ...users];
  }, [users]);

  const stats = useMemo(() => {
    const total = displayUsers.length;
    const active = displayUsers.filter((u) => u.status === 'active').length;
    const revoked = displayUsers.filter((u) => u.status === 'revoked').length;
    const admins = displayUsers.filter((u) => u.role === 'admin' && u.status === 'active').length;
    return { total, active, revoked, admins };
  }, [displayUsers]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return displayUsers.filter((u) => {
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        (u.nip && u.nip.toLowerCase().includes(q)) ||
        u.fullName.toLowerCase().includes(q) ||
        u.unitKerja.toLowerCase().includes(q) ||
        u.notes.toLowerCase().includes(q)
      );
    });
  }, [displayUsers, searchQuery, statusFilter]);

  const batchPreview = useMemo(() => parseBatchUserLines(batchText), [batchText]);

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!isValidEmailFormat(email)) {
      setFormError('Masukkan alamat email yang valid (contoh: nama.asn@instansi.go.id).');
      return;
    }
    if (!fullName.trim()) {
      setFormError('Nama lengkap pegawai wajib diisi.');
      return;
    }
    if (initialPassword && initialPassword.length < 8) {
      setFormError('Kata sandi awal minimal 8 karakter (atau kosongkan agar pegawai aktivasi sendiri).');
      return;
    }

    setIsSubmittingSingle(true);
    try {
      await onRegisterSingle({
        email: email.trim(),
        nip: nip.trim() || undefined,
        fullName: fullName.trim(),
        unitKerja: unitKerja.trim(),
        notes: notes.trim(),
        password: initialPassword || undefined,
        role,
      });
      setEmail('');
      setNip('');
      setFullName('');
      setUnitKerja('');
      setNotes('');
      setInitialPassword('');
      setRole('user');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal mendaftarkan akun.');
    } finally {
      setIsSubmittingSingle(false);
    }
  };

  const handleBatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (batchPreview.validEntries.length === 0) return;

    setIsSubmittingBatch(true);
    setBatchSummary(null);
    try {
      const res = await onRegisterBatch(
        batchPreview.validEntries.map((entry) => ({
          ...entry,
          role: batchRole,
        })),
      );
      setBatchSummary(res);
      if (res.failed.length === 0) {
        setBatchText('');
      }
    } finally {
      setIsSubmittingBatch(false);
    }
  };

  const startEdit = (record: AuthorizedUserRecord) => {
    setEditingHash(record.emailHash);
    setEditFullName(record.fullName);
    setEditNip(record.nip || '');
    setEditUnitKerja(record.unitKerja);
    setEditNotes(record.notes);
    setConfirmDeleteHash(null);
    setResetPasswordHash(null);
  };

  const saveEdit = async (emailHash: string) => {
    if (!editFullName.trim()) return;
    setBusyHash(emailHash);
    try {
      await onUpdateDetails(emailHash, {
        fullName: editFullName.trim(),
        nip: editNip.trim(),
        unitKerja: editUnitKerja.trim(),
        notes: editNotes.trim(),
      });
      setEditingHash(null);
    } finally {
      setBusyHash(null);
    }
  };

  const handleSaveResetPassword = async (emailHash: string) => {
    if (resetPasswordValue.length < 8) return;
    setBusyHash(emailHash);
    try {
      await onResetPassword(emailHash, resetPasswordValue);
      setResetPasswordHash(null);
      setResetPasswordValue('');
    } finally {
      setBusyHash(null);
    }
  };

  const handleToggleStatus = async (record: AuthorizedUserRecord) => {
    const nextStatus: AuthorizedStatus = record.status === 'active' ? 'revoked' : 'active';
    setBusyHash(record.emailHash);
    try {
      await onUpdateStatus(record.emailHash, nextStatus);
    } finally {
      setBusyHash(null);
    }
  };

  const handleToggleRole = async (record: AuthorizedUserRecord) => {
    const nextRole: AuthorizedRole = record.role === 'admin' ? 'user' : 'admin';
    setBusyHash(record.emailHash);
    try {
      await onUpdateRole(record.emailHash, nextRole);
    } finally {
      setBusyHash(null);
    }
  };

  const handleConfirmDelete = async (emailHash: string) => {
    setBusyHash(emailHash);
    try {
      await onDeleteUser(emailHash);
      setConfirmDeleteHash(null);
    } finally {
      setBusyHash(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Top Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-semibold text-[#8A6411]">
            Panel Administrator · Kontrol Akses Portal Terbatas
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2744] mt-0.5">
            Kelola Akses Akun Terdaftar
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Hanya akun berstatus <strong>Aktif</strong> pada database di bawah ini yang dapat
            masuk dan menggunakan fitur Lentera SIMATA. Masuk sebagai{' '}
            <span className="font-mono text-[#0F2744]">{currentUserEmail}</span>.
          </p>
        </div>

        {adminSectionTab === 'users' && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium text-[#0F2744] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>

            <button
              type="button"
              onClick={() => onExportUsersPdf(displayUsers)}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-[#0F2744] bg-[#FDFBF4] border border-[#DFC684] rounded-lg hover:bg-[#F7ECCD] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#8A6411]" />
              <span>Unduh PDF Daftar Akun</span>
            </button>
          </div>
        )}
      </div>

      {/* Admin Sub-Tab Switcher: Access Allowlist vs Visual Weight Settings */}
      <div
        role="tablist"
        aria-label="Menu Panel Administrator"
        className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={adminSectionTab === 'users'}
          onClick={() => setAdminSectionTab('users')}
          className={`inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            adminSectionTab === 'users'
              ? 'bg-[#0F2744] text-white'
              : 'text-slate-600 hover:text-[#0F2744] hover:bg-slate-50'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Daftar Akun Terdaftar ({stats.total})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={adminSectionTab === 'weights'}
          onClick={() => setAdminSectionTab('weights')}
          className={`inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            adminSectionTab === 'weights'
              ? 'bg-[#0F2744] text-white'
              : 'text-slate-600 hover:text-[#0F2744] hover:bg-slate-50'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Setting Visual Bobot SIMATA (v2.2.1)</span>
        </button>
      </div>

      {adminSectionTab === 'weights' ? (
        <AdminWeightSettingsPanel
          currentWeights={simataWeights}
          updatedByEmail={weightUpdatedByEmail}
          updatedAtMs={weightUpdatedAtMs}
          onSaveWeights={onSaveWeights}
        />
      ) : (
        <>

      {/* 4 Summary Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Total Terdaftar</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F2744] mt-1">
            {stats.total}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-emerald-700">Akses Aktif</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {stats.active}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-amber-700">Dinonaktifkan</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">
            {stats.revoked}
          </div>
        </div>
        <div className="bg-[#FDFBF4] border border-[#EFE0B8] rounded-xl p-4">
          <div className="text-xs text-[#8A6411]">Administrator Aktif</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F2744] mt-1">
            {stats.admins}
          </div>
        </div>
      </div>

      {/* Registration Card (Single & Batch Tabs) */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-[#0F2744] flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#B4861C]" />
              <span>Daftarkan Akun Baru</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tambahkan akun ASN secara satuan (dengan atau tanpa kata sandi awal) maupun massal
              (hingga {MAX_BATCH_REGISTER_COUNT} akun per sekali simpan).
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Mode Pendaftaran Akun"
            className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 self-start sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={registerTab === 'single'}
              onClick={() => setRegisterTab('single')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                registerTab === 'single'
                  ? 'bg-[#0F2744] text-white'
                  : 'text-slate-600 hover:text-[#0F2744]'
              }`}
            >
              Daftar Satuan
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={registerTab === 'batch'}
              onClick={() => setRegisterTab('batch')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                registerTab === 'batch'
                  ? 'bg-[#0F2744] text-white'
                  : 'text-slate-600 hover:text-[#0F2744]'
              }`}
            >
              Daftar Massal (Maks. {MAX_BATCH_REGISTER_COUNT})
            </button>
          </div>
        </div>

        {registerTab === 'single' ? (
          <form onSubmit={(e) => void handleSingleSubmit(e)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div>
                <label htmlFor="admin-email" className="block text-xs font-semibold text-[#0F2744] mb-1">
                  Alamat Email *
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama.pegawai@instansi.go.id"
                  className="w-full px-3 py-2 min-h-[40px] text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>

              <div>
                <label htmlFor="admin-nip" className="block text-xs font-semibold text-[#0F2744] mb-1">
                  NIP / NI PPPK (Opsional)
                </label>
                <input
                  id="admin-nip"
                  type="text"
                  inputMode="numeric"
                  value={nip}
                  onChange={(e) => setNip(e.target.value)}
                  placeholder="18 digit angka NIP"
                  className="w-full px-3 py-2 min-h-[40px] text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>

              <div>
                <label htmlFor="admin-name" className="block text-xs font-semibold text-[#0F2744] mb-1">
                  Nama Lengkap Pegawai *
                </label>
                <input
                  id="admin-name"
                  type="text"
                  required
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Rina Wijayanti, S.AP"
                  className="w-full px-3 py-2 min-h-[40px] text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>

              <div>
                <label htmlFor="admin-unit" className="block text-xs font-semibold text-[#0F2744] mb-1">
                  Unit Kerja / Instansi
                </label>
                <input
                  id="admin-unit"
                  type="text"
                  maxLength={160}
                  value={unitKerja}
                  onChange={(e) => setUnitKerja(e.target.value)}
                  placeholder="Contoh: BKD / Biro SDM"
                  className="w-full px-3 py-2 min-h-[40px] text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-xs font-semibold text-[#0F2744] mb-1">
                  Kata Sandi Awal (Opsional)
                </label>
                <input
                  id="admin-password"
                  type="password"
                  minLength={8}
                  value={initialPassword}
                  onChange={(e) => setInitialPassword(e.target.value)}
                  placeholder="Kosongkan agar pegawai aktivasi sendiri"
                  className="w-full px-3 py-2 min-h-[40px] text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>

              <div>
                <label htmlFor="admin-role" className="block text-xs font-semibold text-[#0F2744] mb-1">
                  Peran Akses
                </label>
                <select
                  id="admin-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value === 'admin' ? 'admin' : 'user')}
                  className="w-full px-3 py-2 min-h-[40px] text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2744]"
                >
                  <option value="user">Pengguna ASN</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="flex-1">
                <label htmlFor="admin-notes" className="block text-xs font-semibold text-[#0F2744] mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  id="admin-notes"
                  type="text"
                  maxLength={240}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Mis. Peserta Bimtek Manajemen Talenta 2026"
                  className="w-full px-3 py-2 min-h-[40px] text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingSingle}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[40px] text-sm font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4 text-[#EFE0B8]" />
                <span>{isSubmittingSingle ? 'Menyimpan...' : 'Daftarkan Akun'}</span>
              </button>
            </div>

            {formError && (
              <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {formError}
              </p>
            )}
          </form>
        ) : (
          <form onSubmit={(e) => void handleBatchSubmit(e)} className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 space-y-1.5">
                <label htmlFor="admin-batch-text" className="block text-xs font-semibold text-[#0F2744]">
                  Daftar Email (1 baris per akun: <code>email, Nama Lengkap, Unit Kerja</code>)
                </label>
                <textarea
                  id="admin-batch-text"
                  rows={5}
                  value={batchText}
                  onChange={(e) => setBatchText(e.target.value)}
                  placeholder={
                    'budi.santoso@gmail.com, Budi Santoso, Biro SDM\nsiti.rahayu@gmail.com, Siti Rahayu, BKD Provinsi'
                  }
                  className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>

              <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-lg p-4">
                <div>
                  <label htmlFor="admin-batch-role" className="block text-xs font-semibold text-[#0F2744] mb-1">
                    Peran untuk Seluruh Daftar
                  </label>
                  <select
                    id="admin-batch-role"
                    value={batchRole}
                    onChange={(e) => setBatchRole(e.target.value === 'admin' ? 'admin' : 'user')}
                    className="w-full px-3 py-2 min-h-[38px] text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="user">Pengguna ASN</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>

                <div className="text-xs text-slate-600 space-y-1">
                  <div>
                    Siap didaftarkan:{' '}
                    <strong className="font-mono text-[#0F2744]">
                      {batchPreview.validEntries.length} akun
                    </strong>
                  </div>
                  {batchPreview.invalidLines.length > 0 && (
                    <div className="text-amber-700">
                      Baris dilewati (tidak valid/duplikat):{' '}
                      <strong className="font-mono">{batchPreview.invalidLines.length}</strong>
                    </div>
                  )}
                  {batchPreview.truncatedCount > 0 && (
                    <div className="text-amber-700">
                      Melebihi batas {MAX_BATCH_REGISTER_COUNT}/proses:{' '}
                      <strong className="font-mono">{batchPreview.truncatedCount} baris</strong>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingBatch || batchPreview.validEntries.length === 0}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Users className="w-4 h-4 text-[#EFE0B8]" />
                  <span>
                    {isSubmittingBatch
                      ? 'Mendaftarkan...'
                      : `Daftarkan ${batchPreview.validEntries.length} Akun`}
                  </span>
                </button>
              </div>
            </div>

            {batchSummary && (
              <div
                role="status"
                className="text-xs rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 space-y-1"
              >
                <div className="font-semibold text-[#0F2744]">
                  Hasil Pendaftaran Massal: {batchSummary.succeeded.length} berhasil,{' '}
                  {batchSummary.failed.length} gagal.
                </div>
                {batchSummary.failed.length > 0 && (
                  <ul className="list-disc list-inside text-red-700">
                    {batchSummary.failed.map((f) => (
                      <li key={f.email}>
                        {f.email}: {f.reason}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </form>
        )}
      </section>

      {/* Registered Users Directory */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#0F2744]">
            Daftar Akun Terdaftar ({filteredUsers.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Cari email, nama, atau unit kerja"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari email, nama, atau unit..."
                className="w-full pl-9 pr-3 py-2 min-h-[38px] text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
              />
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'active', label: 'Aktif' },
                  { id: 'revoked', label: 'Nonaktif' },
                ] as { id: StatusFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1.5 rounded-md font-medium cursor-pointer transition-colors ${
                    statusFilter === tab.id
                      ? 'bg-white text-[#0F2744] shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-[#0F2744]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {errorText && (
          <div role="alert" className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
            {errorText}
          </div>
        )}

        {isLoading ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Memuat daftar akun terdaftar...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
            Tidak ada akun yang cocok dengan filter pencarian.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
            {filteredUsers.map((record) => {
              const isSuper = isSuperAdminEmail(record.email);
              const isEditing = editingHash === record.emailHash;
              const isBusy = busyHash === record.emailHash;
              const isConfirmDelete = confirmDeleteHash === record.emailHash;
              const isResettingPw = resetPasswordHash === record.emailHash;

              return (
                <div
                  key={record.emailHash}
                  className={`p-4 transition-colors ${
                    record.status === 'revoked' ? 'bg-slate-50/80' : 'bg-white'
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="text-xs font-mono text-slate-500">{record.email}</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        <input
                          type="text"
                          value={editFullName}
                          onChange={(e) => setEditFullName(e.target.value)}
                          placeholder="Nama Lengkap"
                          aria-label="Edit nama lengkap"
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          value={editNip}
                          onChange={(e) => setEditNip(e.target.value)}
                          placeholder="NIP (opsional)"
                          aria-label="Edit NIP"
                          className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          value={editUnitKerja}
                          onChange={(e) => setEditUnitKerja(e.target.value)}
                          placeholder="Unit Kerja / OPD"
                          aria-label="Edit unit kerja"
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          placeholder="Catatan opsional"
                          aria-label="Edit catatan"
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void saveEdit(record.emailHash)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F2744] rounded-md hover:bg-[#17375E] cursor-pointer disabled:opacity-60"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Simpan Perubahan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingHash(null)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Batal</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-[#0F2744]">
                            {record.fullName}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                              record.status === 'active'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {record.status === 'active' ? 'Aktif' : 'Nonaktif'}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                              record.role === 'admin'
                                ? 'bg-[#FDFBF4] text-[#8A6411] border-[#DFC684]'
                                : 'bg-slate-50 text-slate-700 border-slate-200'
                            }`}
                          >
                            {isSuper
                              ? 'Admin Utama'
                              : record.role === 'admin'
                                ? 'Administrator'
                                : 'Pengguna ASN'}
                          </span>
                          {record.hasPassword === false && (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded border bg-sky-50 text-sky-800 border-sky-200">
                              Menunggu Aktivasi Sandi
                            </span>
                          )}
                        </div>

                        <div className="text-xs font-mono text-slate-600 break-all flex flex-wrap items-center gap-x-3 gap-y-0.5">
                          <span>{record.email}</span>
                          {record.nip && (
                            <span className="text-slate-500">NIP: {record.nip}</span>
                          )}
                        </div>

                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                          {record.unitKerja && <span>Unit: {record.unitKerja}</span>}
                          {record.notes && <span>Catatan: {record.notes}</span>}
                          <span>Diperbarui: {formatShortDate(record.updatedAtMs)}</span>
                        </div>
                      </div>

                      {/* Row Actions */}
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {isSuper ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg">
                            <Lock className="w-3.5 h-3.5 text-[#8A6411]" />
                            <span>Dilindungi Permanen</span>
                          </span>
                        ) : isResettingPw ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="password"
                              value={resetPasswordValue}
                              onChange={(e) => setResetPasswordValue(e.target.value)}
                              placeholder="Sandi baru (min. 8)"
                              aria-label="Kata sandi baru"
                              className="w-40 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                            />
                            <button
                              type="button"
                              disabled={isBusy || resetPasswordValue.length < 8}
                              onClick={() => void handleSaveResetPassword(record.emailHash)}
                              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#0F2744] rounded-md hover:bg-[#17375E] cursor-pointer disabled:opacity-50"
                            >
                              Simpan Sandi
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResetPasswordHash(null);
                                setResetPasswordValue('');
                              }}
                              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : isConfirmDelete ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium text-red-700 mr-1">
                              Hapus permanen?
                            </span>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleConfirmDelete(record.emailHash)}
                              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 cursor-pointer disabled:opacity-60"
                            >
                              Ya, Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteHash(null)}
                              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => startEdit(record)}
                              aria-label={`Edit detail ${record.fullName}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0F2744] bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setResetPasswordHash(record.emailHash);
                                setResetPasswordValue('');
                                setConfirmDeleteHash(null);
                              }}
                              aria-label={`Reset sandi ${record.fullName}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0F2744] bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                            >
                              <KeyRound className="w-3.5 h-3.5 text-[#B4861C]" />
                              <span>Sandi</span>
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleToggleStatus(record)}
                              aria-label={`${
                                record.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'
                              } akses ${record.fullName}`}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border rounded-md cursor-pointer disabled:opacity-50 ${
                                record.status === 'active'
                                  ? 'text-amber-800 bg-amber-50 border-amber-200 hover:bg-amber-100'
                                  : 'text-emerald-800 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                              }`}
                            >
                              {record.status === 'active' ? (
                                <>
                                  <UserX className="w-3.5 h-3.5" />
                                  <span>Nonaktifkan</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>Aktifkan</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleToggleRole(record)}
                              aria-label={`Ubah peran ${record.fullName}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0F2744] bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                            >
                              <Shield className="w-3.5 h-3.5 text-[#B4861C]" />
                              <span>
                                {record.role === 'admin' ? 'Jadikan Pengguna' : 'Jadikan Admin'}
                              </span>
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteHash(record.emailHash)}
                              aria-label={`Hapus akun ${record.fullName}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Hapus</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
};
