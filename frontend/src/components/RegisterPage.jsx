import { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, User, AlertCircle } from 'lucide-react';
import { registerUser } from '../api/auth';

export default function RegisterPage({ onSuccess, onSwitchToLogin }) {
  const [form, setForm] = useState({
    username: '',
    first_name: '',
    last_name: '',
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
      <div className="mx-auto max-w-[480px] px-4 sm:px-6">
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
              <label htmlFor="reg-username" className="bms-label">
                Username
              </label>
              <div className="bms-input-wrap">
                <User className="bms-input-icon" aria-hidden="true" />
                <input
                  id="reg-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={form.username}
                  onChange={handleChange}
                  placeholder="Choose a username"
                  className="bms-input bms-input--with-icon"
                />
              </div>
              {renderFieldError('username')}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-first-name" className="bms-label">
                  First Name
                </label>
                <div className="bms-input-wrap">
                  <input
                    id="reg-first-name"
                    name="first_name"
                    type="text"
                    autoComplete="given-name"
                    value={form.first_name}
                    onChange={handleChange}
                    placeholder="First name"
                    className="bms-input"
                  />
                </div>
                {renderFieldError('first_name')}
              </div>

              <div>
                <label htmlFor="reg-last-name" className="bms-label">
                  Last Name
                </label>
                <div className="bms-input-wrap">
                  <input
                    id="reg-last-name"
                    name="last_name"
                    type="text"
                    autoComplete="family-name"
                    value={form.last_name}
                    onChange={handleChange}
                    placeholder="Last name"
                    className="bms-input"
                  />
                </div>
                {renderFieldError('last_name')}
              </div>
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
              {renderFieldError('email')}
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
              {renderFieldError('password')}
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
              {renderFieldError('confirm_password')}
            </div>

            <button type="submit" disabled={isSubmitting} className="bms-btn bms-btn--primary w-full">
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-[13px] text-[#6E6E82]">
            Already have an account?{' '}
            <button type="button" onClick={onSwitchToLogin} className="bms-link-btn">
              Sign in
            </button>
          </p>
        </div>
      </div>
    </section>
  );
}
