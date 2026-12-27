import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Compass,
  Cpu,
  ShieldAlert,
  Target,
} from 'lucide-react';
import {
  RIASEC_META,
  computeSimataV221Evaluation,
  normalizeDigitalLiteracyScore,
  type MappingMode,
  type RiasecKey,
  type SimataWeightConfig,
  type SupplementalProfile,
} from '../lib/talentAnalyticsV221';
import { type AsnSimulationInput } from '../lib/simataEngine';

interface TalentV221ModulesPanelProps {
  input: AsnSimulationInput;
  supplemental: SupplementalProfile;
  weights: SimataWeightConfig;
  onChangeSupplemental: (next: SupplementalProfile) => void;
}

const RIASEC_KEYS: RiasecKey[] = ['R', 'I', 'A', 'S', 'E', 'C'];

function buildRadarPoints(values: number[], radius: number, cx: number, cy: number): string {
  return values
    .map((val, idx) => {
      const angle = (Math.PI * 2 * idx) / values.length - Math.PI / 2;
      const r = (Math.max(0, Math.min(100, val)) / 100) * radius;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export const TalentV221ModulesPanel: React.FC<TalentV221ModulesPanelProps> = ({
  input,
  supplemental,
  weights,
  onChangeSupplemental,
}) => {
  const evaluated = useMemo(
    () =>
      computeSimataV221Evaluation({
        input,
        supplemental,
        weights,
      }),
    [input, supplemental, weights],
  );

  // Compare Nilai Dasar vs Pemetaan Spesifik (Tidak Sesuai) live impact
  const baselineCompare = useMemo(
    () =>
      computeSimataV221Evaluation({
        input,
        supplemental: { ...supplemental, mappingMode: 'NILAI_DASAR', rumpunSesuai: true },
        weights,
      }),
    [input, supplemental, weights],
  );

  const setMode = (mode: MappingMode) => {
    onChangeSupplemental({
      ...supplemental,
      mappingMode: mode,
      jabatanTarget:
        mode === 'NILAI_DASAR'
          ? 'Umum (Baseline)'
          : supplemental.jabatanTarget === 'Umum (Baseline)'
            ? 'Arsiparis Ahli Muda'
            : supplemental.jabatanTarget,
    });
  };

  const { validityAudit, anomalyAndStrategy, digitalSummary, riasecSummary, jsonOutput } = evaluated;
  const deltaXFromBaseline = Number(
    (
      jsonOutput.perhitungan_skor.sumbu_x_potensi_kompetensi.total_skor_sumbu_x -
      baselineCompare.jsonOutput.perhitungan_skor.sumbu_x_potensi_kompetensi.total_skor_sumbu_x
    ).toFixed(2),
  );
  const boxShiftedByMode =
    jsonOutput.hasil_matriks.posisi_box !== baselineCompare.jsonOutput.hasil_matriks.posisi_box;

  const radarValues = RIASEC_KEYS.map((k) => supplemental.riasec[k]);
  const radarPolygon = buildRadarPoints(radarValues, 68, 95, 95);

  return (
    <section
      aria-label="Modul Pemetaan SIMATA v2.2.1"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-medium text-[#8A6411]">
            Modul Spesifik SIMATA BKN · Lentera SIMATA v2.2.1
          </p>
          <h2 className="text-lg font-bold text-[#0F2744] mt-0.5">
            Mode Pemetaan, Validasi 5 Tahun, Strategi Suksesi &amp; Profiling Suplemen
          </h2>
        </div>
        <div className="text-xs text-slate-500 font-mono tabular-nums">
          Sumbu Y {jsonOutput.perhitungan_skor.sumbu_y_kinerja.total_skor_sumbu_y} · Sumbu X{' '}
          {jsonOutput.perhitungan_skor.sumbu_x_potensi_kompetensi.total_skor_sumbu_x} · Boks{' '}
          {jsonOutput.hasil_matriks.posisi_box}
        </div>
      </div>

      {/* MODUL 5: ALERT ANOMALI SIASN & STRATEGI SUKSESI */}
      <div className="space-y-3">
        {anomalyAndStrategy.isSeniorBox1Anomaly && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-2.5"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-red-900">
                  {anomalyAndStrategy.anomalyTitle}
                </h3>
                <p className="text-xs text-red-800 leading-relaxed">
                  {anomalyAndStrategy.anomalyMessage}
                </p>
              </div>
            </div>
            <ul className="pl-7 list-disc text-xs text-red-900 space-y-1">
              {anomalyAndStrategy.anomalyChecklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        <div
          className={`rounded-lg border p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
            anomalyAndStrategy.strategyType === 'RETENSI_TALENTA'
              ? 'bg-[#FDFBF4] border-[#DFC684]'
              : anomalyAndStrategy.strategyType === 'PENGEMBANGAN_TALENTA'
                ? 'bg-[#F3F7FB] border-[#CBD9EB]'
                : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#8A6411]">
              {anomalyAndStrategy.inTalentPool ? (
                <Award className="w-4 h-4 text-[#B4861C] shrink-0" />
              ) : (
                <Target className="w-4 h-4 text-[#0F2744] shrink-0" />
              )}
              <span>{anomalyAndStrategy.strategyBadge}</span>
            </div>
            <h3 className="text-sm font-bold text-[#0F2744]">
              {anomalyAndStrategy.strategyTitle}
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed max-w-3xl">
              {anomalyAndStrategy.strategySummary}
            </p>
          </div>
          <div className="shrink-0 text-xs font-mono tabular-nums text-[#0F2744] border-t md:border-t-0 md:border-l border-slate-200 pt-2 md:pt-0 md:pl-4">
            <div className="text-slate-500">Status Talent Pool</div>
            <div className="font-bold mt-0.5">
              {anomalyAndStrategy.inTalentPool ? 'Masuk Suksesi (Boks 7–9)' : 'Di Luar Talent Pool'}
            </div>
          </div>
        </div>
      </div>

      {/* MODUL 1 & MODUL 3: TOGGLE MODE PEMETAAN + VALIDASI MASA BERLAKU 5 TAHUN */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
        {/* Modul 1: Toggle Mode Pemetaan */}
        <div className="space-y-3.5">
          <div>
            <h3 className="text-sm font-bold text-[#0F2744]">
              1. Toggle Mode Pemetaan (Nilai Dasar vs Pemetaan Spesifik)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Mode Nilai Dasar menetapkan Kesesuaian Bidang Ilmu = 100 (Rekomendasi Utama BKN).
              Mode Pemetaan Spesifik mengaktifkan filter rumpun jabatan target (100 / 50).
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Mode Pemetaan Talenta"
            className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200"
          >
            <button
              type="button"
              role="tab"
              aria-selected={supplemental.mappingMode === 'NILAI_DASAR'}
              onClick={() => setMode('NILAI_DASAR')}
              className={`px-3 py-2 min-h-[40px] text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap truncate ${
                supplemental.mappingMode === 'NILAI_DASAR'
                  ? 'bg-[#0F2744] text-white'
                  : 'text-slate-700 hover:text-[#0F2744]'
              }`}
            >
              Nilai Dasar (Baseline 100)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={supplemental.mappingMode === 'PEMETAAN_SPESIFIK'}
              onClick={() => setMode('PEMETAAN_SPESIFIK')}
              className={`px-3 py-2 min-h-[40px] text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap truncate ${
                supplemental.mappingMode === 'PEMETAAN_SPESIFIK'
                  ? 'bg-[#0F2744] text-white'
                  : 'text-slate-700 hover:text-[#0F2744]'
              }`}
            >
              Pemetaan Spesifik
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="v221-nip" className="block text-xs font-semibold text-[#0F2744] mb-1">
                NIP Pegawai (Opsional)
              </label>
              <input
                id="v221-nip"
                type="text"
                maxLength={30}
                value={supplemental.nip}
                onChange={(e) =>
                  onChangeSupplemental({ ...supplemental, nip: e.target.value })
                }
                placeholder="Contoh: 198801012015011001"
                className="w-full px-3 py-2 min-h-[40px] text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
              />
            </div>

            <div>
              <label
                htmlFor="v221-jabatan-target"
                className="block text-xs font-semibold text-[#0F2744] mb-1"
              >
                Jabatan Target
              </label>
              <input
                id="v221-jabatan-target"
                type="text"
                maxLength={100}
                disabled={supplemental.mappingMode === 'NILAI_DASAR'}
                value={
                  supplemental.mappingMode === 'NILAI_DASAR'
                    ? 'Umum (Baseline)'
                    : supplemental.jabatanTarget
                }
                onChange={(e) =>
                  onChangeSupplemental({ ...supplemental, jabatanTarget: e.target.value })
                }
                placeholder="Contoh: Arsiparis Ahli Muda"
                className="w-full px-3 py-2 min-h-[40px] text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744] disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
          </div>

          {supplemental.mappingMode === 'PEMETAAN_SPESIFIK' && (
            <div className="space-y-2 pt-1">
              <div className="text-xs font-semibold text-[#0F2744]">
                Filter Kesesuaian Rumpun Ilmu terhadap Jabatan Target
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChangeSupplemental({ ...supplemental, rumpunSesuai: true })
                  }
                  className={`px-3 py-2 min-h-[40px] text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    supplemental.rumpunSesuai
                      ? 'bg-[#F3F7FB] border-[#0F2744] text-[#0F2744]'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Sesuai Rumpun (Skor 100)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeSupplemental({ ...supplemental, rumpunSesuai: false })
                  }
                  className={`px-3 py-2 min-h-[40px] text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    !supplemental.rumpunSesuai
                      ? 'bg-amber-50 border-amber-500 text-amber-900'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Tidak Sesuai Rumpun (Skor 50)
                </button>
              </div>
              <p className="text-xs text-slate-600 font-mono tabular-nums">
                Dampak terhadap Nilai Dasar: Sumbu X{' '}
                {deltaXFromBaseline === 0
                  ? 'tetap (0 poin)'
                  : `${deltaXFromBaseline} poin (${
                      boxShiftedByMode
                        ? `bergeser dari Boks ${baselineCompare.jsonOutput.hasil_matriks.posisi_box} ke Boks ${jsonOutput.hasil_matriks.posisi_box}`
                        : `tetap di Boks ${jsonOutput.hasil_matriks.posisi_box}`
                    })`}
                .
              </p>
            </div>
          )}
        </div>

        {/* Modul 3: Validasi Masa Berlaku 5 Tahun + Kegiatan Diklat 3 Tahun */}
        <div className="space-y-3.5">
          <div>
            <h3 className="text-sm font-bold text-[#0F2744]">
              2. Validasi Masa Berlaku (5 Tahun Aktif) &amp; Target Diklat 3 Tahun
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Penghargaan dan Hukuman Disiplin PP 94/2021 hanya aktif maksimal 5 tahun dari tahun
              evaluasi. Diklat 3 tahun terakhir dapat dihitung dari jumlah kegiatan (target 9).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="v221-eval-year"
                className="block text-xs font-semibold text-[#0F2744] mb-1"
              >
                Tahun Pemadanan SIASN
              </label>
              <input
                id="v221-eval-year"
                type="number"
                min={2024}
                max={2035}
                value={supplemental.validity.evaluationYear}
                onChange={(e) =>
                  onChangeSupplemental({
                    ...supplemental,
                    validity: {
                      ...supplemental.validity,
                      evaluationYear: Number(e.target.value) || 2026,
                    },
                  })
                }
                className="w-full px-3 py-2 min-h-[40px] text-xs font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
              />
            </div>

            <div>
              <label
                htmlFor="v221-award-year"
                className="block text-xs font-semibold text-[#0F2744] mb-1"
              >
                Tahun Penghargaan
              </label>
              <input
                id="v221-award-year"
                type="number"
                min={2000}
                max={2035}
                placeholder="Mis. 2024"
                value={supplemental.validity.penghargaanYear ?? ''}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  onChangeSupplemental({
                    ...supplemental,
                    validity: {
                      ...supplemental.validity,
                      penghargaanYear: val ? Number(val) : null,
                    },
                  });
                }}
                className="w-full px-3 py-2 min-h-[40px] text-xs font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
              />
            </div>

            <div>
              <label
                htmlFor="v221-disiplin-year"
                className="block text-xs font-semibold text-[#0F2744] mb-1"
              >
                Tahun Hukdis (Bila Ada)
              </label>
              <input
                id="v221-disiplin-year"
                type="number"
                min={2000}
                max={2035}
                placeholder="Kosongkan bila bersih"
                value={supplemental.validity.disiplinYear ?? ''}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  onChangeSupplemental({
                    ...supplemental,
                    validity: {
                      ...supplemental.validity,
                      disiplinYear: val ? Number(val) : null,
                    },
                  });
                }}
                className="w-full px-3 py-2 min-h-[40px] text-xs font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
              />
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-start gap-2 text-slate-700">
              {validityAudit.penghargaan.status === 'expired' ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <span>
                <strong>Penghargaan:</strong> {validityAudit.penghargaan.message}
              </span>
            </div>
            <div className="flex items-start gap-2 text-slate-700">
              {validityAudit.disiplin.status === 'expired' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : input.snapshot.disiplinStatus !== 'bersih' ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <span>
                <strong>Disiplin:</strong> {validityAudit.disiplin.message}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <label htmlFor="v221-diklat-count" className="font-semibold text-[#0F2744]">
              Jumlah Kegiatan Diklat 3 Tahun Terakhir (Opsional, target 9 kegiatan = 100):
            </label>
            <div className="flex items-center gap-2">
              <input
                id="v221-diklat-count"
                type="number"
                min={0}
                max={20}
                placeholder="Pakai JP"
                value={supplemental.diklatKegiatan3Tahun ?? ''}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  onChangeSupplemental({
                    ...supplemental,
                    diklatKegiatan3Tahun: val === '' ? null : Math.max(0, Math.min(20, Number(val))),
                  });
                }}
                className="w-24 px-2.5 py-1.5 min-h-[36px] text-xs font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
              />
              {supplemental.diklatKegiatan3Tahun !== null && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeSupplemental({ ...supplemental, diklatKegiatan3Tahun: null })
                  }
                  className="text-xs text-slate-500 hover:text-[#0F2744] underline cursor-pointer"
                >
                  Kembali ke JP
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MODUL 4: PROFILING SUPLEMEN — LITERASI DIGITAL (4 PILAR) & HOLLAND (RIASEC) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-5 border-t border-slate-200">
        {/* 4 Pilar Literasi Digital (Skala 1-5 sesuai PRD F-04) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0F2744] flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-[#B4861C]" />
              <span>3. Profiling Suplemen · Literasi Digital (4 Pilar · Skala 1–5)</span>
            </h3>
            <span className="text-xs font-mono tabular-nums font-semibold text-[#0F2744]">
              Indeks {digitalSummary.average.toFixed(2)} / 5.0 · {digitalSummary.tier}
            </span>
          </div>

          <div className="space-y-2.5">
            {(
              [
                { key: 'digitalSkill', label: 'Digital Skill (Kecakapan Digital)' },
                { key: 'digitalCulture', label: 'Digital Culture (Budaya Digital)' },
                { key: 'digitalEthics', label: 'Digital Ethic (Etika Digital)' },
                { key: 'digitalSafety', label: 'Digital Safety (Keamanan Digital)' },
              ] as const
            ).map((pillar) => {
              const val = normalizeDigitalLiteracyScore(supplemental.digitalLiteracy[pillar.key]);
              return (
                <div key={pillar.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor={`dig-${pillar.key}`} className="text-slate-700 font-medium">
                      {pillar.label}
                    </label>
                    <span className="font-mono tabular-nums font-semibold text-[#0F2744]">
                      {val.toFixed(1)} / 5.0
                    </span>
                  </div>
                  <input
                    id={`dig-${pillar.key}`}
                    type="range"
                    min={1}
                    max={5}
                    step={0.1}
                    value={val}
                    onChange={(e) =>
                      onChangeSupplemental({
                        ...supplemental,
                        digitalLiteracy: {
                          ...supplemental.digitalLiteracy,
                          [pillar.key]: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full accent-[#0F2744] cursor-pointer"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Preferensi Karir Holland (RIASEC) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0F2744] flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-[#B4861C]" />
              <span>Preferensi Karir Holland (RIASEC)</span>
            </h3>
            <span className="text-xs font-mono tabular-nums font-bold text-[#8A6411]">
              Kode Dominan: {riasecSummary.topCode}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            {/* Compact inline SVG Hexagonal Radar */}
            <div className="sm:col-span-5 flex justify-center">
              <svg
                viewBox="0 0 190 190"
                className="w-44 h-44"
                role="img"
                aria-label={`Diagram radar preferensi karir Holland RIASEC kode ${riasecSummary.topCode}`}
              >
                {[25, 50, 75, 100].map((ring) => (
                  <polygon
                    key={ring}
                    points={buildRadarPoints([ring, ring, ring, ring, ring, ring], 68, 95, 95)}
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />
                ))}
                {RIASEC_KEYS.map((key, idx) => {
                  const angle = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
                  const lx = 95 + 82 * Math.cos(angle);
                  const ly = 95 + 82 * Math.sin(angle);
                  const ex = 95 + 68 * Math.cos(angle);
                  const ey = 95 + 68 * Math.sin(angle);
                  return (
                    <g key={key}>
                      <line x1="95" y1="95" x2={ex} y2={ey} stroke="#CBD5E1" strokeWidth="1" />
                      <text
                        x={lx}
                        y={ly + 4}
                        textAnchor="middle"
                        className="fill-[#0F2744] text-[11px] font-bold font-mono"
                      >
                        {key}
                      </text>
                    </g>
                  );
                })}
                <polygon
                  points={radarPolygon}
                  fill="rgba(15, 39, 68, 0.18)"
                  stroke="#0F2744"
                  strokeWidth="2"
                />
              </svg>
            </div>

            <div className="sm:col-span-7 grid grid-cols-2 gap-x-3 gap-y-2">
              {RIASEC_KEYS.map((key) => (
                <div key={key} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <label htmlFor={`riasec-${key}`} className="font-semibold text-[#0F2744]">
                      {key} · {RIASEC_META[key].name}
                    </label>
                    <span className="font-mono tabular-nums text-slate-600">
                      {supplemental.riasec[key]}
                    </span>
                  </div>
                  <input
                    id={`riasec-${key}`}
                    type="range"
                    min={0}
                    max={100}
                    value={supplemental.riasec[key]}
                    onChange={(e) =>
                      onChangeSupplemental({
                        ...supplemental,
                        riasec: {
                          ...supplemental.riasec,
                          [key]: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full accent-[#B4861C] cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            <strong>Arah Kecenderungan Utama ({riasecSummary.ranked[0]?.labelId}):</strong>{' '}
            {riasecSummary.ranked[0]?.careerHint}
          </p>
        </div>
      </div>
    </section>
  );
};
