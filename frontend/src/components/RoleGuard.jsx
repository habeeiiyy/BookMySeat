import { Lock, ShieldAlert } from 'lucide-react';

/**
 * Reusable frontend role access guard for upcoming role-restricted pages.
 * Note: Frontend checks only control UI visibility; backend DRF permissions
 * enforce the actual security boundary.
 */
export default function RoleGuard({
  user,
  requiredRole,
  allowedRoles,
  onLoginClick,
  onBackHome,
  children,
}) {
  const roles = allowedRoles || (requiredRole ? [requiredRole] : []);

  if (!user) {
    return (
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-[440px] px-4 sm:px-6">
          <div role="alert" className="bms-status-card">
            <span className="bms-status-icon bms-status-icon--purple">
              <Lock size={22} strokeWidth={2} aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-[18px] leading-[24px] font-bold text-text-main">
              Sign in required
            </h1>
            <p className="bms-page-subtitle">Please sign in to access this page.</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {onLoginClick && (
                <button type="button" onClick={onLoginClick} className="bms-btn bms-btn--primary">
                  Sign In
                </button>
              )}
              {onBackHome && (
                <button type="button" onClick={onBackHome} className="bms-btn bms-btn--secondary">
                  Back to Home
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (roles.length > 0 && !roles.includes(user.role)) {
    return (
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-[440px] px-4 sm:px-6">
          <div role="alert" className="bms-status-card">
            <span className="bms-status-icon bms-status-icon--error">
              <ShieldAlert size={22} strokeWidth={2} aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-[18px] leading-[24px] font-bold text-text-main">
              Access denied
            </h1>
            <p className="bms-page-subtitle">
              You do not have permission to view this page.
            </p>
            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="bms-btn bms-btn--secondary mt-5"
              >
                Back to Home
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  return children;
}
