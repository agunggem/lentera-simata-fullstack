import React from 'react';
import {
  MYASN_CHECKLIST_ITEMS,
  type AsnSimulationInput,
  type MyAsnChecklistItem,
  type TalentMappingResult,
} from '../lib/simataEngine';
import {
  auditRhkDraft,
  calculateRealizationDeviation,
  summarizeValidEvidenceForCutoff,
  type EKinerjaOperationalPlan,
  type EkinerjaAssistantWorkspace,
} from '../lib/eKinerjaActionBuilder';
import {
  DEFAULT_SIMATA_WEIGHTS,
  DEFAULT_SUPPLEMENTAL_PROFILE,
  computeSimataV221Evaluation,
  normalizeDigitalLiteracyScore,
  type SimataWeightConfig,
  type SupplementalProfile,
} from '../lib/talentAnalyticsV221';
import { NineBoxMatrix } from './NineBoxMatrix';

interface PrintableReportProps {
  input: AsnSimulationInput;
  result: TalentMappingResult;
  checklist: MyAsnChecklistItem['id'][];
  whatIfEnabled?: boolean;
  whatIfResult?: TalentMappingResult | null;
  eKinerjaPlan: EKinerjaOperationalPlan;
  eKinerjaWorkspace?: EkinerjaAssistantWorkspace | null;
  supplemental?: SupplementalProfile | null;
  simataWeights?: SimataWeightConfig | null;
  previewMode?: boolean;
}

export const PrintableReport: React.FC<PrintableReportProps> = ({
  input,
  result,
  checklist,
  whatIfEnabled = false,
  whatIfResult = null,
  eKinerjaPlan,
  eKinerjaWorkspace = null,
  supplemental = null,
  simataWeights = null,
  previewMode = false,
}) => {
  const printedDate = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const activeSupplemental = supplemental ?? DEFAULT_SUPPLEMENTAL_PROFILE;
  const v221Eval = computeSimataV221Evaluation({
    input,
    supplemental: activeSupplemental,
    weights: simataWeights ?? DEFAULT_SIMATA_WEIGHTS,
  });

  return (
    <div
      className={`${
        previewMode ? 'block' : 'hidden print:block'
      } text-[#0F172A] bg-white space-y-5`}
    >
      {/* Formal Document Header */}
      <div className="border-b-2 border-[#0F2744] pb-3 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <img
            src="/logo-raep-icon.png"
            alt="Logo RAEP Applications"
            className="w-12 h-12 rounded-lg object-cover shrink-0 border border-slate-300 bg-[#0A1322] mt-0.5"
          />
          <div>
            <p className="text-[11px] font-semibold text-[#8A6411]">
              LENTERA SIMATA · RAEP APPLICATIONS · PORTAL SIMULASI 9-BOX MANAJEMEN TALENTA ASN
            </p>
            <h1 className="text-xl font-bold text-[#0F2744] mt-0.5">
              Laporan Profil Talenta 9-Box &amp; Panduan Operasional e-Kinerja
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Acuan: Kepka BKN No. 411/2025 · PermenPANRB No. 3/2020 &amp; No. 20/2025 · PermenPANRB
              No. 6/2022 &amp; PerBKN No. 2/2026
            </p>
          </div>
        </div>
        <div className="text-right text-xs text-slate-600 shrink-0">
          <div className="font-semibold text-[#0F2744]">Tanggal Cetak</div>
          <div className="font-mono tabular-nums">{printedDate}</div>
        </div>
      </div>

      {/* Identity & Core Score Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-4 border border-slate-300 rounded-lg p-3.5 text-xs">
        <div className="space-y-1">
          <div>
            <span className="text-slate-500">Label Simulasi:</span>{' '}
            <strong className="text-[#0F2744]">{input.label || '-'}</strong>
          </div>
          <div>
            <span className="text-slate-500">Nama / Inisial ASN:</span>{' '}
            <strong>{input.pegawaiName || '(Tidak dicantumkan)'}</strong>
          </div>
          <div>
            <span className="text-slate-500">Status &amp; Jabatan:</span>{' '}
            <strong>
              {input.statusAsn} · {input.kelompokJabatan}
              {input.jenjangFungsional ? ` (${input.jenjangFungsional})` : ''} · Instansi{' '}
              {input.tipeInstansi}
            </strong>
          </div>
          <div>
            <span className="text-slate-500">Mode Pemetaan (v2.2.1):</span>{' '}
            <strong className="text-[#0F2744]">
              {activeSupplemental.mappingMode === 'NILAI_DASAR'
                ? 'Nilai Dasar (Baseline — Kesesuaian = 100)'
                : `Pemetaan Spesifik (${activeSupplemental.jabatanTarget || 'Jabatan Target'} · ${
                    activeSupplemental.rumpunSesuai ? 'Serumpun 100' : 'Tidak Serumpun 50'
                  })`}
            </strong>
          </div>
          <div>
            <span className="text-slate-500">Sumber Asesmen &amp; Confidence:</span>{' '}
            <strong>
              {result.isEstimated ? 'Estimasi Mandiri' : 'Nilai Resmi BKN'} (Confidence{' '}
              {result.confidenceScore}%)
            </strong>
          </div>
        </div>

        <div className="border-t sm:border-t-0 sm:border-l print:border-t-0 print:border-l border-slate-200 pt-3 sm:pt-0 sm:pl-4 print:pt-0 print:pl-4 flex flex-col justify-center">
          <div className="text-[11px] font-semibold text-[#8A6411]">
            {result.boxInfo.zone} · {v221Eval.anomalyAndStrategy.strategyType}
          </div>
          <div className="text-lg font-bold text-[#0F2744]">
            Kotak {result.boxNumber} — {result.boxInfo.shortTitle}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-3 font-mono tabular-nums">
            <span>
              X: <strong>{result.scoreX}</strong> ({result.levelX})
            </span>
            <span>
              Y: <strong>{result.scoreY}</strong>
            </span>
            <span>
              Talenta: <strong>{result.talentScore}</strong>
            </span>
          </div>
          {whatIfEnabled && whatIfResult && (
            <div className="mt-1 text-[11px] font-mono tabular-nums text-[#8A6411]">
              Proyeksi Target: Kotak {whatIfResult.boxNumber} (X: {whatIfResult.scoreX} · Y:{' '}
              {whatIfResult.scoreY})
            </div>
          )}
        </div>
      </div>

      {/* Alert Anomali SIASN (jika Pejabat Senior di Boks 1) & Ringkasan Strategi Suksesi v2.2.1 */}
      {v221Eval.anomalyAndStrategy.isSeniorBox1Anomaly && (
        <div className="print-break-inside-avoid border border-red-300 bg-red-50 rounded-lg p-3 text-xs text-red-900">
          <div className="font-bold">{v221Eval.anomalyAndStrategy.anomalyTitle}</div>
          <p className="mt-0.5 text-[11px]">{v221Eval.anomalyAndStrategy.anomalyMessage}</p>
        </div>
      )}

      {/* Matrix Snapshot */}
      <div className="print-break-inside-avoid border border-slate-200 rounded-lg p-4">
        <h2 className="text-sm font-bold text-[#0F2744] mb-2">
          1. Pemetaan Koordinat pada Matriks 9-Box SIMATA
        </h2>
        <NineBoxMatrix
          compact
          interactive={false}
          primaryPoint={{
            scoreX: result.scoreX,
            scoreY: result.scoreY,
            boxNumber: result.boxNumber,
            label: 'Saat Ini',
          }}
          secondaryPoint={
            whatIfEnabled && whatIfResult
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

      {/* Component Breakdown */}
      <div className="print-break-inside-avoid">
        <h2 className="text-sm font-bold text-[#0F2744] mb-2">
          2. Rincian Bobot Sumbu Y (Kinerja) &amp; Sumbu X (Potensial)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] border-collapse border border-slate-300 min-w-[520px]">
            <thead>
              <tr className="bg-slate-100 text-left">
                <th className="border border-slate-300 px-2 py-1.5">Sumbu &amp; Indikator</th>
                <th className="border border-slate-300 px-2 py-1.5">Kondisi Input</th>
                <th className="border border-slate-300 px-2 py-1.5 text-right">Bobot</th>
                <th className="border border-slate-300 px-2 py-1.5 text-right">Skor</th>
                <th className="border border-slate-300 px-2 py-1.5 text-right">Kontribusi</th>
              </tr>
            </thead>
            <tbody>
              {[...result.breakdownY, ...result.breakdownX].map((row) => (
                <tr key={row.id}>
                  <td className="border border-slate-300 px-2 py-1">
                    <strong>[{row.axis}]</strong> {row.label}
                  </td>
                  <td className="border border-slate-300 px-2 py-1">{row.detailText}</td>
                  <td className="border border-slate-300 px-2 py-1 text-right font-mono tabular-nums">
                    {row.weightPercent}%
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-right font-mono tabular-nums">
                    {row.rawScore}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-right font-mono tabular-nums font-semibold">
                    {row.weightedScore}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 2B: Strategi Suksesi & Suplemen Profiling ProASN v2.2.1 */}
      <div className="print-break-inside-avoid border border-slate-200 rounded-lg p-3.5 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2">
          <h2 className="text-sm font-bold text-[#0F2744]">
            2B. Strategi Suksesi &amp; Suplemen Profiling ProASN (v2.2.1)
          </h2>
          <span className="font-mono text-[11px] font-semibold text-[#8A6411]">
            {v221Eval.anomalyAndStrategy.strategyType}
          </span>
        </div>
        <p className="text-[11px] text-slate-700 leading-relaxed">
          <strong>{v221Eval.anomalyAndStrategy.strategyTitle}:</strong>{' '}
          {v221Eval.anomalyAndStrategy.strategySummary}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3 pt-1 text-[11px]">
          <div className="bg-slate-50 border border-slate-200 rounded p-2.5 space-y-1">
            <div className="font-bold text-[#0F2744]">
              4 Pilar Literasi Digital (Skala 1–5) · Indeks {v221Eval.digitalSummary.average.toFixed(2)} / 5.0
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 font-mono tabular-nums text-slate-700">
              <span>
                Skill: {normalizeDigitalLiteracyScore(activeSupplemental.digitalLiteracy.digitalSkill).toFixed(1)}
              </span>
              <span>
                Culture: {normalizeDigitalLiteracyScore(activeSupplemental.digitalLiteracy.digitalCulture).toFixed(1)}
              </span>
              <span>
                Ethic: {normalizeDigitalLiteracyScore(activeSupplemental.digitalLiteracy.digitalEthics).toFixed(1)}
              </span>
              <span>
                Safety: {normalizeDigitalLiteracyScore(activeSupplemental.digitalLiteracy.digitalSafety).toFixed(1)}
              </span>
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded p-2.5 space-y-1">
            <div className="font-bold text-[#0F2744]">
              Preferensi Karir Holland (RIASEC) · Top-3: {v221Eval.riasecSummary.topCode}
            </div>
            <div className="text-slate-700">
              {v221Eval.riasecSummary.ranked
                .slice(0, 3)
                .map((r) => `${r.key} (${r.name}: ${r.score})`)
                .join(' · ')}
            </div>
          </div>
        </div>
      </div>

      {/* IDP Action Plan */}
      <div className="print-break-inside-avoid">
        <h2 className="text-sm font-bold text-[#0F2744] mb-2">
          3. Top 3 Quick Wins IDP (Model 70:20:10 · Marginal Gain per Effort)
        </h2>
        <div className="space-y-2">
          {result.idpRecommendations.map((rec, i) => (
            <div key={rec.id} className="border border-slate-200 rounded p-2.5 text-xs">
              <div className="flex justify-between gap-2 font-semibold text-[#0F2744]">
                <span>
                  {i + 1}. {rec.title} ({rec.priority} · {rec.effortLevel})
                </span>
                <span className="font-mono tabular-nums text-[#8A6411]">{rec.estimatedGain}</span>
              </div>
              <p className="text-[11px] text-slate-700 mt-1">{rec.action}</p>
              <div className="text-[10px] text-slate-500 mt-1">
                {rec.axis} · {rec.method702010} · {rec.myAsnLink}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MyASN Checklist */}
      <div className="print-break-inside-avoid">
        <h2 className="text-sm font-bold text-[#0F2744] mb-2">
          4. Daftar Cek Pemutakhiran Data MyASN / SIASN &amp; e-Kinerja ({checklist.length}/
          {MYASN_CHECKLIST_ITEMS.length} Selesai)
        </h2>
        <div className="grid grid-cols-1 gap-1 text-[11px]">
          {MYASN_CHECKLIST_ITEMS.map((item) => {
            const done = checklist.includes(item.id);
            return (
              <div key={item.id} className="flex items-baseline justify-between gap-2">
                <span>
                  {done ? '[✓]' : '[ ]'} {item.title}
                </span>
                <span className="font-mono tabular-nums text-slate-500 shrink-0">
                  {item.platform}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Lampiran Operasional e-Kinerja (RHK, Bukti Dukung & Dialog Kinerja) */}
      <div className="border-t-2 border-[#0F2744] pt-4 space-y-3">
        <div>
          <p className="text-[10px] font-semibold text-[#8A6411]">
            LAMPIRAN OPERASIONAL E-KINERJA BKN (PERMENPANRB 6/2022 &amp; PERBKN 2/2026)
          </p>
          <h2 className="text-sm font-bold text-[#0F2744]">
            5. Draf RHK, Daftar Bukti Dukung &amp; Poin Dialog Kinerja ({eKinerjaPlan.jobGroup})
          </h2>
        </div>

        {/* RHK Templates */}
        <div className="space-y-2">
          {eKinerjaPlan.rhkTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="print-break-inside-avoid border border-slate-300 rounded p-2.5 text-[11px] space-y-1"
            >
              <div className="font-bold text-[#0F2744]">
                [RHK {tpl.category}] {tpl.title}
              </div>
              <div>
                <strong>Kalimat RHK:</strong> {tpl.rhkStatement}
              </div>
              <div>
                <strong>Indikator:</strong> Kuantitas: {tpl.indicators.kuantitas} | Kualitas:{' '}
                {tpl.indicators.kualitas} | Waktu: {tpl.indicators.waktu}
              </div>
              <div>
                <strong>Standar Baik:</strong> {tpl.standardBaikCriteria}
              </div>
              <div>
                <strong>Target Sangat Baik:</strong> {tpl.exceedingSangatBaikCriteria}
              </div>
              <div>
                <strong>Rencana Aksi Periodik:</strong>{' '}
                {tpl.periodicActionPlan.join(' · ')}
              </div>
            </div>
          ))}
        </div>

        {/* Evidence Packaging */}
        <div className="print-break-inside-avoid">
          <h3 className="text-xs font-bold text-[#0F2744] mb-1">
            Daftar Bukti Dukung (Menu Pengisian Eviden dan Lihat Hasil)
          </h3>
          <ul className="space-y-1 text-[11px] list-disc list-inside">
            {eKinerjaPlan.evidenceChecklist.map((ev) => (
              <li key={ev.id}>
                <strong>{ev.documentName}</strong> ({ev.leverLabel}) — {ev.formatHint}. Unggah ke:{' '}
                {ev.uploadDestination}.
              </li>
            ))}
          </ul>
        </div>

        {/* Dialog Kinerja */}
        <div className="print-break-inside-avoid grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3 text-[11px]">
          <div className="border border-slate-200 rounded p-2.5 space-y-1">
            <div className="font-bold text-[#0F2744]">Dialog Ekspektasi Awal Periode</div>
            {eKinerjaPlan.dialogKinerjaPrompts.awalPeriode.map((p, i) => (
              <div key={p.id}>
                {i + 1}. <strong>{p.topic}:</strong> {p.talkingPoint}
              </div>
            ))}
          </div>
          <div className="border border-slate-200 rounded p-2.5 space-y-1">
            <div className="font-bold text-[#0F2744]">Dialog Evaluasi Periodik</div>
            {eKinerjaPlan.dialogKinerjaPrompts.evaluasiPeriodik.map((p, i) => (
              <div key={p.id}>
                {i + 1}. <strong>{p.topic}:</strong> {p.talkingPoint}
              </div>
            ))}
          </div>
        </div>

        {/* Sub-Bagian Lampiran Operasional e-Kinerja (Workspace Siklus Pra — Saat — Pasca) */}
        {eKinerjaWorkspace &&
          (() => {
            const evidenceSummary = summarizeValidEvidenceForCutoff(
              eKinerjaWorkspace.evidenceIndex,
            );
            const auditedRhkCount = eKinerjaWorkspace.rhkList.filter(
              (r) => auditRhkDraft(r).auditPassed,
            ).length;
            const deviationRows = eKinerjaWorkspace.rhkList.map((rhk) => {
              const evForRhk = summarizeValidEvidenceForCutoff(
                eKinerjaWorkspace.evidenceIndex,
                rhk.rhkCode,
              );
              const postEval = eKinerjaWorkspace.postEvaluations.find(
                (pe) => pe.rhkCode.trim().toUpperCase() === rhk.rhkCode.trim().toUpperCase(),
              );
              const realizedVal =
                postEval !== undefined ? postEval.realizedValueAtCutoff : evForRhk.validCount;
              const dev = calculateRealizationDeviation({
                targetValue: rhk.targetValue,
                realizedValueAtCutoff: realizedVal,
                unitMeasure: rhk.unitMeasure,
              });
              return { rhk, postEval, dev, validCount: evForRhk.validCount };
            });

            return (
              <div className="space-y-3 pt-2 border-t border-slate-300">
                {/* 5A. Ringkasan Indeks Bukti Dukung */}
                <div className="print-break-inside-avoid space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-xs font-bold text-[#0F2744]">
                      5A. Ringkasan Indeks Bukti Dukung (Aturan Tutup Data / Cutoff)
                    </h3>
                    <span className="text-[10px] font-mono tabular-nums text-slate-600">
                      Periode: {eKinerjaWorkspace.period.periodName} ({eKinerjaWorkspace.period.year}
                      ) · Cutoff: {eKinerjaWorkspace.period.cutoffDate} · RHK Lulus Audit:{' '}
                      {auditedRhkCount}/{eKinerjaWorkspace.rhkList.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-2 text-[10px] font-mono tabular-nums">
                    <div className="border border-slate-200 rounded px-2.5 py-1.5">
                      <div className="text-slate-500">Bukti Sah Cutoff</div>
                      <div className="font-bold text-emerald-700 text-xs">
                        {evidenceSummary.validCount} berkas
                      </div>
                    </div>
                    <div className="border border-slate-200 rounded px-2.5 py-1.5">
                      <div className="text-slate-500">Draf / Revisi Diabaikan</div>
                      <div className="font-bold text-[#0F2744] text-xs">
                        {evidenceSummary.excludedDraftOrRevisionItems.length} berkas
                      </div>
                    </div>
                    <div className="border border-slate-200 rounded px-2.5 py-1.5">
                      <div className="text-slate-500">Duplikasi Dicegah</div>
                      <div className="font-bold text-[#0F2744] text-xs">
                        {evidenceSummary.duplicateExcludedItems.length} berkas
                      </div>
                    </div>
                    <div className="border border-slate-200 rounded px-2.5 py-1.5">
                      <div className="text-slate-500">Susulan Pasca-Cutoff</div>
                      <div className="font-bold text-[#8A6411] text-xs">
                        {evidenceSummary.postCutoffItems.length} berkas
                      </div>
                    </div>
                  </div>

                  {eKinerjaWorkspace.evidenceIndex.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-[10px] border-collapse border border-slate-300 min-w-[520px]">
                        <thead>
                          <tr className="bg-slate-100 text-left">
                            <th className="border border-slate-300 px-2 py-1">Kode</th>
                            <th className="border border-slate-300 px-2 py-1">RHK</th>
                            <th className="border border-slate-300 px-2 py-1">
                              Nama Berkas Terstandar
                            </th>
                            <th className="border border-slate-300 px-2 py-1">Status</th>
                            <th className="border border-slate-300 px-2 py-1">Uji Tautan</th>
                            <th className="border border-slate-300 px-2 py-1">Hitung Cutoff</th>
                          </tr>
                        </thead>
                        <tbody>
                          {eKinerjaWorkspace.evidenceIndex.map((ev) => {
                            const isCountedValid = evidenceSummary.validCodes.includes(
                              ev.evidenceCode,
                            );
                            return (
                              <tr key={`${ev.evidenceCode}-${ev.version}`}>
                                <td className="border border-slate-300 px-2 py-1 font-mono font-semibold text-[#0F2744]">
                                  {ev.evidenceCode}
                                </td>
                                <td className="border border-slate-300 px-2 py-1 font-mono">
                                  {ev.rhkCode}
                                </td>
                                <td className="border border-slate-300 px-2 py-1 font-mono break-all">
                                  {ev.standardizedFileName} ({ev.version})
                                </td>
                                <td className="border border-slate-300 px-2 py-1 capitalize">
                                  {ev.status.replace('_', ' ')}
                                </td>
                                <td className="border border-slate-300 px-2 py-1">
                                  {ev.linkTestedByReviewer ? 'Lolos' : 'Belum diuji'}
                                </td>
                                <td className="border border-slate-300 px-2 py-1 font-semibold">
                                  {isCountedValid
                                    ? 'Sah (Dihitung)'
                                    : ev.postCutoffNote
                                      ? 'Pasca-Cutoff'
                                      : 'Tidak Dihitung'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* 5B. Rekap Realisasi & Deviasi Periode */}
                <div className="print-break-inside-avoid space-y-1.5">
                  <h3 className="text-xs font-bold text-[#0F2744]">
                    5B. Rekap Realisasi &amp; Deviasi Periode ({eKinerjaWorkspace.period.periodName})
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-[10px] border-collapse border border-slate-300 min-w-[520px]">
                      <thead>
                        <tr className="bg-slate-100 text-left">
                          <th className="border border-slate-300 px-2 py-1">RHK &amp; Keluaran</th>
                          <th className="border border-slate-300 px-2 py-1 text-right">Target</th>
                          <th className="border border-slate-300 px-2 py-1 text-right">
                            Realisasi Cutoff
                          </th>
                          <th className="border border-slate-300 px-2 py-1 text-right">Rasio</th>
                          <th className="border border-slate-300 px-2 py-1 text-right">Deviasi</th>
                          <th className="border border-slate-300 px-2 py-1">
                            Predikat &amp; Keberatan
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {deviationRows.map(({ rhk, postEval, dev }) => (
                          <tr key={rhk.rhkCode}>
                            <td className="border border-slate-300 px-2 py-1">
                              <strong className="font-mono text-[#0F2744]">{rhk.rhkCode}</strong> —{' '}
                              {rhk.outcomeStatement}
                            </td>
                            <td className="border border-slate-300 px-2 py-1 text-right font-mono tabular-nums whitespace-nowrap">
                              {rhk.targetValue} {rhk.unitMeasure}
                            </td>
                            <td className="border border-slate-300 px-2 py-1 text-right font-mono tabular-nums whitespace-nowrap">
                              {dev.realizedValueAtCutoff} {rhk.unitMeasure}
                            </td>
                            <td className="border border-slate-300 px-2 py-1 text-right font-mono tabular-nums font-semibold text-[#0F2744]">
                              {dev.formattedRatio}
                            </td>
                            <td className="border border-slate-300 px-2 py-1 text-right font-mono tabular-nums">
                              {dev.formattedDeviation}
                            </td>
                            <td className="border border-slate-300 px-2 py-1">
                              <strong>{postEval?.officialPredicate || 'Baik'}</strong>
                              {postEval?.objectionFiledPerBkn2_2026
                                ? ' · Keberatan Pasal 12 PerBKN 2/2026 diajukan'
                                : ''}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 5C. Rencana Tindak Lanjut & Kalibrasi IDP */}
                <div className="print-break-inside-avoid space-y-1.5">
                  <h3 className="text-xs font-bold text-[#0F2744]">
                    5C. Rencana Tindak Lanjut, Kalibrasi IDP &amp; Sinkronisasi MyASN / SIASN
                  </h3>
                  <div className="space-y-1.5 text-[10px]">
                    {eKinerjaWorkspace.postEvaluations.map((ev) => (
                      <div
                        key={ev.rhkCode}
                        className="border border-slate-200 rounded p-2 space-y-1"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-bold text-[#0F2744]">
                            [{ev.rhkCode}] Tindak Lanjut &amp; Kalibrasi IDP
                          </span>
                          <span className="font-mono tabular-nums text-slate-600">
                            PIC: {ev.correctiveOwner || '-'} · Tenggat:{' '}
                            {ev.correctiveDeadline || '-'}
                          </span>
                        </div>
                        <p className="text-slate-700">
                          {ev.correctiveAction ||
                            'Belum ada catatan rencana tindak lanjut perbaikan.'}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 text-slate-600 font-mono tabular-nums pt-0.5 border-t border-slate-100">
                          <span>MyASN / SIASN: {ev.myAsnSynced ? '[✓] Sinkron' : '[ ] Belum'}</span>
                          <span>
                            Konversi AK JF: {ev.jfCreditConverted ? '[✓] Selesai' : '[ ] Belum'}
                          </span>
                          <span>
                            Verifikasi TPP: {ev.tppVerified ? '[✓] Terverifikasi' : '[ ] Belum'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}
      </div>

      {/* Official Disclaimer */}
      <div className="border-t border-slate-300 pt-2.5 text-[10px] text-slate-500 leading-relaxed">
        Catatan: Dokumen ini merupakan hasil simulasi edukatif mandiri berbasis Kepka BKN No. 411
        Tahun 2025, PermenPANRB No. 3 Tahun 2020, dan PermenPANRB No. 20 Tahun 2025. Penetapan resmi
        posisi kotak talenta dan Kelompok Rencana Suksesi (termasuk penilaian kompetensi teknis oleh
        Komite Talenta) tetap mengacu pada SIMATA BKN &amp; PPK instansi masing-masing.
      </div>
    </div>
  );
};
