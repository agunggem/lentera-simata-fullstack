import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Info,
  Printer,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  ASN_PRESET_SCENARIOS,
  DISIPLIN_OPTIONS,
  KESESUAIAN_BIDANG_OPTIONS,
  MYASN_CHECKLIST_ITEMS,
  NINE_BOX_DEFINITIONS,
  PENDIDIKAN_OPTIONS,
  PENGALAMAN_JABATAN_OPTIONS,
  PENGHARGAAN_OPTIONS,
  RUBRIK_KOMPETENSI_QUESTIONS,
  RUBRIK_POTENSI_QUESTIONS,
  SKP_OPTIONS,
  TIM_KERJA_OPTIONS,
  UMPAN_BALIK_360_OPTIONS,
  buildTargetBoxPlan,
  calculateTalentMapping,
  getDefaultTargetBox,
  normalizePotensiRaw40,
  quantitativeScoreToSkp,
  rubricAverageToScore,
  score100ToPotensiRaw40,
  type AsnPresetScenario,
  type AsnSimulationInput,
  type InputSnapshot,
  type KelompokJabatan,
  type MyAsnChecklistItem,
  type PendidikanLevel,
  type SkpPredikat,
  type StatusAsn,
  type TalentMappingOverrides,
  type TalentMappingResult,
  type TipeInstansi,
} from '../lib/simataEngine';
import {
  type SimataWeightConfig,
  type SupplementalProfile,
  type V221TestCasePreset,
} from '../lib/talentAnalyticsV221';
import {
  type EKinerjaOperationalPlan,
  type EkinerjaAssistantWorkspace,
  type OfficialEvaluationPredicate,
} from '../lib/eKinerjaActionBuilder';
import {
  EKinerjaAssistantWorkspaceSection,
  type EkinerjaPhase,
} from './EKinerjaAssistantWorkspaceSection';
import { NineBoxMatrix } from './NineBoxMatrix';
import { TalentAnalystAssistantPanel } from './TalentAnalystAssistantPanel';
import { TalentV221ModulesPanel } from './TalentV221ModulesPanel';

interface SimulatorViewProps {
  input: AsnSimulationInput;
  result: TalentMappingResult;
  step: number;
  onStepChange: (step: number) => void;
  onChangeInput: (next: AsnSimulationInput) => void;
  checklist: MyAsnChecklistItem['id'][];
  onToggleChecklist: (id: MyAsnChecklistItem['id']) => void;
  whatIfEnabled: boolean;
  onToggleWhatIf: (enabled: boolean) => void;
  whatIfSnapshot: InputSnapshot;
  onChangeWhatIfSnapshot: (next: InputSnapshot) => void;
  onResetWhatIf: () => void;
  onApplyWhatIfToBaseline: () => void;
  eKinerjaPlan: EKinerjaOperationalPlan;
  eKinerjaWorkspace: EkinerjaAssistantWorkspace;
  onChangeEKinerjaWorkspace: React.Dispatch<React.SetStateAction<EkinerjaAssistantWorkspace>>;
  eKinerjaPhase: EkinerjaPhase;
  onChangeEKinerjaPhase: (phase: EkinerjaPhase) => void;
  onSyncPredicateToSumbuY: (
    predicate: OfficialEvaluationPredicate,
    applyToBaseline?: boolean,
  ) => void;
  onSaveSimulation: () => void;
  onPrintA4: () => void;
  onDownloadPdf: () => void;
  onResetForm: () => void;
  onLoadPreset: (preset: AsnPresetScenario) => void;
  onCopiedToast: (msg: string) => void;
  isSaving: boolean;
  activeSavedId: string | null;
  isSignedIn: boolean;
  saveFeedback: { tone: 'success' | 'error'; text: string } | null;
  onOpenHistory: () => void;
  supplemental: SupplementalProfile;
  onChangeSupplemental: (next: SupplementalProfile) => void;
  simataWeights: SimataWeightConfig;
  talentOverrides: TalentMappingOverrides;
  onApplyV221TestCase: (tc: V221TestCasePreset) => void;
}

const WIZARD_STEPS = [
  { id: 1, short: '1. Profil & Disiplin', full: 'Profil, Kualifikasi & Disiplin' },
  { id: 2, short: '2. Sumbu Y · Kinerja', full: 'Sumbu Y — Kinerja Utama & Penguat' },
  { id: 3, short: '3. Sumbu X · Potensial', full: 'Sumbu X — Kompetensi & Potensi' },
  { id: 4, short: '4. Ruang Kerja & Target', full: 'Ruang Kerja Hasil, Target & e-Kinerja' },
];

const KELOMPOK_JABATAN_LIST: KelompokJabatan[] = [
  'JPT',
  'Administrator',
  'Pengawas',
  'Fungsional',
  'Pelaksana',
];

function fmtDelta(val: number): string {
  const rounded = Math.round(val * 10) / 10;
  if (rounded > 0) return `+${rounded}`;
  return String(rounded);
}

export const SimulatorView: React.FC<SimulatorViewProps> = ({
  input,
  result,
  step,
  onStepChange,
  onChangeInput,
  checklist,
  onToggleChecklist,
  whatIfEnabled,
  onToggleWhatIf,
  whatIfSnapshot,
  onChangeWhatIfSnapshot,
  onResetWhatIf,
  onApplyWhatIfToBaseline,
  eKinerjaPlan,
  eKinerjaWorkspace,
  onChangeEKinerjaWorkspace,
  eKinerjaPhase,
  onChangeEKinerjaPhase,
  onSyncPredicateToSumbuY,
  onSaveSimulation,
  onPrintA4,
  onDownloadPdf,
  onResetForm,
  onLoadPreset,
  onCopiedToast,
  isSaving,
  activeSavedId,
  isSignedIn,
  saveFeedback,
  onOpenHistory,
  supplemental,
  onChangeSupplemental,
  simataWeights,
  talentOverrides,
  onApplyV221TestCase,
}) => {
  const [showBreakdown, setShowBreakdown] = useState<boolean>(false);
  const [potensiInputScale, setPotensiInputScale] = useState<'40' | '100'>('40');
  const [showQuantConverter, setShowQuantConverter] = useState<boolean>(false);
  const [quantScoreInput, setQuantScoreInput] = useState<number>(82);
  const [selectedTargetBox, setSelectedTargetBox] = useState<number>(() =>
    getDefaultTargetBox(result.boxNumber),
  );

  const updateSnapshot = <K extends keyof InputSnapshot>(key: K, value: InputSnapshot[K]) => {
    onChangeInput({
      ...input,
      snapshot: {
        ...input.snapshot,
        [key]: value,
      },
    });
  };

  const updateWhatIfField = <K extends keyof InputSnapshot>(key: K, value: InputSnapshot[K]) => {
    if (!whatIfEnabled) {
      onToggleWhatIf(true);
    }
    onChangeWhatIfSnapshot({
      ...whatIfSnapshot,
      [key]: value,
    });
  };

  const updateRubric = (
    field: 'rubrikKompetensi' | 'rubrikPotensi',
    index: number,
    value: number,
  ) => {
    const nextTuple = [...input.snapshot[field]] as [number, number, number, number];
    nextTuple[index] = value;
    updateSnapshot(field, nextTuple);
  };

  const whatIfResult = useMemo<TalentMappingResult>(() => {
    return calculateTalentMapping(
      {
        ...input,
        assessmentMode: 'resmi',
        snapshot: whatIfSnapshot,
      },
      checklist,
      talentOverrides,
    );
  }, [input, whatIfSnapshot, checklist, talentOverrides]);

  const targetPlan = useMemo(
    () => buildTargetBoxPlan(input, result, selectedTargetBox),
    [input, result, selectedTargetBox],
  );

  const hasWhatIfDelta =
    whatIfEnabled &&
    (Math.abs(whatIfResult.scoreX - result.scoreX) >= 0.1 ||
      Math.abs(whatIfResult.scoreY - result.scoreY) >= 0.1);

  const targetJp = input.statusAsn === 'PPPK' ? 24 : 20;
  const currentPotensi40 = score100ToPotensiRaw40(input.snapshot.potensiResmi);
  const uncheckedItems = MYASN_CHECKLIST_ITEMS.filter((item) => !checklist.includes(item.id));

  const handleApplyQuantConverter = () => {
    const pred = quantitativeScoreToSkp(quantScoreInput);
    updateSnapshot('skpPredikat', pred);
    const label = SKP_OPTIONS.find((o) => o.value === pred)?.label ?? pred;
    onCopiedToast(`Nilai kuantitatif ${quantScoreInput} dikonversi ke predikat SKP "${label}".`);
  };

  const handleApplyFastestPath = () => {
    onToggleWhatIf(true);
    onChangeWhatIfSnapshot(targetPlan.recommendedSnapshot);
  };

  return (
    <div className="space-y-6">
      {/* Compact Wizard Progress Stepper */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <p className="text-xs font-medium text-[#8A6411]">
              Simulator Profil Talenta &amp; Skenario Target · Kepka BKN No. 411/2025
            </p>
            <h1 className="text-lg sm:text-xl font-bold text-[#0F2744] mt-0.5">
              {WIZARD_STEPS[step - 1]?.full}
            </h1>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="hidden sm:inline">Draf tersimpan otomatis di browser</span>
            <button
              type="button"
              onClick={onResetForm}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Mulai dari Nol</span>
            </button>
          </div>
        </div>

        <ol className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {WIZARD_STEPS.map((st) => {
            const isActive = step === st.id;
            const isCompleted = step > st.id;
            return (
              <li key={st.id}>
                <button
                  type="button"
                  onClick={() => onStepChange(st.id)}
                  className={`w-full text-left px-3.5 py-2.5 min-h-[42px] rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0F2744] text-white border-[#0F2744]'
                      : isCompleted
                        ? 'bg-[#F3F7FB] text-[#0F2744] border-[#CBD9EB] hover:bg-[#E8EFF7]'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {st.short}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* ==================================================================== */}
      {/* STEP 1: PRE-CHECK READINESS + PROFIL, KUALIFIKASI & DISIPLIN         */}
      {/* ==================================================================== */}
      {step === 1 && (
        <div className="space-y-6">
          {/* Pre-Check Readiness & Quick Presets */}
          <div className="bg-[#FDFBF4] border border-[#EFE0B8] rounded-xl p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#8A6411]">
                  Pra-Cek Kesiapan Data MyASN / e-Kinerja
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  Siapkan 3 data kunci berikut agar hasil simulasi mendekati data SIMATA BKN:{' '}
                  <strong>(1) Predikat SKP terakhir</strong>, <strong>(2) Rekap JP Diklat</strong>,
                  dan <strong>(3) Skor Asesmen / CACT</strong> (opsional — tersedia Mode Estimasi
                  Mandiri bila belum pernah ikut).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="text-xs font-semibold text-slate-600 mr-1">Preset Cepat:</span>
                {ASN_PRESET_SCENARIOS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onLoadPreset(preset)}
                    className="px-3 py-1.5 min-h-[38px] text-xs font-semibold text-[#0F2744] bg-white border border-[#DFC684] rounded-lg hover:bg-[#FBF5E6] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {preset.shortLabel}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div>
              <h2 className="text-base font-bold text-[#0F2744]">
                A. Identitas &amp; Kategori Jabatan ASN
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Berlaku untuk seluruh kategori ASN (PNS &amp; PPPK). Kelompok jabatan digunakan untuk
                menyesuaikan rekomendasi IDP dan draf RHK e-Kinerja.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="sim-label"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  Label Simulasi / Periode
                </label>
                <input
                  id="sim-label"
                  type="text"
                  maxLength={120}
                  value={input.label}
                  onChange={(e) => onChangeInput({ ...input, label: e.target.value })}
                  placeholder="Contoh: Evaluasi Q4 2026"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>

              <div>
                <label
                  htmlFor="sim-name"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  Nama / Inisial ASN (Opsional untuk Laporan Cetak)
                </label>
                <input
                  id="sim-name"
                  type="text"
                  maxLength={100}
                  value={input.pegawaiName}
                  onChange={(e) => onChangeInput({ ...input, pegawaiName: e.target.value })}
                  placeholder="Contoh: Budi Santoso atau B.S."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#0F2744] mb-1.5">
                  Status Kepegawaian ASN
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(['PNS', 'PPPK'] as StatusAsn[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onChangeInput({ ...input, statusAsn: st })}
                      aria-pressed={input.statusAsn === st}
                      className={`px-3 py-2.5 min-h-[42px] text-sm font-semibold rounded-lg border cursor-pointer transition-colors ${
                        input.statusAsn === st
                          ? 'bg-[#0F2744] text-white border-[#0F2744]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {st} ({st === 'PNS' ? 'Min. 20 JP' : 'Min. 24 JP'})
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#0F2744] mb-1.5">
                  Lingkup Instansi
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(['Pusat', 'Daerah'] as TipeInstansi[]).map((tp) => (
                    <button
                      key={tp}
                      type="button"
                      onClick={() => onChangeInput({ ...input, tipeInstansi: tp })}
                      aria-pressed={input.tipeInstansi === tp}
                      className={`px-3 py-2.5 min-h-[42px] text-sm font-semibold rounded-lg border cursor-pointer transition-colors ${
                        input.tipeInstansi === tp
                          ? 'bg-[#0F2744] text-white border-[#0F2744]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      Instansi {tp}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <span className="block text-xs font-semibold text-[#0F2744] mb-1.5">
                  Kelompok Jabatan ASN
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {KELOMPOK_JABATAN_LIST.map((kj) => (
                    <button
                      key={kj}
                      type="button"
                      onClick={() => onChangeInput({ ...input, kelompokJabatan: kj })}
                      aria-pressed={input.kelompokJabatan === kj}
                      className={`px-3 py-2.5 min-h-[42px] text-xs sm:text-sm font-semibold rounded-lg border cursor-pointer transition-colors ${
                        input.kelompokJabatan === kj
                          ? 'bg-[#0F2744] text-white border-[#0F2744]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {kj}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="sim-jenjang"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  Jenjang Fungsional / Nama Jabatan Spesifik (Opsional)
                </label>
                <input
                  id="sim-jenjang"
                  type="text"
                  maxLength={60}
                  value={input.jenjangFungsional}
                  onChange={(e) => onChangeInput({ ...input, jenjangFungsional: e.target.value })}
                  placeholder="Contoh: Analis SDM Aparatur Ahli Muda / Kepala Seksi / Pengolah Data"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>
            </div>

            {/* B. Kualifikasi Pendidikan & Linieritas (20% Sumbu X) */}
            <div className="border-t border-slate-200 pt-6 space-y-5">
              <div>
                <h2 className="text-base font-bold text-[#0F2744]">
                  B. Kualifikasi Pendidikan Formal &amp; Kesesuaian Bidang Ilmu (Bobot 20% Sumbu X)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mengacu pada riwayat pendidikan terakhir yang telah terverifikasi di MyASN / SIASN.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="sim-pendidikan"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Jenjang Pendidikan Formal Terakhir (Bobot 10% X)
                  </label>
                  <select
                    id="sim-pendidikan"
                    value={input.snapshot.pendidikan}
                    onChange={(e) =>
                      updateSnapshot('pendidikan', e.target.value as PendidikanLevel)
                    }
                    className="w-full px-3.5 py-2.5 min-h-[42px] text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2744]"
                  >
                    {PENDIDIKAN_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} (Skor {opt.score})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="sim-linieritas"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Kesesuaian / Linieritas Bidang Ilmu (Bobot 10% X)
                  </label>
                  <select
                    id="sim-linieritas"
                    value={input.snapshot.kesesuaianBidang}
                    onChange={(e) =>
                      updateSnapshot(
                        'kesesuaianBidang',
                        e.target.value as InputSnapshot['kesesuaianBidang'],
                      )
                    }
                    className="w-full px-3.5 py-2.5 min-h-[42px] text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2744]"
                  >
                    {KESESUAIAN_BIDANG_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} (Skor {opt.score})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* C. Integritas & Moralitas — Rekam Jejak Disiplin PP 94/2021 (15% Sumbu X) */}
            <div className="border-t border-slate-200 pt-6 space-y-3">
              <div>
                <h2 className="text-base font-bold text-[#0F2744]">
                  C. Integritas &amp; Moralitas — Rekam Jejak Disiplin PP No. 94 Tahun 2021 (Bobot
                  15% Sumbu X)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rekam jejak bersih dari hukuman disiplin aktif bernilai penuh 100.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DISIPLIN_OPTIONS.map((opt) => {
                  const selected = input.snapshot.disiplinStatus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateSnapshot('disiplinStatus', opt.value)}
                      aria-pressed={selected}
                      className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#F3F7FB] border-[#0F2744] ring-1 ring-[#0F2744]/20'
                          : 'bg-white border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-[#0F2744]">{opt.label}</span>
                        <span className="font-mono tabular-nums text-xs font-semibold text-[#8A6411]">
                          {opt.score}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{opt.note}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onStepChange(2)}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors cursor-pointer"
              >
                <span>Lanjut ke Langkah 2: Sumbu Y (Kinerja)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* STEP 2: SUMBU Y (KINERJA UTAMA 60% & KINERJA PENGUAT 40%)            */}
      {/* ==================================================================== */}
      {step === 2 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-[#0F2744]">
                Sumbu Y — Evaluasi Kinerja (Total Bobot 100%)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Gabungan Kinerja Utama SKP / e-Kinerja (60%) dan Kinerja Penguat (40%: Penghargaan
                15%, Tim Kerja &amp; Inovasi 15%, Umpan Balik 360° 10%).
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums font-semibold text-[#0F2744] bg-[#F3F7FB] border border-[#D4E1F0] px-3 py-1.5 rounded-lg">
              Pratinjau Skor Y: {result.scoreY} ({result.levelY})
            </div>
          </div>

          {/* Kinerja Utama 60% */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0F2744]">
                1. Kinerja Utama — Predikat SKP / e-Kinerja Terakhir (Bobot 60%)
              </h3>
              <button
                type="button"
                onClick={() => setShowQuantConverter((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8A6411] hover:underline cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>
                  {showQuantConverter
                    ? 'Tutup Konverter Nilai Kuantitatif'
                    : 'Punya Nilai Kuantitatif Periodik? Konversi di sini'}
                </span>
              </button>
            </div>

            {showQuantConverter && (
              <div className="bg-[#FDFBF4] border border-[#EFE0B8] rounded-lg p-4 flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1">
                  <label
                    htmlFor="quant-score"
                    className="block text-xs font-semibold text-[#0F2744] mb-1"
                  >
                    Rata-rata Nilai Kuantitatif Periodik (0–100)
                  </label>
                  <input
                    id="quant-score"
                    type="number"
                    min={0}
                    max={100}
                    value={quantScoreInput}
                    onChange={(e) =>
                      setQuantScoreInput(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                    }
                    className="w-full sm:w-44 px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white"
                  />
                  <p className="text-[11px] text-slate-600 mt-1">
                    Skala konversi: &gt;=90 Sangat Baik · 75–89 Baik · 60–74 Butuh Perbaikan ·
                    45–59 Kurang · &lt;45 Sangat Kurang.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleApplyQuantConverter}
                  className="px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] cursor-pointer whitespace-nowrap"
                >
                  Terapkan ke Predikat SKP
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              {SKP_OPTIONS.map((opt) => {
                const selected = input.snapshot.skpPredikat === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateSnapshot('skpPredikat', opt.value)}
                    aria-pressed={selected}
                    className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#0F2744] text-white border-[#0F2744]'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-[#0F2744]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="text-sm font-bold">{opt.label}</span>
                      <span
                        className={`font-mono tabular-nums text-xs font-semibold ${
                          selected ? 'text-[#EFE0B8]' : 'text-[#8A6411]'
                        }`}
                      >
                        {opt.score}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] mt-1 leading-snug ${
                        selected ? 'text-slate-200' : 'text-slate-500'
                      }`}
                    >
                      {opt.note.replace(/\s*\(Konversi:\s*\d+\)/, '')}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Kinerja Penguat 40% */}
          <div className="border-t border-slate-200 pt-6 space-y-5">
            <h3 className="text-sm font-bold text-[#0F2744]">
              2. Kinerja Penguat (Total Bobot 40% · Dinormalisasi 0–100)
            </h3>

            {/* Penghargaan 15% */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#0F2744]">
                a. Penghargaan / Prestasi Kerja 5 Tahun Terakhir (Bobot 15%)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PENGHARGAAN_OPTIONS.map((opt) => {
                  const selected = input.snapshot.penghargaanScore === opt.score;
                  return (
                    <button
                      key={opt.score}
                      type="button"
                      onClick={() => updateSnapshot('penghargaanScore', opt.score)}
                      aria-pressed={selected}
                      className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#F3F7FB] border-[#0F2744] ring-1 ring-[#0F2744]/20'
                          : 'bg-white border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs sm:text-sm font-semibold text-[#0F2744]">
                          {opt.label}
                        </span>
                        <span className="font-mono tabular-nums text-xs font-semibold text-[#8A6411]">
                          {opt.score}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{opt.detail}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tim Kerja & Inovasi 15% */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#0F2744]">
                b. Penugasan Tim Kerja Lintas Unit &amp; Inovasi (Bobot 15%)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {TIM_KERJA_OPTIONS.map((opt) => {
                  const selected = input.snapshot.timKerjaScore === opt.score;
                  return (
                    <button
                      key={opt.score}
                      type="button"
                      onClick={() => updateSnapshot('timKerjaScore', opt.score)}
                      aria-pressed={selected}
                      className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#F3F7FB] border-[#0F2744] ring-1 ring-[#0F2744]/20'
                          : 'bg-white border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs sm:text-sm font-semibold text-[#0F2744]">
                          {opt.label}
                        </span>
                        <span className="font-mono tabular-nums text-xs font-semibold text-[#8A6411]">
                          {opt.score}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{opt.detail}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Umpan Balik 360° 10% */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#0F2744]">
                c. Umpan Balik Perilaku Kerja 360° BerAKHLAK (Bobot 10%)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {UMPAN_BALIK_360_OPTIONS.map((opt) => {
                  const selected = input.snapshot.umpanBalik360Score === opt.score;
                  return (
                    <button
                      key={opt.score}
                      type="button"
                      onClick={() => updateSnapshot('umpanBalik360Score', opt.score)}
                      aria-pressed={selected}
                      className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#F3F7FB] border-[#0F2744] ring-1 ring-[#0F2744]/20'
                          : 'bg-white border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs sm:text-sm font-semibold text-[#0F2744]">
                          {opt.label}
                        </span>
                        <span className="font-mono tabular-nums text-xs font-semibold text-[#8A6411]">
                          {opt.score}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{opt.detail}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onStepChange(1)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-medium text-[#0F2744] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Langkah 1</span>
            </button>
            <button
              type="button"
              onClick={() => onStepChange(3)}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] cursor-pointer"
            >
              <span>Lanjut ke Langkah 3: Sumbu X (Potensial)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* STEP 3: SUMBU X (KOMPETENSI, POTENSI 0-40/0-100, JP & PENGALAMAN)    */}
      {/* ==================================================================== */}
      {step === 3 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-[#0F2744]">
                Sumbu X — Kompetensi, Potensi &amp; Pengembangan
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pilih <strong>Mode Nilai Resmi BKN</strong> jika sudah memiliki hasil Assessment
                Center / CACT, atau <strong>Mode Estimasi Mandiri</strong> jika belum pernah ikut
                asesmen.
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums font-semibold text-[#0F2744] bg-[#F3F7FB] border border-[#D4E1F0] px-3 py-1.5 rounded-lg">
              Pratinjau Skor X: {result.scoreX} ({result.levelX})
            </div>
          </div>

          {/* Mode Ganda Switcher */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onChangeInput({ ...input, assessmentMode: 'resmi' })}
              aria-pressed={input.assessmentMode === 'resmi'}
              className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                input.assessmentMode === 'resmi'
                  ? 'bg-[#0F2744] text-white border-[#0F2744]'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-[#0F2744]'
              }`}
            >
              <div className="text-sm font-bold">Mode Nilai Resmi BKN</div>
              <p
                className={`text-xs mt-1 leading-relaxed ${
                  input.assessmentMode === 'resmi' ? 'text-slate-200' : 'text-slate-500'
                }`}
              >
                Masukkan skor resmi Uji Kompetensi (0–100) serta skor Potensi CACT / Assessment
                Center (mendukung skala 0–40 maupun 0–100).
              </p>
            </button>

            <button
              type="button"
              onClick={() => onChangeInput({ ...input, assessmentMode: 'estimasi' })}
              aria-pressed={input.assessmentMode === 'estimasi'}
              className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                input.assessmentMode === 'estimasi'
                  ? 'bg-[#0F2744] text-white border-[#0F2744]'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-[#0F2744]'
              }`}
            >
              <div className="text-sm font-bold">Mode Estimasi Mandiri (8 Butir Rubrik)</div>
              <p
                className={`text-xs mt-1 leading-relaxed ${
                  input.assessmentMode === 'estimasi' ? 'text-slate-200' : 'text-slate-500'
                }`}
              >
                Untuk ASN yang belum memiliki skor asesmen resmi. Hasil diberi label transparan
                &ldquo;Estimasi Mandiri&rdquo; beserta indikator Confidence Level.
              </p>
            </button>
          </div>

          {/* Conditional Assessment Input */}
          {input.assessmentMode === 'resmi' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 bg-slate-50 border border-slate-200 rounded-xl p-5">
              {/* Uji Kompetensi 20% */}
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="resmi-kompetensi"
                    className="text-xs font-bold text-[#0F2744]"
                  >
                    Uji Kompetensi Manajerial, Soskul &amp; Teknis (Bobot 20% X)
                  </label>
                  <span className="font-mono tabular-nums text-sm font-bold text-[#0F2744]">
                    {input.snapshot.kompetensiResmi} / 100
                  </span>
                </div>
                <input
                  id="resmi-kompetensi"
                  type="range"
                  min={0}
                  max={100}
                  value={input.snapshot.kompetensiResmi}
                  onChange={(e) => updateSnapshot('kompetensiResmi', Number(e.target.value))}
                  className="w-full accent-[#0F2744] cursor-pointer"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    aria-label="Angka skor uji kompetensi resmi"
                    value={input.snapshot.kompetensiResmi}
                    onChange={(e) =>
                      updateSnapshot(
                        'kompetensiResmi',
                        Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                      )
                    }
                    className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md bg-white"
                  />
                  <span className="text-xs text-slate-500">Skala terstandar 0–100</span>
                </div>
              </div>

              {/* Penilaian Potensi 25% — Supports 0-40 or 0-100 */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="resmi-potensi" className="text-xs font-bold text-[#0F2744]">
                    Penilaian Potensi CACT / Assessment Center (Bobot 25% X)
                  </label>
                  <div className="inline-flex items-center rounded-md border border-slate-300 bg-white p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setPotensiInputScale('40')}
                      className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                        potensiInputScale === '40'
                          ? 'bg-[#0F2744] text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      Skala 0–40
                    </button>
                    <button
                      type="button"
                      onClick={() => setPotensiInputScale('100')}
                      className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                        potensiInputScale === '100'
                          ? 'bg-[#0F2744] text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      Skala 0–100
                    </button>
                  </div>
                </div>

                {potensiInputScale === '40' ? (
                  <>
                    <input
                      id="resmi-potensi"
                      type="range"
                      min={0}
                      max={40}
                      step={0.5}
                      value={currentPotensi40}
                      onChange={(e) =>
                        updateSnapshot('potensiResmi', normalizePotensiRaw40(Number(e.target.value)))
                      }
                      className="w-full accent-[#B4861C] cursor-pointer"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={40}
                          step={0.5}
                          aria-label="Angka skor potensi skala 0 sampai 40"
                          value={currentPotensi40}
                          onChange={(e) =>
                            updateSnapshot(
                              'potensiResmi',
                              normalizePotensiRaw40(Number(e.target.value) || 0),
                            )
                          }
                          className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md bg-white"
                        />
                        <span className="text-xs text-slate-600 font-mono tabular-nums">
                          / 40 → <strong>{input.snapshot.potensiResmi}</strong>/100
                        </span>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Rumus normalisasi BKN (8 indikator × 0–5):{' '}
                      <span className="font-mono tabular-nums">
                        ({currentPotensi40} / 40) × 100 = {input.snapshot.potensiResmi}
                      </span>
                    </p>
                  </>
                ) : (
                  <>
                    <input
                      id="resmi-potensi"
                      type="range"
                      min={0}
                      max={100}
                      value={input.snapshot.potensiResmi}
                      onChange={(e) => updateSnapshot('potensiResmi', Number(e.target.value))}
                      className="w-full accent-[#B4861C] cursor-pointer"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        aria-label="Angka skor potensi skala 0 sampai 100"
                        value={input.snapshot.potensiResmi}
                        onChange={(e) =>
                          updateSnapshot(
                            'potensiResmi',
                            Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                          )
                        }
                        className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md bg-white"
                      />
                      <span className="text-xs text-slate-500 font-mono tabular-nums">
                        / 100 (setara {currentPotensi40}/40)
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* 4 Butir Rubrik Kompetensi */}
              <div className="border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F2744]">
                      Bagian A · Estimasi Mandiri Kompetensi (4 Butir · Bobot 20% X)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Pilih kondisi yang paling menggambarkan keseharian kerja Anda (skala 1–5).
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-semibold text-[#8A6411]">
                    Estimasi Skor: {rubricAverageToScore(input.snapshot.rubrikKompetensi)} / 100
                  </span>
                </div>

                <div className="space-y-4">
                  {RUBRIK_KOMPETENSI_QUESTIONS.map((q, qIdx) => (
                    <div key={q.id} className="space-y-2">
                      <div className="text-xs font-semibold text-[#0F2744]">
                        {qIdx + 1}. {q.title}
                      </div>
                      <p className="text-xs text-slate-600">{q.prompt}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5">
                        {q.anchors.map((anchor, aIdx) => {
                          const level = aIdx + 1;
                          const selected = input.snapshot.rubrikKompetensi[qIdx] === level;
                          return (
                            <button
                              key={anchor}
                              type="button"
                              onClick={() => updateRubric('rubrikKompetensi', qIdx, level)}
                              aria-pressed={selected}
                              className={`text-left p-2.5 rounded-lg border text-[11px] leading-snug transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[#0F2744] text-white border-[#0F2744]'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0F2744]'
                              }`}
                            >
                              <div
                                className={`font-mono font-bold mb-0.5 ${
                                  selected ? 'text-[#EFE0B8]' : 'text-[#8A6411]'
                                }`}
                              >
                                Level {level}
                              </div>
                              <div>{anchor}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4 Butir Rubrik Potensi */}
              <div className="border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F2744]">
                      Bagian B · Estimasi Mandiri Potensi (4 Butir · Bobot 25% X)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Dikalibrasi ke skala normalisasi potensi BKN (0–100) dengan penanda transparan
                      &ldquo;Estimasi Mandiri&rdquo;.
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-semibold text-[#8A6411]">
                    Estimasi Skor: {rubricAverageToScore(input.snapshot.rubrikPotensi)} / 100
                  </span>
                </div>

                <div className="space-y-4">
                  {RUBRIK_POTENSI_QUESTIONS.map((q, qIdx) => (
                    <div key={q.id} className="space-y-2">
                      <div className="text-xs font-semibold text-[#0F2744]">
                        {qIdx + 1}. {q.title}
                      </div>
                      <p className="text-xs text-slate-600">{q.prompt}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5">
                        {q.anchors.map((anchor, aIdx) => {
                          const level = aIdx + 1;
                          const selected = input.snapshot.rubrikPotensi[qIdx] === level;
                          return (
                            <button
                              key={anchor}
                              type="button"
                              onClick={() => updateRubric('rubrikPotensi', qIdx, level)}
                              aria-pressed={selected}
                              className={`text-left p-2.5 rounded-lg border text-[11px] leading-snug transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[#0F2744] text-white border-[#0F2744]'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0F2744]'
                              }`}
                            >
                              <div
                                className={`font-mono font-bold mb-0.5 ${
                                  selected ? 'text-[#EFE0B8]' : 'text-[#8A6411]'
                                }`}
                              >
                                Level {level}
                              </div>
                              <div>{anchor}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* JP Diklat & Pengalaman Jabatan (20% Sumbu X) */}
          <div className="border-t border-slate-200 pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="sim-jp" className="text-xs font-bold text-[#0F2744]">
                  Pemenuhan JP Diklat / Pelatihan Tahun Berjalan (Bobot 10% X)
                </label>
                <span className="font-mono tabular-nums text-sm font-bold text-[#0F2744]">
                  {input.snapshot.jpDiklat} JP
                </span>
              </div>
              <input
                id="sim-jp"
                type="range"
                min={0}
                max={60}
                value={Math.min(60, input.snapshot.jpDiklat)}
                onChange={(e) => updateSnapshot('jpDiklat', Number(e.target.value))}
                className="w-full accent-[#0F2744] cursor-pointer"
              />
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={0}
                  max={200}
                  aria-label="Jumlah Jam Pelajaran Diklat"
                  value={input.snapshot.jpDiklat}
                  onChange={(e) =>
                    updateSnapshot(
                      'jpDiklat',
                      Math.max(0, Math.min(200, Number(e.target.value) || 0)),
                    )
                  }
                  className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                />
                <span className="text-xs text-slate-600">
                  Standar minimal {input.statusAsn}:{' '}
                  <strong className="font-mono tabular-nums">{targetJp} JP/tahun</strong>
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="sim-pengalaman" className="block text-xs font-bold text-[#0F2744]">
                Pengalaman Jabatan, Mutasi &amp; Riwayat Plt./Plh. (Bobot 10% X)
              </label>
              <select
                id="sim-pengalaman"
                value={input.snapshot.pengalamanJabatanScore}
                onChange={(e) => updateSnapshot('pengalamanJabatanScore', Number(e.target.value))}
                className="w-full px-3.5 py-2.5 min-h-[42px] text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2744]"
              >
                {PENGALAMAN_JABATAN_OPTIONS.map((opt) => (
                  <option key={opt.score} value={opt.score}>
                    {opt.label} (Skor {opt.score})
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500">
                {PENGALAMAN_JABATAN_OPTIONS.find(
                  (o) => o.score === input.snapshot.pengalamanJabatanScore,
                )?.detail}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onStepChange(2)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-medium text-[#0F2744] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Langkah 2</span>
            </button>
            <button
              type="button"
              onClick={() => onStepChange(4)}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] cursor-pointer"
            >
              <span>Buka Ruang Kerja Hasil &amp; Skenario Target</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* STEP 4: RUANG KERJA TERPADU (9-BOX + WHAT-IF + ASISTEN E-KINERJA)    */}
      {/* ==================================================================== */}
      {step === 4 && (
        <div className="space-y-6">
          {/* Top Workspace Action Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500">
                {input.statusAsn} · {input.kelompokJabatan}
                {input.jenjangFungsional ? ` (${input.jenjangFungsional})` : ''} · Instansi{' '}
                {input.tipeInstansi} ·{' '}
                <strong className="text-[#0F2744]">
                  {result.isEstimated ? 'Estimasi Mandiri' : 'Nilai Resmi BKN'}
                </strong>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F2744] mt-0.5">
                {input.label || 'Ruang Kerja Pemetaan 9-Box SIMATA'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onStepChange(1)}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-[#0F2744] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Ubah Input</span>
              </button>

              <button
                type="button"
                onClick={onSaveSimulation}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5 text-[#EFE0B8]" />
                <span>
                  {isSaving
                    ? 'Menyimpan...'
                    : activeSavedId
                      ? 'Perbarui Riwayat Akun'
                      : isSignedIn
                        ? 'Simpan ke Riwayat Akun'
                        : 'Masuk & Simpan ke Riwayat'}
                </span>
              </button>

              <button
                type="button"
                onClick={onPrintA4}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#0F2744] bg-[#FDFBF4] border border-[#DFC684] rounded-lg hover:bg-[#F7ECCD] transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-[#8A6411]" />
                <span>Cetak / PDF A4</span>
              </button>

              <button
                type="button"
                onClick={onDownloadPdf}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh PDF</span>
              </button>
            </div>
          </div>

          {saveFeedback && (
            <div
              role="status"
              className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2 ${
                saveFeedback.tone === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <span>{saveFeedback.text}</span>
              {saveFeedback.tone === 'success' && (
                <button
                  type="button"
                  onClick={onOpenHistory}
                  className="font-semibold underline underline-offset-4 cursor-pointer"
                >
                  Lihat Riwayat Akun
                </button>
              )}
            </div>
          )}

          {/* TWO-ZONE UNIFIED LIVE WORKSPACE */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* LEFT ZONE: Live 9-Box Matrix, Confidence Level & What-If Toggle */}
            <div className="xl:col-span-5 xl:sticky xl:top-20 space-y-5">
              {/* Primary Box & Confidence Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#8A6411]">{result.boxInfo.zone}</p>
                    <h3 className="text-xl font-bold text-[#0F2744] mt-0.5 leading-snug">
                      Kotak {result.boxNumber} — {result.boxInfo.shortTitle}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">{result.boxInfo.officialLabel}</p>
                  </div>
                  <div className="shrink-0 rounded-lg bg-slate-50 border border-slate-200 px-3 py-1.5 text-center font-mono tabular-nums">
                    <div className="text-[10px] text-slate-500 whitespace-nowrap">Confidence</div>
                    <div
                      className={`text-base font-bold leading-tight mt-0.5 ${
                        result.confidenceScore >= 85
                          ? 'text-emerald-700'
                          : result.confidenceScore >= 68
                            ? 'text-[#8A6411]'
                            : 'text-amber-700'
                      }`}
                    >
                      {result.confidenceScore}%
                    </div>
                  </div>
                </div>

                {/* Numeric Score Strip */}
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <div className="text-[11px] text-slate-500">Sumbu X (Potensial)</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[#0F2744] mt-0.5">
                      {result.scoreX}
                    </div>
                    <div className="text-[11px] text-slate-600">{result.levelX}</div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <div className="text-[11px] text-slate-500">Sumbu Y (Kinerja)</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[#0F2744] mt-0.5">
                      {result.scoreY}
                    </div>
                    <div className="text-[11px] text-slate-600 truncate">{result.levelY}</div>
                  </div>
                  <div className="bg-[#FDFBF4] border border-[#EFE0B8] rounded-lg p-2.5">
                    <div className="text-[11px] text-[#8A6411]">Skor Talenta</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[#0F2744] mt-0.5">
                      {result.talentScore}
                    </div>
                    <div className="text-[11px] text-[#8A6411]">
                      {result.confidence.label.split(' ')[0]}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{result.confidence.note}</p>

                {/* What-If Mode Switch */}
                <div className="border-t border-slate-100 pt-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-[#0F2744] flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-[#B4861C]" />
                      <span>Aktifkan Simulasi Target (What-If)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Tampilkan titik proyeksi kedua, panah perpindahan kotak, dan sinkronisasi RHK.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={whatIfEnabled}
                    aria-label="Aktifkan Simulasi Target What-If"
                    onClick={() => onToggleWhatIf(!whatIfEnabled)}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      whatIfEnabled ? 'bg-[#B4861C]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                        whatIfEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Live Matrix */}
                <div className="pt-1">
                  <NineBoxMatrix
                    compact
                    interactive={whatIfEnabled}
                    selectedBox={whatIfEnabled ? selectedTargetBox : undefined}
                    onSelectBox={whatIfEnabled ? setSelectedTargetBox : undefined}
                    primaryPoint={{
                      scoreX: result.scoreX,
                      scoreY: result.scoreY,
                      boxNumber: result.boxNumber,
                      label: 'Saat Ini',
                    }}
                    secondaryPoint={
                      whatIfEnabled
                        ? {
                            scoreX: whatIfResult.scoreX,
                            scoreY: whatIfResult.scoreY,
                            boxNumber: whatIfResult.boxNumber,
                            label: 'Target',
                          }
                        : null
                    }
                  />
                </div>

                {/* Projected Delta Strip when What-If is ON */}
                {whatIfEnabled && (
                  <div className="bg-[#FDFBF4] border border-[#DFC684] rounded-lg p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#0F2744]">
                        Proyeksi: Kotak {result.boxNumber} →{' '}
                        <span className="text-[#8A6411]">Kotak {whatIfResult.boxNumber}</span>
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-emerald-700">
                        ΔX {fmtDelta(whatIfResult.scoreX - result.scoreX)} · ΔY{' '}
                        {fmtDelta(whatIfResult.scoreY - result.scoreY)}
                      </span>
                    </div>

                    {/* Quick Target Box Selector + Auto Path Button */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-slate-600 mr-1">Kotak Tujuan:</span>
                      {[7, 8, 9].map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setSelectedTargetBox(b)}
                          className={`px-2.5 py-1 text-[11px] font-mono font-semibold rounded border cursor-pointer ${
                            selectedTargetBox === b
                              ? 'bg-[#0F2744] text-white border-[#0F2744]'
                              : 'bg-white text-[#0F2744] border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          Kotak {b}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={handleApplyFastestPath}
                        className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-[#B4861C] rounded hover:bg-[#8A6411] cursor-pointer whitespace-nowrap"
                      >
                        <Target className="w-3 h-3" />
                        <span>Simulasikan Jalur Tercepat</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Gap Analysis to Talent Pool (Kotak 7, 8, 9) */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h4 className="text-sm font-bold text-[#0F2744]">
                  Analisis Selisih Poin (Gap) Menuju Talent Pool
                </h4>
                <div className="space-y-2 text-xs">
                  {(
                    [
                      {
                        box: 7,
                        desc: 'Kinerja >= 60 · Potensial >= 80',
                        gap: result.gapToBox7,
                      },
                      {
                        box: 8,
                        desc: 'Kinerja >= 80 · Potensial >= 60',
                        gap: result.gapToBox8,
                      },
                      {
                        box: 9,
                        desc: 'Kinerja >= 80 · Potensial >= 80 (Suksesi Utama)',
                        gap: result.gapToBox9,
                      },
                    ] as const
                  ).map((row) => (
                    <div
                      key={row.box}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200"
                    >
                      <div>
                        <span className="font-bold text-[#0F2744]">Kotak {row.box}</span>
                        <span className="text-slate-500 ml-1.5 font-mono text-[11px]">
                          ({row.desc})
                        </span>
                      </div>
                      {row.gap.achieved ? (
                        <span className="font-semibold text-emerald-700">Tercapai</span>
                      ) : (
                        <span className="font-mono tabular-nums font-semibold text-[#8A6411]">
                          Kurang X: +{row.gap.deltaX} · Y: +{row.gap.deltaY}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Catatan PermenPANRB No. 20 Tahun 2025: Kandidat Talent Pool (Kotak 7, 8, dan 9)
                  tetap melalui penilaian kompetensi teknis tambahan oleh Komite Talenta saat
                  pengisian jabatan target.
                </p>
              </div>
            </div>

            {/* RIGHT ZONE: What-If Levers, e-Kinerja Assistant, Top 3 IDP + MyASN Checklist, Transparent Breakdown */}
            <div className="xl:col-span-7 space-y-6">
              {/* 1. Panel Tuas Skenario Target (What-If) */}
              <section
                aria-labelledby="heading-tuas-whatif"
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold text-[#8A6411]">
                      Skenario Target Terpadu · Urutan Marginal Gain per Effort
                    </p>
                    <h3 id="heading-tuas-whatif" className="text-lg font-bold text-[#0F2744] mt-0.5">
                      Tuas Intervensi Kenaikan Kotak (What-If)
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    {whatIfEnabled && (
                      <button
                        type="button"
                        onClick={onResetWhatIf}
                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset</span>
                      </button>
                    )}
                    {hasWhatIfDelta && (
                      <button
                        type="button"
                        onClick={onApplyWhatIfToBaseline}
                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] cursor-pointer"
                      >
                        <BookmarkCheck className="w-3.5 h-3.5 text-[#EFE0B8]" />
                        <span>Jadikan Profil Utama</span>
                      </button>
                    )}
                  </div>
                </div>

                {!whatIfEnabled ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      Aktifkan <strong>Simulasi Target (What-If)</strong> untuk menggeser tuas SKP,
                      Tim Kerja, JP Diklat, atau Asesmen dan melihat perpindahan kotak serta draf
                      RHK e-Kinerja secara seketika.
                    </p>
                    <button
                      type="button"
                      onClick={() => onToggleWhatIf(true)}
                      className="px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Aktifkan Tuas What-If
                    </button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {/* Regulatory Prerequisite Notice for Sumbu Y Levers */}
                    <div className="bg-[#F3F7FB] border border-[#D4E1F0] rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-slate-700">
                      <Info className="w-4 h-4 text-[#0F2744] shrink-0 mt-0.5" />
                      <p className="leading-relaxed">
                        <strong>Prasyarat Tuas Sumbu Y (PermenPANRB 6/2022 &amp; PerBKN 2/2026):</strong>{' '}
                        Kenaikan predikat kinerja hanya realistis apabila ditopang kesepakatan
                        ekspektasi RHK, kelengkapan bukti dukung periodik, dan dialog kinerja yang
                        konsisten. Mengubah tuas Sumbu Y di bawah otomatis memperbarui{' '}
                        <strong>Asisten Operasional e-Kinerja</strong>.
                      </p>
                    </div>

                    {/* Sumbu Y Levers (Highest Marginal Gain) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="whatif-skp"
                          className="block text-xs font-semibold text-[#0F2744] mb-1"
                        >
                          [Y · 60%] Predikat SKP / e-Kinerja (Dampak Terbesar)
                        </label>
                        <select
                          id="whatif-skp"
                          value={whatIfSnapshot.skpPredikat}
                          onChange={(e) =>
                            updateWhatIfField('skpPredikat', e.target.value as SkpPredikat)
                          }
                          className="w-full px-3 py-2 min-h-[40px] text-xs sm:text-sm border border-slate-300 rounded-lg bg-white"
                        >
                          {SKP_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label} (Konversi {o.score})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="whatif-tim"
                          className="block text-xs font-semibold text-[#0F2744] mb-1"
                        >
                          [Y · 15%] Penugasan Tim Kerja &amp; Inovasi
                        </label>
                        <select
                          id="whatif-tim"
                          value={whatIfSnapshot.timKerjaScore}
                          onChange={(e) =>
                            updateWhatIfField('timKerjaScore', Number(e.target.value))
                          }
                          className="w-full px-3 py-2 min-h-[40px] text-xs sm:text-sm border border-slate-300 rounded-lg bg-white"
                        >
                          {TIM_KERJA_OPTIONS.map((o) => (
                            <option key={o.score} value={o.score}>
                              {o.label} ({o.score})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="whatif-penghargaan"
                          className="block text-xs font-semibold text-[#0F2744] mb-1"
                        >
                          [Y · 15%] Penghargaan / Prestasi (5 Tahun Terakhir)
                        </label>
                        <select
                          id="whatif-penghargaan"
                          value={whatIfSnapshot.penghargaanScore}
                          onChange={(e) =>
                            updateWhatIfField('penghargaanScore', Number(e.target.value))
                          }
                          className="w-full px-3 py-2 min-h-[40px] text-xs sm:text-sm border border-slate-300 rounded-lg bg-white"
                        >
                          {PENGHARGAAN_OPTIONS.map((o) => (
                            <option key={o.score} value={o.score}>
                              {o.label} ({o.score})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="whatif-feedback"
                          className="block text-xs font-semibold text-[#0F2744] mb-1"
                        >
                          [Y · 10%] Umpan Balik Perilaku 360° BerAKHLAK
                        </label>
                        <select
                          id="whatif-feedback"
                          value={whatIfSnapshot.umpanBalik360Score}
                          onChange={(e) =>
                            updateWhatIfField('umpanBalik360Score', Number(e.target.value))
                          }
                          className="w-full px-3 py-2 min-h-[40px] text-xs sm:text-sm border border-slate-300 rounded-lg bg-white"
                        >
                          {UMPAN_BALIK_360_OPTIONS.map((o) => (
                            <option key={o.score} value={o.score}>
                              {o.label} ({o.score})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Sumbu X Levers */}
                    <div className="border-t border-slate-100 pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="flex justify-between text-xs font-semibold text-[#0F2744] mb-1">
                          <label htmlFor="whatif-jp">[X · 10%] Target JP Diklat</label>
                          <span className="font-mono tabular-nums text-[#8A6411]">
                            {whatIfSnapshot.jpDiklat} JP
                          </span>
                        </div>
                        <input
                          id="whatif-jp"
                          type="range"
                          min={0}
                          max={48}
                          value={Math.min(48, whatIfSnapshot.jpDiklat)}
                          onChange={(e) => updateWhatIfField('jpDiklat', Number(e.target.value))}
                          className="w-full accent-[#0F2744] cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-semibold text-[#0F2744] mb-1">
                          <label htmlFor="whatif-pot">[X · 25%] Skor Potensi (CACT)</label>
                          <span className="font-mono tabular-nums text-[#8A6411]">
                            {whatIfSnapshot.potensiResmi} ({score100ToPotensiRaw40(whatIfSnapshot.potensiResmi)}/40)
                          </span>
                        </div>
                        <input
                          id="whatif-pot"
                          type="range"
                          min={30}
                          max={100}
                          value={whatIfSnapshot.potensiResmi}
                          onChange={(e) => updateWhatIfField('potensiResmi', Number(e.target.value))}
                          className="w-full accent-[#B4861C] cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-semibold text-[#0F2744] mb-1">
                          <label htmlFor="whatif-komp">[X · 20%] Skor Uji Kompetensi</label>
                          <span className="font-mono tabular-nums text-[#8A6411]">
                            {whatIfSnapshot.kompetensiResmi}
                          </span>
                        </div>
                        <input
                          id="whatif-komp"
                          type="range"
                          min={30}
                          max={100}
                          value={whatIfSnapshot.kompetensiResmi}
                          onChange={(e) =>
                            updateWhatIfField('kompetensiResmi', Number(e.target.value))
                          }
                          className="w-full accent-[#0F2744] cursor-pointer"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="whatif-exp"
                          className="block text-xs font-semibold text-[#0F2744] mb-1"
                        >
                          [X · 10%] Pengalaman / Rotasi / Plt.
                        </label>
                        <select
                          id="whatif-exp"
                          value={whatIfSnapshot.pengalamanJabatanScore}
                          onChange={(e) =>
                            updateWhatIfField('pengalamanJabatanScore', Number(e.target.value))
                          }
                          className="w-full px-3 py-2 min-h-[40px] text-xs sm:text-sm border border-slate-300 rounded-lg bg-white"
                        >
                          {PENGALAMAN_JABATAN_OPTIONS.map((o) => (
                            <option key={o.score} value={o.score}>
                              {o.label} ({o.score})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* 2. Asisten Operasional e-Kinerja (Siklus Pra — Saat — Pasca Tindakan) */}
              <EKinerjaAssistantWorkspaceSection
                input={input}
                checklist={checklist}
                onToggleChecklist={onToggleChecklist}
                whatIfEnabled={whatIfEnabled}
                whatIfSnapshot={whatIfSnapshot}
                eKinerjaPlan={eKinerjaPlan}
                eKinerjaWorkspace={eKinerjaWorkspace}
                onChangeEKinerjaWorkspace={onChangeEKinerjaWorkspace}
                phase={eKinerjaPhase}
                onPhaseChange={onChangeEKinerjaPhase}
                onSyncPredicateToSumbuY={onSyncPredicateToSumbuY}
                onCopiedToast={onCopiedToast}
              />

              {/* 3. Top 3 Quick Wins IDP & Linked MyASN / e-Kinerja Checklist */}
              <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
                <div className="border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8A6411]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Individual Development Plan (Model 70:20:10) · Marginal Gain per Effort</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#0F2744] mt-0.5">
                    Top 3 Quick Wins IDP &amp; Checklist Pemutakhiran MyASN
                  </h3>
                </div>

                <div className="space-y-3">
                  {result.idpRecommendations.map((rec, idx) => (
                    <div
                      key={rec.id}
                      className="border border-slate-200 rounded-lg p-4 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4 className="text-sm font-bold text-[#0F2744]">
                          {idx + 1}. {rec.title}
                        </h4>
                        <span className="font-mono tabular-nums text-xs font-semibold text-[#8A6411]">
                          {rec.estimatedGain}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{rec.action}</p>
                      <div className="text-[11px] text-slate-500 pt-1">
                        {rec.priority} · {rec.axis} · {rec.effortLevel} · {rec.method702010} ·{' '}
                        <span className="text-[#0F2744] font-medium">{rec.myAsnLink}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Linked MyASN / SIASN & e-Kinerja Checklist */}
                <div className="border-t border-slate-200 pt-5 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-[#0F2744]">
                        Daftar Cek Pemutakhiran Data MyASN / SIASN &amp; e-Kinerja
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Centang item yang sudah terverifikasi di akun Anda — progres otomatis
                        memengaruhi indikator Confidence Level.
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-bold text-[#0F2744]">
                      {checklist.length}/{MYASN_CHECKLIST_ITEMS.length} Terverifikasi
                    </span>
                  </div>

                  {uncheckedItems.length > 0 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2.5 text-xs text-amber-900">
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <span>
                        <strong>Perhatian Risiko Skor:</strong> Terdapat{' '}
                        <strong>{uncheckedItems.length} item data</strong> yang belum dicentang.
                        Data yang belum dimutakhirkan di MyASN/e-Kinerja berisiko menurunkan skor
                        aktual saat penarikan data SIMATA BKN.
                      </span>
                    </div>
                  )}

                  <div className="space-y-2">
                    {MYASN_CHECKLIST_ITEMS.map((item) => {
                      const checked = checklist.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          className={`flex items-start gap-3 p-3 rounded-lg border transition-colors cursor-pointer ${
                            checked
                              ? 'bg-emerald-50/50 border-emerald-200'
                              : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleChecklist(item.id)}
                            className="mt-0.5 h-4 w-4 accent-[#0F2744] rounded cursor-pointer"
                          />
                          <div className="flex-1 min-w-0 text-xs">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <span
                                className={`font-semibold ${
                                  checked ? 'text-emerald-900 line-through' : 'text-[#0F2744]'
                                }`}
                              >
                                {item.title}
                              </span>
                              <span className="font-mono tabular-nums text-[11px] text-slate-500">
                                {item.platform} · {item.axisImpact}
                              </span>
                            </div>
                            <p className="text-slate-600 mt-0.5 leading-relaxed">
                              {checked ? item.description : item.riskWarning}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* 4. Collapsible Transparent Score Audit Table */}
              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowBreakdown((v) => !v)}
                  aria-expanded={showBreakdown}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div>
                    <h3 className="text-sm font-bold text-[#0F2744]">
                      Rincian Transparan Perhitungan Skor X &amp; Y (Audit Mandiri)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Lihat bobot persentase, nilai mentah ternormalisasi, dan kontribusi setiap
                      sub-komponen Kepka BKN 411/2025.
                    </p>
                  </div>
                  {showBreakdown ? (
                    <ChevronUp className="w-5 h-5 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-500 shrink-0" />
                  )}
                </button>

                {showBreakdown && (
                  <div className="px-5 pb-5 border-t border-slate-100 overflow-x-auto">
                    <table className="w-full text-xs mt-3">
                      <thead>
                        <tr className="text-left text-slate-500 border-b border-slate-200">
                          <th className="py-2 pr-3 font-medium">Sumbu &amp; Komponen</th>
                          <th className="py-2 pr-3 font-medium">Kondisi Input</th>
                          <th className="py-2 pr-3 font-medium text-right">Bobot</th>
                          <th className="py-2 pr-3 font-medium text-right">Skor</th>
                          <th className="py-2 font-medium text-right">Kontribusi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {[...result.breakdownY, ...result.breakdownX].map((row) => (
                          <tr key={row.id}>
                            <td className="py-2.5 pr-3">
                              <span className="font-mono font-bold text-[#0F2744] mr-1">
                                [{row.axis}]
                              </span>
                              <span className="font-medium text-slate-900">{row.label}</span>
                            </td>
                            <td className="py-2.5 pr-3 text-slate-600">{row.detailText}</td>
                            <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                              {row.weightPercent}%
                            </td>
                            <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                              {row.rawScore}
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums font-bold text-[#0F2744]">
                              {row.weightedScore}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          </div>

          {/* MODUL v2.2.1: Mode Pemetaan, Validasi 5 Tahun, Anomali SIASN & Strategi Suksesi, Profiling Suplemen */}
          <TalentV221ModulesPanel
            input={input}
            supplemental={supplemental}
            weights={simataWeights}
            onChangeSupplemental={onChangeSupplemental}
          />

          {/* ASISTEN ANALISIS MANAJEMEN TALENTA v2.2.1 (GEMINI AI TERGROUNDING + JSON SCHEMA + 3 KASUS UJI) */}
          <TalentAnalystAssistantPanel
            input={input}
            supplemental={supplemental}
            weights={simataWeights}
            onApplyTestCase={onApplyV221TestCase}
            onCopiedToast={onCopiedToast}
          />
        </div>
      )}
    </div>
  );
};
