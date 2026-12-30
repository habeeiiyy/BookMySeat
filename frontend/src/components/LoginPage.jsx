import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, AlertCircle, CheckCircle2 } from 'lucide-react';
import { googleAuth, loginUser } from '../api/auth';
import FieldError from './FieldError';
import GoogleSignInButton from './GoogleSignInButton';

export default function LoginPage({
  onSuccess,
  successMessage,
  infoMessage,
}) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');
    setFieldErrors({});

    try {
      const data = await loginUser(form);
      await onSuccess(data);
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      setErrorMessage(err.message || 'Invalid email or password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage('');
    setFieldErrors({});

    try {
      const data = await googleAuth(credential);
      await onSuccess(data);
    } catch (err) {
      setErrorMessage(err.message || 'Google sign-in failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="py-11 sm:py-14">
      <div className="mx-auto max-w-[440px] px-4 sm:px-6">
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-text-secondary hover:text-brand-purple transition-colors duration-120"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Home</span>
        </Link>

        <div className="bms-card">
          <h1 className="bms-page-title">Welcome back</h1>
          <p className="bms-page-subtitle">Sign in to your BookMySeat account.</p>

          {successMessage && (
            <div role="status" className="bms-alert bms-alert--success">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}

          {infoMessage && (
            <div role="status" className="bms-alert bms-alert--info">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{infoMessage}</span>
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
              <label htmlFor="login-email" className="bms-label">
                Email
              </label>
              <div className="bms-input-wrap">
                <Mail className="bms-input-icon" aria-hidden="true" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  className="bms-input bms-input--with-icon"
                />
              </div>
              <FieldError messages={fieldErrors.email} />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="login-password" className="bms-label mb-0">
                  Password
                </label>
                <Link to="/forgot-password" className="bms-link-btn text-[12px]">
                  Forgot password?
                </Link>
              </div>
              <div className="bms-input-wrap mt-1.5">
                <Lock className="bms-input-icon" aria-hidden="true" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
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

            <button type="submit" disabled={isSubmitting} className="bms-btn bms-btn--primary w-full">
              {isSubmitting ? 'Signing in...' : 'Sign In'}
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
            onError={(msg) => setErrorMessage(msg)}
            disabled={isSubmitting}
          />

          <p className="mt-6 text-center text-[13px] text-[#6E6E82]">
            New to BookMySeat?{' '}
            <Link to="/register" className="bms-link-btn">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
