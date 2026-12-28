import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound, LogOut, Pencil } from 'lucide-react';

export default function ProfilePage({ user, onLogout }) {
  const location = useLocation();
  const successMessage = location.state?.successMessage || '';

  const fullName =
    [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username;

  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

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

        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-dark text-[18px] font-bold text-white">
            {initials || 'U'}
          </div>
          <h1 className="mt-3 text-[20px] leading-[28px] font-bold text-text-main">
            {fullName}
          </h1>
          <p className="text-[13px] text-text-secondary">{user.email || 'No email set'}</p>
        </div>

        <div className="bms-card">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] leading-[22px] font-bold text-text-main">
              Account Details
            </h2>
            <Link
              to="/profile/edit"
              className="bms-btn bms-btn--secondary py-1.5 px-3 text-[13px]"
            >
              <Pencil size={14} aria-hidden="true" />
              <span>Edit Profile</span>
            </Link>
          </div>

          {successMessage && (
            <div role="status" className="bms-alert bms-alert--success">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}

          <dl className="mt-4 divide-y divide-surface-border rounded-[8px] border border-surface-border bg-app-bg px-4">
            <div className="flex flex-col gap-0.5 py-3">
              <dt className="text-[12px] font-semibold text-text-secondary">First Name</dt>
              <dd className="text-[14px] font-medium text-text-main">
                {user.first_name || 'Not set'}
              </dd>
            </div>

            <div className="flex flex-col gap-0.5 py-3">
              <dt className="text-[12px] font-semibold text-text-secondary">Last Name</dt>
              <dd className="text-[14px] font-medium text-text-main">
                {user.last_name || 'Not set'}
              </dd>
            </div>

            <div className="flex flex-col gap-0.5 py-3">
              <dt className="text-[12px] font-semibold text-text-secondary">Username</dt>
              <dd className="text-[14px] font-medium text-text-main">@{user.username}</dd>
            </div>

            <div className="flex flex-col gap-0.5 py-3">
              <dt className="text-[12px] font-semibold text-text-secondary">Email</dt>
              <dd className="text-[14px] font-medium text-text-main">
                {user.email || 'Not set'}
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-col gap-2.5">
            <Link to="/profile/change-password" className="bms-btn bms-btn--secondary w-full">
              <KeyRound size={16} aria-hidden="true" />
              <span>Change Password</span>
            </Link>

            <button
              type="button"
              onClick={onLogout}
              className="bms-btn bms-btn--danger-outline w-full"
            >
              <LogOut size={16} aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
