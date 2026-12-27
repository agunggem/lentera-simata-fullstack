import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  GRID_BOX_ORDER,
  MYASN_CHECKLIST_ITEMS,
  NINE_BOX_DEFINITIONS,
  type AsnSimulationInput,
  type MyAsnChecklistItem,
  type TalentMappingResult,
} from './simataEngine';
import {
  auditRhkDraft,
  calculateRealizationDeviation,
  summarizeValidEvidenceForCutoff,
  type EKinerjaOperationalPlan,
  type EkinerjaAssistantWorkspace,
  type SavedEkinerjaSummary,
} from './eKinerjaActionBuilder';
import { isSuperAdminEmail } from './accessControl';
import { type AuthorizedUserRecord } from './apiClient';
import {
  DEFAULT_SIMATA_WEIGHTS,
  DEFAULT_SUPPLEMENTAL_PROFILE,
  computeSimataV221Evaluation,
  normalizeDigitalLiteracyScore,
  type SimataWeightConfig,
  type SupplementalProfile,
} from './talentAnalyticsV221';

const NAVY: [number, number, number] = [15, 39, 68];
const NAVY_SOFT: [number, number, number] = [243, 247, 251];
const GOLD: [number, number, number] = [180, 134, 28];
const GOLD_DARK: [number, number, number] = [138, 100, 17];
const GOLD_SOFT: [number, number, number] = [253, 251, 244];
const SLATE_900: [number, number, number] = [15, 23, 42];
const SLATE_600: [number, number, number] = [71, 85, 105];
const SLATE_200: [number, number, number] = [226, 232, 240];
const SLATE_50: [number, number, number] = [248, 250, 252];

function scoreToBandRatio(score: number): number {
  const s = Math.max(0, Math.min(100, score));
  if (s < 60) return 0.025 + (s / 60) * 0.285;
  if (s < 80) return 0.358 + ((s - 60) / 20) * 0.284;
  return 0.69 + ((s - 80) / 20) * 0.285;
}

function sanitizeFilenamePart(text: string): string {
  const cleaned = text
    .trim()
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 36);
  return cleaned || 'ASN';
}

/**
 * Menormalkan karakter Unicode non-Latin-1 (seperti ≥, ≤, —, →) ke ASCII/Latin-1
 * agar font standar Helvetica jsPDF menghitung lebar teks & word-wrap secara presisi
 * tanpa meluber ke kolom sebelah.
 */
function sanitizePdfText(value: string): string {
  return value
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/[\u2014\u2013\u2212]/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2022/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
}

function drawNineBoxVector(
  doc: jsPDF,
  startX: number,
  startY: number,
  totalWidth: number,
  result: TalentMappingResult,
  targetResult?: TalentMappingResult | null,
): number {
  const yLabelW = 32;
  const gridX = startX + yLabelW;
  const gridW = totalWidth - yLabelW;
  const cellW = gridW / 3;
  const cellH = 22;
  const gridH = cellH * 3;

  const yLabels = [
    { top: 'Di Atas Ekspektasi', sub: '>= 80' },
    { top: 'Sesuai Ekspektasi', sub: '60 - <80' },
    { top: 'Di Bawah Ekspektasi', sub: '< 60' },
  ];
  const xLabels = [
    { top: 'Potensial Rendah', sub: '< 60' },
    { top: 'Potensial Menengah', sub: '60 - <80' },
    { top: 'Potensial Tinggi', sub: '>= 80' },
  ];

  // Y labels
  yLabels.forEach((lbl, r) => {
    const cy = startY + r * cellH + cellH / 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...NAVY);
    doc.text(lbl.top, gridX - 2.5, cy - 1, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...SLATE_600);
    doc.text(lbl.sub, gridX - 2.5, cy + 3, { align: 'right' });
  });

  // 3x3 cells
  GRID_BOX_ORDER.forEach((rowArr, r) => {
    rowArr.forEach((boxNum, c) => {
      const x = gridX + c * cellW;
      const y = startY + r * cellH;
      const def = NINE_BOX_DEFINITIONS[boxNum];
      const isTargetHere = targetResult?.boxNumber === boxNum;
      const isCurrent = result.boxNumber === boxNum;
      const isTalentPool = boxNum >= 7;

      if (isTargetHere) {
        doc.setFillColor(...GOLD_SOFT);
        doc.setDrawColor(...GOLD);
        doc.setLineWidth(0.75);
      } else if (isCurrent) {
        doc.setFillColor(...(isTalentPool ? GOLD_SOFT : NAVY_SOFT));
        doc.setDrawColor(...(isTalentPool ? GOLD : NAVY));
        doc.setLineWidth(0.7);
      } else if (isTalentPool) {
        doc.setFillColor(251, 248, 240);
        doc.setDrawColor(231, 222, 196);
        doc.setLineWidth(0.3);
      } else if (boxNum >= 4) {
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(...SLATE_200);
        doc.setLineWidth(0.3);
      } else {
        doc.setFillColor(...SLATE_50);
        doc.setDrawColor(...SLATE_200);
        doc.setLineWidth(0.3);
      }

      doc.rect(x, y, cellW, cellH, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...NAVY);
      doc.text(`Kotak ${boxNum}`, x + 2.5, y + 5.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(...(isTalentPool ? GOLD_DARK : SLATE_600));
      const zoneShort = boxNum >= 7 ? 'Talent Pool' : boxNum >= 4 ? 'Pengembangan' : 'Pembinaan';
      doc.text(zoneShort, x + cellW - 2.5, y + 5.5, { align: 'right' });

      doc.setFontSize(7);
      doc.setTextColor(...SLATE_600);
      const wrappedTitle = doc.splitTextToSize(def.shortTitle, cellW - 5);
      doc.text(wrappedTitle.slice(0, 2), x + 2.5, y + 10.5);
    });
  });

  // X labels
  xLabels.forEach((lbl, c) => {
    const cx = gridX + c * cellW + cellW / 2;
    const ly = startY + gridH + 4.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...NAVY);
    doc.text(lbl.top, cx, ly, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...SLATE_600);
    doc.text(lbl.sub, cx, ly + 3.6, { align: 'center' });
  });

  const dotX = gridX + scoreToBandRatio(result.scoreX) * gridW;
  const dotY = startY + (1 - scoreToBandRatio(result.scoreY)) * gridH;

  if (targetResult) {
    const tX = gridX + scoreToBandRatio(targetResult.scoreX) * gridW;
    const tY = startY + (1 - scoreToBandRatio(targetResult.scoreY)) * gridH;
    const dx = tX - dotX;
    const dy = tY - dotY;
    const dist = Math.hypot(dx, dy);

    if (dist > 2) {
      doc.setDrawColor(...GOLD);
      doc.setLineWidth(0.75);
      doc.setLineDashPattern([2, 1.2], 0);
      doc.line(dotX, dotY, tX, tY);
      doc.setLineDashPattern([], 0);

      const ux = dx / dist;
      const uy = dy / dist;
      const tipX = tX - ux * 2.8;
      const tipY = tY - uy * 2.8;
      const baseX = tipX - ux * 2.8;
      const baseY = tipY - uy * 2.8;
      const px = -uy * 1.6;
      const py = ux * 1.6;
      doc.setFillColor(...GOLD);
      doc.triangle(tipX, tipY, baseX + px, baseY + py, baseX - px, baseY - py, 'F');
    }

    doc.setFillColor(255, 255, 255);
    doc.circle(dotX, dotY, 2.7, 'F');
    doc.setFillColor(...NAVY);
    doc.circle(dotX, dotY, 2.0, 'F');

    const baseTag = `Saat Ini: X ${result.scoreX} | Y ${result.scoreY}`;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.4);
    const bTagW = doc.getTextWidth(baseTag) + 3.6;
    const bTagX = Math.max(gridX + 1, Math.min(gridX + gridW - bTagW - 1, dotX - bTagW / 2));
    const bTagY = dotY + 3.4 > startY + gridH - 5.5 ? dotY - 7.5 : dotY + 3.4;
    doc.setFillColor(...NAVY);
    doc.roundedRect(bTagX, bTagY, bTagW, 4.5, 1, 1, 'F');
    doc.setTextColor(255, 255, 255);
    doc.text(baseTag, bTagX + bTagW / 2, bTagY + 3.1, { align: 'center' });

    doc.setFillColor(255, 255, 255);
    doc.circle(tX, tY, 3.0, 'F');
    doc.setFillColor(...GOLD);
    doc.circle(tX, tY, 2.2, 'F');

    const targetTag = `Target: X ${targetResult.scoreX} | Y ${targetResult.scoreY}`;
    const tTagW = doc.getTextWidth(targetTag) + 3.6;
    const tTagX = Math.max(gridX + 1, Math.min(gridX + gridW - tTagW - 1, tX - tTagW / 2));
    const tTagY = tY - 7.6 < startY + 1 ? tY + 3.5 : tY - 7.6;
    doc.setFillColor(...GOLD);
    doc.roundedRect(tTagX, tTagY, tTagW, 4.5, 1, 1, 'F');
    doc.setTextColor(255, 255, 255);
    doc.text(targetTag, tTagX + tTagW / 2, tTagY + 3.1, { align: 'center' });
  } else {
    doc.setFillColor(255, 255, 255);
    doc.circle(dotX, dotY, 2.8, 'F');
    doc.setFillColor(...NAVY);
    doc.circle(dotX, dotY, 2.1, 'F');

    const tagText = `Posisi: X ${result.scoreX} | Y ${result.scoreY}`;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    const tagW = doc.getTextWidth(tagText) + 4;
    const clampedTagX = Math.max(gridX + 1, Math.min(gridX + gridW - tagW - 1, dotX - tagW / 2));
    const tagY = dotY - 7.5 < startY + 1 ? dotY + 3.5 : dotY - 7.5;

    doc.setFillColor(...NAVY);
    doc.roundedRect(clampedTagX, tagY, tagW, 4.6, 1, 1, 'F');
    doc.setTextColor(255, 255, 255);
    doc.text(tagText, clampedTagX + tagW / 2, tagY + 3.2, { align: 'center' });
  }

  return startY + gridH + 11;
}

export function exportTalentReportPdf(
  input: AsnSimulationInput,
  result: TalentMappingResult,
  checklist: MyAsnChecklistItem['id'][],
  eKinerjaPlan?: EKinerjaOperationalPlan | null,
  whatIfResult?: TalentMappingResult | null,
  eKinerjaWorkspace?: EkinerjaAssistantWorkspace | null,
  savedEkinerjaSummary?: SavedEkinerjaSummary | null,
  supplemental?: SupplementalProfile | null,
  simataWeights?: SimataWeightConfig | null,
): string {
  const activeSupplemental = supplemental ?? DEFAULT_SUPPLEMENTAL_PROFILE;
  const v221Eval = computeSimataV221Evaluation({
    input,
    supplemental: activeSupplemental,
    weights: simataWeights ?? DEFAULT_SIMATA_WEIGHTS,
  });
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentW = pageW - margin * 2;

  const printedDate = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  // Header
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageW, 27, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 27, pageW, 1.3, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(239, 224, 184);
  doc.text('LENTERA SIMATA  |  PORTAL PANDUAN & SIMULASI 9-BOX ASN', margin, 9);

  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('Laporan Profil Talenta 9-Box & Rencana Aksi e-Kinerja', margin, 16.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(210, 224, 240);
  doc.text(
    'Acuan: Kepka BKN No. 411/2025 · PermenPANRB No. 3/2020 & 20/2025 · PermenPANRB No. 6/2022',
    margin,
    22.5,
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(239, 224, 184);
  doc.text('Tanggal Cetak', pageW - margin, 12, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text(printedDate, pageW - margin, 17, { align: 'right' });

  let y = 34;

  const modeLabel =
    activeSupplemental.mappingMode === 'NILAI_DASAR'
      ? 'Nilai Dasar (Kesesuaian = 100)'
      : `Spesifik: ${activeSupplemental.jabatanTarget || 'Target'} (${
          activeSupplemental.rumpunSesuai ? 'Serumpun 100' : 'Tidak Serumpun 50'
        })`;

  // Identity & Summary Card
  const boxH = whatIfResult ? 38 : 34;
  doc.setFillColor(...SLATE_50);
  doc.setDrawColor(...SLATE_200);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, y, contentW, boxH, 2, 2, 'FD');

  const splitX = margin + contentW * 0.56;
  doc.line(splitX, y + 3, splitX, y + boxH - 3);

  const jabatanFull = `${input.statusAsn} - ${input.kelompokJabatan}${
    input.jenjangFungsional ? ` (${input.jenjangFungsional})` : ''
  } | Instansi ${input.tipeInstansi}`;

  const leftRows: [string, string][] = [
    ['Label Simulasi', input.label || '-'],
    ['Nama / Inisial', input.pegawaiName || '(Tidak dicantumkan)'],
    ['Status & Jabatan', jabatanFull],
    ['Mode Pemetaan', sanitizePdfText(modeLabel)],
    [
      'Asesmen',
      `${result.isEstimated ? 'Estimasi Mandiri' : 'Nilai Resmi BKN'} (Confidence ${result.confidenceScore}%)`,
    ],
  ];

  let ly = y + 6.2;
  leftRows.forEach(([k, v]) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...SLATE_600);
    doc.text(`${k}:`, margin + 3.5, ly);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...SLATE_900);
    const valLines = doc.splitTextToSize(sanitizePdfText(v), contentW * 0.56 - 30);
    doc.text(valLines[0] || '-', margin + 28, ly);
    ly += 5.7;
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...GOLD_DARK);
  doc.text(
    sanitizePdfText(`${result.boxInfo.zone.toUpperCase()} | ${v221Eval.anomalyAndStrategy.strategyType}`),
    splitX + 4,
    y + 7,
  );

  doc.setFontSize(11.5);
  doc.setTextColor(...NAVY);
  doc.text(`Kotak ${result.boxNumber} - ${result.boxInfo.shortTitle}`, splitX + 4, y + 13.5, {
    maxWidth: contentW * 0.44 - 6,
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...SLATE_900);
  doc.text(`Sumbu X: ${result.scoreX} (${result.levelX})  |  Sumbu Y: ${result.scoreY}`, splitX + 4, y + 21);
  doc.text(`Skor Talenta: ${result.talentScore}`, splitX + 4, y + 25.5);

  if (whatIfResult) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...GOLD_DARK);
    doc.text(
      `Target What-If: Kotak ${whatIfResult.boxNumber} (X: ${whatIfResult.scoreX} | Y: ${whatIfResult.scoreY})`,
      splitX + 4,
      y + 30.2,
    );
  }

  y += boxH + 6;

  // Section 1: 9-Box Vector Diagram
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...NAVY);
  doc.text('1. Pemetaan Koordinat pada Matriks 9-Box SIMATA', margin, y);
  y += 4;
  y = drawNineBoxVector(doc, margin, y, contentW, result, whatIfResult);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...SLATE_600);
  const summaryLines = doc.splitTextToSize(result.boxInfo.summary, contentW);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 3.8 + 4;

  // Section 2: Component Breakdown
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...NAVY);
  doc.text('2. Rincian Perhitungan Sumbu Y (Kinerja) & Sumbu X (Potensial)', margin, y);
  y += 2.5;

  const tableBody = [...result.breakdownY, ...result.breakdownX].map((row) => [
    sanitizePdfText(`[${row.axis}] ${row.label}`),
    sanitizePdfText(row.detailText),
    `${row.weightPercent}%`,
    String(row.rawScore),
    String(row.weightedScore),
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    tableWidth: contentW,
    head: [['Sumbu & Indikator', 'Kondisi Input', 'Bobot', 'Skor', 'Kontribusi']],
    body: tableBody,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.4,
      cellPadding: 2.2,
      textColor: SLATE_900,
      lineColor: SLATE_200,
      lineWidth: 0.2,
      overflow: 'linebreak',
      valign: 'middle',
    },
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      valign: 'middle',
    },
    columnStyles: {
      0: { cellWidth: 58 },
      1: { cellWidth: 74 },
      2: { halign: 'right', cellWidth: 15 },
      3: { halign: 'right', cellWidth: 15 },
      4: { halign: 'right', cellWidth: 20, fontStyle: 'bold' },
    },
    alternateRowStyles: { fillColor: SLATE_50 },
    didParseCell: (data) => {
      if (data.section === 'head' && data.column.index >= 2) {
        data.cell.styles.halign = 'right';
      }
    },
  });

  const getFinalY = () =>
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y + 40;

  y = getFinalY() + 7;
  if (y > pageH - 68) {
    doc.addPage();
    y = 18;
  }

  // Section 2B: Strategi Suksesi & Suplemen Profiling ProASN v2.2.1
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  doc.text('2B. Strategi Suksesi, Anomali SIASN & Suplemen Profiling ProASN (v2.2.1)', margin, y);
  y += 2.5;

  const dl = activeSupplemental.digitalLiteracy;
  const dlLine = `Indeks ${v221Eval.digitalSummary.average.toFixed(2)}/5.0 (${v221Eval.digitalSummary.tier}) - Skill ${normalizeDigitalLiteracyScore(dl.digitalSkill).toFixed(1)}, Culture ${normalizeDigitalLiteracyScore(dl.digitalCulture).toFixed(1)}, Ethic ${normalizeDigitalLiteracyScore(dl.digitalEthics).toFixed(1)}, Safety ${normalizeDigitalLiteracyScore(dl.digitalSafety).toFixed(1)}`;
  const riasecTop3 = v221Eval.riasecSummary.ranked
    .slice(0, 3)
    .map((r) => `${r.key} (${r.name}: ${r.score})`)
    .join(', ');

  const v221Rows: [string, string][] = [
    [
      'Mode Pemetaan & Kategori',
      sanitizePdfText(`${modeLabel} | Flag: ${v221Eval.anomalyAndStrategy.strategyType}`),
    ],
    [
      'Rekomendasi Suksesi',
      sanitizePdfText(
        `${v221Eval.anomalyAndStrategy.strategyTitle} - ${v221Eval.anomalyAndStrategy.strategySummary}`,
      ),
    ],
    ['Literasi Digital (Skala 1-5)', sanitizePdfText(dlLine)],
    [
      'Minat Holland (RIASEC)',
      sanitizePdfText(`Top-3 Kode: ${v221Eval.riasecSummary.topCode} (${riasecTop3})`),
    ],
  ];

  if (v221Eval.anomalyAndStrategy.isSeniorBox1Anomaly) {
    v221Rows.unshift([
      'ALERT ANOMALI SIASN',
      sanitizePdfText(
        `${v221Eval.anomalyAndStrategy.anomalyTitle ?? ''} ${v221Eval.anomalyAndStrategy.anomalyMessage ?? ''}`,
      ),
    ]);
  }

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    tableWidth: contentW,
    head: [['Parameter v2.2.1', 'Ringkasan Evaluasi & Profiling']],
    body: v221Rows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.3,
      cellPadding: 2.1,
      textColor: SLATE_900,
      lineColor: SLATE_200,
      lineWidth: 0.2,
      overflow: 'linebreak',
    },
    headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 46, fontStyle: 'bold' },
      1: { cellWidth: contentW - 46 },
    },
  });

  y = getFinalY() + 7;
  if (y > pageH - 68) {
    doc.addPage();
    y = 18;
  }

  // Section 3: Top 3 Quick Wins IDP
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...NAVY);
  doc.text('3. Top 3 Quick Wins IDP (Model 70:20:10 - Marginal Gain per Effort)', margin, y);
  y += 2.5;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Prioritas & Upaya', 'Langkah Aksi & Rujukan', 'Estimasi Dampak']],
    body: result.idpRecommendations.map((rec, idx) => [
      `${idx + 1}. ${rec.title}\n(${rec.priority} | ${rec.effortLevel})`,
      `${rec.action}\nMetode: ${rec.method702010} | Rujukan: ${rec.myAsnLink}`,
      rec.estimatedGain,
    ]),
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.4,
      cellPadding: 2.3,
      textColor: SLATE_900,
      lineColor: SLATE_200,
      lineWidth: 0.2,
    },
    headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 52, fontStyle: 'bold' },
      1: { cellWidth: 92 },
      2: { cellWidth: 38, textColor: GOLD_DARK, fontStyle: 'bold' },
    },
  });

  y = getFinalY() + 8;
  if (y > pageH - 60) {
    doc.addPage();
    y = 18;
  }

  // Section 4: MyASN Checklist
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...NAVY);
  doc.text(
    `4. Daftar Cek Pemutakhiran Data MyASN / SIASN & e-Kinerja (${checklist.length}/${MYASN_CHECKLIST_ITEMS.length})`,
    margin,
    y,
  );
  y += 2.5;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Status', 'Item Verifikasi Data Profil ASN', 'Layanan', 'Dampak Sumbu']],
    body: MYASN_CHECKLIST_ITEMS.map((item) => [
      checklist.includes(item.id) ? 'SUDAH' : 'BELUM',
      item.title,
      item.platform,
      item.axisImpact,
    ]),
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.3,
      cellPadding: 2,
      textColor: SLATE_900,
      lineColor: SLATE_200,
      lineWidth: 0.2,
    },
    headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 96 },
      2: { cellWidth: 32 },
      3: { cellWidth: 36 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 0) {
        data.cell.styles.textColor =
          data.cell.raw === 'SUDAH' ? [21, 128, 61] : [180, 83, 9];
      }
    },
  });

  // Section 5: Lampiran Operasional e-Kinerja (RHK, Evidence & Dialog Kinerja)
  if (eKinerjaPlan) {
    doc.addPage();
    y = 18;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...GOLD_DARK);
    doc.text('LAMPIRAN OPERASIONAL E-KINERJA BKN (PERMENPANRB 6/2022 & PERBKN 2/2026)', margin, y);
    y += 5;

    doc.setFontSize(11);
    doc.setTextColor(...NAVY);
    doc.text(
      `5. Panduan RHK, Bukti Dukung & Dialog Kinerja — Jabatan ${eKinerjaPlan.jobGroup}`,
      margin,
      y,
    );
    y += 3;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['RHK & Indikator', 'Standar Baik vs Target Sangat Baik', 'Rencana Aksi Periodik']],
      body: eKinerjaPlan.rhkTemplates.map((t) => [
        `[RHK ${t.category}] ${t.title}\n${t.rhkStatement}\n\nKuantitas: ${t.indicators.kuantitas}\nKualitas: ${t.indicators.kualitas}\nWaktu: ${t.indicators.waktu}`,
        `Standar Baik:\n${t.standardBaikCriteria}\n\nTarget Sangat Baik:\n${t.exceedingSangatBaikCriteria}`,
        t.periodicActionPlan.map((step, i) => `${i + 1}. ${step}`).join('\n'),
      ]),
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.2,
        cellPadding: 2.2,
        textColor: SLATE_900,
        lineColor: SLATE_200,
        lineWidth: 0.2,
      },
      headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 66 },
        1: { cellWidth: 58 },
        2: { cellWidth: 58 },
      },
    });

    y = getFinalY() + 7;
    if (y > pageH - 65) {
      doc.addPage();
      y = 18;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...NAVY);
    doc.text('5B. Daftar Bukti Dukung (Evidence Packaging — Pengisian Eviden e-Kinerja)', margin, y);
    y += 2.5;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Dokumen Bukti Dukung', 'Format & Isi', 'Menu Unggah']],
      body: eKinerjaPlan.evidenceChecklist.map((ev) => [
        `${ev.documentName}\n(${ev.leverLabel})`,
        ev.formatHint,
        ev.uploadDestination,
      ]),
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.2,
        cellPadding: 2,
        textColor: SLATE_900,
        lineColor: SLATE_200,
        lineWidth: 0.2,
      },
      headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 62, fontStyle: 'bold' },
        1: { cellWidth: 72 },
        2: { cellWidth: 48 },
      },
    });

    y = getFinalY() + 7;
    if (y > pageH - 55) {
      doc.addPage();
      y = 18;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...NAVY);
    doc.text('5C. Kartu Persiapan Dialog Kinerja (Awal Periode & Evaluasi Periodik)', margin, y);
    y += 2.5;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Fase Dialog', 'Topik & Poin Diskusi', 'Target Kesepakatan']],
      body: [
        ...eKinerjaPlan.dialogKinerjaPrompts.awalPeriode.map((p) => [
          'Awal Periode',
          `${p.topic}: ${p.talkingPoint}`,
          p.expectedOutput,
        ]),
        ...eKinerjaPlan.dialogKinerjaPrompts.evaluasiPeriodik.map((p) => [
          'Evaluasi Periodik',
          `${p.topic}: ${p.talkingPoint}`,
          p.expectedOutput,
        ]),
      ],
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.2,
        cellPadding: 2,
        textColor: SLATE_900,
        lineColor: SLATE_200,
        lineWidth: 0.2,
      },
      headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 30, fontStyle: 'bold' },
        1: { cellWidth: 96 },
        2: { cellWidth: 56 },
      },
    });

    // Sub-bagian 5D, 5E, 5F: Ringkasan Indeks Bukti Dukung, Rekap Realisasi & Deviasi, serta Tindak Lanjut & Kalibrasi IDP
    if (eKinerjaWorkspace) {
      const evidenceSummary = summarizeValidEvidenceForCutoff(eKinerjaWorkspace.evidenceIndex);
      const auditedRhkCount = eKinerjaWorkspace.rhkList.filter(
        (r) => auditRhkDraft(r).auditPassed,
      ).length;

      y = getFinalY() + 7;
      if (y > pageH - 65) {
        doc.addPage();
        y = 18;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...NAVY);
      doc.text(
        `5D. Ringkasan Indeks Bukti Dukung — ${eKinerjaWorkspace.period.periodName} (${eKinerjaWorkspace.period.year})`,
        margin,
        y,
      );
      y += 4;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(...SLATE_600);
      doc.text(
        `Cutoff: ${eKinerjaWorkspace.period.cutoffDate} | RHK Lulus Audit: ${auditedRhkCount}/${eKinerjaWorkspace.rhkList.length} | Bukti Sah: ${evidenceSummary.validCount} | Draf/Revisi Diabaikan: ${evidenceSummary.excludedDraftOrRevisionItems.length} | Duplikasi Dicegah: ${evidenceSummary.duplicateExcludedItems.length} | Pasca-Cutoff: ${evidenceSummary.postCutoffItems.length}`,
        margin,
        y,
      );
      y += 2.5;

      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin, bottom: 18 },
        head: [['Kode', 'RHK', 'Nama Berkas Terstandar', 'Status', 'Tautan', 'Cutoff']],
        body:
          eKinerjaWorkspace.evidenceIndex.length > 0
            ? eKinerjaWorkspace.evidenceIndex.map((ev) => [
                ev.evidenceCode,
                ev.rhkCode,
                `${ev.standardizedFileName} (${ev.version})`,
                ev.status.replace('_', ' '),
                ev.linkTestedByReviewer ? 'Lolos' : 'Belum diuji',
                evidenceSummary.validCodes.includes(ev.evidenceCode)
                  ? 'Sah'
                  : ev.postCutoffNote
                    ? 'Pasca-Cutoff'
                    : 'Diabaikan',
              ])
            : [['-', '-', 'Belum ada dokumen pada indeks bukti dukung.', '-', '-', '-']],
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 7,
          cellPadding: 1.9,
          textColor: SLATE_900,
          lineColor: SLATE_200,
          lineWidth: 0.2,
        },
        headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: 'bold' },
        columnStyles: {
          0: { cellWidth: 18, fontStyle: 'bold' },
          1: { cellWidth: 18 },
          2: { cellWidth: 78 },
          3: { cellWidth: 22 },
          4: { cellWidth: 22 },
          5: { cellWidth: 24, fontStyle: 'bold' },
        },
      });

      y = getFinalY() + 7;
      if (y > pageH - 65) {
        doc.addPage();
        y = 18;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...NAVY);
      doc.text(
        `5E. Rekap Realisasi & Deviasi Periode (${eKinerjaWorkspace.period.periodName})`,
        margin,
        y,
      );
      y += 2.5;

      const deviationBody = eKinerjaWorkspace.rhkList.map((rhk) => {
        const evForRhk = summarizeValidEvidenceForCutoff(
          eKinerjaWorkspace.evidenceIndex,
          rhk.rhkCode,
        );
        const postEval = eKinerjaWorkspace.postEvaluations.find(
          (pe) => pe.rhkCode.trim().toUpperCase() === rhk.rhkCode.trim().toUpperCase(),
        );
        const realizedVal =
          postEval !== undefined ? postEval.realizedValueAtCutoff : evForRhk.validCount;
        const dev = calculateRealizationDeviation({
          targetValue: rhk.targetValue,
          realizedValueAtCutoff: realizedVal,
          unitMeasure: rhk.unitMeasure,
        });
        const predicateText = `${postEval?.officialPredicate || 'Baik'}${
          postEval?.objectionFiledPerBkn2_2026 ? ' (Keberatan Pasal 12)' : ''
        }`;
        return [
          `${rhk.rhkCode} - ${rhk.outcomeStatement}`,
          `${rhk.targetValue} ${rhk.unitMeasure}`,
          `${dev.realizedValueAtCutoff} ${rhk.unitMeasure}`,
          dev.formattedRatio,
          dev.formattedDeviation,
          predicateText,
        ];
      });

      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin, bottom: 18 },
        head: [['RHK & Rumusan Hasil', 'Target', 'Realisasi', 'Rasio', 'Deviasi', 'Predikat']],
        body: deviationBody.length > 0 ? deviationBody : [['-', '-', '-', '-', '-', '-']],
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 7,
          cellPadding: 1.9,
          textColor: SLATE_900,
          lineColor: SLATE_200,
          lineWidth: 0.2,
        },
        headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: 'bold' },
        columnStyles: {
          0: { cellWidth: 68 },
          1: { cellWidth: 20, halign: 'right' },
          2: { cellWidth: 20, halign: 'right' },
          3: { cellWidth: 16, halign: 'right', fontStyle: 'bold' },
          4: { cellWidth: 26, halign: 'right' },
          5: { cellWidth: 32, fontStyle: 'bold' },
        },
      });

      y = getFinalY() + 7;
      if (y > pageH - 60) {
        doc.addPage();
        y = 18;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...NAVY);
      doc.text(
        '5F. Rencana Tindak Lanjut, Kalibrasi IDP & Status Sinkronisasi SIASN',
        margin,
        y,
      );
      y += 2.5;

      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin, bottom: 18 },
        head: [['RHK', 'Tindakan Perbaikan & Kalibrasi IDP', 'PIC & Tenggat', 'Sinkronisasi SIASN']],
        body:
          eKinerjaWorkspace.postEvaluations.length > 0
            ? eKinerjaWorkspace.postEvaluations.map((ev) => [
                ev.rhkCode,
                ev.correctiveAction || 'Belum diisi.',
                `${ev.correctiveOwner || '-'}\nTenggat: ${ev.correctiveDeadline || '-'}`,
                `MyASN: ${ev.myAsnSynced ? 'Ya' : 'Belum'}\nAK JF: ${ev.jfCreditConverted ? 'Ya' : 'Belum'}\nTPP: ${ev.tppVerified ? 'Ya' : 'Belum'}`,
              ])
            : [['-', 'Belum ada catatan rencana tindak lanjut.', '-', '-']],
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 7.1,
          cellPadding: 2,
          textColor: SLATE_900,
          lineColor: SLATE_200,
          lineWidth: 0.2,
        },
        headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: 'bold' },
        columnStyles: {
          0: { cellWidth: 18, fontStyle: 'bold' },
          1: { cellWidth: 88 },
          2: { cellWidth: 38 },
          3: { cellWidth: 38 },
        },
      });
    } else if (savedEkinerjaSummary) {
      y = getFinalY() + 7;
      if (y > pageH - 55) {
        doc.addPage();
        y = 18;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...NAVY);
      doc.text(
        `5D. Ringkasan Tersimpan Siklus e-Kinerja — ${savedEkinerjaSummary.periodName} (${savedEkinerjaSummary.year})`,
        margin,
        y,
      );
      y += 2.5;

      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin, bottom: 18 },
        head: [['Periode & Cutoff', 'Audit RHK & Realisasi', 'Kode Bukti Sah', 'Sinkronisasi SIASN']],
        body: [
          [
            `${savedEkinerjaSummary.periodName} (${savedEkinerjaSummary.periodType})\nCutoff: ${savedEkinerjaSummary.cutoffDate}`,
            `RHK Lulus Audit: ${savedEkinerjaSummary.auditedRhkCount}/${savedEkinerjaSummary.totalRhkCount}\nRasio Realisasi: ${savedEkinerjaSummary.realizationRatioPercent}%`,
            savedEkinerjaSummary.validEvidenceCodes.length > 0
              ? savedEkinerjaSummary.validEvidenceCodes.join(', ')
              : 'Belum ada bukti sah tercatat',
            `MyASN: ${savedEkinerjaSummary.myAsnSynced ? 'Ya' : 'Belum'} | AK JF: ${savedEkinerjaSummary.jfCreditConverted ? 'Ya' : 'Belum'} | TPP: ${savedEkinerjaSummary.tppVerified ? 'Ya' : 'Belum'}`,
          ],
        ],
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 7.2,
          cellPadding: 2,
          textColor: SLATE_900,
          lineColor: SLATE_200,
          lineWidth: 0.2,
        },
        headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: 'bold' },
      });
    }
  }

  // Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...SLATE_200);
    doc.setLineWidth(0.25);
    doc.line(margin, pageH - 13, pageW - margin, pageH - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(...SLATE_600);
    doc.text(
      'Catatan: Simulasi edukatif mandiri acuan Kepka BKN No. 411/2025 & PermenPANRB 20/2025. Penetapan resmi mengacu pada SIMATA BKN & PPK.',
      margin,
      pageH - 7.8,
    );
    doc.text(`Halaman ${p} dari ${totalPages}`, pageW - margin, pageH - 7.8, { align: 'right' });
  }

  const dateStamp = new Date().toISOString().slice(0, 10);
  const nameSlug = sanitizeFilenamePart(input.pegawaiName || input.kelompokJabatan);
  const fileName = `Laporan_SIMATA_9Box_${nameSlug}_${dateStamp}.pdf`;

  doc.save(fileName);
  return fileName;
}

export function exportAuthorizedUsersPdf(
  users: AuthorizedUserRecord[],
  printedBy: { name: string; email: string },
): string {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentW = pageW - margin * 2;

  const printedDate = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());

  const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  // Institutional Header
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageW, 26, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 26, pageW, 1.3, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(239, 224, 184);
  doc.text('LENTERA SIMATA  |  PANEL ADMINISTRATOR KONTROL AKSES PORTAL', margin, 9);

  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('Daftar Akun Terdaftar — Akses Terbatas Lentera SIMATA', margin, 16.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(210, 224, 240);
  doc.text(
    'Hanya alamat email Google berstatus Aktif dalam daftar ini yang dapat masuk dan menggunakan aplikasi.',
    margin,
    22,
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(239, 224, 184);
  doc.text('Waktu Cetak', pageW - margin, 11.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(255, 255, 255);
  doc.text(printedDate, pageW - margin, 16.5, { align: 'right' });

  // 4 Summary Metric Boxes
  const totalCount = users.length;
  const activeCount = users.filter((u) => u.status === 'active').length;
  const revokedCount = users.filter((u) => u.status === 'revoked').length;
  const adminCount = users.filter((u) => u.role === 'admin' && u.status === 'active').length;

  const summaryItems: { label: string; value: number; color: [number, number, number] }[] = [
    { label: 'Total Akun Terdaftar', value: totalCount, color: NAVY },
    { label: 'Status Aktif', value: activeCount, color: [21, 128, 61] },
    { label: 'Status Nonaktif', value: revokedCount, color: [180, 83, 9] },
    { label: 'Administrator Aktif', value: adminCount, color: GOLD_DARK },
  ];

  const cardGap = 4;
  const cardW = (contentW - cardGap * 3) / 4;
  const cardY = 32;
  const cardH = 16;

  summaryItems.forEach((item, idx) => {
    const cx = margin + idx * (cardW + cardGap);
    doc.setFillColor(...SLATE_50);
    doc.setDrawColor(...SLATE_200);
    doc.setLineWidth(0.3);
    doc.roundedRect(cx, cardY, cardW, cardH, 1.8, 1.8, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...SLATE_600);
    doc.text(item.label, cx + 3.5, cardY + 5.8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...item.color);
    doc.text(String(item.value), cx + 3.5, cardY + 13);
  });

  // Table of Registered Users
  const tableBody = users.map((u, idx) => {
    const isSuper = isSuperAdminEmail(u.email);
    const roleLabel = isSuper
      ? 'Admin Utama'
      : u.role === 'admin'
        ? 'Administrator'
        : 'Pengguna ASN';
    const statusLabel = u.status === 'active' ? 'Aktif' : 'Nonaktif';
    const updatedLabel = shortDateFormatter.format(new Date(u.updatedAtMs));

    return [
      String(idx + 1),
      u.fullName || '-',
      u.email,
      u.unitKerja || '-',
      roleLabel,
      statusLabel,
      updatedLabel,
      u.notes || '-',
    ];
  });

  autoTable(doc, {
    startY: cardY + cardH + 6,
    margin: { left: margin, right: margin, bottom: 18 },
    head: [['No', 'Nama Pegawai', 'Email Google', 'Unit Kerja', 'Peran', 'Status', 'Diperbarui', 'Catatan']],
    body: tableBody,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: SLATE_900,
      lineColor: SLATE_200,
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: SLATE_50,
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 44, fontStyle: 'bold' },
      2: { cellWidth: 56 },
      3: { cellWidth: 42 },
      4: { cellWidth: 26, halign: 'center', fontStyle: 'bold' },
      5: { cellWidth: 20, halign: 'center', fontStyle: 'bold' },
      6: { cellWidth: 24, halign: 'center' },
      7: { cellWidth: 47 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 5) {
        data.cell.styles.textColor =
          data.cell.raw === 'Aktif' ? [21, 128, 61] : [180, 83, 9];
      }
      if (data.section === 'body' && data.column.index === 4) {
        const raw = String(data.cell.raw || '');
        if (raw.includes('Admin')) {
          data.cell.styles.textColor = GOLD_DARK;
        }
      }
    },
  });

  // Footer on every page
  const totalPages = doc.getNumberOfPages();
  const printerLabel = `Dicetak oleh Administrator: ${printedBy.name || 'Admin'} (${printedBy.email || '-'})`;

  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...SLATE_200);
    doc.setLineWidth(0.25);
    doc.line(margin, pageH - 12, pageW - margin, pageH - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...SLATE_600);
    doc.text(printerLabel, margin, pageH - 7);
    doc.text(`Halaman ${p} dari ${totalPages}`, pageW - margin, pageH - 7, { align: 'right' });
  }

  const dateStamp = new Date().toISOString().slice(0, 10);
  const fileName = `Daftar_Akun_Lentera_SIMATA_${dateStamp}.pdf`;
  doc.save(fileName);
  return fileName;
}

