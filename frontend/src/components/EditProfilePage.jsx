import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Mail,
  MapPin,
  Trash2,
  User,
} from 'lucide-react';
import { requestEmailChange, updateCurrentUser } from '../api/auth';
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

  const [newEmail, setNewEmail] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSuccess, setEmailSuccess] = useState('');
  const [emailError, setEmailError] = useState('');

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
      const res = await requestEmailChange(cleaned, accessToken);
      setEmailSuccess(res.detail || 'Verification link sent to your new email address.');
      setNewEmail('');
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      const fieldMsg = err.fieldErrors?.new_email;
      setEmailError(
        (Array.isArray(fieldMsg) ? fieldMsg[0] : fieldMsg) ||
          err.message ||
          'Unable to send verification link.'
      );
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
              <label htmlFor="edit-address" className="bms-label">
                Address
              </label>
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
            email will only update after you open the verification link sent to the new address.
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
                {isSendingEmail ? 'Sending...' : 'Send Verification Link'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
