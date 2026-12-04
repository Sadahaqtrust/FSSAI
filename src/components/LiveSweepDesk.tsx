import { useState, type FormEvent } from 'react';
import { ExternalLink, Loader2, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  AD_CATEGORIES,
  INDIAN_STATES_AND_UTS,
  type AggregateSweepResponse,
  type FoodSafetyAd,
  type PublishStatus,
} from '../types/ad.ts';
import { formatDisplayDate, getSafeExternalUrl } from '../utils/url.ts';

interface LiveSweepDeskProps {
  onSweepCompleted: (result: AggregateSweepResponse) => void;
  onInspectAd: (ad: FoodSafetyAd) => void;
  onUpdateStatus: (id: string, status: PublishStatus) => Promise<void>;
  updatingId: string | null;
}

export function LiveSweepDesk({
  onSweepCompleted,
  onInspectAd,
  onUpdateStatus,
  updatingId,
}: LiveSweepDeskProps) {
  const [jurisdiction, setJurisdiction] = useState<string>('All India (Central)');
  const [categoryFocus, setCategoryFocus] = useState<string>('All Advertisements & Notices');
  const [keywords, setKeywords] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AggregateSweepResponse | null>(null);
  const [publishedIds, setPublishedIds] = useState<Set<string>>(new Set());

  const handleRunSweep = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/aggregate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jurisdiction,
          categoryFocus,
          keywords: keywords.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.hint ? `${data.error} ${data.hint}` : data.error || 'Sweep failed.';
        throw new Error(msg);
      }

      const sweepResult = data as AggregateSweepResponse;
      setResult(sweepResult);
      setPublishedIds(new Set());
      onSweepCompleted(sweepResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete live aggregation sweep.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickPublish = async (ad: FoodSafetyAd) => {
    await onUpdateStatus(ad.id, 'Published');
    setPublishedIds((prev) => new Set(prev).add(ad.id));
  };

  return (
    <section
      id="live-sweep"
      className="border-t border-[#E5DFD3] bg-[#F3EFE7] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left editorial introduction */}
          <div className="lg:col-span-4">
            <p className="text-xs font-medium text-[#9A3412]">
              Live Web Aggregation Workbench
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight text-[#1C1917]">
              Discover Current FSSAI &amp; State FDA Notices
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#57534E]">
              Run a live grounded web search across official central FSSAI portals, PIB releases,
              and State Food &amp; Drug Administration departments. Newly located advertisements
              enter the editorial review queue with original source citations before going live on{' '}
              <span className="font-medium text-[#1C1917]">foodsafety.sadahaq.org</span>.
            </p>

            <dl className="mt-6 space-y-2 border-t border-[#D6CEBE] pt-5 text-xs text-[#57534E]">
              <div className="flex justify-between gap-4">
                <dt>Jurisdictions indexed</dt>
                <dd className="font-mono tabular-nums text-[#1C1917]">Central + 32 States &amp; UTs</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Statutory framework</dt>
                <dd className="font-mono text-[#1C1917]">FSSA (2005 / 2006)</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Review workflow</dt>
                <dd className="text-[#1C1917]">Queued for Editorial Approval</dd>
              </div>
            </dl>
          </div>

          {/* Right control form and results */}
          <div className="lg:col-span-8">
            <form
              onSubmit={handleRunSweep}
              className="border border-[#D6CEBE] bg-[#FBF9F5] p-6 sm:p-8"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sweep-jurisdiction"
                    className="block text-xs font-medium text-[#292524]"
                  >
                    Authority or State Jurisdiction
                  </label>
                  <select
                    id="sweep-jurisdiction"
                    value={jurisdiction}
                    onChange={(e) => setJurisdiction(e.target.value)}
                    className="mt-2 h-11 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
                  >
                    {INDIAN_STATES_AND_UTS.map((state) => (
                      <option key={state} value={state}>
                        {state === 'All India (Central)'
                          ? 'Central FSSAI — All India'
                          : `${state} — State FDA / Food Safety Dept`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="sweep-category"
                    className="block text-xs font-medium text-[#292524]"
                  >
                    Advertisement &amp; Notice Type
                  </label>
                  <select
                    id="sweep-category"
                    value={categoryFocus}
                    onChange={(e) => setCategoryFocus(e.target.value)}
                    className="mt-2 h-11 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
                  >
                    <option value="All Advertisements & Notices">
                      All Advertisements &amp; Notices
                    </option>
                    {AD_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-5">
                <label
                  htmlFor="sweep-keywords"
                  className="block text-xs font-medium text-[#292524]"
                >
                  Optional Topic or Regulation Keywords
                </label>
                <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                  <input
                    id="sweep-keywords"
                    type="text"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="e.g. misleading ORS claim, festive sweets, paneer adulteration, edible oil"
                    className="h-11 flex-1 border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#14532D] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap bg-[#14532D] px-6 text-sm font-medium text-[#FBF9F5] transition-colors duration-150 hover:bg-[#0F3F22] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Searching Official Sources...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4" aria-hidden="true" />
                        <span>Run Live Sweep</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-3 border border-[#9A3412]/30 bg-[#FEF2F2] px-4 py-3 text-sm text-[#7F1D1D]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9A3412]" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}
            </form>

            {/* Live Sweep Results */}
            {result && (
              <div className="mt-6 border border-[#D6CEBE] bg-[#FBF9F5] p-6 sm:p-8">
                <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#E5DFD3] pb-4">
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
                      Sweep Results — {result.jurisdiction}
                    </h3>
                    <p className="mt-1 text-sm text-[#57534E]">{result.sweepSummary}</p>
                  </div>
                  <div className="font-mono text-xs tabular-nums text-[#57534E]">
                    {result.added.length} added · {result.skippedDuplicates} duplicates skipped
                  </div>
                </div>

                {result.added.length > 0 ? (
                  <div className="divide-y divide-[#E5DFD3]">
                    {result.added.map((ad) => {
                      const isPublished = publishedIds.has(ad.id);
                      const isUpdating = updatingId === ad.id;
                      return (
                        <article key={ad.id} className="py-5">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                            <span className="font-mono tabular-nums text-[#1C1917]">
                              {ad.accessionNo}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{ad.authorityName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{ad.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatDisplayDate(ad.publishedDate)}
                            </span>
                          </div>

                          <h4 className="mt-2 font-serif text-lg font-semibold text-[#1C1917]">
                            {ad.title}
                          </h4>
                          <p className="mt-1.5 text-sm leading-relaxed text-[#57534E]">
                            {ad.summary}
                          </p>

                          <div className="mt-4 flex flex-wrap items-center gap-4">
                            {isPublished ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D]">
                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                <span>Published to foodsafety.sadahaq.org</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => handleQuickPublish(ad)}
                                className="cursor-pointer whitespace-nowrap bg-[#14532D] px-4 py-2 text-xs font-medium text-[#FBF9F5] transition-colors duration-150 hover:bg-[#0F3F22] disabled:opacity-50"
                              >
                                {isUpdating ? 'Publishing...' : 'Approve & Publish Live'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onInspectAd(ad)}
                              className="cursor-pointer whitespace-nowrap text-xs font-medium text-[#1C1917] underline underline-offset-4 hover:text-[#14532D]"
                            >
                              Inspect Full Record
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <p className="py-6 text-sm text-[#57534E]">
                    No brand-new unique notices were added from this sweep. Existing matching notices
                    are already archived above, or try adding specific keywords.
                  </p>
                )}

                {result.groundingSources.length > 0 && (
                  <div className="mt-4 border-t border-[#E5DFD3] pt-4">
                    <p className="text-xs font-medium text-[#57534E]">
                      Verified Web Sources Inspected ({result.groundingSources.length})
                    </p>
                    <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {result.groundingSources.slice(0, 6).map((src, idx) => {
                        const href = getSafeExternalUrl(src.url);
                        if (!href) return null;
                        return (
                          <li key={idx}>
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex max-w-full items-center gap-1.5 text-xs text-[#14532D] hover:underline underline-offset-4"
                            >
                              <span className="truncate">{src.title}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
