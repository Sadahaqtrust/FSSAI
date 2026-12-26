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
import { ShareButton } from './ShareButton.tsx';
import { ShareCard } from './ShareCard.tsx';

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
      className="animate-fade-in fixed inset-0 z-50 flex justify-end bg-inverse/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-notice-title"
      onClick={onClose}
    >
      <div
        className="animate-sheet-in relative flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-line bg-surface shadow-2xl sm:rounded-l-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar inside drawer */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-surface/95 px-6 py-4 backdrop-blur-sm sm:px-8">
          <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted">
            <span>{ad.accessionNo}</span>
            <span aria-hidden="true">·</span>
            <span>{ad.stateOrUT}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notice details"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line text-ink2 transition-colors duration-150 hover:bg-soft"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 px-6 py-8 sm:px-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="font-medium text-brand">{ad.authorityScope}</span>
            <span aria-hidden="true">·</span>
            <span>{ad.category}</span>
            <span aria-hidden="true">·</span>
            <span>{ad.medium}</span>
          </div>

          <h2
            id="drawer-notice-title"
            className="mt-3 font-serif text-2xl font-semibold leading-snug text-ink sm:text-3xl"
          >
            {ad.title}
          </h2>

          {ad.campaignTagline && (
            <p className="mt-2 font-serif text-base italic text-muted">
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
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
            <div className="flex items-center gap-2 text-sm font-medium text-ink">
              {ad.status === 'Published' && (
                <>
                  <CheckCircle2 className="h-4 w-4 text-brand" aria-hidden="true" />
                  <span>Live on foodsafety.sadahaq.org</span>
                </>
              )}
              {ad.status === 'In Review' && (
                <>
                  <Clock className="h-4 w-4 text-warn" aria-hidden="true" />
                  <span>Being checked by our team</span>
                </>
              )}
              {ad.status === 'Archived' && (
                <>
                  <Archive className="h-4 w-4 text-muted" aria-hidden="true" />
                  <span>Archived</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              {ad.status !== 'Published' && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => onUpdateStatus(ad.id, 'Published')}
                  className="cursor-pointer whitespace-nowrap bg-brand px-4 py-2 text-xs font-medium text-on-brand transition-colors duration-150 hover:bg-brand-deep disabled:opacity-50 rounded-full"
                >
                  {isUpdating ? 'Saving...' : 'Publish Live'}
                </button>
              )}
              {ad.status === 'Published' && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => onUpdateStatus(ad.id, 'In Review')}
                  className="cursor-pointer whitespace-nowrap border border-line-strong bg-surface px-3 py-2 text-xs font-medium text-ink2 transition-colors duration-150 hover:bg-soft disabled:opacity-50 rounded-full"
                >
                  Move to Review
                </button>
              )}
              {ad.status !== 'Archived' && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => onUpdateStatus(ad.id, 'Archived')}
                  className="cursor-pointer whitespace-nowrap border border-line-strong bg-surface px-3 py-2 text-xs font-medium text-muted transition-colors duration-150 hover:bg-soft disabled:opacity-50 rounded-full"
                >
                  Archive
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <ShareButton ad={ad} label="Share this notice" />
          </div>
          <ShareCard ad={ad} />

          {/* Details list */}
          <section className="mt-7" aria-label="Statutory metadata">
            <h3 className="text-xs font-semibold tracking-wider text-muted">
              The details
            </h3>
            <dl className="mt-3 divide-y divide-line border-y border-line text-sm">
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="text-muted">Issuing Authority</dt>
                <dd className="font-medium text-ink sm:col-span-2">{ad.authorityName}</dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="text-muted">Jurisdiction</dt>
                <dd className="text-ink sm:col-span-2">{ad.stateOrUT}</dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="text-muted">FSSA Statutory Basis</dt>
                <dd className="font-mono text-xs leading-relaxed text-ink2 sm:col-span-2">
                  {ad.fssaReference}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="text-muted">Published Date</dt>
                <dd className="font-mono text-xs tabular-nums text-ink sm:col-span-2">
                  {formatDisplayDate(ad.publishedDate)} · {ad.effectivePeriod}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="text-muted">Target Audience</dt>
                <dd className="text-ink sm:col-span-2">{ad.targetAudience}</dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="text-muted">Source Portal</dt>
                <dd className="sm:col-span-2">
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-brand underline underline-offset-4 hover:text-brand-deep"
                    >
                      <span>{ad.sourcePortal}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-muted">{ad.sourcePortal}</span>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          {/* Editorial prose with drop-cap */}
          <section className="mt-8 max-w-prose">
            <h3 className="text-xs font-semibold tracking-wider text-muted">
              What it says
            </h3>
            <p className="mt-3 text-[15px] leading-[1.78] text-ink2 first-letter:float-left first-letter:mr-2.5 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:leading-none first-letter:text-ink">
              {ad.fullText}
            </p>
          </section>

          {/* Key Directives */}
          {ad.keyDirectives.length > 0 && (
            <section className="mt-8">
              <h3 className="text-xs font-semibold tracking-wider text-muted">
                What you should do
              </h3>
              <ol className="mt-3 space-y-3 border-t border-line pt-4">
                {ad.keyDirectives.map((directive, idx) => (
                  <li key={idx} className="flex gap-3 text-sm leading-relaxed text-ink2">
                    <span className="font-mono text-xs tabular-nums text-warn pt-0.5">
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
            <section className="mt-8 border-t border-line pt-6">
              <h3 className="text-xs font-semibold tracking-wider text-muted">
                Where we found it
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
                        className="inline-flex items-center gap-1.5 text-brand hover:underline underline-offset-4"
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
        <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-soft px-6 py-4 sm:px-8">
          <button
            type="button"
            onClick={handleCopyCitation}
            className="inline-flex cursor-pointer items-center gap-2 border border-line-strong bg-surface px-4 py-2 text-xs font-medium text-ink transition-colors duration-150 hover:bg-soft2 rounded-full"
          >
            {copiedCitation ? (
              <>
                <Check className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy citation</span>
              </>
            )}
          </button>

          {safeUrl && (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-inverse px-4 py-2 text-xs font-medium text-on-inverse transition-colors duration-150 hover:bg-inverse-2 rounded-full"
            >
              <span>Open official source</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
