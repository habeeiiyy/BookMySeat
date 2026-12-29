import { useState } from 'react';
import {
  CircleDollarSign,
  Clock,
  Eye,
  FileCheck2,
  Grid2x2,
  LayoutDashboard,
  LogOut,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import AdminUsersPage from './AdminUsersPage';
import AdminBusinessModeration from './AdminBusinessModeration';
import AdminBusinessReviewDetails from './AdminBusinessReviewDetails';
import AdminCategoryRequests from './AdminCategoryRequests';

const ADMIN_SECTIONS = [
  {
    group: 'PLATFORM',
    items: [
      { id: 'customer-overview', label: 'Overview', icon: Eye, activeFeature: true },
      { id: 'overview', label: 'Admin Overview', icon: LayoutDashboard, activeFeature: false },
    ],
  },
  {
    group: 'MODERATION',
    items: [
      { id: 'moderation', label: 'Business Moderation', icon: Store, activeFeature: false },
      {
        id: 'review-details',
        label: 'Business Review Details',
        icon: FileCheck2,
        activeFeature: false,
      },
      {
        id: 'category-requests',
        label: 'Custom Category Requests',
        icon: Sparkles,
        activeFeature: false,
      },
    ],
  },
  {
    group: 'DIRECTORY & FINANCE',
    items: [
      { id: 'categories', label: 'Category Management', icon: Grid2x2, activeFeature: false },
      { id: 'users', label: 'Users & Businesses', icon: Users, activeFeature: true },
      {
        id: 'reports',
        label: 'Payment & 2% Reports',
        icon: CircleDollarSign,
        activeFeature: false,
      },
    ],
  },
];

const ALL_ITEMS = ADMIN_SECTIONS.flatMap((section) => section.items);

export default function AdminConsolePage({
  currentUser,
  customerOverviewElement,
  onLogoutClick,
  onAuthExpired,
}) {
  const [activeSectionId, setActiveSectionId] = useState('users');
  const [selectedBusiness, setSelectedBusiness] = useState(null);

  const activeItem =
    ALL_ITEMS.find((item) => item.id === activeSectionId) ||
    ALL_ITEMS.find((item) => item.id === 'users');

  const ActiveIcon = activeItem.icon;

  return (
    <div className="flex min-h-screen flex-col bg-app-bg lg:flex-row">
      {/* Desktop Left Sidebar (#25254B) */}
      <aside
        aria-label="Admin navigation"
        className="hidden w-[248px] shrink-0 flex-col justify-between bg-primary-dark px-4 py-6 text-white lg:flex"
      >
        <div>
          <div className="px-2 pb-5 border-b border-white/10">
            <p className="text-[16px] leading-[22px] font-bold tracking-[-0.2px] text-white">
              BookMySeat Admin
            </p>
            <p className="mt-0.5 text-[12px] leading-[16px] text-accent-lavender">
              Platform Governance
            </p>
          </div>

          <nav className="mt-5 space-y-5">
            {ADMIN_SECTIONS.map((section) => (
              <div key={section.group}>
                <p className="px-2 text-[11px] font-semibold uppercase tracking-[0.6px] text-accent-lavender/70">
                  {section.group}
                </p>
                <ul className="mt-2 space-y-1">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = item.id === activeSectionId;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setActiveSectionId(item.id)}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-[8px] px-3 py-2 text-left text-[13px] font-semibold transition-colors duration-120 cursor-pointer ${
                            isActive
                              ? 'bg-brand-purple text-white'
                              : 'text-accent-lavender hover:bg-phone-bezel hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 truncate">
                            <Icon size={16} className="shrink-0" aria-hidden="true" />
                            <span className="truncate">{item.label}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="pt-6 mt-6 border-t border-white/10">
          <button
            type="button"
            onClick={onLogoutClick}
            className="flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2 text-left text-[13px] font-semibold text-accent-lavender hover:bg-phone-bezel hover:text-white transition-colors duration-120 cursor-pointer"
          >
            <LogOut size={16} className="shrink-0" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Section Switcher */}
      <div className="border-b border-surface-border bg-primary-dark px-4 py-3 text-white lg:hidden">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div>
            <p className="text-[14px] font-bold text-white">BookMySeat Admin</p>
            <p className="text-[11px] text-accent-lavender">Platform Governance</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-soft-purple px-2.5 py-1 text-[11px] font-semibold text-brand-purple">
              Super Admin
            </span>
            <button
              type="button"
              onClick={onLogoutClick}
              className="inline-flex items-center gap-1 rounded-[8px] bg-phone-bezel px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
            >
              <LogOut size={13} aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {ALL_ITEMS.map((item) => {
            const isActive = item.id === activeSectionId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSectionId(item.id)}
                className={`shrink-0 rounded-[8px] px-3 py-1.5 text-[12px] font-semibold transition-colors duration-120 cursor-pointer ${
                  isActive
                    ? 'bg-brand-purple text-white'
                    : 'bg-phone-bezel text-accent-lavender hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0">
        {/* Top Header inside Admin Console */}
        <div className="hidden lg:flex items-center justify-between border-b border-surface-border bg-surface px-8 py-4">
          <h1 className="text-[20px] leading-[28px] font-bold tracking-[-0.3px] text-text-main">
            {activeItem.label}
          </h1>
          <span className="rounded-full bg-soft-purple px-3 py-1 text-[12px] font-semibold text-brand-purple">
            Super Admin
          </span>
        </div>

        <div className={activeSectionId === 'customer-overview' ? 'pb-8' : 'p-4 sm:p-6 lg:p-8'}>
          {activeSectionId === 'customer-overview' ? (
            customerOverviewElement
          ) : activeSectionId === 'users' ? (
            <AdminUsersPage
              currentUser={currentUser}
              onAuthExpired={onAuthExpired}
              embedded
            />
          ) : activeSectionId === 'moderation' ? (
            <AdminBusinessModeration
              onSelectBusiness={(biz) => {
                setSelectedBusiness(biz);
                setActiveSectionId('review-details');
              }}
              onAuthExpired={onAuthExpired}
            />
          ) : activeSectionId === 'review-details' ? (
            <AdminBusinessReviewDetails
              business={selectedBusiness}
              onBusinessUpdated={(updated) => setSelectedBusiness(updated)}
              onBackToQueue={() => setActiveSectionId('moderation')}
              onAuthExpired={onAuthExpired}
            />
          ) : activeSectionId === 'category-requests' ? (
            <AdminCategoryRequests onAuthExpired={onAuthExpired} />
          ) : (
            <div className="bms-card py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-soft-purple text-brand-purple">
                <ActiveIcon size={22} aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-[18px] leading-[24px] font-bold text-text-main">
                {activeItem.label}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-[14px] leading-[20px] text-text-secondary">
                This admin module is not connected yet and will be implemented in an upcoming
                milestone.
              </p>
              <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-surface-border bg-app-bg px-3 py-1 text-[12px] font-semibold text-text-secondary">
                <Clock size={14} aria-hidden="true" />
                <span>Coming soon</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
