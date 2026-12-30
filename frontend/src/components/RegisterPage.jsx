import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, User, AlertCircle } from 'lucide-react';
import { googleAuth, registerUser } from '../api/auth';
import FieldError from './FieldError';
import GoogleSignInButton from './GoogleSignInButton';

export default function RegisterPage({ onSuccess, onGoogleSuccess }) {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setGeneralError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setGeneralError('');
    setFieldErrors({});

    try {
      await registerUser(form);
      onSuccess();
    } catch (err) {
      const errors = err.fieldErrors || {};
      setFieldErrors(errors);
      if (errors.non_field_errors) {
        setGeneralError(
          Array.isArray(errors.non_field_errors)
            ? errors.non_field_errors[0]
            : errors.non_field_errors
        );
      } else if (Object.keys(errors).length === 0) {
        setGeneralError(err.message || 'Registration failed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setGeneralError('');
    setFieldErrors({});

    try {
      const data = await googleAuth(credential);
      if (onGoogleSuccess) {
        await onGoogleSuccess(data);
      }
    } catch (err) {
      setGeneralError(err.message || 'Google sign-in failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="py-11 sm:py-14">
      <div className="mx-auto max-w-[480px] px-4 sm:px-6">
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-text-secondary hover:text-brand-purple transition-colors duration-120"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Home</span>
        </Link>

        <div className="bms-card">
          <h1 className="bms-page-title">Create your BookMySeat account</h1>
          <p className="bms-page-subtitle">
            Register as a customer to discover and book local services.
          </p>

          {generalError && (
            <div role="alert" className="bms-alert bms-alert--error">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{generalError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="reg-full-name" className="bms-label">
                Full Name
              </label>
              <div className="bms-input-wrap">
                <User className="bms-input-icon" aria-hidden="true" />
                <input
                  id="reg-full-name"
                  name="full_name"
                  type="text"
                  autoComplete="name"
                  value={form.full_name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  className="bms-input bms-input--with-icon"
                />
              </div>
              <FieldError messages={fieldErrors.full_name} />
            </div>

            <div>
              <label htmlFor="reg-email" className="bms-label">
                Email
              </label>
              <div className="bms-input-wrap">
                <Mail className="bms-input-icon" aria-hidden="true" />
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="bms-input bms-input--with-icon"
                />
              </div>
              <FieldError messages={fieldErrors.email} />
            </div>

            <div>
              <label htmlFor="reg-password" className="bms-label">
                Password
              </label>
              <div className="bms-input-wrap">
                <Lock className="bms-input-icon" aria-hidden="true" />
                <input
                  id="reg-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Create a strong password"
                  className="bms-input bms-input--with-icon bms-input--with-action"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="bms-input-action"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <FieldError messages={fieldErrors.password} />
            </div>

            <div>
              <label htmlFor="reg-confirm-password" className="bms-label">
                Confirm Password
              </label>
              <div className="bms-input-wrap">
                <Lock className="bms-input-icon" aria-hidden="true" />
                <input
                  id="reg-confirm-password"
                  name="confirm_password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.confirm_password}
                  onChange={handleChange}
                  placeholder="Confirm your password"
                  className="bms-input bms-input--with-icon bms-input--with-action"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="bms-input-action"
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <FieldError messages={fieldErrors.confirm_password} />
            </div>

            <button type="submit" disabled={isSubmitting} className="bms-btn bms-btn--primary w-full">
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-surface-border" />
            <span className="text-[12px] font-semibold uppercase tracking-[0.4px] text-text-secondary">
              or
            </span>
            <div className="h-px flex-1 bg-surface-border" />
          </div>

          <GoogleSignInButton
            onCredential={handleGoogleCredential}
            onError={(msg) => setGeneralError(msg)}
            disabled={isSubmitting}
          />

          <p className="mt-6 text-center text-[13px] text-[#6E6E82]">
            Already have an account?{' '}
            <Link to="/login" className="bms-link-btn">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
