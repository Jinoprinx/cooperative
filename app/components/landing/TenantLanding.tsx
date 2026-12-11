'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import {
  FiArrowRight,
  FiBookOpen,
  FiCheck,
  FiCreditCard,
  FiExternalLink,
  FiGlobe,
  FiShield,
  FiUsers,
} from 'react-icons/fi';
import type { IconType } from 'react-icons';
import Navbar from '@/app/components/Navbar';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

interface CapabilityItem {
  icon: IconType;
  title: string;
  description: string;
  badge: string;
}

function CapabilityCard({ item }: { item: CapabilityItem }) {
  const shouldReduceMotion = useReducedMotion();
  const [isHovered, setIsHovered] = useState(false);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 240, damping: 28 });
  const springY = useSpring(mouseY, { stiffness: 240, damping: 28 });
  const sheen = useMotionTemplate`radial-gradient(240px circle at ${springX}px ${springY}px, color-mix(in srgb, var(--primary-color) 10%, transparent), transparent 72%)`;

  const Icon = item.icon;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerEnter={(e) => {
        if (!shouldReduceMotion && e.pointerType === 'mouse') {
          const rect = e.currentTarget.getBoundingClientRect();
          mouseX.jump(e.clientX - rect.left);
          mouseY.jump(e.clientY - rect.top);
          setIsHovered(true);
        }
      }}
      onPointerLeave={() => setIsHovered(false)}
      className="surface-card-interactive relative overflow-hidden p-6 flex flex-col"
    >
      {!shouldReduceMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            background: sheen,
            opacity: isHovered ? 1 : 0,
          }}
        />
      )}

      <div className="relative z-10 flex items-center justify-between gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5" />
        </div>
        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold text-secondary-text bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] tabular-nums">
          {item.badge}
        </span>
      </div>
      <h2 className="relative z-10 text-lg font-semibold text-primary-text mb-2 font-sans tracking-tight">
        {item.title}
      </h2>
      <p className="relative z-10 text-sm text-secondary-text leading-relaxed">
        {item.description}
      </p>
    </div>
  );
}

interface TenantLandingProps {
  tenant: {
    id?: string;
    _id?: string;
    name: string;
    subdomain: string;
    branding?: {
      logoUrl?: string;
      primaryColor?: string;
      accentColor?: string;
      fontFamily?: string;
    };
    settings?: {
      registrationOpen?: boolean;
      loanRules?: {
        maxApprovalAmount?: number;
        interestRate?: number;
        deductInterestAtSource?: boolean;
      };
    };
  };
  user: {
    firstName?: string;
    lastName?: string;
    email?: string;
  } | null;
  onVisitMainSite: () => void;
}

export default function TenantLanding({
  tenant,
  user,
  onVisitMainSite,
}: TenantLandingProps) {
  const shouldReduceMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heroOffset = shouldReduceMotion ? 0 : 12;

  const isRegistrationOpen = tenant.settings?.registrationOpen !== false;
  const interestRate = tenant.settings?.loanRules?.interestRate;
  const logoUrl = tenant.branding?.logoUrl;
  const logoChar = tenant.name ? tenant.name.charAt(0).toUpperCase() : 'C';

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyPortalLink = async () => {
    try {
      const url = typeof window !== 'undefined' ? window.location.origin : `https://${tenant.subdomain}.cooperatives.io`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted contexts; fail silently
    }
  };

  const capabilities: CapabilityItem[] = [
    {
      icon: FiCreditCard,
      title: 'Savings & Contributions',
      description:
        'Track monthly thrift savings, share capital, and instant verifiable receipts for every deposit.',
      badge: 'Verified Receipts',
    },
    {
      icon: FiUsers,
      title: 'Loans & Surety',
      description:
        'Apply for member loans, review guarantor requests, and follow your repayment schedule in real time.',
      badge:
        interestRate != null ? `${interestRate}% Interest Rate` : 'Digital Approval',
    },
    {
      icon: FiBookOpen,
      title: 'Real-Time Ledger',
      description:
        'Transparent access to your complete transaction history, loan balances, and account statements anytime.',
      badge: 'Audit Ready',
    },
  ];

  return (
    <div className="relative min-h-screen bg-background text-primary-text overflow-x-hidden selection:bg-primary selection:text-white flex flex-col">
      <Navbar />

      <main className="relative flex-1 flex flex-col">
        {/* Subtle Architectural Grid & Tenant-Tinted Radial Wash */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-grid-subtle opacity-80" />
          <div
            className="absolute inset-x-0 top-0 h-[520px]"
            style={{
              background:
                'radial-gradient(ellipse 75% 55% at 50% 0%, color-mix(in srgb, var(--primary-color) 14%, transparent), transparent 72%)',
            }}
          />
        </div>

        {/* Branded Hero */}
        <section className="relative z-10 pt-28 pb-14 sm:pt-36 sm:pb-20">
          <div className="container mx-auto px-4 max-w-5xl">
            <div className="max-w-3xl mx-auto text-center">
              {/* Materialize Cooperative Emblem */}
              <motion.div
                initial={{
                  opacity: 0,
                  scale: shouldReduceMotion ? 1 : 0.92,
                  filter: shouldReduceMotion ? 'none' : 'blur(4px)',
                }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0.16 }
                    : { type: 'spring', bounce: 0, duration: 0.35 }
                }
                className="flex justify-center mb-6"
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary flex items-center justify-center overflow-hidden shadow-[0_0_0_1px_rgba(255,255,255,0.16)_inset,0_12px_32px_-12px_var(--primary-color)]">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={`${tenant.name} emblem`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-white font-black italic text-3xl sm:text-4xl tracking-tighter">
                      {logoChar}
                    </span>
                  )}
                </div>
              </motion.div>

              {/* Status Pill Row */}
              <motion.div
                initial={{ opacity: 0, y: heroOffset }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.35,
                  delay: shouldReduceMotion ? 0 : 0.04,
                  ease: EASE_OUT,
                }}
                className="flex flex-wrap items-center justify-center gap-2.5 mb-6"
              >
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-primary bg-primary/10 rounded-full shadow-[0_0_0_1px_var(--hairline-border)]">
                  <FiShield className="w-3.5 h-3.5" />
                  Official Member Portal
                </span>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-secondary-text bg-surface/90 rounded-full shadow-[0_0_0_1px_var(--hairline-border)]">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isRegistrationOpen ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                  {isRegistrationOpen ? 'Open for Registration' : 'Existing Members Only'}
                </span>
              </motion.div>

              {/* Cooperative Title */}
              <motion.h1
                initial={{ opacity: 0, y: heroOffset }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: shouldReduceMotion ? 0 : 0.08,
                  ease: EASE_OUT,
                }}
                className="font-display font-normal text-4xl sm:text-6xl text-primary-text tracking-[-0.03em] leading-[1.06] text-balance mb-5"
              >
                {tenant.name}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: heroOffset }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: shouldReduceMotion ? 0 : 0.12,
                  ease: EASE_OUT,
                }}
                className="text-base sm:text-lg text-secondary-text leading-relaxed max-w-2xl mx-auto text-pretty mb-9"
              >
                Welcome to your cooperative&apos;s digital home. Review your savings ledger, manage loan applications, and track contributions securely in one place.
              </motion.p>

              {/* Tactile CTA Row */}
              <motion.div
                initial={{ opacity: 0, y: heroOffset }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: shouldReduceMotion ? 0 : 0.16,
                  ease: EASE_OUT,
                }}
                className="flex flex-col sm:flex-row items-center justify-center gap-3.5"
              >
                {user ? (
                  <Link href="/dashboard" className="btn-primary w-full sm:w-auto group !py-3 !px-7">
                    Go to Dashboard
                    <FiArrowRight className="w-4 h-4 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5" />
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/auth/login"
                      className="btn-primary w-full sm:w-auto group !py-3 !px-7"
                    >
                      Sign In to Portal
                      <FiArrowRight className="w-4 h-4 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5" />
                    </Link>
                    {isRegistrationOpen && (
                      <Link
                        href="/auth/register"
                        className="btn-secondary w-full sm:w-auto !py-3 !px-7"
                      >
                        Become a Member
                      </Link>
                    )}
                  </>
                )}
              </motion.div>
            </div>
          </div>
        </section>

        {/* Portal Capabilities Grid */}
        <section className="relative z-10 pb-20 flex-1">
          <div className="container mx-auto px-4 max-w-5xl">
            <motion.div
              initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                delay: shouldReduceMotion ? 0 : 0.2,
                ease: EASE_OUT,
              }}
              className="grid grid-cols-1 md:grid-cols-3 gap-5"
            >
              {capabilities.map((item) => (
                <CapabilityCard key={item.title} item={item} />
              ))}
            </motion.div>
          </div>
        </section>

        {/* Portal Footer Bar */}
        <footer className="relative z-10 border-t border-[var(--hairline-border)] py-8">
          <div className="container mx-auto px-4 max-w-5xl flex flex-col sm:flex-row items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleCopyPortalLink}
              title="Copy cooperative portal link"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium text-secondary-text hover:text-primary-text bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] btn-tactile"
            >
              <AnimatePresence mode="wait" initial={false}>
                {copied ? (
                  <motion.span
                    key="copied"
                    initial={{
                      opacity: 0,
                      filter: shouldReduceMotion ? 'none' : 'blur(2px)',
                    }}
                    animate={{ opacity: 1, filter: 'blur(0px)' }}
                    exit={{
                      opacity: 0,
                      filter: shouldReduceMotion ? 'none' : 'blur(2px)',
                    }}
                    transition={{ duration: 0.18, ease: EASE_OUT }}
                    className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold"
                  >
                    <FiCheck className="w-3.5 h-3.5" />
                    <span>Portal link copied</span>
                  </motion.span>
                ) : (
                  <motion.span
                    key="domain"
                    initial={{
                      opacity: 0,
                      filter: shouldReduceMotion ? 'none' : 'blur(2px)',
                    }}
                    animate={{ opacity: 1, filter: 'blur(0px)' }}
                    exit={{
                      opacity: 0,
                      filter: shouldReduceMotion ? 'none' : 'blur(2px)',
                    }}
                    transition={{ duration: 0.18, ease: EASE_OUT }}
                    className="inline-flex items-center gap-2"
                  >
                    <FiGlobe className="w-3.5 h-3.5 text-primary" />
                    <span>{tenant.subdomain}.cooperatives.io</span>
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            <button
              onClick={onVisitMainSite}
              className="inline-flex items-center gap-2 text-xs font-semibold text-secondary-text hover:text-primary-text transition-colors duration-150 btn-tactile px-3 py-1.5 rounded-full"
            >
              <span>Visit Cooperatives.io Main Site</span>
              <FiExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
