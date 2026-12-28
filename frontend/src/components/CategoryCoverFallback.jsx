import { Sparkles, Flower2, Scissors, Gem, Palette, PenTool, Store } from 'lucide-react';

const CATEGORY_FALLBACK_MAP = {
  salon: { icon: Sparkles, label: 'Salon' },
  'spa & wellness': { icon: Flower2, label: 'Spa & Wellness' },
  barbershop: { icon: Scissors, label: 'Barbershop' },
  'barbershop / grooming': { icon: Scissors, label: 'Barbershop / Grooming' },
  'nail & lash': { icon: Gem, label: 'Nail & Lash' },
  'nail & lash studio': { icon: Gem, label: 'Nail & Lash Studio' },
  makeup: { icon: Palette, label: 'Makeup' },
  'makeup & bridal': { icon: Palette, label: 'Makeup & Bridal' },
  'tattoo & piercing': { icon: PenTool, label: 'Tattoo & Piercing' },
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
      className="flex h-full w-full items-center justify-center bg-primary-dark text-white"
      aria-label={`${config.label} category illustration`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#343462] bg-phone-bezel text-accent-lavender">
        <Icon size={24} strokeWidth={1.75} aria-hidden="true" />
      </div>
    </div>
  );
}
