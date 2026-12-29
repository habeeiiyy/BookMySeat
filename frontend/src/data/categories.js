import { Flower2, Gem, Palette, PenTool, Scissors, Sparkles, Store } from 'lucide-react';

export const CATEGORIES = [
  {
    id: 'salon',
    label: 'Salon',
    filterValue: 'Salon',
    icon: Sparkles,
  },
  {
    id: 'spa',
    label: 'Spa & Wellness',
    filterValue: 'Spa & Wellness',
    icon: Flower2,
  },
  {
    id: 'barbershop',
    label: 'Barbershop / Grooming',
    filterValue: 'Barbershop',
    icon: Scissors,
  },
  {
    id: 'nail-lash',
    label: 'Nail & Lash Studio',
    filterValue: 'Nail & Lash',
    icon: Gem,
  },
  {
    id: 'makeup',
    label: 'Makeup & Bridal',
    filterValue: 'Makeup',
    icon: Palette,
  },
  {
    id: 'tattoo',
    label: 'Tattoo & Piercing',
    filterValue: 'Tattoo & Piercing',
    icon: PenTool,
  },
];

export function getCategoryFallback(categoryName) {
  const normalized = (categoryName || '').trim().toLowerCase();
  const match = CATEGORIES.find(
    (item) =>
      item.label.toLowerCase() === normalized ||
      item.filterValue.toLowerCase() === normalized
  );
  if (match) {
    return { icon: match.icon, label: match.label };
  }
  return { icon: Store, label: categoryName || 'Service Studio' };
}
