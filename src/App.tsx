import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, History, KeyRound, LifeBuoy, LogOut, Shield, X } from 'lucide-react';
import {
  AccessGateView,
  type GateMode,
  type LoginSubmitPayload,
  type RegisterSubmitPayload,
} from './components/AccessGateView';
import { AdminAccessView } from './components/AdminAccessView';
import { ChangelogModal } from './components/ChangelogModal';
import { type EkinerjaPhase } from './components/EKinerjaAssistantWorkspaceSection';
import { EKinerjaView } from './components/EKinerjaView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GuideView } from './components/GuideView';
import { HelpCenterView } from './components/HelpCenterView';
import { HistoryView } from './components/HistoryView';
import { PrintableReport } from './components/PrintableReport';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { SimulatorView } from './components/SimulatorView';
import { APP_VERSION, HELP_DESK_URL } from './lib/changelog';
import {
  buildEKinerjaOperationalPlan,
  buildSavedEkinerjaSummary,
  createInitialEkinerjaWorkspace,
  getEkinerjaDraftStorageKey,
  officialPredicateToSkpPredikat,
  parseEkinerjaWorkspaceDraft,
  type EKinerjaOperationalPlan,
  type EkinerjaAssistantWorkspace,
  type OfficialEvaluationPredicate,
} from './lib/eKinerjaActionBuilder';
import {
  ApiError,
  changeOwnPassword,
  deleteAuthorizedUser,
  deleteUserSimulation,
  fetchCurrentSession,
  fetchSimataWeightConfig,
  fetchUserDrafts,
  listAuthorizedUsers,
  listUserSimulations,
  loginWithCredentials,
  logoutAccount,
  registerAccount,
  registerAuthorizedUser,
  registerBatchAuthorizedUsers,
  resetAuthorizedUserPassword,
  saveSimataWeightConfig,
  saveSimulationToServer,
  saveUserDrafts,
  updateAuthorizedUserDetails,
  updateAuthorizedUserRole,
  updateAuthorizedUserStatus,
  updateSavedChecklist,
  type AppUser,
  type AuthSessionPayload,
  type AuthorizedRole,
  type AuthorizedStatus,
  type AuthorizedUserRecord,
  type BatchRegisterResult,
  type RegisterUserInput,
  type SavedSimulationRecord,
  type UserAccessState,
} from './lib/apiClient';
import { exportAuthorizedUsersPdf, exportTalentReportPdf } from './lib/pdfExporter';
import {
  DEFAULT_SIMULATION_INPUT,
  calculateTalentMapping,
  rubricAverageToScore,
  type AsnPresetScenario,
  type AsnSimulationInput,
  type InputSnapshot,
  type MyAsnChecklistItem,
  type TalentMappingOverrides,
  type TalentMappingResult,
} from './lib/simataEngine';
import {
  DEFAULT_SIMATA_WEIGHTS,
  DEFAULT_SUPPLEMENTAL_PROFILE,
  diklatKegiatanToScore,
  evaluateFiveYearValidity,
  getKesesuaianScoreByMode,
  type SimataWeightConfig,
  type SupplementalProfile,
  type V221TestCasePreset,
} from './lib/talentAnalyticsV221';

type ActiveTab = 'panduan' | 'simulator' | 'ekinerja' | 'riwayat' | 'bantuan' | 'admin';

interface LocalDraftPayload {
  input: AsnSimulationInput;
  checklist: MyAsnChecklistItem['id'][];
  whatIfEnabled?: boolean;
  whatIfSnapshot?: InputSnapshot;
  supplemental?: SupplementalProfile;
}

function getDraftStorageKey(uid: string): string {
  return `lentera_simata_draft_v2_${uid}`;
}

function buildBaselineWhatIfSnapshot(input: AsnSimulationInput): InputSnapshot {
  const s = input.snapshot;
  if (input.assessmentMode === 'estimasi') {
    return {
      ...s,
      kompetensiResmi: Math.round(rubricAverageToScore(s.rubrikKompetensi)),
      potensiResmi: Math.round(rubricAverageToScore(s.rubrikPotensi)),
    };
  }
  return { ...s };
}

function createDefaultDraft(): {
  input: AsnSimulationInput;
  checklist: MyAsnChecklistItem['id'][];
  whatIfEnabled: boolean;
  whatIfSnapshot: InputSnapshot;
  supplemental: SupplementalProfile;
} {
  return {
    input: DEFAULT_SIMULATION_INPUT,
    checklist: ['skp_ekinerja'],
    whatIfEnabled: false,
    whatIfSnapshot: buildBaselineWhatIfSnapshot(DEFAULT_SIMULATION_INPUT),
    supplemental: DEFAULT_SUPPLEMENTAL_PROFILE,
  };
}

function loadLocalDraftForUser(uid: string): {
  input: AsnSimulationInput;
  checklist: MyAsnChecklistItem['id'][];
  whatIfEnabled: boolean;
  whatIfSnapshot: InputSnapshot;
  supplemental: SupplementalProfile;
} {
  try {
    const raw = window.localStorage.getItem(getDraftStorageKey(uid));
    if (!raw) return createDefaultDraft();
    const parsed = JSON.parse(raw) as Partial<LocalDraftPayload>;
    if (!parsed.input || !parsed.input.snapshot) return createDefaultDraft();

    const restoredInput: AsnSimulationInput = {
      ...DEFAULT_SIMULATION_INPUT,
      ...parsed.input,
      snapshot: {
        ...DEFAULT_SIMULATION_INPUT.snapshot,
        ...parsed.input.snapshot,
      },
    };
    const restoredWhatIf: InputSnapshot = parsed.whatIfSnapshot
      ? {
          ...buildBaselineWhatIfSnapshot(restoredInput),
          ...parsed.whatIfSnapshot,
        }
      : buildBaselineWhatIfSnapshot(restoredInput);

    const restoredSupplemental: SupplementalProfile = parsed.supplemental
      ? {
          ...DEFAULT_SUPPLEMENTAL_PROFILE,
          ...parsed.supplemental,
          validity: {
            ...DEFAULT_SUPPLEMENTAL_PROFILE.validity,
            ...(parsed.supplemental.validity ?? {}),
          },
          digitalLiteracy: {
            ...DEFAULT_SUPPLEMENTAL_PROFILE.digitalLiteracy,
            ...(parsed.supplemental.digitalLiteracy ?? {}),
          },
          riasec: {
            ...DEFAULT_SUPPLEMENTAL_PROFILE.riasec,
            ...(parsed.supplemental.riasec ?? {}),
          },
        }
      : DEFAULT_SUPPLEMENTAL_PROFILE;

    return {
      input: restoredInput,
      checklist: Array.isArray(parsed.checklist) ? parsed.checklist : ['skp_ekinerja'],
      whatIfEnabled: Boolean(parsed.whatIfEnabled),
      whatIfSnapshot: restoredWhatIf,
      supplemental: restoredSupplemental,
    };
  } catch {
    return createDefaultDraft();
  }
}

function createDefaultEkinerjaWorkspace(
  targetInput: AsnSimulationInput = DEFAULT_SIMULATION_INPUT,
  targetWhatIfSnapshot?: InputSnapshot,
  isWhatIfEnabled = false,
): EkinerjaAssistantWorkspace {
  const plan = buildEKinerjaOperationalPlan({
    jobGroup: targetInput.kelompokJabatan,
    jenjangFungsional: targetInput.jenjangFungsional,
    baselineSnapshot: targetInput.snapshot,
    targetSnapshot: targetWhatIfSnapshot ?? buildBaselineWhatIfSnapshot(targetInput),
    whatIfEnabled: isWhatIfEnabled,
  });
  return createInitialEkinerjaWorkspace(plan);
}

function loadEkinerjaWorkspaceForUser(
  uid: string,
  fallbackPlan: EKinerjaOperationalPlan,
): EkinerjaAssistantWorkspace {
  try {
    const raw = window.localStorage.getItem(getEkinerjaDraftStorageKey(uid));
    return parseEkinerjaWorkspaceDraft(raw, fallbackPlan);
  } catch {
    return createInitialEkinerjaWorkspace(fallbackPlan);
  }
}

function SimataAppContent() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('panduan');
  const [simStep, setSimStep] = useState<number>(1);
  const [input, setInput] = useState<AsnSimulationInput>(DEFAULT_SIMULATION_INPUT);
  const [checklist, setChecklist] = useState<MyAsnChecklistItem['id'][]>(['skp_ekinerja']);
  const [whatIfEnabled, setWhatIfEnabled] = useState<boolean>(false);
  const [whatIfSnapshot, setWhatIfSnapshot] = useState<InputSnapshot>(() =>
    buildBaselineWhatIfSnapshot(DEFAULT_SIMULATION_INPUT),
  );
  const [eKinerjaWorkspace, setEKinerjaWorkspace] = useState<EkinerjaAssistantWorkspace>(() =>
    createDefaultEkinerjaWorkspace(DEFAULT_SIMULATION_INPUT),
  );
  const [eKinerjaPhase, setEKinerjaPhase] = useState<EkinerjaPhase>('pra');
  const [supplemental, setSupplemental] = useState<SupplementalProfile>(
    DEFAULT_SUPPLEMENTAL_PROFILE,
  );
  const [simataWeights, setSimataWeights] = useState<SimataWeightConfig>(DEFAULT_SIMATA_WEIGHTS);
  const [weightMeta, setWeightMeta] = useState<{
    updatedByEmail: string | null;
    updatedAtMs: number | null;
  }>({ updatedByEmail: null, updatedAtMs: null });
  const [draftLoadedUid, setDraftLoadedUid] = useState<string | null>(null);

  // Standalone Full-Stack Auth & Access State
  const [user, setUser] = useState<AppUser | null>(null);
  const [allowSelfRegistration, setAllowSelfRegistration] = useState<boolean>(true);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [accessState, setAccessState] = useState<UserAccessState | null>(null);
  const [isCheckingAccess, setIsCheckingAccess] = useState<boolean>(false);
  const [accessError, setAccessError] = useState<string | null>(null);

  // Change Password Modal State
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState<boolean>(false);
  const [currentPw, setCurrentPw] = useState<string>('');
  const [newPw, setNewPw] = useState<string>('');
  const [confirmNewPw, setConfirmNewPw] = useState<string>('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [isUpdatingPw, setIsUpdatingPw] = useState<boolean>(false);
  const draftSyncTimerRef = useRef<number | null>(null);

  // Admin Registered Users Directory State
  const [adminUsers, setAdminUsers] = useState<AuthorizedUserRecord[]>([]);
  const [isLoadingAdminUsers, setIsLoadingAdminUsers] = useState<boolean>(false);
  const [adminUsersError, setAdminUsersError] = useState<string | null>(null);

  // History State
  const [records, setRecords] = useState<SavedSimulationRecord[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [activeSavedId, setActiveSavedId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  // Toast, Changelog & Print Preview modal
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'error' } | null>(null);
  const [isChangelogOpen, setIsChangelogOpen] = useState<boolean>(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState<boolean>(false);

  const showToast = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const isAuthorized = Boolean(user && accessState?.status === 'authorized');
  const isAdmin = Boolean(isAuthorized && accessState?.role === 'admin');

  // Auto-save user draft scoped to verified UID (localStorage + debounced SQLite sync)
  useEffect(() => {
    if (!user || !isAuthorized || draftLoadedUid !== user.uid) return;
    const payload: LocalDraftPayload = {
      input,
      checklist,
      whatIfEnabled,
      whatIfSnapshot,
      supplemental,
    };
    try {
      window.localStorage.setItem(getDraftStorageKey(user.uid), JSON.stringify(payload));
      window.localStorage.setItem(
        getEkinerjaDraftStorageKey(user.uid),
        JSON.stringify(eKinerjaWorkspace),
      );
    } catch {
      // Ignore storage quota restrictions
    }

    if (draftSyncTimerRef.current) {
      window.clearTimeout(draftSyncTimerRef.current);
    }
    draftSyncTimerRef.current = window.setTimeout(() => {
      void saveUserDrafts({
        simulatorDraft: payload,
        ekinerjaWorkspace: eKinerjaWorkspace,
      }).catch(() => {
        // Silent background sync fallback; localStorage already holds latest draft
      });
    }, 1200);

    return () => {
      if (draftSyncTimerRef.current) {
        window.clearTimeout(draftSyncTimerRef.current);
      }
    };
  }, [
    user,
    isAuthorized,
    draftLoadedUid,
    input,
    checklist,
    whatIfEnabled,
    whatIfSnapshot,
    supplemental,
    eKinerjaWorkspace,
  ]);

  // Keep workspace roleGroup aligned when user updates job group
  useEffect(() => {
    setEKinerjaWorkspace((prev) =>
      prev.roleGroup === input.kelompokJabatan
        ? prev
        : {
            ...prev,
            roleGroup: input.kelompokJabatan,
            updatedAt: new Date().toISOString(),
          },
    );
  }, [input.kelompokJabatan]);

  const talentOverrides = useMemo<TalentMappingOverrides>(() => {
    const validityAudit = evaluateFiveYearValidity({
      rawPenghargaanScore: input.snapshot.penghargaanScore,
      disiplinStatus: input.snapshot.disiplinStatus,
      validity: supplemental.validity,
    });
    const effectiveKesesuaianScore = getKesesuaianScoreByMode(
      supplemental.mappingMode,
      supplemental.rumpunSesuai,
    );
    const diklatScoreOverride =
      supplemental.diklatKegiatan3Tahun !== null
        ? diklatKegiatanToScore(supplemental.diklatKegiatan3Tahun)
        : undefined;

    return {
      weights: simataWeights,
      effectivePenghargaanScore: validityAudit.effectivePenghargaanScore,
      effectiveDisiplinScore: validityAudit.effectiveDisiplinScore,
      effectiveKesesuaianScore,
      kesesuaianDetailOverride:
        supplemental.mappingMode === 'NILAI_DASAR'
          ? 'Mode Nilai Dasar (default BKN = 100)'
          : supplemental.rumpunSesuai
            ? `Mode Spesifik (${supplemental.jabatanTarget || 'Jabatan Target'}): Serumpun (100)`
            : `Mode Spesifik (${supplemental.jabatanTarget || 'Jabatan Target'}): Tidak Serumpun (50)`,
      diklatScoreOverride,
      diklatDetailOverride:
        supplemental.diklatKegiatan3Tahun !== null
          ? `${supplemental.diklatKegiatan3Tahun}/9 kegiatan diklat (3 tahun terakhir)`
          : undefined,
    };
  }, [
    input.snapshot.penghargaanScore,
    input.snapshot.disiplinStatus,
    supplemental,
    simataWeights,
  ]);

  const result = useMemo(
    () => calculateTalentMapping(input, checklist, talentOverrides),
    [input, checklist, talentOverrides],
  );

  const whatIfResult = useMemo<TalentMappingResult | null>(() => {
    if (!whatIfEnabled) return null;
    return calculateTalentMapping(
      {
        ...input,
        assessmentMode: 'resmi',
        snapshot: whatIfSnapshot,
      },
      checklist,
      talentOverrides,
    );
  }, [whatIfEnabled, input, whatIfSnapshot, checklist, talentOverrides]);

  const eKinerjaPlan = useMemo(
    () =>
      buildEKinerjaOperationalPlan({
        jobGroup: input.kelompokJabatan,
        jenjangFungsional: input.jenjangFungsional,
        baselineSnapshot: input.snapshot,
        targetSnapshot: whatIfSnapshot,
        whatIfEnabled,
      }),
    [input.kelompokJabatan, input.jenjangFungsional, input.snapshot, whatIfSnapshot, whatIfEnabled],
  );

  const handleSyncPredicateToSumbuY = useCallback(
    (predicate: OfficialEvaluationPredicate, applyToBaseline = false) => {
      const mappedSkp = officialPredicateToSkpPredikat(predicate);

      if (applyToBaseline) {
        const nextBaselineSnapshot: InputSnapshot = {
          ...input.snapshot,
          skpPredikat: mappedSkp,
        };
        setInput((prev) => ({
          ...prev,
          snapshot: nextBaselineSnapshot,
        }));
        setSaveFeedback(null);
        const updatedBaseline = calculateTalentMapping(
          {
            ...input,
            snapshot: nextBaselineSnapshot,
          },
          checklist,
          talentOverrides,
        );
        setSimStep(4);
        showToast(
          `Predikat "${predicate}" diterapkan ke Profil Utama — Skor Y menjadi ${updatedBaseline.scoreY} (Kotak ${updatedBaseline.boxNumber}).`,
        );
        return;
      }

      const baseForProjection: InputSnapshot = whatIfEnabled
        ? whatIfSnapshot
        : buildBaselineWhatIfSnapshot(input);

      const nextWhatIfSnapshot: InputSnapshot = {
        ...baseForProjection,
        skpPredikat: mappedSkp,
      };

      if (!whatIfEnabled) {
        setWhatIfEnabled(true);
      }
      setWhatIfSnapshot(nextWhatIfSnapshot);
      setSimStep(4);

      const projected = calculateTalentMapping(
        {
          ...input,
          assessmentMode: 'resmi',
          snapshot: nextWhatIfSnapshot,
        },
        checklist,
        talentOverrides,
      );

      showToast(
        `Predikat "${predicate}" disinkronkan ke Kinerja Utama (${simataWeights.yKinerjaUtama}% Sumbu Y) — Proyeksi: Skor Y ${projected.scoreY} · Kotak ${projected.boxNumber}.`,
      );
    },
    [input, checklist, whatIfEnabled, whatIfSnapshot, talentOverrides, simataWeights.yKinerjaUtama, showToast],
  );

  const fetchHistory = useCallback(async () => {
    setIsLoadingHistory(true);
    setHistoryError(null);
    try {
      const list = await listUserSimulations();
      setRecords(list);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat riwayat simulasi.';
      setHistoryError(msg || 'Tidak dapat memuat riwayat simulasi dari server saat ini.');
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  const fetchAdminUsers = useCallback(async () => {
    setIsLoadingAdminUsers(true);
    setAdminUsersError(null);
    try {
      const list = await listAuthorizedUsers();
      setAdminUsers(list);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (err instanceof ApiError && err.status === 403) {
        setAdminUsersError(
          'Izin memuat daftar akun ditolak. Pastikan Anda masuk sebagai Administrator aktif.',
        );
      } else {
        setAdminUsersError(msg || 'Gagal memuat daftar akun terdaftar dari server saat ini.');
      }
    } finally {
      setIsLoadingAdminUsers(false);
    }
  }, []);

  const resetSessionState = useCallback(() => {
    const fresh = createDefaultDraft();
    setDraftLoadedUid(null);
    setUser(null);
    setInput(fresh.input);
    setChecklist(fresh.checklist);
    setWhatIfEnabled(fresh.whatIfEnabled);
    setWhatIfSnapshot(fresh.whatIfSnapshot);
    setSupplemental(fresh.supplemental);
    setSimataWeights(DEFAULT_SIMATA_WEIGHTS);
    setWeightMeta({ updatedByEmail: null, updatedAtMs: null });
    setEKinerjaWorkspace(createDefaultEkinerjaWorkspace(fresh.input));
    setAccessState(null);
    setAccessError(null);
    setIsCheckingAccess(false);
    setRecords([]);
    setAdminUsers([]);
    setActiveSavedId(null);
    setHistoryError(null);
    setAdminUsersError(null);
    setActiveTab('panduan');
  }, []);

  const hydrateAuthorizedUser = useCallback(
    async (session: AuthSessionPayload) => {
      if (typeof session.allowSelfRegistration === 'boolean') {
        setAllowSelfRegistration(session.allowSelfRegistration);
      }
      if (!session.authenticated || !session.user || !session.accessState) {
        resetSessionState();
        return;
      }

      const targetUser = session.user;
      const nextAccess = session.accessState;
      setDraftLoadedUid(null);
      setUser(targetUser);
      setAccessState(nextAccess);
      setAccessError(null);

      if (nextAccess.status !== 'authorized') {
        const fresh = createDefaultDraft();
        setInput(fresh.input);
        setChecklist(fresh.checklist);
        setWhatIfEnabled(fresh.whatIfEnabled);
        setWhatIfSnapshot(fresh.whatIfSnapshot);
        setSupplemental(fresh.supplemental);
        setEKinerjaWorkspace(createDefaultEkinerjaWorkspace(fresh.input));
        setRecords([]);
        setAdminUsers([]);
        setActiveSavedId(null);
        setDraftLoadedUid(null);
        setActiveTab('panduan');
        return;
      }

      // Immediately restore local cache, then overlay with server-synced draft if available
      const loaded = loadLocalDraftForUser(targetUser.uid);
      const loadedPlan = buildEKinerjaOperationalPlan({
        jobGroup: loaded.input.kelompokJabatan,
        jenjangFungsional: loaded.input.jenjangFungsional,
        baselineSnapshot: loaded.input.snapshot,
        targetSnapshot: loaded.whatIfSnapshot,
        whatIfEnabled: loaded.whatIfEnabled,
      });
      const loadedEkinerja = loadEkinerjaWorkspaceForUser(targetUser.uid, loadedPlan);
      setInput(loaded.input);
      setChecklist(loaded.checklist);
      setWhatIfEnabled(loaded.whatIfEnabled);
      setWhatIfSnapshot(loaded.whatIfSnapshot);
      setSupplemental(loaded.supplemental);
      setEKinerjaWorkspace(loadedEkinerja);

      try {
        const serverDrafts = await fetchUserDrafts();
        if (serverDrafts.simulatorDraft && typeof serverDrafts.simulatorDraft === 'object') {
          const parsed = serverDrafts.simulatorDraft as Partial<LocalDraftPayload>;
          if (parsed.input && parsed.input.snapshot) {
            const restoredInput: AsnSimulationInput = {
              ...DEFAULT_SIMULATION_INPUT,
              ...parsed.input,
              snapshot: {
                ...DEFAULT_SIMULATION_INPUT.snapshot,
                ...parsed.input.snapshot,
              },
            };
            const restoredWhatIf: InputSnapshot = parsed.whatIfSnapshot
              ? {
                  ...buildBaselineWhatIfSnapshot(restoredInput),
                  ...parsed.whatIfSnapshot,
                }
              : buildBaselineWhatIfSnapshot(restoredInput);
            const restoredSupplemental: SupplementalProfile = parsed.supplemental
              ? {
                  ...DEFAULT_SUPPLEMENTAL_PROFILE,
                  ...parsed.supplemental,
                  validity: {
                    ...DEFAULT_SUPPLEMENTAL_PROFILE.validity,
                    ...(parsed.supplemental.validity ?? {}),
                  },
                  digitalLiteracy: {
                    ...DEFAULT_SUPPLEMENTAL_PROFILE.digitalLiteracy,
                    ...(parsed.supplemental.digitalLiteracy ?? {}),
                  },
                  riasec: {
                    ...DEFAULT_SUPPLEMENTAL_PROFILE.riasec,
                    ...(parsed.supplemental.riasec ?? {}),
                  },
                }
              : DEFAULT_SUPPLEMENTAL_PROFILE;
            setInput(restoredInput);
            setChecklist(Array.isArray(parsed.checklist) ? parsed.checklist : ['skp_ekinerja']);
            setWhatIfEnabled(Boolean(parsed.whatIfEnabled));
            setWhatIfSnapshot(restoredWhatIf);
            setSupplemental(restoredSupplemental);

            if (serverDrafts.ekinerjaWorkspace) {
              const plan = buildEKinerjaOperationalPlan({
                jobGroup: restoredInput.kelompokJabatan,
                jenjangFungsional: restoredInput.jenjangFungsional,
                baselineSnapshot: restoredInput.snapshot,
                targetSnapshot: restoredWhatIf,
                whatIfEnabled: Boolean(parsed.whatIfEnabled),
              });
              setEKinerjaWorkspace(
                parseEkinerjaWorkspaceDraft(JSON.stringify(serverDrafts.ekinerjaWorkspace), plan),
              );
            }
          }
        }
      } catch {
        // Keep local draft if server draft fetch fails
      }

      setDraftLoadedUid(targetUser.uid);

      void fetchHistory();
      void fetchSimataWeightConfig()
        .then((cfg) => {
          if (cfg) {
            setSimataWeights(cfg.weights);
            setWeightMeta({
              updatedByEmail: cfg.updatedByEmail,
              updatedAtMs: cfg.updatedAtMs,
            });
          }
        })
        .catch(() => {
          // Keep official BKN default weights if custom config is unavailable
        });

      if (nextAccess.role === 'admin') {
        void fetchAdminUsers();
      } else {
        setAdminUsers([]);
        setActiveTab((prev) => (prev === 'admin' ? 'panduan' : prev));
      }
    },
    [fetchAdminUsers, fetchHistory, resetSessionState],
  );

  const checkSessionFromServer = useCallback(async () => {
    setIsCheckingAccess(true);
    setAccessError(null);
    try {
      const session = await fetchCurrentSession();
      await hydrateAuthorizedUser(session);
    } catch {
      setAccessError(
        'Tidak dapat terhubung ke server autentikasi Lentera SIMATA. Pastikan server backend aktif lalu coba ulang.',
      );
    } finally {
      setAuthReady(true);
      setIsCheckingAccess(false);
    }
  }, [hydrateAuthorizedUser]);

  useEffect(() => {
    void checkSessionFromServer();
  }, [checkSessionFromServer]);

  const handleInputChange = useCallback((nextInput: AsnSimulationInput) => {
    setSaveFeedback(null);
    setInput(nextInput);
    setWhatIfSnapshot(buildBaselineWhatIfSnapshot(nextInput));
  }, []);

  const handleLogin = async (payload: LoginSubmitPayload): Promise<string | null> => {
    setIsSigningIn(true);
    try {
      const session = await loginWithCredentials(payload);
      await hydrateAuthorizedUser(session);
      showToast(`Selamat datang kembali, ${session.user?.displayName || 'Pengguna ASN'}.`);
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'Gagal masuk ke akun.';
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleRegister = async (payload: RegisterSubmitPayload): Promise<string | null> => {
    setIsSigningIn(true);
    try {
      const session = await registerAccount(payload);
      await hydrateAuthorizedUser(session);
      showToast(`Akun berhasil terdaftar. Selamat datang, ${session.user?.displayName || 'ASN'}.`);
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'Gagal mendaftarkan akun.';
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logoutAccount();
      resetSessionState();
      showToast('Anda telah keluar dari portal.');
    } catch {
      resetSessionState();
      showToast('Sesi lokal dibersihkan.', 'info');
    }
  };

  const handleRecheckAccess = () => {
    void checkSessionFromServer();
  };

  const handleSubmitChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (newPw.length < 8) {
      setPwError('Kata sandi baru minimal 8 karakter.');
      return;
    }
    if (newPw !== confirmNewPw) {
      setPwError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    setIsUpdatingPw(true);
    try {
      await changeOwnPassword(currentPw, newPw);
      setIsPasswordModalOpen(false);
      setCurrentPw('');
      setNewPw('');
      setConfirmNewPw('');
      showToast('Kata sandi Anda berhasil diperbarui.');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Gagal memperbarui kata sandi.');
    } finally {
      setIsUpdatingPw(false);
    }
  };

  // --- Admin Panel Handlers ---

  const handleRegisterSingleUser = async (payload: RegisterUserInput) => {
    if (!user || !isAdmin) return;
    const saved = await registerAuthorizedUser(payload);
    await fetchAdminUsers();
    showToast(
      `Akun ${saved.email} berhasil didaftarkan (${saved.role === 'admin' ? 'Administrator' : 'Pengguna ASN'}).`,
    );
  };

  const handleRegisterBatchUsers = async (
    entries: RegisterUserInput[],
  ): Promise<BatchRegisterResult> => {
    if (!user || !isAdmin) return { succeeded: [], failed: [] };
    const batchRes = await registerBatchAuthorizedUsers(entries);
    await fetchAdminUsers();
    if (batchRes.succeeded.length > 0) {
      showToast(`${batchRes.succeeded.length} akun berhasil didaftarkan.`);
    } else if (batchRes.failed.length > 0) {
      showToast('Pendaftaran massal gagal. Periksa daftar kesalahan.', 'error');
    }
    return batchRes;
  };

  const handleUpdateUserDetails = async (
    emailHash: string,
    updates: { fullName: string; unitKerja: string; notes: string; nip?: string },
  ) => {
    if (!isAdmin) return;
    try {
      await updateAuthorizedUserDetails(emailHash, updates);
      await fetchAdminUsers();
      showToast('Detail pegawai terdaftar berhasil diperbarui.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui detail akun.', 'error');
    }
  };

  const handleUpdateUserStatus = async (emailHash: string, status: AuthorizedStatus) => {
    if (!isAdmin) return;
    try {
      await updateAuthorizedUserStatus(emailHash, status);
      await fetchAdminUsers();
      showToast(
        status === 'active'
          ? 'Akses akun berhasil diaktifkan kembali.'
          : 'Akses akun berhasil dinonaktifkan.',
      );
    } catch {
      showToast('Gagal mengubah status akses akun.', 'error');
    }
  };

  const handleUpdateUserRole = async (emailHash: string, role: AuthorizedRole) => {
    if (!isAdmin) return;
    try {
      await updateAuthorizedUserRole(emailHash, role);
      await fetchAdminUsers();
      showToast(
        role === 'admin'
          ? 'Peran akun ditingkatkan menjadi Administrator.'
          : 'Peran akun diubah menjadi Pengguna ASN.',
      );
    } catch {
      showToast('Gagal mengubah peran akun.', 'error');
    }
  };

  const handleResetUserPassword = async (emailHash: string, newPassword: string) => {
    if (!isAdmin) return;
    try {
      await resetAuthorizedUserPassword(emailHash, newPassword);
      await fetchAdminUsers();
      showToast('Kata sandi akun berhasil diatur ulang.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengatur ulang kata sandi.', 'error');
    }
  };

  const handleDeleteAuthorizedUser = async (emailHash: string) => {
    if (!isAdmin) return;
    try {
      await deleteAuthorizedUser(emailHash);
      await fetchAdminUsers();
      showToast('Akun telah dihapus permanen dari daftar akses.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal menghapus akun dari daftar akses.',
        'error',
      );
    }
  };

  const handleExportUsersPdf = (allDisplayUsers: AuthorizedUserRecord[]) => {
    try {
      const fileName = exportAuthorizedUsersPdf(allDisplayUsers, {
        name: accessState?.record?.fullName || user?.displayName || 'Administrator',
        email: user?.email || '',
      });
      showToast(`Daftar akun berhasil diunduh (${fileName}).`);
    } catch (err) {
      console.error('Export users PDF error:', err);
      showToast('Gagal membuat PDF daftar akun. Silakan coba kembali.', 'error');
    }
  };

  const handleSaveWeights = async (nextWeights: SimataWeightConfig) => {
    if (!user || !isAdmin) return;
    const saved = await saveSimataWeightConfig(nextWeights);
    setSimataWeights(saved.weights);
    setWeightMeta({
      updatedByEmail: saved.updatedByEmail,
      updatedAtMs: saved.updatedAtMs,
    });
    showToast('Konfigurasi bobot SIMATA (100% Y / 100% X) berhasil disimpan dan langsung aktif.');
  };

  const handleApplyV221TestCase = (tc: V221TestCasePreset) => {
    setInput(tc.input);
    setSupplemental(tc.supplemental);
    setWhatIfSnapshot(buildBaselineWhatIfSnapshot(tc.input));
    setWhatIfEnabled(false);
    setActiveSavedId(null);
    setSaveFeedback(null);
    setSimStep(4);
    setActiveTab('simulator');
    showToast(`Kasus Uji "${tc.title}" dimuat ke Ruang Kerja (${tc.badge}).`);
  };

  // --- Simulation & History Handlers ---

  const handleSaveSimulation = async () => {
    if (!user || !isAuthorized) return;

    setIsSaving(true);
    setSaveFeedback(null);
    const wasUpdating = Boolean(activeSavedId);
    try {
      const ekinerjaSummary = buildSavedEkinerjaSummary(eKinerjaWorkspace);
      const savedId = await saveSimulationToServer(
        input,
        result,
        checklist,
        activeSavedId,
        ekinerjaSummary,
      );
      setActiveSavedId(savedId);
      await fetchHistory();
      const successMsg = wasUpdating
        ? 'Perubahan simulasi berhasil diperbarui pada database Riwayat akun Anda.'
        : 'Simulasi 9-Box berhasil disimpan ke database Riwayat akun Anda.';
      setSaveFeedback({ tone: 'success', text: successMsg });
      showToast(successMsg);
    } catch (err) {
      const errorMsg =
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan simulasi ke server. Pastikan server backend aktif.';
      setSaveFeedback({ tone: 'error', text: errorMsg });
      showToast(errorMsg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleChecklist = (id: MyAsnChecklistItem['id']) => {
    const nextChecklist = checklist.includes(id)
      ? checklist.filter((item) => item !== id)
      : [...checklist, id];
    setChecklist(nextChecklist);

    if (user && activeSavedId) {
      void updateSavedChecklist(activeSavedId, nextChecklist).catch(() => {
        showToast('Gagal menyinkronkan checklist ke server, tersimpan lokal.', 'error');
      });
    }
  };

  const handleLoadPreset = (preset: AsnPresetScenario) => {
    setInput(preset.input);
    setChecklist(preset.checkedMyAsn);
    setWhatIfSnapshot(buildBaselineWhatIfSnapshot(preset.input));
    setWhatIfEnabled(false);
    setActiveSavedId(null);
    setSaveFeedback(null);
    setSimStep(4);
    setActiveTab('simulator');
    showToast(`Contoh profil "${preset.title}" berhasil dimuat ke Ruang Kerja.`);
  };

  const handleLoadSavedRecord = (record: SavedSimulationRecord) => {
    const restoredInput: AsnSimulationInput = {
      label: record.label,
      pegawaiName: record.pegawaiName,
      statusAsn: record.statusAsn,
      kelompokJabatan: record.kelompokJabatan,
      jenjangFungsional: record.jenjangFungsional,
      tipeInstansi: record.tipeInstansi,
      assessmentMode: record.assessmentMode,
      snapshot: record.inputSnapshot,
    };
    setInput(restoredInput);
    setChecklist(record.myAsnChecklist);
    setWhatIfSnapshot(buildBaselineWhatIfSnapshot(restoredInput));
    setWhatIfEnabled(false);
    setActiveSavedId(record.id);
    setSaveFeedback(null);
    setSimStep(4);
    setActiveTab('simulator');
    showToast(`Riwayat "${record.label}" berhasil dibuka.`);
  };

  const handleDownloadPdf = (
    targetInput: AsnSimulationInput = input,
    targetResult: TalentMappingResult = result,
    targetChecklist: MyAsnChecklistItem['id'][] = checklist,
    includeCurrentWhatIf = true,
    savedSummaryForHistory?: SavedSimulationRecord['ekinerjaSummary'] | null,
  ) => {
    try {
      const planForPdf = includeCurrentWhatIf
        ? eKinerjaPlan
        : buildEKinerjaOperationalPlan({
            jobGroup: targetInput.kelompokJabatan,
            jenjangFungsional: targetInput.jenjangFungsional,
            baselineSnapshot: targetInput.snapshot,
            targetSnapshot: targetInput.snapshot,
            whatIfEnabled: false,
          });
      const fileName = exportTalentReportPdf(
        targetInput,
        targetResult,
        targetChecklist,
        planForPdf,
        includeCurrentWhatIf ? whatIfResult : null,
        includeCurrentWhatIf ? eKinerjaWorkspace : null,
        savedSummaryForHistory ?? null,
        includeCurrentWhatIf ? supplemental : null,
        simataWeights,
      );
      showToast(`Laporan PDF "${fileName}" berhasil diunduh.`);
    } catch (err) {
      console.error('PDF export error:', err);
      showToast('Gagal membuat file PDF. Silakan coba kembali.', 'error');
    }
  };

  const handlePrintA4 = () => {
    setIsPrintPreviewOpen(true);
  };

  const handlePrintRecord = (record: SavedSimulationRecord) => {
    const restoredInput: AsnSimulationInput = {
      label: record.label,
      pegawaiName: record.pegawaiName,
      statusAsn: record.statusAsn,
      kelompokJabatan: record.kelompokJabatan,
      jenjangFungsional: record.jenjangFungsional,
      tipeInstansi: record.tipeInstansi,
      assessmentMode: record.assessmentMode,
      snapshot: record.inputSnapshot,
    };
    const restoredResult = calculateTalentMapping(restoredInput, record.myAsnChecklist);
    handleDownloadPdf(
      restoredInput,
      restoredResult,
      record.myAsnChecklist,
      false,
      record.ekinerjaSummary ?? null,
    );
  };

  const handleDeleteRecord = async (simId: string) => {
    if (!user) return;
    try {
      await deleteUserSimulation(simId);
      if (activeSavedId === simId) {
        setActiveSavedId(null);
      }
      setRecords((prev) => prev.filter((item) => item.id !== simId));
      showToast('Riwayat simulasi telah dihapus.');
    } catch {
      showToast('Gagal menghapus riwayat simulasi.', 'error');
    }
  };

  const handleApplyWhatIfToBaseline = () => {
    const nextInput: AsnSimulationInput = {
      ...input,
      label: `${input.label.replace(/\s*\(Target\)$/i, '')} (Target)`.slice(0, 120),
      assessmentMode: 'resmi',
      snapshot: { ...whatIfSnapshot },
    };
    setInput(nextInput);
    setWhatIfEnabled(false);
    setActiveSavedId(null);
    setSaveFeedback(null);
    showToast('Skenario target diterapkan menjadi profil utama Anda.');
  };

  const handleResetForm = () => {
    setInput(DEFAULT_SIMULATION_INPUT);
    setChecklist(['skp_ekinerja']);
    setWhatIfSnapshot(buildBaselineWhatIfSnapshot(DEFAULT_SIMULATION_INPUT));
    setWhatIfEnabled(false);
    setSupplemental(DEFAULT_SUPPLEMENTAL_PROFILE);
    setEKinerjaWorkspace(createDefaultEkinerjaWorkspace(DEFAULT_SIMULATION_INPUT));
    setActiveSavedId(null);
    setSaveFeedback(null);
    setSimStep(1);
    showToast('Isian simulator dikembalikan ke nilai awal.');
  };

  // --- Strict Access Gate Evaluation ---
  const gateMode: GateMode | null = useMemo(() => {
    if (!authReady || isCheckingAccess) return 'loading';
    if (!user) return 'unauthenticated';
    if (accessError) return 'error';
    if (!accessState) return 'loading';
    if (accessState.status !== 'authorized') return accessState.status;
    return null;
  }, [authReady, isCheckingAccess, user, accessError, accessState]);

  const toastBanner = toast && (
    <div className="no-print fixed bottom-5 right-5 z-50 max-w-md">
      <div
        role="status"
        className={`flex items-start gap-3 px-4 py-3 rounded-lg border shadow-md text-sm ${
          toast.tone === 'error'
            ? 'bg-red-50 border-red-200 text-red-900'
            : 'bg-[#0F2744] border-[#1F4A7D] text-white'
        }`}
      >
        <span className="leading-snug">{toast.message}</span>
        <button
          type="button"
          onClick={() => setToast(null)}
          aria-label="Tutup notifikasi"
          className="opacity-75 hover:opacity-100 cursor-pointer shrink-0 mt-0.5"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  // Strictly block all portal views when not authorized
  if (gateMode !== null) {
    return (
      <>
        <AccessGateView
          mode={gateMode}
          allowSelfRegistration={allowSelfRegistration}
          userEmail={user?.email}
          userName={user?.displayName}
          errorMessage={accessError}
          isSigningIn={isSigningIn}
          isRechecking={isCheckingAccess}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onSignOut={() => void handleSignOut()}
          onRecheck={handleRecheckAccess}
          onOpenChangelog={() => setIsChangelogOpen(true)}
        />
        {toastBanner}
        <ChangelogModal isOpen={isChangelogOpen} onClose={() => setIsChangelogOpen(false)} />
      </>
    );
  }

  const navItems: {
    id: ActiveTab;
    label: string;
    mobileLabel: string;
    isAdminTab?: boolean;
  }[] = [
    { id: 'panduan', label: 'Panduan 9-Box', mobileLabel: 'Panduan' },
    { id: 'simulator', label: 'Simulator & Target', mobileLabel: 'Simulator' },
    { id: 'ekinerja', label: 'Asisten e-Kinerja', mobileLabel: 'e-Kinerja' },
    { id: 'riwayat', label: 'Riwayat', mobileLabel: 'Riwayat' },
    { id: 'bantuan', label: 'Bantuan', mobileLabel: 'Bantuan' },
    ...(isAdmin
      ? [
          {
            id: 'admin' as ActiveTab,
            label: 'Kelola Akses',
            mobileLabel: 'Akses',
            isAdminTab: true,
          },
        ]
      : []),
  ];

  const accountShortName =
    accessState?.record?.fullName?.split(' ')[0] ||
    user?.displayName?.split(' ')[0] ||
    'Akun ASN';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Institutional Top Bar */}
      <header className="no-print sticky top-0 z-30 bg-[#0F2744] text-white border-b border-[#1A3B63]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Logo & Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('panduan')}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer text-left"
          >
            <img
              src="/logo-raep-icon.png"
              alt="Logo RAEP Applications"
              className="w-9 h-9 rounded-lg object-cover ring-1 ring-[#EFE0B8]/35 bg-[#0A1322] shrink-0"
            />
            <span className="flex flex-col leading-tight">
              <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
                Lentera SIMATA
              </span>
              <span className="text-[10px] font-medium tracking-wider uppercase text-[#EFE0B8]/90 hidden sm:block">
                RAEP Applications
              </span>
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden lg:flex items-center gap-5 xl:gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-white border-[#C99724]'
                      : 'text-slate-300 border-transparent hover:text-white'
                  }`}
                >
                  {item.isAdminTab && <Shield className="w-3.5 h-3.5 text-[#EFE0B8]" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Meja Bantuan & Signed-In Account */}
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={HELP_DESK_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Meja Bantuan Lentera SIMATA"
              title="Buka Meja Bantuan Lentera SIMATA (tab baru)"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[40px] text-xs font-medium text-[#EFE0B8] bg-[#133054] border border-[#2A5385] rounded-lg hover:bg-[#1F4A7D] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <LifeBuoy className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Meja Bantuan</span>
            </a>

            <button
              type="button"
              onClick={() => {
                setPwError(null);
                setIsPasswordModalOpen(true);
              }}
              className="inline-flex items-center justify-center p-2 min-h-[40px] min-w-[40px] text-xs font-medium text-[#EFE0B8] bg-[#133054] border border-[#2A5385] rounded-lg hover:bg-[#1F4A7D] hover:text-white transition-colors shrink-0 cursor-pointer"
              title="Ubah Kata Sandi Akun"
              aria-label="Ubah Kata Sandi Akun"
            >
              <KeyRound className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 min-h-[40px] text-xs font-medium text-white bg-[#17375E] border border-[#2A5385] rounded-lg hover:bg-[#1F4A7D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={`Keluar dari ${user?.email || 'Akun ASN'}`}
            >
              <span className="max-w-[100px] sm:max-w-[120px] truncate">{accountShortName}</span>
              {isAdmin && (
                <span className="hidden sm:inline text-[10px] font-semibold uppercase tracking-wide text-[#EFE0B8] border-l border-[#2A5385] pl-2">
                  Admin
                </span>
              )}
              <LogOut className="w-3.5 h-3.5 text-[#EFE0B8]" />
            </button>
          </div>
        </div>

        {/* Compact Mobile & Tablet Navigation Row (Zero Horizontal Overflow) */}
        <nav
          aria-label="Navigasi Seluler"
          className={`lg:hidden border-t border-[#1A3B63] px-2 sm:px-4 py-1.5 grid gap-1 ${
            navItems.length >= 6 ? 'grid-cols-6' : 'grid-cols-5'
          }`}
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                title={item.label}
                onClick={() => setActiveTab(item.id)}
                className={`px-1 sm:px-2.5 py-2 min-h-[40px] text-[11px] sm:text-xs font-medium rounded text-center truncate cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#17375E] text-[#EFE0B8] font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden">{item.mobileLabel}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Non-blocking Toast Banner */}
      {toastBanner}

      {/* Main Content Container */}
      <main className="no-print flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {activeTab === 'panduan' && (
          <GuideView
            onStartSimulator={() => {
              setSimStep(1);
              setActiveTab('simulator');
            }}
            onLoadPreset={handleLoadPreset}
          />
        )}

        {activeTab === 'simulator' && (
          <SimulatorView
            input={input}
            result={result}
            step={simStep}
            onStepChange={setSimStep}
            onChangeInput={handleInputChange}
            checklist={checklist}
            onToggleChecklist={handleToggleChecklist}
            whatIfEnabled={whatIfEnabled}
            onToggleWhatIf={(enabled) => {
              if (enabled && !whatIfEnabled) {
                setWhatIfSnapshot(buildBaselineWhatIfSnapshot(input));
              }
              setWhatIfEnabled(enabled);
            }}
            whatIfSnapshot={whatIfSnapshot}
            onChangeWhatIfSnapshot={setWhatIfSnapshot}
            onResetWhatIf={() => setWhatIfSnapshot(buildBaselineWhatIfSnapshot(input))}
            onApplyWhatIfToBaseline={handleApplyWhatIfToBaseline}
            eKinerjaPlan={eKinerjaPlan}
            eKinerjaWorkspace={eKinerjaWorkspace}
            onChangeEKinerjaWorkspace={setEKinerjaWorkspace}
            eKinerjaPhase={eKinerjaPhase}
            onChangeEKinerjaPhase={setEKinerjaPhase}
            onSyncPredicateToSumbuY={handleSyncPredicateToSumbuY}
            onSaveSimulation={() => void handleSaveSimulation()}
            onPrintA4={handlePrintA4}
            onDownloadPdf={() => handleDownloadPdf()}
            onResetForm={handleResetForm}
            onLoadPreset={handleLoadPreset}
            onCopiedToast={(msg) => showToast(msg)}
            isSaving={isSaving}
            activeSavedId={activeSavedId}
            isSignedIn={Boolean(user)}
            saveFeedback={saveFeedback}
            onOpenHistory={() => setActiveTab('riwayat')}
            supplemental={supplemental}
            onChangeSupplemental={setSupplemental}
            simataWeights={simataWeights}
            talentOverrides={talentOverrides}
            onApplyV221TestCase={handleApplyV221TestCase}
          />
        )}

        {activeTab === 'ekinerja' && (
          <EKinerjaView
            input={input}
            result={result}
            whatIfEnabled={whatIfEnabled}
            whatIfSnapshot={whatIfSnapshot}
            whatIfResult={whatIfResult}
            checklist={checklist}
            onToggleChecklist={handleToggleChecklist}
            onChangeInput={handleInputChange}
            eKinerjaPlan={eKinerjaPlan}
            eKinerjaWorkspace={eKinerjaWorkspace}
            onChangeEKinerjaWorkspace={setEKinerjaWorkspace}
            phase={eKinerjaPhase}
            onPhaseChange={setEKinerjaPhase}
            onSyncPredicateToSumbuY={handleSyncPredicateToSumbuY}
            onOpenSimulatorWorkspace={() => {
              setSimStep(4);
              setActiveTab('simulator');
            }}
            onSaveSimulation={() => void handleSaveSimulation()}
            onPrintA4={handlePrintA4}
            onDownloadPdf={() => handleDownloadPdf()}
            onCopiedToast={(msg) => showToast(msg)}
            isSaving={isSaving}
            activeSavedId={activeSavedId}
            isSignedIn={Boolean(user)}
            saveFeedback={saveFeedback}
            onOpenHistory={() => setActiveTab('riwayat')}
          />
        )}

        {activeTab === 'riwayat' && (
          <HistoryView
            isSignedIn={Boolean(user)}
            authReady={authReady}
            userDisplayName={
              accessState?.record?.fullName || user?.displayName || user?.email || 'Pengguna ASN'
            }
            records={records}
            isLoading={isLoadingHistory}
            errorText={historyError}
            activeSavedId={activeSavedId}
            onSignIn={() => void checkSessionFromServer()}
            onRefresh={() => {
              if (user?.uid) void fetchHistory();
            }}
            onLoadRecord={handleLoadSavedRecord}
            onPrintRecord={handlePrintRecord}
            onDeleteRecord={handleDeleteRecord}
            onStartNewSimulation={() => {
              setActiveSavedId(null);
              setSimStep(1);
              setActiveTab('simulator');
            }}
          />
        )}

        {activeTab === 'bantuan' && <HelpCenterView isAdmin={isAdmin} />}

        {activeTab === 'admin' && isAdmin && (
          <AdminAccessView
            currentUserEmail={user?.email || ''}
            currentUserName={accessState?.record?.fullName || user?.displayName || 'Administrator'}
            users={adminUsers}
            isLoading={isLoadingAdminUsers}
            errorText={adminUsersError}
            onRefresh={() => void fetchAdminUsers()}
            onRegisterSingle={handleRegisterSingleUser}
            onRegisterBatch={handleRegisterBatchUsers}
            onUpdateDetails={handleUpdateUserDetails}
            onUpdateStatus={handleUpdateUserStatus}
            onUpdateRole={handleUpdateUserRole}
            onResetPassword={handleResetUserPassword}
            onDeleteUser={handleDeleteAuthorizedUser}
            onExportUsersPdf={handleExportUsersPdf}
            simataWeights={simataWeights}
            weightUpdatedByEmail={weightMeta.updatedByEmail}
            weightUpdatedAtMs={weightMeta.updatedAtMs}
            onSaveWeights={handleSaveWeights}
          />
        )}
      </main>

      {/* Dedicated A4 Print Document View */}
      <PrintableReport
        input={input}
        result={result}
        checklist={checklist}
        whatIfEnabled={whatIfEnabled}
        whatIfResult={whatIfResult}
        eKinerjaPlan={eKinerjaPlan}
        eKinerjaWorkspace={eKinerjaWorkspace}
        supplemental={supplemental}
        simataWeights={simataWeights}
      />

      {/* Quiet Institutional Footer */}
      <footer className="no-print border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div className="inline-flex items-center gap-2.5">
            <img
              src="/logo-raep-icon.png"
              alt="RAEP Applications"
              className="w-6 h-6 rounded-md object-cover shrink-0"
            />
            <span>
              <strong>RAEP Applications</strong> · Lentera SIMATA · Panduan &amp; Simulasi 9-Box
              Manajemen Talenta ASN (Kepka BKN No. 411/2025 · PermenPANRB No. 3/2020 &amp; No.
              20/2025)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>
              Simulasi edukatif mandiri — penetapan resmi mengacu pada SIMATA BKN &amp; PPK.
            </span>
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
              onClick={() => setIsChangelogOpen(true)}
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

      <ChangelogModal isOpen={isChangelogOpen} onClose={() => setIsChangelogOpen(false)} />

      {isPasswordModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="change-password-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
        >
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
            <div className="px-5 py-4 bg-[#0F2744] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#EFE0B8]" />
                <h2 id="change-password-title" className="text-sm font-bold">
                  Ubah Kata Sandi Akun
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(false)}
                aria-label="Tutup dialog"
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSubmitChangePassword(e)} className="p-5 space-y-4">
              {pwError && (
                <div
                  role="alert"
                  className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                >
                  {pwError}
                </div>
              )}
              <div>
                <label
                  htmlFor="cur-pw"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  Kata Sandi Saat Ini *
                </label>
                <input
                  id="cur-pw"
                  type="password"
                  required
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>
              <div>
                <label
                  htmlFor="new-pw"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  Kata Sandi Baru (Min. 8 Karakter) *
                </label>
                <input
                  id="new-pw"
                  type="password"
                  required
                  minLength={8}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>
              <div>
                <label
                  htmlFor="confirm-new-pw"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  Konfirmasi Kata Sandi Baru *
                </label>
                <input
                  id="confirm-new-pw"
                  type="password"
                  required
                  minLength={8}
                  value={confirmNewPw}
                  onChange={(e) => setConfirmNewPw(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingPw}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] cursor-pointer disabled:opacity-60"
                >
                  {isUpdatingPw ? 'Menyimpan...' : 'Simpan Kata Sandi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PrintPreviewModal
        isOpen={isPrintPreviewOpen}
        onClose={() => setIsPrintPreviewOpen(false)}
        onDownloadPdf={() => handleDownloadPdf()}
        input={input}
        result={result}
        checklist={checklist}
        whatIfEnabled={whatIfEnabled}
        whatIfResult={whatIfResult}
        eKinerjaPlan={eKinerjaPlan}
        eKinerjaWorkspace={eKinerjaWorkspace}
        supplemental={supplemental}
        simataWeights={simataWeights}
        onChangeSupplemental={setSupplemental}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SimataAppContent />
    </ErrorBoundary>
  );
}
