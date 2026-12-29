import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, Search, Store, X } from 'lucide-react';
import { approveAdminBusiness, fetchAdminBusinesses } from '../api/admin';

const STATUS_TABS = [
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'All' },
];

const STATUS_BADGE = {
  pending: 'bg-warning-bg text-warning-text',
  approved: 'bg-success-bg text-success-text',
  rejected: 'bg-error-bg text-error-text',
  draft: 'bg-app-bg text-text-secondary',
};

export default function AdminBusinessModeration({ onSelectBusiness, onAuthExpired }) {
  const [statusFilter, setStatusFilter] = useState('pending');
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [businesses, setBusinesses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [approvingId, setApprovingId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setIsLoading(true);
    setErrorMessage('');

    fetchAdminBusinesses({
      status: statusFilter,
      search: activeSearch,
      signal: controller.signal,
    })
      .then((list) => {
        if (!active) return;
        setBusinesses(list);
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return;
        if (err.status === 401) {
          onAuthExpired();
          return;
        }
        setErrorMessage(err.message || 'Unable to load businesses.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [statusFilter, activeSearch, onAuthExpired]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
  };

  const handleQuickApprove = async (biz) => {
    if (approvingId) return;
    setApprovingId(biz.id);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const updated = await approveAdminBusiness(biz.id);
      setSuccessMessage(`"${updated.name}" has been approved.`);
      setBusinesses((prev) =>
        statusFilter === 'pending'
          ? prev.filter((item) => item.id !== updated.id)
          : prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      setErrorMessage(err.message || 'Unable to approve business.');
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <div>
      {/* Filter tabs + search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setSuccessMessage('');
                }}
                className={`rounded-[8px] px-3 py-1.5 text-[13px] font-semibold transition-colors duration-120 cursor-pointer ${
                  isActive
                    ? 'bg-primary-dark text-white'
                    : 'border border-surface-border bg-surface text-text-secondary hover:border-brand-purple hover:text-brand-purple'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2" role="search">
          <div className="bms-input-wrap mt-0 w-full sm:w-[240px]">
            <Search className="bms-input-icon" aria-hidden="true" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search business, owner, city..."
              className="bms-input bms-input--with-icon bms-input--with-action"
            />
            {(searchInput || activeSearch) && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setActiveSearch('');
                }}
                aria-label="Clear search"
                className="bms-input-action"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <button type="submit" className="bms-btn bms-btn--primary shrink-0">
            Search
          </button>
        </form>
      </div>

      {successMessage && (
        <div role="status" className="bms-alert bms-alert--success">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div role="alert" className="bms-alert bms-alert--error">
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="mt-5 overflow-hidden rounded-[12px] border border-surface-border bg-surface">
        {isLoading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-12 w-full animate-pulse rounded-[8px] bg-app-bg" />
            ))}
          </div>
        ) : businesses.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-soft-purple text-brand-purple">
              <Store size={22} aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-[16px] font-bold text-text-main">
              No {statusFilter === 'all' ? '' : `${statusFilter} `}businesses found
            </h3>
            <p className="mt-1 text-[13px] text-text-secondary">
              Submitted businesses matching this filter will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-surface-border bg-app-bg text-[12px] leading-[16px] font-semibold text-text-secondary">
                  <th className="px-4 py-3">Business</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border text-[13px] leading-[18px] text-text-main">
                {businesses.map((biz) => (
                  <tr key={biz.id} className="hover:bg-app-bg/60 transition-colors duration-120">
                    <td className="px-4 py-3 font-semibold text-text-main">{biz.name}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-text-main">{biz.owner_name || '—'}</div>
                      <div className="text-[12px] text-text-secondary">{biz.owner_email}</div>
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{biz.category_name || '—'}</td>
                    <td className="px-4 py-3 text-text-secondary">{biz.city}</td>
                    <td className="px-4 py-3 capitalize">
                      <span
                        className={`bms-badge ${
                          STATUS_BADGE[biz.status] || 'bg-app-bg text-text-secondary'
                        }`}
                      >
                        {biz.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectBusiness(biz)}
                          className="bms-btn bms-btn--secondary py-1.5 px-3 text-[12px]"
                        >
                          <Eye size={14} aria-hidden="true" />
                          <span>Review</span>
                        </button>
                        {biz.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleQuickApprove(biz)}
                            disabled={approvingId === biz.id}
                            className="rounded-[8px] bg-success-bg px-3 py-1.5 text-[12px] font-semibold text-success-text hover:bg-success-text hover:text-white transition-colors duration-120 cursor-pointer disabled:opacity-60"
                          >
                            {approvingId === biz.id ? 'Approving...' : 'Approve'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
