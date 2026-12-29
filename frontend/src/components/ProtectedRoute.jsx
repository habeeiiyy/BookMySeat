import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

/**
 * Protects a route by requiring authentication and optionally a specific user role.
 * Note: Frontend route checks only manage UI access; backend DRF permissions
 * enforce the actual security boundary.
 */
export default function ProtectedRoute({
  user,
  isAuthChecking,
  requiredRole,
  message = 'Please sign in to access this page.',
  children,
}) {
  const location = useLocation();

  if (isAuthChecking) {
    return (
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-[440px] px-4 sm:px-6">
          <div className="bms-status-card">
            <p className="text-[14px] font-medium text-text-secondary">Checking session...</p>
          </div>
        </div>
      </section>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location, message }} replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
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
            <Link to="/" className="bms-btn bms-btn--secondary mt-5">
              Back to Home
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return children;
}
