import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  Lock,
  RefreshCw,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import {
  OFFICIAL_PREDICATE_OPTIONS,
  calculateRealizationDeviation,
  evaluateObjectionSubmissionLimit,
  skpPredikatToOfficialPredicate,
  summarizeValidEvidenceForCutoff,
  type EkinerjaPeriodConfig,
  type EvidenceIndexItem,
  type OfficialEvaluationPredicate,
  type PostActionEvaluation,
  type RhkDraftItem,
} from '../lib/eKinerjaActionBuilder';
import { type SkpPredikat } from '../lib/simataEngine';

interface EKinerjaPostActionPanelProps {
  rhkList: RhkDraftItem[];
  evidenceIndex: EvidenceIndexItem[];
  postEvaluations: PostActionEvaluation[];
  onChangePostEvaluations: (next: PostActionEvaluation[]) => void;
  period: EkinerjaPeriodConfig;
  currentBaselineSkp: SkpPredikat;
  currentTargetSkp: SkpPredikat;
  whatIfEnabled: boolean;
  onSyncPredicateToSumbuY: (
    predicate: OfficialEvaluationPredicate,
    applyToBaseline?: boolean,
  ) => void;
  onSyncMyAsnChecklist?: () => void;
  onCopyText: (text: string, label: string) => void;
}

export const EKinerjaPostActionPanel: React.FC<EKinerjaPostActionPanelProps> = ({
  rhkList,
  evidenceIndex,
  postEvaluations,
  onChangePostEvaluations,
  period,
  currentBaselineSkp,
  currentTargetSkp,
  whatIfEnabled,
  onSyncPredicateToSumbuY,
  onSyncMyAsnChecklist,
  onCopyText,
}) => {
  const [selectedRhkCode, setSelectedRhkCode] = useState<string>(rhkList[0]?.rhkCode ?? 'RHK-01');
  const [verifiedMap, setVerifiedMap] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const activeRhk =
    rhkList.find((r) => r.rhkCode === selectedRhkCode) ?? rhkList[0];

  const activeRhkCode = activeRhk?.rhkCode ?? 'RHK-01';

  const evidenceSummaryForRhk = useMemo(
    () => summarizeValidEvidenceForCutoff(evidenceIndex, activeRhkCode),
    [evidenceIndex, activeRhkCode],
  );

  const allEvidenceSummary = useMemo(
    () => summarizeValidEvidenceForCutoff(evidenceIndex),
    [evidenceIndex],
  );

  const activeEval: PostActionEvaluation = useMemo(() => {
    const existing = postEvaluations.find((ev) => ev.rhkCode === activeRhkCode);
    if (existing) return existing;
    const defaultTarget = activeRhk?.targetValue ?? 3;
    const defaultUnit = activeRhk?.unitMeasure ?? 'dokumen';
    const calc = calculateRealizationDeviation({
      targetValue: defaultTarget,
      realizedValueAtCutoff: evidenceSummaryForRhk.validCount,
      unitMeasure: defaultUnit,
    });
    return {
      rhkCode: activeRhkCode,
      targetValue: defaultTarget,
      realizedValueAtCutoff: calc.realizedValueAtCutoff,
      achievementRatioPercent: calc.achievementRatioPercent,
      absoluteDeviation: calc.absoluteDeviation,
      deviationUnit: calc.deviationUnit,
      isPercentagePoint: calc.isPercentagePoint,
      officialPredicate: skpPredikatToOfficialPredicate(
        whatIfEnabled ? currentTargetSkp : currentBaselineSkp,
      ),
      objectionFiledPerBkn2_2026: false,
      objectionSubmissionCount: 0,
      myAsnSynced: false,
      jfCreditConverted: false,
      tppVerified: false,
      correctiveAction: '',
      correctiveOwner: '',
      correctiveDeadline: period.cutoffDate,
    };
  }, [
    postEvaluations,
    activeRhkCode,
    activeRhk,
    evidenceSummaryForRhk.validCount,
    whatIfEnabled,
    currentTargetSkp,
    currentBaselineSkp,
    period.cutoffDate,
  ]);

  const isVerified = verifiedMap[activeRhkCode] ?? true;

  const liveDeviation = useMemo(
    () =>
      calculateRealizationDeviation({
        targetValue: activeRhk?.targetValue ?? activeEval.targetValue,
        realizedValueAtCutoff: isVerified ? activeEval.realizedValueAtCutoff : null,
        unitMeasure: activeRhk?.unitMeasure ?? activeEval.deviationUnit,
        isVerified,
      }),
    [activeRhk, activeEval, isVerified],
  );

  const upsertActiveEval = (patch: Partial<PostActionEvaluation>) => {
    const mergedBase: PostActionEvaluation = {
      ...activeEval,
      ...patch,
      rhkCode: activeRhkCode,
    };
    const nextCalc = calculateRealizationDeviation({
      targetValue: activeRhk?.targetValue ?? mergedBase.targetValue,
      realizedValueAtCutoff: isVerified ? mergedBase.realizedValueAtCutoff : null,
      unitMeasure: activeRhk?.unitMeasure ?? mergedBase.deviationUnit,
      isVerified,
    });
    const finalRecord: PostActionEvaluation = {
      ...mergedBase,
      targetValue: nextCalc.targetValue,
      realizedValueAtCutoff: nextCalc.realizedValueAtCutoff,
      achievementRatioPercent: nextCalc.achievementRatioPercent,
      absoluteDeviation: nextCalc.absoluteDeviation,
      deviationUnit: nextCalc.deviationUnit,
      isPercentagePoint: nextCalc.isPercentagePoint,
    };

    const exists = postEvaluations.some((ev) => ev.rhkCode === activeRhkCode);
    const nextList = exists
      ? postEvaluations.map((ev) => (ev.rhkCode === activeRhkCode ? finalRecord : ev))
      : [...postEvaluations, finalRecord];
    onChangePostEvaluations(nextList);
  };

  const selectedPredicate: OfficialEvaluationPredicate =
    activeEval.officialPredicate ??
    skpPredikatToOfficialPredicate(whatIfEnabled ? currentTargetSkp : currentBaselineSkp);

  const selectedPredicateMeta =
    OFFICIAL_PREDICATE_OPTIONS.find((o) => o.predicate === selectedPredicate) ??
    OFFICIAL_PREDICATE_OPTIONS[1];

  const triggerCopy = (key: string, text: string, label: string) => {
    onCopyText(text, label);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const buildObjectionDraftText = (): string =>
    [
      `PENGAJUAN KEBERATAN HASIL EVALUASI KINERJA ASN (PASAL 12 PERBKN NO. 2/2026)`,
      `Kepada: Atasan Pejabat Penilai Kinerja ASN (melalui Layanan e-Kinerja BKN)`,
      `Periode Evaluasi: ${period.periodName} Tahun ${period.year} (Batas Pengisian: ${period.cutoffDate})`,
      `Kode RHK Terkait: ${activeRhkCode} — ${activeRhk?.outcomeStatement ?? ''}`,
      `Target vs Realisasi Sah saat Cutoff: ${liveDeviation.targetValue} vs ${liveDeviation.realizedValueAtCutoff} (${liveDeviation.formattedRatio} · Deviasi ${liveDeviation.formattedDeviation})`,
      `Daftar Kode Bukti Sah Tervalidasi: ${evidenceSummaryForRhk.validCodes.join(', ') || 'Belum ada'}`,
      `Predikat yang Ditetapkan: ${selectedPredicate}`,
      `Ringkasan Alasan & Bukti Keberatan:`,
      activeEval.objectionSummary?.trim() ||
        'Terdapat bukti dukung final tervalidasi sebelum tanggal batas pengisian yang belum diperhitungkan pada evaluasi kinerja.',
    ].join('\n');

  const buildPeriodArchiveSummaryText = (): string =>
    [
      `PAKET ARSIP PERIODE E-KINERJA — ${period.periodName.toUpperCase()} ${period.year}`,
      `Rentang Periode: ${period.startDate} s.d. ${period.endDate} · Batas Pengisian: ${period.cutoffDate}`,
      `RHK Aktif: ${activeRhkCode} (${activeRhk?.outcomeStatement ?? '-'})`,
      `Realisasi Tutup Data: ${liveDeviation.realizedValueAtCutoff} / ${liveDeviation.targetValue} ${activeRhk?.unitMeasure ?? ''} (${liveDeviation.formattedRatio} · Deviasi: ${liveDeviation.formattedDeviation})`,
      `Indeks Bukti Sah (${allEvidenceSummary.validCount} berkas): ${allEvidenceSummary.validCodes.join(', ') || '-'}`,
      `Bukti Pasca-Cutoff Dicatat Terpisah: ${allEvidenceSummary.postCutoffItems.length} berkas`,
      `Predikat Evaluasi: ${selectedPredicate} (Kontribusi Sumbu Y: ${selectedPredicateMeta.weightedY} poin)`,
      `Sinkronisasi Layanan BKN: MyASN/SIASN=${activeEval.myAsnSynced ? 'Ya' : 'Belum'} · Angka Kredit JF=${activeEval.jfCreditConverted ? 'Ya' : 'Belum'} · TPP=${activeEval.tppVerified ? 'Ya' : 'Belum'}`,
      `Tindak Lanjut Perbaikan & Kalibrasi IDP: ${activeEval.correctiveAction || '-'} (PIC: ${activeEval.correctiveOwner || '-'}, Tenggat: ${activeEval.correctiveDeadline || '-'})`,
    ].join('\n');

  return (
    <div className="space-y-6">
      {/* 1. Kalkulator Realisasi & Deviasi saat Tutup Data */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-[#0F2744] flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-[#B4861C]" />
              <span>1. Kalkulator Realisasi, Deviasi &amp; Audit Tutup Data</span>
            </h4>
            <p className="text-xs text-slate-600 mt-0.5">
              Menghitung rasio capaian dan deviasi absolut / poin persentase hanya dari bukti sah
              sebelum tanggal batas pengisian ({period.cutoffDate}).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="post-rhk-select" className="text-xs font-semibold text-[#0F2744]">
              Pilih RHK:
            </label>
            <select
              id="post-rhk-select"
              value={activeRhkCode}
              onChange={(e) => setSelectedRhkCode(e.target.value)}
              className="px-2.5 py-2 min-h-[40px] text-xs font-mono font-semibold border border-slate-300 rounded-lg bg-white text-[#0F2744]"
            >
              {rhkList.map((r) => (
                <option key={r.rhkCode} value={r.rhkCode}>
                  {r.rhkCode} ({r.targetValue} {r.unitMeasure})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#F3F7FB] border border-[#D4E1F0] rounded-lg px-3.5 py-2.5">
            <div className="text-slate-700">
              Rekap Indeks Bukti Sah <strong>{activeRhkCode}</strong>:{' '}
              <strong className="font-mono tabular-nums text-[#0F2744]">
                {evidenceSummaryForRhk.validCount} dokumen sah
              </strong>{' '}
              ({evidenceSummaryForRhk.validCodes.join(', ') || 'belum ada'}) · Draf/revisi
              diabaikan:{' '}
              <span className="font-mono tabular-nums">
                {evidenceSummaryForRhk.excludedDraftOrRevisionItems.length}
              </span>{' '}
              · Pasca-cutoff:{' '}
              <span className="font-mono tabular-nums">
                {evidenceSummaryForRhk.postCutoffItems.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setVerifiedMap((prev) => ({ ...prev, [activeRhkCode]: true }));
                upsertActiveEval({ realizedValueAtCutoff: evidenceSummaryForRhk.validCount });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-[11px] font-semibold text-[#0F2744] bg-white border border-[#BFD3EA] rounded-md hover:bg-[#E8EFF7] cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Isi dari Indeks Bukti Sah</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-3">
              <div className="text-[11px] font-semibold text-slate-600 mb-1">
                Target Periode ({activeRhk?.unitMeasure || 'unit'})
              </div>
              <div className="px-3 py-2 min-h-[40px] flex items-center text-sm font-mono tabular-nums font-bold text-[#0F2744] bg-slate-50 border border-slate-200 rounded-lg">
                {activeRhk?.targetValue ?? activeEval.targetValue} {activeRhk?.unitMeasure}
              </div>
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="post-realized-val"
                className="block text-[11px] font-semibold text-[#0F2744] mb-1"
              >
                Realisasi Sah saat Tutup Data
              </label>
              <input
                id="post-realized-val"
                type="number"
                min={0}
                step="any"
                disabled={!isVerified}
                value={activeEval.realizedValueAtCutoff}
                onChange={(e) =>
                  upsertActiveEval({ realizedValueAtCutoff: Number(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 min-h-[40px] text-sm font-mono tabular-nums border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 disabled:text-slate-400"
              />
            </div>

            <div className="md:col-span-5 flex items-center">
              <label className="w-full flex items-center gap-2 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVerified}
                  onChange={(e) =>
                    setVerifiedMap((prev) => ({ ...prev, [activeRhkCode]: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#0F2744] rounded cursor-pointer shrink-0"
                />
                <span className="text-slate-700">
                  {isVerified
                    ? 'Sudah Diverifikasi Pemeriksa (nilai 0 = nol memenuhi syarat)'
                    : 'Belum Diverifikasi Pemeriksa'}
                </span>
              </label>
            </div>
          </div>

          {/* Hasil Perhitungan Rasio & Deviasi */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] text-slate-500">Rasio Capaian</div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#0F2744] mt-0.5">
                {liveDeviation.formattedRatio}
              </div>
              <div className="text-[11px] text-slate-500">Realisasi / Target × 100%</div>
            </div>

            <div className="bg-[#FDFBF4] border border-[#EFE0B8] rounded-lg p-3">
              <div className="text-[11px] text-[#8A6411]">
                {liveDeviation.isPercentagePoint ? 'Deviasi (Poin Persentase)' : 'Deviasi Absolut'}
              </div>
              <div
                className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${
                  liveDeviation.verificationState === 'belum_diverifikasi'
                    ? 'text-slate-500'
                    : liveDeviation.absoluteDeviation >= 0
                      ? 'text-emerald-700'
                      : 'text-amber-800'
                }`}
              >
                {liveDeviation.formattedDeviation}
              </div>
              <div className="text-[11px] text-slate-500">Realisasi − Target</div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <div className="text-[11px] text-slate-500">Status Verifikasi</div>
              <div className="text-sm font-bold text-[#0F2744] mt-1.5">
                {liveDeviation.verificationState === 'terverifikasi_sah'
                  ? 'Terverifikasi Sah'
                  : liveDeviation.verificationState === 'nol_memenuhi_syarat'
                    ? 'Nol (Tidak Ada Hasil Sah)'
                    : 'Belum Diverifikasi'}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Cutoff {period.cutoffDate}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Penetapan Predikat & Sinkronisasi ke Skor Sumbu Y 9-Box */}
      <div className="border-t border-slate-200 pt-5 space-y-4">
        <div>
          <h4 className="text-sm font-bold text-[#0F2744]">
            2. Sinkronisasi Predikat Evaluasi ke Skor Sumbu Y 9-Box (Bobot Kinerja Utama 60%)
          </h4>
          <p className="text-xs text-slate-600 mt-0.5">
            Pilih predikat SKP/e-Kinerja yang ditetapkan Pejabat Penilai lalu terapkan langsung ke
            mesin pemetaan <code>simataEngine.ts</code> untuk memindahkan titik proyeksi pada
            Matriks 9-Box.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          {OFFICIAL_PREDICATE_OPTIONS.map((opt) => {
            const active = selectedPredicate === opt.predicate;
            return (
              <button
                key={opt.predicate}
                type="button"
                aria-pressed={active}
                onClick={() => upsertActiveEval({ officialPredicate: opt.predicate })}
                className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F2744] text-white border-[#0F2744]'
                    : 'bg-white text-slate-800 border-slate-200 hover:border-[#0F2744]'
                }`}
              >
                <div className="text-xs font-bold leading-snug">{opt.predicate}</div>
                <div
                  className={`text-[11px] font-mono tabular-nums mt-1 ${
                    active ? 'text-[#EFE0B8]' : 'text-[#8A6411]'
                  }`}
                >
                  Skor {opt.score} → +{opt.weightedY} Y
                </div>
              </button>
            );
          })}
        </div>

        <div className="bg-[#FDFBF4] border border-[#DFC684] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-700 space-y-0.5">
            <div className="font-bold text-[#0F2744]">
              Predikat Terpilih: {selectedPredicate} (Konversi Kinerja Utama ={' '}
              <span className="font-mono tabular-nums">{selectedPredicateMeta.score}</span> ·
              Kontribusi{' '}
              <span className="font-mono tabular-nums">{selectedPredicateMeta.weightedY}</span>{' '}
              poin Sumbu Y)
            </div>
            <p className="text-slate-600">
              Menekan tombol di samping otomatis mengaktifkan simulasi proyeksi dan memindahkan
              titik proyeksi pada Matriks 9-Box di sisi kiri.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSyncPredicateToSumbuY(selectedPredicate, false)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowUpRight className="w-4 h-4 text-[#EFE0B8]" />
              <span>Terapkan ke Skor Sumbu Y 9-Box</span>
            </button>
            <button
              type="button"
              onClick={() => onSyncPredicateToSumbuY(selectedPredicate, true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] text-xs font-semibold text-[#0F2744] bg-white border border-[#DFC684] rounded-lg hover:bg-[#F7ECCD] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Jadikan Profil Utama</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Panduan Telaah Evaluasi & Jalur Pengajuan Keberatan (Pasal 12 PerBKN 2/2026 — Maks. 1x) */}
      {(() => {
        const objectionLimit = evaluateObjectionSubmissionLimit(
          activeEval.objectionSubmissionCount ?? 0,
        );
        const handleRecordObjectionSubmit = () => {
          if (objectionLimit.isLocked) return;
          upsertActiveEval({
            objectionFiledPerBkn2_2026: true,
            objectionSubmissionCount: objectionLimit.count + 1,
            objectionSubmittedAt: new Date().toISOString(),
          });
        };

        return (
          <div className="border-t border-slate-200 pt-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-[#0F2744] flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-[#B4861C]" />
                  <span>
                    3. Telaah Evaluasi &amp; Jalur Pengajuan Keberatan (Pasal 12 PerBKN No. 2/2026)
                  </span>
                </h4>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Cocokkan predikat Pejabat Penilai dengan rencana, indeks bukti sah, dan catatan
                  umpan balik. Bila terdapat ketidaksesuaian data atau versi bukti belum terbaca,
                  pegawai berhak mengajukan keberatan ke{' '}
                  <strong>atasan Pejabat Penilai Kinerja ASN</strong> maksimal{' '}
                  <strong>1 kali</strong> per periode evaluasi.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#0F2744] bg-slate-100 border border-slate-200 rounded-md px-2.5 py-1 whitespace-nowrap">
                Jumlah Sanggahan: {objectionLimit.count} / 1
              </span>
            </div>

            {objectionLimit.isLocked && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 flex items-start gap-2.5 text-xs text-red-900"
              >
                <Lock className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold">{objectionLimit.lockMessage}</div>
                  <p className="text-red-800 leading-relaxed">
                    Formulir pengajuan sanggahan pada periode ini telah terkunci otomatis untuk
                    menjamin kepastian hukum hasil evaluasi kinerja.
                  </p>
                </div>
              </div>
            )}

            <label
              className={`flex items-center gap-2.5 p-3.5 rounded-lg border text-xs ${
                objectionLimit.isLocked
                  ? 'border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed'
                  : 'border-slate-200 bg-slate-50 cursor-pointer'
              }`}
            >
              <input
                type="checkbox"
                disabled={objectionLimit.isLocked}
                checked={activeEval.objectionFiledPerBkn2_2026}
                onChange={(e) =>
                  upsertActiveEval({ objectionFiledPerBkn2_2026: e.target.checked })
                }
                className="h-4 w-4 accent-[#0F2744] rounded cursor-pointer shrink-0 disabled:cursor-not-allowed"
              />
              <span className="font-semibold text-[#0F2744]">
                Terdapat ketidaksesuaian hasil evaluasi — Siapkan pengajuan keberatan ke atasan
                Pejabat Penilai (Pasal 12 PerBKN No. 2/2026)
              </span>
            </label>

            {activeEval.objectionFiledPerBkn2_2026 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-3 text-xs">
                <div className="flex items-start gap-2 text-amber-950">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-bold">Langkah Prosedural Keberatan pada e-Kinerja BKN</div>
                    <ol className="list-decimal list-inside space-y-0.5 text-amber-900">
                      <li>
                        Pastikan tautan bukti versi final/tervalidasi dapat dibuka langsung oleh
                        atasan Pejabat Penilai.
                      </li>
                      <li>
                        Sertakan kronologi tanggal unggah sebelum batas pengisian (
                        {period.cutoffDate}) dan catatan umpan balik periodik.
                      </li>
                      <li>
                        Ajukan keberatan secara objektif melalui fitur keberatan evaluasi di portal
                        kinerja.bkn.go.id (kuota maksimal 1 kali).
                      </li>
                    </ol>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="post-objection-summary"
                    className="block font-semibold text-amber-950 mb-1"
                  >
                    Ringkasan Alasan Keberatan &amp; Bukti Pendukung
                  </label>
                  <textarea
                    id="post-objection-summary"
                    rows={2}
                    disabled={objectionLimit.isLocked}
                    value={activeEval.objectionSummary ?? ''}
                    onChange={(e) => upsertActiveEval({ objectionSummary: e.target.value })}
                    placeholder="Uraikan secara objektif bukti final yang sudah tervalidasi sebelum batas pengisian..."
                    className="w-full px-3 py-2 bg-white border border-amber-300 rounded-lg text-xs disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={objectionLimit.isLocked}
                    onClick={handleRecordObjectionSubmit}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#B4861C] rounded-lg hover:bg-[#8A6411] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      {objectionLimit.isLocked
                        ? 'Sanggahan Terkunci (1/1 Terpakai)'
                        : 'Catat Pengajuan Sanggahan (1×)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      triggerCopy(
                        'objection_draft',
                        buildObjectionDraftText(),
                        'Draf pengajuan keberatan Pasal 12 PerBKN No. 2/2026',
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] cursor-pointer whitespace-nowrap"
                  >
                    {copiedKey === 'objection_draft' ? (
                      <Check className="w-3.5 h-3.5 text-[#EFE0B8]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#EFE0B8]" />
                    )}
                    <span>
                      {copiedKey === 'objection_draft' ? 'Tersalin' : 'Salin Draf Keberatan'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* 4. Checklist Sinkronisasi MyASN / SIASN & Rencana Tindak Lanjut */}
      <div className="border-t border-slate-200 pt-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-[#0F2744] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#B4861C]" />
              <span>4. Verifikasi Sinkronisasi MyASN / SIASN &amp; Paket Arsip Periode</span>
            </h4>
            <p className="text-xs text-slate-600 mt-0.5">
              Pasal 13 PerBKN No. 2/2026: pastikan hasil evaluasi mengalir ke layanan kepegawaian
              nasional tanpa unggah ulang dokumen.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              triggerCopy(
                'archive_summary',
                buildPeriodArchiveSummaryText(),
                'Ringkasan Paket Arsip Periode e-Kinerja',
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#0F2744] bg-[#F3F7FB] border border-[#D4E1F0] rounded-lg hover:bg-[#E8EFF7] cursor-pointer whitespace-nowrap"
          >
            {copiedKey === 'archive_summary' ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>
              {copiedKey === 'archive_summary' ? 'Tersalin' : 'Salin Ringkasan Paket Arsip'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="flex items-start gap-2.5 p-3.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={activeEval.myAsnSynced}
              onChange={(e) => {
                const checked = e.target.checked;
                upsertActiveEval({ myAsnSynced: checked });
                if (checked) onSyncMyAsnChecklist?.();
              }}
              className="mt-0.5 h-4 w-4 accent-[#0F2744] rounded cursor-pointer shrink-0"
            />
            <div>
              <div className="font-semibold text-[#0F2744]">Mutasi &amp; Kenaikan Pangkat (MyASN/SIASN)</div>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                Predikat SKP periodik &amp; tahunan sudah tercatat pada riwayat kinerja MyASN.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-2.5 p-3.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={activeEval.jfCreditConverted}
              onChange={(e) => upsertActiveEval({ jfCreditConverted: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-[#0F2744] rounded cursor-pointer shrink-0"
            />
            <div>
              <div className="font-semibold text-[#0F2744]">Konversi Angka Kredit (Jabatan Fungsional)</div>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                Predikat kinerja dimanfaatkan untuk konversi Angka Kredit jenjang/pangkat JF.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-2.5 p-3.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={activeEval.tppVerified}
              onChange={(e) => upsertActiveEval({ tppVerified: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-[#0F2744] rounded cursor-pointer shrink-0"
            />
            <div>
              <div className="font-semibold text-[#0F2744]">Pembayaran Tunjangan Kinerja / TPP</div>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                Rekap periodik memenuhi batas pengisian instansi untuk penarikan data tunjangan.
              </p>
            </div>
          </label>
        </div>

        {/* Rencana Tindakan Perbaikan & Kalibrasi IDP */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F2744]">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
            <span>Rencana Tindakan Perbaikan &amp; Kalibrasi IDP (Model 70:20:10)</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <div className="md:col-span-6">
              <label htmlFor="post-corr-action" className="block text-[11px] font-medium text-slate-600 mb-1">
                Tindakan Perbaikan Periode Berikutnya
              </label>
              <input
                id="post-corr-action"
                type="text"
                value={activeEval.correctiveAction}
                onChange={(e) => upsertActiveEval({ correctiveAction: e.target.value })}
                placeholder="Contoh: Jadwalkan validasi draf final 5 hari kerja sebelum batas pengisian"
                className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <div className="md:col-span-3">
              <label htmlFor="post-corr-owner" className="block text-[11px] font-medium text-slate-600 mb-1">
                Penanggung Jawab
              </label>
              <input
                id="post-corr-owner"
                type="text"
                value={activeEval.correctiveOwner}
                onChange={(e) => upsertActiveEval({ correctiveOwner: e.target.value })}
                placeholder="Pegawai / Ketua Tim"
                className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <div className="md:col-span-3">
              <label htmlFor="post-corr-due" className="block text-[11px] font-medium text-slate-600 mb-1">
                Tenggat Penutupan
              </label>
              <input
                id="post-corr-due"
                type="date"
                value={activeEval.correctiveDeadline}
                onChange={(e) => upsertActiveEval({ correctiveDeadline: e.target.value })}
                className="w-full px-2.5 py-2 min-h-[40px] text-xs font-mono border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
