import { useState } from 'react';
import { Eye, EyeOff, Lock, User, AlertCircle, CheckCircle2 } from 'lucide-react';
import { loginUser } from '../api/auth';

export default function LoginPage({
  onSuccess,
  onSwitchToRegister,
  successMessage,
  infoMessage,
}) {
  const [form, setForm] = useState({ username: '', password: '' });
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
      setErrorMessage(err.message || 'Invalid username or password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderFieldError = (field) => {
    const messages = fieldErrors[field];
    if (!messages) return null;
    const text = Array.isArray(messages) ? messages[0] : messages;
    return <p className="bms-field-error">{text}</p>;
  };

  return (
    <section className="py-11 sm:py-14">
      <div className="mx-auto max-w-[440px] px-4 sm:px-6">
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
              <label htmlFor="login-username" className="bms-label">
                Username
              </label>
              <div className="bms-input-wrap">
                <User className="bms-input-icon" aria-hidden="true" />
                <input
                  id="login-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={form.username}
                  onChange={handleChange}
                  placeholder="Enter your username"
                  className="bms-input bms-input--with-icon"
                />
              </div>
              {renderFieldError('username')}
            </div>

            <div>
              <label htmlFor="login-password" className="bms-label">
                Password
              </label>
              <div className="bms-input-wrap">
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
              {renderFieldError('password')}
            </div>

            <button type="submit" disabled={isSubmitting} className="bms-btn bms-btn--primary w-full">
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-[13px] text-[#6E6E82]">
            New to BookMySeat?{' '}
            <button type="button" onClick={onSwitchToRegister} className="bms-link-btn">
              Create an account
            </button>
          </p>
        </div>
      </div>
    </section>
  );
}
