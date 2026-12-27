import { useEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import HeroSearch from './components/HeroSearch';
import CategorySection from './components/CategorySection';
import BusinessGrid from './components/BusinessGrid';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import BusinessRegisterPage from './components/BusinessRegisterPage';
import RoleGuard from './components/RoleGuard';
import Footer from './components/Footer';
import { fetchPublicBusinesses } from './api/businesses';
import { fetchCurrentUser } from './api/auth';

const ACCESS_TOKEN_KEY = 'bms_access_token';
const REFRESH_TOKEN_KEY = 'bms_refresh_token';

export default function App() {
  const [view, setView] = useState('home');
  const [currentUser, setCurrentUser] = useState(null);
  const [loginSuccessMessage, setLoginSuccessMessage] = useState('');
  const [loginInfoMessage, setLoginInfoMessage] = useState('');

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [city, setCity] = useState('');
  const [businesses, setBusinesses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [notice, setNotice] = useState('');
  const noticeTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  // Restore authenticated user session if an access token is already stored
  useEffect(() => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!token) return;

    let active = true;
    fetchCurrentUser(token)
      .then((user) => {
        if (active) setCurrentUser(user);
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem(ACCESS_TOKEN_KEY);
        localStorage.removeItem(REFRESH_TOKEN_KEY);
        setCurrentUser(null);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setIsLoading(true);
    setApiError(null);

    fetchPublicBusinesses({
      query,
      category,
      city,
      signal: controller.signal,
    })
      .then((results) => {
        if (!active) return;
        setBusinesses(results);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return;
        setBusinesses([]);
        setApiError(err.message || 'Unable to load businesses.');
        setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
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

  const handleNavigate = (sectionId) => {
    if (view !== 'home') {
      setView('home');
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
    handleNavigate('explore');
  };

  const handleRetry = () => {
    setRetryCount((count) => count + 1);
  };

  const openLogin = (infoMessage = '') => {
    setLoginSuccessMessage('');
    setLoginInfoMessage(infoMessage);
    setView('login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateBusinessClick = () => {
    if (!currentUser) {
      openLogin('Please sign in with a customer account to register your business.');
      return;
    }
    setView('register-business');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = async ({ access, refresh, user }) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, access);
    localStorage.setItem(REFRESH_TOKEN_KEY, refresh);

    try {
      const profile = await fetchCurrentUser(access);
      setCurrentUser(profile);
    } catch {
      setCurrentUser(user || null);
    }

    setLoginSuccessMessage('');
    setLoginInfoMessage('');
    setView('home');
    showNotice('Signed in successfully.');
  };

  const handleRegisterSuccess = () => {
    setLoginInfoMessage('');
    setLoginSuccessMessage('Account created successfully. Please sign in.');
    setView('login');
  };

  const handleAuthExpired = () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    setCurrentUser(null);
    openLogin('Your session has expired. Please sign in again.');
  };

  const handleLogout = () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    setCurrentUser(null);
    setView('home');
    showNotice('You have been logged out.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FC] text-[#202033]">
      <Navbar
        currentUser={currentUser}
        onNavigate={handleNavigate}
        onLoginClick={() => openLogin('')}
        onCreateBusinessClick={handleCreateBusinessClick}
        onLogoutClick={handleLogout}
      />

      <main className="flex-1">
        {view === 'login' ? (
          <LoginPage
            successMessage={loginSuccessMessage}
            infoMessage={loginInfoMessage}
            onSuccess={handleLoginSuccess}
            onSwitchToRegister={() => {
              setLoginSuccessMessage('');
              setLoginInfoMessage('');
              setView('register');
            }}
          />
        ) : view === 'register' ? (
          <RegisterPage
            onSuccess={handleRegisterSuccess}
            onSwitchToLogin={() => openLogin('')}
          />
        ) : view === 'register-business' ? (
          <RoleGuard
            user={currentUser}
            requiredRole="customer"
            onLoginClick={() =>
              openLogin('Please sign in with a customer account to register your business.')
            }
            onBackHome={() => setView('home')}
          >
            <BusinessRegisterPage
              accessToken={localStorage.getItem(ACCESS_TOKEN_KEY)}
              onAuthExpired={handleAuthExpired}
              onBackHome={() => setView('home')}
            />
          </RoleGuard>
        ) : (
          <>
            <HeroSearch
              query={query}
              onQueryChange={setQuery}
              category={category}
              onCategoryChange={setCategory}
              city={city}
              onCityChange={setCity}
              onSearchSubmit={() => handleNavigate('explore')}
            />

            <CategorySection
              activeCategory={category}
              onSelectCategory={(selected) => {
                setCategory(selected);
                if (selected !== 'all') {
                  handleNavigate('explore');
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
              onViewDetails={(biz) =>
                showNotice(`Viewing details for "${biz.name}" will open the business detail page.`)
              }
            />
          </>
        )}
      </main>

      <Footer
        onNavigate={handleNavigate}
        onLoginClick={() => openLogin('')}
        onActionNotice={(label) =>
          showNotice(`${label} page will be added in an upcoming release.`)
        }
      />

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-[8px] border border-[#E6E8F0] bg-[#25254B] px-4 py-3 text-[13px] font-medium text-[#FFFFFF] shadow-[0_4px_12px_rgba(32,32,51,0.16)]"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
