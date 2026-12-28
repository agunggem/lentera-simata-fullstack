import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Info,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import {
  ASN_PRESET_SCENARIOS,
  NINE_BOX_DEFINITIONS,
  type AsnPresetScenario,
} from '../lib/simataEngine';
import { NineBoxMatrix } from './NineBoxMatrix';
import { VoiceGuidePlayer } from './VoiceGuidePlayer';

interface GuideViewProps {
  onStartSimulator: () => void;
  onLoadPreset: (preset: AsnPresetScenario) => void;
}

export const GuideView: React.FC<GuideViewProps> = ({ onStartSimulator, onLoadPreset }) => {
  const [selectedBox, setSelectedBox] = useState<number>(5);
  const activeDef = NINE_BOX_DEFINITIONS[selectedBox];

  return (
    <div className="space-y-10">
      {/* Hero & Institutional Framing */}
      <section className="border-b border-slate-200 pb-8">
        <div className="max-w-4xl">
          <p className="text-xs font-medium text-[#8A6411] mb-2">
            Panduan Interaktif · Kepka BKN No. 411/2025 (Efektif 1 Jan 2026) · PermenPANRB No.
            3/2020 &amp; No. 20/2025
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold text-[#0F2744] tracking-tight headline-balance max-w-3xl">
            Memahami Pemetaan 9-Box SIMATA BKN secara Objektif dan Transparan
          </h1>
          <p className="mt-3 text-base text-slate-600 leading-relaxed max-w-2xl">
            SIMATA memetakan ASN (JPT, Administrator, Pengawas, Fungsional, dan Pelaksana — baik PNS
            maupun PPPK) berdasarkan perpaduan data <strong>Kinerja (Sumbu Y)</strong> dan{' '}
            <strong>Potensial (Sumbu X)</strong>. Posisi kotak bersifat dinamis sebagai peta
            pengembangan karier, bukan stempel permanen.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartSimulator}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Mulai Simulasi &amp; Skenario Target</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="#bobot-kepka"
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-medium text-[#0F2744] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Scale className="w-4 h-4 text-[#B4861C]" />
              <span>Bobot Kepka BKN 411/2025</span>
            </a>
            <a
              href="#hubungan-ekinerja"
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-medium text-[#0F2744] bg-[#FDFBF4] border border-[#DFC684] rounded-lg hover:bg-[#F7ECCD] transition-colors whitespace-nowrap"
            >
              <ClipboardList className="w-4 h-4 text-[#8A6411]" />
              <span>Hubungan e-Kinerja &amp; SIMATA</span>
            </a>
          </div>
        </div>
      </section>

      {/* Built-in Indonesian Voice Guide Reader */}
      <VoiceGuidePlayer />

      {/* Two-Zone Interactive Sandbox Stage */}
      <section aria-labelledby="heading-eksplorasi-9box">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
          <div>
            <h2 id="heading-eksplorasi-9box" className="text-xl font-bold text-[#0F2744]">
              01. Eksplorasi Interaktif Matriks 9-Box SIMATA
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Klik Kotak 1 hingga Kotak 9 pada matriks untuk melihat kriteria ambang batas (
              <span className="font-mono tabular-nums">&lt; 60</span>,{' '}
              <span className="font-mono tabular-nums">60–&lt;80</span>,{' '}
              <span className="font-mono tabular-nums">&gt;= 80</span>), tindak lanjut instansi, dan
              pelurusan miskonsepsi umum ASN.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Zone: Interactive 9-Box Stage */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <NineBoxMatrix selectedBox={selectedBox} onSelectBox={setSelectedBox} />
          </div>

          {/* Right Zone: Contextual Detail Inspector */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-semibold text-[#8A6411]">{activeDef.zone}</span>
                <span className="font-mono tabular-nums">
                  X: {activeDef.levelX} · Y: {activeDef.levelY}
                </span>
              </div>
              <h3 className="text-2xl font-bold text-[#0F2744] mt-1.5">
                Kotak {activeDef.boxNumber} — {activeDef.shortTitle}
              </h3>
              <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                {activeDef.officialLabel}
              </p>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{activeDef.summary}</p>

            <div>
              <h4 className="text-xs font-semibold text-[#0F2744] mb-2.5">
                Tindak Lanjut Kebijakan &amp; Pengembangan Instansi
              </h4>
              <ul className="space-y-2">
                {activeDef.followUpActions.map((act) => (
                  <li key={act} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-[#0F2744] shrink-0 mt-0.5" />
                    <span>{act}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#FDFBF4] border border-[#EFE0B8] rounded-lg p-4">
              <div className="flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#8A6411] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#8A6411] mb-1">
                    Pelurusan Miskonsepsi ASN
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">{activeDef.mythBuster}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Hubungan Data Harian/Periodik e-Kinerja dengan Skoring SIMATA */}
      <section
        id="hubungan-ekinerja"
        className="border-t border-slate-200 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#8A6411]">
            <ClipboardList className="w-4 h-4" />
            <span>PermenPANRB No. 6 Tahun 2022 · Peraturan BKN No. 2 Tahun 2026</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0F2744]">
            02. Hubungan Aktivitas Harian/Periodik e-Kinerja dengan Skoring SIMATA
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            SIMATA 9-Box <strong>tidak menjumlahkan jumlah input aktivitas harian mentah</strong>{' '}
            secara langsung, melainkan memetakan{' '}
            <strong>predikat evaluasi kinerja periodik/tahunan</strong> (Sumbu Y) terhadap kapasitas
            potensial (Sumbu X).
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Namun, kedisiplinan menyusun Rencana Aksi bulanan/triwulanan, mengunggah tautan bukti
            dukung (<em>evidence</em>), dan melaksanakan dialog kinerja berkelanjutan di e-Kinerja
            berfungsi sebagai <strong>prasyarat objektif</strong> agar pejabat penilai dapat
            menetapkan predikat <em>Baik</em> maupun <em>Sangat Baik</em> secara akuntabel.
          </p>
        </div>

        <div className="lg:col-span-5 bg-[#F3F7FB] border border-[#D4E1F0] rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2744]">
            <ShieldCheck className="w-4 h-4 text-[#B4861C]" />
            <span>Catatan Regulasi Instansi &amp; PermenPANRB No. 20 Tahun 2025</span>
          </div>
          <h3 className="text-base font-bold text-[#0F2744]">
            Tahap Uji Kompetensi Teknis bagi Kandidat Talent Pool (Kotak 7, 8 &amp; 9)
          </h3>
          <p className="text-sm text-slate-700 leading-relaxed">
            Sesuai <strong>PermenPANRB No. 20 Tahun 2025</strong>, ASN yang masuk Kelompok Rencana
            Suksesi (<strong>Kotak 7, 8, dan 9</strong>) tetap melalui penilaian kompetensi teknis
            tambahan oleh Komite Talenta pada saat pengisian jabatan target. Instansi pusat maupun
            daerah juga dapat menetapkan penyesuaian teknis melalui Peraturan Manajemen Talenta
            Instansi sepanjang mengacu pada kerangka BKN.
          </p>
        </div>
      </section>

      {/* Transparent Kepka BKN 411/2025 Weight Breakdown */}
      <section id="bobot-kepka" className="border-t border-slate-200 pt-10">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-[#0F2744]">
            03. Transparansi Komponen &amp; Bobot Kepka BKN No. 411 Tahun 2025
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl">
            Seluruh input mentah dinormalisasi ke skala terstandar{' '}
            <span className="font-mono tabular-nums font-medium">0–100</span> dengan aturan ambang
            batas inklusif: Rendah (<span className="font-mono tabular-nums">&lt; 60</span>),
            Menengah (<span className="font-mono tabular-nums">60–&lt;80</span>), dan Tinggi (
            <span className="font-mono tabular-nums">&gt;= 80</span>).
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Axis Y Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-[#0F2744]">Sumbu Y — Kinerja</h3>
              <span className="text-xs font-mono tabular-nums text-slate-500">Total 100%</span>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                  <th className="pb-2 font-medium">Komponen Penilaian</th>
                  <th className="pb-2 font-medium text-right">Bobot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr>
                  <td className="py-2.5 pr-4">
                    <div className="font-medium text-slate-900">Kinerja Utama (SKP / e-Kinerja)</div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums">
                      Sangat Baik 100 · Baik 80 · Butuh Perbaikan 60 · Kurang 40 · Sangat Kurang 20
                    </div>
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#0F2744]">
                    60%
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">
                    <div className="font-medium text-slate-900">
                      Kinerja Penguat: Penghargaan / Prestasi Kerja
                    </div>
                    <div className="text-xs text-slate-500">
                      Riwayat penghargaan resmi dalam kurun waktu 5 tahun terakhir (instansi,
                      nasional, internasional)
                    </div>
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#0F2744]">
                    15%
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">
                    <div className="font-medium text-slate-900">
                      Kinerja Penguat: Penugasan Tim Kerja &amp; Inovasi
                    </div>
                    <div className="text-xs text-slate-500">
                      Peran aktif ketua/anggota tim lintas unit strategis serta implementasi inovasi
                      terukur
                    </div>
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#0F2744]">
                    15%
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">
                    <div className="font-medium text-slate-900">
                      Kinerja Penguat: Umpan Balik Kinerja 360°
                    </div>
                    <div className="text-xs text-slate-500">
                      Penilaian perilaku kerja BerAKHLAK dari atasan, rekan sejawat, dan bawahan
                    </div>
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#0F2744]">
                    10%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Axis X Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-[#0F2744]">Sumbu X — Potensial</h3>
              <span className="text-xs font-mono tabular-nums text-slate-500">Total 100%</span>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                  <th className="pb-2 font-medium">Komponen Penilaian</th>
                  <th className="pb-2 font-medium text-right">Bobot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr>
                  <td className="py-2.5 pr-4">
                    <div className="font-medium text-slate-900">
                      Kompetensi (Uji Kompetensi, JP Diklat, Pengalaman)
                    </div>
                    <div className="text-xs text-slate-500">
                      Uji Kompetensi 20% · JP Diklat (min. 20–24 JP/thn) 10% · Pengalaman/Plt. 10%
                    </div>
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#0F2744]">
                    40%
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">
                    <div className="font-medium text-slate-900">
                      Potensi (Assessment Center / CACT BKN)
                    </div>
                    <div className="text-xs text-slate-500">
                      8 indikator BKN (0–40) dinormalisasi:{' '}
                      <span className="font-mono tabular-nums text-[#0F2744]">
                        (Skor 0–40 / 40) × 100
                      </span>{' '}
                      atau Mode Estimasi Mandiri
                    </div>
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#0F2744]">
                    25%
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">
                    <div className="font-medium text-slate-900">
                      Kualifikasi (Pendidikan &amp; Linieritas Bidang Ilmu)
                    </div>
                    <div className="text-xs text-slate-500">
                      Jenjang pendidikan formal SIASN 10% · Kesesuaian program studi 10%
                    </div>
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#0F2744]">
                    20%
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4">
                    <div className="font-medium text-slate-900">
                      Integritas &amp; Moralitas (Rekam Jejak Disiplin)
                    </div>
                    <div className="text-xs text-slate-500">
                      Verifikasi kepatuhan disiplin PP No. 94 Tahun 2021 (100 bila bersih)
                    </div>
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#0F2744]">
                    15%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Quick Realistic ASN Case Studies for Socialization */}
      <section className="border-t border-slate-200 pt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
          <div>
            <h2 className="text-xl font-bold text-[#0F2744]">
              04. Preset Cepat Profil Jabatan ASN
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Uji simulasi dalam hitungan detik tanpa perlu login dengan memuat salah satu contoh
              profil jabatan di bawah ini langsung ke Ruang Kerja Terpadu.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {ASN_PRESET_SCENARIOS.map((preset) => (
            <div
              key={preset.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs text-slate-500 mb-1.5">
                  {preset.input.statusAsn} · {preset.input.kelompokJabatan} · Instansi{' '}
                  {preset.input.tipeInstansi}
                </p>
                <h3 className="text-base font-bold text-[#0F2744]">{preset.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{preset.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => onLoadPreset(preset)}
                className="mt-5 inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 min-h-[42px] text-sm font-medium text-[#0F2744] bg-[#F3F7FB] border border-[#D4E1F0] rounded-lg hover:bg-[#E8EFF7] transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                <span>Muat ke Ruang Kerja</span>
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
