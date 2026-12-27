import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  Check,
  Copy,
  Download,
  FlaskConical,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  V221_TEST_CASES,
  computeSimataV221Evaluation,
  type SimataV221JsonOutput,
  type SimataWeightConfig,
  type SupplementalProfile,
  type V221TestCasePreset,
} from '../lib/talentAnalyticsV221';
import { type AsnSimulationInput } from '../lib/simataEngine';

interface TalentAnalystAssistantPanelProps {
  input: AsnSimulationInput;
  supplemental: SupplementalProfile;
  weights: SimataWeightConfig;
  onApplyTestCase: (tc: V221TestCasePreset) => void;
  onCopiedToast: (msg: string) => void;
}

interface AssistantResponsePayload {
  jawaban_ringkas: string;
  di_luar_sumber: boolean;
  jsonOutput: SimataV221JsonOutput;
}

const SUGGESTED_QUESTIONS = [
  'Apa perbedaan hasil Mode Nilai Dasar dengan Mode Pemetaan Spesifik jika bidang ilmu tidak serumpun?',
  'Bagaimana jika predikat SKP naik dari Baik menjadi Sangat Baik? Uraikan fakta sumber dan implikasi boksnya.',
  'Apa perbedaan strategi tindak lanjut antara Boks 9 dengan Boks 7 & 8?',
  'Bagaimana aturan besaran tunjangan perumahan ASN berdasarkan regulasi kementerian?',
];

export const TalentAnalystAssistantPanel: React.FC<TalentAnalystAssistantPanelProps> = ({
  input,
  supplemental,
  weights,
  onApplyTestCase,
  onCopiedToast,
}) => {
  const [question, setQuestion] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AssistantResponsePayload | null>(null);
  const [copiedJson, setCopiedJson] = useState<boolean>(false);
  const [jsonSchemaView, setJsonSchemaView] = useState<'prd' | 'detailed'>('prd');

  const deterministicEval = useMemo(
    () =>
      computeSimataV221Evaluation({
        input,
        supplemental,
        weights,
      }),
    [input, supplemental, weights],
  );

  const activeJsonOutput: SimataV221JsonOutput =
    aiResult?.jsonOutput ?? deterministicEval.jsonOutput;

  const formattedJson = useMemo(
    () =>
      JSON.stringify(
        jsonSchemaView === 'prd' ? deterministicEval.prdPayload : activeJsonOutput,
        null,
        2,
      ),
    [jsonSchemaView, deterministicEval.prdPayload, activeJsonOutput],
  );

  const submitQuestion = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    setIsLoading(true);
    setErrorText(null);
    try {
      const response = await fetch('/api/talent-assistant', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          input,
          supplemental,
          weights,
        }),
      });
      const data = (await response.json()) as Partial<AssistantResponsePayload> & {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || `Gagal memproses analisis (HTTP ${response.status}).`);
      }
      if (!data.jawaban_ringkas || !data.jsonOutput) {
        throw new Error('Respons server tidak lengkap.');
      }
      setAiResult({
        jawaban_ringkas: data.jawaban_ringkas,
        di_luar_sumber: Boolean(data.di_luar_sumber),
        jsonOutput: data.jsonOutput,
      });
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : 'Terjadi kendala saat menghubungi Asisten Analisis.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitQuestion(question);
  };

  const handleLoadTestCase = (tc: V221TestCasePreset) => {
    setAiResult(null);
    setErrorText(null);
    setQuestion(tc.sampleQuestion);
    onApplyTestCase(tc);
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(formattedJson);
      setCopiedJson(true);
      onCopiedToast('Output JSON terstruktur SIMATA v2.2.1 berhasil disalin.');
      window.setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      onCopiedToast('Gagal menyalin JSON ke papan klip.');
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([formattedJson], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (activeJsonOutput.pegawai.nama || 'simata-asn')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = `lentera-simata-v2.2.1-${safeName}-boks-${activeJsonOutput.hasil_matriks.posisi_box}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onCopiedToast('Berkas JSON evaluasi talenta berhasil diunduh.');
  };

  return (
    <section
      aria-label="Asisten Analisis Manajemen Talenta v2.2.1"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-medium text-[#8A6411]">
            Asisten Analisis Manajemen Talenta · Berbasis Sumber Resmi SIMATA BKN v2.2.1
          </p>
          <h2 className="text-lg font-bold text-[#0F2744] mt-0.5 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#B4861C]" />
            <span>Analisis What-If Terpandu &amp; Output JSON Terstruktur</span>
          </h2>
          <p className="text-xs text-slate-600 mt-1 max-w-3xl">
            Ajukan pertanyaan atau skenario pengandaian (&ldquo;bagaimana jika...&rdquo;). Asisten
            memisahkan fakta ketentuan sumber dari implikasi pergeseran boks serta menolak asumsi di
            luar sumber SIMATA BKN.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopyJson()}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium text-[#0F2744] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedJson ? 'Tersalin' : 'Salin JSON'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold text-[#0F2744] bg-[#FDFBF4] border border-[#DFC684] rounded-lg hover:bg-[#F7ECCD] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#8A6411]" />
            <span>Unduh JSON</span>
          </button>
        </div>
      </div>

      {/* 3 Official Built-in Test Cases */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F2744]">
          <FlaskConical className="w-3.5 h-3.5 text-[#B4861C]" />
          <span>Muat Cepat 3 Kasus Pengujian Resmi SIMATA v2.2.1</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {V221_TEST_CASES.map((tc) => (
            <button
              key={tc.id}
              type="button"
              onClick={() => handleLoadTestCase(tc)}
              className="text-left p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-[#F3F7FB] hover:border-[#0F2744] transition-colors cursor-pointer space-y-1"
            >
              <div className="text-[11px] font-semibold text-[#8A6411]">{tc.badge}</div>
              <div className="text-xs font-bold text-[#0F2744] leading-snug">{tc.title}</div>
              <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-2">
                {tc.description}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Grounded Question Form */}
      <form onSubmit={handleFormSubmit} className="space-y-3 pt-2 border-t border-slate-100">
        <label htmlFor="talent-ai-question" className="block text-xs font-semibold text-[#0F2744]">
          Pertanyaan Analisis atau Skenario &ldquo;Bagaimana Jika...&rdquo;
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <textarea
            id="talent-ai-question"
            rows={2}
            maxLength={800}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Contoh: Bagaimana jika Budi Santoso difilter ke Jabatan Target Arsiparis Ahli Muda yang bidang ilmunya tidak serumpun?"
            className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
          />
          <button
            type="submit"
            disabled={isLoading || question.trim().length < 2}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap self-end sm:self-stretch"
          >
            <Send className="w-4 h-4 text-[#EFE0B8]" />
            <span>{isLoading ? 'Menganalisis...' : 'Analisis AI'}</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setQuestion(q);
                void submitQuestion(q);
              }}
              disabled={isLoading}
              className="text-left px-2.5 py-1.5 text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:border-[#0F2744] hover:text-[#0F2744] transition-colors cursor-pointer disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {errorText && (
          <div
            role="alert"
            className="flex items-start gap-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorText}</span>
          </div>
        )}
      </form>

      {/* AI Grounded Answer Banner (when asked) */}
      {aiResult && (
        <div
          className={`rounded-lg border p-4 space-y-2 ${
            aiResult.di_luar_sumber
              ? 'bg-amber-50 border-amber-200'
              : 'bg-[#F3F7FB] border-[#CBD9EB]'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2744]">
            <BookOpenCheck className="w-4 h-4 text-[#B4861C]" />
            <span>
              {aiResult.di_luar_sumber
                ? 'Batasan Landasan Data Aktif (Di Luar Sumber SIMATA BKN)'
                : 'Jawaban Asisten Analisis Manajemen Talenta v2.2.1'}
            </span>
          </div>
          <p className="text-sm text-[#0F172A] leading-relaxed">{aiResult.jawaban_ringkas}</p>
        </div>
      )}

      {/* Strict Separation: (a) Fakta Ketentuan Sumber vs (b) Implikasi Skenario */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2 border-t border-slate-100">
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-[#0F2744]">
            (a) Fakta &amp; Ketentuan Langsung dari Sumber SIMATA BKN
          </h3>
          <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4 leading-relaxed">
            {activeJsonOutput.analisis_skenario_what_if.fakta_ketentuan_sumber.map((item, i) => (
              <li key={`${i}-${item.slice(0, 16)}`}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-bold text-[#0F2744]">
            (b) Implikasi Pergeseran Skor / Boks &amp; Tindak Lanjut
          </h3>
          <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4 leading-relaxed">
            {activeJsonOutput.analisis_skenario_what_if.implikasi_skenario.map((item, i) => (
              <li key={`${i}-${item.slice(0, 16)}`}>{item}</li>
            ))}
          </ul>
          <p className="text-xs text-[#0F2744] bg-slate-50 border border-slate-200 rounded-md px-3 py-2 leading-relaxed">
            <strong>Rekomendasi:</strong> {activeJsonOutput.hasil_matriks.rekomendasi_tindak_lanjut}
          </p>
        </div>
      </div>

      {/* Exact JSON Schema Output Block (PRD Section 6 + Detailed AI Output) */}
      <div className="space-y-2.5 pt-2 border-t border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#0F2744]">
              Struktur Output Terstandar (JSON Schema v2.2.1)
            </span>
            <div
              role="tablist"
              aria-label="Pilih Format JSON Schema"
              className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={jsonSchemaView === 'prd'}
                onClick={() => setJsonSchemaView('prd')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md cursor-pointer transition-colors ${
                  jsonSchemaView === 'prd'
                    ? 'bg-[#0F2744] text-white'
                    : 'text-slate-600 hover:text-[#0F2744]'
                }`}
              >
                Skema PRD (CalculatedPayload)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={jsonSchemaView === 'detailed'}
                onClick={() => setJsonSchemaView('detailed')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md cursor-pointer transition-colors ${
                  jsonSchemaView === 'detailed'
                    ? 'bg-[#0F2744] text-white'
                    : 'text-slate-600 hover:text-[#0F2744]'
                }`}
              >
                Skema Rinci Analisis AI
              </button>
            </div>
          </div>
          <span className="font-mono text-slate-500">
            {deterministicEval.prdPayload.mode_pemetaan} · Boks{' '}
            {deterministicEval.prdPayload.hasil_matriks_9box.posisi_box} ·{' '}
            {deterministicEval.prdPayload.hasil_matriks_9box.kategori_suksesi}
          </span>
        </div>
        <pre
          data-testid="simata-v221-json-output"
          className="p-4 rounded-lg bg-[#09182B] text-slate-100 text-xs font-mono overflow-x-auto max-h-80 leading-relaxed"
        >
          {formattedJson}
        </pre>
      </div>
    </section>
  );
};
