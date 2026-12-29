import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, Compass, Home, LogOut, Shield, Store, User } from 'lucide-react';

export default function Navbar({
  currentUser,
  businessStatus,
  onExploreClick,
  onLogoutClick,
}) {
  const navigate = useNavigate();
  const [panelOpen, setPanelOpen] = useState(false);
  const panelRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setPanelOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') setPanelOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const isAdmin = currentUser?.role === 'admin';

  const displayName = currentUser
    ? currentUser.full_name || currentUser.email
    : '';

  const state = businessStatus?.state || 'none';
  const business = businessStatus?.business || null;

  const BUSINESS_BUTTON_LABELS = {
    draft: 'Business in Draft',
    pending: 'Pending Approval',
    approved: 'My Business',
    none: 'Start a Business',
  };

  const renderPanelContent = () => {
    switch (state) {
      case 'approved':
        return (
          <div className="space-y-3">
            <div className="flex items-start gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-success-bg text-success-text">
                <CheckCircle2 size={16} aria-hidden="true" />
              </span>
              <div>
                <p className="text-[14px] font-bold text-text-main">Business Approved</p>
                <p className="mt-0.5 text-[12px] leading-[17px] text-text-secondary">
                  {business?.name
                    ? `${business.name} is approved and ready to manage.`
                    : 'Your business is approved and active on BookMySeat.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setPanelOpen(false);
                navigate('/owner/dashboard');
              }}
              className="bms-btn bms-btn--primary w-full"
            >
              Manage Your Business
            </button>
          </div>
        );

      case 'pending':
        return (
          <div className="flex items-start gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-warning-bg text-warning-text">
              <Clock size={16} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[14px] font-bold text-text-main">Pending Approval</p>
              <p className="mt-0.5 text-[12px] leading-[17px] text-text-secondary">
                {business?.name
                  ? `${business.name} is currently being reviewed by an administrator.`
                  : 'Your business registration is currently being reviewed by an administrator.'}
              </p>
            </div>
          </div>
        );

      case 'draft':
        return (
          <div className="space-y-3">
            <div className="flex items-start gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-soft-purple text-brand-purple">
                <Store size={16} aria-hidden="true" />
              </span>
              <div>
                <p className="text-[14px] font-bold text-text-main">Business in Draft</p>
                <p className="mt-0.5 text-[12px] leading-[17px] text-text-secondary">
                  {business?.name
                    ? `${business.name} is saved as a draft. Submit it for admin approval when ready.`
                    : 'Your business is saved as a draft. Submit it for admin approval when ready.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setPanelOpen(false);
                navigate('/businesses/register');
              }}
              className="bms-btn bms-btn--primary w-full"
            >
              View Draft & Submit
            </button>
          </div>
        );

      default:
        return (
          <div className="space-y-3">
            <div className="flex items-start gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-soft-purple text-brand-purple">
                <Store size={16} aria-hidden="true" />
              </span>
              <div>
                <p className="text-[14px] font-bold text-text-main">Start a Business</p>
                <p className="mt-0.5 text-[12px] leading-[17px] text-text-secondary">
                  Reach local customers, showcase your services, and manage appointments on
                  BookMySeat.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setPanelOpen(false);
                navigate('/businesses/register');
              }}
              className="bms-btn bms-btn--primary w-full"
            >
              Register Your Business
            </button>
          </div>
        );
    }
  };

  const renderStartBusinessPanel = () => (
    <div
      role="dialog"
      aria-label="Start a Business"
      className="absolute right-0 top-full z-50 mt-2 w-[300px] sm:w-[320px] rounded-[12px] border border-surface-border bg-surface p-4 shadow-[0_8px_24px_rgba(32,32,51,0.12)]"
    >
      {renderPanelContent()}
    </div>
  );

  return (
    <>
      <header className="sticky top-0 z-40 h-[60px] md:h-[66px] border-b border-primary-dark md:border-surface-border bg-primary-dark md:bg-surface shadow-[0_1px_3px_rgba(32,32,51,0.04)]">
        <div className="bms-container flex h-full items-center justify-between">
          <Link
            to={isAdmin ? '/admin/users' : '/'}
            className="group inline-flex items-center gap-2.5 no-underline"
          >
            <span className="flex h-8 w-8 md:h-9 md:w-9 items-center justify-center rounded-[8px] bg-brand-purple md:bg-primary-dark text-white transition-colors duration-120 group-hover:bg-brand-purple">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="18" height="17" rx="3" />
                <path d="M8 2v4" />
                <path d="M16 2v4" />
                <path d="M3 10h18" />
                <path d="m9.5 15.5 2 2 3.5-4" />
              </svg>
            </span>
            <span className="text-[17px] md:text-[18px] font-bold tracking-[-0.3px] text-white md:text-text-main">
              BookMy<span className="text-accent-lavender md:text-brand-purple">Seat</span>
            </span>
          </Link>

          {!isAdmin && (
            <nav aria-label="Primary" className="hidden md:flex items-center gap-8">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `text-[14px] font-semibold transition-colors duration-120 ${
                    isActive ? 'text-text-main' : 'text-text-secondary hover:text-brand-purple'
                  }`
                }
              >
                Home
              </NavLink>
              {currentUser && (
                <Link
                  to="/#explore"
                  onClick={(e) => {
                    e.preventDefault();
                    onExploreClick();
                  }}
                  className="text-[14px] font-semibold text-text-secondary hover:text-brand-purple transition-colors duration-120"
                >
                  Explore
                </Link>
              )}
            </nav>
          )}

          {/* Right Actions */}
          <div className="relative flex items-center gap-2 md:gap-3" ref={panelRef}>
            {!isAdmin && (
              <button
                type="button"
                onClick={() => setPanelOpen((open) => !open)}
                aria-expanded={panelOpen}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-white/20 md:border-surface-border bg-phone-bezel md:bg-surface px-3 py-1.5 md:py-2 text-[12px] md:text-[13px] font-semibold text-white md:text-text-main hover:border-brand-purple md:hover:text-brand-purple transition-colors duration-120 cursor-pointer"
              >
                <Store size={15} className="text-accent-lavender md:text-brand-purple" aria-hidden="true" />
                <span>{BUSINESS_BUTTON_LABELS[state] || 'Start a Business'}</span>
              </button>
            )}

            <div className="hidden md:flex items-center gap-3">
              {isAdmin ? (
                <>
                  <Link to="/admin/users" className="bms-btn bms-btn--secondary">
                    <Shield size={15} className="text-brand-purple" aria-hidden="true" />
                    <span>Admin Panel</span>
                  </Link>
                  <button
                    type="button"
                    onClick={onLogoutClick}
                    className="bms-btn bms-btn--danger-outline"
                  >
                    <LogOut size={16} aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                </>
              ) : currentUser ? (
                <>
                  <Link
                    to="/profile"
                    className="inline-flex items-center gap-2 rounded-full border border-surface-border bg-app-bg px-3 py-1.5 text-[13px] font-semibold text-text-main hover:border-brand-purple transition-colors duration-120"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-soft-purple text-brand-purple">
                      <User size={14} aria-hidden="true" />
                    </span>
                    <span>{displayName}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={onLogoutClick}
                    className="bms-btn bms-btn--danger-outline"
                  >
                    <LogOut size={16} aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                </>
              ) : (
                <Link to="/login" className="bms-btn bms-btn--primary">
                  Login
                </Link>
              )}
            </div>

            {!isAdmin && panelOpen && renderStartBusinessPanel()}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation (logged-in users only) */}
      {currentUser && (
        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-0 left-0 right-0 z-40 flex h-[64px] items-center justify-around border-t border-surface-border bg-surface md:hidden"
        >
          {isAdmin ? (
          <>
            <NavLink
              to="/admin/users"
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-semibold ${
                  isActive ? 'text-brand-purple' : 'text-text-secondary'
                }`
              }
            >
              <Shield size={20} strokeWidth={2} aria-hidden="true" />
              <span>Admin Panel</span>
            </NavLink>
            <button
              type="button"
              onClick={onLogoutClick}
              className="flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-semibold text-error-text cursor-pointer"
            >
              <LogOut size={20} strokeWidth={2} aria-hidden="true" />
              <span>Logout</span>
            </button>
          </>
          ) : (
            <>
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-semibold ${
                    isActive ? 'text-brand-purple' : 'text-text-secondary'
                  }`
                }
              >
                <Home size={20} strokeWidth={2} aria-hidden="true" />
                <span>Home</span>
              </NavLink>

              <Link
                to="/#explore"
                onClick={(e) => {
                  e.preventDefault();
                  onExploreClick();
                }}
                className="flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-semibold text-text-secondary hover:text-brand-purple"
              >
                <Compass size={20} strokeWidth={2} aria-hidden="true" />
                <span>Explore</span>
              </Link>

              <button
                type="button"
                disabled
                aria-disabled="true"
                title="Bookings coming soon"
                className="flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-semibold text-text-secondary/50 cursor-not-allowed"
              >
                <Calendar size={20} strokeWidth={2} aria-hidden="true" />
                <span>Bookings</span>
              </button>

              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-semibold ${
                    isActive ? 'text-brand-purple' : 'text-text-secondary'
                  }`
                }
              >
                <User size={20} strokeWidth={2} aria-hidden="true" />
                <span>Profile</span>
              </NavLink>
            </>
          )}
        </nav>
      )}
    </>
  );
}
