import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import { resetPassword } from '../api/auth';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const uid = searchParams.get('uid') || '';
  const token = searchParams.get('token') || '';

  const [form, setForm] = useState({
    new_password: '',
    confirm_new_password: '',
  });
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [generalError, setGeneralError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const missingLinkParams = !uid || !token;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setGeneralError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || missingLinkParams) return;

    const errors = {};
    if (!form.new_password) errors.new_password = ['New password is required.'];
    if (!form.confirm_new_password) {
      errors.confirm_new_password = ['Please confirm your new password.'];
    } else if (form.new_password !== form.confirm_new_password) {
      errors.confirm_new_password = ['New passwords do not match.'];
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    setGeneralError('');
    setFieldErrors({});

    try {
      const res = await resetPassword({
        uid,
        token,
        new_password: form.new_password,
        confirm_new_password: form.confirm_new_password,
      });
      setSuccessMessage(
        res.detail || 'Password has been reset successfully. You can now sign in.'
      );
      setForm({ new_password: '', confirm_new_password: '' });
    } catch (err) {
      const errs = err.fieldErrors || {};
      setFieldErrors(errs);
      if (errs.token) {
        setGeneralError(Array.isArray(errs.token) ? errs.token[0] : errs.token);
      } else if (Object.keys(errs).length === 0 || err.status === 0 || err.status >= 500) {
        setGeneralError(err.message || 'Unable to reset password.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderFieldError = (field) => {
    const messages = fieldErrors[field];
    if (!messages) return null;
    const list = Array.isArray(messages) ? messages : [messages];
    return (
      <div>
        {list.map((msg, idx) => (
          <p key={idx} className="bms-field-error">
            {msg}
          </p>
        ))}
      </div>
    );
  };

  return (
    <section className="py-11 sm:py-14">
      <div className="mx-auto max-w-[440px] px-4 sm:px-6">
        <div className="bms-card">
          <h1 className="bms-page-title">Reset Password</h1>
          <p className="bms-page-subtitle">Choose a strong new password for your account.</p>

          {missingLinkParams && (
            <div role="alert" className="bms-alert bms-alert--error">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>Invalid or incomplete password reset link.</span>
            </div>
          )}

          {successMessage && (
            <div role="status" className="bms-alert bms-alert--success">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}

          {generalError && (
            <div role="alert" className="bms-alert bms-alert--error">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{generalError}</span>
            </div>
          )}

          {!successMessage && !missingLinkParams && (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="reset-new-password" className="bms-label">
                  New Password
                </label>
                <div className="bms-input-wrap">
                  <Lock className="bms-input-icon" aria-hidden="true" />
                  <input
                    id="reset-new-password"
                    name="new_password"
                    type={showNew ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={form.new_password}
                    onChange={handleChange}
                    placeholder="Enter new password"
                    className="bms-input bms-input--with-icon bms-input--with-action"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((prev) => !prev)}
                    aria-label={showNew ? 'Hide password' : 'Show password'}
                    className="bms-input-action"
                  >
                    {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {renderFieldError('new_password')}
              </div>

              <div>
                <label htmlFor="reset-confirm-password" className="bms-label">
                  Confirm New Password
                </label>
                <div className="bms-input-wrap">
                  <Lock className="bms-input-icon" aria-hidden="true" />
                  <input
                    id="reset-confirm-password"
                    name="confirm_new_password"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={form.confirm_new_password}
                    onChange={handleChange}
                    placeholder="Confirm new password"
                    className="bms-input bms-input--with-icon bms-input--with-action"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    className="bms-input-action"
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {renderFieldError('confirm_new_password')}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="bms-btn bms-btn--primary w-full"
              >
                {isSubmitting ? 'Resetting...' : 'Reset Password'}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-[13px] text-text-secondary">
            <Link to="/login" className="bms-link-btn">
              Return to Sign In
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
