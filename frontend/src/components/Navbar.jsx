import { useState } from 'react';
import { LogOut, Menu, User, X } from 'lucide-react';

export default function Navbar({
  currentUser,
  onNavigate,
  onLoginClick,
  onCreateBusinessClick,
  onLogoutClick,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (sectionId) => {
    setMobileOpen(false);
    onNavigate(sectionId);
  };

  const displayName = currentUser
    ? [currentUser.first_name, currentUser.last_name].filter(Boolean).join(' ') ||
      currentUser.username
    : '';

  return (
    <header className="sticky top-0 z-40 h-[66px] border-b border-surface-border bg-surface shadow-[0_1px_3px_rgba(32,32,51,0.04)]">
      <div className="bms-container flex h-full items-center justify-between">
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('home');
          }}
          className="group inline-flex items-center gap-2.5 no-underline"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-primary-dark text-white transition-colors duration-120 group-hover:bg-brand-purple">
            <svg
              width="20"
              height="20"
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
          <span className="text-[18px] font-bold tracking-[-0.3px] text-text-main">
            BookMy<span className="text-brand-purple">Seat</span>
          </span>
        </a>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-8">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('home');
            }}
            className="text-[14px] font-semibold text-text-main hover:text-brand-purple transition-colors duration-120"
          >
            Home
          </a>
          <a
            href="#explore"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('explore');
            }}
            className="text-[14px] font-semibold text-text-secondary hover:text-brand-purple transition-colors duration-120"
          >
            Explore
          </a>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {currentUser ? (
            <>
              <span className="inline-flex items-center gap-2 rounded-full border border-surface-border bg-app-bg px-3 py-1.5 text-[13px] font-semibold text-text-main">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-soft-purple text-brand-purple">
                  <User size={14} aria-hidden="true" />
                </span>
                <span>{displayName}</span>
              </span>
              <button type="button" onClick={onCreateBusinessClick} className="bms-btn bms-btn--primary">
                Create Your Business
              </button>
              <button type="button" onClick={onLogoutClick} className="bms-btn bms-btn--danger-outline">
                <LogOut size={16} aria-hidden="true" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={onLoginClick} className="bms-btn bms-btn--secondary">
                Login
              </button>
              <button type="button" onClick={onCreateBusinessClick} className="bms-btn bms-btn--primary">
                Create Your Business
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-[8px] border border-surface-border bg-surface text-text-main hover:border-brand-purple hover:text-brand-purple transition-colors duration-120 cursor-pointer"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-b border-surface-border bg-surface p-4 shadow-[0_4px_12px_rgba(32,32,51,0.06)]">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('home');
              }}
              className="rounded-[8px] px-3 py-2.5 text-[14px] font-semibold text-text-main hover:bg-soft-purple hover:text-brand-purple transition-colors duration-120"
            >
              Home
            </a>
            <a
              href="#explore"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('explore');
              }}
              className="rounded-[8px] px-3 py-2.5 text-[14px] font-semibold text-text-secondary hover:bg-soft-purple hover:text-brand-purple transition-colors duration-120"
            >
              Explore
            </a>
          </nav>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-surface-border pt-4">
            {currentUser ? (
              <>
                <div className="flex items-center gap-2 rounded-[8px] bg-app-bg px-3 py-2 text-[14px] font-semibold text-text-main">
                  <User size={16} className="text-brand-purple" aria-hidden="true" />
                  <span>{displayName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onCreateBusinessClick();
                  }}
                  className="bms-btn bms-btn--primary w-full"
                >
                  Create Your Business
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogoutClick();
                  }}
                  className="bms-btn bms-btn--danger-outline w-full"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLoginClick();
                  }}
                  className="bms-btn bms-btn--secondary w-full"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onCreateBusinessClick();
                  }}
                  className="bms-btn bms-btn--primary w-full"
                >
                  Create Your Business
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
