import { MapPin, ArrowRight, SearchX, Store, AlertCircle, RotateCw } from 'lucide-react';
import CategoryCoverFallback from './CategoryCoverFallback';

export default function BusinessGrid({
  businesses,
  isLoading,
  apiError,
  hasActiveFilters,
  onClearFilters,
  onRetry,
  onViewDetails,
}) {
  return (
    <section id="explore" className="pb-16 pt-2 sm:pt-4" aria-labelledby="businesses-heading">
      <div className="bms-container">
        <div className="flex items-center justify-between gap-2">
          <h2 id="businesses-heading" className="bms-section-title">
            Discover Businesses
          </h2>

          {!apiError && businesses.length > 0 && (
            <a
              href="#explore"
              onClick={(e) => {
                e.preventDefault();
                onClearFilters();
              }}
              className="bms-link-btn inline-flex items-center gap-1.5 text-[14px]"
            >
              <span>View All Businesses</span>
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          )}
        </div>

        {isLoading ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-[12px] border border-surface-border bg-surface"
              >
                <div className="aspect-[16/10] w-full animate-pulse bg-app-bg" />
                <div className="space-y-3 p-4">
                  <div className="h-5 w-24 animate-pulse rounded-full bg-soft-purple" />
                  <div className="h-5 w-3/4 animate-pulse rounded bg-surface-border" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-app-bg" />
                  <div className="h-9 w-full animate-pulse rounded-[8px] bg-app-bg" />
                </div>
              </div>
            ))}
          </div>
        ) : apiError ? (
          <div role="alert" className="bms-status-card mt-6">
            <span className="bms-status-icon bms-status-icon--error">
              <AlertCircle size={22} strokeWidth={2} aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-[16px] leading-[22px] font-bold tracking-[-0.1px] text-text-main">
              Unable to load businesses.
            </h3>
            <p className="bms-page-subtitle max-w-[420px]">
              The server may be unavailable right now. Please check your connection and try again.
            </p>
            <button type="button" onClick={onRetry} className="bms-btn bms-btn--primary mt-5">
              <RotateCw size={16} aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : businesses.length === 0 ? (
          hasActiveFilters ? (
            <div className="bms-status-card mt-6">
              <span className="bms-status-icon bms-status-icon--purple">
                <SearchX size={22} strokeWidth={2} aria-hidden="true" />
              </span>
              <p className="mt-4 max-w-[440px] text-[14px] text-text-main">
                No businesses found for your search. Try another business name, category, service,
                or location.
              </p>
              <button
                type="button"
                onClick={onClearFilters}
                className="bms-btn bms-btn--secondary mt-4"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="bms-status-card mt-6">
              <div className="relative flex h-20 w-20 items-center justify-center rounded-[16px] border border-surface-border bg-app-bg">
                <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-soft-purple text-brand-purple">
                  <Store size={24} strokeWidth={2} aria-hidden="true" />
                </div>
                <span className="absolute -right-1.5 -top-1.5 h-3.5 w-3.5 rounded-full border-2 border-surface bg-accent-lavender" />
              </div>

              <h3 className="mt-5 text-[16px] leading-[22px] font-bold tracking-[-0.1px] text-text-main">
                No businesses available yet.
              </h3>
              <p className="bms-page-subtitle max-w-[400px]">
                New businesses will appear here once they are approved.
              </p>
            </div>
          )
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {businesses.map((biz) => {
              const categoryLabel = biz.category_name || biz.category || 'Service';
              const coverSrc = biz.cover_image || biz.image || null;

              return (
                <article
                  key={biz.id}
                  className="group flex flex-col overflow-hidden rounded-[12px] border border-surface-border bg-surface hover:border-brand-purple/60 transition-colors duration-120"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-surface-border bg-app-bg">
                    {coverSrc ? (
                      <img
                        src={coverSrc}
                        alt={biz.name}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                        loading="lazy"
                      />
                    ) : (
                      <CategoryCoverFallback category={categoryLabel} />
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div>
                      <span className="bms-badge bms-badge--purple">{categoryLabel}</span>
                    </div>

                    <h3 className="mt-3 text-[16px] leading-[22px] font-bold tracking-[-0.1px] text-text-main">
                      {biz.name}
                    </h3>

                    {biz.city && (
                      <div className="mt-1 flex items-center gap-1.5 text-[13px] leading-[18px] text-text-secondary">
                        <MapPin size={14} className="shrink-0" aria-hidden="true" />
                        <span>{biz.city}</span>
                      </div>
                    )}

                    {biz.description && (
                      <p className="mt-2.5 line-clamp-2 text-[13px] leading-[19px] text-text-secondary">
                        {biz.description}
                      </p>
                    )}

                    <div className="mt-auto pt-4">
                      <a
                        href={`/businesses/${biz.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onViewDetails(biz);
                        }}
                        className="bms-btn bms-btn--secondary w-full hover:bg-brand-purple hover:text-white"
                      >
                        View Details
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
