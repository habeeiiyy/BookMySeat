import { Navigate, useLocation } from 'react-router-dom';

/**
 * Route guard that requires an authenticated user.
 * Preserves the intended destination in router state so login can redirect back.
 */
export default function ProtectedRoute({
  user,
  isAuthChecking,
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

  return children;
}
