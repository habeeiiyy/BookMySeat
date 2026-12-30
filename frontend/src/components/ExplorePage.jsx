import { Search, X } from 'lucide-react';
import BusinessGrid from './BusinessGrid';

export default function ExplorePage({
  query,
  onQueryChange,
  businesses,
  isLoading,
  apiError,
  hasActiveFilters,
  onClearFilters,
  onRetry,
}) {
  return (
    <div className="pt-6 sm:pt-8">
      <div className="bms-container">
        <h1 className="bms-page-title">Explore Businesses</h1>
        <p className="bms-page-subtitle">
          Search by studio name, city, or service.
        </p>

        {/* Search Bar */}
        <form
          onSubmit={(e) => e.preventDefault()}
          role="search"
          aria-label="Search businesses"
          className="mt-4"
        >
          <div className="bms-input-wrap mt-0 max-w-[540px]">
            <Search className="bms-input-icon" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search studio name, city, or service..."
              aria-label="Search studio name, city, or service"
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
        </form>
      </div>

      <div className="mt-4">
        <BusinessGrid
          businesses={businesses}
          isLoading={isLoading}
          apiError={apiError}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={onClearFilters}
          onRetry={onRetry}
        />
      </div>
    </div>
  );
}
