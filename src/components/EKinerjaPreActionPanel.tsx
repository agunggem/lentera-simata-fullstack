import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FilePlus2,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  applyAuditToRhkDraft,
  auditRhkDraft,
  skpPredikatToOfficialPredicate,
  type AggregationRule,
  type EKinerjaOperationalPlan,
  type EkinerjaPeriodConfig,
  type PreActionReadiness,
  type RhkCategory,
  type RhkDraftItem,
  type RhkTemplateItem,
} from '../lib/eKinerjaActionBuilder';

interface EKinerjaPreActionPanelProps {
  readiness: PreActionReadiness;
  onChangeReadiness: (next: PreActionReadiness) => void;
  rhkList: RhkDraftItem[];
  onChangeRhkList: (next: RhkDraftItem[]) => void;
  period: EkinerjaPeriodConfig;
  plan: EKinerjaOperationalPlan;
  onCopyText: (text: string, label: string) => void;
}

const AGGREGATION_OPTIONS: ReadonlyArray<{ value: AggregationRule; label: string }> = [
  { value: 'sum', label: 'Dijumlahkan per periode (Sum)' },
  { value: 'cumulative', label: 'Kumulatif progres (Cumulative)' },
  { value: 'ratio', label: 'Rasio pembilang/penyebut (Ratio)' },
  { value: 'qualitative', label: 'Kualitatif / Kriteria mutu (Qualitative)' },
];

function formatRhkDraftCopyText(rhk: RhkDraftItem, period: EkinerjaPeriodConfig): string {
  return [
    `[${rhk.rhkCode} — RHK ${rhk.category.toUpperCase()} · ${period.periodName} ${period.year}]`,
    `Rujukan Sasaran Unit: ${rhk.unitObjectiveRef || '-'}`,
    `Batas Kontribusi Individu: ${rhk.individualContribution || '-'}`,
    `Pengguna Akhir Keluaran: ${rhk.resultConsumers || '-'}`,
    `Rumusan Hasil Kerja (RHK): ${rhk.outcomeStatement}`,
    `Indikator Kinerja: ${rhk.indicator}`,
    `Target & Satuan: ${rhk.targetValue} ${rhk.unitMeasure} (Agregasi: ${rhk.aggregationRule})`,
    `Definisi Selesai (DoD): ${rhk.definitionOfDone}`,
    `Ekspektasi Perilaku Kerja (BerAKHLAK): ${rhk.expectedBehaviorNote || '-'}`,
  ].join('\n');
}

function buildHelpdeskMismatchTemplate(
  readiness: PreActionReadiness,
  period: EkinerjaPeriodConfig,
  plan: EKinerjaOperationalPlan,
): string {
  return [
    `LAPORAN KENDALA PEMETAAN PEJABAT PENILAI / AKSES E-KINERJA BKN`,
    `Tujuan: Pengelola Kepegawaian Instansi / Helpdesk SIASN BKN (https://support-siasn.bkn.go.id)`,
    `Periode SKP: ${period.periodName} Tahun ${period.year} (${period.startDate} s.d. ${period.endDate})`,
    `Kelompok Jabatan: ${plan.jobGroup}${plan.jenjangFungsional ? ` (${plan.jenjangFungsional})` : ''}`,
    `Gejala / Perbedaan Pejabat Penilai:`,
    readiness.evaluatorMismatchNote?.trim() ||
      'Pejabat Penilai Kinerja yang tampil pada profil kinerja.bkn.go.id belum sesuai dengan atasan langsung pada SPMT/penugasan aktif.',
    `Lampiran Wajib: Tangkapan layar profil kinerja.bkn.go.id (dengan NIK/data sensitif disamarkan) & salinan SPMT/SK penugasan terakhir.`,
    `Mohon pemutakhiran pemetaan unit/atasan penilai sebelum pengajuan SKP pada batas pengisian (${period.cutoffDate}).`,
  ].join('\n');
}

export const EKinerjaPreActionPanel: React.FC<EKinerjaPreActionPanelProps> = ({
  readiness,
  onChangeReadiness,
  rhkList,
  onChangeRhkList,
  period,
  plan,
  onCopyText,
}) => {
  const [selectedRhkIndex, setSelectedRhkIndex] = useState<number>(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const safeSelectedIndex = Math.min(selectedRhkIndex, Math.max(0, rhkList.length - 1));
  const activeRhk = rhkList[safeSelectedIndex];

  const auditMap = useMemo(
    () => rhkList.map((item) => auditRhkDraft(item)),
    [rhkList],
  );
  const activeAudit = activeRhk ? auditMap[safeSelectedIndex] : null;
  const passedCount = auditMap.filter((a) => a.auditPassed).length;

  const triggerCopy = (key: string, text: string, label: string) => {
    onCopyText(text, label);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const updateRhkAt = (index: number, patch: Partial<RhkDraftItem>) => {
    const next = rhkList.map((item, idx) =>
      idx === index ? applyAuditToRhkDraft({ ...item, ...patch }) : item,
    );
    onChangeRhkList(next);
  };

  const handleAddEmptyRhk = () => {
    const nextNumber = rhkList.length + 1;
    const nextCode = `RHK-${String(nextNumber).padStart(2, '0')}`;
    const created = applyAuditToRhkDraft({
      rhkCode: nextCode,
      category: 'Utama',
      unitObjectiveRef: readiness.sourceDocTitle || `Perjanjian Kinerja Unit ${period.year}`,
      individualContribution: '',
      resultConsumers: 'Pejabat Penilai Kinerja',
      outcomeStatement: '',
      indicator: '',
      unitMeasure: 'dokumen',
      targetValue: 1,
      aggregationRule: 'sum',
      definitionOfDone:
        'Dokumen keluaran berstatus final dan tervalidasi Pejabat Penilai sebelum tanggal batas pengisian.',
      expectedBehaviorNote: '',
      auditPassed: false,
      auditWarnings: [],
    });
    onChangeRhkList([...rhkList, created]);
    setSelectedRhkIndex(rhkList.length);
  };

  const handleImportFromTemplate = (tpl: RhkTemplateItem) => {
    const nextNumber = rhkList.length + 1;
    const nextCode = `RHK-${String(nextNumber).padStart(2, '0')}`;
    const imported = applyAuditToRhkDraft({
      rhkCode: nextCode,
      category: tpl.category,
      unitObjectiveRef: `${readiness.sourceDocTitle || 'Perjanjian Kinerja Unit'} — ${tpl.title}`,
      individualContribution: `Kontribusi spesifik ${plan.jobGroup} pada keluaran "${tpl.title}".`,
      resultConsumers: 'Pejabat Penilai Kinerja & Pimpinan Unit Kerja',
      outcomeStatement: tpl.rhkStatement,
      indicator: tpl.indicators.kuantitas,
      unitMeasure: 'dokumen',
      targetValue: tpl.category === 'Utama' ? 3 : 1,
      aggregationRule: tpl.category === 'Utama' ? 'sum' : 'cumulative',
      definitionOfDone: `${tpl.standardBaikCriteria} Berstatus final dan tervalidasi Pejabat Penilai sebelum batas pengisian.`,
      expectedBehaviorNote: tpl.exceedingSangatBaikCriteria,
      auditPassed: false,
      auditWarnings: [],
    });
    onChangeRhkList([...rhkList, imported]);
    setSelectedRhkIndex(rhkList.length);
  };

  const handleRemoveRhk = (index: number) => {
    if (rhkList.length <= 1) return;
    const next = rhkList.filter((_, idx) => idx !== index);
    onChangeRhkList(next);
    setSelectedRhkIndex(Math.max(0, index - 1));
  };

  const readinessCompleted =
    Number(readiness.asnDigitalActive) +
    Number(readiness.profileUnitRoleMatched) +
    Number(readiness.evaluatorMappingVerified);

  const targetPredicateLabel = skpPredikatToOfficialPredicate(plan.targetSkpPredikat);

  return (
    <div className="space-y-6">
      {/* 1. Checklist Kesiapan ASN Digital & Pejabat Penilai */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-[#0F2744]">
              1. Verifikasi Kesiapan ASN Digital &amp; Pemetaan Pejabat Penilai
            </h4>
            <p className="text-xs text-slate-600 mt-0.5">
              Gerbang pra-pengisian sesuai Pasal 4 &amp; Pasal 6 PerBKN No. 2/2026 serta SE Kepala
              BKN No. 18/2024.
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs font-semibold text-[#0F2744]">
            {readinessCompleted}/3 Pemeriksaan Siap
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="flex items-start gap-2.5 p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:border-slate-300 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={readiness.asnDigitalActive}
              onChange={(e) =>
                onChangeReadiness({ ...readiness, asnDigitalActive: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 accent-[#0F2744] rounded cursor-pointer shrink-0"
            />
            <div>
              <div className="font-semibold text-[#0F2744]">Akses ASN Digital Aktif</div>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                Akun <code>asndigital.bkn.go.id</code> aktif dan dapat membuka portal{' '}
                <code>kinerja.bkn.go.id</code>.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-2.5 p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:border-slate-300 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={readiness.profileUnitRoleMatched}
              onChange={(e) =>
                onChangeReadiness({ ...readiness, profileUnitRoleMatched: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 accent-[#0F2744] rounded cursor-pointer shrink-0"
            />
            <div>
              <div className="font-semibold text-[#0F2744]">Identitas, Unit &amp; Jabatan Sesuai</div>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                NIP, unit kerja, dan jabatan ({plan.jobGroup}) cocok dengan SPMT/penugasan aktif.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-2.5 p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:border-slate-300 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={readiness.evaluatorMappingVerified}
              onChange={(e) =>
                onChangeReadiness({ ...readiness, evaluatorMappingVerified: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 accent-[#0F2744] rounded cursor-pointer shrink-0"
            />
            <div>
              <div className="font-semibold text-[#0F2744]">Pejabat Penilai Sudah Tepat</div>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                Atasan penilai pada profil e-Kinerja sesuai atasan langsung berjalan.
              </p>
            </div>
          </label>
        </div>

        {/* Templat Laporan Kendala jika Pejabat Penilai Berbeda */}
        {!readiness.evaluatorMappingVerified && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-3">
            <div className="flex items-start gap-2.5 text-xs text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold">
                  Pemetaan Pejabat Penilai Berbeda — Jangan Ajukan SKP Sebelum Diperbaiki
                </div>
                <p className="text-amber-900 leading-relaxed">
                  Catat perbedaan nama/unit atasan penilai di bawah, lalu salin templat laporan ke
                  pengelola kepegawaian instansi atau kanal resmi{' '}
                  <strong>Helpdesk SIASN BKN</strong> (<code>support-siasn.bkn.go.id</code>).
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="ekinerja-evaluator-mismatch"
                className="block text-xs font-semibold text-amber-950 mb-1"
              >
                Catatan Gejala &amp; Perbedaan Pejabat Penilai
              </label>
              <textarea
                id="ekinerja-evaluator-mismatch"
                rows={2}
                value={readiness.evaluatorMismatchNote ?? ''}
                onChange={(e) =>
                  onChangeReadiness({ ...readiness, evaluatorMismatchNote: e.target.value })
                }
                placeholder="Contoh: Profil masih menampilkan Kepala Bidang lama, padahal SPMT mutasi per 1 Maret menunjuk Kepala Bidang baru."
                className="w-full px-3 py-2 text-xs bg-white border border-amber-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  triggerCopy(
                    'helpdesk_mismatch',
                    buildHelpdeskMismatchTemplate(readiness, period, plan),
                    'Templat laporan kendala Pejabat Penilai',
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedKey === 'helpdesk_mismatch' ? (
                  <Check className="w-3.5 h-3.5 text-[#EFE0B8]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#EFE0B8]" />
                )}
                <span>
                  {copiedKey === 'helpdesk_mismatch'
                    ? 'Templat Disalin'
                    : 'Salin Templat Laporan Kendala'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Dokumen Sumber & Versi Cascading */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
          <div className="md:col-span-6">
            <label
              htmlFor="ekinerja-source-doc"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Dokumen Sumber Cascading (PK / Renstra / Notula Ekspektasi)
            </label>
            <input
              id="ekinerja-source-doc"
              type="text"
              value={readiness.sourceDocTitle}
              onChange={(e) =>
                onChangeReadiness({ ...readiness, sourceDocTitle: e.target.value })
              }
              placeholder="Contoh: Perjanjian Kinerja Bidang Layanan 2026"
              className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2744]"
            />
          </div>
          <div className="md:col-span-3">
            <label
              htmlFor="ekinerja-source-ver"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Versi Dokumen
            </label>
            <input
              id="ekinerja-source-ver"
              type="text"
              value={readiness.sourceDocVersion}
              onChange={(e) =>
                onChangeReadiness({ ...readiness, sourceDocVersion: e.target.value })
              }
              placeholder="v1.0 (Disahkan)"
              className="w-full px-3 py-2 min-h-[40px] text-xs font-mono border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2744]"
            />
          </div>
          <div className="md:col-span-3 flex items-end">
            <label className="w-full flex items-center gap-2 px-3 py-2 min-h-[40px] rounded-lg border border-slate-300 bg-white text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={readiness.sourceDocApproved}
                onChange={(e) =>
                  onChangeReadiness({ ...readiness, sourceDocApproved: e.target.checked })
                }
                className="h-4 w-4 accent-[#0F2744] rounded cursor-pointer shrink-0"
              />
              <span className="font-medium text-slate-700">
                {readiness.sourceDocApproved ? 'Sudah Disahkan' : 'Masih Pembahasan'}
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* 2. Cascading & Editor RHK + Audit 1-Baris */}
      <div className="border-t border-slate-200 pt-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-[#0F2744]">
              2. Cascading, Editor RHK &amp; Audit 1-Baris Otomatis
            </h4>
            <p className="text-xs text-slate-600 mt-0.5">
              Selaras dengan target Sumbu Y saat ini: <strong>{targetPredicateLabel}</strong> ·{' '}
              <span className="font-mono tabular-nums font-semibold text-[#0F2744]">
                {passedCount}/{rhkList.length} RHK lulus audit
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddEmptyRhk}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#0F2744] bg-[#F3F7FB] border border-[#D4E1F0] rounded-lg hover:bg-[#E8EFF7] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>Tambah Baris RHK</span>
          </button>
        </div>

        {/* Templat Cepat dari 5 Kelompok Jabatan */}
        {plan.rhkTemplates.length > 0 && (
          <div className="bg-[#FDFBF4] border border-[#EFE0B8] rounded-lg p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8A6411]">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Tambahkan dari Templat Bawaan Jabatan {plan.jobGroup}:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {plan.rhkTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleImportFromTemplate(tpl)}
                  className="px-3 py-1.5 min-h-[36px] text-xs font-medium text-[#0F2744] bg-white border border-[#DFC684] rounded-md hover:bg-[#FBF5E6] transition-colors cursor-pointer text-left"
                >
                  + [{tpl.category}] {tpl.title}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Selector Baris RHK */}
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Daftar RHK">
          {rhkList.map((item, idx) => {
            const audit = auditMap[idx];
            const isSelected = idx === safeSelectedIndex;
            return (
              <button
                key={`${item.rhkCode}-${idx}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedRhkIndex(idx)}
                className={`inline-flex items-center gap-2 px-3 py-2 min-h-[40px] text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#0F2744] text-white border-[#0F2744]'
                    : 'bg-white text-[#0F2744] border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="font-mono tabular-nums">{item.rhkCode}</span>
                <span className={isSelected ? 'text-[#EFE0B8]' : 'text-slate-500'}>
                  · {item.category}
                </span>
                {audit?.auditPassed ? (
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected ? 'text-emerald-300' : 'text-emerald-600'
                    }`}
                  />
                ) : (
                  <AlertTriangle
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected ? 'text-amber-300' : 'text-amber-600'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Editor untuk RHK Aktif */}
        {activeRhk && activeAudit && (
          <div className="border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 bg-white">
            {/* Header Bar RHK Aktif */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="text-xs text-slate-600">
                Menyunting{' '}
                <strong className="font-mono text-[#0F2744]">{activeRhk.rhkCode}</strong> ·{' '}
                <span>RHK {activeRhk.category}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    triggerCopy(
                      `rhk_${safeSelectedIndex}`,
                      formatRhkDraftCopyText(activeRhk, period),
                      `Draf ${activeRhk.rhkCode}`,
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedKey === `rhk_${safeSelectedIndex}` ? (
                    <Check className="w-3.5 h-3.5 text-[#EFE0B8]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#EFE0B8]" />
                  )}
                  <span>
                    {copiedKey === `rhk_${safeSelectedIndex}` ? 'Tersalin' : 'Salin 1-Klik'}
                  </span>
                </button>
                {rhkList.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveRhk(safeSelectedIndex)}
                    aria-label={`Hapus ${activeRhk.rhkCode}`}
                    className="inline-flex items-center justify-center px-2.5 py-2 min-h-[40px] text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Panel Indikator Audit 1-Baris RHK (Live) */}
            <div
              className={`rounded-lg border p-3.5 space-y-2.5 ${
                activeAudit.auditPassed
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : 'bg-amber-50/80 border-amber-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-bold">
                  {activeAudit.auditPassed ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span className="text-emerald-900">
                        Audit 1-Baris RHK Lulus — Siap Disalin ke e-Kinerja BKN
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                      <span className="text-amber-950">
                        Audit 1-Baris RHK: {activeAudit.auditWarnings.length} Catatan Perbaikan
                      </span>
                    </>
                  )}
                </div>

                {activeAudit.hasActivityVerb && activeAudit.suggestedOutcomeStatement && (
                  <button
                    type="button"
                    onClick={() =>
                      updateRhkAt(safeSelectedIndex, {
                        outcomeStatement: activeAudit.suggestedOutcomeStatement,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-[11px] font-semibold text-white bg-[#B4861C] rounded-md hover:bg-[#8A6411] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>Terapkan Saran Rumusan Hasil</span>
                  </button>
                )}
              </div>

              {/* 4 Status Check Items */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
                {(
                  [
                    {
                      ok: activeAudit.checks.outcomeResultOriented,
                      label: 'Berbasis Hasil (Non-Aktivitas)',
                    },
                    {
                      ok: activeAudit.checks.indicatorAndTargetComplete,
                      label: 'Indikator & Target Jelas',
                    },
                    {
                      ok: activeAudit.checks.unitAndAggregationValid,
                      label: 'Satuan & Agregasi Valid',
                    },
                    {
                      ok: activeAudit.checks.definitionOfDoneComplete,
                      label: 'Definisi Selesai Terkunci',
                    },
                  ] as const
                ).map((chk) => (
                  <div
                    key={chk.label}
                    className={`flex items-center gap-1.5 font-medium ${
                      chk.ok ? 'text-emerald-800' : 'text-amber-900'
                    }`}
                  >
                    {chk.ok ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    )}
                    <span>{chk.label}</span>
                  </div>
                ))}
              </div>

              {activeAudit.auditWarnings.length > 0 && (
                <ul className="space-y-1 text-xs text-amber-950 list-disc list-inside pt-1 border-t border-amber-200/80">
                  {activeAudit.auditWarnings.map((warning) => (
                    <li key={warning} className="leading-relaxed">
                      {warning}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Baris Kode, Kategori & Rujukan Sasaran Unit */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-3">
                <label
                  htmlFor="rhk-code-input"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  Kode RHK
                </label>
                <input
                  id="rhk-code-input"
                  type="text"
                  value={activeRhk.rhkCode}
                  onChange={(e) => updateRhkAt(safeSelectedIndex, { rhkCode: e.target.value })}
                  className="w-full px-3 py-2 min-h-[40px] text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="rhk-cat-select"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  Kategori Hasil
                </label>
                <select
                  id="rhk-cat-select"
                  value={activeRhk.category}
                  onChange={(e) =>
                    updateRhkAt(safeSelectedIndex, { category: e.target.value as RhkCategory })
                  }
                  className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2744]"
                >
                  <option value="Utama">Hasil Utama</option>
                  <option value="Tambahan">Hasil Tambahan</option>
                </select>
              </div>

              <div className="sm:col-span-6">
                <label
                  htmlFor="rhk-unit-ref"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  Rujukan Sasaran Unit / Pimpinan (Cascading)
                </label>
                <input
                  id="rhk-unit-ref"
                  type="text"
                  value={activeRhk.unitObjectiveRef}
                  onChange={(e) =>
                    updateRhkAt(safeSelectedIndex, { unitObjectiveRef: e.target.value })
                  }
                  placeholder="Sasaran unit atau RHK atasan yang diintervensi"
                  className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>
            </div>

            {/* Batas Kontribusi Individu & Pengguna Akhir */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="rhk-contrib"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  Batas Kontribusi Individu (Mencegah Klaim Ganda Tim)
                </label>
                <input
                  id="rhk-contrib"
                  type="text"
                  value={activeRhk.individualContribution}
                  onChange={(e) =>
                    updateRhkAt(safeSelectedIndex, { individualContribution: e.target.value })
                  }
                  placeholder="Bagian spesifik yang menjadi tanggung jawab pribadi Anda"
                  className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>
              <div>
                <label
                  htmlFor="rhk-consumers"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  Pengguna Akhir Keluaran
                </label>
                <input
                  id="rhk-consumers"
                  type="text"
                  value={activeRhk.resultConsumers}
                  onChange={(e) =>
                    updateRhkAt(safeSelectedIndex, { resultConsumers: e.target.value })
                  }
                  placeholder="Contoh: Kepala Bidang, Pejabat Penilai, Pengguna Layanan"
                  className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>
            </div>

            {/* Rumusan Hasil Kerja (Diaudit langsung) */}
            <div>
              <label
                htmlFor="rhk-outcome"
                className="block text-xs font-semibold text-[#0F2744] mb-1"
              >
                Rumusan Rencana Hasil Kerja (Gunakan Bahasa Hasil, Bukan Kata Kerja Aktivitas)
              </label>
              <textarea
                id="rhk-outcome"
                rows={2}
                value={activeRhk.outcomeStatement}
                onChange={(e) =>
                  updateRhkAt(safeSelectedIndex, { outcomeStatement: e.target.value })
                }
                placeholder="Contoh: Tersedianya laporan layanan bulanan yang tervalidasi tepat waktu"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
              />
            </div>

            {/* Indikator, Target, Satuan, Agregasi */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5">
                <label
                  htmlFor="rhk-indicator"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  Indikator Kinerja Individu
                </label>
                <input
                  id="rhk-indicator"
                  type="text"
                  value={activeRhk.indicator}
                  onChange={(e) => updateRhkAt(safeSelectedIndex, { indicator: e.target.value })}
                  placeholder="Jumlah dokumen / persentase ketepatan"
                  className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="rhk-target"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  Target
                </label>
                <input
                  id="rhk-target"
                  type="number"
                  min={0}
                  step="any"
                  value={activeRhk.targetValue}
                  onChange={(e) =>
                    updateRhkAt(safeSelectedIndex, {
                      targetValue: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full px-3 py-2 min-h-[40px] text-xs font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="rhk-unit"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  Satuan
                </label>
                <input
                  id="rhk-unit"
                  type="text"
                  value={activeRhk.unitMeasure}
                  onChange={(e) => updateRhkAt(safeSelectedIndex, { unitMeasure: e.target.value })}
                  placeholder="dokumen / %"
                  className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>
              <div className="sm:col-span-3">
                <label
                  htmlFor="rhk-aggr"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  Aturan Agregasi
                </label>
                <select
                  id="rhk-aggr"
                  value={activeRhk.aggregationRule}
                  onChange={(e) =>
                    updateRhkAt(safeSelectedIndex, {
                      aggregationRule: e.target.value as AggregationRule,
                    })
                  }
                  className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2744]"
                >
                  {AGGREGATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Definisi Selesai & Ekspektasi Perilaku */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="rhk-dod"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  Definisi Selesai (Definition of Done — Syarat Pengakuan Hasil)
                </label>
                <textarea
                  id="rhk-dod"
                  rows={2}
                  value={activeRhk.definitionOfDone}
                  onChange={(e) =>
                    updateRhkAt(safeSelectedIndex, { definitionOfDone: e.target.value })
                  }
                  placeholder="Contoh: Laporan berstatus final tervalidasi Pejabat Penilai sebelum batas pengisian."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>

              <div>
                <label
                  htmlFor="rhk-behavior"
                  className="block text-xs font-semibold text-[#0F2744] mb-1"
                >
                  Catatan Ekspektasi Perilaku Kerja Konkret (BerAKHLAK)
                </label>
                <textarea
                  id="rhk-behavior"
                  rows={2}
                  value={activeRhk.expectedBehaviorNote}
                  onChange={(e) =>
                    updateRhkAt(safeSelectedIndex, { expectedBehaviorNote: e.target.value })
                  }
                  placeholder="Contoh perilaku konkret yang dapat diamati saat dialog ekspektasi."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
