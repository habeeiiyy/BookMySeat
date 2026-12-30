import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
} from 'lucide-react';
import { confirmPasswordResetOTP, sendPasswordResetOTP } from '../api/auth';
import FieldError from './FieldError';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState('email'); // 'email' | 'otp' | 'done'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSendOTP = async (e) => {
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
    setFieldErrors({});

    try {
      const res = await sendPasswordResetOTP(cleaned);
      setStep('otp');
      setCooldown(60);
      setSuccessMessage(
        res.detail || 'If an account with that email exists, a password reset OTP has been sent.'
      );
    } catch (err) {
      const fieldErr = err.fieldErrors?.email;
      setErrorMessage(
        (Array.isArray(fieldErr) ? fieldErr[0] : fieldErr) ||
          err.message ||
          'Unable to send password reset OTP.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const errors = {};
    if (!otp.trim()) errors.otp = ['Please enter the 6-digit OTP.'];
    if (!newPassword) errors.new_password = ['New password is required.'];
    if (!confirmNewPassword) {
      errors.confirm_new_password = ['Please confirm your new password.'];
    } else if (newPassword && newPassword !== confirmNewPassword) {
      errors.confirm_new_password = ['New passwords do not match.'];
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');
    setFieldErrors({});

    try {
      const res = await confirmPasswordResetOTP({
        email: email.trim(),
        otp: otp.trim(),
        new_password: newPassword,
        confirm_new_password: confirmNewPassword,
      });
      setStep('done');
      setSuccessMessage(
        res.detail || 'Password has been reset successfully. You can now sign in.'
      );
    } catch (err) {
      const errs = err.fieldErrors || {};
      setFieldErrors(errs);
      if (Object.keys(errs).length === 0) {
        setErrorMessage(err.message || 'Unable to reset password.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOTP = async () => {
    if (isSubmitting || cooldown > 0) return;
    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const res = await sendPasswordResetOTP(email.trim());
      setCooldown(60);
      setSuccessMessage(res.detail || 'A new OTP has been sent.');
    } catch (err) {
      setErrorMessage(err.message || 'Unable to resend OTP.');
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
            {step === 'email'
              ? 'Enter your registered email address and we will send you a 6-digit OTP.'
              : step === 'otp'
                ? `Enter the OTP sent to ${email.trim()} and choose a new password.`
                : 'Your password has been updated.'}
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

          {step === 'email' && (
            <form onSubmit={handleSendOTP} className="mt-6 space-y-4" noValidate>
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
                {isSubmitting ? 'Sending OTP...' : 'Send Reset OTP'}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleConfirmReset} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="reset-otp" className="bms-label">
                  6-Digit OTP
                </label>
                <div className="bms-input-wrap">
                  <KeyRound className="bms-input-icon" aria-hidden="true" />
                  <input
                    id="reset-otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value.replace(/\D/g, ''));
                      setFieldErrors((prev) => ({ ...prev, otp: undefined }));
                    }}
                    placeholder="Enter 6-digit OTP"
                    className="bms-input bms-input--with-icon tabular-nums tracking-[0.2em]"
                  />
                </div>
                <FieldError messages={fieldErrors.otp} />
              </div>

              <div>
                <label htmlFor="forgot-new-password" className="bms-label">
                  New Password
                </label>
                <div className="bms-input-wrap">
                  <Lock className="bms-input-icon" aria-hidden="true" />
                  <input
                    id="forgot-new-password"
                    name="new_password"
                    type={showNew ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, new_password: undefined }));
                    }}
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
                <FieldError messages={fieldErrors.new_password} />
              </div>

              <div>
                <label htmlFor="forgot-confirm-password" className="bms-label">
                  Confirm New Password
                </label>
                <div className="bms-input-wrap">
                  <Lock className="bms-input-icon" aria-hidden="true" />
                  <input
                    id="forgot-confirm-password"
                    name="confirm_new_password"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmNewPassword}
                    onChange={(e) => {
                      setConfirmNewPassword(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, confirm_new_password: undefined }));
                    }}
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
                <FieldError messages={fieldErrors.confirm_new_password} />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="bms-btn bms-btn--primary w-full"
              >
                {isSubmitting ? 'Resetting...' : 'Reset Password'}
              </button>

              <div className="flex items-center justify-between gap-2 pt-1 text-[13px]">
                <button
                  type="button"
                  onClick={() => {
                    setStep('email');
                    setErrorMessage('');
                    setSuccessMessage('');
                    setFieldErrors({});
                  }}
                  className="bms-link-btn"
                >
                  Change email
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

          {step === 'done' && (
            <div className="mt-6">
              <Link to="/login" className="bms-btn bms-btn--primary w-full">
                Return to Sign In
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
