import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff, KeyRound, Lock, Mail, User } from 'lucide-react';
import { googleAuth, sendSignupOTP, verifySignupOTP } from '../api/auth';
import FieldError from './FieldError';
import GoogleSignInButton from './GoogleSignInButton';

export default function RegisterPage({ onSuccess, onGoogleSuccess }) {
  const [step, setStep] = useState('details'); // 'details' | 'otp'
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
  });
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setGeneralError('');
  };

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setGeneralError('');
    setInfoMessage('');
    setFieldErrors({});

    try {
      const res = await sendSignupOTP(form);
      setStep('otp');
      setOtp('');
      setCooldown(60);
      setInfoMessage(res.detail || 'Verification OTP sent to your email address.');
    } catch (err) {
      const errors = err.fieldErrors || {};
      setFieldErrors(errors);
      if (errors.non_field_errors) {
        setGeneralError(
          Array.isArray(errors.non_field_errors)
            ? errors.non_field_errors[0]
            : errors.non_field_errors
        );
      } else if (Object.keys(errors).length === 0 || err.status === 429) {
        setGeneralError(err.message || 'Unable to send verification OTP.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanedOtp = otp.trim();
    if (!cleanedOtp) {
      setFieldErrors({ otp: ['Please enter the 6-digit OTP.'] });
      return;
    }

    setIsSubmitting(true);
    setGeneralError('');
    setFieldErrors({});

    try {
      await verifySignupOTP({ ...form, otp: cleanedOtp });
      onSuccess();
    } catch (err) {
      const errors = err.fieldErrors || {};
      setFieldErrors(errors);
      if (Object.keys(errors).length === 0) {
        setGeneralError(err.message || 'OTP verification failed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOTP = async () => {
    if (isSubmitting || cooldown > 0) return;
    setIsSubmitting(true);
    setGeneralError('');
    setInfoMessage('');
    setFieldErrors({});

    try {
      const res = await sendSignupOTP(form);
      setCooldown(60);
      setInfoMessage(res.detail || 'A new verification OTP has been sent.');
    } catch (err) {
      setGeneralError(err.message || 'Unable to resend OTP.');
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
          <h1 className="bms-page-title">
            {step === 'otp' ? 'Verify your email' : 'Create your BookMySeat account'}
          </h1>
          <p className="bms-page-subtitle">
            {step === 'otp'
              ? `Enter the 6-digit OTP sent to ${form.email.trim()}.`
              : 'Register as a customer to discover and book local services.'}
          </p>

          {infoMessage && (
            <div role="status" className="bms-alert bms-alert--info">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{infoMessage}</span>
            </div>
          )}

          {generalError && (
            <div role="alert" className="bms-alert bms-alert--error">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{generalError}</span>
            </div>
          )}

          {step === 'details' ? (
            <>
              <form onSubmit={handleSendOTP} className="mt-6 space-y-4" noValidate>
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
                  {isSubmitting ? 'Sending OTP...' : 'Continue'}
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
            </>
          ) : (
            <form onSubmit={handleVerifyOTP} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="reg-otp" className="bms-label">
                  6-Digit Verification Code
                </label>
                <div className="bms-input-wrap">
                  <KeyRound className="bms-input-icon" aria-hidden="true" />
                  <input
                    id="reg-otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value.replace(/\D/g, ''));
                      setFieldErrors({});
                      setGeneralError('');
                    }}
                    placeholder="Enter 6-digit OTP"
                    className="bms-input bms-input--with-icon tabular-nums tracking-[0.2em]"
                  />
                </div>
                <FieldError messages={fieldErrors.otp} />
              </div>

              <button type="submit" disabled={isSubmitting} className="bms-btn bms-btn--primary w-full">
                {isSubmitting ? 'Verifying...' : 'Verify & Create Account'}
              </button>

              <div className="flex items-center justify-between gap-2 pt-1 text-[13px]">
                <button
                  type="button"
                  onClick={() => {
                    setStep('details');
                    setGeneralError('');
                    setInfoMessage('');
                    setFieldErrors({});
                  }}
                  className="bms-link-btn"
                >
                  Edit details
                </button>
                <button
                  type="button"
                  onClick={handleResendOTP}
                  disabled={isSubmitting || cooldown > 0}
                  className="bms-link-btn disabled:opacity-50"
                >
                  {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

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
