import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Camera, Mail, MapPin, User } from 'lucide-react';
import { updateCurrentUser } from '../api/auth';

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
  const [isSaving, setIsSaving] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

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
                </div>
              </div>
              {renderFieldError('profile_image')}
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
              {renderFieldError('full_name')}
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
              {renderFieldError('address')}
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
      </div>
    </section>
  );
}
