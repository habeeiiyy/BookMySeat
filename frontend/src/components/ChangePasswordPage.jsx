import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import { changePassword } from '../api/auth';

export default function ChangePasswordPage({ accessToken, onAuthExpired }) {
  const [form, setForm] = useState({
    current_password: '',
    new_password: '',
    confirm_new_password: '',
  });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [generalError, setGeneralError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setGeneralError('');
    setSuccessMessage('');
  };

  const validateForm = () => {
    const errors = {};
    if (!form.current_password) {
      errors.current_password = ['Current password is required.'];
    }
    if (!form.new_password) {
      errors.new_password = ['New password is required.'];
    }
    if (!form.confirm_new_password) {
      errors.confirm_new_password = ['Please confirm your new password.'];
    } else if (form.new_password && form.new_password !== form.confirm_new_password) {
      errors.confirm_new_password = ['New passwords do not match.'];
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const clientErrors = validateForm();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setIsSubmitting(true);
    setGeneralError('');
    setFieldErrors({});
    setSuccessMessage('');

    try {
      await changePassword(form, accessToken);
      setForm({
        current_password: '',
        new_password: '',
        confirm_new_password: '',
      });
      setSuccessMessage('Password changed successfully.');
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      const errors = err.fieldErrors || {};
      setFieldErrors(errors);
      if (Object.keys(errors).length === 0 || err.status === 0 || err.status >= 500) {
        setGeneralError(err.message || 'Unable to change password.');
      } else if (errors.non_field_errors) {
        setGeneralError(
          Array.isArray(errors.non_field_errors)
            ? errors.non_field_errors[0]
            : errors.non_field_errors
        );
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
    <section className="py-8 sm:py-12">
      <div className="mx-auto max-w-[560px] px-4 sm:px-6">
        <Link
          to="/profile"
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-text-secondary hover:text-brand-purple transition-colors duration-120"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Profile</span>
        </Link>

        <div className="bms-card">
          <h1 className="bms-page-title">Change Password</h1>
          <p className="bms-page-subtitle">
            Enter your current password and choose a strong new password.
          </p>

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

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="pwd-current" className="bms-label">
                Current Password
              </label>
              <div className="bms-input-wrap">
                <Lock className="bms-input-icon" aria-hidden="true" />
                <input
                  id="pwd-current"
                  name="current_password"
                  type={showCurrent ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.current_password}
                  onChange={handleChange}
                  placeholder="Enter current password"
                  className="bms-input bms-input--with-icon bms-input--with-action"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                  className="bms-input-action"
                >
                  {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {renderFieldError('current_password')}
            </div>

            <div>
              <label htmlFor="pwd-new" className="bms-label">
                New Password
              </label>
              <div className="bms-input-wrap">
                <Lock className="bms-input-icon" aria-hidden="true" />
                <input
                  id="pwd-new"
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
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  className="bms-input-action"
                >
                  {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {renderFieldError('new_password')}
            </div>

            <div>
              <label htmlFor="pwd-confirm" className="bms-label">
                Confirm New Password
              </label>
              <div className="bms-input-wrap">
                <Lock className="bms-input-icon" aria-hidden="true" />
                <input
                  id="pwd-confirm"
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
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  className="bms-input-action"
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {renderFieldError('confirm_new_password')}
            </div>

            <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-end">
              <Link to="/profile" className="bms-btn bms-btn--secondary">
                Cancel
              </Link>
              <button type="submit" disabled={isSubmitting} className="bms-btn bms-btn--primary">
                {isSubmitting ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
