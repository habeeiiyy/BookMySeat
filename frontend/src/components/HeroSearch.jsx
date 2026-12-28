import { useState, useRef, useEffect } from 'react';
import { Search, MapPin, ChevronDown, LayoutGrid, X, Check } from 'lucide-react';
import { SEARCH_CATEGORY_OPTIONS } from '../data/categories';

export default function HeroSearch({
  query,
  onQueryChange,
  category,
  onCategoryChange,
  city,
  onCityChange,
  onSearchSubmit,
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedCategoryLabel =
    SEARCH_CATEGORY_OPTIONS.find((opt) => opt.value === category)?.label || 'All Categories';

  const handleSubmit = (e) => {
    e.preventDefault();
    setDropdownOpen(false);
    onSearchSubmit();
  };

  return (
    <section id="home" className="pt-6 pb-4 sm:pt-8 sm:pb-6">
      <div className="bms-container">
        <div className="rounded-[16px] bg-primary-dark px-5 py-8 sm:px-10 sm:py-11 lg:px-12 lg:py-12">
          <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
            <div>
              <h1 className="text-[28px] leading-[34px] tracking-[-0.5px] sm:text-[36px] sm:leading-[44px] sm:tracking-[-0.75px] font-extrabold text-white">
                Find a service. Book a time.
              </h1>
              <p className="mt-3 max-w-[460px] text-[14px] leading-[22px] sm:text-[15px] text-accent-lavender">
                Discover trusted local businesses and book your next appointment with ease.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="rounded-[12px] border border-surface-border bg-surface p-3.5 sm:p-4"
              role="search"
              aria-label="Search businesses and services"
            >
              <div className="space-y-2.5">
                <div className="bms-input-wrap mt-0">
                  <Search className="bms-input-icon" aria-hidden="true" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    placeholder="Business name or service..."
                    aria-label="Business name or service"
                    className="bms-input bms-input--with-icon bms-input--with-action"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => onQueryChange('')}
                      aria-label="Clear search query"
                      className="bms-input-action"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="relative" ref={dropdownRef}>
                    <button
                      type="button"
                      onClick={() => setDropdownOpen((open) => !open)}
                      aria-haspopup="listbox"
                      aria-expanded={dropdownOpen}
                      aria-label="Select category"
                      className={`flex w-full items-center justify-between rounded-[8px] border bg-surface px-3 py-2 text-[14px] leading-[20px] text-text-main transition-colors duration-120 cursor-pointer ${
                        dropdownOpen
                          ? 'border-brand-purple'
                          : 'border-surface-border hover:border-brand-purple/60'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <LayoutGrid size={16} className="shrink-0 text-text-secondary" aria-hidden="true" />
                        <span
                          className={`truncate ${
                            category === 'all' ? 'text-text-secondary' : 'font-medium text-text-main'
                          }`}
                        >
                          {selectedCategoryLabel}
                        </span>
                      </span>
                      <ChevronDown
                        size={16}
                        className={`shrink-0 transition-transform duration-120 ${
                          dropdownOpen ? 'rotate-180 text-brand-purple' : 'text-text-secondary'
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {dropdownOpen && (
                      <ul
                        role="listbox"
                        aria-label="Business categories"
                        className="absolute left-0 right-0 z-30 mt-1.5 max-h-64 overflow-auto rounded-[12px] border border-surface-border bg-surface p-1.5 shadow-[0_4px_12px_rgba(32,32,51,0.08)]"
                      >
                        {SEARCH_CATEGORY_OPTIONS.map((option) => {
                          const isSelected = category === option.value;
                          return (
                            <li key={option.value} role="option" aria-selected={isSelected}>
                              <button
                                type="button"
                                onClick={() => {
                                  onCategoryChange(option.value);
                                  setDropdownOpen(false);
                                }}
                                className={`flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-[13px] transition-colors duration-120 cursor-pointer ${
                                  isSelected
                                    ? 'bg-soft-purple font-semibold text-brand-purple'
                                    : 'text-text-main hover:bg-app-bg'
                                }`}
                              >
                                <span>{option.label}</span>
                                {isSelected && <Check size={14} />}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  <div className="bms-input-wrap mt-0">
                    <MapPin className="bms-input-icon" aria-hidden="true" />
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => onCityChange(e.target.value)}
                      placeholder="City or location"
                      aria-label="City or location"
                      className="bms-input bms-input--with-icon bms-input--with-action"
                    />
                    {city && (
                      <button
                        type="button"
                        onClick={() => onCityChange('')}
                        aria-label="Clear city filter"
                        className="bms-input-action"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>

                <button type="submit" className="bms-btn bms-btn--primary w-full">
                  <Search size={16} aria-hidden="true" />
                  <span>Search</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
