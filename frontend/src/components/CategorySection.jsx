import { Sparkles, Flower2, Scissors, Gem, Palette } from 'lucide-react';
import { CATEGORIES } from '../data/categories';

const ICON_MAP = {
  Sparkles,
  Flower2,
  Scissors,
  Gem,
  Palette,
};

export default function CategorySection({ activeCategory, onSelectCategory }) {
  return (
    <section className="py-6 sm:py-8" aria-labelledby="categories-heading">
      <div className="bms-container">
        <div className="flex items-center justify-between gap-2">
          <h2 id="categories-heading" className="bms-section-title">
            Explore by Category
          </h2>

          {activeCategory !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className="bms-link-btn text-[13px]"
            >
              Reset filter
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 sm:gap-4">
          {CATEGORIES.map((item) => {
            const Icon = ICON_MAP[item.iconName] || Sparkles;
            const isSelected = activeCategory === item.label;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectCategory(isSelected ? 'all' : item.label)}
                aria-pressed={isSelected}
                className={`group flex flex-col items-center justify-center rounded-[12px] border px-4 py-5 text-center transition-colors duration-120 cursor-pointer ${
                  isSelected
                    ? 'border-brand-purple bg-soft-purple/50'
                    : 'border-surface-border bg-surface hover:border-brand-purple/60'
                }`}
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-[10px] transition-colors duration-120 ${
                    isSelected
                      ? 'bg-brand-purple text-white'
                      : 'bg-soft-purple text-brand-purple group-hover:bg-brand-purple group-hover:text-white'
                  }`}
                >
                  <Icon size={20} strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="mt-3 text-[14px] leading-[20px] font-bold tracking-[-0.1px] text-text-main">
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
