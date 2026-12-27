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
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        {/* Stitch-style dark #25254B rounded hero banner */}
        <div className="rounded-[16px] bg-[#25254B] px-5 py-8 sm:px-10 sm:py-11 lg:px-12 lg:py-12">
          <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
            {/* Left: Heading & supporting copy */}
            <div className="text-left">
              <h1 className="text-[28px] leading-[34px] tracking-[-0.5px] sm:text-[36px] sm:leading-[44px] sm:tracking-[-0.75px] font-extrabold text-[#FFFFFF]">
                Find a service. Book a time.
              </h1>

              <p className="mt-3 max-w-[460px] text-[14px] leading-[22px] sm:text-[15px] sm:leading-[22px] text-[#A99CF5]">
                Discover trusted local businesses and book your next appointment with ease.
              </p>
            </div>

            {/* Right: Crisp white search card */}
            <form
              onSubmit={handleSubmit}
              className="rounded-[12px] border border-[#E6E8F0] bg-[#FFFFFF] p-3.5 sm:p-4"
              role="search"
              aria-label="Search businesses and services"
            >
              <div className="space-y-2.5">
                {/* Business name or service input */}
                <div className="relative flex items-center">
                  <Search
                    className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#6E6E82]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    placeholder="Business name or service..."
                    aria-label="Business name or service"
                    className="w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] py-2.5 pl-10 pr-9 text-[14px] leading-[20px] text-[#202033] placeholder:text-[#6E6E82] focus:border-[#655CD0] focus:outline-none transition-colors duration-120"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => onQueryChange('')}
                      aria-label="Clear search query"
                      className="absolute right-2.5 rounded-[4px] p-1 text-[#6E6E82] hover:bg-[#F8F9FC] hover:text-[#202033] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Category + City row */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {/* Category Dropdown */}
                  <div className="relative" ref={dropdownRef}>
                    <button
                      type="button"
                      onClick={() => setDropdownOpen((open) => !open)}
                      aria-haspopup="listbox"
                      aria-expanded={dropdownOpen}
                      aria-label="Select category"
                      className={`flex w-full items-center justify-between rounded-[8px] border bg-[#FFFFFF] py-2.5 pl-3.5 pr-3 text-[14px] leading-[20px] transition-colors duration-120 cursor-pointer ${
                        dropdownOpen
                          ? 'border-[#655CD0] text-[#202033]'
                          : 'border-[#E6E8F0] text-[#202033] hover:border-[#655CD0]/60'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <LayoutGrid className="h-4 w-4 shrink-0 text-[#6E6E82]" aria-hidden="true" />
                        <span
                          className={`truncate ${
                            category === 'all' ? 'text-[#6E6E82]' : 'font-medium text-[#202033]'
                          }`}
                        >
                          {selectedCategoryLabel}
                        </span>
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#6E6E82] transition-transform duration-120 ${
                          dropdownOpen ? 'rotate-180 text-[#655CD0]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {dropdownOpen && (
                      <ul
                        role="listbox"
                        aria-label="Business categories"
                        className="absolute left-0 right-0 z-30 mt-1.5 max-h-64 overflow-auto rounded-[12px] border border-[#E6E8F0] bg-[#FFFFFF] p-1.5 shadow-[0_4px_12px_rgba(32,32,51,0.08)]"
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
                                    ? 'bg-[#EFEDFE] font-semibold text-[#655CD0]'
                                    : 'text-[#202033] hover:bg-[#F8F9FC]'
                                }`}
                              >
                                <span>{option.label}</span>
                                {isSelected && <Check className="h-3.5 w-3.5 text-[#655CD0]" />}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  {/* City / Location Input */}
                  <div className="relative flex items-center">
                    <MapPin
                      className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#6E6E82]"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => onCityChange(e.target.value)}
                      placeholder="City or location"
                      aria-label="City or location"
                      className="w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] py-2.5 pl-10 pr-8 text-[14px] leading-[20px] text-[#202033] placeholder:text-[#6E6E82] focus:border-[#655CD0] focus:outline-none transition-colors duration-120"
                    />
                    {city && (
                      <button
                        type="button"
                        onClick={() => onCityChange('')}
                        aria-label="Clear city filter"
                        className="absolute right-2.5 rounded-[4px] p-1 text-[#6E6E82] hover:bg-[#F8F9FC] hover:text-[#202033] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Full-width Search Button */}
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#655CD0] px-6 py-2.5 text-[14px] font-semibold text-[#FFFFFF] transition-colors duration-120 hover:bg-[#554BC2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#655CD0] cursor-pointer"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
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
