'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import ThemeToggle from '@/app/components/ThemeToggle';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
    FiBarChart2,
    FiGlobe,
    FiKey,
    FiShield,
    FiLogOut,
    FiMenu,
    FiX,
} from 'react-icons/fi';

const NAV_ITEMS = [
    { name: 'Platform Overview', href: '/super-admin/dashboard', icon: FiBarChart2 },
    { name: 'Cooperative Tenants', href: '/super-admin/tenants', icon: FiGlobe },
    { name: 'Override Codes', href: '/super-admin/override-codes', icon: FiKey },
    { name: 'Account Recovery', href: '/super-admin/recovery', icon: FiShield },
];

export default function SuperAdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const pathname = usePathname();
    const { user, loading, logout } = useAuth();
    const router = useRouter();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        if (!loading && (!user || user.role !== 'super-admin')) {
            router.push('/admin/dashboard');
        }
    }, [user, loading, router]);

    useEffect(() => {
        setSidebarOpen(false);
    }, [pathname]);

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 rounded-full border-2 border-amber-500/30 border-t-amber-500 animate-spin" />
                    <p className="text-xs font-medium text-secondary-text">Verifying super admin access...</p>
                </div>
            </div>
        );
    }

    if (!user || user.role !== 'super-admin') {
        return null;
    }

    const currentPage = NAV_ITEMS.find((item) => pathname.startsWith(item.href));

    const SidebarContent = () => (
        <div className="flex flex-col h-full bg-surface border-r border-[var(--hairline-border)]">
            <div className="px-5 h-16 flex items-center justify-between border-b border-[var(--hairline-border)]">
                <Link href="/super-admin/dashboard" className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center text-slate-950 font-bold text-sm shadow-sm">
                        SA
                    </div>
                    <div>
                        <p className="text-sm font-semibold tracking-tight text-primary-text leading-none">
                            Platform Console
                        </p>
                        <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400 mt-1">
                            Super Admin
                        </p>
                    </div>
                </Link>
                <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    className="lg:hidden p-2 rounded-lg text-secondary-text hover:text-primary-text hover:bg-surface-lighter transition-colors"
                    aria-label="Close navigation menu"
                >
                    <FiX className="w-5 h-5" />
                </button>
            </div>

            <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Super Admin Navigation">
                <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-tertiary-text">
                    Administration
                </p>
                {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                                isActive
                                    ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25'
                                    : 'text-secondary-text hover:text-primary-text hover:bg-surface-lighter border border-transparent'
                            }`}
                        >
                            <Icon
                                className={`w-4 h-4 shrink-0 ${
                                    isActive ? 'text-amber-600 dark:text-amber-400' : 'text-tertiary-text'
                                }`}
                            />
                            <span>{item.name}</span>
                        </Link>
                    );
                })}
            </nav>

            <div className="p-3 border-t border-[var(--hairline-border)] space-y-2">
                <div className="px-3 py-2.5 rounded-xl bg-surface-lighter/70 border border-[var(--hairline-border)]">
                    <p className="text-xs font-semibold text-primary-text truncate">
                        {user.firstName} {user.lastName}
                    </p>
                    <p className="text-[11px] text-tertiary-text truncate mt-0.5">{user.email}</p>
                </div>
                <button
                    type="button"
                    onClick={logout}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors btn-tactile"
                >
                    <FiLogOut className="w-4 h-4 shrink-0" />
                    <span>Sign Out</span>
                </button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-background text-primary-text flex relative isolate">
            <div className="pointer-events-none fixed inset-0 -z-10 bg-grid-subtle opacity-75" aria-hidden="true" />
            {/* Desktop Sidebar */}
            <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 z-30">
                <SidebarContent />
            </aside>

            {/* Mobile Drawer */}
            <AnimatePresence>
                {sidebarOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
                            onClick={() => setSidebarOpen(false)}
                            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
                        />
                        <motion.aside
                            initial={{ x: shouldReduceMotion ? 0 : '-100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: shouldReduceMotion ? 0 : '-100%' }}
                            transition={
                                shouldReduceMotion
                                    ? { duration: 0 }
                                    : { type: 'spring', bounce: 0, duration: 0.3 }
                            }
                            className="fixed inset-y-0 left-0 w-72 max-w-[85vw] z-50 lg:hidden shadow-2xl"
                        >
                            <SidebarContent />
                        </motion.aside>
                    </>
                )}
            </AnimatePresence>

            {/* Main Content */}
            <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
                <header className="navbar-glass sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between border-b border-[var(--hairline-border)]">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden p-2 -ml-2 rounded-xl text-secondary-text hover:text-primary-text hover:bg-surface-lighter transition-colors"
                            aria-label="Open navigation menu"
                        >
                            <FiMenu className="w-5 h-5" />
                        </button>
                        <div className="min-w-0">
                            <p className="text-xs font-medium text-tertiary-text hidden sm:block">
                                Super Admin Console
                            </p>
                            <h2 className="text-sm sm:text-base font-semibold tracking-tight text-primary-text truncate">
                                {currentPage?.name || 'Platform Console'}
                            </h2>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            Root Access
                        </span>
                        <ThemeToggle />
                    </div>
                </header>

                <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
                    {children}
                </main>
            </div>
        </div>
    );
}
