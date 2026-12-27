import React, { useState } from 'react';
import {
  Check,
  ClipboardCheck,
  Copy,
  FileText,
  FolderCheck,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import {
  formatFullEKinerjaPlanText,
  type EKinerjaOperationalPlan,
} from '../lib/eKinerjaActionBuilder';

interface EKinerjaAssistantPanelProps {
  plan: EKinerjaOperationalPlan;
  onCopiedToast?: (msg: string) => void;
}

type AssistantSubTab = 'rhk' | 'eviden' | 'dialog';

export const EKinerjaAssistantPanel: React.FC<EKinerjaAssistantPanelProps> = ({
  plan,
  onCopiedToast,
}) => {
  const [subTab, setSubTab] = useState<AssistantSubTab>('rhk');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = async (id: string, text: string, label: string) => {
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
      setCopiedId(id);
      onCopiedToast?.(`${label} berhasil disalin — siap ditempel ke kinerja.bkn.go.id.`);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2200);
    } catch {
      onCopiedToast?.('Gagal menyalin otomatis. Silakan blok teks secara manual.');
    }
  };

  return (
    <section
      aria-labelledby="heading-asisten-ekinerja"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#8A6411]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              Asisten Operasional e-Kinerja · Jabatan {plan.jobGroup}
              {plan.jenjangFungsional ? ` (${plan.jenjangFungsional})` : ''}
            </span>
          </div>
          <h3 id="heading-asisten-ekinerja" className="text-lg font-bold text-[#0F2744] mt-1">
            e-Kinerja Action &amp; Evidence Builder
          </h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Otomatis menerjemahkan tuas Sumbu Y pada Skenario Target menjadi draf RHK, daftar bukti
            dukung (<em>evidence packaging</em>), dan poin Dialog Kinerja sesuai{' '}
            <strong>PermenPANRB No. 6/2022 &amp; PerBKN No. 2/2026</strong>.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            void copyText(
              'all_plan',
              formatFullEKinerjaPlanText(plan),
              'Seluruh panduan operasional e-Kinerja',
            )
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#0F2744] bg-[#F3F7FB] border border-[#D4E1F0] rounded-lg hover:bg-[#E8EFF7] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start"
        >
          {copiedId === 'all_plan' ? (
            <Check className="w-3.5 h-3.5 text-emerald-700" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          <span>{copiedId === 'all_plan' ? 'Tersalin' : 'Salin Semua Panduan'}</span>
        </button>
      </div>

      {/* Active What-If Performance Levers Summary */}
      {plan.activePerformanceLevers.length > 0 ? (
        <div className="bg-[#FDFBF4] border border-[#EFE0B8] rounded-lg p-4 space-y-2.5">
          <p className="text-xs font-semibold text-[#8A6411]">
            Sinkron dengan {plan.activePerformanceLevers.length} Tuas Sumbu Y Aktif pada Skenario
            Target:
          </p>
          <ul className="space-y-2">
            {plan.activePerformanceLevers.map((lever) => (
              <li key={lever.id} className="text-xs text-slate-700 leading-relaxed">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <strong className="text-[#0F2744]">{lever.title}</strong>
                  <span className="font-mono tabular-nums font-semibold text-emerald-700">
                    +{lever.pointGainY} poin Y ({lever.fromLabel} → {lever.toLabel})
                  </span>
                </div>
                <p className="text-slate-600 mt-0.5">{lever.regulatoryPrerequisite}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-600 leading-relaxed">
          Menampilkan panduan dasar e-Kinerja untuk jabatan <strong>{plan.jobGroup}</strong>.
          Aktifkan <strong>Simulasi Target (What-If)</strong> dan naikkan tuas Sumbu Y (mis.
          Predikat SKP, Tim Kerja, atau Penghargaan/Inovasi) untuk membuka draf RHK Tambahan &amp;
          bukti dukung kenaikan kotak secara otomatis.
        </div>
      )}

      {/* 3 Operational Tool Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Alat Bantu Operasional e-Kinerja"
        className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
      >
        {(
          [
            {
              id: 'rhk' as const,
              label: `Draf RHK & Rencana Aksi (${plan.rhkTemplates.length})`,
              icon: FileText,
            },
            {
              id: 'eviden' as const,
              label: `Bukti Dukung (${plan.evidenceChecklist.length})`,
              icon: FolderCheck,
            },
            {
              id: 'dialog' as const,
              label: 'Persiapan Dialog Kinerja',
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
              className={`flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold rounded-md transition-colors cursor-pointer ${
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

      {/* Sub-tab 1: RHK & Periodic Action Plan Generator */}
      {subTab === 'rhk' && (
        <div className="space-y-4">
          {plan.rhkTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="border border-slate-200 rounded-lg p-4 space-y-3 bg-white"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold text-[#8A6411]">
                    RHK {tpl.category} · Siap Tempel ke kinerja.bkn.go.id
                  </p>
                  <h4 className="text-sm font-bold text-[#0F2744] mt-0.5">{tpl.title}</h4>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(tpl.id, tpl.copyableText, `Draf RHK "${tpl.title}"`)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold text-white bg-[#0F2744] rounded-md hover:bg-[#17375E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {copiedId === tpl.id ? (
                    <Check className="w-3.5 h-3.5 text-[#EFE0B8]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#EFE0B8]" />
                  )}
                  <span>{copiedId === tpl.id ? 'Disalin!' : 'Salin Teks'}</span>
                </button>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-md p-3 text-xs text-slate-800 leading-relaxed">
                <span className="font-semibold text-[#0F2744]">Kalimat RHK: </span>
                {tpl.rhkStatement}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="border border-slate-200 rounded-md p-2.5">
                  <div className="font-semibold text-[#0F2744] mb-1">Indikator Kuantitas</div>
                  <p className="text-slate-600 leading-relaxed">{tpl.indicators.kuantitas}</p>
                </div>
                <div className="border border-slate-200 rounded-md p-2.5">
                  <div className="font-semibold text-[#0F2744] mb-1">Indikator Kualitas</div>
                  <p className="text-slate-600 leading-relaxed">{tpl.indicators.kualitas}</p>
                </div>
                <div className="border border-slate-200 rounded-md p-2.5">
                  <div className="font-semibold text-[#0F2744] mb-1">Indikator Waktu</div>
                  <p className="text-slate-600 leading-relaxed">{tpl.indicators.waktu}</p>
                </div>
              </div>

              {/* Explicit contrast: Standard (Baik) vs Exceeding (Sangat Baik) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                  <div className="font-semibold text-slate-800 mb-1">
                    Standar Baik (Sesuai Ekspektasi)
                  </div>
                  <p className="text-slate-600 leading-relaxed">{tpl.standardBaikCriteria}</p>
                </div>
                <div className="bg-[#FDFBF4] border border-[#EFE0B8] rounded-md p-3">
                  <div className="font-semibold text-[#8A6411] mb-1">
                    Target Sangat Baik (Di Atas Ekspektasi / Inovasi)
                  </div>
                  <p className="text-slate-700 leading-relaxed">
                    {tpl.exceedingSangatBaikCriteria}
                  </p>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#0F2744] mb-1.5">
                  Penjabaran Rencana Aksi Periodik (Bulanan / Triwulanan)
                </div>
                <ol className="space-y-1.5 text-xs text-slate-700 list-decimal list-inside">
                  {tpl.periodicActionPlan.map((step) => (
                    <li key={step} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sub-tab 2: Evidence Packaging Guide */}
      {subTab === 'eviden' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-600 leading-relaxed">
            Siapkan dan unggah tautan dokumen berikut ke menu{' '}
            <strong>Pengisian Eviden dan Lihat Hasil</strong> di e-Kinerja BKN atau layanan
            MyASN/SIASN agar predikat evaluasi periodik memiliki dasar verifikasi yang kuat:
          </p>
          <div className="space-y-2.5">
            {plan.evidenceChecklist.map((item, idx) => (
              <div
                key={item.id}
                className="border border-slate-200 rounded-lg p-3.5 text-xs space-y-1.5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="font-bold text-[#0F2744] flex items-center gap-1.5">
                    <ClipboardCheck className="w-3.5 h-3.5 text-[#B4861C] shrink-0" />
                    <span>
                      {idx + 1}. {item.documentName}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#8A6411]">{item.leverLabel}</span>
                </div>
                <div className="text-slate-600">
                  <strong className="text-slate-800">Format &amp; Isi:</strong> {item.formatHint}
                </div>
                <div className="text-slate-600">
                  <strong className="text-slate-800">Menu Unggah:</strong> {item.uploadDestination}
                </div>
                <div className="text-slate-500">
                  <strong className="text-slate-700">Tip Verifikasi:</strong>{' '}
                  {item.verificationTip}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-tab 3: Dialog Kinerja Cheat-Sheet */}
      {subTab === 'dialog' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-slate-200 rounded-lg p-4 space-y-3">
            <div>
              <p className="text-[11px] font-semibold text-[#8A6411]">Tahap 1 · Awal Periode</p>
              <h4 className="text-sm font-bold text-[#0F2744] mt-0.5">
                Dialog Ekspektasi Awal Periode
              </h4>
            </div>
            <div className="space-y-3">
              {plan.dialogKinerjaPrompts.awalPeriode.map((prompt, idx) => (
                <div key={prompt.id} className="text-xs space-y-1 border-t border-slate-100 pt-2.5 first:border-0 first:pt-0">
                  <div className="font-semibold text-[#0F2744]">
                    {idx + 1}. {prompt.topic}
                  </div>
                  <p className="text-slate-700 leading-relaxed italic">
                    &ldquo;{prompt.talkingPoint}&rdquo;
                  </p>
                  <p className="text-slate-500">
                    <strong className="text-slate-700">Target Kesepakatan:</strong>{' '}
                    {prompt.expectedOutput}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-4 space-y-3">
            <div>
              <p className="text-[11px] font-semibold text-[#0F2744]">
                Tahap 2 · Triwulanan / Tahunan
              </p>
              <h4 className="text-sm font-bold text-[#0F2744] mt-0.5">
                Dialog Evaluasi Periodik &amp; Umpan Balik
              </h4>
            </div>
            <div className="space-y-3">
              {plan.dialogKinerjaPrompts.evaluasiPeriodik.map((prompt, idx) => (
                <div key={prompt.id} className="text-xs space-y-1 border-t border-slate-100 pt-2.5 first:border-0 first:pt-0">
                  <div className="font-semibold text-[#0F2744]">
                    {idx + 1}. {prompt.topic}
                  </div>
                  <p className="text-slate-700 leading-relaxed italic">
                    &ldquo;{prompt.talkingPoint}&rdquo;
                  </p>
                  <p className="text-slate-500">
                    <strong className="text-slate-700">Hasil Diharapkan:</strong>{' '}
                    {prompt.expectedOutput}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
