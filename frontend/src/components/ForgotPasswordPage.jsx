import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { forgotPassword } from '../api/auth';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleaned = email.trim();
    if (!cleaned) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const res = await forgotPassword(cleaned);
      setSuccessMessage(
        res.detail ||
          'If an account with that email exists, a password reset link has been sent.'
      );
      setEmail('');
    } catch (err) {
      const fieldErr = err.fieldErrors?.email;
      setErrorMessage(
        (Array.isArray(fieldErr) ? fieldErr[0] : fieldErr) ||
          err.message ||
          'Unable to process your request.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="py-11 sm:py-14">
      <div className="mx-auto max-w-[440px] px-4 sm:px-6">
        <Link
          to="/login"
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-text-secondary hover:text-brand-purple transition-colors duration-120"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Sign In</span>
        </Link>

        <div className="bms-card">
          <h1 className="bms-page-title">Forgot Password</h1>
          <p className="bms-page-subtitle">
            Enter your registered email address and we will send you a password reset link.
          </p>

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

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="forgot-email" className="bms-label">
                Email Address
              </label>
              <div className="bms-input-wrap">
                <Mail className="bms-input-icon" aria-hidden="true" />
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrorMessage('');
                  }}
                  placeholder="Enter your email address"
                  className="bms-input bms-input--with-icon"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="bms-btn bms-btn--primary w-full"
            >
              {isSubmitting ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
