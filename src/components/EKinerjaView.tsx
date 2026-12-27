import React from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  Download,
  Printer,
  Save,
  SlidersHorizontal,
} from 'lucide-react';
import {
  type EKinerjaOperationalPlan,
  type EkinerjaAssistantWorkspace,
  type OfficialEvaluationPredicate,
} from '../lib/eKinerjaActionBuilder';
import {
  type AsnSimulationInput,
  type InputSnapshot,
  type KelompokJabatan,
  type MyAsnChecklistItem,
  type TalentMappingResult,
} from '../lib/simataEngine';
import {
  EKinerjaAssistantWorkspaceSection,
  type EkinerjaPhase,
} from './EKinerjaAssistantWorkspaceSection';
import { NineBoxMatrix } from './NineBoxMatrix';

interface EKinerjaViewProps {
  input: AsnSimulationInput;
  result: TalentMappingResult;
  whatIfEnabled: boolean;
  whatIfSnapshot: InputSnapshot;
  whatIfResult: TalentMappingResult | null;
  checklist: MyAsnChecklistItem['id'][];
  onToggleChecklist: (id: MyAsnChecklistItem['id']) => void;
  onChangeInput: (next: AsnSimulationInput) => void;
  eKinerjaPlan: EKinerjaOperationalPlan;
  eKinerjaWorkspace: EkinerjaAssistantWorkspace;
  onChangeEKinerjaWorkspace: React.Dispatch<React.SetStateAction<EkinerjaAssistantWorkspace>>;
  phase: EkinerjaPhase;
  onPhaseChange: (phase: EkinerjaPhase) => void;
  onSyncPredicateToSumbuY: (
    predicate: OfficialEvaluationPredicate,
    applyToBaseline?: boolean,
  ) => void;
  onOpenSimulatorWorkspace: () => void;
  onSaveSimulation: () => void;
  onPrintA4: () => void;
  onDownloadPdf: () => void;
  onCopiedToast: (msg: string) => void;
  isSaving: boolean;
  activeSavedId: string | null;
  isSignedIn: boolean;
  saveFeedback: { tone: 'success' | 'error'; text: string } | null;
  onOpenHistory: () => void;
}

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

export const EKinerjaView: React.FC<EKinerjaViewProps> = ({
  input,
  result,
  whatIfEnabled,
  whatIfSnapshot,
  whatIfResult,
  checklist,
  onToggleChecklist,
  onChangeInput,
  eKinerjaPlan,
  eKinerjaWorkspace,
  onChangeEKinerjaWorkspace,
  phase,
  onPhaseChange,
  onSyncPredicateToSumbuY,
  onOpenSimulatorWorkspace,
  onSaveSimulation,
  onPrintA4,
  onDownloadPdf,
  onCopiedToast,
  isSaving,
  activeSavedId,
  isSignedIn,
  saveFeedback,
  onOpenHistory,
}) => {
  const hasWhatIfDelta =
    Boolean(whatIfEnabled && whatIfResult) &&
    (Math.abs((whatIfResult?.scoreX ?? result.scoreX) - result.scoreX) >= 0.1 ||
      Math.abs((whatIfResult?.scoreY ?? result.scoreY) - result.scoreY) >= 0.1);

  return (
    <div className="space-y-6">
      {/* Top Action & Context Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#8A6411]">
            Asisten Operasional e-Kinerja · Terhubung Langsung ke Matriks 9-Box SIMATA
          </p>
          <h1 className="text-lg sm:text-xl font-bold text-[#0F2744] mt-0.5 leading-snug">
            Ruang Kerja Siklus e-Kinerja ASN (Pra · Saat · Pasca Tindakan)
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Seluruh draf RHK, aksi, kinerja harian, indeks bukti, dan kalkulasi realisasi otomatis
            tersinkron dengan tab <strong>Simulator &amp; Target</strong> serta tersimpan aman per
            akun.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSaveSimulation}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {activeSavedId ? (
              <BookmarkCheck className="w-3.5 h-3.5 text-[#EFE0B8]" />
            ) : (
              <Save className="w-3.5 h-3.5 text-[#EFE0B8]" />
            )}
            <span>
              {isSaving
                ? 'Menyimpan...'
                : activeSavedId
                  ? 'Perbarui di Riwayat'
                  : isSignedIn
                    ? 'Simpan ke Riwayat'
                    : 'Masuk & Simpan'}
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

      {/* Two-Column Synchronized Layout: Live 9-Box Anchor + Shared e-Kinerja Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Sticky Column: Live 9-Box Matrix & Profile Sync Anchor */}
        <aside className="xl:col-span-4 xl:sticky xl:top-20 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#8A6411]">{result.boxInfo.zone}</p>
                <h2 className="text-base font-bold text-[#0F2744] mt-0.5 leading-snug">
                  Kotak {result.boxNumber} · {result.boxInfo.shortTitle}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {input.label || 'Simulasi Profil ASN'}
                </p>
              </div>
              <div className="shrink-0 rounded-lg bg-[#F3F7FB] border border-[#D4E1F0] px-2.5 py-1.5 text-center font-mono tabular-nums">
                <div className="text-[10px] text-slate-500">Y / X</div>
                <div className="text-xs font-bold text-[#0F2744]">
                  {result.scoreY} / {result.scoreX}
                </div>
              </div>
            </div>

            {/* Quick Job Group Selector synced to Simulator Input */}
            <div>
              <label
                htmlFor="ekinerja-standalone-job-group"
                className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 mb-1"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#B4861C]" />
                <span>Kelompok Jabatan ASN (Sinkron ke Simulator)</span>
              </label>
              <select
                id="ekinerja-standalone-job-group"
                value={input.kelompokJabatan}
                onChange={(e) =>
                  onChangeInput({
                    ...input,
                    kelompokJabatan: e.target.value as KelompokJabatan,
                  })
                }
                className="w-full px-3 py-2 min-h-[40px] text-xs font-medium border border-slate-300 rounded-lg bg-white text-[#0F2744]"
              >
                {KELOMPOK_JABATAN_LIST.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
            </div>

            {/* Live What-If Projection Strip when Active */}
            {whatIfEnabled && whatIfResult && (
              <div className="bg-[#FDFBF4] border border-[#EFE0B8] rounded-lg p-3 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#8A6411]">Proyeksi Target Aktif</span>
                  <span className="font-mono tabular-nums font-bold text-[#0F2744]">
                    Kotak {whatIfResult.boxNumber}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 font-mono tabular-nums">
                  <span>
                    Skor Y: <strong className="text-[#0F2744]">{whatIfResult.scoreY}</strong> (
                    {fmtDelta(whatIfResult.scoreY - result.scoreY)})
                  </span>
                  <span>
                    Skor X: <strong className="text-[#0F2744]">{whatIfResult.scoreX}</strong> (
                    {fmtDelta(whatIfResult.scoreX - result.scoreX)})
                  </span>
                </div>
              </div>
            )}

            {/* Live 9-Box Matrix */}
            <NineBoxMatrix
              primaryPoint={{
                scoreX: result.scoreX,
                scoreY: result.scoreY,
                boxNumber: result.boxNumber,
                label: 'Saat Ini',
              }}
              secondaryPoint={
                hasWhatIfDelta && whatIfResult
                  ? {
                      scoreX: whatIfResult.scoreX,
                      scoreY: whatIfResult.scoreY,
                      boxNumber: whatIfResult.boxNumber,
                      label: 'Target',
                    }
                  : null
              }
              compact
              interactive={false}
            />

            <button
              type="button"
              onClick={onOpenSimulatorWorkspace}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[40px] text-xs font-semibold text-[#0F2744] bg-[#F3F7FB] border border-[#D4E1F0] rounded-lg hover:bg-[#E8EFF7] transition-colors cursor-pointer"
            >
              <span>Buka Ruang Kerja Simulator 9-Box</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </aside>

        {/* Right Main Column: Identical Shared Asisten e-Kinerja Workspace */}
        <div className="xl:col-span-8 min-w-0">
          <EKinerjaAssistantWorkspaceSection
            input={input}
            checklist={checklist}
            onToggleChecklist={onToggleChecklist}
            whatIfEnabled={whatIfEnabled}
            whatIfSnapshot={whatIfSnapshot}
            eKinerjaPlan={eKinerjaPlan}
            eKinerjaWorkspace={eKinerjaWorkspace}
            onChangeEKinerjaWorkspace={onChangeEKinerjaWorkspace}
            phase={phase}
            onPhaseChange={onPhaseChange}
            onSyncPredicateToSumbuY={onSyncPredicateToSumbuY}
            onCopiedToast={onCopiedToast}
          />
        </div>
      </div>
    </div>
  );
};
