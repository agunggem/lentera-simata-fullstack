import React, { useMemo, useState } from 'react';
import { CalendarClock, Check, Copy } from 'lucide-react';
import {
  auditRhkDraft,
  buildEkinerjaPeriodConfig,
  formatFullEKinerjaPlanText,
  getCutoffCountdown,
  skpPredikatToOfficialPredicate,
  summarizeValidEvidenceForCutoff,
  type EKinerjaOperationalPlan,
  type EkinerjaAssistantWorkspace,
  type EkinerjaPeriodType,
  type EkinerjaPeriodicMode,
  type OfficialEvaluationPredicate,
} from '../lib/eKinerjaActionBuilder';
import {
  type AsnSimulationInput,
  type InputSnapshot,
  type MyAsnChecklistItem,
} from '../lib/simataEngine';
import { EKinerjaExecutionPanel } from './EKinerjaExecutionPanel';
import { EKinerjaPostActionPanel } from './EKinerjaPostActionPanel';
import { EKinerjaPreActionPanel } from './EKinerjaPreActionPanel';

export type EkinerjaPhase = 'pra' | 'saat' | 'pasca';

interface EKinerjaAssistantWorkspaceSectionProps {
  input: AsnSimulationInput;
  checklist: MyAsnChecklistItem['id'][];
  onToggleChecklist: (id: MyAsnChecklistItem['id']) => void;
  whatIfEnabled: boolean;
  whatIfSnapshot: InputSnapshot;
  eKinerjaPlan: EKinerjaOperationalPlan;
  eKinerjaWorkspace: EkinerjaAssistantWorkspace;
  onChangeEKinerjaWorkspace: React.Dispatch<React.SetStateAction<EkinerjaAssistantWorkspace>>;
  phase: EkinerjaPhase;
  onPhaseChange: (phase: EkinerjaPhase) => void;
  onSyncPredicateToSumbuY: (
    predicate: OfficialEvaluationPredicate,
    applyToBaseline?: boolean,
  ) => void;
  onCopiedToast: (msg: string) => void;
}

export const EKinerjaAssistantWorkspaceSection: React.FC<
  EKinerjaAssistantWorkspaceSectionProps
> = ({
  input,
  checklist,
  onToggleChecklist,
  whatIfEnabled,
  whatIfSnapshot,
  eKinerjaPlan,
  eKinerjaWorkspace,
  onChangeEKinerjaWorkspace,
  phase,
  onPhaseChange,
  onSyncPredicateToSumbuY,
  onCopiedToast,
}) => {
  const [eKinerjaCopiedAll, setEKinerjaCopiedAll] = useState<boolean>(false);

  const cutoffCountdown = useMemo(
    () => getCutoffCountdown(eKinerjaWorkspace.period.cutoffDate),
    [eKinerjaWorkspace.period.cutoffDate],
  );

  const eKinerjaPassedRhkCount = useMemo(
    () => eKinerjaWorkspace.rhkList.filter((r) => auditRhkDraft(r).auditPassed).length,
    [eKinerjaWorkspace.rhkList],
  );

  const eKinerjaValidEvidenceCount = useMemo(
    () => summarizeValidEvidenceForCutoff(eKinerjaWorkspace.evidenceIndex).validCount,
    [eKinerjaWorkspace.evidenceIndex],
  );

  const handleCopyText = async (text: string, label: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement('textarea');
        el.value = text;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      onCopiedToast(`${label} berhasil disalin — siap digunakan pada kinerja.bkn.go.id.`);
    } catch {
      onCopiedToast('Gagal menyalin otomatis. Silakan blok teks secara manual.');
    }
  };

  const handlePeriodSelectionChange = (params: {
    periodType: EkinerjaPeriodType;
    periodicMode?: EkinerjaPeriodicMode;
    periodicNumber?: number;
    year: number;
  }) => {
    const nextPeriod = buildEkinerjaPeriodConfig(params);
    onChangeEKinerjaWorkspace((prev) => ({
      ...prev,
      period: nextPeriod,
      updatedAt: new Date().toISOString(),
    }));
  };

  return (
    <section
      aria-labelledby="heading-asisten-ekinerja"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
    >
      {/* Header Utama Asisten e-Kinerja */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="text-xs font-semibold text-[#8A6411]">
            Asisten Operasional e-Kinerja · Jabatan {eKinerjaPlan.jobGroup}
            {eKinerjaPlan.jenjangFungsional ? ` (${eKinerjaPlan.jenjangFungsional})` : ''} · Target
            Sumbu Y:{' '}
            <span className="text-[#0F2744]">
              {skpPredikatToOfficialPredicate(eKinerjaPlan.targetSkpPredikat)}
            </span>
          </div>
          <h3 id="heading-asisten-ekinerja" className="text-lg font-bold text-[#0F2744] mt-1">
            Siklus Operasional e-Kinerja (Pra · Saat · Pasca Tindakan)
          </h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Panduan menyeluruh dari verifikasi ASN Digital &amp; audit RHK, pelacakan aksi/kinerja
            harian &amp; indeks bukti anti-duplikasi, hingga kalkulasi deviasi dan sinkronisasi
            Sumbu Y 9-Box sesuai{' '}
            <strong>PerBKN No. 2/2026 &amp; SE Kepala BKN No. 18/2024</strong>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            void handleCopyText(
              formatFullEKinerjaPlanText(eKinerjaPlan),
              'Seluruh panduan operasional e-Kinerja',
            );
            setEKinerjaCopiedAll(true);
            window.setTimeout(() => setEKinerjaCopiedAll(false), 2000);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#0F2744] bg-[#F3F7FB] border border-[#D4E1F0] rounded-lg hover:bg-[#E8EFF7] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start"
        >
          {eKinerjaCopiedAll ? (
            <Check className="w-3.5 h-3.5 text-emerald-700" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          <span>{eKinerjaCopiedAll ? 'Tersalin' : 'Salin Semua Panduan'}</span>
        </button>
      </div>

      {/* Header Konteks Siklus: Pemilih Periode SE BKN 18/2024 & Hitung Mundur Cutoff */}
      <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F2744]">
            <CalendarClock className="w-4 h-4 text-[#B4861C] shrink-0" />
            <span>
              Konteks Siklus Periode · {eKinerjaWorkspace.period.periodName}{' '}
              {eKinerjaWorkspace.period.year}
            </span>
          </div>
          <div
            className={`text-xs font-mono tabular-nums font-semibold ${
              cutoffCountdown.status === 'terlewat'
                ? 'text-red-700'
                : cutoffCountdown.status === 'hari_ini' || cutoffCountdown.status === 'mendekati'
                  ? 'text-amber-800'
                  : 'text-emerald-700'
            }`}
          >
            {cutoffCountdown.label}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-4">
            <label
              htmlFor="ekinerja-period-mode"
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Jenis Periode (SE BKN 18/2024)
            </label>
            <select
              id="ekinerja-period-mode"
              value={
                eKinerjaWorkspace.period.periodType === 'Tahunan'
                  ? 'Tahunan'
                  : (eKinerjaWorkspace.period.periodicMode ?? 'Triwulanan')
              }
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'Tahunan') {
                  handlePeriodSelectionChange({
                    periodType: 'Tahunan',
                    year: eKinerjaWorkspace.period.year,
                  });
                } else {
                  handlePeriodSelectionChange({
                    periodType: 'Periodik',
                    periodicMode: val as EkinerjaPeriodicMode,
                    periodicNumber: 1,
                    year: eKinerjaWorkspace.period.year,
                  });
                }
              }}
              className="w-full px-2.5 py-2 min-h-[40px] text-xs font-medium border border-slate-300 rounded-lg bg-white text-[#0F2744]"
            >
              <option value="Bulanan">Periodik · Bulanan (1–14)</option>
              <option value="Triwulanan">Periodik · Triwulanan (1–4)</option>
              <option value="Tahunan">Tahunan (Jan–Des)</option>
            </select>
          </div>

          {eKinerjaWorkspace.period.periodType === 'Periodik' && (
            <div className="sm:col-span-3">
              <label
                htmlFor="ekinerja-period-num"
                className="block text-[11px] font-semibold text-slate-600 mb-1"
              >
                Periode Ke-
              </label>
              <select
                id="ekinerja-period-num"
                value={eKinerjaWorkspace.period.periodicNumber ?? 1}
                onChange={(e) =>
                  handlePeriodSelectionChange({
                    periodType: 'Periodik',
                    periodicMode: eKinerjaWorkspace.period.periodicMode ?? 'Triwulanan',
                    periodicNumber: Number(e.target.value),
                    year: eKinerjaWorkspace.period.year,
                  })
                }
                className="w-full px-2.5 py-2 min-h-[40px] text-xs font-mono tabular-nums border border-slate-300 rounded-lg bg-white text-[#0F2744]"
              >
                {Array.from(
                  {
                    length: eKinerjaWorkspace.period.periodicMode === 'Bulanan' ? 14 : 4,
                  },
                  (_, i) => i + 1,
                ).map((n) => (
                  <option key={n} value={n}>
                    {eKinerjaWorkspace.period.periodicMode === 'Bulanan'
                      ? `Bulanan ${n}`
                      : `Triwulanan ${n}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div
            className={
              eKinerjaWorkspace.period.periodType === 'Periodik'
                ? 'sm:col-span-2'
                : 'sm:col-span-4'
            }
          >
            <label
              htmlFor="ekinerja-period-year"
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Tahun
            </label>
            <input
              id="ekinerja-period-year"
              type="number"
              min={2024}
              max={2035}
              value={eKinerjaWorkspace.period.year}
              onChange={(e) =>
                handlePeriodSelectionChange({
                  periodType: eKinerjaWorkspace.period.periodType,
                  periodicMode: eKinerjaWorkspace.period.periodicMode,
                  periodicNumber: eKinerjaWorkspace.period.periodicNumber,
                  year: Number(e.target.value) || 2026,
                })
              }
              className="w-full px-2.5 py-2 min-h-[40px] text-xs font-mono tabular-nums border border-slate-300 rounded-lg bg-white text-[#0F2744]"
            />
          </div>

          <div
            className={
              eKinerjaWorkspace.period.periodType === 'Periodik'
                ? 'sm:col-span-3'
                : 'sm:col-span-4'
            }
          >
            <label
              htmlFor="ekinerja-cutoff-date"
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Batas Pengisian (Cutoff)
            </label>
            <input
              id="ekinerja-cutoff-date"
              type="date"
              value={eKinerjaWorkspace.period.cutoffDate}
              onChange={(e) =>
                onChangeEKinerjaWorkspace((prev) => ({
                  ...prev,
                  period: { ...prev.period, cutoffDate: e.target.value },
                  updatedAt: new Date().toISOString(),
                }))
              }
              className="w-full px-2.5 py-2 min-h-[40px] text-xs font-mono tabular-nums border border-slate-300 rounded-lg bg-white text-[#0F2744]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1 border-t border-slate-200/70">
          <span>
            Rentang:{' '}
            <strong className="font-mono tabular-nums text-slate-700">
              {eKinerjaWorkspace.period.startDate} s.d. {eKinerjaWorkspace.period.endDate}
            </strong>
          </span>
          <span>
            Jabatan: <strong className="text-[#0F2744]">{input.kelompokJabatan}</strong> · RHK
            Lulus Audit:{' '}
            <strong className="font-mono tabular-nums text-[#0F2744]">
              {eKinerjaPassedRhkCount}/{eKinerjaWorkspace.rhkList.length}
            </strong>{' '}
            · Bukti Sah:{' '}
            <strong className="font-mono tabular-nums text-emerald-700">
              {eKinerjaValidEvidenceCount}
            </strong>
          </span>
        </div>
      </div>

      {/* Active What-If Performance Levers Summary (jika aktif) */}
      {eKinerjaPlan.activePerformanceLevers.length > 0 && (
        <div className="bg-[#FDFBF4] border border-[#EFE0B8] rounded-lg p-3.5 space-y-1.5">
          <p className="text-xs font-semibold text-[#8A6411]">
            Sinkron dengan {eKinerjaPlan.activePerformanceLevers.length} Tuas Sumbu Y Aktif pada
            Skenario Target:
          </p>
          <ul className="space-y-1">
            {eKinerjaPlan.activePerformanceLevers.map((lever) => (
              <li
                key={lever.id}
                className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-700"
              >
                <strong className="text-[#0F2744]">{lever.title}</strong>
                <span className="font-mono tabular-nums font-semibold text-emerald-700">
                  +{lever.pointGainY} poin Y ({lever.fromLabel} → {lever.toLabel})
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Stepper 3 Fase: Pra-Tindakan · Saat Tindakan · Pasca-Tindakan */}
      <div
        role="tablist"
        aria-label="Fase Siklus Asisten e-Kinerja"
        className="grid grid-cols-1 sm:grid-cols-3 gap-2"
      >
        {(
          [
            {
              id: 'pra' as const,
              stepLabel: 'Fase 1 · Pra-Tindakan',
              desc: `Kesiapan & Audit RHK (${eKinerjaPassedRhkCount}/${eKinerjaWorkspace.rhkList.length})`,
            },
            {
              id: 'saat' as const,
              stepLabel: 'Fase 2 · Saat Tindakan',
              desc: `Aksi, Harian & Bukti (${eKinerjaValidEvidenceCount} Sah)`,
            },
            {
              id: 'pasca' as const,
              stepLabel: 'Fase 3 · Pasca-Tindakan',
              desc: 'Deviasi, Keberatan & Sync 9-Box',
            },
          ] as const
        ).map((item) => {
          const active = phase === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onPhaseChange(item.id)}
              className={`text-left px-3.5 py-2.5 min-h-[44px] rounded-lg border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0F2744] text-white border-[#0F2744]'
                  : 'bg-slate-50 text-[#0F2744] border-slate-200 hover:bg-slate-100'
              }`}
            >
              <div className="text-xs font-bold leading-snug">{item.stepLabel}</div>
              <div
                className={`text-[11px] mt-0.5 truncate ${
                  active ? 'text-[#EFE0B8]' : 'text-slate-500'
                }`}
              >
                {item.desc}
              </div>
            </button>
          );
        })}
      </div>

      {/* Panel Konten per Fase */}
      {phase === 'pra' && (
        <EKinerjaPreActionPanel
          readiness={eKinerjaWorkspace.readiness}
          onChangeReadiness={(nextReadiness) =>
            onChangeEKinerjaWorkspace((prev) => ({
              ...prev,
              readiness: nextReadiness,
              updatedAt: new Date().toISOString(),
            }))
          }
          rhkList={eKinerjaWorkspace.rhkList}
          onChangeRhkList={(nextRhkList) =>
            onChangeEKinerjaWorkspace((prev) => ({
              ...prev,
              rhkList: nextRhkList,
              updatedAt: new Date().toISOString(),
            }))
          }
          period={eKinerjaWorkspace.period}
          plan={eKinerjaPlan}
          onCopyText={(text, label) => void handleCopyText(text, label)}
        />
      )}

      {phase === 'saat' && (
        <EKinerjaExecutionPanel
          rhkList={eKinerjaWorkspace.rhkList}
          period={eKinerjaWorkspace.period}
          actionSteps={eKinerjaWorkspace.actionSteps}
          onChangeActionSteps={(nextSteps) =>
            onChangeEKinerjaWorkspace((prev) => ({
              ...prev,
              actionSteps: nextSteps,
              updatedAt: new Date().toISOString(),
            }))
          }
          dailyLogs={eKinerjaWorkspace.dailyLogs}
          onChangeDailyLogs={(nextLogs) =>
            onChangeEKinerjaWorkspace((prev) => ({
              ...prev,
              dailyLogs: nextLogs,
              updatedAt: new Date().toISOString(),
            }))
          }
          evidenceIndex={eKinerjaWorkspace.evidenceIndex}
          onChangeEvidenceIndex={(nextEvidence) =>
            onChangeEKinerjaWorkspace((prev) => ({
              ...prev,
              evidenceIndex: nextEvidence,
              updatedAt: new Date().toISOString(),
            }))
          }
          dialogCards={eKinerjaWorkspace.dialogCards}
          onChangeDialogCards={(nextDialogs) =>
            onChangeEKinerjaWorkspace((prev) => ({
              ...prev,
              dialogCards: nextDialogs,
              updatedAt: new Date().toISOString(),
            }))
          }
          plan={eKinerjaPlan}
          onCopyText={(text, label) => void handleCopyText(text, label)}
        />
      )}

      {phase === 'pasca' && (
        <EKinerjaPostActionPanel
          rhkList={eKinerjaWorkspace.rhkList}
          evidenceIndex={eKinerjaWorkspace.evidenceIndex}
          postEvaluations={eKinerjaWorkspace.postEvaluations}
          onChangePostEvaluations={(nextEvals) =>
            onChangeEKinerjaWorkspace((prev) => ({
              ...prev,
              postEvaluations: nextEvals,
              updatedAt: new Date().toISOString(),
            }))
          }
          period={eKinerjaWorkspace.period}
          currentBaselineSkp={input.snapshot.skpPredikat}
          currentTargetSkp={whatIfSnapshot.skpPredikat}
          whatIfEnabled={whatIfEnabled}
          onSyncPredicateToSumbuY={onSyncPredicateToSumbuY}
          onSyncMyAsnChecklist={() => {
            if (!checklist.includes('skp_ekinerja')) {
              onToggleChecklist('skp_ekinerja');
            }
          }}
          onCopyText={(text, label) => void handleCopyText(text, label)}
        />
      )}
    </section>
  );
};
