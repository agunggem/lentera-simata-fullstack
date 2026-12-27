import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Download,
  FolderOpen,
  LogIn,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { type SavedSimulationRecord } from '../lib/apiClient';
import { MYASN_CHECKLIST_ITEMS, NINE_BOX_DEFINITIONS } from '../lib/simataEngine';

interface HistoryViewProps {
  isSignedIn: boolean;
  authReady: boolean;
  userDisplayName: string;
  records: SavedSimulationRecord[];
  isLoading: boolean;
  errorText: string | null;
  activeSavedId: string | null;
  onSignIn: () => void;
  onRefresh: () => void;
  onLoadRecord: (record: SavedSimulationRecord) => void;
  onPrintRecord: (record: SavedSimulationRecord) => void;
  onDeleteRecord: (simId: string) => Promise<void>;
  onStartNewSimulation: () => void;
}

function formatDateId(ms: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '-';
  }
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  isSignedIn,
  authReady,
  userDisplayName,
  records,
  isLoading,
  errorText,
  activeSavedId,
  onSignIn,
  onRefresh,
  onLoadRecord,
  onPrintRecord,
  onDeleteRecord,
  onStartNewSimulation,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [zoneFilter, setZoneFilter] = useState<
    'all' | 'talent_pool' | 'pengembangan' | 'pembinaan'
  >('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return records.filter((rec) => {
      if (zoneFilter === 'talent_pool' && rec.boxNumber < 7) return false;
      if (zoneFilter === 'pengembangan' && (rec.boxNumber < 4 || rec.boxNumber > 6)) return false;
      if (zoneFilter === 'pembinaan' && rec.boxNumber > 3) return false;
      if (!q) return true;
      return (
        rec.label.toLowerCase().includes(q) ||
        rec.kelompokJabatan.toLowerCase().includes(q) ||
        rec.pegawaiName.toLowerCase().includes(q) ||
        `kotak ${rec.boxNumber}`.includes(q)
      );
    });
  }, [records, searchTerm, zoneFilter]);

  const trendSummary = useMemo(() => {
    if (records.length < 2) return null;
    const latest = records[0];
    const earliest = records[records.length - 1];
    return {
      earliestBox: earliest.boxNumber,
      latestBox: latest.boxNumber,
      deltaX: Math.round((latest.scoreX - earliest.scoreX) * 10) / 10,
      deltaY: Math.round((latest.scoreY - earliest.scoreY) * 10) / 10,
    };
  }, [records]);

  const handleConfirmDelete = async (simId: string) => {
    setDeletingId(simId);
    try {
      await onDeleteRecord(simId);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  if (!authReady) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-4">
        <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
        <div className="h-4 w-80 bg-slate-100 rounded animate-pulse" />
        <div className="h-24 w-full bg-slate-100 rounded animate-pulse" />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 max-w-2xl mx-auto">
        <p className="text-xs font-semibold text-[#8A6411] mb-2">
          Penyimpanan Riwayat Lintas Perangkat (Opsional)
        </p>
        <h1 className="text-2xl font-bold text-[#0F2744] headline-balance">
          Simpan dan Pantau Perkembangan 9-Box SIMATA Anda dari Waktu ke Waktu
        </h1>
        <p className="text-sm text-slate-600 mt-3 leading-relaxed">
          Anda tetap dapat menggunakan seluruh fitur Simulator &amp; Skenario Target tanpa login
          (draf otomatis tersimpan di browser). Masuk dengan akun ASN Anda kapan saja untuk menyimpan
          riwayat antar periode (misalnya Semester I vs Semester II), melihat tren Sumbu X &amp; Y,
          dan mengaksesnya lintas perangkat secara privat.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Masuk Akun ASN</span>
          </button>
          <button
            type="button"
            onClick={onStartNewSimulation}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-medium text-[#0F2744] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <span>Lanjutkan Simulasi Tanpa Akun</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#8A6411]">Arsip Pribadi · {userDisplayName}</p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F2744] mt-1">
            Riwayat Simulasi 9-Box SIMATA
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tersimpan secara privat pada database server untuk akun Anda. Muat kembali simulasi ke Ruang Kerja kapan
            saja atau unduh laporan PDF lengkap dengan lampiran e-Kinerja.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </button>
          <button
            type="button"
            onClick={onStartNewSimulation}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] cursor-pointer whitespace-nowrap"
          >
            <span>Buat Simulasi Baru</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Progression Summary if >= 2 records */}
      {trendSummary && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <div className="text-xs text-slate-500">Total Riwayat Tersimpan</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#0F2744] mt-0.5">
              {records.length} Simulasi
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Perubahan Posisi Kotak (Awal → Terbaru)</div>
            <div className="text-xl font-bold font-display text-[#0F2744] mt-0.5 flex items-center gap-2">
              <span>Kotak {trendSummary.earliestBox}</span>
              <ArrowRight className="w-4 h-4 text-[#B4861C]" />
              <span className="text-[#8A6411]">Kotak {trendSummary.latestBox}</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Tren Skor Potensial (X) &amp; Kinerja (Y)</div>
            <div className="text-sm font-mono tabular-nums font-semibold text-[#0F2744] mt-1.5">
              X: {trendSummary.deltaX >= 0 ? `+${trendSummary.deltaX}` : trendSummary.deltaX} · Y:{' '}
              {trendSummary.deltaY >= 0 ? `+${trendSummary.deltaY}` : trendSummary.deltaY}
            </div>
          </div>
        </div>
      )}

      {errorText && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-800">
          {errorText}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari label simulasi, jabatan, atau kotak..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'talent_pool', label: 'Kotak 7–9' },
                { id: 'pengembangan', label: 'Kotak 4–6' },
                { id: 'pembinaan', label: 'Kotak 1–3' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setZoneFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  zoneFilter === tab.id
                    ? 'bg-white text-[#0F2744] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Loading Skeleton */}
        {isLoading ? (
          <div className="space-y-3 pt-2">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : records.length === 0 ? (
          <div className="py-12 text-center border-t border-slate-100">
            <p className="text-base font-bold text-[#0F2744]">
              Belum ada riwayat simulasi tersimpan
            </p>
            <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
              Jalankan simulasi pada tab <strong>Simulator &amp; Target</strong> lalu klik{' '}
              <strong>Simpan ke Riwayat Akun</strong> untuk mendokumentasikan posisi 9-Box Anda.
            </p>
            <button
              type="button"
              onClick={onStartNewSimulation}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] cursor-pointer"
            >
              <span>Mulai Simulasi Pertama</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500 border-t border-slate-100">
            Tidak ada riwayat simulasi yang cocok dengan kata kunci atau filter tersebut.
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-slate-100 pt-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                  <th className="py-2.5 pr-4 font-medium">Simulasi &amp; Profil</th>
                  <th className="py-2.5 pr-4 font-medium">Posisi 9-Box</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Skor X / Y</th>
                  <th className="py-2.5 pr-4 font-medium">Ringkasan e-Kinerja</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Confidence</th>
                  <th className="py-2.5 pr-4 font-medium text-right">MyASN</th>
                  <th className="py-2.5 pr-4 font-medium">Diperbarui</th>
                  <th className="py-2.5 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((rec) => {
                  const def = NINE_BOX_DEFINITIONS[rec.boxNumber] ?? NINE_BOX_DEFINITIONS[5];
                  const isCurrent = activeSavedId === rec.id;
                  const ek = rec.ekinerjaSummary;
                  const syncDoneCount = ek
                    ? [ek.myAsnSynced, ek.jfCreditConverted, ek.tppVerified].filter(Boolean).length
                    : 0;
                  return (
                    <tr
                      key={rec.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isCurrent ? 'bg-[#F3F7FB]/60' : ''
                      }`}
                    >
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-[#0F2744]">
                          {rec.label}
                          {isCurrent && (
                            <span className="ml-2 text-xs font-normal text-[#8A6411]">
                              (Sedang dibuka)
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {rec.statusAsn} · {rec.kelompokJabatan} · Instansi {rec.tipeInstansi} ·{' '}
                          {rec.isEstimated ? 'Estimasi Mandiri' : 'Nilai Resmi BKN'}
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <div
                          className={`font-semibold ${
                            rec.boxNumber >= 7 ? 'text-[#8A6411]' : 'text-[#0F2744]'
                          }`}
                        >
                          Kotak {rec.boxNumber}
                        </div>
                        <div className="text-xs text-slate-500">{def.shortTitle}</div>
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-xs sm:text-sm">
                        <div className="font-semibold text-[#0F2744]">
                          X: {rec.scoreX} / Y: {rec.scoreY}
                        </div>
                        <div className="text-xs text-slate-500">Talenta: {rec.talentScore}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {ek ? (
                          <div className="space-y-0.5">
                            <div className="font-medium text-[#0F2744]">
                              {ek.periodName} ({ek.year}) ·{' '}
                              <span className="font-mono tabular-nums text-[#8A6411]">
                                {ek.realizationRatioPercent}%
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                              RHK {ek.auditedRhkCount}/{ek.totalRhkCount} · Bukti:{' '}
                              {ek.validEvidenceCodes.length > 0
                                ? ek.validEvidenceCodes.slice(0, 3).join(', ') +
                                  (ek.validEvidenceCodes.length > 3
                                    ? ` (+${ek.validEvidenceCodes.length - 3})`
                                    : '')
                                : '0'}{' '}
                              · SIASN {syncDoneCount}/3
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-xs font-semibold text-[#0F2744]">
                        {rec.confidenceScore}%
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-xs text-slate-700">
                        {rec.myAsnChecklist.length}/{MYASN_CHECKLIST_ITEMS.length}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateId(rec.updatedAtMs)}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {confirmDeleteId === rec.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === rec.id}
                              onClick={() => void handleConfirmDelete(rec.id)}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-red-700 rounded hover:bg-red-800 cursor-pointer"
                            >
                              {deletingId === rec.id ? 'Menghapus...' : 'Ya, Hapus'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-100 rounded hover:bg-slate-200 cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onLoadRecord(rec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0F2744] bg-[#F3F7FB] border border-[#D4E1F0] rounded hover:bg-[#E8EFF7] cursor-pointer"
                            >
                              <FolderOpen className="w-3.5 h-3.5" />
                              <span>Muat</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onPrintRecord(rec)}
                              title="Unduh PDF"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(rec.id)}
                              title="Hapus Riwayat"
                              className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-red-700 rounded hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
