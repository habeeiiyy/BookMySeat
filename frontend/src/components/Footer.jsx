export default function Footer({ onNavigate, onActionNotice }) {
  return (
    <footer className="border-t border-[#E6E8F0] bg-[#25254B] text-[#FFFFFF]">
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.5fr_1fr_1fr]">
          {/* Brand */}
          <div>
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
              }}
              className="inline-flex items-center gap-2.5 focus:outline-none"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#655CD0] text-white">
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
              <span className="text-[18px] font-bold tracking-[-0.3px] text-[#FFFFFF]">
                BookMySeat
              </span>
            </a>
            <p className="mt-3 max-w-[340px] text-[13px] leading-[20px] text-[#A99CF5]">
              A multi-business appointment booking platform helping customers discover local
              studios, explore services, and book time slots with ease.
            </p>
          </div>

          {/* Platform Links */}
          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.4px] text-[#A99CF5]">
              Platform
            </h3>
            <ul className="mt-3 space-y-2.5 text-[14px]">
              <li>
                <a
                  href="#home"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('home');
                  }}
                  className="text-[#FFFFFF] hover:text-[#A99CF5] transition-colors duration-120"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#explore"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('explore');
                  }}
                  className="text-[#FFFFFF] hover:text-[#A99CF5] transition-colors duration-120"
                >
                  Explore
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onActionNotice('Login')}
                  className="text-[#FFFFFF] hover:text-[#A99CF5] transition-colors duration-120 cursor-pointer"
                >
                  Login
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onActionNotice('Contact')}
                  className="text-[#FFFFFF] hover:text-[#A99CF5] transition-colors duration-120 cursor-pointer"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>

          {/* Legal Links */}
          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.4px] text-[#A99CF5]">
              Legal
            </h3>
            <ul className="mt-3 space-y-2.5 text-[14px]">
              <li>
                <button
                  type="button"
                  onClick={() => onActionNotice('Privacy Policy')}
                  className="text-[#FFFFFF] hover:text-[#A99CF5] transition-colors duration-120 cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onActionNotice('Terms and Conditions')}
                  className="text-[#FFFFFF] hover:text-[#A99CF5] transition-colors duration-120 cursor-pointer"
                >
                  Terms and Conditions
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#FFFFFF]/12 pt-6 text-[12px] text-[#A99CF5] sm:flex-row sm:items-center">
          <p className="tabular-nums">© 2026 BookMySeat. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
