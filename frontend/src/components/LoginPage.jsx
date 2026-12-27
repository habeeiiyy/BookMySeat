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
    return <p className="mt-1 text-[12px] font-medium text-[#B94646]">{text}</p>;
  };

  return (
    <section className="py-12 sm:py-16">
      <div className="mx-auto max-w-[440px] px-4 sm:px-6">
        <div className="rounded-[12px] border border-[#E6E8F0] bg-[#FFFFFF] p-6 sm:p-8">
          <h1 className="text-[24px] leading-[32px] font-bold tracking-[-0.4px] text-[#202033]">
            Welcome back
          </h1>
          <p className="mt-1 text-[14px] leading-[20px] text-[#6E6E82]">
            Sign in to your BookMySeat account.
          </p>

          {successMessage && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-[8px] bg-[#E8F8F0] px-3.5 py-2.5 text-[13px] font-medium text-[#117F53]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-[8px] bg-[#EFEDFE] px-3.5 py-2.5 text-[13px] font-medium text-[#655CD0]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{infoMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-[8px] bg-[#FCECEC] px-3.5 py-2.5 text-[13px] font-medium text-[#B94646]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-username"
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
                  id="login-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={form.username}
                  onChange={handleChange}
                  placeholder="Enter your username"
                  className="w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] py-2 pl-9 pr-3 text-[14px] text-[#202033] placeholder:text-[#6E6E82] focus:border-[#655CD0] focus:outline-none"
                />
              </div>
              {renderFieldError('username')}
            </div>

            <div>
              <label
                htmlFor="login-password"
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
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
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

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 w-full rounded-[8px] bg-[#655CD0] px-4 py-2.5 text-[14px] font-semibold text-[#FFFFFF] transition-colors duration-120 hover:bg-[#554BC2] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-[13px] text-[#6E6E82]">
            New to BookMySeat?{' '}
            <button
              type="button"
              onClick={onSwitchToRegister}
              className="font-semibold text-[#655CD0] hover:text-[#554BC2] cursor-pointer"
            >
              Create an account
            </button>
          </p>
        </div>
      </div>
    </section>
  );
}
