import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { fetchAdminUsers, setAdminUserBlocked } from '../api/admin';

export default function AdminUsersPage({
  currentUser,
  onAuthExpired,
  embedded = false,
}) {
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [isUpdatingUser, setIsUpdatingUser] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setIsLoading(true);
    setErrorMessage('');

    fetchAdminUsers({ search: activeSearch, page, signal: controller.signal })
      .then((data) => {
        if (!active) return;
        setUsers(Array.isArray(data?.results) ? data.results : []);
        setTotalCount(data?.count ?? 0);
        setTotalPages(Math.max(1, data?.total_pages ?? 1));
        setIsLoading(false);
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return;
        if (err.status === 401) {
          onAuthExpired();
          return;
        }
        setUsers([]);
        setErrorMessage(err.message || 'Unable to load users.');
        setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [activeSearch, page, onAuthExpired]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSuccessMessage('');
    setPage(1);
    setActiveSearch(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setActiveSearch('');
    setPage(1);
    setSuccessMessage('');
  };

  const handleConfirmToggle = async () => {
    if (!confirmTarget || isUpdatingUser) return;
    const shouldBlock = confirmTarget.is_active;

    setIsUpdatingUser(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const updatedUser = await setAdminUserBlocked(confirmTarget.id, shouldBlock);
      setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
      setSuccessMessage(
        `User ${updatedUser.email} has been ${shouldBlock ? 'blocked' : 'unblocked'}.`
      );
      setConfirmTarget(null);
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      setErrorMessage(err.message || 'Unable to update user status.');
      setConfirmTarget(null);
    } finally {
      setIsUpdatingUser(false);
    }
  };

  const formatDate = (isoString) => {
    if (!isoString) return '—';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const content = (
    <>
      {!embedded && (
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-text-secondary hover:text-brand-purple transition-colors duration-120"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {!embedded && (
            <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-primary-dark text-white">
              <Shield size={20} aria-hidden="true" />
            </span>
          )}
          <div>
            <h2
              className={
                embedded
                  ? 'text-[18px] leading-[24px] font-bold text-text-main'
                  : 'bms-page-title'
              }
            >
              {embedded ? 'Registered Users' : 'Admin Panel — Users'}
            </h2>
            <p className="bms-page-subtitle tabular-nums">
              {totalCount} registered {totalCount === 1 ? 'user' : 'users'}
            </p>
          </div>
        </div>

          {/* Backend Search */}
          <form
            onSubmit={handleSearchSubmit}
            className="flex w-full items-center gap-2 sm:w-auto"
            role="search"
            aria-label="Search registered users"
          >
            <div className="bms-input-wrap mt-0 flex-1 sm:w-[280px]">
              <Search className="bms-input-icon" aria-hidden="true" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search email or full name..."
                aria-label="Search email or full name"
                className="bms-input bms-input--with-icon bms-input--with-action"
              />
              {(searchInput || activeSearch) && (
                <button
                  type="button"
                  onClick={handleClearSearch}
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

        {/* Users Table */}
        <div className="mt-6 overflow-hidden rounded-[12px] border border-surface-border bg-surface">
          {isLoading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3, 4, 5].map((row) => (
                <div key={row} className="h-10 w-full animate-pulse rounded-[8px] bg-app-bg" />
              ))}
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <span className="bms-status-icon bms-status-icon--purple">
                <Users size={22} aria-hidden="true" />
              </span>
              <p className="mt-4 text-[15px] font-bold text-text-main">No users found.</p>
              <p className="bms-page-subtitle">
                {activeSearch
                  ? `No accounts matched "${activeSearch}".`
                  : 'Registered accounts will appear here.'}
              </p>
              {activeSearch && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="bms-btn bms-btn--secondary mt-4"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-surface-border bg-app-bg text-[12px] leading-[16px] font-semibold tracking-[0.1px] text-text-secondary">
                    <th className="px-4 py-3">Full Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Registered</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border text-[13px] leading-[18px] text-text-main">
                  {users.map((u) => {
                    const isSelf = currentUser && u.id === currentUser.id;
                    const fullName = u.full_name || '—';

                    return (
                      <tr key={u.id} className="hover:bg-app-bg/60 transition-colors duration-120">
                        <td className="px-4 py-3 font-semibold text-text-main">{fullName}</td>
                        <td className="px-4 py-3 text-text-secondary">{u.email}</td>
                        <td className="px-4 py-3 capitalize">
                          <span className="bms-badge bms-badge--purple">
                            {u.role.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {u.is_active ? (
                            <span className="bms-badge bg-success-bg text-success-text">
                              Active
                            </span>
                          ) : (
                            <span className="bms-badge bg-error-bg text-error-text">Blocked</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-text-secondary tabular-nums">
                          {formatDate(u.created_at)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {isSelf ? (
                            <span className="text-[12px] font-medium text-text-secondary">
                              Current admin
                            </span>
                          ) : u.is_active ? (
                            <button
                              type="button"
                              onClick={() => setConfirmTarget(u)}
                              className="rounded-[8px] bg-error-bg px-3 py-1.5 text-[12px] font-semibold text-error-text hover:bg-error-text hover:text-white transition-colors duration-120 cursor-pointer"
                            >
                              Block
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmTarget(u)}
                              className="rounded-[8px] bg-success-bg px-3 py-1.5 text-[12px] font-semibold text-success-text hover:bg-success-text hover:text-white transition-colors duration-120 cursor-pointer"
                            >
                              Unblock
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          {!isLoading && users.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-surface-border bg-app-bg px-4 py-3 sm:flex-row">
              <p className="text-[13px] text-text-secondary tabular-nums">
                Page <span className="font-semibold text-text-main">{page}</span> of{' '}
                <span className="font-semibold text-text-main">{totalPages}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="bms-btn bms-btn--secondary py-1.5 px-3 text-[13px]"
                >
                  <ChevronLeft size={15} aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="bms-btn bms-btn--secondary py-1.5 px-3 text-[13px]"
                >
                  <span>Next</span>
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>

      {/* Block / Unblock Confirmation Dialog */}
      {confirmTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary-dark/40 px-4"
        >
          <div className="w-full max-w-[420px] rounded-[16px] border border-surface-border bg-surface p-6 shadow-[0_12px_32px_rgba(32,32,51,0.18)]">
            <h2 id="confirm-dialog-title" className="text-[18px] font-bold text-text-main">
              {confirmTarget.is_active ? 'Block User Account' : 'Unblock User Account'}
            </h2>
            <p className="mt-2 text-[14px] leading-[20px] text-text-secondary">
              {confirmTarget.is_active
                ? `Are you sure you want to block ${confirmTarget.email}? They will not be able to log in or access protected endpoints.`
                : `Are you sure you want to unblock ${confirmTarget.email}? They will regain access to their account.`}
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                disabled={isUpdatingUser}
                className="bms-btn bms-btn--secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmToggle}
                disabled={isUpdatingUser}
                className={`bms-btn ${
                  confirmTarget.is_active
                    ? 'border border-error-text bg-error-text text-white hover:opacity-90'
                    : 'bms-btn--primary'
                }`}
              >
                {isUpdatingUser
                  ? 'Processing...'
                  : confirmTarget.is_active
                    ? 'Confirm Block'
                    : 'Confirm Unblock'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (embedded) {
    return content;
  }

  return (
    <section className="py-8 sm:py-10">
      <div className="bms-container">{content}</div>
    </section>
  );
}
