import type { FoodSafetyAd } from '../types/ad.ts';
import { formatDisplayDate, getSafeExternalUrl } from './url.ts';

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

export function buildShareText(ad: FoodSafetyAd): string {
  const lines = [
    `Food safety heads-up: ${ad.title}`,
    ad.campaignTagline ? `"${ad.campaignTagline}"` : '',
    `${ad.authorityName} · ${formatDisplayDate(ad.publishedDate)}`,
    ad.summary,
    `Ref: ${ad.fssaReference}`,
  ];
  return lines.filter(Boolean).join('\n');
}

export function getShareUrl(ad: FoodSafetyAd): string {
  return getSafeExternalUrl(ad.sourceUrl) ?? window.location.origin + window.location.pathname;
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Uses the Web Share API when available, otherwise copies the text and link to the clipboard. */
export async function shareNotice(ad: FoodSafetyAd): Promise<ShareOutcome> {
  const text = buildShareText(ad);
  const url = getShareUrl(ad);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: ad.title, text, url });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
      // fall through to clipboard if sharing failed for another reason
    }
  }

  return (await copyToClipboard(`${text}\n${url}`)) ? 'copied' : 'failed';
}
