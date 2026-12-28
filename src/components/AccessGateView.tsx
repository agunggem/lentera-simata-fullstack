import React, { useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  FileText,
  History,
  KeyRound,
  LifeBuoy,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  UserPlus,
} from 'lucide-react';
import { APP_VERSION, HELP_DESK_URL } from '../lib/changelog';

export type GateMode =
  | 'loading'
  | 'unauthenticated'
  | 'unverified'
  | 'unregistered'
  | 'revoked'
  | 'error';

export interface LoginSubmitPayload {
  identifier: string;
  password: string;
}

export interface RegisterSubmitPayload {
  email: string;
  nip?: string;
  fullName: string;
  unitKerja?: string;
  password: string;
}

interface AccessGateViewProps {
  mode: GateMode;
  allowSelfRegistration?: boolean;
  userEmail?: string | null;
  userName?: string | null;
  errorMessage?: string | null;
  isSigningIn: boolean;
  isRechecking: boolean;
  onLogin: (payload: LoginSubmitPayload) => Promise<string | null>;
  onRegister: (payload: RegisterSubmitPayload) => Promise<string | null>;
  onSignOut: () => void;
  onRecheck: () => void;
  onOpenChangelog: () => void;
}

type AuthFormTab = 'login' | 'register';

export const AccessGateView: React.FC<AccessGateViewProps> = ({
  mode,
  allowSelfRegistration = true,
  userEmail,
  userName,
  errorMessage,
  isSigningIn,
  isRechecking,
  onLogin,
  onRegister,
  onSignOut,
  onRecheck,
  onOpenChangelog,
}) => {
  const [authTab, setAuthTab] = useState<AuthFormTab>('login');
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Login form state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register form state
  const [regEmail, setRegEmail] = useState('');
  const [regNip, setRegNip] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regUnitKerja, setRegUnitKerja] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);

  const handleCopyEmail = async () => {
    if (!userEmail) return;
    try {
      await navigator.clipboard.writeText(userEmail);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2500);
    } catch {
      // Fallback ignored silently
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!identifier.trim() || !loginPassword) {
      setFormError('Email atau NIP serta kata sandi wajib diisi.');
      return;
    }
    const err = await onLogin({
      identifier: identifier.trim(),
      password: loginPassword,
    });
    if (err) {
      setFormError(err);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!regEmail.trim()) {
      setFormError('Alamat email wajib diisi.');
      return;
    }
    if (regFullName.trim().length < 2) {
      setFormError('Nama lengkap pegawai minimal 2 karakter.');
      return;
    }
    if (regPassword.length < 8) {
      setFormError('Kata sandi minimal 8 karakter.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setFormError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    const err = await onRegister({
      email: regEmail.trim(),
      nip: regNip.trim() || undefined,
      fullName: regFullName.trim(),
      unitKerja: regUnitKerja.trim() || undefined,
      password: regPassword,
    });
    if (err) {
      setFormError(err);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Institutional Bar */}
      <header className="bg-[#0F2744] text-white border-b border-[#1A3B63]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5 whitespace-nowrap">
            <img
              src="/logo-raep-icon.png"
              alt="Logo RAEP Applications"
              className="w-9 h-9 rounded-lg object-cover ring-1 ring-[#EFE0B8]/35 bg-[#0A1322] shrink-0"
            />
            <div className="flex flex-col leading-tight">
              <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
                Lentera SIMATA
              </span>
              <span className="text-[10px] font-medium tracking-wider uppercase text-[#EFE0B8]/90">
                RAEP Applications
              </span>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#EFE0B8]">
            <Lock className="w-3.5 h-3.5" />
            <span>Portal Full-Stack · Autentikasi Mandiri ASN</span>
          </div>
        </div>
      </header>

      {/* Main Centered Gate Container */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
        <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          {/* Top Accent Rule */}
          <div className="h-1.5 bg-gradient-to-r from-[#0F2744] via-[#1F4A7D] to-[#B4861C]" />

          <div className="p-6 sm:p-8 space-y-6">
            {mode === 'loading' && (
              <div className="py-10 text-center space-y-3">
                <div className="mx-auto w-10 h-10 rounded-full border-2 border-slate-200 border-t-[#0F2744] animate-spin" />
                <h1 className="text-lg font-bold text-[#0F2744]">
                  Memverifikasi Sesi &amp; Status Akses Akun...
                </h1>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Sistem sedang memeriksa sesi autentikasi aman Anda pada server Lentera SIMATA.
                </p>
              </div>
            )}

            {mode === 'unauthenticated' && (
              <>
                <div className="flex items-start gap-4">
                  <img
                    src="/logo-raep.png"
                    alt="RAEP Applications — Production 2027"
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border border-slate-200 shadow-xs shrink-0 bg-[#0A1322]"
                  />
                  <div className="space-y-1.5 min-w-0">
                    <p className="text-xs font-semibold text-[#8A6411]">
                      Portal Panduan &amp; Simulasi 9-Box SIMATA BKN · Kepka BKN No. 411/2025
                    </p>
                    <h1 className="text-xl sm:text-2xl font-bold text-[#0F2744] tracking-tight headline-balance">
                      Masuk ke Portal Lentera SIMATA
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      Gunakan <strong>Email atau NIP</strong> beserta kata sandi Anda untuk
                      mengakses Ruang Kerja Simulator 9-Box, Asisten e-Kinerja, dan Riwayat
                      tersimpan.
                    </p>
                  </div>
                </div>

                {/* Auth Mode Switcher */}
                <div
                  role="tablist"
                  aria-label="Pilihan Autentikasi"
                  className="inline-flex w-full sm:w-auto rounded-lg border border-slate-200 bg-slate-50 p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authTab === 'login'}
                    onClick={() => {
                      setAuthTab('login');
                      setFormError(null);
                    }}
                    className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      authTab === 'login'
                        ? 'bg-[#0F2744] text-white'
                        : 'text-slate-600 hover:text-[#0F2744]'
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Masuk Akun</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authTab === 'register'}
                    onClick={() => {
                      setAuthTab('register');
                      setFormError(null);
                    }}
                    className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      authTab === 'register'
                        ? 'bg-[#0F2744] text-white'
                        : 'text-slate-600 hover:text-[#0F2744]'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>
                      {allowSelfRegistration
                        ? 'Daftar / Aktivasi Akun'
                        : 'Aktivasi Akun Terdaftar'}
                    </span>
                  </button>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5 leading-relaxed"
                  >
                    {formError}
                  </div>
                )}

                {authTab === 'login' ? (
                  <form onSubmit={(e) => void handleLoginSubmit(e)} className="space-y-4">
                    <div>
                      <label
                        htmlFor="login-identifier"
                        className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                      >
                        Email atau NIP Pegawai *
                      </label>
                      <input
                        id="login-identifier"
                        type="text"
                        autoComplete="username"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="nama@instansi.go.id atau 199001012015031001"
                        className="w-full px-3.5 py-2.5 min-h-[42px] text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                      >
                        Kata Sandi *
                      </label>
                      <div className="relative">
                        <input
                          id="login-password"
                          type={showLoginPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          required
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="Masukkan kata sandi Anda"
                          className="w-full pl-3.5 pr-10 py-2.5 min-h-[42px] text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPassword((prev) => !prev)}
                          aria-label={
                            showLoginPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showLoginPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      <button
                        type="submit"
                        disabled={isSigningIn}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <KeyRound className="w-4 h-4 text-[#EFE0B8]" />
                        <span>{isSigningIn ? 'Memverifikasi...' : 'Masuk ke Portal'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAuthTab('register');
                          setFormError(null);
                        }}
                        className="text-xs font-medium text-[#0F2744] hover:text-[#8A6411] hover:underline underline-offset-4 cursor-pointer text-left sm:text-right"
                      >
                        {allowSelfRegistration
                          ? 'Belum punya akun atau baru didaftarkan Admin? Daftar / Aktivasi →'
                          : 'Baru didaftarkan oleh Admin OPD? Aktivasi Kata Sandi di sini →'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={(e) => void handleRegisterSubmit(e)} className="space-y-4">
                    <div className="bg-amber-50/70 border border-amber-200/80 rounded-lg px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed">
                      {allowSelfRegistration ? (
                        <>
                          Buat akun ASN baru atau <strong>aktivasi kata sandi pertama</strong>{' '}
                          apabila alamat email Anda telah didaftarkan oleh Administrator.
                        </>
                      ) : (
                        <>
                          <strong>Mode Portal Tertutup:</strong> Pendaftaran mandiri ditutup oleh
                          Administrator. Masukkan <strong>alamat email yang telah didaftarkan
                          Admin OPD</strong> untuk membuat kata sandi pertama Anda.
                        </>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="reg-email"
                          className="block text-xs font-semibold text-[#0F2744] mb-1"
                        >
                          Alamat Email *
                        </label>
                        <input
                          id="reg-email"
                          type="email"
                          autoComplete="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="nama.asn@instansi.go.id"
                          className="w-full px-3 py-2 min-h-[40px] text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="reg-nip"
                          className="block text-xs font-semibold text-[#0F2744] mb-1"
                        >
                          NIP / NI PPPK (Opsional)
                        </label>
                        <input
                          id="reg-nip"
                          type="text"
                          inputMode="numeric"
                          value={regNip}
                          onChange={(e) => setRegNip(e.target.value)}
                          placeholder="18 digit angka NIP"
                          className="w-full px-3 py-2 min-h-[40px] text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="reg-fullname"
                          className="block text-xs font-semibold text-[#0F2744] mb-1"
                        >
                          Nama Lengkap Pegawai *
                        </label>
                        <input
                          id="reg-fullname"
                          type="text"
                          required
                          maxLength={120}
                          value={regFullName}
                          onChange={(e) => setRegFullName(e.target.value)}
                          placeholder="Contoh: Rina Wijayanti, S.AP"
                          className="w-full px-3 py-2 min-h-[40px] text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="reg-unit"
                          className="block text-xs font-semibold text-[#0F2744] mb-1"
                        >
                          Unit Kerja / Instansi
                        </label>
                        <input
                          id="reg-unit"
                          type="text"
                          maxLength={160}
                          value={regUnitKerja}
                          onChange={(e) => setRegUnitKerja(e.target.value)}
                          placeholder="Contoh: BKD / Biro SDM"
                          className="w-full px-3 py-2 min-h-[40px] text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="reg-password"
                          className="block text-xs font-semibold text-[#0F2744] mb-1"
                        >
                          Kata Sandi (Min. 8 Karakter) *
                        </label>
                        <div className="relative">
                          <input
                            id="reg-password"
                            type={showRegPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            required
                            minLength={8}
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder="Minimal 8 karakter"
                            className="w-full pl-3 pr-9 py-2 min-h-[40px] text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPassword((prev) => !prev)}
                            aria-label={
                              showRegPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                            }
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            {showRegPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="reg-confirm"
                          className="block text-xs font-semibold text-[#0F2744] mb-1"
                        >
                          Konfirmasi Kata Sandi *
                        </label>
                        <input
                          id="reg-confirm"
                          type={showRegPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          required
                          minLength={8}
                          value={regConfirmPassword}
                          onChange={(e) => setRegConfirmPassword(e.target.value)}
                          placeholder="Ulangi kata sandi"
                          className="w-full px-3 py-2 min-h-[40px] text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      <button
                        type="submit"
                        disabled={isSigningIn}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <UserPlus className="w-4 h-4 text-[#EFE0B8]" />
                        <span>
                          {isSigningIn
                            ? 'Memproses...'
                            : allowSelfRegistration
                              ? 'Daftar & Masuk Portal'
                              : 'Aktivasi Sandi & Masuk'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAuthTab('login');
                          setFormError(null);
                        }}
                        className="text-xs font-medium text-[#0F2744] hover:text-[#8A6411] hover:underline underline-offset-4 cursor-pointer text-left sm:text-right"
                      >
                        Sudah memiliki akun? Masuk di sini →
                      </button>
                    </div>
                  </form>
                )}

                {/* Concise Portal Capabilities Summary */}
                <div className="border-t border-slate-100 pt-5 grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-[#0F2744]">
                      <ShieldCheck className="w-4 h-4 text-[#B4861C]" />
                      <span>Panduan 9-Box BKN</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      Eksplorasi Kotak 1–9, ambang batas resmi, dan hubungan e-Kinerja.
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-[#0F2744]">
                      <Sliders className="w-4 h-4 text-[#B4861C]" />
                      <span>Simulator &amp; What-If</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      Hitung Sumbu X/Y, simulasi target kenaikan kotak, dan draf RHK e-Kinerja.
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-[#0F2744]">
                      <FileText className="w-4 h-4 text-[#B4861C]" />
                      <span>Database &amp; PDF A4</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      Simpan riwayat privat di database server dan cetak laporan A4 lengkap.
                    </p>
                  </div>
                </div>
              </>
            )}

            {(mode === 'unregistered' || mode === 'revoked' || mode === 'unverified') && (
              <>
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0 mt-0.5">
                    <ShieldAlert className="w-5 h-5 text-amber-700" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-amber-800">
                      {mode === 'revoked'
                        ? 'Status Akses: Dinonaktifkan'
                        : mode === 'unverified'
                          ? 'Verifikasi Akun Diperlukan'
                          : 'Status Akses: Belum Terdaftar'}
                    </p>
                    <h1 className="text-xl sm:text-2xl font-bold text-[#0F2744] leading-snug">
                      {mode === 'revoked'
                        ? 'Akses Akun Ini Sedang Dinonaktifkan oleh Administrator'
                        : mode === 'unverified'
                          ? 'Akun Belum Terverifikasi'
                          : 'Akun Anda Belum Terdaftar di Portal Ini'}
                    </h1>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {mode === 'revoked'
                        ? 'Izin masuk untuk akun Anda saat ini berstatus nonaktif. Hubungi Administrator instansi apabila akun Anda perlu diaktifkan kembali.'
                        : 'Hubungi Administrator instansi Anda untuk memastikan status keaktifan akun Lentera SIMATA.'}
                    </p>
                  </div>
                </div>

                {userEmail && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-slate-500">
                        Akun yang sedang masuk
                      </div>
                      <div className="font-mono text-sm font-semibold text-[#0F2744] break-all mt-0.5">
                        {userEmail}
                      </div>
                      {userName && <div className="text-xs text-slate-600 mt-0.5">{userName}</div>}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyEmail()}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium text-[#0F2744] bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Email Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Salin Email</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={isRechecking}
                    onClick={onRecheck}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-4 h-4 ${isRechecking ? 'animate-spin' : ''}`} />
                    <span>{isRechecking ? 'Memeriksa...' : 'Cek Ulang Status Akses'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-medium text-[#0F2744] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar / Ganti Akun</span>
                  </button>

                  <a
                    href={HELP_DESK_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-medium text-[#0F2744] bg-amber-50/70 border border-amber-200 rounded-lg hover:bg-amber-50 transition-colors"
                  >
                    <LifeBuoy className="w-4 h-4 text-[#B4861C]" />
                    <span>Meja Bantuan</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </a>
                </div>
              </>
            )}

            {mode === 'error' && (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-5 h-5 text-red-700" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold text-[#0F2744]">
                      Kendala Saat Menghubungi Server
                    </h1>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      {errorMessage ||
                        'Tidak dapat terhubung ke layanan autentikasi server. Pastikan server berjalan lalu coba kembali.'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={isRechecking}
                    onClick={onRecheck}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-4 h-4 ${isRechecking ? 'animate-spin' : ''}`} />
                    <span>Coba Lagi</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-medium text-[#0F2744] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar Akun</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
          <div className="inline-flex items-center gap-2">
            <img
              src="/logo-raep-icon.png"
              alt="RAEP Applications"
              className="w-5 h-5 rounded object-cover shrink-0"
            />
            <span>
              Lentera SIMATA · RAEP Applications · Portal Panduan &amp; Simulasi 9-Box Manajemen
              Talenta ASN (Kepka BKN No. 411/2025)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 self-start sm:self-auto">
            <a
              href={HELP_DESK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[#0F2744] hover:text-[#B4861C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              <LifeBuoy className="w-3.5 h-3.5 text-[#B4861C]" />
              <span>Meja Bantuan</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
            <button
              type="button"
              onClick={onOpenChangelog}
              className="inline-flex items-center gap-1.5 font-medium text-[#0F2744] hover:text-[#B4861C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-[#B4861C]" />
              <span className="font-mono tabular-nums">v{APP_VERSION}</span>
              <span aria-hidden="true">·</span>
              <span>Versi &amp; Changelog</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
