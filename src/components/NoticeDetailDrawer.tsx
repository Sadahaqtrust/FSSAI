import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  X,
  CheckCircle2,
  Clock,
  Archive,
} from 'lucide-react';
import type { FoodSafetyAd, PublishStatus } from '../types/ad.ts';
import { formatDisplayDate, getSafeExternalUrl } from '../utils/url.ts';
import { EditorialImage } from './EditorialImage.tsx';

interface NoticeDetailDrawerProps {
  ad: FoodSafetyAd | null;
  onClose: () => void;
  onUpdateStatus: (id: string, status: PublishStatus) => Promise<void>;
  updatingId: string | null;
}

export function NoticeDetailDrawer({
  ad,
  onClose,
  onUpdateStatus,
  updatingId,
}: NoticeDetailDrawerProps) {
  const [copiedCitation, setCopiedCitation] = useState(false);

  useEffect(() => {
    if (!ad) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [ad, onClose]);

  if (!ad) return null;

  const safeUrl = getSafeExternalUrl(ad.sourceUrl);
  const isUpdating = updatingId === ad.id;

  const handleCopyCitation = async () => {
    const citation = `${ad.authorityName}. "${ad.title}" (${ad.accessionNo}). ${ad.fssaReference}. Published ${formatDisplayDate(ad.publishedDate)}. Archived via foodsafety.sadahaq.org — Source: ${safeUrl ?? ad.sourcePortal}`;
    try {
      await navigator.clipboard.writeText(citation);
      setCopiedCitation(true);
      window.setTimeout(() => setCopiedCitation(false), 2000);
    } catch {
      setCopiedCitation(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1C1917]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-notice-title"
      onClick={onClose}
    >
      <div
        className="relative flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-[#E5DFD3] bg-[#FBF9F5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar inside drawer */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#E5DFD3] bg-[#FBF9F5]/95 px-6 py-4 backdrop-blur-sm sm:px-8">
          <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-[#57534E]">
            <span>{ad.accessionNo}</span>
            <span aria-hidden="true">·</span>
            <span>{ad.stateOrUT}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notice details"
            className="flex h-10 w-10 cursor-pointer items-center justify-center border border-[#E5DFD3] text-[#292524] transition-colors duration-150 hover:bg-[#F3EFE7] focus-visible:outline-2 focus-visible:outline-[#14532D]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 px-6 py-8 sm:px-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
            <span className="font-medium text-[#14532D]">{ad.authorityScope}</span>
            <span aria-hidden="true">·</span>
            <span>{ad.category}</span>
            <span aria-hidden="true">·</span>
            <span>{ad.medium}</span>
          </div>

          <h2
            id="drawer-notice-title"
            className="mt-3 font-serif text-2xl font-semibold leading-snug text-[#1C1917] sm:text-3xl"
          >
            {ad.title}
          </h2>

          {ad.campaignTagline && (
            <p className="mt-2 font-serif text-base italic text-[#57534E]">
              “{ad.campaignTagline}”
            </p>
          )}

          {ad.visualSlot && (
            <div className="mt-6">
              <EditorialImage
                slot={ad.visualSlot}
                alt={ad.title}
                caption={`Archival visual reference — ${ad.authorityName}`}
                aspectClass="aspect-[16/10]"
              />
            </div>
          )}

          {/* Status & editorial workflow row */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-[#E5DFD3] py-4">
            <div className="flex items-center gap-2 text-sm font-medium text-[#1C1917]">
              {ad.status === 'Published' && (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
                  <span>Published on foodsafety.sadahaq.org</span>
                </>
              )}
              {ad.status === 'In Review' && (
                <>
                  <Clock className="h-4 w-4 text-[#9A3412]" aria-hidden="true" />
                  <span>In Editorial Review Queue</span>
                </>
              )}
              {ad.status === 'Archived' && (
                <>
                  <Archive className="h-4 w-4 text-[#57534E]" aria-hidden="true" />
                  <span>Archived Record</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              {ad.status !== 'Published' && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => onUpdateStatus(ad.id, 'Published')}
                  className="cursor-pointer whitespace-nowrap bg-[#14532D] px-4 py-2 text-xs font-medium text-[#FBF9F5] transition-colors duration-150 hover:bg-[#0F3F22] disabled:opacity-50"
                >
                  {isUpdating ? 'Saving...' : 'Publish Live'}
                </button>
              )}
              {ad.status === 'Published' && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => onUpdateStatus(ad.id, 'In Review')}
                  className="cursor-pointer whitespace-nowrap border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-xs font-medium text-[#292524] transition-colors duration-150 hover:bg-[#F3EFE7] disabled:opacity-50"
                >
                  Move to Review
                </button>
              )}
              {ad.status !== 'Archived' && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => onUpdateStatus(ad.id, 'Archived')}
                  className="cursor-pointer whitespace-nowrap border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-xs font-medium text-[#57534E] transition-colors duration-150 hover:bg-[#F3EFE7] disabled:opacity-50"
                >
                  Archive
                </button>
              )}
            </div>
          </div>

          {/* Museum Accession Definition List */}
          <section className="mt-7" aria-label="Statutory metadata">
            <h3 className="text-xs font-semibold tracking-wider text-[#57534E]">
              Statutory Record &amp; Provenance
            </h3>
            <dl className="mt-3 divide-y divide-[#E5DFD3] border-y border-[#E5DFD3] text-sm">
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="text-[#57534E]">Issuing Authority</dt>
                <dd className="font-medium text-[#1C1917] sm:col-span-2">{ad.authorityName}</dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="text-[#57534E]">Jurisdiction</dt>
                <dd className="text-[#1C1917] sm:col-span-2">{ad.stateOrUT}</dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="text-[#57534E]">FSSA Statutory Basis</dt>
                <dd className="font-mono text-xs leading-relaxed text-[#292524] sm:col-span-2">
                  {ad.fssaReference}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="text-[#57534E]">Published Date</dt>
                <dd className="font-mono text-xs tabular-nums text-[#1C1917] sm:col-span-2">
                  {formatDisplayDate(ad.publishedDate)} · {ad.effectivePeriod}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="text-[#57534E]">Target Audience</dt>
                <dd className="text-[#1C1917] sm:col-span-2">{ad.targetAudience}</dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="text-[#57534E]">Source Portal</dt>
                <dd className="sm:col-span-2">
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-[#14532D] underline underline-offset-4 hover:text-[#0F3F22]"
                    >
                      <span>{ad.sourcePortal}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-[#57534E]">{ad.sourcePortal}</span>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          {/* Editorial prose with drop-cap */}
          <section className="mt-8 max-w-prose">
            <h3 className="text-xs font-semibold tracking-wider text-[#57534E]">
              Official Advertisement Summary
            </h3>
            <p className="mt-3 text-[15px] leading-[1.78] text-[#292524] first-letter:float-left first-letter:mr-2.5 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:leading-none first-letter:text-[#1C1917]">
              {ad.fullText}
            </p>
          </section>

          {/* Key Directives */}
          {ad.keyDirectives.length > 0 && (
            <section className="mt-8">
              <h3 className="text-xs font-semibold tracking-wider text-[#57534E]">
                Key Consumer &amp; Compliance Directives
              </h3>
              <ol className="mt-3 space-y-3 border-t border-[#E5DFD3] pt-4">
                {ad.keyDirectives.map((directive, idx) => (
                  <li key={idx} className="flex gap-3 text-sm leading-relaxed text-[#292524]">
                    <span className="font-mono text-xs tabular-nums text-[#9A3412] pt-0.5">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{directive}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Grounding sources if aggregated via live sweep */}
          {ad.groundingSources && ad.groundingSources.length > 0 && (
            <section className="mt-8 border-t border-[#E5DFD3] pt-6">
              <h3 className="text-xs font-semibold tracking-wider text-[#57534E]">
                Verified Web Grounding Citations
              </h3>
              <ul className="mt-3 space-y-2 text-sm">
                {ad.groundingSources.map((src, i) => {
                  const href = getSafeExternalUrl(src.url);
                  if (!href) return null;
                  return (
                    <li key={i}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#14532D] hover:underline underline-offset-4"
                      >
                        <span className="truncate max-w-md">{src.title}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5DFD3] bg-[#F3EFE7] px-6 py-4 sm:px-8">
          <button
            type="button"
            onClick={handleCopyCitation}
            className="inline-flex cursor-pointer items-center gap-2 border border-[#D6CEBE] bg-[#FBF9F5] px-4 py-2 text-xs font-medium text-[#1C1917] transition-colors duration-150 hover:bg-[#EBE6DF]"
          >
            {copiedCitation ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                <span>Citation Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Statutory Citation</span>
              </>
            )}
          </button>

          {safeUrl && (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#1C1917] px-4 py-2 text-xs font-medium text-[#FBF9F5] transition-colors duration-150 hover:bg-[#292524]"
            >
              <span>Open Official Portal</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
