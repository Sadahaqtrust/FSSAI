import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Share2 } from 'lucide-react';
import type { FoodSafetyAd } from '../types/ad.ts';
import { shareNotice } from '../utils/share.ts';

interface ShareButtonProps {
  ad: FoodSafetyAd;
  className?: string;
  label?: string;
}

export function ShareButton({ ad, className = '', label = 'Share' }: ShareButtonProps) {
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const handleShare = async () => {
    const outcome = await shareNotice(ad);
    if (outcome === 'copied') setToast('Copied! Paste it in your chat.');
    else if (outcome === 'failed') setToast('Could not share. Please copy the text manually.');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleShare()}
        aria-label={`Share notice: ${ad.title}`}
        className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-accent-soft px-3.5 py-1.5 text-xs font-semibold text-accent transition-colors duration-150 hover:bg-soft2 ${className}`}
      >
        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{label}</span>
      </button>
      {toast && (
        <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[70] flex justify-center px-4 md:bottom-6">
          <AnimatePresence>
            <motion.div
              key={toast}
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ type: 'spring', stiffness: 380, damping: 26 }}
              className="inline-flex items-center gap-2 rounded-full bg-inverse px-4 py-2.5 text-sm font-medium text-on-inverse shadow-soft"
            >
              <Check className="h-4 w-4 text-mint" aria-hidden="true" />
              <span>{toast}</span>
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </>
  );
}
