import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export default function Navbar({ onNavigate, onActionNotice }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (sectionId) => {
    setMobileOpen(false);
    onNavigate(sectionId);
  };

  return (
    <header className="sticky top-0 z-40 h-[66px] bg-[#FFFFFF] border-b border-[#E6E8F0] shadow-[0_1px_3px_rgba(32,32,51,0.04)]">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-4 sm:px-6">
        {/* Left: Logo & Brand */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('home');
          }}
          className="flex items-center gap-2.5 group focus:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#25254B] text-white transition-colors duration-120 group-hover:bg-[#655CD0]">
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
          <span className="text-[18px] font-bold tracking-[-0.3px] text-[#202033]">
            BookMy<span className="text-[#655CD0]">Seat</span>
          </span>
        </a>

        {/* Center: Primary Navigation */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-8">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('home');
            }}
            className="text-[14px] font-semibold text-[#202033] hover:text-[#655CD0] transition-colors duration-120"
          >
            Home
          </a>
          <a
            href="#explore"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('explore');
            }}
            className="text-[14px] font-semibold text-[#6E6E82] hover:text-[#655CD0] transition-colors duration-120"
          >
            Explore
          </a>
        </nav>

        {/* Right: Auth / Business CTA */}
        <div className="hidden md:flex items-center gap-3">
          <button
            type="button"
            onClick={() => onActionNotice('Login')}
            className="rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] px-4 py-2 text-[14px] font-semibold text-[#202033] transition-colors duration-120 hover:border-[#655CD0] hover:text-[#655CD0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#655CD0] cursor-pointer"
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => onActionNotice('Create Your Business')}
            className="rounded-[8px] bg-[#655CD0] px-4 py-2 text-[14px] font-semibold text-[#FFFFFF] transition-colors duration-120 hover:bg-[#554BC2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#655CD0] cursor-pointer"
          >
            Create Your Business
          </button>
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] text-[#202033] hover:border-[#655CD0] hover:text-[#655CD0] transition-colors duration-120 cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-b border-[#E6E8F0] bg-[#FFFFFF] px-4 py-4 shadow-[0_4px_12px_rgba(32,32,51,0.06)]">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('home');
              }}
              className="rounded-[8px] px-3 py-2.5 text-[14px] font-semibold text-[#202033] hover:bg-[#EFEDFE] hover:text-[#655CD0] transition-colors duration-120"
            >
              Home
            </a>
            <a
              href="#explore"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('explore');
              }}
              className="rounded-[8px] px-3 py-2.5 text-[14px] font-semibold text-[#6E6E82] hover:bg-[#EFEDFE] hover:text-[#655CD0] transition-colors duration-120"
            >
              Explore
            </a>
          </nav>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-[#E6E8F0] pt-4">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onActionNotice('Login');
              }}
              className="w-full rounded-[8px] border border-[#E6E8F0] bg-[#FFFFFF] px-4 py-2.5 text-[14px] font-semibold text-[#202033] hover:border-[#655CD0] hover:text-[#655CD0] transition-colors duration-120 cursor-pointer"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onActionNotice('Create Your Business');
              }}
              className="w-full rounded-[8px] bg-[#655CD0] px-4 py-2.5 text-[14px] font-semibold text-[#FFFFFF] hover:bg-[#554BC2] transition-colors duration-120 cursor-pointer"
            >
              Create Your Business
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
