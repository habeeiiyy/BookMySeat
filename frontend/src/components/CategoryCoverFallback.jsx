import { Sparkles, Flower2, Scissors, Gem, Palette, Store } from 'lucide-react';

const CATEGORY_FALLBACK_MAP = {
  salon: { icon: Sparkles, label: 'Salon' },
  'spa & wellness': { icon: Flower2, label: 'Spa & Wellness' },
  barbershop: { icon: Scissors, label: 'Barbershop' },
  'barbershop & grooming': { icon: Scissors, label: 'Barbershop' },
  'nail & lash': { icon: Gem, label: 'Nail & Lash' },
  makeup: { icon: Palette, label: 'Makeup' },
  'beauty & makeup': { icon: Palette, label: 'Makeup' },
};

/**
 * Category-specific fallback illustration shown only when a real business
 * record has not uploaded a cover image.
 */
export default function CategoryCoverFallback({ category }) {
  const normalized = (category || '').trim().toLowerCase();
  const config = CATEGORY_FALLBACK_MAP[normalized] || {
    icon: Store,
    label: category || 'Service Studio',
  };
  const Icon = config.icon;

  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center bg-[#25254B] text-[#FFFFFF]"
      aria-label={`${config.label} category illustration`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#1E1E38] border border-[#343462]">
        <Icon className="h-6 w-6 text-[#A99CF5]" strokeWidth={1.75} aria-hidden="true" />
      </div>
    </div>
  );
}
