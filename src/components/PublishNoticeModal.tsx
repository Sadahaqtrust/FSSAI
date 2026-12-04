import { useEffect, useState, type FormEvent } from 'react';
import { X, AlertCircle } from 'lucide-react';
import {
  AD_CATEGORIES,
  INDIAN_STATES_AND_UTS,
  type AdCategory,
  type CampaignMedium,
  type FoodSafetyAd,
  type PublishStatus,
} from '../types/ad.ts';

interface PublishNoticeModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (ad: FoodSafetyAd) => void;
}

const MEDIUMS: CampaignMedium[] = [
  'Print & Gazette',
  'Television & Radio',
  'Digital & Social Media',
  'Outdoor & Transit',
  'Official Portal Notice',
];

export function PublishNoticeModal({ open, onClose, onCreated }: PublishNoticeModalProps) {
  const [title, setTitle] = useState('');
  const [campaignTagline, setCampaignTagline] = useState('');
  const [authorityName, setAuthorityName] = useState(
    'Food Safety and Standards Authority of India (FSSAI)'
  );
  const [stateOrUT, setStateOrUT] = useState('All India (Central)');
  const [category, setCategory] = useState<AdCategory>('Public Notice & Advisory');
  const [medium, setMedium] = useState<CampaignMedium>('Print & Gazette');
  const [fssaReference, setFssaReference] = useState(
    'Food Safety and Standards Act, 2006 (Bill 2005)'
  );
  const [publishedDate, setPublishedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [sourceUrl, setSourceUrl] = useState('https://www.fssai.gov.in/');
  const [summary, setSummary] = useState('');
  const [keyDirectives, setKeyDirectives] = useState('');
  const [status, setStatus] = useState<PublishStatus>('Published');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleStateChange = (nextState: string) => {
    setStateOrUT(nextState);
    if (nextState === 'All India (Central)') {
      setAuthorityName('Food Safety and Standards Authority of India (FSSAI)');
    } else {
      setAuthorityName(`Food and Drug Administration (FDA), ${nextState}`);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          campaignTagline,
          authorityName,
          authorityScope:
            stateOrUT === 'All India (Central)' ? 'Central (FSSAI)' : 'State FDA',
          stateOrUT,
          category,
          medium,
          fssaReference,
          publishedDate,
          sourceUrl,
          summary,
          fullText: summary,
          keyDirectives,
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not publish advertisement notice.');
      }

      onCreated(data.ad as FoodSafetyAd);
      setTitle('');
      setCampaignTagline('');
      setSummary('');
      setKeyDirectives('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save notice.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#D6CEBE] bg-[#FBF9F5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-[#E5DFD3] bg-[#FBF9F5] px-6 py-4">
          <div>
            <h2
              id="publish-modal-title"
              className="font-serif text-xl font-semibold text-[#1C1917]"
            >
              Publish Official FSSAI or State FDA Notice
            </h2>
            <p className="mt-0.5 text-xs text-[#57534E]">
              Record a verified government advertisement for syndication on foodsafety.sadahaq.org
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-10 w-10 cursor-pointer items-center justify-center border border-[#E5DFD3] text-[#292524] hover:bg-[#F3EFE7]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 border border-[#9A3412]/30 bg-[#FEF2F2] px-4 py-3 text-sm text-[#7F1D1D]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9A3412]" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="pub-title" className="block text-xs font-medium text-[#292524]">
              Official Advertisement / Notice Headline
            </label>
            <input
              id="pub-title"
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Public Notice Prohibiting Unlicensed Bottled Water Plants"
              className="mt-1.5 h-11 w-full border border-[#D6CEBE] bg-white px-3.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pub-state" className="block text-xs font-medium text-[#292524]">
                Jurisdiction
              </label>
              <select
                id="pub-state"
                value={stateOrUT}
                onChange={(e) => handleStateChange(e.target.value)}
                className="mt-1.5 h-11 w-full border border-[#D6CEBE] bg-white px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              >
                {INDIAN_STATES_AND_UTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pub-authority" className="block text-xs font-medium text-[#292524]">
                Issuing Department Name
              </label>
              <input
                id="pub-authority"
                required
                type="text"
                value={authorityName}
                onChange={(e) => setAuthorityName(e.target.value)}
                className="mt-1.5 h-11 w-full border border-[#D6CEBE] bg-white px-3.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="pub-category" className="block text-xs font-medium text-[#292524]">
                Category
              </label>
              <select
                id="pub-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as AdCategory)}
                className="mt-1.5 h-11 w-full border border-[#D6CEBE] bg-white px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              >
                {AD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pub-medium" className="block text-xs font-medium text-[#292524]">
                Campaign Medium
              </label>
              <select
                id="pub-medium"
                value={medium}
                onChange={(e) => setMedium(e.target.value as CampaignMedium)}
                className="mt-1.5 h-11 w-full border border-[#D6CEBE] bg-white px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              >
                {MEDIUMS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pub-date" className="block text-xs font-medium text-[#292524]">
                Publication Date
              </label>
              <input
                id="pub-date"
                required
                type="date"
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
                className="mt-1.5 h-11 w-full border border-[#D6CEBE] bg-white px-3 font-mono text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pub-fssa" className="block text-xs font-medium text-[#292524]">
                FSSA Section / Regulation Reference
              </label>
              <input
                id="pub-fssa"
                type="text"
                value={fssaReference}
                onChange={(e) => setFssaReference(e.target.value)}
                className="mt-1.5 h-11 w-full border border-[#D6CEBE] bg-white px-3.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pub-url" className="block text-xs font-medium text-[#292524]">
                Official Source URL (https://)
              </label>
              <input
                id="pub-url"
                required
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://fssai.gov.in/..."
                className="mt-1.5 h-11 w-full border border-[#D6CEBE] bg-white px-3.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pub-tagline" className="block text-xs font-medium text-[#292524]">
              Campaign Tagline or Slogan (Optional)
            </label>
            <input
              id="pub-tagline"
              type="text"
              value={campaignTagline}
              onChange={(e) => setCampaignTagline(e.target.value)}
              placeholder="e.g. Check the 14-digit FSSAI License Before Every Purchase"
              className="mt-1.5 h-11 w-full border border-[#D6CEBE] bg-white px-3.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pub-summary" className="block text-xs font-medium text-[#292524]">
              Advertisement Summary &amp; Statutory Text
            </label>
            <textarea
              id="pub-summary"
              required
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Summarize the official advertisement, public warning, or compliance deadline..."
              className="mt-1.5 w-full border border-[#D6CEBE] bg-white p-3.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pub-directives" className="block text-xs font-medium text-[#292524]">
              Key Citizen / FBO Directives (One per line)
            </label>
            <textarea
              id="pub-directives"
              rows={3}
              value={keyDirectives}
              onChange={(e) => setKeyDirectives(e.target.value)}
              placeholder={'Verify 14-digit license number on packaging\nReport violations on Food Safety Connect'}
              className="mt-1.5 w-full border border-[#D6CEBE] bg-white p-3.5 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E5DFD3] pt-4">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-medium text-[#57534E]">Initial Status:</span>
              <select
                aria-label="Initial publishing status"
                value={status}
                onChange={(e) => setStatus(e.target.value as PublishStatus)}
                className="h-9 border border-[#D6CEBE] bg-white px-2.5 text-xs text-[#1C1917]"
              >
                <option value="Published">Published Live</option>
                <option value="In Review">Save to Review Queue</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer border border-[#D6CEBE] px-4 py-2 text-sm font-medium text-[#292524] hover:bg-[#F3EFE7]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="cursor-pointer bg-[#14532D] px-5 py-2 text-sm font-medium text-[#FBF9F5] transition-colors duration-150 hover:bg-[#0F3F22] disabled:opacity-50"
              >
                {submitting ? 'Saving...' : 'Save to Archive'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
