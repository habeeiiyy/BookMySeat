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
          <div
            role="alert"
            className="flex flex-col items-center rounded-[12px] border border-[#E6E8F0] bg-[#FFFFFF] p-6 text-center sm:p-8"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EFEDFE] text-[#655CD0]">
              <Lock className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-[18px] leading-[24px] font-bold text-[#202033]">
              Sign in required
            </h1>
            <p className="mt-1.5 text-[14px] leading-[20px] text-[#6E6E82]">
              Please sign in to access this page.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {onLoginClick && (
                <button
                  type="button"
                  onClick={onLoginClick}
                  className="rounded-[8px] bg-[#655CD0] px-4 py-2 text-[14px] font-semibold text-[#FFFFFF] transition-colors duration-120 hover:bg-[#554BC2] cursor-pointer"
                >
                  Sign In
                </button>
              )}
              {onBackHome && (
                <button
                  type="button"
                  onClick={onBackHome}
                  className="rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] px-4 py-2 text-[14px] font-semibold text-[#202033] transition-colors duration-120 hover:border-[#655CD0] hover:text-[#655CD0] cursor-pointer"
                >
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
          <div
            role="alert"
            className="flex flex-col items-center rounded-[12px] border border-[#E6E8F0] bg-[#FFFFFF] p-6 text-center sm:p-8"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FCECEC] text-[#B94646]">
              <ShieldAlert className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-[18px] leading-[24px] font-bold text-[#202033]">
              Access denied
            </h1>
            <p className="mt-1.5 text-[14px] leading-[20px] text-[#6E6E82]">
              You do not have permission to view this page.
            </p>
            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="mt-5 rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] px-4 py-2 text-[14px] font-semibold text-[#202033] transition-colors duration-120 hover:border-[#655CD0] hover:text-[#655CD0] cursor-pointer"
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
