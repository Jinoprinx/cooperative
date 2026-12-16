'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import axios from 'axios';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  FiHome,
  FiUsers,
  FiCreditCard,
  FiFileText,
  FiBriefcase,
  FiAward,
  FiVolume2,
  FiSettings,
  FiUser,
  FiLogOut,
  FiMenu,
  FiX,
  FiArrowRightCircle,
  FiBookOpen,
  FiChevronDown,
  FiFilePlus,
  FiGrid,
  FiDollarSign,
  FiLayers,
  FiClipboard,
  FiEdit3,
} from 'react-icons/fi';
import { useAuth } from '@/app/context/AuthContext';
import { useTenant } from '@/app/context/TenantContext';
import { getImageUrl } from '@/app/utils/imageUtils';
import ThemeToggle from '@/app/components/ThemeToggle';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { tenant } = useTenant();
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isOnAccountingRoute = pathname.startsWith('/admin/accounting');
  const [accountBooksOpen, setAccountBooksOpen] = useState(() => pathname.startsWith('/admin/accounting'));

  useEffect(() => {
    if (isOnAccountingRoute) {
      setAccountBooksOpen(true);
    }
  }, [isOnAccountingRoute]);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      router.replace('/auth/login');
    }
  }, [loading, user, router]);

  // Subscription suspension guard
  useEffect(() => {
    if (loading || !user || user.role !== 'admin') return;
    if (pathname === '/admin/suspended') return;

    const checkSubscription = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data.billing?.subscriptionStatus === 'suspended') {
          router.push('/admin/suspended');
        }
      } catch {
        // Backend enforces via 402 if stats fails
      }
    };

    checkSubscription();
  }, [loading, user, pathname, router]);

  if (loading || !user || user.role !== 'admin') {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-medium text-tertiary-text">
            {loading ? 'Loading admin portal…' : 'Redirecting to sign in…'}
          </p>
        </div>
      </div>
    );
  }

  const primaryNavTop = [
    { name: 'Dashboard', href: '/admin/dashboard', icon: FiHome },
    { name: 'Members', href: '/admin/members', icon: FiUsers },
    { name: 'Transactions', href: '/admin/transactions', icon: FiCreditCard },
    { name: 'Pending Payments', href: '/admin/payments/pending', icon: FiFileText },
    { name: 'Loans', href: '/admin/loans', icon: FiBriefcase },
  ];

  const primaryNavBottom = [
    { name: 'Announcements', href: '/admin/announcements', icon: FiVolume2 },
    { name: 'Settings', href: '/admin/settings', icon: FiSettings },
    { name: 'Account', href: '/admin/account', icon: FiUser },
  ];

  const accountingNav = [
    { name: 'Books Hub', href: '/admin/accounting', icon: FiBookOpen, exact: true },
    { name: 'Vouchers & Receipts', href: '/admin/accounting/vouchers', icon: FiFilePlus },
    { name: 'Analysis Book', href: '/admin/accounting/analysis-book', icon: FiGrid },
    { name: 'Cash Book', href: '/admin/accounting/cash-book', icon: FiDollarSign },
    { name: 'GL & Trial Balance', href: '/admin/accounting/general-ledger', icon: FiLayers },
    { name: 'Loan Register', href: '/admin/accounting/loan-register', icon: FiClipboard },
    { name: 'Minutes Book', href: '/admin/accounting/minutes', icon: FiEdit3 },
    { name: 'AGM Studio', href: '/admin/accounting/agm', icon: FiAward },
  ];

  const isNavActive = (item: { href: string; exact?: boolean }) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  const activeNav =
    accountingNav.find(isNavActive) ||
    primaryNavTop.find(isNavActive) ||
    primaryNavBottom.find(isNavActive);

  return (
    <div className="min-h-[100dvh] bg-background text-primary-text selection:bg-primary selection:text-white transition-colors duration-200 relative isolate">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-grid-subtle opacity-75" aria-hidden="true" />
      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/55 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />

            <motion.aside
              initial={shouldReduceMotion ? { x: 0 } : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { x: '-100%' }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.01 }
                  : { type: 'spring', bounce: 0, duration: 0.32 }
              }
              className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-surface border-r border-[var(--hairline-border)] pt-5 pb-4 shadow-2xl"
            >
              <div className="px-5 mb-6 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  {tenant?.branding?.logoUrl ? (
                    <img
                      src={tenant.branding.logoUrl}
                      alt="Logo"
                      className="h-9 w-9 rounded-xl object-contain shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary">
                      <FiHome className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-primary-text truncate">
                      {tenant?.name || 'Admin'}
                    </div>
                    <div className="text-[11px] text-tertiary-text">Admin Portal</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close sidebar"
                  className="btn-tactile flex h-8 w-8 items-center justify-center rounded-lg bg-surface-lighter border border-[var(--hairline-border)] text-secondary-text hover:text-primary-text"
                >
                  <FiX className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-3 custom-scrollbar">
                <nav className="space-y-1">
                  {primaryNavTop.map(item => {
                    const isActive = isNavActive(item);
                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${isActive
                            ? 'bg-primary text-white font-semibold'
                            : 'text-secondary-text hover:text-primary-text hover:bg-surface-lighter'
                          }`}
                      >
                        <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.name}</span>
                      </Link>
                    );
                  })}

                  {/* Collapsible Cascading Account Books */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setAccountBooksOpen(prev => !prev)}
                      aria-expanded={accountBooksOpen}
                      aria-controls="mobile-account-books-submenu"
                      className={`btn-tactile w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        isOnAccountingRoute && !accountBooksOpen
                          ? 'bg-primary/10 text-primary font-semibold border border-primary/20'
                          : 'text-secondary-text hover:text-primary-text hover:bg-surface-lighter'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <FiBookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">Account Books</span>
                      </span>
                      <FiChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                          accountBooksOpen ? 'rotate-180' : 'rotate-0'
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {accountBooksOpen && (
                        <motion.div
                          id="mobile-account-books-submenu"
                          initial={shouldReduceMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                          transition={{
                            duration: shouldReduceMotion ? 0.01 : 0.22,
                            ease: [0.23, 1, 0.32, 1],
                          }}
                          className="overflow-hidden"
                        >
                          <div className="ml-5 pl-3 mt-1 border-l border-[var(--hairline-border)] space-y-0.5 py-1">
                            {accountingNav.map((item, idx) => {
                              const isActive = isNavActive(item);
                              return (
                                <motion.div
                                  key={item.name}
                                  initial={shouldReduceMotion ? false : { opacity: 0, y: -4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{
                                    duration: shouldReduceMotion ? 0.01 : 0.16,
                                    delay: shouldReduceMotion ? 0 : idx * 0.025,
                                    ease: [0.23, 1, 0.32, 1],
                                  }}
                                >
                                  <Link
                                    href={item.href}
                                    onClick={() => setSidebarOpen(false)}
                                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${isActive
                                        ? 'bg-primary text-white font-semibold'
                                        : 'text-secondary-text hover:text-primary-text hover:bg-surface-lighter'
                                      }`}
                                  >
                                    <item.icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span className="truncate">{item.name}</span>
                                  </Link>
                                </motion.div>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {primaryNavBottom.map(item => {
                    const isActive = isNavActive(item);
                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${isActive
                            ? 'bg-primary text-white font-semibold'
                            : 'text-secondary-text hover:text-primary-text hover:bg-surface-lighter'
                          }`}
                      >
                        <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.name}</span>
                      </Link>
                    );
                  })}

                  <div className="pt-4 mt-4 border-t border-[var(--hairline-border)] space-y-1">
                    <Link
                      href="/dashboard"
                      onClick={() => setSidebarOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-white transition-colors"
                    >
                      <FiArrowRightCircle className="h-4 w-4 shrink-0" />
                      <span>Member Hub</span>
                    </Link>

                    <button
                      type="button"
                      onClick={logout}
                      className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-red-500 hover:bg-red-500/10 transition-colors"
                    >
                      <FiLogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </nav>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Static Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col z-20 border-r border-[var(--hairline-border)] bg-surface/95 backdrop-blur-xl">
        <div className="flex min-h-0 flex-1 flex-col pt-6 pb-4 px-4 overflow-y-auto custom-scrollbar">
          {/* Brand Header */}
          <div className="flex items-center gap-3 px-2 mb-7">
            {tenant?.branding?.logoUrl ? (
              <img
                src={tenant.branding.logoUrl}
                alt="Logo"
                className="h-9 w-9 rounded-xl object-contain shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary">
                <FiHome className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0">
              <div className="text-sm font-bold text-primary-text truncate">
                {tenant?.name || 'Admin'}
              </div>
              <div className="text-[11px] text-tertiary-text">Admin Console</div>
            </div>
          </div>

          <nav className="flex-1 space-y-1">
            {primaryNavTop.map(item => {
              const isActive = isNavActive(item);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${isActive
                      ? 'text-white font-semibold'
                      : 'text-secondary-text hover:text-primary-text hover:bg-surface-lighter'
                    }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="admin-nav-active"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0.01 }
                          : { type: 'spring', bounce: 0, duration: 0.3 }
                      }
                      className="absolute inset-0 rounded-xl bg-primary -z-10"
                    />
                  )}
                  <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.name}</span>
                </Link>
              );
            })}

            {/* Collapsible Cascading Account Books */}
            <div>
              <button
                type="button"
                onClick={() => setAccountBooksOpen(prev => !prev)}
                aria-expanded={accountBooksOpen}
                aria-controls="desktop-account-books-submenu"
                className={`btn-tactile w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isOnAccountingRoute && !accountBooksOpen
                    ? 'bg-primary/10 text-primary font-semibold border border-primary/20'
                    : 'text-secondary-text hover:text-primary-text hover:bg-surface-lighter'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <FiBookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">Account Books</span>
                </span>
                <FiChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                    accountBooksOpen ? 'rotate-180' : 'rotate-0'
                  }`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence initial={false}>
                {accountBooksOpen && (
                  <motion.div
                    id="desktop-account-books-submenu"
                    initial={shouldReduceMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={{
                      duration: shouldReduceMotion ? 0.01 : 0.22,
                      ease: [0.23, 1, 0.32, 1],
                    }}
                    className="overflow-hidden"
                  >
                    <div className="ml-5 pl-3 mt-1 border-l border-[var(--hairline-border)] space-y-0.5 py-1">
                      {accountingNav.map((item, idx) => {
                        const isActive = isNavActive(item);
                        return (
                          <motion.div
                            key={item.name}
                            initial={shouldReduceMotion ? false : { opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: shouldReduceMotion ? 0.01 : 0.16,
                              delay: shouldReduceMotion ? 0 : idx * 0.025,
                              ease: [0.23, 1, 0.32, 1],
                            }}
                          >
                            <Link
                              href={item.href}
                              className={`relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${isActive
                                  ? 'text-white font-semibold'
                                  : 'text-secondary-text hover:text-primary-text hover:bg-surface-lighter'
                                }`}
                            >
                              {isActive && (
                                <motion.span
                                  layoutId="admin-nav-active"
                                  transition={
                                    shouldReduceMotion
                                      ? { duration: 0.01 }
                                      : { type: 'spring', bounce: 0, duration: 0.3 }
                                  }
                                  className="absolute inset-0 rounded-lg bg-primary -z-10"
                                />
                              )}
                              <item.icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">{item.name}</span>
                            </Link>
                          </motion.div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {primaryNavBottom.map(item => {
              const isActive = isNavActive(item);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${isActive
                      ? 'text-white font-semibold'
                      : 'text-secondary-text hover:text-primary-text hover:bg-surface-lighter'
                    }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="admin-nav-active"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0.01 }
                          : { type: 'spring', bounce: 0, duration: 0.3 }
                      }
                      className="absolute inset-0 rounded-xl bg-primary -z-10"
                    />
                  )}
                  <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.name}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-6 pt-4 border-t border-[var(--hairline-border)] space-y-1.5">
            <Link
              href="/dashboard"
              className="btn-tactile flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-white transition-colors"
            >
              <FiArrowRightCircle className="h-4 w-4 shrink-0" />
              <span>Member Hub</span>
            </Link>

            <button
              type="button"
              onClick={logout}
              className="w-full btn-tactile flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-red-500 hover:bg-red-500/10 transition-colors"
            >
              <FiLogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0 overflow-x-clip">
        <header className="sticky top-0 z-20 flex h-16 flex-shrink-0 navbar-glass border-b border-[var(--hairline-border)] px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            className="mr-3 text-secondary-text hover:text-primary-text lg:hidden transition-colors"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            <FiMenu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="flex flex-1 justify-between items-center h-full min-w-0">
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] font-medium text-tertiary-text truncate">
                {tenant?.name || 'Admin Portal'}
              </span>
              <h2 className="font-display text-base sm:text-lg font-bold text-primary-text leading-tight truncate">
                {activeNav?.name || 'Dashboard'}
              </h2>
            </div>

            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              <ThemeToggle />
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-xs font-semibold text-primary-text leading-tight capitalize">
                  {user?.firstName} {user?.lastName}
                </span>
                <span className="text-[11px] text-tertiary-text leading-tight">Administrator</span>
              </div>
              <Link
                href="/admin/account"
                className="btn-tactile h-9 w-9 rounded-full bg-surface border border-[var(--hairline-border-strong)] overflow-hidden flex items-center justify-center shrink-0"
              >
                {user?.profileImage ? (
                  <img
                    src={getImageUrl(user.profileImage)}
                    alt="Profile"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <FiUser className="h-4 w-4 text-primary" />
                )}
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 relative w-full min-w-0 overflow-x-clip">
          <div className="py-6 sm:py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full min-w-0">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
