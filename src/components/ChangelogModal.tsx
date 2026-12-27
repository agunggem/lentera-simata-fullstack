import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import {
  APP_RELEASE_DATE,
  APP_SERIES_NAME,
  APP_VERSION,
  CHANGELOG_RELEASES,
  CHANGE_CATEGORY_LABELS,
  formatChangelogAsPlainText,
  type ChangeCategory,
} from '../lib/changelog';

interface ChangelogModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type CategoryFilter = 'semua' | ChangeCategory;

const FILTER_OPTIONS: { id: CategoryFilter; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'fitur', label: 'Fitur' },
  { id: 'keamanan', label: 'Keamanan' },
  { id: 'perbaikan', label: 'Perbaikan' },
];

const CATEGORY_TEXT_STYLE: Record<ChangeCategory, string> = {
  fitur: 'text-[#0F2744]',
  keamanan: 'text-[#8A6411]',
  perbaikan: 'text-emerald-800',
};

export const ChangelogModal: React.FC<ChangelogModalProps> = ({ isOpen, onClose }) => {
  const [filter, setFilter] = useState<CategoryFilter>('semua');
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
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

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const filteredReleases = useMemo(() => {
    if (filter === 'semua') return CHANGELOG_RELEASES;
    return CHANGELOG_RELEASES.map((release) => ({
      ...release,
      changes: release.changes.filter((item) => item.category === filter),
    })).filter((release) => release.changes.length > 0);
  }, [filter]);

  const totalChangesCount = useMemo(
    () => CHANGELOG_RELEASES.reduce((sum, release) => sum + release.changes.length, 0),
    [],
  );

  const handleCopyChangelog = async () => {
    try {
      await navigator.clipboard.writeText(formatChangelogAsPlainText(CHANGELOG_RELEASES));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#09182B]/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="changelog-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] bg-white rounded-xl border border-slate-200 shadow-xl flex flex-col overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-5 bg-[#0F2744] text-white border-b border-[#1A3B63] flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-[#EFE0B8] font-mono tabular-nums">
              {APP_SERIES_NAME} · v{APP_VERSION} · Diperbarui {APP_RELEASE_DATE}
            </div>
            <h2
              id="changelog-modal-title"
              className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white headline-balance"
            >
              Versi Aplikasi &amp; Riwayat Pembaruan
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela Versi dan Changelog"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#17375E] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary & Filter Toolbar */}
        <div className="px-6 py-4 bg-[#F8FAFC] border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
            {FILTER_OPTIONS.map((option) => {
              const active = filter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setFilter(option.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#0F2744] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F2744]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4 text-xs text-slate-600">
            <span className="font-mono tabular-nums whitespace-nowrap">
              {CHANGELOG_RELEASES.length} rilis · {totalChangesCount} catatan
            </span>
            <button
              type="button"
              onClick={() => void handleCopyChangelog()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F2744] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>Salin Ringkasan</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Scrollable Release Timeline */}
        <div className="flex-1 overflow-y-auto px-6 py-6 divide-y divide-slate-200">
          {filteredReleases.map((release, index) => (
            <section
              key={release.version}
              className={index === 0 ? 'pb-6' : 'py-6'}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs text-slate-500 font-mono tabular-nums">
                  <span className="text-sm font-semibold text-[#0F2744]">
                    v{release.version}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{release.date}</span>
                  {release.isLatest && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans font-semibold text-[#8A6411]">
                        Versi Terkini
                      </span>
                    </>
                  )}
                </div>
              </div>

              <h3 className="mt-1.5 font-display text-base sm:text-lg font-semibold text-[#0F2744]">
                {release.title}
              </h3>

              <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                {release.highlight}
              </p>

              <ul className="mt-4 space-y-2.5">
                {release.changes.map((item, itemIdx) => (
                  <li
                    key={`${release.version}-${itemIdx}`}
                    className="grid grid-cols-1 sm:grid-cols-[84px_1fr] gap-1 sm:gap-3 text-sm leading-relaxed"
                  >
                    <span
                      className={`text-xs font-semibold pt-0.5 whitespace-nowrap ${CATEGORY_TEXT_STYLE[item.category]}`}
                    >
                      {CHANGE_CATEGORY_LABELS[item.category]}
                    </span>
                    <span className="text-slate-700">{item.summary}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-[#F8FAFC] border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-500 leading-relaxed">
            Seluruh riwayat versi ini ikut tersimpan pada berkas proyek (<span className="font-mono text-slate-700">CHANGELOG.md</span>) saat aplikasi di-Remix.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors whitespace-nowrap shrink-0 self-end sm:self-auto cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
