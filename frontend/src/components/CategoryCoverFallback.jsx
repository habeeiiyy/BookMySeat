import { getCategoryFallback } from '../data/categories';

/**
 * Category-specific fallback illustration shown only when a real business
 * record has not uploaded a cover image.
 */
export default function CategoryCoverFallback({ category }) {
  const { icon: Icon, label } = getCategoryFallback(category);

  return (
    <div
      className="flex h-full w-full items-center justify-center bg-primary-dark text-white"
      aria-label={`${label} category illustration`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#343462] bg-phone-bezel text-accent-lavender">
        <Icon size={24} strokeWidth={1.75} aria-hidden="true" />
      </div>
    </div>
  );
}
