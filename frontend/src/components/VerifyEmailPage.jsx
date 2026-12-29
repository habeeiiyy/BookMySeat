import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { verifyEmailChange } from '../api/auth';

export default function VerifyEmailPage({ currentUser, onEmailUpdated }) {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const hasAttemptedRef = useRef(false);

  const [status, setStatus] = useState(token ? 'verifying' : 'error');
  const [message, setMessage] = useState(
    token ? 'Verifying your new email address...' : 'Missing verification token.'
  );

  useEffect(() => {
    if (!token || hasAttemptedRef.current) return;
    hasAttemptedRef.current = true;

    let active = true;
    verifyEmailChange(token)
      .then((res) => {
        if (!active) return;
        setStatus('success');
        setMessage(res.detail || 'Email address updated successfully.');
        if (currentUser && res.email && onEmailUpdated) {
          onEmailUpdated({ ...currentUser, email: res.email });
        }
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        const tokenErr = err.fieldErrors?.token;
        setMessage(
          (Array.isArray(tokenErr) ? tokenErr[0] : tokenErr) ||
            err.message ||
            'Invalid or expired verification link.'
        );
      });

    return () => {
      active = false;
    };
  }, [token, currentUser, onEmailUpdated]);

  return (
    <section className="py-11 sm:py-14">
      <div className="mx-auto max-w-[440px] px-4 sm:px-6">
        <div className="bms-card text-center">
          <h1 className="bms-page-title">Email Verification</h1>

          {status === 'verifying' && (
            <div className="mt-6 flex flex-col items-center gap-3 text-text-secondary">
              <Loader2 size={28} className="animate-spin text-brand-purple" aria-hidden="true" />
              <p className="text-[14px]">{message}</p>
            </div>
          )}

          {status === 'success' && (
            <div role="status" className="bms-alert bms-alert--success text-left">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{message}</span>
            </div>
          )}

          {status === 'error' && (
            <div role="alert" className="bms-alert bms-alert--error text-left">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{message}</span>
            </div>
          )}

          <div className="mt-6 flex justify-center gap-3">
            <Link to={currentUser ? '/profile' : '/login'} className="bms-btn bms-btn--primary">
              {currentUser ? 'Go to Profile' : 'Sign In'}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
