import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Film,
  GitBranch,
  HelpCircle,
  Image as ImageIcon,
  Mic,
  Presentation,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { VoiceGuidePlayer } from './VoiceGuidePlayer';

interface HelpCenterViewProps {
  isAdmin: boolean;
}

type HelpSubTab = 'dokumen' | 'visual' | 'faq' | 'media';

interface DocCardItem {
  title: string;
  badge: string;
  desc: string;
  href: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
  download?: boolean;
}

const OFFICIAL_DOCS: DocCardItem[] = [
  {
    title: 'Lembar Saku / Quick Start Guide (1 Halaman)',
    badge: 'Sosialisasi OPD · HTML/PDF',
    desc: 'Panduan ringkas 1 halaman A4 siap cetak untuk dibagikan cepat ke seluruh pegawai OPD.',
    href: '/docs/panduan/quick-start-guide-1-halaman.html',
    icon: <FileText className="w-4 h-4 text-[#B4861C]" />,
  },
  {
    title: 'Buku Panduan Pengguna ASN (Bergambar)',
    badge: 'User Manual ASN · HTML/PDF',
    desc: 'Panduan lengkap bergambar: aktivasi akun, 9-Box, Simulator 4 tahap, e-Kinerja 3 Fase, AI, & PDF A4.',
    href: '/docs/panduan/user-manual-asn.html',
    icon: <BookOpen className="w-4 h-4 text-[#B4861C]" />,
  },
  {
    title: 'Buku Panduan Super Admin & Admin OPD',
    badge: 'User Manual Admin · HTML/PDF',
    desc: 'Tata kelola daftar akun satuan/massal (20 baris), reset sandi, revoke sesi, dan Setting Bobot 100%.',
    href: '/docs/panduan/user-manual-super-admin.html',
    icon: <ShieldCheck className="w-4 h-4 text-[#B4861C]" />,
  },
  {
    title: 'SOP Penyelenggaraan Lentera SIMATA',
    badge: 'SOP Resmi · HTML/PDF',
    desc: 'Prosedur baku operasional berbasis Kepka BKN 411/2025, PermenPANRB 6/2022 & 20/2025, dan PerBKN 2/2026.',
    href: '/docs/panduan/sop-penyelenggaraan-lentera-simata.html',
    icon: <FileText className="w-4 h-4 text-[#B4861C]" />,
  },
  {
    title: 'Dokumen FAQ & Pemecahan Masalah',
    badge: 'Troubleshooting · HTML/PDF',
    desc: 'Solusi kendala login Email/NIP, aktivasi sandi, izin akses OPD, pendaftaran massal, dan cetak PDF A4.',
    href: '/docs/panduan/faq-dan-troubleshooting.html',
    icon: <HelpCircle className="w-4 h-4 text-[#B4861C]" />,
  },
  {
    title: 'Slide Presentasi Eksekutif (Bupati / Sekda / OPD)',
    badge: 'Paparan 16:9 · HTML/PDF',
    desc: '8 slide presentasi interaktif (navigasi panah ←/→ & ekspor PDF lanskap) untuk paparan pimpinan daerah.',
    href: '/docs/spbe/slide-presentasi-eksekutif.html',
    icon: <Presentation className="w-4 h-4 text-[#B4861C]" />,
  },
  {
    title: 'Spesifikasi Teknis & Laporan Kesiapan SPBE',
    badge: 'Diskominfo / TI · HTML/PDF',
    desc: 'Arsitektur cloud Vercel + Neon PostgreSQL, skema tabel, keamanan scrypt/JWT/RBAC, & kepatuhan SPBE.',
    href: '/docs/spbe/spesifikasi-teknis-kesiapan-spbe.html',
    icon: <ShieldCheck className="w-4 h-4 text-[#B4861C]" />,
  },
  {
    title: 'Formulir Uji Terima / UAT Checklist (Interaktif)',
    badge: 'Berita Acara · HTML/PDF',
    desc: '16 skenario pengujian resmi dengan hitung otomatis persentase lulus dan kolom tanda tangan berita acara.',
    href: '/docs/spbe/formulir-uat-checklist.html',
    icon: <CheckSquare className="w-4 h-4 text-[#B4861C]" />,
  },
  {
    title: 'Formulir Uji Terima / UAT Checklist (Excel CSV)',
    badge: 'Spreadsheet · CSV',
    desc: 'Unduh format CSV siap buka di Microsoft Excel atau Google Sheets untuk arsip pengujian OPD.',
    href: '/docs/spbe/formulir-uat-checklist.csv',
    icon: <FileSpreadsheet className="w-4 h-4 text-[#B4861C]" />,
    download: true,
  },
];

const QUICK_FAQS = [
  {
    cat: 'Login & Aktivasi',
    q: 'Bagaimana cara login pertama kali jika email baru didaftarkan Admin OPD?',
    a: 'Buka halaman gerbang masuk → pilih tab "Aktivasi Akun Terdaftar" / "Daftar" → masukkan alamat email persis seperti yang didaftarkan Admin, tambahkan NIP (opsional), dan buat kata sandi minimal 8 karakter. Setelah itu Anda otomatis masuk dan selanjutnya bisa login memakai Email maupun NIP.',
  },
  {
    cat: 'Login & Aktivasi',
    q: 'Mengapa muncul pesan "Pendaftaran mandiri sedang ditutup" (HTTP 403)?',
    a: 'Portal berjalan dalam mode tertutup resmi instansi (ALLOW_SELF_REGISTRATION=false). Hubungi Admin OPD atau BKD agar alamat email Anda didaftarkan terlebih dahulu di menu Kelola Akses.',
  },
  {
    cat: 'Izin Akses OPD',
    q: 'Bagaimana cara Admin OPD mendaftarkan banyak pegawai sekaligus?',
    a: 'Buka menu Kelola Akses → tab "Daftar Massal (Maks. 20)" → tempelkan daftar dengan format "email, Nama Lengkap, Unit Kerja" (1 baris per pegawai). Jika peserta lebih dari 20 orang, simpan bertahap per 20 baris.',
  },
  {
    cat: 'Izin Akses OPD',
    q: 'Apa yang terjadi jika Admin menonaktifkan akun pegawai yang mutasi/pensiun?',
    a: 'Menekan tombol "Nonaktifkan" langsung mengubah status menjadi revoked dan menghapus seluruh sesi aktif pegawai tersebut di database PostgreSQL secara instan.',
  },
  {
    cat: 'Cetak PDF A4',
    q: 'Agar hasil cetak PDF A4 rapi dan warna kop instansi muncul, tombol mana yang dipakai?',
    a: 'Gunakan tombol "Unduh PDF" (menghasilkan PDF vektor A4 otomatis via jsPDF tanpa bergantung setelan browser). Jika memakai dialog Print browser (Ctrl+P), pilih kertas A4, matikan "Headers and footers", dan centang "Background graphics".',
  },
  {
    cat: 'Asisten AI & Bobot',
    q: 'Di mana fitur Asisten Analisis AI Gemini berada dan apakah aman?',
    a: 'Berada di menu Simulator & Target → Tahap 4 (Ruang Kerja & Target) bagian bawah berjudul "Analisis What-If Terpandu". Kunci GEMINI_API_KEY tersimpan terenkripsi hanya di server dan wajib login untuk mengaksesnya.',
  },
];

export const HelpCenterView: React.FC<HelpCenterViewProps> = ({ isAdmin }) => {
  const [subTab, setSubTab] = useState<HelpSubTab>('dokumen');
  const [faqQuery, setFaqQuery] = useState('');

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return QUICK_FAQS;
    return QUICK_FAQS.filter(
      (item) =>
        item.q.toLowerCase().includes(q) ||
        item.a.toLowerCase().includes(q) ||
        item.cat.toLowerCase().includes(q),
    );
  }, [faqQuery]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#8A6411]">
            Pusat Bantuan Terintegrasi · Paket Dokumentasi Resmi &amp; SPBE
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2744] mt-0.5">
            Panduan, Flowchart, Video Demo &amp; Dokumen Resmi OPD
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl">
            Seluruh panduan pengguna, flowchart alur kerja, diagram arsitektur &amp; RBAC, SOP,
            slide eksekutif pimpinan, laporan kesiapan SPBE, formulir UAT, dan pembaca suara
            tersedia langsung di dalam portal ini.
          </p>
        </div>
        <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 shrink-0">
          Peran aktif Anda:{' '}
          <strong className="text-[#0F2744]">
            {isAdmin ? 'Administrator (Akses Penuh)' : 'Pengguna ASN'}
          </strong>
        </div>
      </div>

      {/* Built-in Voice Guide Player */}
      <VoiceGuidePlayer />

      {/* Sub-tab Navigation */}
      <div
        role="tablist"
        aria-label="Kategori Pusat Bantuan"
        className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 gap-1"
      >
        {(
          [
            { id: 'dokumen', label: 'Dokumen & SOP (Siap PDF)', icon: FileText },
            { id: 'visual', label: 'Flowchart, RBAC & Poster', icon: GitBranch },
            { id: 'faq', label: 'FAQ & Troubleshooting', icon: HelpCircle },
            { id: 'media', label: 'Video Demo & Naskah Suara', icon: Film },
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
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#0F2744] text-white'
                  : 'text-slate-600 hover:text-[#0F2744] hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Official Docs & SPBE Package */}
      {subTab === 'dokumen' && (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {OFFICIAL_DOCS.map((docItem) => (
            <div
              key={docItem.href}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#B4861C] transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8A6411] bg-[#FDFBF4] border border-[#EFE0B8] px-2.5 py-0.5 rounded-full">
                    {docItem.icon}
                    <span>{docItem.badge}</span>
                  </span>
                </div>
                <h2 className="text-sm font-bold text-[#0F2744] leading-snug">{docItem.title}</h2>
                <p className="text-xs text-slate-600 leading-relaxed">{docItem.desc}</p>
              </div>
              <a
                href={docItem.href}
                target={docItem.download ? undefined : '_blank'}
                rel={docItem.download ? undefined : 'noopener noreferrer'}
                download={docItem.download}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors"
              >
                {docItem.download ? (
                  <>
                    <Download className="w-3.5 h-3.5 text-[#EFE0B8]" />
                    <span>Unduh Berkas</span>
                  </>
                ) : (
                  <>
                    <span>Buka / Cetak PDF</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#EFE0B8]" />
                  </>
                )}
              </a>
            </div>
          ))}
        </section>
      )}

      {/* Tab 2: Flowcharts, RBAC Diagram & Poster */}
      {subTab === 'visual' && (
        <section className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0F2744]">
                  1. Flowchart Alur Kerja Aplikasi Lentera SIMATA
                </h2>
                <p className="text-xs text-slate-500">
                  Alur lengkap dari Gerbang Autentikasi Mandiri hingga Penyimpanan Database &amp;
                  Ekspor PDF A4.
                </p>
              </div>
              <a
                href="/docs/visual/flowchart-alur-kerja.svg"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F2744] bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Buka / Unduh SVG</span>
              </a>
            </div>
            <div className="border border-slate-200 rounded-lg overflow-hidden bg-[#F8FAFC]">
              <img
                src="/docs/visual/flowchart-alur-kerja.svg"
                alt="Flowchart Alur Kerja Aplikasi Lentera SIMATA"
                className="w-full h-auto"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0F2744]">
                  2. Diagram Arsitektur Full-Stack &amp; Hak Akses (RBAC)
                </h2>
                <p className="text-xs text-slate-500">
                  Pemisahan peran Super Admin vs Administrator OPD vs Pengguna ASN serta isolasi
                  data per akun di Neon PostgreSQL.
                </p>
              </div>
              <a
                href="/docs/visual/diagram-arsitektur-rbac.svg"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F2744] bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Buka / Unduh SVG</span>
              </a>
            </div>
            <div className="border border-slate-200 rounded-lg overflow-hidden bg-[#F8FAFC]">
              <img
                src="/docs/visual/diagram-arsitektur-rbac.svg"
                alt="Diagram Arsitektur dan RBAC Lentera SIMATA"
                className="w-full h-auto"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0F2744] flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[#B4861C]" />
                  <span>3. Poster / Infografis Sosialisasi Resmi (PNG)</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Siap dibagikan ke grup WhatsApp OPD, papan pengumuman, atau materi peluncuran.
                </p>
              </div>
              <a
                href="/docs/visual/poster-sosialisasi-lentera-simata.png"
                download="poster-sosialisasi-lentera-simata.png"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E]"
              >
                <Download className="w-3.5 h-3.5 text-[#EFE0B8]" />
                <span>Unduh Poster PNG</span>
              </a>
            </div>
            <div className="max-w-lg mx-auto border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              <img
                src="/docs/visual/poster-sosialisasi-lentera-simata.png"
                alt="Poster Sosialisasi Lentera SIMATA v2.2.1"
                className="w-full h-auto"
              />
            </div>
          </div>
        </section>
      )}

      {/* Tab 3: Searchable FAQ & Troubleshooting */}
      {subTab === 'faq' && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#0F2744]">
              Pertanyaan Umum &amp; Pemecahan Masalah Cepat
            </h2>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={faqQuery}
                  onChange={(e) => setFaqQuery(e.target.value)}
                  placeholder="Cari kendala login, PDF, admin..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2744]"
                />
              </div>
              <a
                href="/docs/panduan/faq-dan-troubleshooting.html"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F2744] bg-[#FDFBF4] border border-[#DFC684] rounded-lg hover:bg-[#F7ECCD] whitespace-nowrap"
              >
                <span>Versi Cetak PDF</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            {filteredFaqs.map((item) => (
              <div key={item.q} className="p-4 space-y-1.5 bg-white">
                <span className="inline-block text-[10px] font-semibold uppercase tracking-wide text-[#8A6411] bg-[#FDFBF4] border border-[#EFE0B8] px-2 py-0.5 rounded">
                  {item.cat}
                </span>
                <h3 className="text-sm font-bold text-[#0F2744]">{item.q}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab 4: Video Demo & Voice-Over Script */}
      {subTab === 'media' && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0F2744] flex items-center gap-2">
                  <Film className="w-4 h-4 text-[#B4861C]" />
                  <span>Video Demo Bersuara (.webm · 02:20 HD)</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Rekaman layar langkah demi langkah lengkap dengan audio voice-over Bahasa
                  Indonesia tersinkronisasi.
                </p>
              </div>
              <a
                href="/docs/media/video-demo-lentera-simata.webm"
                download="video-demo-lentera-simata.webm"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E]"
              >
                <Download className="w-3.5 h-3.5 text-[#EFE0B8]" />
                <span>Unduh .webm</span>
              </a>
            </div>
            <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-950">
              <video
                controls
                preload="metadata"
                className="w-full h-auto"
                poster="/docs/screenshots/desktop-simulator.png"
              >
                <source src="/docs/media/video-demo-lentera-simata.webm" type="video/webm" />
                Browser Anda tidak mendukung pemutaran video WebM.
              </video>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8A6411]">
                <Mic className="w-4 h-4 text-[#B4861C]" />
                <span>Naskah Audio Review / Voice-Over</span>
              </div>
              <h3 className="text-sm font-bold text-[#0F2744]">
                Skrip Narasi Siap Baca (±2 Menit 30 Detik)
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Dilengkapi penanda waktu (<code>00:00 – 02:32</code>), arahan visual per layar, dan
                pemutar TTS otomatis berbahasa Indonesia untuk referensi dubbing maupun presentasi
                sosialisasi OPD.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <a
                href="/docs/media/naskah-voice-over-demo.html"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E]"
              >
                <span>Buka Naskah + Pemutar Suara</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#EFE0B8]" />
              </a>
              <a
                href="/docs/media/naskah-voice-over-demo.md"
                download="naskah-voice-over-demo.md"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F2744] bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Markdown (.md)</span>
              </a>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
