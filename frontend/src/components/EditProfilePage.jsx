import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  KeyRound,
  Mail,
  MapPin,
  Trash2,
  User,
} from 'lucide-react';
import {
  sendEmailChangeOTP,
  updateCurrentUser,
  verifyEmailChangeOTP,
} from '../api/auth';
import FieldError from './FieldError';

export default function EditProfilePage({
  user,
  accessToken,
  onProfileUpdated,
  onAuthExpired,
}) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: user.full_name || '',
    address: user.address || '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(user.profile_image || '');
  const [removeImage, setRemoveImage] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [emailStep, setEmailStep] = useState('email'); // 'email' | 'otp'
  const [newEmail, setNewEmail] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [emailCooldown, setEmailCooldown] = useState(0);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSuccess, setEmailSuccess] = useState('');
  const [emailError, setEmailError] = useState('');

  useEffect(() => {
    if (emailCooldown <= 0) return;
    const timer = setTimeout(() => setEmailCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [emailCooldown]);

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setGeneralError('');
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveImage(false);
    setFieldErrors((prev) => ({ ...prev, profile_image: undefined }));
    setGeneralError('');
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview('');
    setRemoveImage(true);
    setFieldErrors((prev) => ({ ...prev, profile_image: undefined }));
    setGeneralError('');
  };

  const validateRequired = () => {
    const errors = {};
    if (!form.full_name.trim()) errors.full_name = ['Full name is required.'];
    return errors;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (isSaving) return;

    const clientErrors = validateRequired();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setIsSaving(true);
    setGeneralError('');
    setFieldErrors({});

    try {
      let payload;
      if (imageFile) {
        payload = new FormData();
        payload.append('full_name', form.full_name.trim());
        payload.append('address', form.address.trim());
        payload.append('profile_image', imageFile);
      } else {
        payload = {
          full_name: form.full_name.trim(),
          address: form.address.trim(),
          ...(removeImage ? { profile_image: null } : {}),
        };
      }

      const updated = await updateCurrentUser(payload, accessToken);
      onProfileUpdated(updated);
      navigate('/profile', {
        state: { successMessage: 'Profile updated successfully.' },
        replace: true,
      });
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      const errors = err.fieldErrors || {};
      setFieldErrors(errors);
      if (Object.keys(errors).length === 0 || err.status === 0 || err.status >= 500) {
        setGeneralError(err.message || 'Unable to update profile.');
      } else if (errors.non_field_errors) {
        setGeneralError(
          Array.isArray(errors.non_field_errors)
            ? errors.non_field_errors[0]
            : errors.non_field_errors
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleEmailChangeRequest = async (e) => {
    e.preventDefault();
    if (isSendingEmail) return;

    const cleaned = newEmail.trim();
    if (!cleaned) {
      setEmailError('Please enter a new email address.');
      return;
    }

    setIsSendingEmail(true);
    setEmailError('');
    setEmailSuccess('');

    try {
      const res = await sendEmailChangeOTP(cleaned, accessToken);
      setEmailStep('otp');
      setEmailOtp('');
      setEmailCooldown(60);
      setEmailSuccess(res.detail || 'Verification OTP sent to your new email address.');
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      const fieldMsg = err.fieldErrors?.new_email;
      setEmailError(
        (Array.isArray(fieldMsg) ? fieldMsg[0] : fieldMsg) ||
          err.message ||
          'Unable to send verification OTP.'
      );
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleVerifyEmailOtp = async (e) => {
    e.preventDefault();
    if (isSendingEmail) return;

    const cleanedOtp = emailOtp.trim();
    if (!cleanedOtp) {
      setEmailError('Please enter the 6-digit OTP.');
      return;
    }

    setIsSendingEmail(true);
    setEmailError('');
    setEmailSuccess('');

    try {
      const res = await verifyEmailChangeOTP(
        { new_email: newEmail.trim(), otp: cleanedOtp },
        accessToken
      );
      onProfileUpdated({ ...user, email: res.email });
      setEmailStep('email');
      setNewEmail('');
      setEmailOtp('');
      setEmailCooldown(0);
      setEmailSuccess(res.detail || 'Email address updated successfully.');
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      const otpMsg = err.fieldErrors?.otp;
      const emailMsg = err.fieldErrors?.new_email;
      setEmailError(
        (Array.isArray(otpMsg) ? otpMsg[0] : otpMsg) ||
          (Array.isArray(emailMsg) ? emailMsg[0] : emailMsg) ||
          err.message ||
          'Email OTP verification failed.'
      );
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleResendEmailOtp = async () => {
    if (isSendingEmail || emailCooldown > 0) return;
    setIsSendingEmail(true);
    setEmailError('');
    setEmailSuccess('');

    try {
      const res = await sendEmailChangeOTP(newEmail.trim(), accessToken);
      setEmailCooldown(60);
      setEmailSuccess(res.detail || 'A new verification OTP has been sent.');
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      setEmailError(err.message || 'Unable to resend OTP.');
    } finally {
      setIsSendingEmail(false);
    }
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
          <h1 className="bms-page-title">Edit Profile</h1>
          <p className="bms-page-subtitle">Update your personal account details.</p>

          {generalError && (
            <div role="alert" className="bms-alert bms-alert--error">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{generalError}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="edit-profile-image" className="bms-label">
                Profile Image
              </label>
              <div className="mt-1 flex items-center gap-4">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Profile preview"
                    className="h-14 w-14 rounded-full border border-surface-border object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-soft-purple text-brand-purple">
                    <Camera size={20} aria-hidden="true" />
                  </div>
                )}
                <div className="flex-1">
                  <input
                    id="edit-profile-image"
                    name="profile_image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                    className="block w-full text-[13px] text-text-secondary file:mr-3 file:rounded-[8px] file:border file:border-surface-border file:bg-app-bg file:px-3 file:py-1.5 file:text-[12px] file:font-semibold file:text-text-main hover:file:bg-soft-purple"
                  />
                  <p className="mt-1 text-[12px] text-text-secondary">
                    JPG, PNG, or WEBP up to 2 MB.
                  </p>
                  {imagePreview && (
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-[8px] border border-error-text/30 bg-error-bg px-2.5 py-1 text-[12px] font-semibold text-error-text hover:bg-error-text hover:text-white transition-colors duration-120 cursor-pointer"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      <span>Delete Image</span>
                    </button>
                  )}
                </div>
              </div>
              <FieldError messages={fieldErrors.profile_image} />
            </div>

            <div>
              <label htmlFor="edit-full-name" className="bms-label">
                Full Name
              </label>
              <div className="bms-input-wrap">
                <User className="bms-input-icon" aria-hidden="true" />
                <input
                  id="edit-full-name"
                  name="full_name"
                  type="text"
                  value={form.full_name}
                  onChange={handleChange}
                  className="bms-input bms-input--with-icon"
                />
              </div>
              <FieldError messages={fieldErrors.full_name} />
            </div>

            <div>
              <label htmlFor="edit-email" className="bms-label">
                Email
              </label>
              <div className="bms-input-wrap">
                <Mail className="bms-input-icon" aria-hidden="true" />
                <input
                  id="edit-email"
                  type="email"
                  value={user.email}
                  disabled
                  className="bms-input bms-input--with-icon"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="edit-address" className="bms-label mb-0">
                  Address
                </label>
                {form.address.trim() && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, address: '' }))}
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Address
                  </button>
                )}
              </div>
              <div className="bms-input-wrap">
                <MapPin className="bms-input-icon" aria-hidden="true" />
                <input
                  id="edit-address"
                  name="address"
                  type="text"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Enter your address"
                  className="bms-input bms-input--with-icon"
                />
              </div>
              <FieldError messages={fieldErrors.address} />
            </div>

            <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-end">
              <Link to="/profile" className="bms-btn bms-btn--secondary">
                Cancel
              </Link>
              <button type="submit" disabled={isSaving} className="bms-btn bms-btn--primary">
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>

        <div className="bms-card mt-6">
          <h2 className="text-[16px] leading-[22px] font-bold text-text-main">
            Change Email Address
          </h2>
          <p className="mt-1 text-[13px] text-text-secondary">
            Current email: <span className="font-medium text-text-main">{user.email}</span>. Your
            email will only update after you verify the 6-digit OTP sent to the new address.
          </p>

          {emailSuccess && (
            <div role="status" className="bms-alert bms-alert--success">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{emailSuccess}</span>
            </div>
          )}

          {emailError && (
            <div role="alert" className="bms-alert bms-alert--error">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{emailError}</span>
            </div>
          )}

          {emailStep === 'email' ? (
            <form onSubmit={handleEmailChangeRequest} className="mt-4 space-y-4" noValidate>
              <div>
                <label htmlFor="edit-new-email" className="bms-label">
                  New Email Address
                </label>
                <div className="bms-input-wrap">
                  <Mail className="bms-input-icon" aria-hidden="true" />
                  <input
                    id="edit-new-email"
                    name="new_email"
                    type="email"
                    value={newEmail}
                    onChange={(e) => {
                      setNewEmail(e.target.value);
                      setEmailError('');
                      setEmailSuccess('');
                    }}
                    placeholder="Enter new email address"
                    className="bms-input bms-input--with-icon"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSendingEmail}
                  className="bms-btn bms-btn--secondary"
                >
                  {isSendingEmail ? 'Sending OTP...' : 'Send OTP'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyEmailOtp} className="mt-4 space-y-4" noValidate>
              <div>
                <label htmlFor="edit-email-otp" className="bms-label">
                  6-Digit OTP sent to {newEmail.trim()}
                </label>
                <div className="bms-input-wrap">
                  <KeyRound className="bms-input-icon" aria-hidden="true" />
                  <input
                    id="edit-email-otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={emailOtp}
                    onChange={(e) => {
                      setEmailOtp(e.target.value.replace(/\D/g, ''));
                      setEmailError('');
                    }}
                    placeholder="Enter 6-digit OTP"
                    className="bms-input bms-input--with-icon tabular-nums tracking-[0.2em]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-[13px]">
                  <button
                    type="button"
                    onClick={() => {
                      setEmailStep('email');
                      setEmailError('');
                      setEmailSuccess('');
                    }}
                    className="bms-link-btn"
                  >
                    Change email
                  </button>
                  <button
                    type="button"
                    onClick={handleResendEmailOtp}
                    disabled={isSendingEmail || emailCooldown > 0}
                    className="bms-link-btn disabled:opacity-50"
                  >
                    {emailCooldown > 0 ? `Resend in ${emailCooldown}s` : 'Resend OTP'}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSendingEmail}
                  className="bms-btn bms-btn--primary"
                >
                  {isSendingEmail ? 'Verifying...' : 'Verify & Update Email'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
