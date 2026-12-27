import React, { useEffect, useState } from 'react';
import { Download, Info, Printer, X } from 'lucide-react';
import {
  type EKinerjaOperationalPlan,
  type EkinerjaAssistantWorkspace,
} from '../lib/eKinerjaActionBuilder';
import {
  type AsnSimulationInput,
  type MyAsnChecklistItem,
  type TalentMappingResult,
} from '../lib/simataEngine';
import {
  type MappingMode,
  type SimataWeightConfig,
  type SupplementalProfile,
} from '../lib/talentAnalyticsV221';
import { PrintableReport } from './PrintableReport';

interface PrintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDownloadPdf: () => void;
  input: AsnSimulationInput;
  result: TalentMappingResult;
  checklist: MyAsnChecklistItem['id'][];
  whatIfEnabled: boolean;
  whatIfResult: TalentMappingResult | null;
  eKinerjaPlan: EKinerjaOperationalPlan;
  eKinerjaWorkspace?: EkinerjaAssistantWorkspace | null;
  supplemental?: SupplementalProfile | null;
  simataWeights?: SimataWeightConfig | null;
  onChangeSupplemental?: (next: SupplementalProfile) => void;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  isOpen,
  onClose,
  onDownloadPdf,
  input,
  result,
  checklist,
  whatIfEnabled,
  whatIfResult,
  eKinerjaPlan,
  eKinerjaWorkspace = null,
  supplemental = null,
  simataWeights = null,
  onChangeSupplemental,
}) => {
  const [printHint, setPrintHint] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPrintHint(null);
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isEmbeddedIframe = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();

  const handleBrowserPrint = () => {
    const startedAt = Date.now();
    try {
      window.print();
    } catch {
      setPrintHint(
        'Browser membatasi dialog cetak langsung pada jendela pratinjau ini. Gunakan tombol "Unduh PDF A4" untuk menyimpan dokumen resmi siap cetak.',
      );
      return;
    }

    const elapsedMs = Date.now() - startedAt;
    if (isEmbeddedIframe && elapsedMs < 150) {
      setPrintHint(
        'Jendela pratinjau tertanam (iframe) memblokir dialog cetak bawaan browser. Klik "Unduh PDF A4" di atas untuk langsung mendapatkan berkas PDF A4 siap cetak, atau buka aplikasi di tab penuh lalu tekan Ctrl+P.',
      );
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex flex-col bg-slate-900/70 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Top Sticky Action Toolbar */}
      <div className="bg-[#0F2744] text-white border-b border-[#1A3B63] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <h2 id="print-preview-title" className="text-sm sm:text-base font-bold text-white">
            Pratinjau Dokumen Cetak A4 — Laporan 9-Box &amp; Lampiran e-Kinerja
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Tinjau tata letak A4 sebelum mengunduh PDF atau mencetak melalui printer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] text-xs font-semibold text-[#0F2744] bg-[#EFE0B8] rounded-lg hover:bg-[#E5CE93] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh PDF A4</span>
          </button>

          <button
            type="button"
            onClick={handleBrowserPrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium text-white bg-[#17375E] border border-[#2A5385] rounded-lg hover:bg-[#1F4A7D] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 text-[#EFE0B8]" />
            <span>Cetak Browser</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau cetak A4"
            className="inline-flex items-center gap-1 px-3 py-2 min-h-[38px] text-xs font-medium text-slate-200 hover:text-white border border-slate-500/50 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Tutup</span>
          </button>
        </div>
      </div>

      {/* F-01: Interactive Mode Pemetaan Toggle right inside Document Export Preview */}
      {supplemental && onChangeSupplemental && (
        <div className="bg-slate-100 border-b border-slate-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#0F2744]">Mode Pemetaan Ekspor Dokumen:</span>
            <div
              role="group"
              aria-label="Toggle Mode Pemetaan Ekspor Dokumen"
              className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5"
            >
              {(
                [
                  { id: 'NILAI_DASAR', label: 'Nilai Dasar (Kesesuaian = 100)' },
                  { id: 'PEMETAAN_SPESIFIK', label: 'Pemetaan Spesifik (Filter Rumpun)' },
                ] as { id: MappingMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onChangeSupplemental({
                      ...supplemental,
                      mappingMode: opt.id,
                    })
                  }
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                    supplemental.mappingMode === opt.id
                      ? 'bg-[#0F2744] text-white'
                      : 'text-slate-600 hover:text-[#0F2744]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {supplemental.mappingMode === 'PEMETAAN_SPESIFIK' && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-600">Rumpun Target:</span>
              <button
                type="button"
                onClick={() =>
                  onChangeSupplemental({
                    ...supplemental,
                    rumpunSesuai: !supplemental.rumpunSesuai,
                  })
                }
                className={`px-2.5 py-1 rounded-md font-semibold border cursor-pointer ${
                  supplemental.rumpunSesuai
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-amber-50 border-amber-400 text-amber-900'
                }`}
              >
                {supplemental.rumpunSesuai ? 'Serumpun (100)' : 'Tidak Serumpun (50)'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Inline Iframe Print Fallback Guidance */}
      {printHint && (
        <div
          role="status"
          className="bg-[#FDFBF4] border-b border-[#DFC684] px-4 sm:px-6 py-2.5 text-xs text-[#6B4E0C] flex items-center justify-between gap-3 shrink-0"
        >
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-[#B4861C] shrink-0 mt-0.5" />
            <span>{printHint}</span>
          </div>
          <button
            type="button"
            onClick={onDownloadPdf}
            className="px-3 py-1 text-xs font-semibold text-white bg-[#0F2744] rounded-md hover:bg-[#17375E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Unduh PDF Sekarang
          </button>
        </div>
      )}

      {/* Scrollable A4 Paper Canvas */}
      <div
        className="flex-1 overflow-y-auto overflow-x-auto px-2.5 sm:px-6 py-4 sm:py-6"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="max-w-[820px] w-full mx-auto bg-white rounded-lg shadow-xl border border-slate-200 p-4 sm:p-10">
          <PrintableReport
            previewMode
            input={input}
            result={result}
            checklist={checklist}
            whatIfEnabled={whatIfEnabled}
            whatIfResult={whatIfResult}
            eKinerjaPlan={eKinerjaPlan}
            eKinerjaWorkspace={eKinerjaWorkspace}
            supplemental={supplemental}
            simataWeights={simataWeights}
          />
        </div>
      </div>
    </div>
  );
};
