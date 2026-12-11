'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';

import { useAuth } from '@/app/context/AuthContext';
import { useTenant } from '@/app/context/TenantContext';
import ThemeToggle from './ThemeToggle';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const { user, logout } = useAuth();
  const { tenant } = useTenant();
  const shouldReduceMotion = useReducedMotion();

  // Dynamic branding logic
  const logoChar = tenant?.name ? tenant.name.charAt(0).toUpperCase() : 'C';
  const coopName = tenant?.name || 'Coop';
  const logoUrl = tenant?.branding?.logoUrl;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 16);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <motion.nav
      initial={{ y: shouldReduceMotion ? 0 : -8, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.22, ease: EASE_OUT }}
      className={`fixed top-0 left-0 z-50 w-full transition-[padding] duration-200 ease-[var(--ease-out)] ${
        isScrolled ? 'py-2.5 sm:py-3' : 'py-4 sm:py-5'
      }`}
    >
      <div className="container mx-auto px-4 max-w-6xl">
        <div
          className={`flex items-center justify-between px-3 sm:px-5 py-2.5 rounded-2xl transition-[background-color,box-shadow,backdrop-filter] duration-200 ease-[var(--ease-out)] ${
            isScrolled
              ? 'navbar-glass'
              : 'bg-transparent shadow-[0_0_0_1px_transparent]'
          }`}
        >
          <Link
            href="/"
            className="flex items-center gap-2.5 group btn-tactile min-w-0"
          >
            <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center shadow-[0_0_0_1px_rgba(255,255,255,0.14)_inset,0_4px_12px_rgba(0,0,0,0.12)] overflow-hidden shrink-0 transition-transform duration-200 ease-[var(--ease-out)] group-hover:scale-[1.03]">
              {logoUrl ? (
                <img src={logoUrl} alt={`${coopName} logo`} className="w-full h-full object-cover" />
              ) : (
                <span className="text-white font-black italic text-xl tracking-tighter">{logoChar}</span>
              )}
            </div>
            <span className="text-lg sm:text-xl font-display font-normal text-primary-text tracking-[-0.02em] truncate group-hover:text-primary transition-colors duration-150">
              {coopName}
            </span>
          </Link>

          {!tenant && (
            <div className="hidden lg:flex items-center gap-8">
              {[
                { label: 'Features', href: '#features' },
                { label: 'Process', href: '#process' },
                { label: 'About', href: '#about' },
              ].map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="text-sm font-medium text-secondary-text hover:text-primary-text transition-colors duration-150 btn-tactile"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggle />

            {user ? (
              <>
                <button
                  onClick={logout}
                  className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-secondary-text hover:text-primary-text rounded-full btn-tactile"
                >
                  Log out
                </button>
                <Link
                  href="/dashboard"
                  className="btn-primary text-xs sm:text-sm !px-4 sm:!px-5 !py-2 shadow-sm"
                >
                  <span className="max-w-[120px] sm:max-w-none truncate">
                    {user.firstName ? `${user.firstName}'s Dashboard` : 'Dashboard'}
                  </span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href={tenant ? '/auth/login' : '/tenant-select'}
                  className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-secondary-text hover:text-primary-text rounded-full btn-tactile"
                >
                  Log in
                </Link>
                <Link
                  href={tenant ? '/auth/register' : '/tenant-select'}
                  className="btn-primary text-xs sm:text-sm !px-4 sm:!px-5 !py-2 shadow-sm"
                >
                  {tenant ? 'Join now' : 'Get Started'}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.nav>
  );
};

export default Navbar;
