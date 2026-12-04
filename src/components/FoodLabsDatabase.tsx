import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { INDIAN_STATES_AND_UTS } from '../types/ad.ts';
import {
  LAB_APPROVAL_STATUSES,
  type FoodTestingLab,
  type FssaiApprovalStatus,
  type LabDiscoveryResponse,
  type LabOwnership,
  type LabsApiResponse,
} from '../types/lab.ts';
import { getSafeExternalUrl } from '../utils/url.ts';

interface FoodLabsDatabaseProps {
  onAskAboutLab: (lab: FoodTestingLab) => void;
}

const OWNERSHIP_OPTIONS: LabOwnership[] = [
  'Central Government / Apex',
  'State Government',
  'Private Commercial',
  'Institutional / University',
];

export function FoodLabsDatabase({ onAskAboutLab }: FoodLabsDatabaseProps) {
  const [labs, setLabs] = useState<FoodTestingLab[]>([]);
  const [stats, setStats] = useState<LabsApiResponse['stats']>({
    total: 0,
    fssaiApproved: 0,
    nonApproved: 0,
    referralLabs: 0,
    statePublicLabs: 0,
    formVIIAEligible: 0,
    statesCovered: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters
  const [approvalToggle, setApprovalToggle] = useState<'all' | 'approved' | 'non-approved'>('all');
  const [classificationFilter, setClassificationFilter] = useState<string>('All');
  const [stateFilter, setStateFilter] = useState<string>('All');
  const [formVIIAOnly, setFormVIIAOnly] = useState<boolean>(false);
  const [citizenSec40Only, setCitizenSec40Only] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(['lab-haryana-state-karnal', 'lab-non-fssai-private-nabl-qc'])
  );
  const [updatingLabId, setUpdatingLabId] = useState<string | null>(null);

  // Live Lab Discovery Sweep
  const [sweepState, setSweepState] = useState<string>('Haryana');
  const [sweepTarget, setSweepTarget] = useState<string>('Both Approved & Non-Approved');
  const [sweepKeyword, setSweepKeyword] = useState<string>('');
  const [sweeping, setSweeping] = useState<boolean>(false);
  const [sweepResult, setSweepResult] = useState<LabDiscoveryResponse | null>(null);
  const [sweepError, setSweepError] = useState<string | null>(null);

  // Manual Lab Registration Drawer/Panel
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newName, setNewName] = useState<string>('');
  const [newCity, setNewCity] = useState<string>('');
  const [newState, setNewState] = useState<string>('Haryana');
  const [newAddress, setNewAddress] = useState<string>('');
  const [newOwnership, setNewOwnership] = useState<LabOwnership>('Private Commercial');
  const [newApprovalStatus, setNewApprovalStatus] = useState<FssaiApprovalStatus>(
    'FSSAI Notified — Primary Lab (Sec. 43(1))'
  );
  const [newNablRef, setNewNablRef] = useState<string>('');
  const [newSpecialties, setNewSpecialties] = useState<string>('');
  const [newSourceUrl, setNewSourceUrl] = useState<string>(
    'https://www.fssai.gov.in/cms/fssai-notified-laboratories.php'
  );
  const [addingLab, setAddingLab] = useState<boolean>(false);
  const [addError, setAddError] = useState<string | null>(null);

  const fetchLabs = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/labs');
      if (!res.ok) throw new Error('Unable to load Indian food testing laboratories database.');
      const data = (await res.json()) as LabsApiResponse;
      setLabs(data.labs);
      setStats(data.stats);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load laboratories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLabs();
  }, [fetchLabs]);

  const availableStates = useMemo(() => {
    const set = new Set<string>();
    labs.forEach((l) => set.add(l.stateOrUT));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [labs]);

  const filteredLabs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return labs.filter((lab) => {
      if (approvalToggle === 'approved' && !lab.isFssaiApproved) return false;
      if (approvalToggle === 'non-approved' && lab.isFssaiApproved) return false;
      if (classificationFilter !== 'All' && lab.approvalStatus !== classificationFilter) return false;
      if (stateFilter !== 'All' && lab.stateOrUT !== stateFilter) return false;
      if (formVIIAOnly && !lab.canIssueFormVIIA) return false;
      if (citizenSec40Only && !lab.acceptsCitizenSection40) return false;
      if (q) {
        const hay = [
          lab.registryCode,
          lab.name,
          lab.city,
          lab.stateOrUT,
          lab.address,
          lab.approvalStatus,
          lab.nablCertRef,
          lab.fssaLegalBasis,
          ...lab.specialties,
          ...lab.certificationsIssued,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    labs,
    approvalToggle,
    classificationFilter,
    stateFilter,
    formVIIAOnly,
    citizenSec40Only,
    searchQuery,
  ]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDiscoverLabs = async (e: FormEvent) => {
    e.preventDefault();
    setSweeping(true);
    setSweepError(null);
    setSweepResult(null);

    try {
      const res = await fetch('/api/labs/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stateOrUT: sweepState,
          targetType: sweepTarget,
          cityOrKeyword: sweepKeyword.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Laboratory discovery sweep failed.');
      }
      const parsed = data as LabDiscoveryResponse;
      setSweepResult(parsed);
      if (parsed.added.length > 0) {
        void fetchLabs();
      }
    } catch (err) {
      setSweepError(err instanceof Error ? err.message : 'Unable to discover laboratories.');
    } finally {
      setSweeping(false);
    }
  };

  const handleAddLab = async (e: FormEvent) => {
    e.preventDefault();
    setAddingLab(true);
    setAddError(null);

    try {
      const res = await fetch('/api/labs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName,
          city: newCity,
          stateOrUT: newState,
          address: newAddress,
          ownership: newOwnership,
          approvalStatus: newApprovalStatus,
          nablCertRef: newNablRef,
          specialties: newSpecialties,
          sourceUrl: newSourceUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not register laboratory.');
      }
      setLabs((prev) => [data.lab as FoodTestingLab, ...prev]);
      if (data.stats) setStats(data.stats);
      setNewName('');
      setNewCity('');
      setNewAddress('');
      setNewNablRef('');
      setNewSpecialties('');
      setShowAddForm(false);
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Failed to register laboratory.');
    } finally {
      setAddingLab(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: FssaiApprovalStatus) => {
    setUpdatingLabId(id);
    try {
      const res = await fetch(`/api/labs/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approvalStatus: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Status update failed.');
      setLabs((prev) => prev.map((l) => (l.id === id ? (data.lab as FoodTestingLab) : l)));
      if (data.stats) setStats(data.stats);
    } catch {
      // Keep current state on failure
    } finally {
      setUpdatingLabId(null);
    }
  };

  const resetFilters = () => {
    setApprovalToggle('all');
    setClassificationFilter('All');
    setStateFilter('All');
    setFormVIIAOnly(false);
    setCitizenSec40Only(false);
    setSearchQuery('');
  };

  const hasFilters =
    approvalToggle !== 'all' ||
    classificationFilter !== 'All' ||
    stateFilter !== 'All' ||
    formVIIAOnly ||
    citizenSec40Only ||
    searchQuery.trim().length > 0;

  return (
    <section
      id="testing-labs"
      className="mx-auto max-w-[1240px] border-t border-[#E5DFD3] px-5 py-16 sm:px-8 sm:py-20"
    >
      {/* Header & Direct Actions */}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#14532D]">
            Section 43 FSSA (2005 / 2006) · FSS (Recognition &amp; Notification of Laboratories) Reg. 2018
          </p>
          <h2 className="mt-1.5 font-serif text-3xl font-semibold leading-tight text-[#1C1917] sm:text-4xl">
            All-India Food Testing Laboratories &amp; Quality Certification Registry
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#57534E]">
            Searchable national database of FSSAI-notified Primary, Referral, and State Public
            food testing labs alongside Non-FSSAI approved private and unaccredited facilities—with
            exact statutory eligibility for Form VII-A certificates and Section 40 citizen testing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap bg-[#14532D] px-4 py-2.5 text-xs font-medium text-[#FBF9F5] transition-colors hover:bg-[#0F3F22]"
          >
            {showAddForm ? (
              <>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Close Form</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Register Lab</span>
              </>
            )}
          </button>

          <a
            href="/api/labs.csv"
            className="inline-flex items-center gap-1.5 whitespace-nowrap border border-[#D6CEBE] bg-[#F3EFE7] px-3.5 py-2.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#EBE6DF]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </a>

          <a
            href="/api/labs.json"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 whitespace-nowrap border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2.5 text-xs font-medium text-[#14532D] transition-colors hover:bg-[#F3EFE7]"
          >
            <span>JSON API</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* 4-Column Statutory Summary Ribbon */}
      <div className="mt-8 grid grid-cols-2 divide-y divide-[#E5DFD3] border-y border-[#E5DFD3] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="py-5 sm:pr-6">
          <div className="text-xs text-[#57534E]">Total Indexed Facilities</div>
          <div className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#1C1917]">
            {stats.total}
          </div>
          <div className="mt-1 text-xs text-[#57534E]">
            Across {stats.statesCovered} States &amp; UTs
          </div>
        </div>

        <div className="py-5 sm:px-6">
          <div className="text-xs text-[#57534E]">FSSAI Approved (Sec. 43)</div>
          <div className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#14532D]">
            {stats.fssaiApproved}
          </div>
          <div className="mt-1 text-xs text-[#57534E]">
            {stats.referralLabs} Referral · {stats.statePublicLabs} State Public
          </div>
        </div>

        <div className="py-5 sm:px-6">
          <div className="text-xs text-[#57534E]">Non-FSSAI Approved</div>
          <div className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#9A3412]">
            {stats.nonApproved}
          </div>
          <div className="mt-1 text-xs text-[#57534E]">Private QC / Unaccredited / Omitted</div>
        </div>

        <div className="py-5 sm:pl-6">
          <div className="text-xs text-[#57534E]">Form VII-A Authorized</div>
          <div className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#1C1917]">
            {stats.formVIIAEligible}
          </div>
          <div className="mt-1 text-xs text-[#57534E]">Court &amp; FoSCoS admissible reports</div>
        </div>
      </div>

      {/* Statutory Quality Certification Framework Matrix */}
      <div className="mt-8 grid grid-cols-1 divide-y divide-[#E5DFD3] border border-[#E5DFD3] bg-[#F3EFE7]/55 md:grid-cols-3 md:divide-x md:divide-y-0">
        <div className="p-5">
          <div className="font-mono text-xs text-[#14532D]">01. Section 43(2) · Referral Labs</div>
          <h3 className="mt-1.5 font-serif text-lg font-semibold text-[#1C1917]">
            Appellate &amp; Final Statutory Certification
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
            Apex labs (NFL Ghaziabad, NFL Kolkata, CSIR-CFTRI Mysuru, SPHL Pune) test disputed
            court appeals and port imports. Under Section 46(4), their referral certificate is final
            in adjudication and prosecution.
          </p>
        </div>

        <div className="p-5">
          <div className="font-mono text-xs text-[#14532D]">
            02. Section 43(1) · Primary &amp; State Labs
          </div>
          <h3 className="mt-1.5 font-serif text-lg font-semibold text-[#1C1917]">
            Form VII-A &amp; Citizen Sec. 40 Certificates
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
            Must hold active NABL ISO/IEC 17025 accreditation and INFoLNET onboarding. Authorized to
            issue statutory Form VII-A Reports of Food Analyst, FoSCoS six-monthly FBO compliance
            reports, and refundable Section 40 citizen tests.
          </p>
        </div>

        <div className="p-5">
          <div className="font-mono text-xs text-[#9A3412]">
            03. Non-FSSAI Approved / Unaccredited Labs
          </div>
          <h3 className="mt-1.5 font-serif text-lg font-semibold text-[#1C1917]">
            Internal QC Only — Not Statutory under FSSA
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
            Private NABL-only labs without Section 43 notification, scope-omitted branches, or local
            unaccredited testing shops may issue commercial/internal QC slips ONLY—their reports are{' '}
            <span className="font-medium text-[#1C1917]">not legally valid</span> as Form VII-A or
            court evidence under FSS Lab Regulations 2018.
          </p>
        </div>
      </div>

      {/* Collapsible Manual Registration Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddLab}
          className="mt-6 border border-[#D6CEBE] bg-[#F3EFE7] p-6"
        >
          <div className="flex items-center justify-between border-b border-[#D6CEBE] pb-3">
            <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
              Register Approved or Non-Approved Food Testing Laboratory
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="cursor-pointer text-xs text-[#57534E] hover:text-[#1C1917]"
            >
              Close
            </button>
          </div>

          {addError && (
            <div className="mt-4 flex items-center gap-2 text-xs text-[#9A3412]">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{addError}</span>
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="lab-name" className="block text-xs font-medium text-[#292524]">
                Laboratory Legal Name
              </label>
              <input
                id="lab-name"
                required
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Haryana Analytical Food Testing Centre Pvt. Ltd."
                className="mt-1.5 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lab-city" className="block text-xs font-medium text-[#292524]">
                City / District
              </label>
              <input
                id="lab-city"
                required
                type="text"
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                placeholder="e.g. Karnal, Gurugram, Pune"
                className="mt-1.5 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lab-state" className="block text-xs font-medium text-[#292524]">
                State / Union Territory
              </label>
              <select
                id="lab-state"
                value={newState}
                onChange={(e) => setNewState(e.target.value)}
                className="mt-1.5 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              >
                {INDIAN_STATES_AND_UTS.filter((s) => s !== 'All India (Central)').map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="lab-approval" className="block text-xs font-medium text-[#292524]">
                FSSAI Approval Classification
              </label>
              <select
                id="lab-approval"
                value={newApprovalStatus}
                onChange={(e) => setNewApprovalStatus(e.target.value as FssaiApprovalStatus)}
                className="mt-1.5 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              >
                {LAB_APPROVAL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="lab-ownership" className="block text-xs font-medium text-[#292524]">
                Ownership Type
              </label>
              <select
                id="lab-ownership"
                value={newOwnership}
                onChange={(e) => setNewOwnership(e.target.value as LabOwnership)}
                className="mt-1.5 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              >
                {OWNERSHIP_OPTIONS.map((own) => (
                  <option key={own} value={own}>
                    {own}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="lab-address" className="block text-xs font-medium text-[#292524]">
                Full Address
              </label>
              <input
                id="lab-address"
                type="text"
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                placeholder="Plot / Sector / Industrial Area / PIN"
                className="mt-1.5 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lab-nabl" className="block text-xs font-medium text-[#292524]">
                NABL TC Number / Accreditation Note
              </label>
              <input
                id="lab-nabl"
                type="text"
                value={newNablRef}
                onChange={(e) => setNewNablRef(e.target.value)}
                placeholder="e.g. TC-XXXX (ISO/IEC 17025) or Unaccredited"
                className="mt-1.5 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="lab-specialties" className="block text-xs font-medium text-[#292524]">
                Food Specialties (comma-separated)
              </label>
              <input
                id="lab-specialties"
                type="text"
                value={newSpecialties}
                onChange={(e) => setNewSpecialties(e.target.value)}
                placeholder="e.g. Milk & Dairy, Edible Oils, Packaged Drinking Water, Spices"
                className="mt-1.5 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lab-source" className="block text-xs font-medium text-[#292524]">
                Verification Source URL (https://)
              </label>
              <input
                id="lab-source"
                required
                type="url"
                value={newSourceUrl}
                onChange={(e) => setNewSourceUrl(e.target.value)}
                className="mt-1.5 h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="cursor-pointer border border-[#D6CEBE] px-4 py-2 text-xs font-medium text-[#292524] hover:bg-[#EBE6DF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={addingLab}
              className="cursor-pointer bg-[#14532D] px-5 py-2 text-xs font-medium text-[#FBF9F5] hover:bg-[#0F3F22] disabled:opacity-50"
            >
              {addingLab ? 'Saving...' : 'Save Lab to Database'}
            </button>
          </div>
        </form>
      )}

      {/* Live INFoLNET / NABL Lab Discovery Bar */}
      <form
        onSubmit={handleDiscoverLabs}
        className="mt-8 border border-[#D6CEBE] bg-[#F3EFE7]/75 p-5"
      >
        <div className="text-xs font-semibold text-[#1C1917]">
          Live Web Lab Discovery — Pull Verified FSSAI Approved or Non-Approved Labs for Any State
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-3">
            <select
              aria-label="Select state for lab discovery"
              value={sweepState}
              onChange={(e) => setSweepState(e.target.value)}
              className="h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-xs text-[#1C1917] focus:border-[#14532D] focus:outline-none"
            >
              {INDIAN_STATES_AND_UTS.filter((s) => s !== 'All India (Central)').map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="Target approval type for discovery"
              value={sweepTarget}
              onChange={(e) => setSweepTarget(e.target.value)}
              className="h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-xs text-[#1C1917] focus:border-[#14532D] focus:outline-none"
            >
              <option value="Both Approved & Non-Approved">Both Approved &amp; Non-Approved</option>
              <option value="FSSAI Notified Primary & Referral Labs">
                FSSAI Notified Primary &amp; Referral Labs
              </option>
              <option value="Non-FSSAI Private, De-notified or Suspended Labs">
                Non-FSSAI Private / De-Notified Labs
              </option>
            </select>
          </div>

          <div className="sm:col-span-4">
            <input
              type="text"
              value={sweepKeyword}
              onChange={(e) => setSweepKeyword(e.target.value)}
              placeholder="Optional city or test focus (e.g. Jaipur, Noida, dairy, spices)"
              aria-label="City or testing focus"
              className="h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-xs text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={sweeping}
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap bg-[#1C1917] px-3 text-xs font-medium text-[#FBF9F5] transition-colors hover:bg-[#292524] disabled:opacity-50"
            >
              {sweeping ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Sweeping...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Discover Labs</span>
                </>
              )}
            </button>
          </div>
        </div>

        {sweepError && (
          <div className="mt-3 flex items-center gap-2 text-xs text-[#9A3412]">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{sweepError}</span>
          </div>
        )}

        {sweepResult && (
          <div className="mt-3 border-t border-[#D6CEBE] pt-3 text-xs text-[#292524]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-[#14532D]">{sweepResult.summary}</span>
              <span className="font-mono tabular-nums text-[#57534E]">
                {sweepResult.added.length} added · {sweepResult.skippedDuplicates} duplicates skipped
              </span>
            </div>
            {sweepResult.groundingSources.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#57534E]">
                <span>Verified Sources:</span>
                {sweepResult.groundingSources.slice(0, 4).map((src, idx) => {
                  const href = getSafeExternalUrl(src.url);
                  if (!href) return null;
                  return (
                    <a
                      key={idx}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#14532D] hover:underline"
                    >
                      <span className="max-w-[180px] truncate">{src.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </form>

      {/* Filter & Search Workspace Bar */}
      <div className="mt-8 space-y-4 border-y border-[#E5DFD3] bg-[#F3EFE7]/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="group"
            aria-label="Filter by FSSAI approval status"
            className="inline-flex border border-[#D6CEBE] bg-[#FBF9F5] p-0.5"
          >
            {(
              [
                { id: 'all', label: `All Labs (${stats.total})` },
                { id: 'approved', label: `FSSAI Approved (${stats.fssaiApproved})` },
                { id: 'non-approved', label: `Non-FSSAI Approved (${stats.nonApproved})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setApprovalToggle(opt.id)}
                className={`cursor-pointer whitespace-nowrap px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  approvalToggle === opt.id
                    ? opt.id === 'non-approved'
                      ? 'bg-[#9A3412] text-[#FBF9F5]'
                      : 'bg-[#14532D] text-[#FBF9F5]'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#292524]">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={formVIIAOnly}
                onChange={(e) => setFormVIIAOnly(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#14532D]"
              />
              <span>Form VII-A Authorized Only</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={citizenSec40Only}
                onChange={(e) => setCitizenSec40Only(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#14532D]"
              />
              <span>Accepts Citizen Sec. 40 Samples</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-5">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#78716C]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search lab name, city (e.g. Karnal, Gurugram), dairy, water, Form VII-A..."
              aria-label="Search food testing laboratories"
              className="h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] pr-3 pl-9 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="Filter by State or UT"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
            >
              <option value="All">All States &amp; UTs ({availableStates.length})</option>
              {availableStates.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="Filter by statutory classification"
              value={classificationFilter}
              onChange={(e) => setClassificationFilter(e.target.value)}
              className="h-10 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-3 text-sm text-[#1C1917] focus:border-[#14532D] focus:outline-none"
            >
              <option value="All">All Statutory Classifications</option>
              {LAB_APPROVAL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-1">
            <button
              type="button"
              disabled={!hasFilters}
              onClick={resetFilters}
              className="h-10 w-full cursor-pointer border border-[#D6CEBE] bg-[#FBF9F5] text-xs font-medium text-[#292524] hover:bg-[#EBE6DF] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="mt-4 flex items-center justify-between text-xs text-[#57534E]">
        <span className="font-mono tabular-nums">
          Showing {filteredLabs.length} of {labs.length} laboratories
        </span>
        <span>Always cross-verify active NABL TC scope on infolnet.fssai.gov.in before filing</span>
      </div>

      {loadError && (
        <div
          role="alert"
          className="mt-4 flex items-center justify-between border border-[#9A3412]/30 bg-[#FEF2F2] p-4 text-sm text-[#7F1D1D]"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void fetchLabs()}
            className="cursor-pointer border border-[#9A3412]/40 px-3 py-1 text-xs font-medium"
          >
            Retry
          </button>
        </div>
      )}

      {/* Laboratory Registry Ledger */}
      {loading ? (
        <div className="divide-y divide-[#E5DFD3] py-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="animate-pulse py-5">
              <div className="h-3 w-44 bg-[#EBE6DF]" />
              <div className="mt-2 h-5 w-2/3 bg-[#EBE6DF]" />
            </div>
          ))}
        </div>
      ) : filteredLabs.length === 0 ? (
        <div className="border-b border-[#E5DFD3] py-14 text-center">
          <p className="font-serif text-xl text-[#1C1917]">
            No laboratories match the selected filters.
          </p>
          <p className="mt-2 text-sm text-[#57534E]">
            Reset your filters or run the Live Web Lab Discovery bar above for any Indian state.
          </p>
        </div>
      ) : (
        <div className="mt-2 divide-y divide-[#E5DFD3] border-b border-[#E5DFD3]">
          {filteredLabs.map((lab) => {
            const isExpanded = expandedIds.has(lab.id);
            const safeUrl = getSafeExternalUrl(lab.sourceUrl);
            const isUpdating = updatingLabId === lab.id;

            return (
              <article
                key={lab.id}
                className="py-5 transition-colors duration-150 hover:bg-[#F3EFE7]/40 lg:px-3"
              >
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
                  {/* Column 1: Registry Code & Location */}
                  <div className="lg:col-span-3">
                    <div className="font-mono text-xs tabular-nums text-[#57534E]">
                      {lab.registryCode} · {lab.region}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#1C1917]">
                      {lab.city}, {lab.stateOrUT}
                    </div>
                    <div className="mt-0.5 text-xs text-[#57534E]">{lab.ownership}</div>
                  </div>

                  {/* Column 2: Name, Statutory Classification & Certifications */}
                  <div className="lg:col-span-6">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {lab.isFssaiApproved ? (
                        <span className="inline-flex items-center gap-1 font-medium text-[#14532D]">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{lab.approvalStatus}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-[#9A3412]">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{lab.approvalStatus}</span>
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1.5 font-serif text-xl font-semibold leading-snug text-[#1C1917]">
                      <button
                        type="button"
                        onClick={() => toggleExpand(lab.id)}
                        className="cursor-pointer text-left transition-colors hover:text-[#14532D]"
                      >
                        {lab.name}
                      </button>
                    </h3>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                      <span>
                        Form VII-A:{' '}
                        <strong className={lab.canIssueFormVIIA ? 'text-[#14532D]' : 'text-[#9A3412]'}>
                          {lab.canIssueFormVIIA ? 'Authorized' : 'Not Authorized'}
                        </strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        NABL 17025:{' '}
                        <strong className="text-[#1C1917]">{lab.nablAccredited ? 'Yes' : 'No'}</strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        INFoLNET:{' '}
                        <strong className="text-[#1C1917]">
                          {lab.infolnetLinked ? 'Linked' : 'Unlinked'}
                        </strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Citizen Sec. 40:{' '}
                        <strong className="text-[#1C1917]">
                          {lab.acceptsCitizenSection40 ? 'Eligible' : 'No'}
                        </strong>
                      </span>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                      <span className="font-medium text-[#292524]">Certificates Issued: </span>
                      {lab.certificationsIssued.join(' · ')}
                    </p>
                  </div>

                  {/* Column 3: Controls */}
                  <div className="flex flex-wrap items-center gap-2.5 lg:col-span-3 lg:justify-end">
                    <button
                      type="button"
                      onClick={() => onAskAboutLab(lab)}
                      className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap border border-[#14532D] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#14532D] transition-colors hover:bg-[#14532D] hover:text-[#FBF9F5]"
                    >
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Ask AI</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleExpand(lab.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#EBE6DF]"
                    >
                      <span>{isExpanded ? 'Hide Details' : 'Details'}</span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded Legal & Operational Dossier */}
                {isExpanded && (
                  <div className="mt-5 grid grid-cols-1 gap-6 border-t border-[#E5DFD3] pt-5 text-xs lg:grid-cols-12">
                    <div className="space-y-3 lg:col-span-7">
                      <div>
                        <span className="font-semibold text-[#57534E]">Statutory Legal Basis: </span>
                        <span className="font-mono text-[#1C1917]">{lab.fssaLegalBasis}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-[#57534E]">
                          NABL Accreditation Reference:{' '}
                        </span>
                        <span className="text-[#1C1917]">{lab.nablCertRef}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-[#57534E]">Address &amp; Contact: </span>
                        <span className="text-[#292524]">
                          {lab.address} · {lab.contactInfo}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold text-[#57534E]">
                          Testing Scopes &amp; Specialties:{' '}
                        </span>
                        <span className="text-[#292524]">
                          {lab.testingScopes.join(', ')} — {lab.specialties.join(', ')}
                        </span>
                      </div>
                      <p className="leading-relaxed text-[#292524]">
                        <span className="font-semibold text-[#9A3412]">
                          FSSA Compliance Advisory:{' '}
                        </span>
                        {lab.legalAdvisoryNote}
                      </p>
                    </div>

                    <div className="space-y-3 border-t border-[#E5DFD3] pt-4 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
                      <div>
                        <label
                          htmlFor={`status-select-${lab.id}`}
                          className="block font-medium text-[#57534E]"
                        >
                          Update FSSAI Notification Status (Gazette Revision)
                        </label>
                        <select
                          id={`status-select-${lab.id}`}
                          disabled={isUpdating}
                          value={lab.approvalStatus}
                          onChange={(e) =>
                            void handleStatusChange(lab.id, e.target.value as FssaiApprovalStatus)
                          }
                          className="mt-1.5 h-9 w-full border border-[#D6CEBE] bg-[#FBF9F5] px-2.5 text-xs text-[#1C1917] focus:border-[#14532D] focus:outline-none disabled:opacity-50"
                        >
                          {LAB_APPROVAL_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      {safeUrl && (
                        <div className="pt-1">
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-medium text-[#14532D] underline underline-offset-4 hover:text-[#0F3F22]"
                          >
                            <span>Verify on {lab.sourcePortal}</span>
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
