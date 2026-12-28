import { Link, NavLink } from 'react-router-dom';
import { Building2, Compass, Home, LogOut, User } from 'lucide-react';

export default function Navbar({ currentUser, onExploreClick, onLogoutClick }) {
  const displayName = currentUser
    ? [currentUser.first_name, currentUser.last_name].filter(Boolean).join(' ') ||
      currentUser.username
    : '';

  return (
    <>
      {/* Desktop white navbar + Mobile dark #25254B top bar (matches Figma shell) */}
      <header className="sticky top-0 z-40 h-[60px] md:h-[66px] border-b border-primary-dark md:border-surface-border bg-primary-dark md:bg-surface shadow-[0_1px_3px_rgba(32,32,51,0.04)]">
        <div className="bms-container flex h-full items-center justify-between">
          <Link to="/" className="group inline-flex items-center gap-2.5 no-underline">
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

          {/* Desktop Center Nav */}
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
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden md:flex items-center gap-3">
            {currentUser ? (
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
                <Link to="/businesses/register" className="bms-btn bms-btn--primary">
                  Create Your Business
                </Link>
                <button type="button" onClick={onLogoutClick} className="bms-btn bms-btn--danger-outline">
                  <LogOut size={16} aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="bms-btn bms-btn--secondary">
                  Login
                </Link>
                <Link to="/businesses/register" className="bms-btn bms-btn--primary">
                  Create Your Business
                </Link>
              </>
            )}
          </div>

          {/* Mobile Top-Right Action */}
          <div className="flex md:hidden items-center gap-2">
            {currentUser ? (
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 rounded-full bg-phone-bezel px-3 py-1 text-[12px] font-semibold text-white"
              >
                <User size={13} className="text-accent-lavender" aria-hidden="true" />
                <span className="max-w-[120px] truncate">Hi, {currentUser.username}</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="rounded-[8px] bg-brand-purple px-3 py-1.5 text-[12px] font-semibold text-white"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom 4-Tab Bar (matches Figma Customer Mobile shell) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 flex h-[64px] items-center justify-around border-t border-surface-border bg-surface md:hidden"
      >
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

        <NavLink
          to="/businesses/register"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-semibold ${
              isActive ? 'text-brand-purple' : 'text-text-secondary'
            }`
          }
        >
          <Building2 size={20} strokeWidth={2} aria-hidden="true" />
          <span>Business</span>
        </NavLink>

        <NavLink
          to={currentUser ? '/profile' : '/login'}
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-3 py-1 text-[11px] font-semibold ${
              isActive ? 'text-brand-purple' : 'text-text-secondary'
            }`
          }
        >
          <User size={20} strokeWidth={2} aria-hidden="true" />
          <span>{currentUser ? 'Profile' : 'Login'}</span>
        </NavLink>
      </nav>
    </>
  );
}
