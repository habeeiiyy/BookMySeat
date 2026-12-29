import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Building2, CheckCircle2, MapPin, ShieldAlert } from 'lucide-react';
import { fetchOwnerDashboard } from '../api/businesses';

export default function OwnerDashboardPage({ accessToken, onAuthExpired }) {
  const [business, setBusiness] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setErrorStatus(null);
    setErrorMessage('');

    fetchOwnerDashboard(accessToken, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setBusiness(data);
        setIsLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted || err.name === 'AbortError') return;
        if (err.status === 401) {
          onAuthExpired();
          return;
        }
        setErrorStatus(err.status || 0);
        setErrorMessage(err.message || 'Unable to access business dashboard.');
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [accessToken, onAuthExpired]);

  if (isLoading) {
    return (
      <section className="py-10 sm:py-14">
        <div className="mx-auto max-w-[680px] px-4 sm:px-6">
          <div className="bms-status-card">
            <p className="text-[14px] font-medium text-text-secondary">
              Loading business dashboard...
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (errorMessage) {
    const isForbidden = errorStatus === 403;
    return (
      <section className="py-10 sm:py-14">
        <div className="mx-auto max-w-[480px] px-4 sm:px-6">
          <div role="alert" className="bms-status-card">
            <span className="bms-status-icon bms-status-icon--error">
              {isForbidden ? (
                <ShieldAlert size={22} strokeWidth={2} aria-hidden="true" />
              ) : (
                <AlertCircle size={22} strokeWidth={2} aria-hidden="true" />
              )}
            </span>
            <h1 className="mt-4 text-[18px] leading-[24px] font-bold text-text-main">
              {isForbidden ? 'Approval Required' : 'Unable to load dashboard'}
            </h1>
            <p className="bms-page-subtitle max-w-[380px]">{errorMessage}</p>
            <Link to="/" className="bms-btn bms-btn--secondary mt-5">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-8 sm:py-12">
      <div className="mx-auto max-w-[760px] px-4 sm:px-6">
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-text-secondary hover:text-brand-purple transition-colors duration-120"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Customer Home</span>
        </Link>

        <div className="bms-card">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-soft-purple text-brand-purple">
                <Building2 size={22} strokeWidth={2} aria-hidden="true" />
              </span>
              <div>
                <h1 className="bms-page-title">{business.name}</h1>
                <p className="bms-page-subtitle">{business.category_name || 'Business'}</p>
              </div>
            </div>

            <span className="bms-badge self-start sm:self-auto bg-success-bg text-success-text">
              <CheckCircle2 size={13} className="mr-1" aria-hidden="true" />
              Approved
            </span>
          </div>

          <dl className="mt-6 divide-y divide-surface-border rounded-[8px] border border-surface-border bg-app-bg px-4">
            <div className="flex flex-col gap-0.5 py-3">
              <dt className="text-[12px] font-semibold text-text-secondary">Location</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 text-[14px] font-medium text-text-main">
                <MapPin size={14} className="text-text-secondary" aria-hidden="true" />
                <span>
                  {business.address}, {business.city}
                </span>
              </dd>
            </div>

            {business.description && (
              <div className="flex flex-col gap-0.5 py-3">
                <dt className="text-[12px] font-semibold text-text-secondary">Description</dt>
                <dd className="text-[14px] text-text-main">{business.description}</dd>
              </div>
            )}

            <div className="flex flex-wrap gap-6 py-3">
              <div>
                <dt className="text-[12px] font-semibold text-text-secondary">Home Service</dt>
                <dd className="text-[14px] font-medium text-text-main">
                  {business.supports_home_service ? 'Supported' : 'Studio only'}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] font-semibold text-text-secondary">Booking Deposit</dt>
                <dd className="text-[14px] font-medium text-text-main">
                  {business.requires_deposit ? 'Required' : 'Not required'}
                </dd>
              </div>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
