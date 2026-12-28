import { Link } from 'react-router-dom';
import { ArrowLeft, LogOut, Mail, Shield, User } from 'lucide-react';

export default function ProfilePage({ user, onLogout }) {
  const fullName =
    [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username;

  return (
    <section className="py-10 sm:py-14">
      <div className="mx-auto max-w-[680px] px-4 sm:px-6">
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-text-secondary hover:text-brand-purple transition-colors duration-120"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Home</span>
        </Link>

        <div className="bms-card">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <span className="bms-status-icon bms-status-icon--purple">
                <User size={22} strokeWidth={2} aria-hidden="true" />
              </span>
              <div>
                <h1 className="bms-page-title">{fullName}</h1>
                <p className="bms-page-subtitle">@{user.username}</p>
              </div>
            </div>

            <span className="bms-badge bms-badge--purple self-start sm:self-auto capitalize">
              {user.role.replace('_', ' ')}
            </span>
          </div>

          <dl className="mt-6 divide-y divide-surface-border rounded-[8px] border border-surface-border bg-app-bg px-4">
            <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="flex items-center gap-2 text-[13px] font-semibold text-text-secondary">
                <User size={15} aria-hidden="true" />
                <span>Full Name</span>
              </dt>
              <dd className="text-[14px] font-medium text-text-main">{fullName}</dd>
            </div>

            <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="flex items-center gap-2 text-[13px] font-semibold text-text-secondary">
                <Mail size={15} aria-hidden="true" />
                <span>Email</span>
              </dt>
              <dd className="text-[14px] font-medium text-text-main">{user.email}</dd>
            </div>

            <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="flex items-center gap-2 text-[13px] font-semibold text-text-secondary">
                <Shield size={15} aria-hidden="true" />
                <span>Account Role</span>
              </dt>
              <dd className="text-[14px] font-medium text-text-main capitalize">
                {user.role.replace('_', ' ')}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <Link to="/" className="bms-btn bms-btn--secondary">
              Explore Businesses
            </Link>
            <button type="button" onClick={onLogout} className="bms-btn bms-btn--danger-outline">
              <LogOut size={16} aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
