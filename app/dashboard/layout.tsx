'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  FiAlertCircle,
  FiClock,
  FiCreditCard,
  FiEye,
  FiEyeOff,
  FiHome,
  FiKey,
  FiLock,
  FiLogOut,
  FiMenu,
  FiShield,
  FiUser,
  FiX,
} from 'react-icons/fi';
import axios from 'axios';
import { useAuth } from '@/app/context/AuthContext';
import { useTenant } from '@/app/context/TenantContext';
import { getImageUrl } from '@/app/utils/imageUtils';
import ThemeToggle from '@/app/components/ThemeToggle';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const EASE_DRAWER: [number, number, number, number] = [0.32, 0.72, 0, 1];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, token, loading, logout, updateSession, isAuthenticated, isAdmin } = useAuth();
  const { tenant } = useTenant();
  const shouldReduceMotion = useReducedMotion();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [passwordChangeLoading, setPasswordChangeLoading] = useState(false);
  const [passwordChangeError, setPasswordChangeError] = useState<string | null>(null);

  const brandName = tenant?.name || user?.tenantName || 'Coop';
  const brandChar = brandName.charAt(0).toUpperCase();
  const logoUrl = tenant?.branding?.logoUrl;

  const handleForcedPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordChangeError(null);

    if (newPassword.length < 8) {
      setPasswordChangeError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordChangeError('New passwords do not match.');
      return;
    }
    if (currentPassword === newPassword) {
      setPasswordChangeError('New password must be different from your temporary password.');
      return;
    }

    setPasswordChangeLoading(true);
    try {
      const authToken = token || localStorage.getItem('token');
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/change-password`,
        { currentPassword, newPassword },
        { headers: { Authorization: `Bearer ${authToken}` } }
      );

      if (response.data?.token && response.data?.user) {
        updateSession(response.data.token, {
          ...user,
          ...response.data.user,
          subdomain: user?.subdomain || response.data.user.subdomain,
          tenantName: user?.tenantName || response.data.user.tenantName,
          mustChangePassword: false,
        });
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err: any) {
      setPasswordChangeError(
        err.response?.data?.message ||
          'Failed to update password. Please verify your temporary password and try again.'
      );
    } finally {
      setPasswordChangeLoading(false);
    }
  };

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: FiHome },
    { name: 'Transactions', href: '/dashboard/transactions', icon: FiClock },
    { name: 'Loans', href: '/dashboard/loans', icon: FiCreditCard },
    { name: 'Surety Requests', href: '/dashboard/loans/surety', icon: FiShield },
    { name: 'Account', href: '/dashboard/account', icon: FiUser },
  ];

  const handleSignOut = () => {
    logout();
  };

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.replace('/auth/login');
    }
  }, [loading, isAuthenticated, router]);

  if (loading || !isAuthenticated) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-7 h-7 border-2 border-primary/25 border-t-primary rounded-full animate-spin" />
          <p className="text-secondary-text text-xs font-medium">
            {loading ? 'Loading workspace...' : 'Redirecting to sign in...'}
          </p>
        </div>
      </div>
    );
  }

  if (isAuthenticated && user?.mustChangePassword) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background p-4 relative overflow-hidden">
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <div className="absolute inset-0 bg-grid-subtle opacity-80" />
          <div className="absolute inset-x-0 top-0 h-[420px] hero-gradient opacity-75" />
        </div>

        <motion.div
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={
            shouldReduceMotion
              ? { duration: 0.16 }
              : { type: 'spring', bounce: 0, duration: 0.35 }
          }
          className="relative z-10 surface-card p-6 sm:p-8 rounded-2xl w-full max-w-md"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto mb-5 shadow-[0_0_0_1px_rgba(245,158,11,0.2)]">
            <FiKey className="w-5 h-5" />
          </div>
          <div className="text-center mb-6">
            <span className="inline-block text-amber-500 text-xs font-semibold mb-1.5">
              Security Action Required
            </span>
            <h1 className="font-display font-normal text-2xl text-primary-text tracking-[-0.02em] mb-2">
              Set a New Password
            </h1>
            <p className="text-xs sm:text-sm text-secondary-text leading-relaxed">
              Your account role or temporary credentials were recently updated. Create a personal password before continuing.
            </p>
          </div>

          <AnimatePresence initial={false}>
            {passwordChangeError && (
              <motion.div
                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -6 }}
                transition={{ duration: 0.18, ease: EASE_OUT }}
                role="alert"
                className="mb-5 rounded-xl bg-red-500/10 border border-red-500/20 px-3.5 py-3 flex items-start gap-2.5"
              >
                <FiAlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <p className="text-xs font-medium text-red-500 leading-relaxed">
                  {passwordChangeError}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleForcedPasswordChange} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-secondary-text mb-1.5">
                Temporary Password
              </label>
              <div className="relative">
                <input
                  type={showCurrentPwd ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter temporary password"
                  className="input-apple !pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPwd((prev) => !prev)}
                  aria-label={showCurrentPwd ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-tertiary-text hover:text-primary-text transition-colors btn-tactile"
                >
                  {showCurrentPwd ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-secondary-text mb-1.5">
                New Password (min. 8 characters)
              </label>
              <div className="relative">
                <input
                  type={showNewPwd ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="input-apple !pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPwd((prev) => !prev)}
                  aria-label={showNewPwd ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-tertiary-text hover:text-primary-text transition-colors btn-tactile"
                >
                  {showNewPwd ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-secondary-text mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPwd ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="input-apple !pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPwd((prev) => !prev)}
                  aria-label={showConfirmPwd ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-tertiary-text hover:text-primary-text transition-colors btn-tactile"
                >
                  {showConfirmPwd ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={passwordChangeLoading}
              className="w-full btn-primary btn-tactile !rounded-xl !py-3 text-sm font-semibold flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
            >
              {passwordChangeLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <>
                  <FiLock className="w-4 h-4" />
                  <span>Update Password &amp; Continue</span>
                </>
              )}
            </button>
          </form>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full mt-4 py-2.5 text-xs font-semibold text-secondary-text hover:text-red-500 transition-colors btn-tactile rounded-xl"
          >
            Sign Out
          </button>
        </motion.div>
      </div>
    );
  }

  const activeNavName = navigation.find((n) => n.href === pathname)?.name || 'Account';

  return (
    <div className="flex min-h-[100dvh] bg-background text-primary-text selection:bg-primary selection:text-white transition-colors duration-200">
      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] lg:hidden"
              onClick={toggleSidebar}
            />
            <motion.div
              initial={{ x: shouldReduceMotion ? 0 : '-100%', opacity: shouldReduceMotion ? 0 : 1 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: shouldReduceMotion ? 0 : '-100%', opacity: shouldReduceMotion ? 0 : 1 }}
              transition={{ duration: shouldReduceMotion ? 0.16 : 0.28, ease: EASE_DRAWER }}
              className="fixed inset-y-0 left-0 z-[110] flex w-72 max-w-[85vw] flex-col bg-surface shadow-[1px_0_0_var(--hairline-border),0_20px_50px_rgba(0,0,0,0.3)] pt-5 pb-4 lg:hidden"
            >
              <div className="px-5 flex items-center justify-between mb-6">
                <Link href="/" className="flex items-center gap-2.5 min-w-0 btn-tactile">
                  <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center overflow-hidden shrink-0">
                    {logoUrl ? (
                      <img src={logoUrl} alt={brandName} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-white font-black italic text-lg">{brandChar}</span>
                    )}
                  </div>
                  <span className="text-lg font-display font-normal text-primary-text tracking-[-0.02em] truncate">
                    {brandName}
                  </span>
                </Link>
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] text-secondary-text hover:text-primary-text transition-colors btn-tactile shrink-0"
                  onClick={toggleSidebar}
                >
                  <FiX className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 px-3 space-y-1 overflow-y-auto">
                <div className="px-3 mb-2 text-[11px] font-semibold text-tertiary-text">
                  Member Menu
                </div>
                {navigation.map((item) => {
                  const isActive = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium btn-tactile ${
                        isActive
                          ? 'bg-primary text-white shadow-sm'
                          : 'text-secondary-text hover:bg-[var(--surface-subtle)] hover:text-primary-text'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}

                {isAdmin && (
                  <div className="pt-4 mt-4 border-t border-[var(--hairline-border)]">
                    <Link
                      href="/admin/dashboard"
                      onClick={() => setSidebarOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold bg-primary/10 text-primary shadow-[0_0_0_1px_var(--hairline-border)] hover:bg-primary hover:text-white btn-tactile"
                    >
                      <FiShield className="w-4 h-4 shrink-0" />
                      <span>Switch to Admin</span>
                    </Link>
                  </div>
                )}
              </div>

              <div className="px-3 pt-4 border-t border-[var(--hairline-border)]">
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-secondary-text hover:bg-red-500/10 hover:text-red-500 w-full btn-tactile"
                >
                  <FiLogOut className="w-4 h-4 shrink-0" />
                  <span>Sign Out</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Static Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col z-20 p-3">
        <div className="surface-card flex flex-col flex-1 rounded-2xl p-4">
          <div className="px-2 mb-7 pt-1">
            <Link href="/" className="flex items-center gap-2.5 min-w-0 btn-tactile">
              <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center overflow-hidden shadow-[0_0_0_1px_rgba(255,255,255,0.14)_inset] shrink-0">
                {logoUrl ? (
                  <img src={logoUrl} alt={brandName} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-white font-black italic text-lg">{brandChar}</span>
                )}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-lg font-display font-normal text-primary-text tracking-[-0.02em] leading-tight truncate">
                  {brandName}
                </span>
                <span className="text-[11px] font-medium text-tertiary-text leading-none mt-0.5">
                  Member Portal
                </span>
              </div>
            </Link>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto">
            <div className="px-3 mb-2 text-[11px] font-semibold text-tertiary-text">
              Workspace
            </div>
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium btn-tactile ${
                    isActive
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-secondary-text hover:bg-[var(--surface-subtle)] hover:text-primary-text'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.name}</span>
                </Link>
              );
            })}

            {isAdmin && (
              <div className="pt-4 mt-4 border-t border-[var(--hairline-border)]">
                <Link
                  href="/admin/dashboard"
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold bg-primary/10 text-primary shadow-[0_0_0_1px_var(--hairline-border)] hover:bg-primary hover:text-white btn-tactile"
                >
                  <FiShield className="w-4 h-4 shrink-0" />
                  <span>Admin Console</span>
                </Link>
              </div>
            )}
          </nav>

          <div className="pt-4 border-t border-[var(--hairline-border)]">
            <button
              onClick={handleSignOut}
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-secondary-text hover:bg-red-500/10 hover:text-red-500 w-full btn-tactile"
            >
              <FiLogOut className="w-4 h-4 shrink-0" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 w-full min-w-0 max-w-full overflow-x-clip">
        <header className="sticky top-0 z-30 flex h-16 flex-shrink-0 navbar-glass !rounded-none !shadow-[0_1px_0_var(--hairline-border)] px-4 sm:px-6 lg:px-8 items-center justify-between w-full min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              className="w-9 h-9 flex items-center justify-center bg-[var(--surface-subtle)] rounded-xl shadow-[0_0_0_1px_var(--hairline-border)] text-secondary-text hover:text-primary-text lg:hidden shrink-0 btn-tactile"
              onClick={toggleSidebar}
            >
              <FiMenu className="w-4 h-4" />
            </button>

            <div className="flex flex-col min-w-0">
              <span className="text-[11px] font-medium text-tertiary-text leading-none mb-1 truncate">
                Member Workspace
              </span>
              <h2 className="text-base sm:text-lg font-semibold text-primary-text tracking-tight leading-none truncate font-sans">
                {activeNavName}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <ThemeToggle />

            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-semibold text-primary-text leading-none mb-1 truncate max-w-[180px]">
                {user?.firstName} {user?.lastName}
              </span>
              <span className="text-[11px] font-medium text-emerald-500 leading-none">
                Verified Member
              </span>
            </div>

            <Link
              href="/dashboard/account"
              aria-label="View account profile"
              className="relative h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-surface shadow-[0_0_0_1px_var(--hairline-border-strong)] p-0.5 overflow-hidden shrink-0 btn-tactile"
            >
              {user?.profileImage ? (
                <img
                  src={getImageUrl(user.profileImage)}
                  alt="Profile"
                  className="w-full h-full object-cover rounded-[10px]"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-primary/10 rounded-[10px] text-primary">
                  <FiUser className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 relative w-full min-w-0 max-w-full overflow-x-clip">
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="mx-auto max-w-6xl w-full min-w-0"
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
