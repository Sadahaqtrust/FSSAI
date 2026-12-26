import { useState } from 'react';
import { FileText } from 'lucide-react';

export const EDITORIAL_IMAGES = {
  hero: '/src/assets/images/hero_food_safety_market_1796386687479.jpg',
  eat_right: '/src/assets/images/campaign_eat_right_india_1796386688740.jpg',
  testing_lab: '/src/assets/images/campaign_food_testing_lab_1796386688578.jpg',
  packaging: '/src/assets/images/campaign_label_packaging_1796386692095.jpg',
} as const;

export type EditorialImageKey = keyof typeof EDITORIAL_IMAGES;

interface EditorialImageProps {
  slot: EditorialImageKey;
  alt: string;
  caption?: string;
  className?: string;
  aspectClass?: string;
}

export function EditorialImage({
  slot,
  alt,
  caption,
  className = '',
  aspectClass = 'aspect-[4/3]',
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className={`flex flex-col ${className}`}>
      <div
        className={`relative w-full overflow-hidden bg-soft2 border border-line ${aspectClass}`}
      >
        {!failed ? (
          <img
            src={EDITORIAL_IMAGES[slot]}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 ease-out"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-soft to-line p-6 text-center text-muted">
            <FileText className="h-7 w-7 text-muted" aria-hidden="true" />
            <span className="font-serif text-sm text-ink2">{alt}</span>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-2 font-serif text-xs italic text-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
