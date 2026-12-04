import { useMemo, useState, type FormEvent } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  AlertCircle,
} from 'lucide-react';
import type { FssaStatute, StatuteType } from '../types/statute.ts';
import { getSafeExternalUrl } from '../utils/url.ts';

const STATUTE_TYPES: Array<'All' | StatuteType> = [
  'All',
  'Bare Act (FSSA 2005/2006)',
  'Amendment',
  'FSS Rules 2011',
  'FSSAI Regulation',
  'Haryana State Enforcement',
];

interface BareActLibraryProps {
  statutes: FssaStatute[];
  loading: boolean;
  highlightedStatuteId: string | null;
  onStatutesUpdated: () => void;
  onAskAboutStatute: (statute: FssaStatute) => void;
}

export function BareActLibrary({
  statutes,
  loading,
  highlightedStatuteId,
  onStatutesUpdated,
  onAskAboutStatute,
}: BareActLibraryProps) {
  const [typeFilter, setTypeFilter] = useState<'All' | StatuteType>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [readingLang, setReadingLang] = useState<'both' | 'hi' | 'en'>('both');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(['fssa-sec-40-purchaser-testing', 'haryana-fda-citizen-action-protocol'])
  );

  // Live statutory pull state
  const [pullQuery, setPullQuery] = useState<string>('');
  const [pulling, setPulling] = useState<boolean>(false);
  const [pullStatus, setPullStatus] = useState<string | null>(null);
  const [pullError, setPullError] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredStatutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return statutes.filter((s) => {
      if (typeFilter !== 'All' && s.type !== typeFilter) return false;
      if (q) {
        const hay = [
          s.citation,
          s.chapter,
          s.title,
          s.summaryEn,
          s.summaryHi,
          s.provisionsOverview,
          s.haryanaRelevance,
          ...s.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [statutes, typeFilter, searchQuery]);

  const handlePullStatute = async (e: FormEvent) => {
    e.preventDefault();
    const clean = pullQuery.trim();
    if (!clean || pulling) return;

    setPulling(true);
    setPullError(null);
    setPullStatus(null);

    try {
      const res = await fetch('/api/statutes/pull', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not pull statutory record.');
      }

      setPullStatus(data.summary);
      setPullQuery('');
      if (Array.isArray(data.added) && data.added.length > 0) {
        setExpandedIds((prev) => {
          const next = new Set(prev);
          for (const item of data.added as FssaStatute[]) {
            next.add(item.id);
          }
          return next;
        });
        onStatutesUpdated();
      }
    } catch (err) {
      setPullError(err instanceof Error ? err.message : 'Unable to pull statutory updates.');
    } finally {
      setPulling(false);
    }
  };

  return (
    <section
      id="bare-acts"
      className="mx-auto max-w-[1240px] border-t border-[#E5DFD3] px-5 py-16 sm:px-8 sm:py-20"
    >
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#9A3412]">
            LLM Grounding Knowledge Base · Bare Act, Amendments &amp; Rules
          </p>
          <h2 className="mt-1.5 font-serif text-3xl font-semibold leading-tight text-[#1C1917]">
            FSSA (2005 / 2006) Statutory Compendium &amp; Rules 2011
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#57534E]">
            Every section, parliamentary amendment, rule, and Haryana enforcement guideline below
            powers the Hindi/English Citizen AI Agent and exports cleanly for open-source deployment.
          </p>
        </div>

        <div
          role="group"
          aria-label="Reading language preference"
          className="inline-flex border border-[#D6CEBE] bg-[#FBF9F5] p-0.5"
        >
          {(
            [
              { id: 'both', label: 'EN + हिन्दी' },
              { id: 'hi', label: 'हिन्दी' },
              { id: 'en', label: 'English' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setReadingLang(mode.id)}
              className={`cursor-pointer whitespace-nowrap px-3 py-1.5 text-xs font-medium transition-colors ${
                readingLang === mode.id
                  ? 'bg-[#1C1917] text-[#FBF9F5]'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Pull Form for Additional Bare Act Sections / Amendments / Rules */}
      <form
        onSubmit={handlePullStatute}
        className="mt-8 border border-[#D6CEBE] bg-[#F3EFE7]/70 p-5"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label htmlFor="pull-statute-input" className="block text-xs font-medium text-[#1C1917]">
              Pull Additional FSSA Bare Act Sections, Amendments or Rules into the LLM Corpus
            </label>
            <input
              id="pull-statute-input"
              type="text"
              value={pullQuery}
              onChange={(e) => setPullQuery(e.target.value)}
              placeholder="e.g. Section 27 liability of manufacturers, FSS Packaging Regulations 2018, FSS Licensing Amendment 2024"
              className="mt-2 h-11 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#14532D] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={pulling || !pullQuery.trim()}
            className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap bg-[#14532D] px-5 text-xs font-medium text-[#FBF9F5] transition-colors duration-150 hover:bg-[#0F3F22] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pulling ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Pulling from India Code / FSSAI...</span>
              </>
            ) : (
              <>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pull into LLM Knowledge Base</span>
              </>
            )}
          </button>
        </div>

        {pullStatus && (
          <p className="mt-3 text-xs font-medium text-[#14532D]">{pullStatus}</p>
        )}
        {pullError && (
          <div className="mt-3 flex items-center gap-2 text-xs text-[#9A3412]">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{pullError}</span>
          </div>
        )}
      </form>

      {/* Filter Tabs + Search */}
      <div className="mt-6 flex flex-col gap-4 border-b border-[#E5DFD3] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {STATUTE_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter(type)}
              className={`cursor-pointer whitespace-nowrap px-3 py-1.5 text-xs font-medium transition-colors ${
                typeFilter === type
                  ? 'bg-[#14532D] text-[#FBF9F5]'
                  : 'border border-[#E5DFD3] bg-[#FBF9F5] text-[#57534E] hover:border-[#D6CEBE] hover:text-[#1C1917]'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#78716C]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter sections, rules, Hindi/English..."
            aria-label="Filter FSSA Bare Act compendium"
            className="h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] pr-3 pl-9 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#14532D] focus:outline-none"
          />
        </div>
      </div>

      {/* Statutory Compendium List */}
      {loading ? (
        <div className="divide-y divide-[#E5DFD3] py-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="animate-pulse py-6">
              <div className="h-3 w-40 bg-[#EBE6DF]" />
              <div className="mt-2 h-5 w-2/3 bg-[#EBE6DF]" />
            </div>
          ))}
        </div>
      ) : (
        <div className="divide-y divide-[#E5DFD3]">
          {filteredStatutes.map((statute) => {
            const isExpanded =
              expandedIds.has(statute.id) || highlightedStatuteId === statute.id;
            const safeUrl = getSafeExternalUrl(statute.sourceUrl);
            const isHighlighted = highlightedStatuteId === statute.id;

            return (
              <article
                id={`statute-${statute.id}`}
                key={statute.id}
                className={`py-6 transition-colors duration-200 ${
                  isHighlighted ? 'bg-[#14532D]/5 px-4' : ''
                }`}
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                      <span className="font-mono font-medium tabular-nums text-[#14532D]">
                        {statute.citation}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{statute.type}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{statute.year}</span>
                      <span aria-hidden="true">·</span>
                      <span>{statute.chapter}</span>
                    </div>

                    <h3 className="mt-1.5 font-serif text-xl font-semibold text-[#1C1917]">
                      <button
                        type="button"
                        onClick={() => toggleExpand(statute.id)}
                        className="cursor-pointer text-left transition-colors hover:text-[#14532D]"
                      >
                        {statute.title}
                      </button>
                    </h3>

                    {(readingLang === 'both' || readingLang === 'hi') && (
                      <p className="mt-2 text-sm leading-relaxed text-[#1C1917]">
                        {statute.summaryHi}
                      </p>
                    )}
                    {(readingLang === 'both' || readingLang === 'en') && (
                      <p className="mt-1.5 text-sm leading-relaxed text-[#57534E]">
                        {statute.summaryEn}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onAskAboutStatute(statute)}
                      className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border border-[#14532D] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#14532D] transition-colors hover:bg-[#14532D] hover:text-[#FBF9F5]"
                    >
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Ask AI</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleExpand(statute.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-[#D6CEBE] bg-[#FBF9F5] text-[#292524] hover:bg-[#F3EFE7]"
                      aria-label={isExpanded ? 'Collapse provision details' : 'Expand provision details'}
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-5 grid grid-cols-1 gap-6 border-t border-[#E5DFD3] pt-5 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-7">
                      <div>
                        <h4 className="text-xs font-semibold text-[#57534E]">
                          Statutory Provisions Digest
                        </h4>
                        <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-[#292524]">
                          {statute.provisionsOverview}
                        </p>
                      </div>

                      <div>
                        <h4 className="text-xs font-semibold text-[#57534E]">
                          Practical Citizen Rights &amp; Actions
                        </h4>
                        <ul className="mt-2 space-y-1.5 text-sm text-[#292524]">
                          {statute.citizenRights.map((right, idx) => (
                            <li key={idx} className="flex gap-2.5">
                              <span className="font-mono text-xs tabular-nums text-[#9A3412] pt-0.5">
                                {String(idx + 1).padStart(2, '0')}.
                              </span>
                              <span>{right}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="space-y-3 border-t border-[#E5DFD3] pt-4 text-xs lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
                      {statute.penaltiesOrRelief && (
                        <div>
                          <div className="font-medium text-[#9A3412]">
                            Statutory Penalty or Citizen Relief
                          </div>
                          <p className="mt-1 font-mono leading-relaxed text-[#1C1917]">
                            {statute.penaltiesOrRelief}
                          </p>
                        </div>
                      )}

                      <div>
                        <div className="font-medium text-[#14532D]">
                          Haryana State Enforcement Context
                        </div>
                        <p className="mt-1 leading-relaxed text-[#292524]">
                          {statute.haryanaRelevance}
                        </p>
                      </div>

                      {safeUrl && (
                        <div className="pt-1">
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-medium text-[#14532D] underline underline-offset-4 hover:text-[#0F3F22]"
                          >
                            <span>View Official Gazette / India Code Source</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
