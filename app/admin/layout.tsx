'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import axios from 'axios';
import {
  FaHome,
  FaUsers,
  FaMoneyBillWave,
  FaChartLine,
  FaSignOutAlt,
  FaUserCircle,
  FaBars,
  FaFileAlt,
  FaHandshake,
  FaBullhorn
} from 'react-icons/fa';
import { useAuth } from '@/app/context/AuthContext';
import { useTenant } from '@/app/context/TenantContext';
import { getImageUrl } from '@/app/utils/imageUtils';
import { FaCog, FaSun, FaMoon } from 'react-icons/fa';
import ThemeToggle from '@/app/components/ThemeToggle';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, isMainAdmin, loading, logout } = useAuth();
  const { tenant } = useTenant();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [billingInfo, setBillingInfo] = useState<any>(null);
  const [initializingPay, setInitializingPay] = useState(false);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      router.push('/auth/login');
    }
  }, [loading, user, router]);

  // Subscription suspension guard & billing banner data
  // Check billing status after the user is confirmed as admin.
  // The /admin/suspended page is excluded to prevent an infinite loop.
  useEffect(() => {
    if (loading || !user || user.role !== 'admin') return;
    if (pathname === '/admin/suspended') return; // Already on the payment wall

    const checkSubscription = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data.billing) {
          setBillingInfo(res.data.billing);
        }
        if (res.data.billing?.subscriptionStatus === 'suspended') {
          router.push('/admin/suspended');
        }
      } catch {
        // If stats fetch fails, don't block access — backend will enforce via 402
      }
    };

    checkSubscription();
  }, [loading, user, pathname, router]);

  const handlePayFromBanner = async () => {
    try {
      setInitializingPay(true);
      const token = localStorage.getItem('token');
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/billing/initialize`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.checkoutUrl) {
        window.location.href = res.data.checkoutUrl;
      }
    } catch (err) {
      console.error('Banner billing init failed:', err);
    } finally {
      setInitializingPay(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-center">
          <FaChartLine className="h-10 w-10 text-primary animate-pulse mx-auto mb-4" />
          <p className="text-secondary-text font-medium tracking-widest uppercase text-xs">Authenticating...</p>
        </div>
      </div>
    );
  }

  const handleSignOut = () => {
    logout();
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const navigation = [
    { name: 'Dashboard', href: '/admin/dashboard', icon: FaHome },
    { name: 'Members', href: '/admin/members', icon: FaUsers },
    { name: 'Transactions', href: '/admin/transactions', icon: FaMoneyBillWave },
    { name: 'Pending Payments', href: '/admin/payments/pending', icon: FaFileAlt },
    { name: 'Loans', href: '/admin/loans', icon: FaHandshake },
    { name: 'Reports', href: '/admin/reports', icon: FaChartLine },
    { name: 'Announcements', href: '/admin/announcements', icon: FaBullhorn },
    { name: 'Settings', href: '/admin/settings', icon: FaCog },
    { name: 'Account', href: '/admin/account', icon: FaUserCircle },
  ];

  return (
    <div className="min-h-[100dvh] bg-background text-primary-text selection:bg-primary selection:text-white transition-colors duration-200">
      <div className="fixed inset-0 z-0 bg-[var(--mesh-gradient)] opacity-30 pointer-events-none" />
      <div className="noise-overlay" />

      {/* Mobile sidebar */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ease-[var(--ease-out)] ${sidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        role="dialog"
        aria-modal="true"
      >
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={toggleSidebar} aria-hidden="true"></div>

        <div className={`fixed inset-y-0 left-0 flex w-full max-w-xs flex-col glass-card border-r border-border pt-5 pb-4 transition-transform duration-300 ease-[var(--ease-drawer)] ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="px-6 mb-8 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {tenant?.branding?.logoUrl ? (
                <img src={tenant.branding.logoUrl} alt="Logo" className="h-10 w-auto" />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/40 flex items-center justify-center">
                  <FaHome className="text-primary" />
                </div>
              )}
              <div className="text-xl font-black tracking-tighter text-primary-text truncate max-w-[150px]">{tenant?.name || 'Admin'}</div>
            </div>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-surface border border-border text-primary-text"
              onClick={toggleSidebar}
            >
              <span className="sr-only">Close sidebar</span>
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="mt-2 h-0 flex-1 overflow-y-auto px-4 custom-scrollbar">
            <nav className="space-y-2">
              {navigation.map((item) => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`group flex items-center rounded-2xl px-4 py-3.5 text-sm font-bold transition-all duration-300 ${isActive
                        ? 'bg-primary text-white shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                        : 'text-secondary-text hover:text-primary-text hover:bg-surface'
                      }`}
                  >
                    <item.icon className={`mr-3 h-5 w-5 transition-colors ${isActive ? 'text-white' : 'text-tertiary-text group-hover:text-primary-text'}`} aria-hidden="true" />
                    {item.name}
                  </Link>
                );
              })}

              <div className="pt-4 mt-4 border-t border-border/50">
                <Link
                  href="/dashboard"
                  onClick={() => setSidebarOpen(false)}
                  className="group flex items-center rounded-2xl px-4 py-3.5 text-sm font-black bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-white transition-all duration-500 shadow-lg shadow-primary/5"
                >
                  <FaUserCircle className="mr-3 h-5 w-5" />
                  Member Hub
                </Link>
              </div>

              <div className="pt-4 mt-4 border-t border-border">
                <button
                  onClick={handleSignOut}
                  className="w-full group flex items-center rounded-2xl px-4 py-3.5 text-sm font-bold text-red-500/80 hover:text-red-400 hover:bg-red-500/10 transition-all duration-300"
                >
                  <FaSignOutAlt className="mr-3 h-5 w-5" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            </nav>
          </div>
        </div>
      </div>

      {/* Static sidebar for desktop */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-72 lg:flex-col z-20">
        <div className="flex min-h-0 flex-1 flex-col glass-card border-r border-border m-4 rounded-[2.5rem]">
          <div className="flex flex-1 flex-col overflow-y-auto pt-8 pb-4 px-6 custom-scrollbar">
            <div className="flex flex-col items-center mb-10">
              <div className="relative mb-4">
                <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full" />
                {tenant?.branding?.logoUrl ? (
                  <img src={tenant.branding.logoUrl} alt="Logo" className="relative h-16 w-auto object-contain" />
                ) : (
                  <div className="relative w-16 h-16 rounded-[2rem] bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-2xl">
                    <FaHome className="text-white text-3xl" />
                  </div>
                )}
              </div>
              <div className="text-2xl font-black text-primary-text text-center tracking-tighter line-clamp-2 px-2 uppercase leading-none">
                {tenant?.name || 'Admin'}
              </div>
              <div className="mt-2 h-1 w-8 bg-primary rounded-full opacity-50" />
            </div>

            <nav className="flex-1 space-y-1.5 pt-4">
              {navigation.map((item) => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`group flex items-center rounded-2xl px-5 py-4 text-sm font-bold transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.98] ${isActive
                        ? 'bg-primary text-white shadow-[0_0_30px_rgba(245,158,11,0.3)]'
                        : 'text-secondary-text hover:text-primary-text hover:bg-surface'
                      }`}
                  >
                    <item.icon className={`mr-4 h-5 w-5 transition-transform duration-150 ease-[var(--ease-out)] ${isActive ? 'text-white' : 'text-tertiary-text group-hover:text-primary-text group-hover:scale-105'}`} aria-hidden="true" />
                    {item.name}
                  </Link>
                );
              })}

              <div className="pt-6 mt-6 border-t border-border/50">
                <Link
                  href="/dashboard"
                  className="group flex items-center rounded-2xl px-5 py-4 text-sm font-black bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-white transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] shadow-xl shadow-primary/5 active:scale-[0.98]"
                >
                  <FaUserCircle className="mr-4 h-5 w-5" />
                  Member Hub
                </Link>
              </div>
            </nav>

            <div className="mt-auto pt-6 border-t border-border">
              <button
                onClick={handleSignOut}
                className="w-full group flex items-center rounded-2xl px-5 py-4 text-sm font-bold text-red-500/80 hover:text-red-400 hover:bg-red-500/10 transition-all duration-300"
              >
                <FaSignOutAlt className="mr-4 h-5 w-5 opacity-50 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-1 flex-col lg:pl-80 transition-all duration-300 min-w-0 overflow-x-hidden">
        <div className="sticky top-0 z-10 flex h-16 sm:h-20 flex-shrink-0 backdrop-blur-xl border-b border-border bg-background/20 px-3 sm:px-8">
          <button
            type="button"
            className="pr-3 sm:px-4 text-secondary-text hover:text-primary-text lg:hidden transition-colors"
            onClick={toggleSidebar}
          >
            <span className="sr-only">Open sidebar</span>
            <FaBars className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
          </button>

          <div className="flex flex-1 justify-between items-center h-full min-w-0">
            <div className="flex flex-col min-w-0">
              <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-primary/80 leading-none mb-1 truncate">
                {tenant?.name || 'Administrative Portal'}
              </span>
              <h2 className="text-base sm:text-xl font-black text-primary-text tracking-tighter leading-none truncate">
                {navigation.find(n => pathname.startsWith(n.href))?.name || 'Dashboard'}
              </h2>
            </div>

            <div className="flex items-center gap-3 sm:gap-6 shrink-0">
              <ThemeToggle />
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-tertiary-text text-[9px] sm:text-[10px] font-black uppercase tracking-widest leading-none mb-1">Welcome back</span>
                <span className="text-xs sm:text-sm font-bold text-primary-text leading-none capitalize">{user?.firstName} {user?.lastName}</span>
              </div>
              <Link href="/admin/account" className="relative group">
                <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative h-9 w-9 sm:h-12 sm:w-12 rounded-xl sm:rounded-2xl bg-surface border border-border p-0.5 overflow-hidden transition-transform duration-500 group-hover:scale-105">
                  {user?.profileImage ? (
                    <img src={getImageUrl(user.profileImage)} alt="Profile" className="h-full w-full object-cover rounded-lg sm:rounded-xl" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-primary/10">
                      <FaUserCircle className="h-6 w-6 sm:h-8 sm:w-8 text-primary" />
                    </div>
                  )}
                </div>
              </Link>
            </div>
          </div>
        </div>

        <main className="flex-1 relative z-10 w-full min-w-0 overflow-x-hidden">
          {billingInfo && pathname !== '/admin/suspended' && (
            <>
              {(billingInfo.subscriptionStatus === 'grace_period' || (billingInfo.tier !== 'free' && billingInfo.platformDues > 0)) && (
                <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 sm:px-8 py-3">
                  <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="text-xs sm:text-sm text-amber-200 font-medium">
                      <span className="font-black uppercase tracking-wider text-amber-400 mr-2">
                        {billingInfo.subscriptionStatus === 'grace_period' ? 'Grace Period Active:' : 'Payment Due:'}
                      </span>
                      Your cooperative has <strong>{billingInfo.memberCount}</strong> active members (free limit: {billingInfo.freeThreshold ?? 30}).{' '}
                      Monthly service due: <strong>₦{(billingInfo.platformDues || 0).toLocaleString()}</strong>.
                      {billingInfo.gracePeriodUntil && (
                        <> Grace ends {new Date(billingInfo.gracePeriodUntil).toLocaleDateString('en-GB')}.</>
                      )}
                    </div>
                    {isMainAdmin ? (
                      <button
                        onClick={handlePayFromBanner}
                        disabled={initializingPay}
                        className="shrink-0 bg-amber-500 hover:bg-amber-400 text-black font-black text-xs uppercase tracking-wider px-4 py-2 rounded-xl transition-colors disabled:opacity-50"
                      >
                        {initializingPay ? 'Connecting...' : 'Pay Now'}
                      </button>
                    ) : (
                      <span className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-amber-400">
                        Notify Main Admin to Pay
                      </span>
                    )}
                  </div>
                </div>
              )}
              {billingInfo.tier === 'free' && billingInfo.memberCount >= 28 && billingInfo.memberCount <= (billingInfo.freeThreshold ?? 30) && (
                <div className="bg-primary/10 border-b border-primary/20 px-4 sm:px-8 py-2.5">
                  <div className="max-w-7xl mx-auto text-xs text-primary-text font-medium">
                    <span className="font-black uppercase tracking-wider text-primary mr-2">Free Tier Limit:</span>
                    You have <strong>{billingInfo.memberCount}/{billingInfo.freeThreshold ?? 30}</strong> free active members. Adding member #{(billingInfo.freeThreshold ?? 30) + 1} activates monthly billing (₦{billingInfo.memberMonthlyRate ?? 300}/member).
                  </div>
                </div>
              )}
            </>
          )}
          <div className="py-4 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full min-w-0">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}