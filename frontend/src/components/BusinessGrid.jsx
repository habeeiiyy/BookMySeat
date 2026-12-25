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
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="businesses-heading"
            className="text-[18px] leading-[24px] sm:text-[20px] sm:leading-[28px] font-bold tracking-[-0.2px] text-[#202033]"
          >
            Discover Businesses
          </h2>

          {!apiError && businesses.length > 0 && (
            <a
              href="#explore"
              onClick={(e) => {
                e.preventDefault();
                onClearFilters();
              }}
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#655CD0] hover:text-[#554BC2] transition-colors duration-120"
            >
              <span>View All Businesses</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>

        {isLoading ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-[12px] border border-[#E6E8F0] bg-[#FFFFFF]"
              >
                <div className="aspect-[16/10] w-full animate-pulse bg-[#F8F9FC]" />
                <div className="space-y-3 p-4">
                  <div className="h-5 w-24 animate-pulse rounded-full bg-[#EFEDFE]" />
                  <div className="h-5 w-3/4 animate-pulse rounded bg-[#E6E8F0]" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-[#F8F9FC]" />
                  <div className="h-9 w-full animate-pulse rounded-[8px] bg-[#F8F9FC]" />
                </div>
              </div>
            ))}
          </div>
        ) : apiError ? (
          <div
            role="alert"
            className="mt-6 flex flex-col items-center justify-center rounded-[12px] border border-[#E6E8F0] bg-[#FFFFFF] px-6 py-14 text-center"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FCECEC] text-[#B94646]">
              <AlertCircle className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-[16px] leading-[22px] font-bold tracking-[-0.1px] text-[#202033]">
              Unable to load businesses.
            </h3>
            <p className="mt-1.5 max-w-[420px] text-[14px] leading-[20px] text-[#6E6E82]">
              The server may be unavailable right now. Please check your connection and try again.
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-5 inline-flex items-center gap-2 rounded-[8px] bg-[#655CD0] px-4 py-2 text-[14px] font-semibold text-[#FFFFFF] transition-colors duration-120 hover:bg-[#554BC2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#655CD0] cursor-pointer"
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : businesses.length === 0 ? (
          hasActiveFilters ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-[12px] border border-[#E6E8F0] bg-[#FFFFFF] px-6 py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EFEDFE] text-[#655CD0]">
                <SearchX className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
              </span>
              <p className="mt-4 max-w-[440px] text-[14px] leading-[20px] text-[#202033]">
                No businesses found for your search. Try another business name, category, service,
                or location.
              </p>
              <button
                type="button"
                onClick={onClearFilters}
                className="mt-4 rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] px-4 py-2 text-[14px] font-semibold text-[#202033] hover:border-[#655CD0] hover:text-[#655CD0] transition-colors duration-120 cursor-pointer"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-center justify-center rounded-[12px] border border-[#E6E8F0] bg-[#FFFFFF] px-6 py-16 text-center">
              <div className="relative flex h-20 w-20 items-center justify-center rounded-[16px] border border-[#E6E8F0] bg-[#F8F9FC]">
                <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#EFEDFE] text-[#655CD0]">
                  <Store className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
                </div>
                <span className="absolute -right-1.5 -top-1.5 h-3.5 w-3.5 rounded-full border-2 border-[#FFFFFF] bg-[#A99CF5]" />
              </div>

              <h3 className="mt-5 text-[16px] leading-[22px] font-bold tracking-[-0.1px] text-[#202033]">
                No businesses available yet.
              </h3>
              <p className="mt-1.5 max-w-[400px] text-[14px] leading-[20px] text-[#6E6E82]">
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
                  className="group flex flex-col overflow-hidden rounded-[12px] border border-[#E6E8F0] bg-[#FFFFFF] transition-colors duration-120 hover:border-[#655CD0]/60"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#E6E8F0] bg-[#F8F9FC]">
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
                      <span className="inline-flex items-center rounded-full bg-[#EFEDFE] px-2.5 py-0.5 text-[12px] leading-[16px] font-semibold tracking-[0.1px] text-[#655CD0]">
                        {categoryLabel}
                      </span>
                    </div>

                    <h3 className="mt-3 text-[16px] leading-[22px] font-bold tracking-[-0.1px] text-[#202033]">
                      {biz.name}
                    </h3>

                    {biz.city && (
                      <div className="mt-1 flex items-center gap-1.5 text-[13px] leading-[18px] text-[#6E6E82]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6E6E82]" aria-hidden="true" />
                        <span>{biz.city}</span>
                      </div>
                    )}

                    {biz.description && (
                      <p className="mt-2.5 line-clamp-2 text-[13px] leading-[19px] text-[#6E6E82]">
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
                        className="block w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] px-4 py-2 text-center text-[14px] font-semibold text-[#202033] transition-colors duration-120 hover:border-[#655CD0] hover:bg-[#655CD0] hover:text-[#FFFFFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#655CD0]"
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
