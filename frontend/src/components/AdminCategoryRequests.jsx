import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import {
  approveAdminCategory,
  fetchAdminCategories,
  rejectAdminCategory,
} from '../api/admin';

export default function AdminCategoryRequests({ onAuthExpired }) {
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setIsLoading(true);
    setErrorMessage('');

    fetchAdminCategories({ status: 'pending', signal: controller.signal })
      .then((list) => {
        if (!active) return;
        setCategories(list);
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return;
        if (err.status === 401) {
          onAuthExpired();
          return;
        }
        setErrorMessage(err.message || 'Unable to load category requests.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [onAuthExpired]);

  const handleAction = async (category, shouldApprove) => {
    if (processingId) return;
    setProcessingId(category.id);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      if (shouldApprove) {
        await approveAdminCategory(category.id);
        setSuccessMessage(`Category "${category.name}" approved and activated.`);
      } else {
        await rejectAdminCategory(category.id);
        setSuccessMessage(`Category request "${category.name}" rejected.`);
      }
      setCategories((prev) => prev.filter((item) => item.id !== category.id));
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      setErrorMessage(err.message || 'Unable to process category request.');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div>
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

      <div className="mt-4 space-y-3">
        {isLoading ? (
          [1, 2].map((idx) => (
            <div key={idx} className="h-20 w-full animate-pulse rounded-[12px] bg-surface" />
          ))
        ) : categories.length === 0 ? (
          <div className="bms-card py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-soft-purple text-brand-purple">
              <Sparkles size={22} aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-[16px] font-bold text-text-main">
              No pending custom category requests
            </h2>
            <p className="mt-1 text-[13px] text-text-secondary">
              Unapproved category requests awaiting admin review will appear here.
            </p>
          </div>
        ) : (
          categories.map((cat) => (
            <div
              key={cat.id}
              className="bms-card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[16px] font-bold text-text-main">{cat.name}</h2>
                  <span className="bms-badge bg-warning-bg text-warning-text">Pending</span>
                </div>
                <p className="mt-1 text-[12px] text-text-secondary">
                  Approve to make this category active for businesses and customer search.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAction(cat, true)}
                  disabled={processingId === cat.id}
                  className="rounded-[8px] bg-success-bg px-3.5 py-2 text-[13px] font-semibold text-success-text hover:bg-success-text hover:text-white transition-colors duration-120 cursor-pointer disabled:opacity-60"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleAction(cat, false)}
                  disabled={processingId === cat.id}
                  className="rounded-[8px] bg-error-bg px-3.5 py-2 text-[13px] font-semibold text-error-text hover:bg-error-text hover:text-white transition-colors duration-120 cursor-pointer disabled:opacity-60"
                >
                  Reject
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
