import { useRef } from 'react';
import { Download } from 'lucide-react';
import type { FoodSafetyAd } from '../types/ad.ts';
import { formatDisplayDate } from '../utils/url.ts';

interface ShareCardProps {
  ad: FoodSafetyAd;
}

const SIZE = 1080;

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/\s*\S*$/, '') + '…';
    return kept;
  }
  return lines;
}

/** Story-style square card shown in the drawer. Can be downloaded as a PNG drawn on a canvas. */
export function ShareCard({ ad }: ShareCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleDownload = () => {
    const canvas = canvasRef.current ?? document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, SIZE, SIZE);
    grad.addColorStop(0, '#a3185e');
    grad.addColorStop(0.55, '#6d28d9');
    grad.addColorStop(1, '#2b1730');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, SIZE, SIZE);

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(SIZE - 120, 140, 220, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 38px system-ui, sans-serif';
    ctx.fillText('FOOD SAFETY HEADS-UP', 80, 130);

    ctx.font = '700 72px system-ui, sans-serif';
    wrapText(ctx, ad.title, SIZE - 160, 6).forEach((line, i) => ctx.fillText(line, 80, 280 + i * 88));

    ctx.font = '400 38px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    wrapText(ctx, ad.summary, SIZE - 160, 4).forEach((line, i) => ctx.fillText(line, 80, 760 + i * 52));

    ctx.font = '500 30px system-ui, sans-serif';
    ctx.fillText(`${ad.authorityName} · ${formatDisplayDate(ad.publishedDate)}`, 80, 990);
    ctx.fillText('foodsafety.sadahaq.org', 80, 1034);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${ad.accessionNo || 'notice'}-share-card.png`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  };

  return (
    <div className="mt-6">
      <div
        className="relative flex aspect-square w-full max-w-sm flex-col justify-between overflow-hidden rounded-3xl share-gradient p-6 text-white shadow-soft"
        aria-label="Share card preview"
      >
        <span aria-hidden="true" className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/10" />
        <p className="relative text-xs font-semibold tracking-wider">FOOD SAFETY HEADS-UP</p>
        <h3 className="relative font-serif text-xl leading-snug font-bold sm:text-2xl">{ad.title}</h3>
        <p className="relative text-xs text-white">
          {ad.authorityName} · {formatDisplayDate(ad.publishedDate)}
          <br />
          foodsafety.sadahaq.org
        </p>
      </div>
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
      <button
        type="button"
        onClick={handleDownload}
        className="mt-3 inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border border-line-strong bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors duration-150 hover:bg-soft2"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Download image card</span>
      </button>
    </div>
  );
}
