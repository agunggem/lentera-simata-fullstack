import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  FileCheck2,
  History,
  MessageSquareText,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  buildStandardEvidenceFileName,
  summarizeValidEvidenceForCutoff,
  type ActionPlanStep,
  type ActionStatus,
  type CoachingType,
  type DailyActivityLog,
  type EKinerjaOperationalPlan,
  type EkinerjaPeriodConfig,
  type EvidenceIndexItem,
  type EvidenceStatus,
  type PerformanceDialogCard,
  type RhkDraftItem,
} from '../lib/eKinerjaActionBuilder';

interface EKinerjaExecutionPanelProps {
  rhkList: RhkDraftItem[];
  period: EkinerjaPeriodConfig;
  actionSteps: ActionPlanStep[];
  onChangeActionSteps: (next: ActionPlanStep[]) => void;
  dailyLogs: DailyActivityLog[];
  onChangeDailyLogs: (next: DailyActivityLog[]) => void;
  evidenceIndex: EvidenceIndexItem[];
  onChangeEvidenceIndex: (next: EvidenceIndexItem[]) => void;
  dialogCards: PerformanceDialogCard[];
  onChangeDialogCards: (next: PerformanceDialogCard[]) => void;
  plan: EKinerjaOperationalPlan;
  onCopyText: (text: string, label: string) => void;
}

type ExecutionSubTab = 'aksi' | 'harian' | 'bukti' | 'dialog';

const ACTION_STATUS_OPTIONS: ReadonlyArray<{ value: ActionStatus; label: string }> = [
  { value: 'belum_mulai', label: 'Belum Mulai' },
  { value: 'berjalan', label: 'Berjalan' },
  { value: 'menunggu_validasi', label: 'Menunggu Validasi' },
  { value: 'selesai', label: 'Selesai' },
  { value: 'perlu_koreksi', label: 'Perlu Koreksi' },
];

const EVIDENCE_STATUS_OPTIONS: ReadonlyArray<{ value: EvidenceStatus; label: string }> = [
  { value: 'belum_tersedia', label: 'Belum Tersedia' },
  { value: 'draf', label: 'Draf (Diabaikan Cutoff)' },
  { value: 'revisi', label: 'Revisi (Diabaikan Cutoff)' },
  { value: 'final', label: 'Final (Sah)' },
  { value: 'tervalidasi', label: 'Tervalidasi (Sah)' },
];

const COACHING_OPTIONS: ReadonlyArray<{ value: '' | CoachingType; label: string }> = [
  { value: '', label: 'Umpan Balik Reguler' },
  { value: 'coaching', label: 'Pembinaan: Coaching (Pasal 10)' },
  { value: 'mentoring', label: 'Pembinaan: Mentoring (Pasal 10)' },
  { value: 'konseling', label: 'Pembinaan: Konseling (Pasal 10)' },
];

export const EKinerjaExecutionPanel: React.FC<EKinerjaExecutionPanelProps> = ({
  rhkList,
  period,
  actionSteps,
  onChangeActionSteps,
  dailyLogs,
  onChangeDailyLogs,
  evidenceIndex,
  onChangeEvidenceIndex,
  dialogCards,
  onChangeDialogCards,
  plan,
  onCopyText,
}) => {
  const [subTab, setSubTab] = useState<ExecutionSubTab>('aksi');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const defaultRhkCode = rhkList[0]?.rhkCode ?? 'RHK-01';

  // --- State Form Tambah Rencana Aksi ---
  const [newActionRhk, setNewActionRhk] = useState<string>(defaultRhkCode);
  const [newActionTitle, setNewActionTitle] = useState<string>('');
  const [newActionMilestone, setNewActionMilestone] = useState<string>('');
  const [newActionReviewer, setNewActionReviewer] = useState<string>('Pejabat Penilai Kinerja');
  const [newActionDue, setNewActionDue] = useState<string>(period.cutoffDate);
  const [adjustingActionCode, setAdjustingActionCode] = useState<string | null>(null);
  const [adjReason, setAdjReason] = useState<string>('');
  const [adjAgreedBy, setAdjAgreedBy] = useState<string>('Pejabat Penilai Kinerja');
  const [adjImpact, setAdjImpact] = useState<string>('');

  // --- State Form Log Kinerja Harian ---
  const [logDate, setLogDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [logRhk, setLogRhk] = useState<string>(defaultRhkCode);
  const [logActionCode, setLogActionCode] = useState<string>(actionSteps[0]?.actionCode ?? '');
  const [logSummary, setLogSummary] = useState<string>('');
  const [logSrikandi, setLogSrikandi] = useState<string>('');
  const [logIsFwa, setLogIsFwa] = useState<boolean>(false);

  // --- State Form Indeks Bukti ---
  const [evCode, setEvCode] = useState<string>(`BD-${String(evidenceIndex.length + 1).padStart(2, '0')}`);
  const [evRhk, setEvRhk] = useState<string>(defaultRhkCode);
  const [evTitle, setEvTitle] = useState<string>('');
  const [evVersion, setEvVersion] = useState<string>('v01');
  const [evStatus, setEvStatus] = useState<EvidenceStatus>('draf');
  const [evUrl, setEvUrl] = useState<string>('');
  const [evLinkTested, setEvLinkTested] = useState<boolean>(false);
  const [evMasked, setEvMasked] = useState<boolean>(true);
  const [evPostCutoffNote, setEvPostCutoffNote] = useState<string>('');

  // --- State Form Kartu Dialog & Pembinaan ---
  const [dlgDate, setDlgDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [dlgSituation, setDlgSituation] = useState<string>('');
  const [dlgObservation, setDlgObservation] = useState<string>('');
  const [dlgImpact, setDlgImpact] = useState<string>('');
  const [dlgCommitment, setDlgCommitment] = useState<string>('');
  const [dlgCoaching, setDlgCoaching] = useState<'' | CoachingType>('coaching');

  const evidenceSummary = useMemo(
    () => summarizeValidEvidenceForCutoff(evidenceIndex),
    [evidenceIndex],
  );

  const previewFileName = useMemo(
    () =>
      buildStandardEvidenceFileName({
        periodYearMonth: period.startDate.slice(0, 7),
        rhkCode: evRhk || defaultRhkCode,
        documentTitle: evTitle || 'Laporan-Capaian-Periodik',
        version: evVersion || 'v01',
      }),
    [period.startDate, evRhk, defaultRhkCode, evTitle, evVersion],
  );

  const triggerCopy = (key: string, text: string, label: string) => {
    onCopyText(text, label);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  // --- Handlers: Rencana Aksi ---
  const handleAddAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActionTitle.trim()) return;
    const nextCode = `A-${String(actionSteps.length + 1).padStart(2, '0')}`;
    const created: ActionPlanStep = {
      actionCode: nextCode,
      rhkCode: newActionRhk || defaultRhkCode,
      title: newActionTitle.trim(),
      milestoneLabel: newActionMilestone.trim() || `Milestone ${actionSteps.length + 1}`,
      executorRole: plan.jobGroup,
      dataOwnerRole: 'Pemilik Data Unit',
      reviewerRole: newActionReviewer.trim() || 'Pejabat Penilai Kinerja',
      dueDate: newActionDue || period.cutoffDate,
      completionCriteria: 'Keluaran terverifikasi sesuai definisi selesai sebelum tanggal cutoff.',
      status: 'belum_mulai',
      adjustments: [],
    };
    onChangeActionSteps([...actionSteps, created]);
    setNewActionTitle('');
    setNewActionMilestone('');
  };

  const handleSaveAdjustment = (actionCode: string) => {
    if (!adjReason.trim()) return;
    const next = actionSteps.map((step) =>
      step.actionCode === actionCode
        ? {
            ...step,
            adjustments: [
              ...step.adjustments,
              {
                adjustedAt: new Date().toISOString().slice(0, 10),
                reason: adjReason.trim(),
                agreedBy: adjAgreedBy.trim() || 'Pejabat Penilai Kinerja',
                deadlineImpact: adjImpact.trim() || 'Tetap sebelum batas pengisian periode',
              },
            ],
          }
        : step,
    );
    onChangeActionSteps(next);
    setAdjustingActionCode(null);
    setAdjReason('');
    setAdjImpact('');
  };

  // --- Handlers: Log Kinerja Harian ---
  const handleAddDailyLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logSummary.trim()) return;
    const nextLog: DailyActivityLog = {
      id: `log-${Date.now()}`,
      date: logDate,
      rhkCode: logRhk || defaultRhkCode,
      actionCode: logActionCode || undefined,
      activitySummary: logSummary.trim(),
      srikandiRef: logSrikandi.trim() || undefined,
      isFwaMode: logIsFwa,
    };
    onChangeDailyLogs([nextLog, ...dailyLogs]);
    setLogSummary('');
    setLogSrikandi('');
  };

  // --- Handlers: Indeks Bukti ---
  const handleAddEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evCode.trim()) return;
    const standardizedFileName = buildStandardEvidenceFileName({
      periodYearMonth: period.startDate.slice(0, 7),
      rhkCode: evRhk || defaultRhkCode,
      documentTitle: evTitle.trim() || 'Dokumen-Bukti-Dukung',
      version: evVersion || 'v01',
    });
    const nextItem: EvidenceIndexItem = {
      evidenceCode: evCode.trim().toUpperCase(),
      rhkCode: evRhk || defaultRhkCode,
      periodLabel: period.periodName,
      standardizedFileName,
      version: evVersion.trim() || 'v01',
      status: evStatus,
      repositoryUrl: evUrl.trim() || 'https://drive.instansi.go.id/eviden/belum-diisi',
      accessOwner: `Pegawai (${plan.jobGroup})`,
      linkTestedByReviewer: evLinkTested,
      sensitiveDataMasked: evMasked,
      countedForRealization: true,
      postCutoffNote: evPostCutoffNote.trim() || undefined,
    };
    const nextList = [...evidenceIndex, nextItem];
    onChangeEvidenceIndex(nextList);
    setEvCode(`BD-${String(nextList.length + 1).padStart(2, '0')}`);
    setEvTitle('');
    setEvUrl('');
    setEvPostCutoffNote('');
  };

  // --- Handlers: Dialog & Pembinaan ---
  const handleAddDialogCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dlgSituation.trim() || !dlgCommitment.trim()) return;
    const created: PerformanceDialogCard = {
      id: `dlg-${Date.now()}`,
      date: dlgDate,
      situation: dlgSituation.trim(),
      observation: dlgObservation.trim() || '-',
      impact: dlgImpact.trim() || '-',
      commitment: dlgCommitment.trim(),
      coachingType: dlgCoaching || undefined,
    };
    onChangeDialogCards([created, ...dialogCards]);
    setDlgSituation('');
    setDlgObservation('');
    setDlgImpact('');
    setDlgCommitment('');
  };

  const completedActionsCount = actionSteps.filter((a) => a.status === 'selesai').length;

  return (
    <div className="space-y-5">
      {/* Segmented Sub-Tab Navigation for Phase 2 */}
      <div
        role="tablist"
        aria-label="Alat Eksekusi Saat Tindakan e-Kinerja"
        className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
      >
        {(
          [
            {
              id: 'aksi' as const,
              label: `Rencana Aksi (${completedActionsCount}/${actionSteps.length})`,
              icon: ClipboardList,
            },
            {
              id: 'harian' as const,
              label: `Kinerja Harian (${dailyLogs.length})`,
              icon: CalendarClock,
            },
            {
              id: 'bukti' as const,
              label: `Indeks Bukti (${evidenceSummary.validCount} Sah)`,
              icon: FileCheck2,
            },
            {
              id: 'dialog' as const,
              label: `Dialog & Pembinaan (${dialogCards.length})`,
              icon: MessageSquareText,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(tab.id)}
              className={`flex-1 min-w-[135px] inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-white text-[#0F2744] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F2744]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================================================================ */}
      {/* SUB-TAB 1: PELACAK RENCANA AKSI, MILESTONE & RIWAYAT PENYESUAIAN */}
      {/* ================================================================ */}
      {subTab === 'aksi' && (
        <div className="space-y-4">
          <div className="text-xs text-slate-600 leading-relaxed">
            Pecah RHK menjadi langkah aksi dengan <em>milestone</em> jelas, peran Pelaksana /
            Pemilik Data / Pemeriksa, dan ajukan validasi minimal beberapa hari kerja sebelum{' '}
            <strong className="font-mono text-[#0F2744]">{period.cutoffDate}</strong>.
          </div>

          <div className="space-y-3">
            {actionSteps.map((step) => (
              <div
                key={step.actionCode}
                className="border border-slate-200 rounded-lg p-4 space-y-3 bg-white"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="text-[11px] font-mono text-[#8A6411] font-semibold">
                      {step.actionCode} · {step.rhkCode} · {step.milestoneLabel}
                    </div>
                    <h5 className="text-sm font-bold text-[#0F2744] leading-snug">{step.title}</h5>
                    <div className="text-xs text-slate-600">
                      Pelaksana: <strong>{step.executorRole}</strong> · Pemilik Data:{' '}
                      <strong>{step.dataOwnerRole}</strong> · Pemeriksa:{' '}
                      <strong>{step.reviewerRole}</strong>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Tenggat: <span className="font-mono tabular-nums">{step.dueDate}</span> ·
                      Kriteria: {step.completionCriteria}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`Status aksi ${step.actionCode}`}
                      value={step.status}
                      onChange={(e) =>
                        onChangeActionSteps(
                          actionSteps.map((item) =>
                            item.actionCode === step.actionCode
                              ? { ...item, status: e.target.value as ActionStatus }
                              : item,
                          ),
                        )
                      }
                      className="px-2.5 py-2 min-h-[40px] text-xs font-semibold border border-slate-300 rounded-lg bg-white text-[#0F2744]"
                    >
                      {ACTION_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setAdjustingActionCode(
                          adjustingActionCode === step.actionCode ? null : step.actionCode,
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] text-xs font-medium text-[#0F2744] bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>Penyesuaian</span>
                    </button>
                  </div>
                </div>

                {/* Catatan Kendala bila perlu koreksi */}
                {step.status === 'perlu_koreksi' && (
                  <div>
                    <label
                      htmlFor={`blocker-${step.actionCode}`}
                      className="block text-[11px] font-semibold text-amber-900 mb-1"
                    >
                      Catatan Kendala / Perbaikan yang Diminta Pemeriksa
                    </label>
                    <input
                      id={`blocker-${step.actionCode}`}
                      type="text"
                      value={step.blockerNote ?? ''}
                      onChange={(e) =>
                        onChangeActionSteps(
                          actionSteps.map((item) =>
                            item.actionCode === step.actionCode
                              ? { ...item, blockerNote: e.target.value }
                              : item,
                          ),
                        )
                      }
                      placeholder="Catat hambatan atau poin koreksi dari pemeriksa"
                      className="w-full px-3 py-2 text-xs bg-amber-50/60 border border-amber-300 rounded-lg"
                    />
                  </div>
                )}

                {/* Form Catat Penyesuaian tanpa menghapus catatan awal */}
                {adjustingActionCode === step.actionCode && (
                  <div className="bg-[#FDFBF4] border border-[#EFE0B8] rounded-lg p-3.5 space-y-2.5">
                    <div className="text-xs font-semibold text-[#8A6411]">
                      Tambah Riwayat Penyesuaian Rencana Aksi (Audit Trail)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        value={adjReason}
                        onChange={(e) => setAdjReason(e.target.value)}
                        placeholder="Alasan penyesuaian (mis. mutasi/keterlambatan data)"
                        className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md"
                      />
                      <input
                        type="text"
                        value={adjAgreedBy}
                        onChange={(e) => setAdjAgreedBy(e.target.value)}
                        placeholder="Disepakati oleh"
                        className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md"
                      />
                      <input
                        type="text"
                        value={adjImpact}
                        onChange={(e) => setAdjImpact(e.target.value)}
                        placeholder="Dampak terhadap tenggat"
                        className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setAdjustingActionCode(null)}
                        className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveAdjustment(step.actionCode)}
                        className="px-3 py-1.5 min-h-[34px] text-xs font-semibold text-white bg-[#0F2744] rounded-md hover:bg-[#17375E] cursor-pointer"
                      >
                        Simpan Riwayat Penyesuaian
                      </button>
                    </div>
                  </div>
                )}

                {/* Riwayat Penyesuaian Tersimpan */}
                {step.adjustments.length > 0 && (
                  <div className="border-t border-slate-100 pt-2.5 space-y-1">
                    <div className="text-[11px] font-semibold text-slate-500">
                      Riwayat Penyesuaian ({step.adjustments.length}):
                    </div>
                    {step.adjustments.map((adj, idx) => (
                      <div key={`${adj.adjustedAt}-${idx}`} className="text-[11px] text-slate-600">
                        <span className="font-mono text-[#0F2744]">{adj.adjustedAt}</span> ·{' '}
                        {adj.reason} (Disepakati: {adj.agreedBy} · Dampak: {adj.deadlineImpact})
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Form Tambah Langkah Aksi */}
          <form
            onSubmit={handleAddAction}
            className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3"
          >
            <div className="text-xs font-bold text-[#0F2744]">Tambah Langkah Aksi &amp; Milestone</div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-2">
                <label htmlFor="new-act-rhk" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Kode RHK
                </label>
                <select
                  id="new-act-rhk"
                  value={newActionRhk}
                  onChange={(e) => setNewActionRhk(e.target.value)}
                  className="w-full px-2.5 py-2 min-h-[40px] text-xs font-mono border border-slate-300 rounded-lg bg-white"
                >
                  {rhkList.map((r) => (
                    <option key={r.rhkCode} value={r.rhkCode}>
                      {r.rhkCode}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-5">
                <label htmlFor="new-act-title" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Uraian Langkah Aksi
                </label>
                <input
                  id="new-act-title"
                  type="text"
                  value={newActionTitle}
                  onChange={(e) => setNewActionTitle(e.target.value)}
                  placeholder="Contoh: Rekonsiliasi selisih data layanan lintas subbagian"
                  className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="new-act-ms" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Label Milestone
                </label>
                <input
                  id="new-act-ms"
                  type="text"
                  value={newActionMilestone}
                  onChange={(e) => setNewActionMilestone(e.target.value)}
                  placeholder="Milestone 3 · Reviu Mutu"
                  className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="new-act-due" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Tenggat
                </label>
                <input
                  id="new-act-due"
                  type="date"
                  value={newActionDue}
                  onChange={(e) => setNewActionDue(e.target.value)}
                  className="w-full px-2.5 py-2 min-h-[40px] text-xs font-mono border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                <label htmlFor="new-act-rev" className="text-[11px] font-medium text-slate-600 shrink-0">
                  Pemeriksa:
                </label>
                <input
                  id="new-act-rev"
                  type="text"
                  value={newActionReviewer}
                  onChange={(e) => setNewActionReviewer(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Rencana Aksi</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================================================================ */}
      {/* SUB-TAB 2: LOG KINERJA HARIAN (MODE FWA & REFERENSI SRIKANDI)    */}
      {/* ================================================================ */}
      {subTab === 'harian' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Catat aktivitas kerja harian tertaut RHK dan nomor naskah dinas{' '}
            <strong>SRIKANDI</strong> sebagai jejak kontribusi objektif (termasuk pelaksanaan{' '}
            <em>Flexible Working Arrangement / FWA</em>) agar tidak perlu input ganda saat tutup
            data periodik.
          </p>

          <form
            onSubmit={handleAddDailyLog}
            className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-3">
                <label htmlFor="log-date" className="block text-[11px] font-semibold text-[#0F2744] mb-1">
                  Tanggal
                </label>
                <input
                  id="log-date"
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="w-full px-2.5 py-2 min-h-[40px] text-xs font-mono border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="log-rhk" className="block text-[11px] font-semibold text-[#0F2744] mb-1">
                  Tautan RHK
                </label>
                <select
                  id="log-rhk"
                  value={logRhk}
                  onChange={(e) => setLogRhk(e.target.value)}
                  className="w-full px-2.5 py-2 min-h-[40px] text-xs font-mono border border-slate-300 rounded-lg bg-white"
                >
                  {rhkList.map((r) => (
                    <option key={r.rhkCode} value={r.rhkCode}>
                      {r.rhkCode}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="log-act" className="block text-[11px] font-semibold text-[#0F2744] mb-1">
                  Kode Aksi (Opsional)
                </label>
                <select
                  id="log-act"
                  value={logActionCode}
                  onChange={(e) => setLogActionCode(e.target.value)}
                  className="w-full px-2.5 py-2 min-h-[40px] text-xs font-mono border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">— Tanpa tautan aksi —</option>
                  {actionSteps.map((a) => (
                    <option key={a.actionCode} value={a.actionCode}>
                      {a.actionCode} ({a.rhkCode})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="log-srikandi" className="block text-[11px] font-semibold text-[#0F2744] mb-1">
                  No. Referensi SRIKANDI
                </label>
                <input
                  id="log-srikandi"
                  type="text"
                  value={logSrikandi}
                  onChange={(e) => setLogSrikandi(e.target.value)}
                  placeholder="Contoh: ND-021/UNIT/2026"
                  className="w-full px-2.5 py-2 min-h-[40px] text-xs font-mono border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="log-summary" className="block text-[11px] font-semibold text-[#0F2744] mb-1">
                Ringkasan Aktivitas / Progres Keluaran Harian
              </label>
              <input
                id="log-summary"
                type="text"
                value={logSummary}
                onChange={(e) => setLogSummary(e.target.value)}
                placeholder="Contoh: Memverifikasi 18 berkas layanan dan menyusun draf rekap bulanan."
                className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={logIsFwa}
                  onChange={(e) => setLogIsFwa(e.target.checked)}
                  className="h-4 w-4 accent-[#0F2744] rounded cursor-pointer"
                />
                <span>Pelaksanaan Mode FWA (Flexible Working Arrangement)</span>
              </label>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Catat Kinerja Harian</span>
              </button>
            </div>
          </form>

          {dailyLogs.length === 0 ? (
            <div className="border border-slate-200 rounded-lg p-5 text-center text-xs text-slate-500">
              Belum ada catatan kinerja harian pada periode {period.periodName}. Tambahkan aktivitas
              pertama Anda di formulir atas.
            </div>
          ) : (
            <div className="border border-slate-200 rounded-lg overflow-x-auto bg-white">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-200 bg-slate-50">
                    <th className="py-2.5 px-3 font-semibold">Tanggal</th>
                    <th className="py-2.5 px-3 font-semibold">RHK / Aksi</th>
                    <th className="py-2.5 px-3 font-semibold">Aktivitas &amp; Ref. SRIKANDI</th>
                    <th className="py-2.5 px-3 font-semibold">Mode Kerja</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {dailyLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                        {log.date}
                      </td>
                      <td className="py-2.5 px-3 font-mono whitespace-nowrap text-[#0F2744] font-semibold">
                        {log.rhkCode}
                        {log.actionCode ? ` / ${log.actionCode}` : ''}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="text-slate-800">{log.activitySummary}</div>
                        {log.srikandiRef && (
                          <div className="text-[11px] font-mono text-[#8A6411] mt-0.5">
                            SRIKANDI: {log.srikandiRef}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap text-[11px]">
                        {log.isFwaMode ? (
                          <span className="font-semibold text-[#0F2744]">FWA</span>
                        ) : (
                          <span className="text-slate-500">Kantor (WFO)</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeDailyLogs(dailyLogs.filter((item) => item.id !== log.id))
                          }
                          aria-label={`Hapus log tanggal ${log.date}`}
                          className="p-1.5 text-slate-400 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* SUB-TAB 3: TABEL INDEKS BUKTI, PENAMAAN STANDAR & ANTI-DUPLIKASI */}
      {/* ================================================================ */}
      {subTab === 'bukti' && (
        <div className="space-y-4">
          {/* Ringkasan Rekap Tutup Data (summarizeValidEvidenceForCutoff) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3">
              <div className="text-[11px] text-emerald-800 font-medium">Bukti Sah Masuk Hitungan</div>
              <div className="text-xl font-bold font-mono tabular-nums text-emerald-900 mt-0.5">
                {evidenceSummary.validCount}
              </div>
              <div className="text-[11px] font-mono text-emerald-700 truncate">
                {evidenceSummary.validCodes.length > 0
                  ? evidenceSummary.validCodes.join(', ')
                  : 'Belum ada'}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] text-slate-600 font-medium">Draf / Revisi Diabaikan</div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#0F2744] mt-0.5">
                {evidenceSummary.excludedDraftOrRevisionItems.length}
              </div>
              <div className="text-[11px] text-slate-500">Tidak masuk realisasi</div>
            </div>
            <div className="bg-[#FDFBF4] border border-[#EFE0B8] rounded-lg p-3">
              <div className="text-[11px] text-[#8A6411] font-medium">Duplikasi Dicegah</div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#8A6411] mt-0.5">
                {evidenceSummary.duplicateExcludedItems.length}
              </div>
              <div className="text-[11px] text-slate-500">Anti hitung ganda</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] text-slate-600 font-medium">Bukti Pasca-Cutoff</div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#0F2744] mt-0.5">
                {evidenceSummary.postCutoffItems.length}
              </div>
              <div className="text-[11px] text-slate-500">Dicatat terpisah</div>
            </div>
          </div>

          {/* Peringatan Uji Tautan & Data Sensitif */}
          {(evidenceSummary.untestedLinkWarnings.length > 0 ||
            evidenceSummary.unmaskedSensitiveWarnings.length > 0) && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 space-y-1.5 text-xs text-amber-950">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Pemeriksaan Akses Tautan &amp; Perlindungan Data Sensitif</span>
              </div>
              <ul className="list-disc list-inside space-y-0.5 text-amber-900">
                {[
                  ...evidenceSummary.untestedLinkWarnings,
                  ...evidenceSummary.unmaskedSensitiveWarnings,
                ].map((msg) => (
                  <li key={msg}>{msg}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Generator Nama Berkas Terstandar + Tambah Bukti */}
          <form
            onSubmit={handleAddEvidence}
            className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#0F2744]">
                Generator Nama Berkas Terstandar &amp; Tambah Indeks Bukti
              </div>
              <button
                type="button"
                onClick={() =>
                  triggerCopy('ev_filename_preview', previewFileName, 'Nama berkas bukti terstandar')
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-[#0F2744] bg-white border border-slate-300 rounded hover:bg-slate-100 cursor-pointer whitespace-nowrap"
              >
                {copiedKey === 'ev_filename_preview' ? (
                  <Check className="w-3 h-3 text-emerald-700" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>Salin Nama Berkas</span>
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-md px-3 py-2 text-xs font-mono text-[#0F2744] break-all">
              {previewFileName}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-2">
                <label htmlFor="ev-code" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Kode Bukti
                </label>
                <input
                  id="ev-code"
                  type="text"
                  value={evCode}
                  onChange={(e) => setEvCode(e.target.value)}
                  placeholder="BD-04"
                  className="w-full px-2.5 py-2 min-h-[40px] text-xs font-mono border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ev-rhk" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Kode RHK
                </label>
                <select
                  id="ev-rhk"
                  value={evRhk}
                  onChange={(e) => setEvRhk(e.target.value)}
                  className="w-full px-2.5 py-2 min-h-[40px] text-xs font-mono border border-slate-300 rounded-lg bg-white"
                >
                  {rhkList.map((r) => (
                    <option key={r.rhkCode} value={r.rhkCode}>
                      {r.rhkCode}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-4">
                <label htmlFor="ev-title" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Judul Dokumen
                </label>
                <input
                  id="ev-title"
                  type="text"
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="Contoh: Laporan Layanan Maret"
                  className="w-full px-2.5 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ev-ver" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Versi
                </label>
                <input
                  id="ev-ver"
                  type="text"
                  value={evVersion}
                  onChange={(e) => setEvVersion(e.target.value)}
                  placeholder="v01"
                  className="w-full px-2.5 py-2 min-h-[40px] text-xs font-mono border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ev-status" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Status
                </label>
                <select
                  id="ev-status"
                  value={evStatus}
                  onChange={(e) => setEvStatus(e.target.value as EvidenceStatus)}
                  className="w-full px-2 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {EVIDENCE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="ev-url" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Tautan Langsung Berkas (Repositori Instansi)
                </label>
                <input
                  id="ev-url"
                  type="url"
                  value={evUrl}
                  onChange={(e) => setEvUrl(e.target.value)}
                  placeholder="https://drive.instansi.go.id/file/..."
                  className="w-full px-2.5 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label htmlFor="ev-postcutoff" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Catatan Pasca-Cutoff (Kosongkan jika disahkan tepat waktu)
                </label>
                <input
                  id="ev-postcutoff"
                  type="text"
                  value={evPostCutoffNote}
                  onChange={(e) => setEvPostCutoffNote(e.target.value)}
                  placeholder="Isi hanya jika disahkan setelah batas pengisian"
                  className="w-full px-2.5 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={evLinkTested}
                    onChange={(e) => setEvLinkTested(e.target.checked)}
                    className="h-4 w-4 accent-[#0F2744] rounded cursor-pointer"
                  />
                  <span>Tautan sudah diuji pemeriksa</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={evMasked}
                    onChange={(e) => setEvMasked(e.target.checked)}
                    className="h-4 w-4 accent-[#0F2744] rounded cursor-pointer"
                  />
                  <span>Data sensitif disamarkan</span>
                </label>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah ke Indeks Bukti</span>
              </button>
            </div>
          </form>

          {/* Tabel Indeks Bukti */}
          <div className="border border-slate-200 rounded-lg overflow-x-auto bg-white">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-200 bg-slate-50">
                  <th className="py-2.5 px-3 font-semibold">Kode &amp; RHK</th>
                  <th className="py-2.5 px-3 font-semibold">Nama Berkas Terstandar</th>
                  <th className="py-2.5 px-3 font-semibold">Status &amp; Versi</th>
                  <th className="py-2.5 px-3 font-semibold">Uji Akses &amp; Privasi</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {evidenceIndex.map((item, idx) => {
                  const isCountedValid = evidenceSummary.validItems.includes(item);
                  const isDuplicate = evidenceSummary.duplicateExcludedItems.includes(item);
                  return (
                    <tr key={`${item.evidenceCode}-${idx}`}>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="font-mono font-bold text-[#0F2744]">{item.evidenceCode}</div>
                        <div className="text-[11px] font-mono text-slate-500">{item.rhkCode}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-mono text-[11px] text-slate-900 break-all">
                          {item.standardizedFileName}
                        </div>
                        <div className="text-[11px] mt-0.5 flex flex-wrap items-center gap-2">
                          {isCountedValid ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3 h-3" />
                              Dihitung Sah
                            </span>
                          ) : isDuplicate ? (
                            <span className="font-semibold text-amber-700">
                              Duplikasi (Dicegah)
                            </span>
                          ) : item.postCutoffNote ? (
                            <span className="font-semibold text-slate-600">Pasca-Cutoff</span>
                          ) : (
                            <span className="text-slate-500">Diabaikan ({item.status})</span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <select
                          aria-label={`Status bukti ${item.evidenceCode}`}
                          value={item.status}
                          onChange={(e) =>
                            onChangeEvidenceIndex(
                              evidenceIndex.map((row, rowIdx) =>
                                rowIdx === idx
                                  ? { ...row, status: e.target.value as EvidenceStatus }
                                  : row,
                              ),
                            )
                          }
                          className="px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                        >
                          {EVIDENCE_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                          Versi {item.version}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap space-y-1">
                        <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.linkTestedByReviewer}
                            onChange={(e) =>
                              onChangeEvidenceIndex(
                                evidenceIndex.map((row, rowIdx) =>
                                  rowIdx === idx
                                    ? { ...row, linkTestedByReviewer: e.target.checked }
                                    : row,
                                ),
                              )
                            }
                            className="h-3.5 w-3.5 accent-[#0F2744] rounded cursor-pointer"
                          />
                          <span>Tautan Diuji</span>
                        </label>
                        <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.sensitiveDataMasked}
                            onChange={(e) =>
                              onChangeEvidenceIndex(
                                evidenceIndex.map((row, rowIdx) =>
                                  rowIdx === idx
                                    ? { ...row, sensitiveDataMasked: e.target.checked }
                                    : row,
                                ),
                              )
                            }
                            className="h-3.5 w-3.5 accent-[#0F2744] rounded cursor-pointer"
                          />
                          <span>Privasi Aman</span>
                        </label>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeEvidenceIndex(evidenceIndex.filter((_, rowIdx) => rowIdx !== idx))
                          }
                          aria-label={`Hapus bukti ${item.evidenceCode}`}
                          className="p-1.5 text-slate-400 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* SUB-TAB 4: KARTU DIALOG KINERJA & DOKUMENTASI PEMBINAAN          */}
      {/* ================================================================ */}
      {subTab === 'dialog' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Dokumentasikan umpan balik berkelanjutan dan pembinaan kinerja (
            <strong>coaching, mentoring, konseling</strong> sesuai Pasal 9–10 PerBKN No. 2/2026)
            dalam format terstruktur <strong>Situasi – Observasi – Dampak – Komitmen</strong>.
          </p>

          <form
            onSubmit={handleAddDialogCard}
            className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="dlg-date" className="block text-[11px] font-semibold text-[#0F2744] mb-1">
                  Tanggal Dialog / Pembinaan
                </label>
                <input
                  id="dlg-date"
                  type="date"
                  value={dlgDate}
                  onChange={(e) => setDlgDate(e.target.value)}
                  className="w-full px-2.5 py-2 min-h-[40px] text-xs font-mono border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label htmlFor="dlg-coaching" className="block text-[11px] font-semibold text-[#0F2744] mb-1">
                  Bentuk Pembinaan (Pasal 10 PerBKN 2/2026)
                </label>
                <select
                  id="dlg-coaching"
                  value={dlgCoaching}
                  onChange={(e) => setDlgCoaching(e.target.value as '' | CoachingType)}
                  className="w-full px-2.5 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {COACHING_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="dlg-sit" className="block text-[11px] font-semibold text-[#0F2744] mb-1">
                  Situasi
                </label>
                <input
                  id="dlg-sit"
                  type="text"
                  value={dlgSituation}
                  onChange={(e) => setDlgSituation(e.target.value)}
                  placeholder="Konteks rapat evaluasi / kendala pekerjaan"
                  className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label htmlFor="dlg-obs" className="block text-[11px] font-semibold text-[#0F2744] mb-1">
                  Observasi
                </label>
                <input
                  id="dlg-obs"
                  type="text"
                  value={dlgObservation}
                  onChange={(e) => setDlgObservation(e.target.value)}
                  placeholder="Fakta hasil kerja atau perilaku yang diamati"
                  className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label htmlFor="dlg-imp" className="block text-[11px] font-semibold text-[#0F2744] mb-1">
                  Dampak
                </label>
                <input
                  id="dlg-imp"
                  type="text"
                  value={dlgImpact}
                  onChange={(e) => setDlgImpact(e.target.value)}
                  placeholder="Pengaruh terhadap layanan / tenggat tim"
                  className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label htmlFor="dlg-com" className="block text-[11px] font-semibold text-[#0F2744] mb-1">
                  Komitmen &amp; Dukungan Pimpinan
                </label>
                <input
                  id="dlg-com"
                  type="text"
                  value={dlgCommitment}
                  onChange={(e) => setDlgCommitment(e.target.value)}
                  placeholder="Langkah perbaikan konkret dan jadwal tindak lanjut"
                  className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Simpan Kartu Dialog</span>
              </button>
            </div>
          </form>

          {/* Daftar Kartu Dialog Tersimpan */}
          <div className="space-y-2.5">
            {dialogCards.map((card) => (
              <div
                key={card.id}
                className="border border-slate-200 rounded-lg p-3.5 bg-white space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-[#8A6411] font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#B4861C]" />
                    <span>{card.date}</span>
                    {card.coachingType && <span>· Pembinaan: {card.coachingType}</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeDialogCards(dialogCards.filter((item) => item.id !== card.id))
                    }
                    aria-label={`Hapus catatan dialog ${card.date}`}
                    className="p-1 text-slate-400 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                  <div>
                    <strong className="text-[#0F2744]">Situasi:</strong> {card.situation}
                  </div>
                  <div>
                    <strong className="text-[#0F2744]">Observasi:</strong> {card.observation}
                  </div>
                  <div>
                    <strong className="text-[#0F2744]">Dampak:</strong> {card.impact}
                  </div>
                  <div>
                    <strong className="text-[#0F2744]">Komitmen:</strong> {card.commitment}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Panduan Poin Bicara Cepat dari Generator Jabatan */}
          <div className="border-t border-slate-200 pt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="bg-[#F3F7FB] border border-[#D4E1F0] rounded-lg p-3.5 space-y-2">
              <div className="font-bold text-[#0F2744]">
                Panduan Dialog Ekspektasi Awal ({plan.jobGroup})
              </div>
              {plan.dialogKinerjaPrompts.awalPeriode.map((p, i) => (
                <div key={p.id} className="text-slate-700 leading-relaxed">
                  <strong>
                    {i + 1}. {p.topic}:
                  </strong>{' '}
                  <span className="italic">&ldquo;{p.talkingPoint}&rdquo;</span>
                </div>
              ))}
            </div>
            <div className="bg-[#FDFBF4] border border-[#EFE0B8] rounded-lg p-3.5 space-y-2">
              <div className="font-bold text-[#8A6411]">
                Panduan Evaluasi Periodik ({plan.jobGroup})
              </div>
              {plan.dialogKinerjaPrompts.evaluasiPeriodik.map((p, i) => (
                <div key={p.id} className="text-slate-700 leading-relaxed">
                  <strong>
                    {i + 1}. {p.topic}:
                  </strong>{' '}
                  <span className="italic">&ldquo;{p.talkingPoint}&rdquo;</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
