import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play, Square, Volume2, VolumeX } from 'lucide-react';

export interface VoiceGuideChapter {
  id: string;
  title: string;
  durationHint: string;
  script: string;
}

export const DEFAULT_VOICE_GUIDE_CHAPTERS: VoiceGuideChapter[] = [
  {
    id: 'ringkasan-9box',
    title: '1. Pengenalan Matriks 9-Box SIMATA BKN',
    durationHint: '±35 dtk',
    script:
      'Selamat datang di Panduan Suara Lentera SIMATA versi 2.2.1. Berdasarkan Keputusan Kepala BKN Nomor 411 Tahun 2025, pemetaan talenta ASN menggunakan Matriks 9-Box yang memadukan 50 persen Sumbu Y Kinerja dan 50 persen Sumbu X Potensial. Ambang batas skor adalah kurang dari 60 untuk kategori rendah, 60 sampai kurang dari 80 untuk kategori menengah, dan 80 ke atas untuk kategori tinggi. Pegawai pada Kotak 7, Kotak 8, dan Kotak 9 masuk ke dalam Kelompok Rencana Suksesi atau Talent Pool.',
  },
  {
    id: 'bobot-sumbu',
    title: '2. Rincian Bobot Sumbu Y & Sumbu X',
    durationHint: '±40 dtk',
    script:
      'Sumbu Y Kinerja terdiri dari Kinerja Utama SKP sebesar 60 persen dan Kinerja Penguat sebesar 40 persen, yaitu Penghargaan atau Inovasi 15 persen, Penugasan Tim Kerja Strategis 15 persen, serta Umpan Balik 360 derajat BerAKHLAK 10 persen. Sementara Sumbu X Potensial terdiri dari Kompetensi 40 persen mencakup asesmen SKJ, diklat 3 tahun terakhir, dan pengalaman jabatan; Potensi ProASN atau CACT sebesar 25 persen; Kualifikasi pendidikan dan kesesuaian bidang ilmu 20 persen; serta Integritas dan rekam jejak disiplin PP Nomor 94 Tahun 2021 sebesar 15 persen.',
  },
  {
    id: 'strategi-suksesi',
    title: '3. Strategi Suksesi & Modul v2.2.1',
    durationHint: '±35 dtk',
    script:
      'Lentera SIMATA membedakan strategi tindak lanjut secara tegas. Kotak 9 diarahkan pada Retensi Talenta atau siap ditempatkan langsung pada jabatan target. Kotak 7 dan Kotak 8 diarahkan pada Pengembangan Talenta melalui rencana IDP 70 banding 20 banding 10. Selain itu, sistem memeriksa validasi masa berlaku 5 tahun untuk penghargaan dan hukuman disiplin, perbedaan Mode Nilai Dasar versus Mode Pemetaan Spesifik, serta peringatan otomatis Anomali Data SIASN bila pejabat senior jatuh ke Kotak 1.',
  },
  {
    id: 'ekinerja-riwayat',
    title: '4. Asisten e-Kinerja, AI & Laporan PDF A4',
    durationHint: '±35 dtk',
    script:
      'Gunakan menu Asisten e-Kinerja 3 Fase untuk melakukan Audit 1-Baris RHK, mengindeks bukti dukung tanpa duplikasi, menghitung deviasi realisasi, dan menyinkronkan predikat SKP langsung ke Sumbu Y. Anda juga dapat berkonsultasi skenario What-If pada Asisten Analisis AI Gemini, menyimpan hasil secara privat ke database cloud pada tab Riwayat, serta mengunduh laporan PDF vektor A4 siap cetak.',
  },
];

interface VoiceGuidePlayerProps {
  chapters?: VoiceGuideChapter[];
  compact?: boolean;
}

export const VoiceGuidePlayer: React.FC<VoiceGuidePlayerProps> = ({
  chapters = DEFAULT_VOICE_GUIDE_CHAPTERS,
  compact = false,
}) => {
  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [selectedId, setSelectedId] = useState<string>(chapters[0]?.id ?? '');
  const [rate, setRate] = useState<number>(1.0);
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (!isSupported) return;
    const loadVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  const activeChapter = useMemo(
    () => chapters.find((c) => c.id === selectedId) ?? chapters[0],
    [chapters, selectedId],
  );

  const indonesianVoice = useMemo(
    () =>
      voices.find((v) => v.lang.toLowerCase().startsWith('id')) ??
      voices.find((v) => v.name.toLowerCase().includes('indonesia')) ??
      null,
    [voices],
  );

  const stopSpeech = () => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setStatus('idle');
  };

  const speakText = (text: string) => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'id-ID';
    utter.rate = rate;
    if (indonesianVoice) utter.voice = indonesianVoice;
    utter.onend = () => setStatus('idle');
    utter.onerror = () => setStatus('idle');
    setStatus('playing');
    window.speechSynthesis.speak(utter);
  };

  const handlePlayPause = () => {
    if (!isSupported || !activeChapter) return;
    if (status === 'playing') {
      window.speechSynthesis.pause();
      setStatus('paused');
      return;
    }
    if (status === 'paused') {
      window.speechSynthesis.resume();
      setStatus('playing');
      return;
    }
    speakText(`${activeChapter.title}. ${activeChapter.script}`);
  };

  const handlePlayAll = () => {
    if (!isSupported) return;
    const fullText = chapters.map((c) => `${c.title}. ${c.script}`).join(' ');
    speakText(fullText);
  };

  if (!isSupported) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center gap-3 text-xs text-slate-600">
        <VolumeX className="w-4 h-4 text-slate-400 shrink-0" />
        <span>
          Browser ini belum mendukung pembaca suara otomatis (Web Speech API). Gunakan Chrome atau
          Microsoft Edge versi terbaru untuk mendengarkan panduan suara.
        </span>
      </div>
    );
  }

  return (
    <section
      aria-label="Pembaca Panduan Berbasis Suara"
      className={`bg-[#FDFBF4] border border-[#DFC684] rounded-xl ${
        compact ? 'p-4' : 'p-5'
      } space-y-3.5`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#0F2744] text-[#EFE0B8] flex items-center justify-center shrink-0 mt-0.5">
            <Volume2 className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[#8A6411]">
              Aksesibilitas Audio · Pembaca Panduan Berbasis Suara (id-ID)
            </div>
            <h3 className="text-sm font-bold text-[#0F2744]">
              Dengarkan Ringkasan Panduan Lentera SIMATA
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
            <span>Tempo:</span>
            <select
              aria-label="Kecepatan suara"
              value={rate}
              onChange={(e) => {
                setRate(Number(e.target.value));
                if (status !== 'idle') stopSpeech();
              }}
              className="font-mono font-semibold text-[#0F2744] bg-transparent focus:outline-none cursor-pointer"
            >
              <option value={0.85}>0.85x</option>
              <option value={1}>1.0x</option>
              <option value={1.15}>1.15x</option>
            </select>
          </label>

          <button
            type="button"
            onClick={handlePlayPause}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors cursor-pointer"
          >
            {status === 'playing' ? (
              <>
                <Pause className="w-3.5 h-3.5 text-[#EFE0B8]" />
                <span>Jeda</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-[#EFE0B8]" />
                <span>{status === 'paused' ? 'Lanjutkan' : 'Putar Bab Ini'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePlayAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold text-[#0F2744] bg-white border border-[#DFC684] rounded-lg hover:bg-[#F7ECCD] transition-colors cursor-pointer"
          >
            <span>Putar Semua</span>
          </button>

          {status !== 'idle' && (
            <button
              type="button"
              onClick={stopSpeech}
              className="inline-flex items-center gap-1 px-3 py-2 min-h-[38px] text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
            >
              <Square className="w-3 h-3" />
              <span>Stop</span>
            </button>
          )}
        </div>
      </div>

      {/* Chapter Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {chapters.map((chapter) => {
          const active = chapter.id === activeChapter?.id;
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => {
                setSelectedId(chapter.id);
                if (status !== 'idle') stopSpeech();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer text-left ${
                active
                  ? 'bg-[#0F2744] text-white border-[#0F2744]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#B4861C]'
              }`}
            >
              <span>{chapter.title}</span>
              <span
                className={`ml-1.5 font-mono text-[10px] ${
                  active ? 'text-[#EFE0B8]' : 'text-slate-400'
                }`}
              >
                ({chapter.durationHint})
              </span>
            </button>
          );
        })}
      </div>

      {activeChapter && (
        <p className="text-xs text-slate-700 leading-relaxed bg-white border border-[#EFE0B8] rounded-lg px-3.5 py-2.5">
          {activeChapter.script}
        </p>
      )}
    </section>
  );
};
