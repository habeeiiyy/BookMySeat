import { Sparkles, Flower2, Scissors, Gem, Palette, PenTool } from 'lucide-react';
import { CATEGORIES } from '../data/categories';

const ICON_MAP = {
  Sparkles,
  Flower2,
  Scissors,
  Gem,
  Palette,
  PenTool,
};

export default function CategorySection({ activeCategory, onSelectCategory }) {
  return (
    <section className="py-5 sm:py-8" aria-labelledby="categories-heading">
      <div className="bms-container">
        <div className="flex items-center justify-between gap-2">
          <h2 id="categories-heading" className="bms-section-title">
            Categories
          </h2>

          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className="bms-link-btn text-[13px]"
          >
            {activeCategory !== 'all' ? 'View All' : 'All Categories'}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-4 lg:grid-cols-6">
          {CATEGORIES.map((item) => {
            const Icon = ICON_MAP[item.iconName] || Sparkles;
            const isSelected = activeCategory === item.filterValue;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectCategory(isSelected ? 'all' : item.filterValue)}
                aria-pressed={isSelected}
                className={`group flex flex-col items-center justify-center rounded-[12px] border px-2 py-3.5 sm:px-3 sm:py-4 text-center transition-colors duration-120 cursor-pointer ${
                  isSelected
                    ? 'border-brand-purple bg-soft-purple/50'
                    : 'border-surface-border bg-surface hover:border-brand-purple/60'
                }`}
              >
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-[10px] transition-colors duration-120 ${
                    isSelected
                      ? 'bg-brand-purple text-white'
                      : 'bg-soft-purple text-brand-purple group-hover:bg-brand-purple group-hover:text-white'
                  }`}
                >
                  <Icon size={18} strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="mt-2.5 text-[12px] leading-[15px] sm:text-[13px] sm:leading-[18px] font-semibold text-text-main">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
