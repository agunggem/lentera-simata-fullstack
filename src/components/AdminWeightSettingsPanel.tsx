import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, Save, SlidersHorizontal } from 'lucide-react';
import {
  DEFAULT_SIMATA_WEIGHTS,
  validateWeightConfig,
  type SimataWeightConfig,
} from '../lib/talentAnalyticsV221';

interface AdminWeightSettingsPanelProps {
  currentWeights: SimataWeightConfig;
  updatedByEmail: string | null;
  updatedAtMs: number | null;
  onSaveWeights: (next: SimataWeightConfig) => Promise<void>;
}

interface WeightFieldMeta {
  key: keyof SimataWeightConfig;
  label: string;
  defaultVal: number;
  colorClass: string;
}

const SUMBU_Y_FIELDS: WeightFieldMeta[] = [
  { key: 'yKinerjaUtama', label: 'Kinerja Utama (SKP)', defaultVal: 60, colorClass: 'bg-[#0F2744]' },
  { key: 'yPenghargaan', label: 'Penghargaan / Inovasi', defaultVal: 15, colorClass: 'bg-[#B4861C]' },
  { key: 'yPenugasanTim', label: 'Penugasan Tim Strategis', defaultVal: 15, colorClass: 'bg-[#1F4A7D]' },
  { key: 'yUmpanBalik360', label: 'Umpan Balik 360° BerAKHLAK', defaultVal: 10, colorClass: 'bg-slate-500' },
];

const SUMBU_X_FIELDS: WeightFieldMeta[] = [
  { key: 'xKompetensiAsesmen', label: 'Kompetensi / Job Match SKJ', defaultVal: 20, colorClass: 'bg-[#0F2744]' },
  { key: 'xPengembanganDiklat', label: 'Diklat (3 Thn / JP)', defaultVal: 10, colorClass: 'bg-[#1F4A7D]' },
  { key: 'xPengalamanJabatan', label: 'Pengalaman Jabatan', defaultVal: 10, colorClass: 'bg-sky-700' },
  { key: 'xPotensiCact', label: 'Potensi ProASN / CACT', defaultVal: 25, colorClass: 'bg-[#B4861C]' },
  { key: 'xPendidikanFormal', label: 'Pendidikan Formal', defaultVal: 10, colorClass: 'bg-emerald-700' },
  { key: 'xKesesuaianBidang', label: 'Kesesuaian Bidang Ilmu', defaultVal: 10, colorClass: 'bg-teal-600' },
  { key: 'xIntegritasDisiplin', label: 'Integritas & Moralitas', defaultVal: 15, colorClass: 'bg-slate-600' },
];

export const AdminWeightSettingsPanel: React.FC<AdminWeightSettingsPanelProps> = ({
  currentWeights,
  updatedByEmail,
  updatedAtMs,
  onSaveWeights,
}) => {
  const [draft, setDraft] = useState<SimataWeightConfig>(currentWeights);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null,
  );

  useEffect(() => {
    setDraft(currentWeights);
  }, [currentWeights]);

  const validation = useMemo(() => validateWeightConfig(draft), [draft]);

  const updateField = (key: keyof SimataWeightConfig, raw: number) => {
    const val = Number.isFinite(raw) ? Math.max(0, Math.min(100, Math.round(raw))) : 0;
    setStatusMsg(null);
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const handleResetBknDefault = () => {
    setStatusMsg(null);
    setDraft({ ...DEFAULT_SIMATA_WEIGHTS });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.isValid) return;
    setIsSaving(true);
    setStatusMsg(null);
    try {
      await onSaveWeights(draft);
      setStatusMsg({
        tone: 'success',
        text: 'Konfigurasi bobot visual berhasil disimpan dan diterapkan ke seluruh simulasi.',
      });
    } catch (err) {
      setStatusMsg({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi bobot.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-semibold text-[#8A6411]">
            Setting Visual Administrator · Lentera SIMATA v2.2.1
          </p>
          <h2 className="text-lg font-bold text-[#0F2744] mt-0.5 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#B4861C]" />
            <span>Kustomisasi Bobot Komponen Sumbu Y &amp; Sumbu X</span>
          </h2>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl">
            Administrator dapat menyesuaikan bobot komponen pengukuran untuk kebutuhan simulasi
            instansi. Total bobot pada masing-masing sumbu WAJIB tepat 100% (divalidasi di aplikasi
            dan server backend).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetBknDefault}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium text-[#0F2744] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Standar BKN</span>
          </button>
          <button
            type="submit"
            disabled={!validation.isValid || isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5 text-[#EFE0B8]" />
            <span>{isSaving ? 'Menyimpan...' : 'Simpan Bobot'}</span>
          </button>
        </div>
      </div>

      {/* Live Sum Invariant Banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          className={`rounded-lg border p-3.5 flex items-center justify-between ${
            validation.validY
              ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold">
            {validation.validY ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-700" />
            )}
            <span>Total Bobot Sumbu Y (Kinerja)</span>
          </div>
          <span className="font-mono tabular-nums text-sm font-bold">{validation.sumY}% / 100%</span>
        </div>

        <div
          className={`rounded-lg border p-3.5 flex items-center justify-between ${
            validation.validX
              ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold">
            {validation.validX ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-700" />
            )}
            <span>Total Bobot Sumbu X (Potensi &amp; Kompetensi)</span>
          </div>
          <span className="font-mono tabular-nums text-sm font-bold">{validation.sumX}% / 100%</span>
        </div>
      </div>

      {/* Two-Column Weight Editors with Visual Stacked Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sumbu Y */}
        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-bold text-[#0F2744]">Komponen Sumbu Y — Kinerja</h3>
            <div
              className="mt-2 h-3 w-full rounded-full overflow-hidden bg-slate-100 flex"
              aria-hidden="true"
            >
              {SUMBU_Y_FIELDS.map((f) => (
                <div
                  key={f.key}
                  style={{ width: `${Math.min(100, draft[f.key])}%` }}
                  className={`${f.colorClass} h-full transition-all duration-150`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {SUMBU_Y_FIELDS.map((field) => (
              <div key={field.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor={`weight-${field.key}`} className="font-medium text-slate-800">
                    {field.label}{' '}
                    <span className="text-slate-400 font-mono">(BKN: {field.defaultVal}%)</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id={`weight-${field.key}`}
                      type="number"
                      min={0}
                      max={100}
                      value={draft[field.key]}
                      onChange={(e) => updateField(field.key, Number(e.target.value))}
                      className="w-16 px-2 py-1 text-right text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                    <span className="text-xs font-mono text-slate-500">%</span>
                  </div>
                </div>
                <input
                  type="range"
                  aria-label={`Slider ${field.label}`}
                  min={0}
                  max={100}
                  value={draft[field.key]}
                  onChange={(e) => updateField(field.key, Number(e.target.value))}
                  className="w-full accent-[#0F2744] cursor-pointer"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Sumbu X */}
        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-bold text-[#0F2744]">
              Komponen Sumbu X — Potensi &amp; Kompetensi
            </h3>
            <div
              className="mt-2 h-3 w-full rounded-full overflow-hidden bg-slate-100 flex"
              aria-hidden="true"
            >
              {SUMBU_X_FIELDS.map((f) => (
                <div
                  key={f.key}
                  style={{ width: `${Math.min(100, draft[f.key])}%` }}
                  className={`${f.colorClass} h-full transition-all duration-150`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {SUMBU_X_FIELDS.map((field) => (
              <div key={field.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor={`weight-${field.key}`} className="font-medium text-slate-800">
                    {field.label}{' '}
                    <span className="text-slate-400 font-mono">(BKN: {field.defaultVal}%)</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id={`weight-${field.key}`}
                      type="number"
                      min={0}
                      max={100}
                      value={draft[field.key]}
                      onChange={(e) => updateField(field.key, Number(e.target.value))}
                      className="w-16 px-2 py-1 text-right text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                    <span className="text-xs font-mono text-slate-500">%</span>
                  </div>
                </div>
                <input
                  type="range"
                  aria-label={`Slider ${field.label}`}
                  min={0}
                  max={100}
                  value={draft[field.key]}
                  onChange={(e) => updateField(field.key, Number(e.target.value))}
                  className="w-full accent-[#B4861C] cursor-pointer"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {!validation.isValid && (
        <div
          role="alert"
          className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-4 py-3 space-y-1"
        >
          {validation.errors.map((err) => (
            <div key={err}>{err}</div>
          ))}
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          className={`text-xs rounded-lg border px-4 py-3 ${
            statusMsg.tone === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {updatedByEmail && updatedAtMs && (
        <div className="text-xs text-slate-500 border-t border-slate-100 pt-3">
          Terakhir diperbarui oleh <span className="font-mono text-[#0F2744]">{updatedByEmail}</span>{' '}
          pada{' '}
          {new Intl.DateTimeFormat('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }).format(new Date(updatedAtMs))}
          .
        </div>
      )}
    </form>
  );
};
