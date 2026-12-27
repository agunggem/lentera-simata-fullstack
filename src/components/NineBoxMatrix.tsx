import React from 'react';
import { GRID_BOX_ORDER, NINE_BOX_DEFINITIONS } from '../lib/simataEngine';

export interface MatrixPoint {
  scoreX: number;
  scoreY: number;
  boxNumber: number;
  label: string;
}

interface NineBoxMatrixProps {
  selectedBox?: number;
  onSelectBox?: (boxNumber: number) => void;
  primaryPoint?: MatrixPoint | null;
  secondaryPoint?: MatrixPoint | null;
  compact?: boolean;
  interactive?: boolean;
}

/**
 * Maps a raw score (0..100) into exact percentage coordinate inside the 3 bands
 * with slight inner inset so boundary values (60.0 or 80.0) sit cleanly inside their target box:
 * Band 0: 0..<60  -> 2.5%..31.0%
 * Band 1: 60..<80 -> 35.8%..64.2%
 * Band 2: 80..100 -> 69.0%..97.5%
 */
function scoreToBandPercent(score: number): number {
  const s = Math.max(0, Math.min(100, score));
  if (s < 60) {
    return 2.5 + (s / 60) * 28.5;
  }
  if (s < 80) {
    return 35.8 + ((s - 60) / 20) * 28.4;
  }
  return 69.0 + ((s - 80) / 20) * 28.5;
}

function getBoxSurfaceClasses(
  boxNumber: number,
  isSelected: boolean,
  isHighlightedPoint: boolean,
): string {
  const isTalentPool = boxNumber >= 7;
  const isMid = boxNumber >= 4 && boxNumber <= 6;

  if (isSelected) {
    if (isTalentPool) {
      return 'bg-[#FDFBF4] border-[#B4861C] ring-2 ring-[#B4861C]/30';
    }
    return 'bg-[#F3F7FB] border-[#0F2744] ring-2 ring-[#0F2744]/20';
  }

  if (isHighlightedPoint) {
    return isTalentPool
      ? 'bg-[#FDFBF4] border-[#C99724]'
      : 'bg-[#F3F7FB] border-[#1F4A7D]';
  }

  if (boxNumber === 9) {
    return 'bg-[#FDFBF4]/75 border-[#E5D29F] hover:border-[#B4861C]';
  }
  if (isTalentPool) {
    return 'bg-[#FAF8F2]/65 border-[#E7DEC4] hover:border-[#B4861C]';
  }
  if (isMid) {
    return 'bg-white border-slate-200 hover:border-[#1F4A7D]';
  }
  return 'bg-slate-50/85 border-slate-200 hover:border-slate-400';
}

function getZoneTextClass(boxNumber: number): string {
  if (boxNumber >= 7) return 'text-[#8A6411]';
  if (boxNumber >= 4) return 'text-[#17375E]';
  return 'text-slate-600';
}

const Y_ROW_LABELS = [
  { title: 'Di Atas Ekspektasi', range: '>= 80' },
  { title: 'Sesuai Ekspektasi', range: '60 – <80' },
  { title: 'Di Bawah Ekspektasi', range: '< 60' },
];

const X_COL_LABELS = [
  { title: 'Potensial Rendah', range: '< 60' },
  { title: 'Potensial Menengah', range: '60 – <80' },
  { title: 'Potensial Tinggi', range: '>= 80' },
];

export const NineBoxMatrix: React.FC<NineBoxMatrixProps> = ({
  selectedBox,
  onSelectBox,
  primaryPoint,
  secondaryPoint,
  compact = false,
  interactive = true,
}) => {
  const primaryX = primaryPoint ? scoreToBandPercent(primaryPoint.scoreX) : null;
  const primaryY = primaryPoint ? 100 - scoreToBandPercent(primaryPoint.scoreY) : null;

  const secondaryX = secondaryPoint ? scoreToBandPercent(secondaryPoint.scoreX) : null;
  const secondaryY = secondaryPoint ? 100 - scoreToBandPercent(secondaryPoint.scoreY) : null;

  const dx = primaryX !== null && secondaryX !== null ? secondaryX - primaryX : 0;
  const dy = primaryY !== null && secondaryY !== null ? secondaryY - primaryY : 0;
  const dist = Math.hypot(dx, dy);
  const hasDeltaLine =
    primaryX !== null &&
    primaryY !== null &&
    secondaryX !== null &&
    secondaryY !== null &&
    dist > 1.2;

  const arrowAngleDeg = hasDeltaLine ? (Math.atan2(dy, dx) * 180) / Math.PI : 0;

  return (
    <div className="w-full">
      {/* Top Axis Summary Line */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-slate-600">
        <span className="font-semibold text-[#0F2744]">
          Sumbu Vertikal (Y): Kinerja · Sumbu Horizontal (X): Potensial
        </span>
        <div className="flex flex-wrap items-center gap-3.5 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-xs bg-[#FBF5E6] border border-[#B4861C]" />
            <span>Kotak 7–9: Talent Pool</span>
          </span>
          {primaryPoint && (
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#0F2744]" />
              <span>{primaryPoint.label}</span>
            </span>
          )}
          {secondaryPoint && (
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#B4861C]" />
              <span>{secondaryPoint.label}</span>
            </span>
          )}
        </div>
      </div>

      {/* Main Matrix Grid with Y Labels */}
      <div
        className={`grid items-stretch ${
          compact
            ? 'grid-cols-[68px_1fr] sm:grid-cols-[88px_1fr] gap-2'
            : 'grid-cols-[80px_1fr] sm:grid-cols-[118px_1fr] gap-2 sm:gap-3'
        }`}
      >
        {/* Y-Axis Labels Column */}
        <div className="grid grid-rows-3 gap-2">
          {Y_ROW_LABELS.map((row) => (
            <div
              key={row.title}
              className="flex flex-col justify-center items-end text-right pr-1 sm:pr-2"
            >
              <span
                className={`font-semibold text-[#0F2744] leading-tight ${
                  compact ? 'text-[10px] sm:text-[11px]' : 'text-[11px] sm:text-xs'
                }`}
              >
                {row.title}
              </span>
              <span
                className={`font-mono tabular-nums text-slate-500 mt-0.5 ${
                  compact ? 'text-[10px]' : 'text-[11px]'
                }`}
              >
                {row.range}
              </span>
            </div>
          ))}
        </div>

        {/* 3x3 Interactive Grid + Coordinate Overlay */}
        <div className="relative">
          <div className="grid grid-cols-3 grid-rows-3 gap-2">
            {GRID_BOX_ORDER.flat().map((boxNum) => {
              const def = NINE_BOX_DEFINITIONS[boxNum];
              const isSelected = selectedBox === boxNum;
              const isPrimaryHere = primaryPoint?.boxNumber === boxNum;
              const isSecondaryHere = secondaryPoint?.boxNumber === boxNum;
              const surfaceClass = getBoxSurfaceClasses(
                boxNum,
                isSelected,
                isPrimaryHere || isSecondaryHere,
              );
              const zoneTag =
                boxNum >= 7 ? 'Talent Pool' : boxNum >= 4 ? 'Pengembangan' : 'Pembinaan';

              const content = (
                <>
                  <div
                    className={
                      compact
                        ? 'flex flex-col items-start gap-0.5 w-full'
                        : 'flex flex-wrap items-baseline justify-between gap-x-1.5 gap-y-0.5 w-full'
                    }
                  >
                    <span
                      className={`font-display font-bold tabular-nums whitespace-nowrap shrink-0 ${
                        compact ? 'text-xs' : 'text-sm sm:text-[15px]'
                      } text-[#0F2744]`}
                    >
                      Kotak {boxNum}
                    </span>
                    <span
                      className={`font-semibold whitespace-nowrap ${
                        compact ? 'text-[9.5px] leading-tight' : 'text-[10px]'
                      } ${getZoneTextClass(boxNum)}`}
                    >
                      {zoneTag}
                    </span>
                  </div>
                  <p
                    className={`mt-1.5 text-left leading-snug text-slate-700 ${
                      compact ? 'text-[10px] line-clamp-2' : 'text-xs'
                    }`}
                  >
                    {def.shortTitle}
                  </p>
                  {!compact && (
                    <div className="mt-auto pt-2 text-[11px] text-slate-500 flex items-center justify-between w-full">
                      <span>
                        {isSecondaryHere && secondaryPoint
                          ? 'Proyeksi Target'
                          : isPrimaryHere && primaryPoint
                            ? 'Posisi Saat Ini'
                            : ''}
                      </span>
                    </div>
                  )}
                </>
              );

              if (interactive && onSelectBox) {
                return (
                  <button
                    key={boxNum}
                    type="button"
                    onClick={() => onSelectBox(boxNum)}
                    aria-pressed={isSelected}
                    aria-label={`Kotak ${boxNum}, ${def.shortTitle}, ${def.officialLabel}`}
                    className={`flex flex-col justify-between text-left border rounded-lg transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2744] cursor-pointer overflow-hidden ${
                      compact ? 'min-h-[84px] p-2' : 'min-h-[108px] sm:min-h-[124px] p-3 sm:p-3.5'
                    } ${surfaceClass}`}
                  >
                    {content}
                  </button>
                );
              }

              return (
                <div
                  key={boxNum}
                  className={`flex flex-col justify-between text-left border rounded-lg overflow-hidden ${
                    compact ? 'min-h-[84px] p-2' : 'min-h-[108px] sm:min-h-[124px] p-3 sm:p-3.5'
                  } ${surfaceClass}`}
                >
                  {content}
                </div>
              );
            })}
          </div>

          {/* Non-distorted Connector Trajectory Line Overlay */}
          {hasDeltaLine &&
            primaryX !== null &&
            primaryY !== null &&
            secondaryX !== null &&
            secondaryY !== null && (
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full overflow-visible z-10"
                aria-hidden="true"
              >
                <line
                  x1={primaryX}
                  y1={primaryY}
                  x2={secondaryX}
                  y2={secondaryY}
                  stroke="#B4861C"
                  strokeWidth="2.4"
                  strokeDasharray="5 3"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            )}

          {/* Primary Point Marker */}
          {primaryPoint && primaryX !== null && primaryY !== null && (
            <div
              className="pointer-events-none absolute w-0 h-0 z-20 transition-all duration-200"
              style={{ left: `${primaryX}%`, top: `${primaryY}%` }}
            >
              <div className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[#0F2744] border-2 border-white shadow-sm" />
              <div
                className={`absolute top-2.5 px-1.5 py-0.5 rounded bg-[#0F2744] text-white text-[10px] font-mono tabular-nums whitespace-nowrap shadow-xs ${
                  primaryX > 76
                    ? 'right-0'
                    : primaryX < 24
                      ? 'left-0'
                      : '-translate-x-1/2 left-0'
                }`}
              >
                X:{primaryPoint.scoreX} · Y:{primaryPoint.scoreY}
              </div>
            </div>
          )}

          {/* Secondary (What-If) Point Marker + Direction Arrowhead */}
          {secondaryPoint && secondaryX !== null && secondaryY !== null && (
            <div
              className="pointer-events-none absolute w-0 h-0 z-30 transition-all duration-200"
              style={{ left: `${secondaryX}%`, top: `${secondaryY}%` }}
            >
              {hasDeltaLine && (
                <div
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ transform: `translate(-50%, -50%) rotate(${arrowAngleDeg}deg)` }}
                >
                  <div className="w-0 h-0 -translate-x-3 border-y-[5px] border-y-transparent border-l-[8px] border-l-[#B4861C]" />
                </div>
              )}
              <div className="absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#B4861C] border-2 border-white shadow-sm ring-2 ring-[#B4861C]/30" />
              <div
                className={`absolute bottom-3 px-1.5 py-0.5 rounded bg-[#B4861C] text-white text-[10px] font-mono tabular-nums whitespace-nowrap shadow-xs ${
                  secondaryX > 72
                    ? 'right-0'
                    : secondaryX < 28
                      ? 'left-0'
                      : '-translate-x-1/2 left-0'
                }`}
              >
                Target X:{secondaryPoint.scoreX} · Y:{secondaryPoint.scoreY}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* X-Axis Labels Row */}
      <div
        className={`grid mt-2.5 ${
          compact
            ? 'grid-cols-[68px_1fr] sm:grid-cols-[88px_1fr] gap-2'
            : 'grid-cols-[80px_1fr] sm:grid-cols-[118px_1fr] gap-2 sm:gap-3'
        }`}
      >
        <div />
        <div className="grid grid-cols-3 gap-2">
          {X_COL_LABELS.map((col) => (
            <div key={col.title} className="text-center">
              <div
                className={`font-semibold text-[#0F2744] leading-tight ${
                  compact ? 'text-[10px] sm:text-[11px]' : 'text-[11px] sm:text-xs'
                }`}
              >
                {col.title}
              </div>
              <div
                className={`font-mono tabular-nums text-slate-500 mt-0.5 ${
                  compact ? 'text-[10px]' : 'text-[11px]'
                }`}
              >
                {col.range}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
