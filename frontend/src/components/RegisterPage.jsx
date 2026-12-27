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
      <div className="mt-1 space-y-0.5">
        {list.map((msg, idx) => (
          <p key={idx} className="text-[12px] font-medium text-[#B94646]">
            {msg}
          </p>
        ))}
      </div>
    );
  };

  return (
    <section className="py-12 sm:py-16">
      <div className="mx-auto max-w-[480px] px-4 sm:px-6">
        <div className="rounded-[12px] border border-[#E6E8F0] bg-[#FFFFFF] p-6 sm:p-8">
          <h1 className="text-[24px] leading-[32px] font-bold tracking-[-0.4px] text-[#202033]">
            Create your BookMySeat account
          </h1>
          <p className="mt-1 text-[14px] leading-[20px] text-[#6E6E82]">
            Register as a customer to discover and book local services.
          </p>

          {generalError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-[8px] bg-[#FCECEC] px-3.5 py-2.5 text-[13px] font-medium text-[#B94646]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{generalError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="reg-username"
                className="block text-[12px] leading-[16px] font-semibold tracking-[0.1px] text-[#202033]"
              >
                Username
              </label>
              <div className="relative mt-1.5 flex items-center">
                <User
                  className="pointer-events-none absolute left-3 h-4 w-4 text-[#6E6E82]"
                  aria-hidden="true"
                />
                <input
                  id="reg-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={form.username}
                  onChange={handleChange}
                  placeholder="Choose a username"
                  className="w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] py-2 pl-9 pr-3 text-[14px] text-[#202033] placeholder:text-[#6E6E82] focus:border-[#655CD0] focus:outline-none"
                />
              </div>
              {renderFieldError('username')}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-first-name"
                  className="block text-[12px] leading-[16px] font-semibold tracking-[0.1px] text-[#202033]"
                >
                  First Name
                </label>
                <input
                  id="reg-first-name"
                  name="first_name"
                  type="text"
                  autoComplete="given-name"
                  value={form.first_name}
                  onChange={handleChange}
                  placeholder="First name"
                  className="mt-1.5 w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] px-3 py-2 text-[14px] text-[#202033] placeholder:text-[#6E6E82] focus:border-[#655CD0] focus:outline-none"
                />
                {renderFieldError('first_name')}
              </div>

              <div>
                <label
                  htmlFor="reg-last-name"
                  className="block text-[12px] leading-[16px] font-semibold tracking-[0.1px] text-[#202033]"
                >
                  Last Name
                </label>
                <input
                  id="reg-last-name"
                  name="last_name"
                  type="text"
                  autoComplete="family-name"
                  value={form.last_name}
                  onChange={handleChange}
                  placeholder="Last name"
                  className="mt-1.5 w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] px-3 py-2 text-[14px] text-[#202033] placeholder:text-[#6E6E82] focus:border-[#655CD0] focus:outline-none"
                />
                {renderFieldError('last_name')}
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-[12px] leading-[16px] font-semibold tracking-[0.1px] text-[#202033]"
              >
                Email
              </label>
              <div className="relative mt-1.5 flex items-center">
                <Mail
                  className="pointer-events-none absolute left-3 h-4 w-4 text-[#6E6E82]"
                  aria-hidden="true"
                />
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] py-2 pl-9 pr-3 text-[14px] text-[#202033] placeholder:text-[#6E6E82] focus:border-[#655CD0] focus:outline-none"
                />
              </div>
              {renderFieldError('email')}
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-[12px] leading-[16px] font-semibold tracking-[0.1px] text-[#202033]"
              >
                Password
              </label>
              <div className="relative mt-1.5 flex items-center">
                <Lock
                  className="pointer-events-none absolute left-3 h-4 w-4 text-[#6E6E82]"
                  aria-hidden="true"
                />
                <input
                  id="reg-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Create a strong password"
                  className="w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] py-2 pl-9 pr-10 text-[14px] text-[#202033] placeholder:text-[#6E6E82] focus:border-[#655CD0] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 p-1 text-[#6E6E82] hover:text-[#202033] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {renderFieldError('password')}
            </div>

            <div>
              <label
                htmlFor="reg-confirm-password"
                className="block text-[12px] leading-[16px] font-semibold tracking-[0.1px] text-[#202033]"
              >
                Confirm Password
              </label>
              <div className="relative mt-1.5 flex items-center">
                <Lock
                  className="pointer-events-none absolute left-3 h-4 w-4 text-[#6E6E82]"
                  aria-hidden="true"
                />
                <input
                  id="reg-confirm-password"
                  name="confirm_password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.confirm_password}
                  onChange={handleChange}
                  placeholder="Confirm your password"
                  className="w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] py-2 pl-9 pr-10 text-[14px] text-[#202033] placeholder:text-[#6E6E82] focus:border-[#655CD0] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-2.5 p-1 text-[#6E6E82] hover:text-[#202033] cursor-pointer"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {renderFieldError('confirm_password')}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 w-full rounded-[8px] bg-[#655CD0] px-4 py-2.5 text-[14px] font-semibold text-[#FFFFFF] transition-colors duration-120 hover:bg-[#554BC2] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-[13px] text-[#6E6E82]">
            Already have an account?{' '}
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="font-semibold text-[#655CD0] hover:text-[#554BC2] cursor-pointer"
            >
              Sign in
            </button>
          </p>
        </div>
      </div>
    </section>
  );
}
