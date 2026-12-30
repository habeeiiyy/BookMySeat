import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import HeroSearch from './components/HeroSearch';
import CategorySection from './components/CategorySection';
import BusinessGrid from './components/BusinessGrid';
import ExplorePage from './components/ExplorePage';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import ProfilePage from './components/ProfilePage';
import EditProfilePage from './components/EditProfilePage';
import ChangePasswordPage from './components/ChangePasswordPage';
import VerifyEmailPage from './components/VerifyEmailPage';
import ForgotPasswordPage from './components/ForgotPasswordPage';
import ResetPasswordPage from './components/ResetPasswordPage';
import BusinessRegisterPage from './components/BusinessRegisterPage';
import OwnerDashboardPage from './components/OwnerDashboardPage';
import AdminConsolePage from './components/AdminConsolePage';
import ProtectedRoute from './components/ProtectedRoute';
import { fetchMyBusinessStatus, fetchPublicBusinesses } from './api/businesses';
import {
  clearTokens,
  fetchCurrentUser,
  getAccessToken,
  logoutUser,
  setTokens,
} from './api/auth';

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [currentUser, setCurrentUser] = useState(null);
  const [businessStatus, setBusinessStatus] = useState({ state: 'none', business: null });
  const [isAuthChecking, setIsAuthChecking] = useState(() => Boolean(getAccessToken()));
  const [loginSuccessMessage, setLoginSuccessMessage] = useState('');

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [city, setCity] = useState('');
  const [businesses, setBusinesses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [notice, setNotice] = useState('');
  const noticeTimerRef = useRef(null);
  const locationRef = useRef(location);

  useEffect(() => {
    locationRef.current = location;
  }, [location]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const loadBusinessStatus = async (token) => {
    try {
      const statusData = await fetchMyBusinessStatus(token);
      setBusinessStatus(statusData);
    } catch {
      setBusinessStatus({ state: 'none', business: null });
    }
  };

  // Restore authenticated user session if an access token is already stored
  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setIsAuthChecking(false);
      return;
    }

    let active = true;
    fetchCurrentUser(token)
      .then((user) => {
        if (!active) return;
        setCurrentUser(user);
        setIsAuthChecking(false);
        loadBusinessStatus(getAccessToken());
      })
      .catch(() => {
        if (!active) return;
        clearTokens();
        setCurrentUser(null);
        setBusinessStatus({ state: 'none', business: null });
        setIsAuthChecking(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    setIsLoading(true);
    setApiError(null);

    fetchPublicBusinesses({
      query,
      category,
      city,
      signal: controller.signal,
    })
      .then((results) => {
        if (controller.signal.aborted) return;
        setBusinesses(results);
        setIsLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted || err.name === 'AbortError') return;
        setBusinesses([]);
        setApiError(err.message || 'Unable to load businesses.');
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [query, category, city, retryCount]);

  const hasActiveFilters = query.trim() !== '' || category !== 'all' || city.trim() !== '';

  const showNotice = (message) => {
    setNotice(message);
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = setTimeout(() => {
      setNotice('');
    }, 3200);
  };

  const scrollToSection = (sectionId) => {
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 0);
      return;
    }

    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleClearFilters = () => {
    setQuery('');
    setCategory('all');
    setCity('');
    scrollToSection('explore');
  };

  const handleRetry = () => {
    setRetryCount((count) => count + 1);
  };

  const intendedDestination = location.state?.from
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/';

  const handleLoginSuccess = async ({ access, refresh, user }) => {
    setTokens(access, refresh);

    let resolvedUser = user || null;
    try {
      const profile = await fetchCurrentUser(access);
      resolvedUser = profile;
      setCurrentUser(profile);
    } catch {
      setCurrentUser(resolvedUser);
    }

    setLoginSuccessMessage('');
    await loadBusinessStatus(access);
    const target =
      resolvedUser?.role === 'admin' && intendedDestination === '/'
        ? '/admin/users'
        : intendedDestination;
    navigate(target, { replace: true });
    showNotice('Signed in successfully.');
  };

  const handleRegisterSuccess = () => {
    setLoginSuccessMessage('Account created successfully. Please sign in.');
    navigate('/login');
  };

  const handleAuthExpired = useCallback(() => {
    clearTokens();
    setCurrentUser(null);
    setBusinessStatus({ state: 'none', business: null });
    navigate('/login', {
      state: {
        from: locationRef.current,
        message: 'Your session has expired. Please sign in again.',
      },
      replace: true,
    });
  }, [navigate]);

  const handleLogout = async () => {
    await logoutUser();
    setCurrentUser(null);
    setBusinessStatus({ state: 'none', business: null });
    navigate('/');
    showNotice('You have been logged out.');
  };

  const homepageElement = (
    <>
      <HeroSearch
        currentUser={currentUser}
        query={query}
        onQueryChange={setQuery}
        onSearchSubmit={() => scrollToSection('explore')}
      />

      <CategorySection
        activeCategory={category}
        onSelectCategory={(selected) => {
          setCategory(selected);
          if (selected !== 'all') {
            scrollToSection('explore');
          }
        }}
      />

      <BusinessGrid
        businesses={businesses}
        isLoading={isLoading}
        apiError={apiError}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={handleClearFilters}
        onRetry={handleRetry}
      />
    </>
  );

  const isAdminUser = currentUser?.role === 'admin';

  return (
    <div className="min-h-screen flex flex-col bg-app-bg text-text-main">
      {!isAdminUser && (
        <Navbar
          currentUser={currentUser}
          businessStatus={businessStatus}
          onExploreClick={() => scrollToSection('explore')}
          onLogoutClick={handleLogout}
        />
      )}

      <main className={`flex-1 ${currentUser && !isAdminUser ? 'pb-20 md:pb-0' : ''}`}>
        <Routes>
          <Route
            path="/"
            element={
              isAdminUser ? <Navigate to="/admin/users" replace /> : homepageElement
            }
          />
          <Route
            path="/explore"
            element={
              <ExplorePage
                query={query}
                onQueryChange={setQuery}
                businesses={businesses}
                isLoading={isLoading}
                apiError={apiError}
                hasActiveFilters={hasActiveFilters}
                onClearFilters={handleClearFilters}
                onRetry={handleRetry}
              />
            }
          />
          <Route
            path="/login"
            element={
              currentUser ? (
                <Navigate to={intendedDestination} replace />
              ) : (
                <LoginPage
                  successMessage={loginSuccessMessage}
                  infoMessage={location.state?.message || ''}
                  onSuccess={handleLoginSuccess}
                />
              )
            }
          />
          <Route
            path="/register"
            element={
              currentUser ? (
                <Navigate to="/" replace />
              ) : (
                <RegisterPage
                  onSuccess={handleRegisterSuccess}
                  onGoogleSuccess={handleLoginSuccess}
                />
              )
            }
          />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route
            path="/verify-email"
            element={
              <VerifyEmailPage
                currentUser={currentUser}
                onEmailUpdated={(updatedUser) => setCurrentUser(updatedUser)}
              />
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute user={currentUser} isAuthChecking={isAuthChecking}>
                <ProfilePage user={currentUser} onLogout={handleLogout} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile/edit"
            element={
              <ProtectedRoute user={currentUser} isAuthChecking={isAuthChecking}>
                <EditProfilePage
                  user={currentUser}
                  accessToken={getAccessToken()}
                  onProfileUpdated={(updatedUser) => setCurrentUser(updatedUser)}
                  onAuthExpired={handleAuthExpired}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile/change-password"
            element={
              <ProtectedRoute user={currentUser} isAuthChecking={isAuthChecking}>
                <ChangePasswordPage
                  accessToken={getAccessToken()}
                  onAuthExpired={handleAuthExpired}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/businesses/register"
            element={
              <ProtectedRoute
                user={currentUser}
                isAuthChecking={isAuthChecking}
                requiredRole="customer"
                message="Please sign in with a customer account to register your business."
              >
                <BusinessRegisterPage
                  accessToken={getAccessToken()}
                  existingDraft={
                    businessStatus?.state === 'draft' ? businessStatus.business : null
                  }
                  onBusinessUpdated={() => loadBusinessStatus(getAccessToken())}
                  onAuthExpired={handleAuthExpired}
                  onBackHome={() => navigate('/')}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner/dashboard"
            element={
              <ProtectedRoute user={currentUser} isAuthChecking={isAuthChecking}>
                <OwnerDashboardPage
                  accessToken={getAccessToken()}
                  onAuthExpired={handleAuthExpired}
                />
              </ProtectedRoute>
            }
          />
          <Route path="/admin" element={<Navigate to="/admin/users" replace />} />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute
                user={currentUser}
                isAuthChecking={isAuthChecking}
                requiredRole="admin"
              >
                <AdminConsolePage
                  currentUser={currentUser}
                  customerOverviewElement={homepageElement}
                  onLogoutClick={handleLogout}
                  onAuthExpired={handleAuthExpired}
                />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-[8px] border border-surface-border bg-primary-dark px-4 py-3 text-[13px] font-medium text-white shadow-[0_4px_12px_rgba(32,32,51,0.16)]"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
