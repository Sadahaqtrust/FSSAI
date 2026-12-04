import { useState } from 'react';
import { Check, Copy, Download, ExternalLink } from 'lucide-react';
import type { FoodSafetyAd } from '../types/ad.ts';

interface SyndicationSectionProps {
  publishedAds: FoodSafetyAd[];
}

export function SyndicationSection({ publishedAds }: SyndicationSectionProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://foodsafety.sadahaq.org';
  const jsonFeedUrl = `${origin}/api/feed.json`;
  const rssFeedUrl = `${origin}/api/feed.xml`;

  const integrationSnippet = `// Consume live published FSSAI & State FDA notices on foodsafety.sadahaq.org
const response = await fetch("${jsonFeedUrl}");
const { items, count, updatedAt } = await response.json();`;

  const copyValue = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleDownloadCsv = () => {
    const headers = [
      'Accession No',
      'Title',
      'Authority',
      'Scope',
      'State/UT',
      'Category',
      'Medium',
      'FSSA Reference',
      'Published Date',
      'Source URL',
      'Summary',
    ];
    const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = publishedAds.map((ad) =>
      [
        ad.accessionNo,
        ad.title,
        ad.authorityName,
        ad.authorityScope,
        ad.stateOrUT,
        ad.category,
        ad.medium,
        ad.fssaReference,
        ad.publishedDate,
        ad.sourceUrl,
        ad.summary,
      ]
        .map((c) => escapeCell(String(c ?? '')))
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `foodsafety-sadahaq-published-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadJson = () => {
    const payload = {
      publisher: 'foodsafety.sadahaq.org',
      exportedAt: new Date().toISOString(),
      count: publishedAds.length,
      items: publishedAds,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `foodsafety-sadahaq-published-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="syndication"
      className="border-t border-[#E5DFD3] bg-[#FBF9F5] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-[#14532D]">
              Publishing &amp; Syndication Feeds
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight text-[#1C1917]">
              Syndicate Directly to foodsafety.sadahaq.org
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#57534E]">
              Every advertisement marked as <span className="font-medium text-[#1C1917]">Published</span>{' '}
              automatically updates both the structured JSON API and RSS 2.0 XML gazette feed—ready
              for direct consumption by your portal, mobile app, or public newsletters.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex cursor-pointer items-center gap-2 border border-[#D6CEBE] bg-[#F3EFE7] px-4 py-2.5 text-xs font-medium text-[#1C1917] transition-colors duration-150 hover:bg-[#EBE6DF]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download CSV ({publishedAds.length})</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex cursor-pointer items-center gap-2 border border-[#D6CEBE] bg-[#FBF9F5] px-4 py-2.5 text-xs font-medium text-[#1C1917] transition-colors duration-150 hover:bg-[#F3EFE7]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export JSON Snapshot</span>
              </button>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-7">
            {/* Live Endpoints list */}
            <div className="divide-y divide-[#E5DFD3] border border-[#E5DFD3] bg-[#F3EFE7]/55">
              <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#57534E]">
                    Structured JSON Feed · {publishedAds.length} Live Records
                  </div>
                  <div className="mt-1 truncate font-mono text-xs text-[#1C1917]">
                    {jsonFeedUrl}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyValue('json', jsonFeedUrl)}
                    className="inline-flex cursor-pointer items-center gap-1.5 border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#EBE6DF]"
                  >
                    {copiedKey === 'json' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy URL</span>
                      </>
                    )}
                  </button>
                  <a
                    href="/api/feed.json"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#14532D] hover:bg-[#EBE6DF]"
                  >
                    <span>Open</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#57534E]">
                    RSS 2.0 XML Gazette Feed · Standard News &amp; Portal Syndication
                  </div>
                  <div className="mt-1 truncate font-mono text-xs text-[#1C1917]">
                    {rssFeedUrl}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyValue('rss', rssFeedUrl)}
                    className="inline-flex cursor-pointer items-center gap-1.5 border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#EBE6DF]"
                  >
                    {copiedKey === 'rss' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy URL</span>
                      </>
                    )}
                  </button>
                  <a
                    href="/api/feed.xml"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#14532D] hover:bg-[#EBE6DF]"
                  >
                    <span>Open</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            {/* Code snippet */}
            <div className="border border-[#E5DFD3] bg-[#1C1917] p-5 text-[#FBF9F5]">
              <div className="flex items-center justify-between gap-4 border-b border-[#292524] pb-3">
                <span className="text-xs text-[#A8A29E]">
                  Integration Snippet for foodsafety.sadahaq.org
                </span>
                <button
                  type="button"
                  onClick={() => copyValue('snippet', integrationSnippet)}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#E7E5E4] hover:text-white"
                >
                  {copiedKey === 'snippet' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#86EFAC]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="mt-3 overflow-x-auto font-mono text-xs leading-relaxed text-[#E7E5E4]">
                <code>{integrationSnippet}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
