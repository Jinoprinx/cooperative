'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { FiArrowLeft } from 'react-icons/fi';
import { useTenant } from '@/app/context/TenantContext';
import ThemeToggle from '@/app/components/ThemeToggle';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  linkText?: string;
  linkHref?: string;
  maxWidth?: 'md' | 'lg';
  children: React.ReactNode;
}

export default function AuthLayout({
  title,
  subtitle,
  linkText,
  linkHref,
  maxWidth = 'md',
  children,
}: AuthLayoutProps) {
  const { tenant } = useTenant();
  const shouldReduceMotion = useReducedMotion();

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
  const logoUrl = tenant?.branding?.logoUrl;
  const logoChar = tenant?.name ? tenant.name.charAt(0).toUpperCase() : 'C';
  const brandName = tenant?.name || 'Cooperatives.io';
  const containerWidth = maxWidth === 'lg' ? 'max-w-lg' : 'max-w-md';

  const content = (
    <div className="relative min-h-[100dvh] flex flex-col bg-background text-primary-text overflow-x-hidden selection:bg-primary selection:text-white">
      {/* Subtle architectural grid & tenant-tinted radial wash */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-grid-subtle opacity-80" />
        <div
          className="absolute inset-x-0 top-0 h-[460px]"
          style={{
            background: tenant
              ? 'radial-gradient(ellipse 75% 55% at 50% 0%, color-mix(in srgb, var(--primary-color) 14%, transparent), transparent 72%)'
              : undefined,
          }}
        />
        {!tenant && <div className="absolute inset-x-0 top-0 h-[460px] hero-gradient opacity-80" />}
      </div>

      {/* Top Navigation */}
      <header className="relative z-10 w-full">
        <div className="container mx-auto px-4 max-w-6xl py-5 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-secondary-text hover:text-primary-text transition-colors duration-150 btn-tactile py-1.5 px-3 rounded-full bg-surface/60 shadow-[0_0_0_1px_var(--hairline-border)] backdrop-blur-md"
          >
            <FiArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>

          <ThemeToggle />
        </div>
      </header>

      {/* Main Centered Auth Card */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12">
        <motion.div
          initial={
            shouldReduceMotion
              ? { opacity: 0 }
              : { opacity: 0, y: 10, scale: 0.98 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={
            shouldReduceMotion
              ? { duration: 0.16 }
              : { type: 'spring', bounce: 0, duration: 0.35 }
          }
          className={`w-full ${containerWidth}`}
        >
          <div className="surface-card p-6 sm:p-8 rounded-2xl">
            <div className="text-center mb-7">
              <Link href="/" className="inline-flex items-center gap-2.5 mb-6 btn-tactile">
                <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center overflow-hidden shadow-[0_0_0_1px_rgba(255,255,255,0.16)_inset,0_6px_18px_-6px_var(--primary-color)] shrink-0">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={`${brandName} logo`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-white font-black italic text-xl tracking-tighter">
                      {logoChar}
                    </span>
                  )}
                </div>
                <span className="text-xl font-display font-normal text-primary-text tracking-[-0.02em]">
                  {brandName}
                </span>
              </Link>

              <h1 className="font-display font-normal text-2xl sm:text-3xl tracking-[-0.02em] text-primary-text mb-2 text-balance">
                {title}
              </h1>
              <p className="text-xs sm:text-sm text-secondary-text">
                {subtitle}
                {linkHref && linkText && (
                  <Link
                    href={linkHref}
                    className="text-primary font-semibold hover:underline ml-1.5"
                  >
                    {linkText}
                  </Link>
                )}
              </p>
            </div>

            <div className="relative">{children}</div>
          </div>

          <p className="mt-6 text-center text-xs text-tertiary-text">
            &copy; {new Date().getFullYear()} {brandName}
          </p>
        </motion.div>
      </main>
    </div>
  );

  // Only initialize Google OAuth on the main domain where Google login is actually used.
  // On tenant subdomains, the "Sign in with Google" button redirects to the main domain,
  // so the Google SDK should NOT load on subdomains (their origins aren't whitelisted).
  if (!tenant && googleClientId) {
    return <GoogleOAuthProvider clientId={googleClientId}>{content}</GoogleOAuthProvider>;
  }

  return content;
}
