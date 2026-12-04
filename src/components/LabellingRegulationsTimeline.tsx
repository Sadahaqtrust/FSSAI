import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Archive,
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  ExternalLink,
  FileWarning,
  Loader2,
  MessageSquareText,
  Plus,
  RefreshCw,
  Scale,
  Search,
  ShoppingBag,
} from 'lucide-react';
import type {
  LabellingApiResponse,
  LabellingInstrumentType,
  LabellingRecord,
  LabellingSyncResponse,
  LegalStatus,
} from '../types/labelling.ts';
import { formatDisplayDate, getSafeExternalUrl } from '../utils/url.ts';

interface LabellingRegulationsTimelineProps {
  onAskAboutLabelling: (record: LabellingRecord) => void;
}

const SYNC_SCOPES = [
  'Both Gazetted & Non-Gazetted',
  'Gazetted Labelling Amendments (2011–2026)',
  'Non-Gazetted E-Commerce / Quick-Commerce Advisories',
] as const;

const INSTRUMENT_OPTIONS: LabellingInstrumentType[] = [
  'Non-Gazetted E-Commerce Guideline',
  'Non-Gazetted Direction / Advisory',
  'Gazetted Amendment',
  'Gazetted Regulation (Original)',
  'Withdrawn / Superseded Advisory',
];

const STATUS_OPTIONS: LegalStatus[] = [
  'Active',
  'Upcoming Enforcement',
  'Superseded',
  'Withdrawn',
];

export function LabellingRegulationsTimeline({
  onAskAboutLabelling,
}: LabellingRegulationsTimelineProps) {
  const [records, setRecords] = useState<LabellingRecord[]>([]);
  const [stats, setStats] = useState<LabellingApiResponse['stats']>({
    total: 0,
    gazetted: 0,
    nonGazetted: 0,
    ecommerceCount: 0,
    activeCount: 0,
    upcomingCount: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filters
  const [modeFilter, setModeFilter] = useState<'all' | 'gazetted' | 'non-gazetted'>('all');
  const [statusFilter, setStatusFilter] = useState<'All' | LegalStatus>('All');
  const [ecommerceOnly, setEcommerceOnly] = useState<boolean>(false);
  const [langView, setLangView] = useState<'both' | 'hi' | 'en'>('both');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('asc');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>('lbl-2026-amend-1');

  // Live FSSAI Search Sync state
  const [syncScope, setSyncScope] = useState<string>(SYNC_SCOPES[0]);
  const [syncTopic, setSyncTopic] = useState<string>('');
  const [syncing, setSyncing] = useState<boolean>(false);
  const [syncResult, setSyncResult] = useState<LabellingSyncResponse | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Manual circular entry form state
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [title, setTitle] = useState<string>('');
  const [officialRef, setOfficialRef] = useState<string>('');
  const [instrumentType, setInstrumentType] = useState<LabellingInstrumentType>(
    'Non-Gazetted E-Commerce Guideline'
  );
  const [legalStatus, setLegalStatus] = useState<LegalStatus>('Active');
  const [issuedDate, setIssuedDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [effectiveDate, setEffectiveDate] = useState<string>('Immediate');
  const [appliesToEcommerce, setAppliesToEcommerce] = useState<boolean>(true);
  const [summaryEn, setSummaryEn] = useState<string>('');
  const [summaryHi, setSummaryHi] = useState<string>('');
  const [keyMandatesText, setKeyMandatesText] = useState<string>('');
  const [ecommerceImpact, setEcommerceImpact] = useState<string>('');
  const [sourceUrl, setSourceUrl] = useState<string>('');

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/labelling');
      if (!res.ok) throw new Error('Unable to load FSSAI food labelling & e-commerce archive.');
      const data = (await res.json()) as LabellingApiResponse;
      setRecords(data.records);
      setStats(data.stats);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load archive.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRecords();
  }, [fetchRecords]);

  const handleSync = async (e: FormEvent) => {
    e.preventDefault();
    setSyncing(true);
    setSyncError(null);
    setSyncResult(null);
    try {
      const res = await fetch('/api/labelling/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scope: syncScope,
          topic: syncTopic.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Live FSSAI sync failed.');
      }
      const typed = data as LabellingSyncResponse;
      setSyncResult(typed);
      if (typed.added.length > 0) {
        setRecords((prev) => [...typed.added, ...prev]);
        setStats(typed.stats);
        setExpandedId(typed.added[0].id);
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Unable to complete live FSSAI sync.');
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateRecord = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setFormSuccess(null);
    try {
      const isGazetted =
        instrumentType === 'Gazetted Regulation (Original)' ||
        instrumentType === 'Gazetted Amendment';

      const res = await fetch('/api/labelling', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          officialRef,
          instrumentType,
          isGazetted,
          appliesToEcommerce,
          legalStatus,
          issuedDate,
          effectiveDate,
          summaryEn,
          summaryHi,
          keyMandates: keyMandatesText,
          ecommerceImpact,
          sourceUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not save circular record.');
      }
      const created = data.record as LabellingRecord;
      setRecords((prev) => [created, ...prev]);
      if (data.stats) setStats(data.stats);
      setExpandedId(created.id);
      setFormSuccess(`Logged ${created.versionCode} (${created.officialRef}) into the archive.`);
      setTitle('');
      setOfficialRef('');
      setSummaryEn('');
      setSummaryHi('');
      setKeyMandatesText('');
      setEcommerceImpact('');
      setSourceUrl('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save record.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = records.filter((rec) => {
      if (modeFilter === 'gazetted' && !rec.isGazetted) return false;
      if (modeFilter === 'non-gazetted' && rec.isGazetted) return false;
      if (statusFilter !== 'All' && rec.legalStatus !== statusFilter) return false;
      if (ecommerceOnly && !rec.appliesToEcommerce) return false;
      if (q) {
        const hay = [
          rec.versionCode,
          rec.title,
          rec.officialRef,
          rec.instrumentType,
          rec.summaryEn,
          rec.summaryHi,
          rec.ecommerceImpact ?? '',
          rec.legalEnforceabilityNote,
          ...rec.keyMandates,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) =>
      sortOrder === 'asc'
        ? a.issuedDate.localeCompare(b.issuedDate)
        : b.issuedDate.localeCompare(a.issuedDate)
    );
  }, [records, modeFilter, statusFilter, ecommerceOnly, searchQuery, sortOrder]);

  const hasActiveFilters =
    modeFilter !== 'all' ||
    statusFilter !== 'All' ||
    ecommerceOnly ||
    searchQuery.trim().length > 0;

  return (
    <section
      id="labelling-ecommerce"
      className="mx-auto max-w-[1240px] border-t border-[#E5DFD3] px-5 py-14 sm:px-8 sm:py-16"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-[#57534E]">
            Complete Labelling Evolution (2011 → 2026) &amp; E-Commerce Compliance Ledger
          </p>
          <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#1C1917] sm:text-4xl">
            FSSAI Food Labelling Regulations &amp; Non-Gazetted E-Commerce Guidelines
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#57534E]">
            Chronological register tracking every major FSSAI Food Labelling milestone from the
            original 2011 Packaging &amp; Labelling Regulations through the 2020 Labelling &amp;
            Display Code and 2026 Amendments—alongside operational orders, advisories, and
            withdrawals issued for e-commerce and quick-commerce marketplaces without Official
            Gazette notification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href="/api/labelling.csv"
            className="inline-flex items-center gap-1.5 whitespace-nowrap border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F3EFE7]"
          >
            <Download className="h-3.5 w-3.5 text-[#57534E]" aria-hidden="true" />
            <span>Export CSV</span>
          </a>
          <a
            href="/api/labelling.json"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 whitespace-nowrap border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F3EFE7]"
          >
            <span>JSON API</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#57534E]" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap bg-[#14532D] px-4 py-2 text-xs font-medium text-[#FBF9F5] transition-colors hover:bg-[#0F3F22]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showAddForm ? 'Close Entry Form' : 'Log Circular / Advisory'}</span>
          </button>
        </div>
      </div>

      {/* 4-Column Summary Strip */}
      <div className="mt-8 grid grid-cols-2 divide-y divide-[#E5DFD3] border-y border-[#E5DFD3] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="py-4 sm:pr-6">
          <div className="text-xs text-[#57534E]">Total Instruments Indexed</div>
          <div className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#1C1917]">
            {stats.total}
          </div>
          <div className="mt-0.5 text-xs text-[#57534E]">
            {stats.activeCount} active · {stats.upcomingCount} upcoming
          </div>
        </div>

        <div className="py-4 sm:px-6">
          <div className="text-xs text-[#57534E]">Gazetted Regulations (2011–2026)</div>
          <div className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#14532D]">
            {stats.gazetted}
          </div>
          <div className="mt-0.5 text-xs text-[#57534E]">Notified under Sec. 92 FSSA</div>
        </div>

        <div className="py-4 sm:px-6">
          <div className="text-xs text-[#57534E]">Non-Gazetted Directives</div>
          <div className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#9A3412]">
            {stats.nonGazetted}
          </div>
          <div className="mt-0.5 text-xs text-[#57534E]">Orders, advisories &amp; withdrawals</div>
        </div>

        <div className="py-4 sm:pl-6">
          <div className="text-xs text-[#57534E]">E-Commerce Applicable</div>
          <div className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#1C1917]">
            {stats.ecommerceCount}
          </div>
          <div className="mt-0.5 text-xs text-[#57534E]">Marketplaces &amp; quick-commerce</div>
        </div>
      </div>

      {/* Legal Distinction Primer: Gazetted vs. Non-Gazetted */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="border border-[#E5DFD3] bg-[#FBF9F5] p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#14532D]">
            <Scale className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Gazetted Regulations (Section 92, FSSA 2006)</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#292524]">
            Framed after draft publication, public comments, Central Government approval, and
            Official Gazette of India notification. From January 2025 onward, all new labelling
            amendments follow a uniform annual enforcement date of{' '}
            <span className="font-mono font-medium tabular-nums text-[#1C1917]">July 1</span> with
            at least a 180-day transition window.
          </p>
        </div>

        <div className="border border-[#E5DFD3] bg-[#F3EFE7]/65 p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#9A3412]">
            <FileWarning className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Non-Gazetted E-Commerce Advisories &amp; Directions (Sec. 16(5))</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#292524]">
            Issued directly by FSSAI as executive orders, advisories, or Section 16(5) operational
            directions without Gazette publication—covering 30% / 45-day remaining shelf life,
            separate food/non-food delivery, “Health Drink” &amp; “100% Juice” delistings, and A1/A2
            milk claims (which can also be rapidly withdrawn via subsequent order).
          </p>
        </div>
      </div>

      {/* Collapsible Manual Circular / Amendment Logging Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateRecord}
          className="mt-6 space-y-4 border border-[#D6CEBE] bg-[#F3EFE7]/80 p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD3] pb-3">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                Log New FSSAI Labelling Amendment or Non-Gazetted Circular
              </h3>
              <p className="text-xs text-[#57534E]">
                Records are saved persistently and immediately available to the Haryana AI Agent and
                JSON/CSV exports.
              </p>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-center gap-2 border border-[#9A3412]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#7F1D1D]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-[#9A3412]" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}
          {formSuccess && (
            <div
              role="status"
              className="flex items-center gap-2 border border-[#14532D]/30 bg-[#F0FDF4] px-3.5 py-2.5 text-xs text-[#14532D]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formSuccess}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <label className="block text-xs font-medium text-[#292524]">
                Regulation / Advisory Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. FSSAI Advisory on Dark Store Cold-Chain & Expiry Transparency"
                className="mt-1 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-6">
              <label className="block text-xs font-medium text-[#292524]">
                Official Reference (G.S.R. / F.No. / Order Ref) *
              </label>
              <input
                type="text"
                required
                value={officialRef}
                onChange={(e) => setOfficialRef(e.target.value)}
                placeholder="e.g. F.No. RCD-01001/2/2025-Regulatory-FSSAI (Non-Gazetted)"
                className="mt-1 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-[#292524]">Instrument Type</label>
              <select
                value={instrumentType}
                onChange={(e) => setInstrumentType(e.target.value as LabellingInstrumentType)}
                className="mt-1 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              >
                {INSTRUMENT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-[#292524]">Legal Status</label>
              <select
                value={legalStatus}
                onChange={(e) => setLegalStatus(e.target.value as LegalStatus)}
                className="mt-1 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#292524]">Issued Date</label>
              <input
                type="date"
                value={issuedDate}
                onChange={(e) => setIssuedDate(e.target.value)}
                className="mt-1 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-2.5 font-mono text-xs text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-[#292524]">Effective Date</label>
              <input
                type="text"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                placeholder="e.g. 2027-07-01 or Immediate"
                className="mt-1 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-6">
              <label className="block text-xs font-medium text-[#292524]">
                Plain-Language Summary (English) *
              </label>
              <textarea
                rows={2}
                required
                value={summaryEn}
                onChange={(e) => setSummaryEn(e.target.value)}
                placeholder="Concise summary of the labelling mandate or e-commerce advisory..."
                className="mt-1 w-full border border-[#D6CEBE] bg-[#FBF9F5] p-2.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-6">
              <label className="block text-xs font-medium text-[#292524]">
                Plain-Language Summary (हिन्दी — Optional)
              </label>
              <textarea
                rows={2}
                value={summaryHi}
                onChange={(e) => setSummaryHi(e.target.value)}
                placeholder="सरल हिन्दी सारांश..."
                className="mt-1 w-full border border-[#D6CEBE] bg-[#FBF9F5] p-2.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-6">
              <label className="block text-xs font-medium text-[#292524]">
                Key Mandates (one per line)
              </label>
              <textarea
                rows={3}
                value={keyMandatesText}
                onChange={(e) => setKeyMandatesText(e.target.value)}
                placeholder="Mandate 1&#10;Mandate 2&#10;Mandate 3"
                className="mt-1 w-full border border-[#D6CEBE] bg-[#FBF9F5] p-2.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-6 space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#292524]">
                  E-Commerce / Marketplace Impact
                </label>
                <input
                  type="text"
                  value={ecommerceImpact}
                  onChange={(e) => setEcommerceImpact(e.target.value)}
                  placeholder="How Amazon, Flipkart, Blinkit, Zepto, Swiggy, Zomato sellers must comply..."
                  className="mt-1 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#292524]">
                  Official Source URL (fssai.gov.in / egazette.gov.in / pib.gov.in)
                </label>
                <input
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://www.fssai.gov.in/..."
                  className="mt-1 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#292524]">
              <input
                type="checkbox"
                checked={appliesToEcommerce}
                onChange={(e) => setAppliesToEcommerce(e.target.checked)}
                className="h-4 w-4 accent-[#14532D]"
              />
              <span>Applies directly to E-Commerce / Quick-Commerce Marketplaces</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-2 bg-[#14532D] px-5 py-2.5 text-xs font-medium text-[#FBF9F5] transition-colors hover:bg-[#0F3F22] disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Saving Record...</span>
                </>
              ) : (
                <span>Save to Labelling Archive</span>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Live FSSAI Regulatory & E-Commerce Advisory Sync Bar */}
      <form
        onSubmit={handleSync}
        className="mt-6 border border-[#E5DFD3] bg-[#F3EFE7]/75 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-[#1C1917]">
            Live FSSAI Gazette &amp; Non-Gazetted Circular Sync (Web-Grounded)
          </div>
          <a
            href="#bare-acts"
            className="text-xs font-medium text-[#14532D] underline underline-offset-4 hover:text-[#0F3F22]"
          >
            Jump to FSSA Bare Act Library ↓
          </a>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <select
              aria-label="Sync target scope"
              value={syncScope}
              onChange={(e) => setSyncScope(e.target.value)}
              className="h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
            >
              {SYNC_SCOPES.map((sc) => (
                <option key={sc} value={sc}>
                  {sc}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-5">
            <input
              type="text"
              value={syncTopic}
              onChange={(e) => setSyncTopic(e.target.value)}
              placeholder="Optional topic (e.g. FOPL nutrition star, ORS drink, dairy logo, quick commerce)..."
              aria-label="Optional labelling sync topic"
              className="h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={syncing}
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap bg-[#1C1917] px-4 text-xs font-medium text-[#FBF9F5] transition-colors hover:bg-[#292524] disabled:opacity-55"
            >
              {syncing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Scanning FSSAI...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pull Latest Updates</span>
                </>
              )}
            </button>
          </div>
        </div>

        {syncError && (
          <div
            role="alert"
            className="mt-3 flex items-center gap-2 border border-[#9A3412]/30 bg-[#FEF2F2] px-3.5 py-2 text-xs text-[#7F1D1D]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-[#9A3412]" aria-hidden="true" />
            <span>{syncError}</span>
          </div>
        )}

        {syncResult && (
          <div className="mt-3 border border-[#14532D]/25 bg-[#FBF9F5] p-3.5 text-xs text-[#292524]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-[#14532D]">{syncResult.summary}</span>
              <span className="font-mono tabular-nums text-[#57534E]">
                +{syncResult.added.length} added · {syncResult.skippedDuplicates} duplicates skipped
              </span>
            </div>
            {syncResult.groundingSources.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#57534E]">
                <span className="font-medium text-[#292524]">Sources:</span>
                {syncResult.groundingSources.slice(0, 4).map((src) => {
                  const safe = getSafeExternalUrl(src.url);
                  return safe ? (
                    <a
                      key={src.url}
                      href={safe}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-[#14532D]"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                    </a>
                  ) : null;
                })}
              </div>
            )}
          </div>
        )}
      </form>

      {/* Filter & View Controls */}
      <div className="mt-8 space-y-4 border-y border-[#E5DFD3] bg-[#F3EFE7]/50 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Gazetted vs Non-Gazetted segmented toggle */}
          <div
            role="group"
            aria-label="Filter by Gazette notification status"
            className="inline-flex flex-wrap border border-[#D6CEBE] bg-[#FBF9F5] p-0.5"
          >
            {(
              [
                ['all', `All Instruments (${records.length})`],
                ['gazetted', `Gazetted Regulations (${stats.gazetted})`],
                ['non-gazetted', `Non-Gazetted E-Commerce (${stats.nonGazetted})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setModeFilter(key)}
                className={`cursor-pointer whitespace-nowrap px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  modeFilter === key
                    ? key === 'non-gazetted'
                      ? 'bg-[#9A3412] text-[#FBF9F5]'
                      : 'bg-[#1C1917] text-[#FBF9F5]'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Language & Sort controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Display language"
              className="inline-flex border border-[#D6CEBE] bg-[#FBF9F5] p-0.5"
            >
              {(
                [
                  ['both', 'EN + हिन्दी'],
                  ['hi', 'हिन्दी'],
                  ['en', 'English'],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLangView(code)}
                  className={`cursor-pointer whitespace-nowrap px-2.5 py-1 text-xs font-medium transition-colors ${
                    langView === code
                      ? 'bg-[#14532D] text-[#FBF9F5]'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              className="cursor-pointer whitespace-nowrap border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 font-mono text-xs text-[#292524] transition-colors hover:bg-[#EBE6DF]"
            >
              {sortOrder === 'asc' ? 'Order: 2011 → 2026' : 'Order: 2026 → 2011'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#78716C]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 2011, 2020, 2026 dairy logo, 45 days shelf life, Health Drink, A1/A2, ORS, RDA..."
              aria-label="Search FSSAI food labelling regulations and e-commerce guidelines"
              className="h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] pr-3 pl-10 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="Filter by legal status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | LegalStatus)}
              className="h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
            >
              <option value="All">All Legal Statuses</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#292524]">
              <input
                type="checkbox"
                checked={ecommerceOnly}
                onChange={(e) => setEcommerceOnly(e.target.checked)}
                className="h-4 w-4 accent-[#14532D]"
              />
              <span>E-Commerce Only</span>
            </label>
          </div>

          <div className="sm:col-span-1">
            <button
              type="button"
              disabled={!hasActiveFilters}
              onClick={() => {
                setModeFilter('all');
                setStatusFilter('All');
                setEcommerceOnly(false);
                setSearchQuery('');
              }}
              className="h-10 w-full cursor-pointer border border-[#D6CEBE] bg-[#FBF9F5] text-xs font-medium text-[#292524] transition-colors hover:bg-[#EBE6DF] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Ledger Rows */}
      {errorMsg && (
        <div
          role="alert"
          className="mt-6 flex items-center justify-between gap-4 border border-[#9A3412]/30 bg-[#FEF2F2] p-4 text-sm text-[#7F1D1D]"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#9A3412]" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchRecords()}
            className="cursor-pointer border border-[#9A3412]/40 px-3 py-1 text-xs font-medium hover:bg-white"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="divide-y divide-[#E5DFD3] py-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="animate-pulse py-6">
              <div className="h-3 w-44 bg-[#EBE6DF]" />
              <div className="mt-3 h-5 w-3/4 bg-[#EBE6DF]" />
              <div className="mt-2 h-4 w-5/6 bg-[#F3EFE7]" />
            </div>
          ))}
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="border-b border-[#E5DFD3] py-14 text-center">
          <p className="font-serif text-xl text-[#1C1917]">
            No labelling regulations or e-commerce advisories match your filter.
          </p>
          <p className="mt-2 text-sm text-[#57534E]">
            Clear filters or run a live web sync above to pull newer FSSAI circulars.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E5DFD3]">
          {filteredRecords.map((rec) => {
            const isExpanded = expandedId === rec.id;
            const safeUrl = getSafeExternalUrl(rec.sourceUrl);

            return (
              <article
                key={rec.id}
                className="py-6 transition-colors duration-150 hover:bg-[#F3EFE7]/35 lg:px-3"
              >
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
                  {/* Left Chronology & Legal Classification Column */}
                  <div className="lg:col-span-3">
                    <div className="font-mono text-xs font-semibold tabular-nums text-[#1C1917]">
                      {rec.versionCode}
                    </div>

                    <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium">
                      {rec.isGazetted ? (
                        <>
                          <Scale
                            className="h-3.5 w-3.5 shrink-0 text-[#14532D]"
                            aria-hidden="true"
                          />
                          <span className="text-[#14532D]">Gazetted Regulation</span>
                        </>
                      ) : (
                        <>
                          <FileWarning
                            className="h-3.5 w-3.5 shrink-0 text-[#9A3412]"
                            aria-hidden="true"
                          />
                          <span className="text-[#9A3412]">Non-Gazetted Directive</span>
                        </>
                      )}
                    </div>

                    <div className="mt-2 space-y-0.5 font-mono text-[11px] tabular-nums text-[#57534E]">
                      <div>Issued: {formatDisplayDate(rec.issuedDate)}</div>
                      <div>Effective: {rec.effectiveDate}</div>
                    </div>

                    <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium">
                      {rec.legalStatus === 'Active' && (
                        <>
                          <CheckCircle2
                            className="h-3.5 w-3.5 text-[#14532D]"
                            aria-hidden="true"
                          />
                          <span className="text-[#14532D]">Active</span>
                        </>
                      )}
                      {rec.legalStatus === 'Upcoming Enforcement' && (
                        <>
                          <Clock className="h-3.5 w-3.5 text-[#9A3412]" aria-hidden="true" />
                          <span className="text-[#9A3412]">Upcoming Enforcement</span>
                        </>
                      )}
                      {rec.legalStatus === 'Superseded' && (
                        <>
                          <Archive className="h-3.5 w-3.5 text-[#57534E]" aria-hidden="true" />
                          <span className="text-[#57534E]">Superseded</span>
                        </>
                      )}
                      {rec.legalStatus === 'Withdrawn' && (
                        <>
                          <Ban className="h-3.5 w-3.5 text-[#9A3412]" aria-hidden="true" />
                          <span className="text-[#9A3412]">Withdrawn</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Center Title, Ref & Bilingual Summary */}
                  <div className="lg:col-span-6">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                      <span className="font-medium text-[#292524]">{rec.instrumentType}</span>
                      {rec.appliesToEcommerce && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-medium text-[#1C1917]">
                            <ShoppingBag className="h-3 w-3 text-[#9A3412]" aria-hidden="true" />
                            <span>E-Commerce Applicable</span>
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="mt-1.5 font-serif text-xl font-semibold leading-snug text-[#1C1917]">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : rec.id)}
                        className="cursor-pointer text-left transition-colors hover:text-[#14532D]"
                      >
                        {rec.title}
                      </button>
                    </h3>

                    <p className="mt-1 font-mono text-[11px] text-[#78716C]">{rec.officialRef}</p>

                    {(langView === 'both' || langView === 'en') && (
                      <p className="mt-2.5 text-sm leading-relaxed text-[#292524]">
                        {rec.summaryEn}
                      </p>
                    )}

                    {(langView === 'both' || langView === 'hi') && (
                      <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                        {rec.summaryHi}
                      </p>
                    )}

                    {isExpanded && (
                      <div className="mt-4 space-y-4 border-t border-[#E5DFD3] pt-4">
                        <div>
                          <div className="text-xs font-semibold text-[#1C1917]">
                            Key Labelling &amp; Compliance Mandates
                          </div>
                          <ol className="mt-2 space-y-1.5 text-sm leading-relaxed text-[#292524]">
                            {rec.keyMandates.map((mandate, i) => (
                              <li key={i} className="flex gap-2.5">
                                <span className="font-mono text-xs tabular-nums text-[#78716C]">
                                  {String(i + 1).padStart(2, '0')}.
                                </span>
                                <span>{mandate}</span>
                              </li>
                            ))}
                          </ol>
                        </div>

                        {rec.ecommerceImpact && (
                          <div className="border border-[#E5DFD3] bg-[#F3EFE7]/75 p-3.5">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9A3412]">
                              <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>E-Commerce &amp; Quick-Commerce Marketplace Impact</span>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#292524]">
                              {rec.ecommerceImpact}
                            </p>
                          </div>
                        )}

                        <div className="text-xs leading-relaxed text-[#57534E]">
                          <span className="font-semibold text-[#1C1917]">
                            Legal Enforceability:{' '}
                          </span>
                          {rec.legalEnforceabilityNote}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Actions Column */}
                  <div className="flex flex-wrap items-center gap-3 lg:col-span-3 lg:flex-col lg:items-end">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : rec.id)}
                      className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-medium text-[#1C1917] underline underline-offset-4 hover:text-[#14532D]"
                    >
                      <span>{isExpanded ? 'Hide Mandates' : 'Read Mandates'}</span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onAskAboutLabelling(rec)}
                      className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border border-[#14532D] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#14532D] transition-colors hover:bg-[#14532D] hover:text-[#FBF9F5]"
                    >
                      <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Ask AI</span>
                    </button>

                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-[#57534E] hover:text-[#14532D]"
                      >
                        <span>Official Source</span>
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
  );
}
