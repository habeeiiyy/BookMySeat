import { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, FileCheck2, MapPin, User } from 'lucide-react';
import { approveAdminBusiness, rejectAdminBusiness } from '../api/admin';

const STATUS_BADGE = {
  pending: 'bg-warning-bg text-warning-text',
  approved: 'bg-success-bg text-success-text',
  rejected: 'bg-error-bg text-error-text',
  draft: 'bg-app-bg text-text-secondary',
};

export default function AdminBusinessReviewDetails({
  business,
  onBusinessUpdated,
  onBackToQueue,
  onAuthExpired,
}) {
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  if (!business) {
    return (
      <div className="bms-card py-12 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-soft-purple text-brand-purple">
          <FileCheck2 size={22} aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-[18px] font-bold text-text-main">No Business Selected</h2>
        <p className="mt-1 text-[14px] text-text-secondary">
          Select a business from Business Moderation to inspect its details and approve or reject
          it.
        </p>
        <button
          type="button"
          onClick={onBackToQueue}
          className="bms-btn bms-btn--primary mt-5"
        >
          Go to Business Moderation
        </button>
      </div>
    );
  }

  const handleApprove = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const updated = await approveAdminBusiness(business.id);
      onBusinessUpdated(updated);
      setShowRejectBox(false);
      setSuccessMessage(`"${updated.name}" has been approved and is now live.`);
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      setErrorMessage(err.message || 'Unable to approve business.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (isProcessing) return;

    const cleaned = rejectionReason.trim();
    if (!cleaned) {
      setErrorMessage('Please enter a rejection reason.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const updated = await rejectAdminBusiness(business.id, cleaned);
      onBusinessUpdated(updated);
      setShowRejectBox(false);
      setRejectionReason('');
      setSuccessMessage(`"${updated.name}" has been rejected.`);
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      setErrorMessage(err.message || 'Unable to reject business.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBackToQueue}
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-text-secondary hover:text-brand-purple transition-colors duration-120 cursor-pointer"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Back to Business Moderation</span>
      </button>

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

      <div className="bms-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[20px] leading-[28px] font-bold text-text-main">
              {business.name}
            </h2>
            <p className="mt-0.5 text-[13px] text-text-secondary">
              {business.category_name || 'Uncategorized'}
              {business.category_is_active === false && (
                <span className="ml-2 bms-badge bg-warning-bg text-warning-text">
                  Pending category
                </span>
              )}{' '}
              • {business.city}
            </p>
          </div>
          <span
            className={`bms-badge capitalize ${
              STATUS_BADGE[business.status] || 'bg-app-bg text-text-secondary'
            }`}
          >
            {business.status}
          </span>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-4 rounded-[8px] border border-surface-border bg-app-bg p-4 sm:grid-cols-2">
          <div>
            <dt className="flex items-center gap-1.5 text-[12px] font-semibold text-text-secondary">
              <User size={13} aria-hidden="true" />
              <span>Owner</span>
            </dt>
            <dd className="mt-1 text-[14px] font-medium text-text-main">
              {business.owner_name || '—'}
            </dd>
            <dd className="text-[12px] text-text-secondary">{business.owner_email}</dd>
          </div>

          <div>
            <dt className="flex items-center gap-1.5 text-[12px] font-semibold text-text-secondary">
              <MapPin size={13} aria-hidden="true" />
              <span>Address</span>
            </dt>
            <dd className="mt-1 text-[14px] font-medium text-text-main">{business.address}</dd>
            <dd className="text-[12px] text-text-secondary">{business.city}</dd>
          </div>

          <div className="sm:col-span-2">
            <dt className="text-[12px] font-semibold text-text-secondary">Description</dt>
            <dd className="mt-1 text-[14px] leading-[20px] text-text-main">
              {business.description || 'No description provided.'}
            </dd>
          </div>

          <div>
            <dt className="text-[12px] font-semibold text-text-secondary">Home Service</dt>
            <dd className="mt-1 text-[14px] font-medium text-text-main">
              {business.supports_home_service ? 'Supported' : 'Not supported'}
            </dd>
          </div>

          <div>
            <dt className="text-[12px] font-semibold text-text-secondary">Booking Deposit</dt>
            <dd className="mt-1 text-[14px] font-medium text-text-main">
              {business.requires_deposit ? 'Required' : 'Not required'}
            </dd>
          </div>

          {business.rejection_reason && (
            <div className="sm:col-span-2">
              <dt className="text-[12px] font-semibold text-error-text">Rejection Reason</dt>
              <dd className="mt-1 text-[14px] text-error-text">{business.rejection_reason}</dd>
            </div>
          )}
        </dl>

        {business.status === 'pending' && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleApprove}
                disabled={isProcessing}
                className="bms-btn bms-btn--primary"
              >
                {isProcessing ? 'Processing...' : 'Approve Business'}
              </button>
              <button
                type="button"
                onClick={() => setShowRejectBox((prev) => !prev)}
                disabled={isProcessing}
                className="bms-btn bms-btn--danger-outline"
              >
                Reject Business
              </button>
            </div>

            {showRejectBox && (
              <form
                onSubmit={handleReject}
                className="rounded-[12px] border border-surface-border bg-app-bg p-4 space-y-3"
              >
                <label htmlFor="rejection-reason-input" className="bms-label">
                  Rejection Reason
                </label>
                <textarea
                  id="rejection-reason-input"
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Explain why this business submission is being rejected..."
                  className="bms-input"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRejectBox(false)}
                    className="bms-btn bms-btn--secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="bms-btn border border-error-text bg-error-text text-white hover:opacity-90"
                  >
                    {isProcessing ? 'Rejecting...' : 'Confirm Rejection'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
