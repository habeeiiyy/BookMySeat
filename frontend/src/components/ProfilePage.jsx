import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, LogOut, Mail, Pencil, User } from 'lucide-react';
import { updateCurrentUser } from '../api/auth';

export default function ProfilePage({
  user,
  accessToken,
  onProfileUpdated,
  onAuthExpired,
  onLogout,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    username: user.username || '',
    first_name: user.first_name || '',
    last_name: user.last_name || '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [generalError, setGeneralError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const fullName =
    [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username;

  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const startEditing = () => {
    setForm({
      username: user.username || '',
      first_name: user.first_name || '',
      last_name: user.last_name || '',
    });
    setFieldErrors({});
    setGeneralError('');
    setSuccessMessage('');
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setFieldErrors({});
    setGeneralError('');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setGeneralError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setGeneralError('');
    setFieldErrors({});
    setSuccessMessage('');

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
      setIsEditing(false);
      setSuccessMessage('Profile updated successfully.');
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
          to="/"
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-text-secondary hover:text-brand-purple transition-colors duration-120"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Home</span>
        </Link>

        {/* Centered Profile Header matching Figma */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-dark text-[18px] font-bold text-white">
            {initials || 'U'}
          </div>
          <h1 className="mt-3 text-[20px] leading-[28px] font-bold text-text-main">
            {fullName}
          </h1>
          <p className="text-[13px] text-text-secondary">{user.email}</p>
        </div>

        <div className="bms-card">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] leading-[22px] font-bold text-text-main">
              Account Details
            </h2>
            {!isEditing && (
              <button
                type="button"
                onClick={startEditing}
                className="bms-btn bms-btn--secondary py-1.5 px-3 text-[13px]"
              >
                <Pencil size={14} aria-hidden="true" />
                <span>Edit Profile</span>
              </button>
            )}
          </div>

          {successMessage && (
            <div role="status" className="bms-alert bms-alert--success">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}

          {generalError && (
            <div role="alert" className="bms-alert bms-alert--error">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{generalError}</span>
            </div>
          )}

          {isEditing ? (
            <form onSubmit={handleSave} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="profile-username" className="bms-label">
                  Username
                </label>
                <div className="bms-input-wrap">
                  <User className="bms-input-icon" aria-hidden="true" />
                  <input
                    id="profile-username"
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
                  <label htmlFor="profile-first-name" className="bms-label">
                    First Name
                  </label>
                  <div className="bms-input-wrap">
                    <input
                      id="profile-first-name"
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
                  <label htmlFor="profile-last-name" className="bms-label">
                    Last Name
                  </label>
                  <div className="bms-input-wrap">
                    <input
                      id="profile-last-name"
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
                <label htmlFor="profile-email" className="bms-label">
                  Email
                </label>
                <div className="bms-input-wrap">
                  <Mail className="bms-input-icon" aria-hidden="true" />
                  <input
                    id="profile-email"
                    type="email"
                    value={user.email}
                    disabled
                    className="bms-input bms-input--with-icon"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-2">
                <button type="submit" disabled={isSaving} className="bms-btn bms-btn--primary w-full">
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={isSaving}
                  className="bms-btn bms-btn--secondary w-full"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <dl className="mt-4 divide-y divide-surface-border rounded-[8px] border border-surface-border bg-app-bg px-4">
                <div className="flex flex-col gap-0.5 py-3">
                  <dt className="text-[12px] font-semibold text-text-secondary">Full Name</dt>
                  <dd className="text-[14px] font-medium text-text-main">{fullName}</dd>
                </div>

                <div className="flex flex-col gap-0.5 py-3">
                  <dt className="text-[12px] font-semibold text-text-secondary">Username</dt>
                  <dd className="text-[14px] font-medium text-text-main">@{user.username}</dd>
                </div>

                <div className="flex flex-col gap-0.5 py-3">
                  <dt className="text-[12px] font-semibold text-text-secondary">Email</dt>
                  <dd className="text-[14px] font-medium text-text-main">{user.email}</dd>
                </div>
              </dl>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={onLogout}
                  className="bms-btn bms-btn--danger-outline w-full"
                >
                  <LogOut size={16} aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
