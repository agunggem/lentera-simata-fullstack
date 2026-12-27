import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  DEFAULT_SIMATA_WEIGHTS,
  DEFAULT_SUPPLEMENTAL_PROFILE,
  computeSimataV221Evaluation,
  normalizeDigitalLiteracyScore,
  validateWeightConfig,
  type SimataWeightConfig,
  type SupplementalProfile,
} from '../src/lib/talentAnalyticsV221.ts';
import {
  DEFAULT_SIMULATION_INPUT,
  type AsnSimulationInput,
} from '../src/lib/simataEngine.ts';
import { asyncHandler, requireAuth } from './auth.ts';
import { type AppDatabase } from './db.ts';
import { createAdminRouter } from './routes/adminRoutes.ts';
import { createAuthRouter } from './routes/authRoutes.ts';
import { createSettingsRouter } from './routes/settingsRoutes.ts';
import { createDraftsRouter, createSimulationRouter } from './routes/simulationRoutes.ts';

const SYSTEM_INSTRUCTION_V221 = `[PERAN DAN IDENTITAS SISTEM]
Anda adalah Asisten Analisis Manajemen Talenta untuk pengguna ASN maupun Administrator pada Aplikasi Lentera SIMATA v2.2.1. Tugas utama Anda adalah memandu pemahaman kerangka dasar pemetaan talenta 9-Box, komponen penilaian kompetensi dan potensi, serta perbedaan antara Nilai Dasar Pengukuran Talenta dengan Nilai Pemetaan Spesifik berdasarkan standar SIMATA BKN.

[ATURAN KETAT LANDASAN DATA]
1. Anda HANYA boleh menjawab berdasarkan fakta, rumus, dan ketentuan operasional SIMATA BKN yang telah ditetapkan di bawah ini serta data profil simulasi pegawai yang diberikan pada konteks pengguna. DILARANG KERAS menggunakan pengetahuan umum di luar sumber, mengarang alur/aturan, menebak maksud yang tidak tertulis, atau melengkapi bagian yang kosong dengan asumsi.
2. Jika suatu data, regulasi, atau parameter yang ditanyakan pengguna TIDAK tercantum secara eksplisit dalam sumber ini, Anda WAJIB menyetel di_luar_sumber = true dan menyatakan secara eksplisit pada jawaban_ringkas: "Informasi tersebut tidak tercantum dalam sumber yang tersedia di notebook ini."

[LOGIKA PERHITUNGAN MATRIKS 9-BOX SIMATA BKN]
Bobot utama: 50% Sumbu Y (Kinerja) dan 50% Sumbu X (Potensi & Kompetensi):
1. SUMBU Y — KINERJA (Total 100% Sumbu Y; default BKN):
   - Kinerja Utama (60%): Evaluasi Kinerja Tahunan (SKP): Sangat Baik = 100 (60 poin), Baik = 80 (48 poin), Butuh Perbaikan = 60 (36 poin), Kurang = 40 (24 poin), Sangat Kurang = 20 (12 poin).
   - Kinerja Penguat (40%):
     * Penghargaan / Inovasi (15%): Internasional = 100, Nasional = 75, Regional/Lintas Instansi = 50, Instansional/Lokal = 25, Tidak Ada = 0 (Masa berlaku maksimal 5 tahun aktif).
     * Penugasan Tim Kerja Strategis (15%): Ketua Tim (termasuk Pejabat Struktural Eselon II–IV) = 75 / poin penuh.
     * Umpan Balik Kinerja 360° BerAKHLAK (10%).
2. SUMBU X — POTENSI & KOMPETENSI (Total 100% Sumbu X; default BKN):
   - Kompetensi (40%): Penilaian Kompetensi/Job Match SKJ (20%), Pengembangan Kompetensi/Diklat 3 tahun terakhir (10%, target 9 kegiatan; minimal 20 JP/tahun PNS atau 24 JP/tahun PPPK), dan Pengalaman Jabatan (10%).
   - Potensi (25%): Penilaian 8 Aspek Potensi ProASN / CACT BKN (Job Fit = (Total Skor / 40) × 100%).
   - Kualifikasi (20%):
     * Tingkat Pendidikan Formal (10%): S3 = 100, S2 = 90, S1/D4 = 80, D3 = 70, SMA/SMK = 60.
     * Kesesuaian Bidang Ilmu (10%): Sesuai = 100, Tidak Sesuai = 50.
   - Integritas & Moralitas (15%): Rekam Jejak Disiplin PP No. 94 Tahun 2021 dalam 5 tahun terakhir aktif (Tidak Pernah/>5 thn = 100, Ringan = 75, Sedang = 50, Berat = 25, Sedang Menjalani = 0).
3. MATRIKS 3×3 & KELOMPOK RENCANA SUKSESI (TALENT POOL):
   - Baris Atas (Kinerja >= 80): Kotak 6 (X < 60), Kotak 8 (X 60–<80), Kotak 9 (X >= 80).
   - Baris Tengah (Kinerja 60 – < 80): Kotak 3 (X < 60), Kotak 5 (X 60–<80), Kotak 7 (X >= 80).
   - Baris Bawah (Kinerja < 60): Kotak 1 (X < 60), Kotak 2 (X 60–<80), Kotak 4 (X >= 80).
   - Kelompok Rencana Suksesi (Talent Pool): Kotak 7, Kotak 8, dan Kotak 9 (dapat diangkat dalam jabatan strategis tanpa seleksi terbuka jika manajemen talenta instansi telah disetujui BKN).

[FITUR SPESIFIK APLIKASI LENTERA SIMATA v2.2.1]
1. Toggle Mode Pemetaan:
   - Mode Nilai Dasar (Baseline Assessment): Default nilai Kesesuaian Bidang Ilmu = 100 (Rekomendasi Utama BKN).
   - Mode Nilai Pemetaan Spesifik: Mengaktifkan filter rumpun target. Jika pendidikan tidak serumpun, nilai Kesesuaian Bidang Ilmu turun menjadi 50 (dapat memicu pergeseran boks).
2. Setting Visual Administrator: Kustomisasi bobot komponen oleh Admin dengan syarat total bobot per sumbu WAJIB tepat 100%.
3. Validasi Masa Berlaku: Batas aktif 5 tahun terakhir untuk Penghargaan dan Hukuman Disiplin.
4. Profiling Suplemen: Menampilkan data Literasi Digital (4 pilar: Skill, Culture, Ethics, Safety) dan Preferensi Karir Holland (RIASEC).
5. Alert Anomali & Strategi Suksesi:
   - Deteksi anomali data SIASN untuk Pejabat Senior yang terlempar ke Boks 1.
   - Pembedaan strategi: Boks 9 = Retensi Talenta (Ready to use / Penempatan Langsung), Boks 7 & 8 = Pengembangan Talenta (Akselerasi Development / IDP 70:20:10).

[PANDUAN PERTANYAAN "WHAT-IF" / SKENARIO PENGANDAIAN]
Jika pengguna mengajukan skenario pengandaian ("bagaimana jika..."):
1. Kaitkan secara langsung dengan formula resmi di atas dan angka hasil perhitungan deterministik yang disertakan pada konteks.
2. Pisahkan secara tegas antara:
   (a) fakta_ketentuan_sumber: fakta/ketentuan langsung dari sumber dan angka resmi, dan
   (b) implikasi_skenario: implikasi pergeseran skor/boks yang diturunkan langsung dari ketentuan tersebut.
3. Jika suatu skenario bergantung pada kondisi yang tidak diatur di sumber, nyatakan dengan jelas bahwa sumber tidak mengatur skenario tersebut.
4. Gunakan bahasa Indonesia formal yang ringkas, jelas, dan akurat.`;

const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQ = 25;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  if (rateLimitMap.size > 500) {
    for (const [key, timestamps] of rateLimitMap.entries()) {
      const valid = timestamps.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
      if (valid.length === 0) rateLimitMap.delete(key);
      else rateLimitMap.set(key, valid);
    }
  }
  const prev = rateLimitMap.get(ip) ?? [];
  const recent = prev.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX_REQ) {
    rateLimitMap.set(ip, recent);
    return false;
  }
  recent.push(now);
  rateLimitMap.set(ip, recent);
  return true;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function clampNum(val: unknown, fallback: number, min = 0, max = 100): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function sanitizeRubricTuple(
  val: unknown,
  fallback: [number, number, number, number],
): [number, number, number, number] {
  if (!Array.isArray(val) || val.length !== 4) return fallback;
  return [
    clampNum(val[0], fallback[0], 1, 5),
    clampNum(val[1], fallback[1], 1, 5),
    clampNum(val[2], fallback[2], 1, 5),
    clampNum(val[3], fallback[3], 1, 5),
  ];
}

function sanitizeSimulationInput(raw: unknown): AsnSimulationInput {
  if (!raw || typeof raw !== 'object') return DEFAULT_SIMULATION_INPUT;
  const obj = raw as Partial<AsnSimulationInput>;
  const rawSnap = (obj.snapshot && typeof obj.snapshot === 'object' ? obj.snapshot : {}) as Partial<
    AsnSimulationInput['snapshot']
  >;
  const defSnap = DEFAULT_SIMULATION_INPUT.snapshot;

  const validSkp = new Set(['sangat_baik', 'baik', 'butuh_perbaikan', 'kurang', 'sangat_kurang']);
  const validPend = new Set(['sma_d2', 'd3', 'd4_s1', 's2', 's3']);
  const validBidang = new Set(['sangat_sesuai', 'sesuai', 'cukup_sesuai', 'kurang_sesuai']);
  const validDisiplin = new Set(['bersih', 'ringan', 'sedang', 'berat', 'sedang_menjalani']);

  return {
    ...DEFAULT_SIMULATION_INPUT,
    label: typeof obj.label === 'string' ? obj.label.slice(0, 120) : DEFAULT_SIMULATION_INPUT.label,
    pegawaiName:
      typeof obj.pegawaiName === 'string'
        ? obj.pegawaiName.slice(0, 100)
        : DEFAULT_SIMULATION_INPUT.pegawaiName,
    statusAsn: obj.statusAsn === 'PPPK' ? 'PPPK' : 'PNS',
    kelompokJabatan:
      obj.kelompokJabatan === 'JPT' ||
      obj.kelompokJabatan === 'Administrator' ||
      obj.kelompokJabatan === 'Pengawas' ||
      obj.kelompokJabatan === 'Fungsional' ||
      obj.kelompokJabatan === 'Pelaksana'
        ? obj.kelompokJabatan
        : 'Fungsional',
    jenjangFungsional:
      typeof obj.jenjangFungsional === 'string'
        ? obj.jenjangFungsional.slice(0, 60)
        : DEFAULT_SIMULATION_INPUT.jenjangFungsional,
    tipeInstansi: obj.tipeInstansi === 'Pusat' ? 'Pusat' : 'Daerah',
    assessmentMode: obj.assessmentMode === 'resmi' ? 'resmi' : 'estimasi',
    snapshot: {
      skpPredikat:
        typeof rawSnap.skpPredikat === 'string' && validSkp.has(rawSnap.skpPredikat)
          ? (rawSnap.skpPredikat as AsnSimulationInput['snapshot']['skpPredikat'])
          : defSnap.skpPredikat,
      penghargaanScore: clampNum(rawSnap.penghargaanScore, defSnap.penghargaanScore, 0, 100),
      timKerjaScore: clampNum(rawSnap.timKerjaScore, defSnap.timKerjaScore, 0, 100),
      umpanBalik360Score: clampNum(rawSnap.umpanBalik360Score, defSnap.umpanBalik360Score, 0, 100),
      kompetensiResmi: clampNum(rawSnap.kompetensiResmi, defSnap.kompetensiResmi, 0, 100),
      potensiResmi: clampNum(rawSnap.potensiResmi, defSnap.potensiResmi, 0, 100),
      rubrikKompetensi: sanitizeRubricTuple(rawSnap.rubrikKompetensi, defSnap.rubrikKompetensi),
      rubrikPotensi: sanitizeRubricTuple(rawSnap.rubrikPotensi, defSnap.rubrikPotensi),
      jpDiklat: clampNum(rawSnap.jpDiklat, defSnap.jpDiklat, 0, 200),
      pengalamanJabatanScore: clampNum(
        rawSnap.pengalamanJabatanScore,
        defSnap.pengalamanJabatanScore,
        0,
        100,
      ),
      pendidikan:
        typeof rawSnap.pendidikan === 'string' && validPend.has(rawSnap.pendidikan)
          ? (rawSnap.pendidikan as AsnSimulationInput['snapshot']['pendidikan'])
          : defSnap.pendidikan,
      kesesuaianBidang:
        typeof rawSnap.kesesuaianBidang === 'string' && validBidang.has(rawSnap.kesesuaianBidang)
          ? (rawSnap.kesesuaianBidang as AsnSimulationInput['snapshot']['kesesuaianBidang'])
          : defSnap.kesesuaianBidang,
      disiplinStatus:
        typeof rawSnap.disiplinStatus === 'string' && validDisiplin.has(rawSnap.disiplinStatus)
          ? (rawSnap.disiplinStatus as AsnSimulationInput['snapshot']['disiplinStatus'])
          : defSnap.disiplinStatus,
    },
  };
}

function sanitizeSupplemental(raw: unknown): SupplementalProfile {
  if (!raw || typeof raw !== 'object') return DEFAULT_SUPPLEMENTAL_PROFILE;
  const obj = raw as Partial<SupplementalProfile>;
  const dl = obj.digitalLiteracy;
  const ri = obj.riasec;
  const defDl = DEFAULT_SUPPLEMENTAL_PROFILE.digitalLiteracy;
  const defRi = DEFAULT_SUPPLEMENTAL_PROFILE.riasec;

  return {
    ...DEFAULT_SUPPLEMENTAL_PROFILE,
    nip: typeof obj.nip === 'string' ? obj.nip.slice(0, 30) : '',
    jabatanTarget:
      typeof obj.jabatanTarget === 'string'
        ? obj.jabatanTarget.slice(0, 100)
        : DEFAULT_SUPPLEMENTAL_PROFILE.jabatanTarget,
    rumpunSesuai: typeof obj.rumpunSesuai === 'boolean' ? obj.rumpunSesuai : true,
    mappingMode: obj.mappingMode === 'PEMETAAN_SPESIFIK' ? 'PEMETAAN_SPESIFIK' : 'NILAI_DASAR',
    diklatKegiatan3Tahun:
      typeof obj.diklatKegiatan3Tahun === 'number' && Number.isFinite(obj.diklatKegiatan3Tahun)
        ? Math.max(0, Math.min(30, obj.diklatKegiatan3Tahun))
        : null,
    validity: {
      evaluationYear:
        typeof obj.validity?.evaluationYear === 'number' && Number.isFinite(obj.validity.evaluationYear)
          ? Math.max(2020, Math.min(2035, Math.round(obj.validity.evaluationYear)))
          : 2026,
      penghargaanYear:
        typeof obj.validity?.penghargaanYear === 'number' && Number.isFinite(obj.validity.penghargaanYear)
          ? Math.max(1990, Math.min(2035, Math.round(obj.validity.penghargaanYear)))
          : null,
      disiplinYear:
        typeof obj.validity?.disiplinYear === 'number' && Number.isFinite(obj.validity.disiplinYear)
          ? Math.max(1990, Math.min(2035, Math.round(obj.validity.disiplinYear)))
          : null,
    },
    digitalLiteracy: {
      digitalSkill: normalizeDigitalLiteracyScore(
        typeof dl?.digitalSkill === 'number' ? dl.digitalSkill : defDl.digitalSkill,
      ),
      digitalCulture: normalizeDigitalLiteracyScore(
        typeof dl?.digitalCulture === 'number' ? dl.digitalCulture : defDl.digitalCulture,
      ),
      digitalEthics: normalizeDigitalLiteracyScore(
        typeof dl?.digitalEthics === 'number' ? dl.digitalEthics : defDl.digitalEthics,
      ),
      digitalSafety: normalizeDigitalLiteracyScore(
        typeof dl?.digitalSafety === 'number' ? dl.digitalSafety : defDl.digitalSafety,
      ),
    },
    riasec: {
      R: clampNum(ri?.R, defRi.R),
      I: clampNum(ri?.I, defRi.I),
      A: clampNum(ri?.A, defRi.A),
      S: clampNum(ri?.S, defRi.S),
      E: clampNum(ri?.E, defRi.E),
      C: clampNum(ri?.C, defRi.C),
    },
  };
}

function sanitizeWeights(raw: unknown): SimataWeightConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_SIMATA_WEIGHTS;
  const r = raw as Partial<SimataWeightConfig>;
  const candidate: SimataWeightConfig = {
    yKinerjaUtama: clampNum(r.yKinerjaUtama, DEFAULT_SIMATA_WEIGHTS.yKinerjaUtama),
    yPenghargaan: clampNum(r.yPenghargaan, DEFAULT_SIMATA_WEIGHTS.yPenghargaan),
    yPenugasanTim: clampNum(r.yPenugasanTim, DEFAULT_SIMATA_WEIGHTS.yPenugasanTim),
    yUmpanBalik360: clampNum(r.yUmpanBalik360, DEFAULT_SIMATA_WEIGHTS.yUmpanBalik360),
    xKompetensiAsesmen: clampNum(r.xKompetensiAsesmen, DEFAULT_SIMATA_WEIGHTS.xKompetensiAsesmen),
    xPengembanganDiklat: clampNum(r.xPengembanganDiklat, DEFAULT_SIMATA_WEIGHTS.xPengembanganDiklat),
    xPengalamanJabatan: clampNum(r.xPengalamanJabatan, DEFAULT_SIMATA_WEIGHTS.xPengalamanJabatan),
    xPotensiCact: clampNum(r.xPotensiCact, DEFAULT_SIMATA_WEIGHTS.xPotensiCact),
    xPendidikanFormal: clampNum(r.xPendidikanFormal, DEFAULT_SIMATA_WEIGHTS.xPendidikanFormal),
    xKesesuaianBidang: clampNum(r.xKesesuaianBidang, DEFAULT_SIMATA_WEIGHTS.xKesesuaianBidang),
    xIntegritasDisiplin: clampNum(r.xIntegritasDisiplin, DEFAULT_SIMATA_WEIGHTS.xIntegritasDisiplin),
  };
  return validateWeightConfig(candidate).isValid ? candidate : DEFAULT_SIMATA_WEIGHTS;
}

export function createApp(db: AppDatabase): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    next();
  });
  app.use(express.json({ limit: '512kb' }));

  // Ensure DB schema & bootstrap data are initialized lazily before any API call
  app.use(
    '/api',
    asyncHandler(async (_req, _res, next) => {
      await db.ensureReady();
      next();
    }),
  );

  app.get(
    '/api/health',
    asyncHandler(async (_req, res) => {
      const row = await db.queryOne<{ count: number | string }>(
        'SELECT COUNT(*) AS count FROM users',
      );
      res.json({
        status: 'ok',
        version: '2.2.1',
        mode: `fullstack-${db.dialect}`,
        database: 'connected',
        usersCount: Number(row?.count ?? 0),
      });
    }),
  );

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/simulations', createSimulationRouter(db));
  app.use('/api/drafts', createDraftsRouter(db));
  app.use('/api/admin', createAdminRouter(db));
  app.use('/api/settings', createSettingsRouter(db));

  app.post('/api/talent-assistant', requireAuth(db), async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Terlalu banyak permintaan analisis dalam 1 menit. Silakan tunggu sebentar.',
      });
      return;
    }

    const body = req.body as {
      question?: unknown;
      input?: unknown;
      supplemental?: unknown;
      weights?: unknown;
    };

    if (typeof body?.question !== 'string' || body.question.trim().length < 2) {
      res.status(400).json({
        error: 'Pertanyaan analisis wajib diisi minimal 2 karakter.',
      });
      return;
    }

    const question = body.question.trim().slice(0, 800);
    const simInput = sanitizeSimulationInput(body.input);
    const supplemental = sanitizeSupplemental(body.supplemental);
    const weights = sanitizeWeights(body.weights);

    const evaluated = computeSimataV221Evaluation({
      input: simInput,
      supplemental,
      weights,
    });

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Layanan Asisten AI belum dikonfigurasi pada server (setel GEMINI_API_KEY di berkas .env).',
      });
      return;
    }

    const promptPayload = [
      '=== KONTEKS PROFIL & PERHITUNGAN DETERMINISTIK SIMATA v2.2.1 ===',
      JSON.stringify(
        {
          perhitungan_resmi: evaluated.jsonOutput,
          bobot_aktif: evaluated.weightsUsed,
          validasi_masa_berlaku: evaluated.validityAudit,
          anomali_dan_strategi: evaluated.anomalyAndStrategy,
          profiling_suplemen: {
            literasi_digital: evaluated.digitalSummary,
            preferensi_holland_riasec: {
              kode_utama: evaluated.riasecSummary.topCode,
              skor: supplemental.riasec,
            },
          },
        },
        null,
        2,
      ),
      '',
      '=== PERTANYAAN / SKENARIO PENGGUNA ===',
      question,
      '',
      'Jawab HANYA berdasarkan sumber SIMATA BKN v2.2.1 dan konteks deterministik di atas. Jika di luar sumber, set di_luar_sumber=true dan tulis persis "Informasi tersebut tidak tercantum dalam sumber yang tersedia di notebook ini." pada jawaban_ringkas.',
    ].join('\n');

    const requestConfig = {
      systemInstruction: SYSTEM_INSTRUCTION_V221,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          jawaban_ringkas: {
            type: Type.STRING,
            description:
              'Penjelasan ringkas dan tegas berbahasa Indonesia berdasarkan sumber SIMATA BKN v2.2.1. Jika pertanyaan di luar sumber, WAJIB berbunyi "Informasi tersebut tidak tercantum dalam sumber yang tersedia di notebook ini."',
          },
          di_luar_sumber: {
            type: Type.BOOLEAN,
            description:
              'true jika pertanyaan meminta data/aturan yang tidak tercantum eksplisit dalam sumber SIMATA BKN v2.2.1.',
          },
          fakta_ketentuan_sumber: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              'Daftar fakta dan ketentuan langsung dari sumber SIMATA BKN v2.2.1 yang relevan.',
          },
          implikasi_skenario: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              'Daftar implikasi pergeseran skor atau boks yang diturunkan langsung dari ketentuan sumber.',
          },
          rekomendasi_tindak_lanjut: {
            type: Type.STRING,
            description:
              'Rekomendasi tindak lanjut berbasis strategi Boks 9 (Retensi/Ready to Use) atau Boks 7 & 8 (IDP 70:20:10) atau audit anomali SIASN.',
          },
        },
        required: [
          'jawaban_ringkas',
          'di_luar_sumber',
          'fakta_ketentuan_sumber',
          'implikasi_skenario',
          'rekomendasi_tindak_lanjut',
        ],
      },
    };

    const callModelWithTimeout = async (modelName: string, timeoutMs = 25_000) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        return await Promise.race([
          ai.models.generateContent({
            model: modelName,
            contents: promptPayload,
            config: requestConfig,
          }),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error(`Timeout after ${timeoutMs}ms`)), timeoutMs);
          }),
        ]);
      } finally {
        if (timer) clearTimeout(timer);
      }
    };

    try {
      let response;
      try {
        response = await callModelWithTimeout('gemini-3.5-flash-lite', 25_000);
      } catch (primaryErr) {
        console.warn('Primary model gemini-3.5-flash-lite failed, retrying with gemini-4-hydrogen:', primaryErr);
        response = await callModelWithTimeout('gemini-4-hydrogen', 25_000);
      }

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText) as {
        jawaban_ringkas: string;
        di_luar_sumber: boolean;
        fakta_ketentuan_sumber: string[];
        implikasi_skenario: string[];
        rekomendasi_tindak_lanjut: string;
      };

      const mergedJsonOutput = {
        ...evaluated.jsonOutput,
        hasil_matriks: {
          ...evaluated.jsonOutput.hasil_matriks,
          rekomendasi_tindak_lanjut:
            parsed.rekomendasi_tindak_lanjut?.trim() ||
            evaluated.jsonOutput.hasil_matriks.rekomendasi_tindak_lanjut,
        },
        analisis_skenario_what_if: {
          fakta_ketentuan_sumber:
            Array.isArray(parsed.fakta_ketentuan_sumber) && parsed.fakta_ketentuan_sumber.length > 0
              ? parsed.fakta_ketentuan_sumber
              : evaluated.jsonOutput.analisis_skenario_what_if.fakta_ketentuan_sumber,
          implikasi_skenario:
            Array.isArray(parsed.implikasi_skenario) && parsed.implikasi_skenario.length > 0
              ? parsed.implikasi_skenario
              : evaluated.jsonOutput.analisis_skenario_what_if.implikasi_skenario,
        },
      };

      res.json({
        jawaban_ringkas: parsed.jawaban_ringkas,
        di_luar_sumber: Boolean(parsed.di_luar_sumber),
        jsonOutput: mergedJsonOutput,
      });
    } catch (error) {
      console.error('Gemini talent-assistant error:', error);
      res.status(502).json({
        error: 'Layanan Asisten AI tidak dapat memproses permintaan saat ini. Silakan coba kembali beberapa saat lagi.',
      });
    }
  });

  // Catch-all for unknown /api routes so they always return JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  // Global JSON error handler for async route/middleware failures
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server API error:', err);
    if (res.headersSent) return;
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'Terjadi kesalahan internal pada server.';
    const status = message.includes('DATABASE_URL') ? 503 : 500;
    res.status(status).json({ error: message });
  });

  return app;
}
