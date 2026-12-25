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
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex items-center justify-between">
          <h2
            id="categories-heading"
            className="text-[18px] leading-[24px] sm:text-[20px] sm:leading-[28px] font-bold tracking-[-0.2px] text-[#202033]"
          >
            Explore by Category
          </h2>

          {activeCategory !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className="text-[13px] font-semibold text-[#655CD0] hover:text-[#554BC2] transition-colors duration-120 cursor-pointer"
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
                    ? 'border-[#655CD0] bg-[#EFEDFE]/50'
                    : 'border-[#E6E8F0] bg-[#FFFFFF] hover:border-[#655CD0]/60'
                }`}
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-[10px] transition-colors duration-120 ${
                    isSelected
                      ? 'bg-[#655CD0] text-[#FFFFFF]'
                      : 'bg-[#EFEDFE] text-[#655CD0] group-hover:bg-[#655CD0] group-hover:text-[#FFFFFF]'
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="mt-3 text-[14px] leading-[20px] font-bold tracking-[-0.1px] text-[#202033]">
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
