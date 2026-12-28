import { Search, X } from 'lucide-react';

export default function HeroSearch({ currentUser, query, onQueryChange, onSearchSubmit }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSearchSubmit();
  };

  const greetingName = currentUser
    ? currentUser.first_name || currentUser.username
    : '';

  const mobileSearchInput = (
    <form onSubmit={handleSubmit} role="search" aria-label="Search businesses and services">
      <div className="bms-input-wrap mt-0">
        <Search className="bms-input-icon" aria-hidden="true" />
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search salons, spas, services..."
          aria-label="Search salons, spas, services"
          className="bms-input bms-input--with-icon bms-input--with-action bg-app-bg py-2.5"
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
    </form>
  );

  const desktopSearchForm = (
    <form
      onSubmit={handleSubmit}
      className="rounded-[12px] border border-surface-border bg-surface p-3"
      role="search"
      aria-label="Search businesses and services"
    >
      <div className="flex items-center gap-2">
        <div className="bms-input-wrap mt-0 flex-1">
          <Search className="bms-input-icon" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search salons, spas, services..."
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
        <button type="submit" className="bms-btn bms-btn--primary shrink-0 px-4">
          <Search size={16} aria-hidden="true" />
          <span>Search</span>
        </button>
      </div>
    </form>
  );

  return (
    <section id="home" className="bg-surface border-b border-surface-border md:border-b-0 md:bg-transparent md:pt-8 md:pb-6">
      <div className="bms-container">
        {/* Mobile top greeting + full-width search bar matching Figma */}
        <div className="md:hidden py-4 space-y-3">
          <h1 className="text-[22px] leading-[28px] font-bold tracking-[-0.3px] text-text-main">
            {greetingName ? `Hi, ${greetingName}` : 'Find a service. Book a time.'}
          </h1>
          {mobileSearchInput}
        </div>

        {/* Desktop dark #25254B hero banner */}
        <div className="hidden md:block rounded-[16px] bg-primary-dark px-10 py-11 lg:px-12 lg:py-12">
          <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
            <div>
              <h1 className="text-[36px] leading-[44px] tracking-[-0.75px] font-extrabold text-white">
                {greetingName ? `Hi, ${greetingName}` : 'Find a service. Book a time.'}
              </h1>
              <p className="mt-3 max-w-[460px] text-[15px] leading-[22px] text-accent-lavender">
                Discover trusted local businesses and book your next appointment with ease.
              </p>
            </div>

            {desktopSearchForm}
          </div>
        </div>
      </div>
    </section>
  );
}
