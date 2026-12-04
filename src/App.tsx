import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Archive,
  ExternalLink,
  Search,
  AlertCircle,
} from 'lucide-react';
import {
  AD_CATEGORIES,
  type AdsApiResponse,
  type AggregateSweepResponse,
  type AuthorityScope,
  type FoodSafetyAd,
  type PublishStatus,
} from './types/ad.ts';
import type { FssaStatute, StatutesApiResponse } from './types/statute.ts';
import type { FoodTestingLab } from './types/lab.ts';
import type { LabellingRecord } from './types/labelling.ts';
import { TopBar } from './components/TopBar.tsx';
import { EditorialImage } from './components/EditorialImage.tsx';
import { NoticeDetailDrawer } from './components/NoticeDetailDrawer.tsx';
import { LiveSweepDesk } from './components/LiveSweepDesk.tsx';
import { PublishNoticeModal } from './components/PublishNoticeModal.tsx';
import { SyndicationSection } from './components/SyndicationSection.tsx';
import { HaryanaCitizenAgent } from './components/HaryanaCitizenAgent.tsx';
import { BareActLibrary } from './components/BareActLibrary.tsx';
import { FoodLabsDatabase } from './components/FoodLabsDatabase.tsx';
import { LabellingRegulationsTimeline } from './components/LabellingRegulationsTimeline.tsx';
import { formatDisplayDate, getSafeExternalUrl } from './utils/url.ts';

export default function App() {
  const [ads, setAds] = useState<FoodSafetyAd[]>([]);
  const [stats, setStats] = useState<AdsApiResponse['stats']>({
    total: 0,
    published: 0,
    inReview: 0,
    centralCount: 0,
    stateCount: 0,
    statesCovered: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters for Tier 3 Archive Ledger
  const [scopeFilter, setScopeFilter] = useState<'All' | AuthorityScope>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | PublishStatus>('All');
  const [stateFilter, setStateFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Drawer & Modal states
  const [selectedAd, setSelectedAd] = useState<FoodSafetyAd | null>(null);
  const [publishModalOpen, setPublishModalOpen] = useState<boolean>(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // FSSA Bare Act, Amendments & Rules corpus + Haryana Citizen AI cross-linking
  const [statutes, setStatutes] = useState<FssaStatute[]>([]);
  const [statutesLoading, setStatutesLoading] = useState<boolean>(true);
  const [highlightedStatuteId, setHighlightedStatuteId] = useState<string | null>(null);
  const [agentExternalPrompt, setAgentExternalPrompt] = useState<{
    text: string;
    nonce: number;
  } | null>(null);

  const fetchAds = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/ads');
      if (!res.ok) throw new Error('Unable to fetch official advertisements archive.');
      const data = (await res.json()) as AdsApiResponse;
      setAds(data.ads);
      setStats(data.stats);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load archive.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchStatutes = useCallback(async () => {
    setStatutesLoading(true);
    try {
      const res = await fetch('/api/statutes');
      if (!res.ok) return;
      const data = (await res.json()) as StatutesApiResponse;
      setStatutes(data.statutes);
    } finally {
      setStatutesLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAds();
    void fetchStatutes();
  }, [fetchAds, fetchStatutes]);

  const handleSelectStatuteFromAgent = (statuteId: string) => {
    setHighlightedStatuteId(statuteId);
    const el = document.getElementById(`statute-${statuteId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      document.getElementById('bare-acts')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleAskAboutStatute = (statute: FssaStatute) => {
    setAgentExternalPrompt({
      text: `Explain ${statute.citation} (${statute.title}) in simple terms for a citizen of Haryana, including my rights and how to use it.`,
      nonce: Date.now(),
    });
    document.getElementById('citizen-agent')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAskAboutLab = (lab: FoodTestingLab) => {
    setAgentExternalPrompt({
      text: `Is "${lab.name}" (${lab.city}, ${lab.stateOrUT}) FSSAI-approved under Section 43 of FSSA, can it issue valid Form VII-A certificates, and can an ordinary citizen submit a Section 40 food sample there?`,
      nonce: Date.now(),
    });
    document.getElementById('citizen-agent')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAskAboutLabelling = (record: LabellingRecord) => {
    setAgentExternalPrompt({
      text: `Explain "${record.title}" (${record.officialRef}) — is it a Gazetted Regulation or a Non-Gazetted FSSAI advisory, how does it affect packaged food labels and e-commerce/quick-commerce orders, and how can a consumer in Haryana report violations?`,
      nonce: Date.now(),
    });
    document.getElementById('citizen-agent')?.scrollIntoView({ behavior: 'smooth' });
  };

  const showToast = (msg: string) => {
    setFeedbackBanner(msg);
    window.setTimeout(() => {
      setFeedbackBanner((curr) => (curr === msg ? null : curr));
    }, 4000);
  };

  const handleUpdateStatus = async (id: string, nextStatus: PublishStatus) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/ads/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update status');

      const updatedAd = data.ad as FoodSafetyAd;
      setAds((prev) => prev.map((item) => (item.id === id ? updatedAd : item)));
      if (data.stats) setStats(data.stats);
      setSelectedAd((curr) => (curr && curr.id === id ? updatedAd : curr));
      showToast(`Record ${updatedAd.accessionNo} marked as ${nextStatus}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update publishing status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreatedAd = (newAd: FoodSafetyAd) => {
    setAds((prev) => [newAd, ...prev]);
    void fetchAds();
    showToast(`Added ${newAd.accessionNo} to foodsafety.sadahaq.org.`);
  };

  const handleSweepCompleted = (sweep: AggregateSweepResponse) => {
    if (sweep.added.length > 0) {
      void fetchAds();
      showToast(
        `Added ${sweep.added.length} newly discovered notices for ${sweep.jurisdiction} to the Review Queue.`
      );
    }
  };

  // Distinct states currently represented in archive for quick filter dropdown
  const availableStates = useMemo(() => {
    const set = new Set<string>();
    ads.forEach((a) => set.add(a.stateOrUT));
    return Array.from(set).sort((a, b) => {
      if (a === 'All India (Central)') return -1;
      if (b === 'All India (Central)') return 1;
      return a.localeCompare(b);
    });
  }, [ads]);

  const publishedAds = useMemo(
    () => ads.filter((a) => a.status === 'Published'),
    [ads]
  );

  // Editorial Front-Page 3-Tier Salience
  const leadAd = useMemo(
    () => publishedAds.find((a) => a.featuredTier === 'lead') ?? publishedAds[0] ?? null,
    [publishedAds]
  );

  const secondaryAds = useMemo(() => {
    const picked = publishedAds.filter(
      (a) => a.id !== leadAd?.id && a.featuredTier === 'secondary'
    );
    if (picked.length >= 3) return picked.slice(0, 3);
    const rest = publishedAds.filter(
      (a) => a.id !== leadAd?.id && !picked.some((p) => p.id === a.id)
    );
    return [...picked, ...rest].slice(0, 3);
  }, [publishedAds, leadAd]);

  // Filtered ledger rows
  const filteredAds = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return ads.filter((ad) => {
      if (scopeFilter !== 'All' && ad.authorityScope !== scopeFilter) return false;
      if (statusFilter !== 'All' && ad.status !== statusFilter) return false;
      if (stateFilter !== 'All' && ad.stateOrUT !== stateFilter) return false;
      if (categoryFilter !== 'All' && ad.category !== categoryFilter) return false;
      if (query) {
        const hay = [
          ad.title,
          ad.campaignTagline ?? '',
          ad.authorityName,
          ad.stateOrUT,
          ad.category,
          ad.fssaReference,
          ad.summary,
          ad.accessionNo,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [ads, scopeFilter, statusFilter, stateFilter, categoryFilter, searchQuery]);

  const hasActiveFilters =
    scopeFilter !== 'All' ||
    statusFilter !== 'All' ||
    stateFilter !== 'All' ||
    categoryFilter !== 'All' ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setScopeFilter('All');
    setStatusFilter('All');
    setStateFilter('All');
    setCategoryFilter('All');
    setSearchQuery('');
  };

  return (
    <div id="top" className="min-h-screen bg-[#FBF9F5] text-[#1C1917]">
      <TopBar onOpenPublishModal={() => setPublishModalOpen(true)} />

      {/* Quiet transient editorial confirmation banner */}
      {feedbackBanner && (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-[#14532D]/20 bg-[#14532D] px-5 py-2.5 text-center text-xs font-medium text-[#FBF9F5]"
        >
          {feedbackBanner}
        </div>
      )}

      <main>
        {/* Institutional Hero Split (Pattern A) */}
        <section className="mx-auto max-w-[1240px] px-5 pt-10 pb-12 sm:px-8 sm:pt-14">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <p className="text-xs font-medium text-[#57534E]">
                  Public-Interest Food Safety Gazette · FSSA (2005 / 2006)
                </p>
                <h1 className="mt-4 font-serif text-4xl font-semibold leading-[1.12] tracking-tight text-[#1C1917] sm:text-5xl">
                  Official FSSAI &amp; State FDA Advertisements Across India
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-[#57534E]">
                  A single verified repository aggregating statutory public notices, consumer
                  awareness campaigns, adulteration warnings, and labelling directives issued by
                  FSSAI India and State Food &amp; Drug Administrations—curated for publication on{' '}
                  <span className="font-medium text-[#1C1917]">foodsafety.sadahaq.org</span>.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-5 pt-2">
                <a
                  href="#citizen-agent"
                  className="inline-flex items-center gap-2 whitespace-nowrap bg-[#14532D] px-5 py-3 text-sm font-medium text-[#FBF9F5] transition-colors duration-150 hover:bg-[#0F3F22]"
                >
                  <span>Haryana Voice &amp; Text AI (हिन्दी / EN)</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="#live-sweep"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[#1C1917] underline underline-offset-4 transition-colors duration-150 hover:text-[#14532D]"
                >
                  <span>Run Live Ad Sweep</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <EditorialImage
                slot="hero"
                alt="Food quality inspection desk with spice and grain laboratory sample jars overlooking an Indian market"
                caption="Fig. 1 — Public market sample ledger and quality verification under the Food Safety and Standards Act."
                aspectClass="aspect-[16/10] lg:h-full"
                className="h-full"
              />
            </div>
          </div>

          {/* Operational Utility Ribbon — Full-width 4-column strip below hero split */}
          <div className="mt-12 grid grid-cols-2 divide-y divide-[#E5DFD3] border-y border-[#E5DFD3] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="py-5 sm:pr-6">
              <div className="text-xs text-[#57534E]">Published on Portal</div>
              <div className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#1C1917]">
                {stats.published}
              </div>
              <div className="mt-1 text-xs text-[#57534E]">Live in JSON &amp; RSS feeds</div>
            </div>

            <div className="py-5 sm:px-6">
              <div className="text-xs text-[#57534E]">Central FSSAI Notices</div>
              <div className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#1C1917]">
                {stats.centralCount}
              </div>
              <div className="mt-1 text-xs text-[#57534E]">National campaigns &amp; orders</div>
            </div>

            <div className="py-5 sm:px-6">
              <div className="text-xs text-[#57534E]">State FDA Bulletins</div>
              <div className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#1C1917]">
                {stats.stateCount}
              </div>
              <div className="mt-1 text-xs text-[#57534E]">
                Across {stats.statesCovered} State &amp; UT agencies
              </div>
            </div>

            <div className="py-5 sm:pl-6">
              <div className="text-xs text-[#57534E]">Pending Editorial Review</div>
              <div className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#9A3412]">
                {stats.inReview}
              </div>
              <div className="mt-1 text-xs text-[#57534E]">Awaiting approval to publish</div>
            </div>
          </div>
        </section>

        {/* Loading or error state */}
        {loadError && (
          <section className="mx-auto max-w-[1240px] px-5 pb-10 sm:px-8">
            <div
              role="alert"
              className="flex items-center justify-between gap-4 border border-[#9A3412]/30 bg-[#FEF2F2] p-5 text-sm text-[#7F1D1D]"
            >
              <div className="flex items-center gap-3">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#9A3412]" aria-hidden="true" />
                <span>{loadError}</span>
              </div>
              <button
                type="button"
                onClick={() => void fetchAds()}
                className="cursor-pointer whitespace-nowrap border border-[#9A3412]/40 px-3 py-1.5 text-xs font-medium text-[#7F1D1D] hover:bg-white"
              >
                Retry
              </button>
            </div>
          </section>
        )}

        {/* Editorial Front-Page: Tier 1 (Lead Campaign) & Tier 2 (Secondary Featured) */}
        {!loading && leadAd && (
          <section id="gazette" className="mx-auto max-w-[1240px] px-5 py-8 sm:px-8 sm:py-12">
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#E5DFD3] pb-4">
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
                Featured National &amp; Statutory Campaigns
              </h2>
              <p className="text-xs text-[#57534E]">
                Verified primary public advisories under FSSA (2005 / 2006)
              </p>
            </div>

            {/* Tier 1: Lead Story (>= 1.3x visual salience) */}
            <article className="mt-8 grid grid-cols-1 items-stretch gap-8 border-b border-[#E5DFD3] pb-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <EditorialImage
                  slot={leadAd.visualSlot ?? 'eat_right'}
                  alt={leadAd.title}
                  caption={`Fig. 2 — ${leadAd.authorityName} (${leadAd.accessionNo})`}
                  aspectClass="aspect-[4/3] lg:h-full"
                  className="h-full"
                />
              </div>

              <div className="flex flex-col justify-center lg:col-span-6">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                  <span className="font-medium text-[#14532D]">Lead National Campaign</span>
                  <span aria-hidden="true">·</span>
                  <span>{leadAd.authorityScope}</span>
                  <span aria-hidden="true">·</span>
                  <span>{leadAd.medium}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{leadAd.accessionNo}</span>
                </div>

                <h3 className="mt-3 font-serif text-3xl font-semibold leading-snug text-[#1C1917]">
                  <button
                    type="button"
                    onClick={() => setSelectedAd(leadAd)}
                    className="cursor-pointer text-left transition-colors duration-150 hover:text-[#14532D] focus-visible:outline-2 focus-visible:outline-[#14532D]"
                  >
                    {leadAd.title}
                  </button>
                </h3>

                {leadAd.campaignTagline && (
                  <p className="mt-2 font-serif text-base italic text-[#57534E]">
                    “{leadAd.campaignTagline}”
                  </p>
                )}

                <p className="mt-4 max-w-prose text-[15px] leading-relaxed text-[#292524]">
                  {leadAd.summary}
                </p>

                <p className="mt-4 font-mono text-xs text-[#57534E]">{leadAd.fssaReference}</p>

                <div className="mt-6 flex flex-wrap items-center gap-6">
                  <button
                    type="button"
                    onClick={() => setSelectedAd(leadAd)}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-[#14532D] underline underline-offset-4 hover:text-[#0F3F22]"
                  >
                    <span>Read Full Statutory Dossier</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="font-mono text-xs tabular-nums text-[#57534E]">
                    Published {formatDisplayDate(leadAd.publishedDate)}
                  </span>
                </div>
              </div>
            </article>

            {/* Tier 2: Secondary Featured Notices (3-column editorial strip) */}
            {secondaryAds.length > 0 && (
              <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
                {secondaryAds.map((ad, index) => (
                  <article
                    key={ad.id}
                    className="flex flex-col justify-between border-b border-[#E5DFD3] pb-6 md:border-b-0 md:border-r md:pr-8 md:last:border-r-0 md:last:pr-0"
                  >
                    <div>
                      {ad.visualSlot ? (
                        <EditorialImage
                          slot={ad.visualSlot}
                          alt={ad.title}
                          caption={`Fig. ${index + 3} — ${ad.sourcePortal}`}
                          aspectClass="aspect-[4/3]"
                          className="mb-5"
                        />
                      ) : (
                        <div className="mb-5 flex aspect-[4/3] flex-col justify-between border border-[#E5DFD3] bg-[#F3EFE7] p-5">
                          <div className="flex items-center justify-between font-mono text-xs tabular-nums text-[#57534E]">
                            <span>{ad.accessionNo}</span>
                            <span>{formatDisplayDate(ad.publishedDate)}</span>
                          </div>
                          <div className="my-auto py-4">
                            <div className="text-xs font-medium text-[#9A3412]">
                              {ad.category}
                            </div>
                            <div className="mt-2 font-serif text-lg font-semibold leading-snug text-[#1C1917]">
                              {ad.campaignTagline || ad.title}
                            </div>
                          </div>
                          <div className="truncate font-mono text-[11px] text-[#57534E]">
                            {ad.fssaReference}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                        <span>{ad.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatDisplayDate(ad.publishedDate)}
                        </span>
                      </div>

                      <h3 className="mt-2 font-serif text-xl font-semibold leading-snug text-[#1C1917]">
                        <button
                          type="button"
                          onClick={() => setSelectedAd(ad)}
                          className="cursor-pointer text-left transition-colors duration-150 hover:text-[#14532D]"
                        >
                          {ad.title}
                        </button>
                      </h3>

                      <p className="mt-2.5 text-sm leading-relaxed text-[#57534E]">
                        {ad.summary}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between pt-3 text-xs">
                      <button
                        type="button"
                        onClick={() => setSelectedAd(ad)}
                        className="cursor-pointer font-medium text-[#14532D] underline underline-offset-4 hover:text-[#0F3F22]"
                      >
                        Inspect Notice
                      </button>
                      <span className="font-mono tabular-nums text-[#57534E]">
                        {ad.accessionNo}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tier 3: Full Filterable Archive & State FDA Ledger */}
        <section
          id="state-fdas"
          className="mx-auto max-w-[1240px] border-t border-[#E5DFD3] px-5 py-14 sm:px-8 sm:py-16"
        >
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#57534E]">
                Complete Statutory &amp; Regional Ledger
              </p>
              <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#1C1917]">
                Central FSSAI &amp; State Food &amp; Drug Department Archive
              </h2>
            </div>
            <p className="font-mono text-xs tabular-nums text-[#57534E]">
              Showing {filteredAds.length} of {ads.length} records
            </p>
          </div>

          {/* Interactive Workspace Filter Bar */}
          <div className="mt-8 space-y-4 border-y border-[#E5DFD3] bg-[#F3EFE7]/60 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              {/* Authority scope segmented control */}
              <div
                role="group"
                aria-label="Filter by authority scope"
                className="inline-flex border border-[#D6CEBE] bg-[#FBF9F5] p-0.5"
              >
                {(['All', 'Central (FSSAI)', 'State FDA'] as const).map((scope) => (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => setScopeFilter(scope)}
                    className={`cursor-pointer whitespace-nowrap px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
                      scopeFilter === scope
                        ? 'bg-[#1C1917] text-[#FBF9F5]'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {scope === 'All' ? 'All Authorities' : scope}
                  </button>
                ))}
              </div>

              {/* Publish workflow segmented control */}
              <div
                role="group"
                aria-label="Filter by publishing status"
                className="inline-flex border border-[#D6CEBE] bg-[#FBF9F5] p-0.5"
              >
                {(['All', 'Published', 'In Review', 'Archived'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`cursor-pointer whitespace-nowrap px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                      statusFilter === st
                        ? 'bg-[#14532D] text-[#FBF9F5]'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {st === 'In Review' && stats.inReview > 0
                      ? `In Review (${stats.inReview})`
                      : st}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="relative sm:col-span-5">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#78716C]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search campaigns, FSSA sections, states, or accession numbers..."
                  aria-label="Search advertisements archive"
                  className="h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] pr-3 pl-10 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#14532D] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  aria-label="Filter by State or Union Territory"
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
                  className="h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
                >
                  <option value="All">All States &amp; Central</option>
                  {availableStates.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <select
                  aria-label="Filter by advertisement category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
                >
                  <option value="All">All Notice Categories</option>
                  {AD_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-1">
                <button
                  type="button"
                  disabled={!hasActiveFilters}
                  onClick={resetFilters}
                  className="h-10 w-full cursor-pointer border border-[#D6CEBE] bg-[#FBF9F5] text-xs font-medium text-[#292524] transition-colors hover:bg-[#EBE6DF] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          {/* Archive Ledger Rows */}
          {loading ? (
            <div className="divide-y divide-[#E5DFD3] py-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="animate-pulse py-6">
                  <div className="h-3 w-48 bg-[#EBE6DF]" />
                  <div className="mt-3 h-5 w-3/4 bg-[#EBE6DF]" />
                  <div className="mt-2 h-4 w-5/6 bg-[#F3EFE7]" />
                </div>
              ))}
            </div>
          ) : filteredAds.length === 0 ? (
            <div className="border-b border-[#E5DFD3] py-16 text-center">
              <p className="font-serif text-xl text-[#1C1917]">
                No advertisements match your current filters.
              </p>
              <p className="mt-2 text-sm text-[#57534E]">
                Clear active filters or run a Live Web Sweep below to aggregate new notices for a
                specific State FDA.
              </p>
              <div className="mt-5 flex justify-center gap-4">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="cursor-pointer border border-[#D6CEBE] px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE7]"
                >
                  Reset Filters
                </button>
                <a
                  href="#live-sweep"
                  className="bg-[#14532D] px-4 py-2 text-xs font-medium text-[#FBF9F5] hover:bg-[#0F3F22]"
                >
                  Open Live Sweep
                </a>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#E5DFD3]">
              {filteredAds.map((ad) => {
                const safeUrl = getSafeExternalUrl(ad.sourceUrl);
                const isUpdating = updatingId === ad.id;
                return (
                  <article
                    key={ad.id}
                    className="grid grid-cols-1 gap-4 py-6 transition-colors duration-150 hover:bg-[#F3EFE7]/45 lg:grid-cols-12 lg:items-start lg:px-3"
                  >
                    {/* Left metadata column */}
                    <div className="lg:col-span-3">
                      <div className="font-mono text-xs tabular-nums text-[#57534E]">
                        {ad.accessionNo}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-[#1C1917]">
                        {ad.stateOrUT}
                      </div>
                      <div className="mt-0.5 text-xs text-[#57534E]">{ad.authorityName}</div>
                      <div className="mt-2 font-mono text-xs tabular-nums text-[#57534E]">
                        {formatDisplayDate(ad.publishedDate)}
                      </div>
                    </div>

                    {/* Center headline & summary */}
                    <div className="lg:col-span-6">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                        <span className="font-medium text-[#292524]">{ad.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ad.medium}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ad.discoveredVia}</span>
                      </div>

                      <h3 className="mt-1.5 font-serif text-xl font-semibold leading-snug text-[#1C1917]">
                        <button
                          type="button"
                          onClick={() => setSelectedAd(ad)}
                          className="cursor-pointer text-left transition-colors duration-150 hover:text-[#14532D]"
                        >
                          {ad.title}
                        </button>
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-[#57534E]">{ad.summary}</p>
                      <p className="mt-2 font-mono text-[11px] text-[#78716C]">
                        {ad.fssaReference}
                      </p>
                    </div>

                    {/* Right status & actions */}
                    <div className="flex flex-col items-start gap-3 lg:col-span-3 lg:items-end">
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium">
                        {ad.status === 'Published' && (
                          <>
                            <CheckCircle2
                              className="h-3.5 w-3.5 text-[#14532D]"
                              aria-hidden="true"
                            />
                            <span className="text-[#14532D]">Published</span>
                          </>
                        )}
                        {ad.status === 'In Review' && (
                          <>
                            <Clock className="h-3.5 w-3.5 text-[#9A3412]" aria-hidden="true" />
                            <span className="text-[#9A3412]">In Review</span>
                          </>
                        )}
                        {ad.status === 'Archived' && (
                          <>
                            <Archive className="h-3.5 w-3.5 text-[#57534E]" aria-hidden="true" />
                            <span className="text-[#57534E]">Archived</span>
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 lg:justify-end">
                        <button
                          type="button"
                          onClick={() => setSelectedAd(ad)}
                          className="cursor-pointer whitespace-nowrap text-xs font-medium text-[#1C1917] underline underline-offset-4 hover:text-[#14532D]"
                        >
                          Inspect
                        </button>

                        {ad.status !== 'Published' ? (
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => void handleUpdateStatus(ad.id, 'Published')}
                            className="cursor-pointer whitespace-nowrap bg-[#14532D] px-3 py-1.5 text-xs font-medium text-[#FBF9F5] transition-colors duration-150 hover:bg-[#0F3F22] disabled:opacity-50"
                          >
                            {isUpdating ? 'Saving...' : 'Publish'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => void handleUpdateStatus(ad.id, 'In Review')}
                            className="cursor-pointer whitespace-nowrap border border-[#D6CEBE] bg-[#FBF9F5] px-2.5 py-1 text-xs font-medium text-[#57534E] hover:bg-[#EBE6DF] disabled:opacity-50"
                          >
                            Unpublish
                          </button>
                        )}

                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open official source portal ${ad.sourcePortal}`}
                            className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-[#57534E] hover:text-[#14532D]"
                          >
                            <span>Source</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* All-India Food Testing Laboratories & FSSA Quality Certifications Database */}
        <FoodLabsDatabase onAskAboutLab={handleAskAboutLab} />

        {/* Haryana Bilingual Hindi/English Voice & Text FSSA Citizen AI Agent */}
        <HaryanaCitizenAgent
          externalPrompt={agentExternalPrompt}
          onSelectStatuteId={handleSelectStatuteFromAgent}
          statutesCount={statutes.length}
        />

        {/* FSSAI Food Labelling Regulations (2011–2026) & Non-Gazetted E-Commerce Guidelines */}
        <LabellingRegulationsTimeline onAskAboutLabelling={handleAskAboutLabelling} />

        {/* FSSA (2005/2006) Bare Act, Amendments & FSS Rules 2011 Compendium */}
        <BareActLibrary
          statutes={statutes}
          loading={statutesLoading}
          highlightedStatuteId={highlightedStatuteId}
          onStatutesUpdated={() => void fetchStatutes()}
          onAskAboutStatute={handleAskAboutStatute}
        />

        {/* Live Web Aggregation Workbench */}
        <LiveSweepDesk
          onSweepCompleted={handleSweepCompleted}
          onInspectAd={setSelectedAd}
          onUpdateStatus={handleUpdateStatus}
          updatingId={updatingId}
        />

        {/* Publishing & Syndication Section */}
        <SyndicationSection publishedAds={publishedAds} />
      </main>

      {/* Quiet Archival Footer */}
      <footer className="border-t border-[#E5DFD3] bg-[#F3EFE7] py-10">
        <div className="mx-auto flex max-w-[1240px] flex-col justify-between gap-6 px-5 text-xs text-[#57534E] sm:flex-row sm:items-center sm:px-8">
          <div>
            <p className="font-serif text-sm font-semibold text-[#1C1917]">
              foodsafety.sadahaq.org
            </p>
            <p className="mt-1">
              Public-interest archive of FSSAI India and State Food &amp; Drug Department
              advertisements under the Food Safety and Standards Act (2005 / 2006).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="/api/feed.json" target="_blank" rel="noopener noreferrer" className="hover:text-[#1C1917] hover:underline underline-offset-4">
              Ads JSON Feed
            </a>
            <a href="/api/labs.json" target="_blank" rel="noopener noreferrer" className="hover:text-[#1C1917] hover:underline underline-offset-4">
              Labs JSON API
            </a>
            <a href="/api/labelling.json" target="_blank" rel="noopener noreferrer" className="hover:text-[#1C1917] hover:underline underline-offset-4">
              Labelling JSON API
            </a>
            <a href="/api/feed.xml" target="_blank" rel="noopener noreferrer" className="hover:text-[#1C1917] hover:underline underline-offset-4">
              RSS 2.0 XML
            </a>
            <a href="https://www.fssai.gov.in/" target="_blank" rel="noopener noreferrer" className="hover:text-[#1C1917] hover:underline underline-offset-4">
              FSSAI India
            </a>
          </div>
        </div>
      </footer>

      {/* Detail Accession Drawer */}
      <NoticeDetailDrawer
        ad={selectedAd}
        onClose={() => setSelectedAd(null)}
        onUpdateStatus={handleUpdateStatus}
        updatingId={updatingId}
      />

      {/* Manual Editorial Submission Modal */}
      <PublishNoticeModal
        open={publishModalOpen}
        onClose={() => setPublishModalOpen(false)}
        onCreated={handleCreatedAd}
      />
    </div>
  );
}
