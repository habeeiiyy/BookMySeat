import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Mail, User } from 'lucide-react';
import { updateCurrentUser } from '../api/auth';

export default function EditProfilePage({
  user,
  accessToken,
  onProfileUpdated,
  onAuthExpired,
}) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: user.username || '',
    first_name: user.first_name || '',
    last_name: user.last_name || '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setGeneralError('');
  };

  const validateRequired = () => {
    const errors = {};
    if (!form.username.trim()) errors.username = ['Username is required.'];
    if (!form.first_name.trim()) errors.first_name = ['First name is required.'];
    if (!form.last_name.trim()) errors.last_name = ['Last name is required.'];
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
      const updated = await updateCurrentUser(
        {
          username: form.username.trim(),
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
        },
        accessToken
      );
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
              <label htmlFor="edit-username" className="bms-label">
                Username
              </label>
              <div className="bms-input-wrap">
                <User className="bms-input-icon" aria-hidden="true" />
                <input
                  id="edit-username"
                  name="username"
                  type="text"
                  value={form.username}
                  onChange={handleChange}
                  className="bms-input bms-input--with-icon"
                />
              </div>
              {renderFieldError('username')}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="edit-first-name" className="bms-label">
                  First Name
                </label>
                <div className="bms-input-wrap">
                  <input
                    id="edit-first-name"
                    name="first_name"
                    type="text"
                    value={form.first_name}
                    onChange={handleChange}
                    className="bms-input"
                  />
                </div>
                {renderFieldError('first_name')}
              </div>

              <div>
                <label htmlFor="edit-last-name" className="bms-label">
                  Last Name
                </label>
                <div className="bms-input-wrap">
                  <input
                    id="edit-last-name"
                    name="last_name"
                    type="text"
                    value={form.last_name}
                    onChange={handleChange}
                    className="bms-input"
                  />
                </div>
                {renderFieldError('last_name')}
              </div>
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
