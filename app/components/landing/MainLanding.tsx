'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  FiArrowRight,
  FiCheckCircle,
  FiCreditCard,
  FiFileText,
  FiLayers,
  FiLock,
  FiShield,
  FiTrendingUp,
  FiUsers,
} from 'react-icons/fi';
import Navbar from '@/app/components/Navbar';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const TAB_ORDER = ['ledger', 'loans', 'members'] as const;
const STEP_DELAYS = [0, 0.06, 0.11] as const;

type PreviewTab = (typeof TAB_ORDER)[number];
type SnapshotPeriod = 'monthly' | 'quarterly';

interface MainLandingProps {
  user: {
    firstName?: string;
    lastName?: string;
    email?: string;
  } | null;
}

const PILLARS = [
  { label: 'Zero-Paperwork KYC', detail: 'Digital profiles & verification' },
  { label: 'Automated Paystack & Receipt Ledger', detail: 'Instant reconciliation' },
  { label: 'Guarantor & Surety Workflows', detail: 'Multi-step loan sign-off' },
  { label: 'Isolated Multi-Tenant Portals', detail: 'Dedicated cooperative subdomains' },
];

const FEATURES = [
  {
    icon: FiUsers,
    title: 'Digital Identity',
    description:
      'Onboard members in minutes with paperless profiles, unique society IDs, and structured KYC records.',
    tone: 'bg-blue-500/10 text-blue-500 dark:text-blue-400',
  },
  {
    icon: FiCreditCard,
    title: 'Automated Ledger',
    description:
      'Replace manual spreadsheets with verifiable digital receipts, share capital tracking, and instant balances.',
    tone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  {
    icon: FiLayers,
    title: 'Paperless Lending',
    description:
      'Run loan applications, guarantor approvals, and repayment schedules through one transparent pipeline.',
    tone: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  {
    icon: FiFileText,
    title: 'Instant Audits',
    description:
      'Export clean financial statements and member payment ledgers whenever leadership or regulators ask.',
    tone: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
  },
];

const STEPS = [
  {
    id: '01',
    title: 'Instant Digital Setup',
    description:
      'Launch your cooperative portal with your own subdomain, branding, and contribution rules in minutes.',
  },
  {
    id: '02',
    title: 'Automated Operations',
    description:
      'Collect thrift savings, verify uploaded receipts or Paystack payments, and route surety requests automatically.',
  },
  {
    id: '03',
    title: 'Transparent Growth',
    description:
      'Give every member and committee officer real-time clarity across balances, loans, and treasury health.',
  },
];

const SNAPSHOT_DATA: Record<
  SnapshotPeriod,
  {
    amountValue: number;
    delta: string;
    deltaLabel: string;
    disbursed: string;
    ceiling: string;
    ratio: number;
    uptime: string;
    units: string;
  }
> = {
  monthly: {
    amountValue: 124592,
    delta: '+12.50%',
    deltaLabel: 'Monthly Delta',
    disbursed: '₦7,800 Released',
    ceiling: '₦10k Ceiling',
    ratio: 0.78,
    uptime: '99.98%',
    units: '12.8k',
  },
  quarterly: {
    amountValue: 384120,
    delta: '+28.40%',
    deltaLabel: 'Quarterly Delta',
    disbursed: '₦25,200 Released',
    ceiling: '₦30k Ceiling',
    ratio: 0.84,
    uptime: '99.99%',
    units: '14.2k',
  },
};

function SpringCurrency({ value }: { value: number }) {
  const shouldReduceMotion = useReducedMotion();
  const spring = useSpring(value, { stiffness: 260, damping: 30, bounce: 0 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (shouldReduceMotion) {
      spring.jump(value);
      setDisplay(value);
    } else {
      spring.set(value);
    }
  }, [value, shouldReduceMotion, spring]);

  useMotionValueEvent(spring, 'change', (latest) => {
    setDisplay(Math.round(latest));
  });

  return (
    <>
      ₦{display.toLocaleString('en-NG')}
      <span className="text-tertiary-text font-medium">.00</span>
    </>
  );
}

export default function MainLanding({ user }: MainLandingProps) {
  const [{ tab: activeTab, direction }, setTabState] = useState<{
    tab: PreviewTab;
    direction: number;
  }>({ tab: 'ledger', direction: 1 });
  const [period, setPeriod] = useState<SnapshotPeriod>('monthly');
  const shouldReduceMotion = useReducedMotion();

  const previewRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: previewRef,
    offset: ['start end', 'start 0.65'],
  });
  const previewScale = useTransform(scrollYProgress, [0, 1], [0.97, 1]);
  const previewOpacity = useTransform(scrollYProgress, [0, 1], [0.92, 1]);

  const activeTabIndex = TAB_ORDER.indexOf(activeTab);
  const snapshot = SNAPSHOT_DATA[period];
  const heroOffset = shouldReduceMotion ? 0 : 12;

  const handleSelectTab = (nextTab: PreviewTab) => {
    if (nextTab === activeTab) return;
    const nextIndex = TAB_ORDER.indexOf(nextTab);
    setTabState({
      tab: nextTab,
      direction: nextIndex > activeTabIndex ? 1 : -1,
    });
  };

  const tabTransition = shouldReduceMotion
    ? { duration: 0.16 }
    : { type: 'spring' as const, bounce: 0, duration: 0.32 };

  return (
    <div className="relative min-h-screen bg-background text-primary-text overflow-x-hidden selection:bg-primary selection:text-white">
      <Navbar />

      <main>
        {/* Hero Section */}
        <section className="relative pt-28 pb-16 sm:pt-36 sm:pb-24">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute inset-0 bg-grid-subtle opacity-80" />
            <div className="absolute inset-x-0 top-0 h-[480px] hero-gradient opacity-85" />
          </div>

          <div className="container relative z-10 mx-auto px-4 max-w-6xl">
            <div className="max-w-3xl mx-auto text-center">
              <motion.div
                initial={{ opacity: 0, y: heroOffset }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 mb-6 text-xs font-semibold text-secondary-text bg-surface/90 rounded-full shadow-[0_0_0_1px_var(--hairline-border)] backdrop-blur-md"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>Paperless Operating System for Cooperatives</span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: heroOffset }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: shouldReduceMotion ? 0 : 0.05, ease: EASE_OUT }}
                className="font-display font-normal text-4xl sm:text-6xl lg:text-[4.5rem] text-primary-text tracking-[-0.03em] leading-[1.05] text-balance mb-6"
              >
                Collective banking,{' '}
                <span className="text-primary">engineered</span> for modern societies.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: heroOffset }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: shouldReduceMotion ? 0 : 0.1, ease: EASE_OUT }}
                className="text-base sm:text-lg text-secondary-text leading-relaxed max-w-2xl mx-auto text-pretty mb-9"
              >
                Streamline member savings, automate loan approvals and guarantor workflows, and maintain an audit-ready ledger from one dedicated cooperative portal.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: heroOffset }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: shouldReduceMotion ? 0 : 0.14, ease: EASE_OUT }}
                className="flex flex-col sm:flex-row items-center justify-center gap-3.5"
              >
                {user ? (
                  <>
                    <Link href="/dashboard" className="btn-primary w-full sm:w-auto group !py-3 !px-7">
                      Visit Your Dashboard
                      <FiArrowRight className="w-4 h-4 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5" />
                    </Link>
                    <Link href="/dashboard/transactions" className="btn-secondary w-full sm:w-auto !py-3 !px-7">
                      Make a Payment
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/auth/register" className="btn-primary w-full sm:w-auto group !py-3 !px-7">
                      Digitize Your Cooperative
                      <FiArrowRight className="w-4 h-4 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5" />
                    </Link>
                    <Link href="/tenant-select" className="btn-secondary w-full sm:w-auto !py-3 !px-7">
                      Find Your Society
                    </Link>
                  </>
                )}
              </motion.div>
            </div>

            {/* Interactive Live Platform Preview with scroll-linked depth */}
            <motion.div
              ref={previewRef}
              initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: shouldReduceMotion ? 0 : 0.18, ease: EASE_OUT }}
              className="mt-14 sm:mt-16 max-w-5xl mx-auto"
            >
              <motion.div
                style={
                  shouldReduceMotion
                    ? undefined
                    : { scale: previewScale, opacity: previewOpacity, transformOrigin: 'center top' }
                }
                className="surface-card overflow-hidden"
              >
                {/* Browser Chrome / Tab Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[var(--hairline-border)] bg-[var(--surface-subtle)]">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500/60" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500/60" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/60" />
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium text-secondary-text bg-surface/80 shadow-[0_0_0_1px_var(--hairline-border)]">
                      <FiLock className="w-3 h-3 text-emerald-500" />
                      <span>society.cooperatives.io/dashboard</span>
                    </div>
                  </div>

                  {/* Interactive Preview Switcher with critically damped sliding thumb */}
                  <div
                    role="tablist"
                    aria-label="Platform preview views"
                    className="relative grid grid-cols-3 p-1 rounded-xl bg-surface/80 shadow-[0_0_0_1px_var(--hairline-border)] w-full sm:w-[340px]"
                  >
                    <motion.span
                      aria-hidden="true"
                      initial={false}
                      animate={{ x: `${activeTabIndex * 100}%` }}
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', bounce: 0, duration: 0.32 }
                      }
                      className="absolute left-1 top-1 bottom-1 w-[calc((100%-8px)/3)] rounded-lg bg-primary shadow-sm pointer-events-none"
                    />
                    {(
                      [
                        { id: 'ledger', label: 'Treasury' },
                        { id: 'loans', label: 'Loans' },
                        { id: 'members', label: 'Members' },
                      ] as const
                    ).map((tab) => {
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          role="tab"
                          aria-selected={active}
                          onClick={() => handleSelectTab(tab.id)}
                          className={`relative z-10 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-center btn-tactile ${
                            active
                              ? 'text-white'
                              : 'text-secondary-text hover:text-primary-text'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Preview Body — directional, interruptible */}
                <div className="p-5 sm:p-8 min-h-[300px] relative overflow-hidden">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {activeTab === 'ledger' && (
                      <motion.div
                        key="ledger"
                        initial={{ opacity: 0, x: shouldReduceMotion ? 0 : direction * 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: shouldReduceMotion ? 0 : direction * -18 }}
                        transition={tabTransition}
                        className="space-y-6"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
                          <div className="p-4 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)]">
                            <div className="text-xs font-medium text-secondary-text mb-1">
                              Total Cooperative Pool
                            </div>
                            <div className="text-2xl font-bold tracking-tight text-primary-text">
                              ₦12,450,800.00
                            </div>
                          </div>
                          <div className="p-4 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)]">
                            <div className="text-xs font-medium text-secondary-text mb-1">
                              Monthly Contributions
                            </div>
                            <div className="flex items-baseline gap-2">
                              <span className="text-2xl font-bold tracking-tight text-primary-text">
                                ₦1,840,000
                              </span>
                              <span className="text-xs font-semibold text-emerald-500">+14.2%</span>
                            </div>
                          </div>
                          <div className="p-4 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)]">
                            <div className="text-xs font-medium text-secondary-text mb-1">
                              Active Verified Members
                            </div>
                            <div className="text-2xl font-bold tracking-tight text-primary-text">
                              482
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl overflow-hidden shadow-[0_0_0_1px_var(--hairline-border)] divide-y divide-[var(--hairline-border)]">
                          {[
                            {
                              title: 'Monthly Thrift & Share Capital',
                              member: 'Adebayo Ogunleye · COOP-0142',
                              amount: '+₦45,000.00',
                              status: 'Verified',
                            },
                            {
                              title: 'Paystack Instant Settlement',
                              member: 'Chidinma Nwosu · COOP-0089',
                              amount: '+₦120,000.00',
                              status: 'Verified',
                            },
                            {
                              title: 'Loan Installment #4 of 12',
                              member: 'Ibrahim Musa · COOP-0217',
                              amount: '+₦62,500.00',
                              status: 'Reconciled',
                            },
                          ].map((row) => (
                            <div
                              key={row.member}
                              className="flex items-center justify-between gap-4 px-4 py-3 text-sm bg-surface/40"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-primary-text truncate">
                                  {row.title}
                                </div>
                                <div className="text-xs text-secondary-text truncate">
                                  {row.member}
                                </div>
                              </div>
                              <div className="flex items-center gap-3 shrink-0 tabular-nums">
                                <span className="font-semibold text-primary-text">{row.amount}</span>
                                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                  <FiCheckCircle className="w-3 h-3" />
                                  {row.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    {activeTab === 'loans' && (
                      <motion.div
                        key="loans"
                        initial={{ opacity: 0, x: shouldReduceMotion ? 0 : direction * 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: shouldReduceMotion ? 0 : direction * -18 }}
                        transition={tabTransition}
                        className="space-y-6"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
                          <div className="p-4 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)]">
                            <div className="text-xs font-medium text-secondary-text mb-1">
                              Active Loan Book
                            </div>
                            <div className="text-2xl font-bold tracking-tight text-primary-text">
                              ₦4,820,000.00
                            </div>
                          </div>
                          <div className="p-4 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)]">
                            <div className="text-xs font-medium text-secondary-text mb-1">
                              Approval Queue
                            </div>
                            <div className="text-2xl font-bold tracking-tight text-primary">
                              3 Awaiting
                            </div>
                          </div>
                          <div className="p-4 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)]">
                            <div className="text-xs font-medium text-secondary-text mb-1">
                              On-Time Repayment
                            </div>
                            <div className="text-2xl font-bold tracking-tight text-emerald-500">
                              98.4%
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl overflow-hidden shadow-[0_0_0_1px_var(--hairline-border)] divide-y divide-[var(--hairline-border)]">
                          {[
                            {
                              applicant: 'Funke Adeyemi',
                              detail: '2/2 Sureties Approved · 10 Months',
                              amount: '₦450,000',
                              badge: 'Ready for Disbursement',
                              tone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
                            },
                            {
                              applicant: 'Emeka Okafor',
                              detail: '1/2 Sureties Approved · 6 Months',
                              amount: '₦250,000',
                              badge: 'Awaiting Surety',
                              tone: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
                            },
                            {
                              applicant: 'Zainab Bello',
                              detail: 'Interest Deducted at Source · 12 Months',
                              amount: '₦800,000',
                              badge: 'Active Repayment',
                              tone: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
                            },
                          ].map((loan) => (
                            <div
                              key={loan.applicant}
                              className="flex items-center justify-between gap-4 px-4 py-3 text-sm bg-surface/40"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-primary-text truncate">
                                  {loan.applicant}
                                </div>
                                <div className="text-xs text-secondary-text truncate">
                                  {loan.detail}
                                </div>
                              </div>
                              <div className="flex items-center gap-3 shrink-0 tabular-nums">
                                <span className="font-semibold text-primary-text">{loan.amount}</span>
                                <span
                                  className={`hidden sm:inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${loan.tone}`}
                                >
                                  {loan.badge}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    {activeTab === 'members' && (
                      <motion.div
                        key="members"
                        initial={{ opacity: 0, x: shouldReduceMotion ? 0 : direction * 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: shouldReduceMotion ? 0 : direction * -18 }}
                        transition={tabTransition}
                        className="space-y-6"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
                          <div className="p-4 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)]">
                            <div className="text-xs font-medium text-secondary-text mb-1">
                              Registered Members
                            </div>
                            <div className="text-2xl font-bold tracking-tight text-primary-text">
                              482
                            </div>
                          </div>
                          <div className="p-4 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)]">
                            <div className="text-xs font-medium text-secondary-text mb-1">
                              KYC Verified
                            </div>
                            <div className="text-2xl font-bold tracking-tight text-emerald-500">
                              100%
                            </div>
                          </div>
                          <div className="p-4 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)]">
                            <div className="text-xs font-medium text-secondary-text mb-1">
                              Monthly Participation
                            </div>
                            <div className="text-2xl font-bold tracking-tight text-primary-text">
                              94.6%
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl overflow-hidden shadow-[0_0_0_1px_var(--hairline-border)] divide-y divide-[var(--hairline-border)]">
                          {[
                            {
                              name: 'Adebayo Ogunleye',
                              meta: 'Member ID: COOP-0142 · Joined Jan 2024',
                              savings: '₦640,000.00',
                              role: 'Member',
                            },
                            {
                              name: 'Toluwanimi Bankole',
                              meta: 'Member ID: COOP-0018 · Joined Mar 2022',
                              savings: '₦1,920,500.00',
                              role: 'Committee',
                            },
                            {
                              name: 'Ngozi Eze',
                              meta: 'Member ID: COOP-0304 · Joined Aug 2025',
                              savings: '₦315,000.00',
                              role: 'Member',
                            },
                          ].map((member) => (
                            <div
                              key={member.name}
                              className="flex items-center justify-between gap-4 px-4 py-3 text-sm bg-surface/40"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-primary-text truncate">
                                  {member.name}
                                </div>
                                <div className="text-xs text-secondary-text truncate">
                                  {member.meta}
                                </div>
                              </div>
                              <div className="flex items-center gap-3 shrink-0 tabular-nums">
                                <span className="font-semibold text-primary-text">
                                  {member.savings}
                                </span>
                                <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--surface-subtle)] text-secondary-text shadow-[0_0_0_1px_var(--hairline-border)]">
                                  {member.role}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* Capabilities / Trust Strip */}
        <section className="border-y border-[var(--hairline-border)] bg-[var(--surface-subtle)]">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--hairline-border)]">
              {PILLARS.map((pillar) => (
                <div key={pillar.label} className="py-5 sm:px-6 first:sm:pl-0 last:sm:pr-0">
                  <div className="text-sm font-semibold text-primary-text">{pillar.label}</div>
                  <div className="text-xs text-secondary-text mt-0.5">{pillar.detail}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-20 sm:py-28">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="mb-14 flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <span className="text-primary font-semibold tracking-wide uppercase text-xs mb-3 block">
                  Paperless Core
                </span>
                <h2 className="font-display font-normal text-3xl sm:text-5xl text-primary-text tracking-[-0.03em] leading-[1.08] text-balance">
                  Built for clarity across every naira and member.
                </h2>
              </div>
              <p className="text-secondary-text max-w-sm text-sm sm:text-base leading-relaxed">
                Replace scattered spreadsheets and paper passbooks with one unified system designed for cooperative governance.
              </p>
            </div>

            <motion.div
              initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
            >
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.title} className="surface-card-interactive p-6 flex flex-col">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center mb-6 ${feature.tone}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-semibold text-primary-text mb-2 tracking-tight font-sans">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-secondary-text leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </motion.div>
          </div>
        </section>

        {/* Workflow Section */}
        <section
          id="process"
          className="py-20 sm:py-28 border-y border-[var(--hairline-border)] bg-[var(--surface-subtle)]"
        >
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
              <div className="lg:col-span-6">
                <span className="text-primary font-semibold tracking-wide uppercase text-xs mb-3 block">
                  Workflow
                </span>
                <h2 className="font-display font-normal text-3xl sm:text-5xl text-primary-text mb-10 tracking-[-0.03em] leading-[1.08] text-balance">
                  Go paperless without disrupting your society.
                </h2>

                <div className="space-y-8">
                  {STEPS.map((step, idx) => (
                    <motion.div
                      key={step.id}
                      initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 8 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-60px' }}
                      transition={{
                        duration: 0.3,
                        delay: shouldReduceMotion ? 0 : STEP_DELAYS[idx],
                        ease: EASE_OUT,
                      }}
                      className="flex gap-5"
                    >
                      <div className="flex flex-col items-center">
                        <div className="w-9 h-9 rounded-full bg-surface flex items-center justify-center text-xs font-bold text-primary shadow-[0_0_0_1px_var(--hairline-border)] tabular-nums shrink-0">
                          {step.id}
                        </div>
                        {idx !== STEPS.length - 1 && (
                          <motion.div
                            initial={{ scaleY: shouldReduceMotion ? 1 : 0 }}
                            whileInView={{ scaleY: 1 }}
                            viewport={{ once: true, margin: '-60px' }}
                            transition={{
                              duration: 0.35,
                              delay: shouldReduceMotion ? 0 : STEP_DELAYS[idx] + 0.06,
                              ease: EASE_OUT,
                            }}
                            style={{ transformOrigin: 'top' }}
                            className="w-px flex-1 bg-[var(--hairline-border)] my-2"
                          />
                        )}
                      </div>
                      <div className="pt-1 pb-2">
                        <h3 className="text-lg font-semibold text-primary-text mb-1.5 font-sans tracking-tight">
                          {step.title}
                        </h3>
                        <p className="text-sm text-secondary-text leading-relaxed">
                          {step.description}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.4, delay: shouldReduceMotion ? 0 : 0.06, ease: EASE_OUT }}
                className="lg:col-span-6"
              >
                <div className="surface-card p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                    <div>
                      <div className="text-xs font-semibold text-secondary-text uppercase tracking-wider">
                        Digital Treasury
                      </div>
                      <div className="text-sm text-tertiary-text mt-0.5">
                        Live cooperative allocation summary
                      </div>
                    </div>

                    {/* Segmented control with critically damped sliding thumb */}
                    <div className="relative grid grid-cols-2 p-1 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] w-[190px]">
                      <motion.span
                        aria-hidden="true"
                        initial={false}
                        animate={{ x: period === 'monthly' ? '0%' : '100%' }}
                        transition={
                          shouldReduceMotion
                            ? { duration: 0 }
                            : { type: 'spring', bounce: 0, duration: 0.3 }
                        }
                        className="absolute left-1 top-1 bottom-1 w-[calc((100%-8px)/2)] rounded-lg bg-primary shadow-sm pointer-events-none"
                      />
                      {(['monthly', 'quarterly'] as const).map((option) => (
                        <button
                          key={option}
                          onClick={() => setPeriod(option)}
                          className={`relative z-10 px-3 py-1.5 rounded-lg text-xs font-semibold capitalize text-center btn-tactile ${
                            period === option
                              ? 'text-white'
                              : 'text-secondary-text hover:text-primary-text'
                          }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mb-8 tabular-nums">
                    <div className="text-4xl sm:text-5xl font-bold text-primary-text tracking-tight mb-3">
                      <SpringCurrency value={snapshot.amountValue} />
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                        <FiTrendingUp className="w-3.5 h-3.5" />
                        {snapshot.delta}
                      </span>
                      <span className="text-xs font-medium text-secondary-text">
                        {snapshot.deltaLabel}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] mb-4">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-xs font-semibold text-secondary-text">
                        Automated Disbursements
                      </span>
                      <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2.5 py-0.5 rounded-full">
                        Authorized
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-surface rounded-full overflow-hidden shadow-[0_0_0_1px_var(--hairline-border)_inset]">
                      <motion.div
                        initial={false}
                        animate={{ scaleX: snapshot.ratio }}
                        transition={
                          shouldReduceMotion
                            ? { duration: 0 }
                            : { type: 'spring', bounce: 0, duration: 0.4 }
                        }
                        style={{ transformOrigin: 'left' }}
                        className="h-full w-full bg-primary rounded-full"
                      />
                    </div>
                    <div className="flex justify-between mt-2.5 text-xs text-secondary-text font-medium tabular-nums">
                      <span>{snapshot.disbursed}</span>
                      <span>{snapshot.ceiling}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 tabular-nums">
                    <div className="p-4 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)]">
                      <div className="text-xs font-medium text-secondary-text mb-1">
                        System Uptime
                      </div>
                      <div className="text-xl font-bold text-primary-text">{snapshot.uptime}</div>
                    </div>
                    <div className="p-4 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)]">
                      <div className="text-xs font-medium text-secondary-text mb-1">
                        Active Units
                      </div>
                      <div className="text-xl font-bold text-primary-text">{snapshot.units}</div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* About / Closing CTA Section */}
        <section id="about" className="py-20 sm:py-28">
          <div className="container mx-auto px-4 max-w-6xl">
            <motion.div
              initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
              className="surface-card relative overflow-hidden p-8 sm:p-14 text-center"
            >
              <div className="pointer-events-none absolute inset-0 hero-gradient opacity-50" />
              <div className="relative z-10 max-w-2xl mx-auto">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold text-primary bg-primary/10 mb-5">
                  <FiShield className="w-3.5 h-3.5" />
                  <span>Built for Cooperative Trust</span>
                </div>
                <h2 className="font-display font-normal text-3xl sm:text-5xl text-primary-text tracking-[-0.03em] leading-[1.08] text-balance mb-4">
                  Built for cooperatives that outgrew spreadsheets.
                </h2>
                <p className="text-sm sm:text-base text-secondary-text leading-relaxed mb-8 text-pretty">
                  Every society gets an isolated portal with custom branding, strict loan &amp; surety controls, and transparent records that members can verify anytime.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
                  {user ? (
                    <Link href="/dashboard" className="btn-primary w-full sm:w-auto !py-3 !px-7">
                      Open Your Dashboard
                      <FiArrowRight className="w-4 h-4" />
                    </Link>
                  ) : (
                    <>
                      <Link
                        href="/auth/register"
                        className="btn-primary w-full sm:w-auto !py-3 !px-7"
                      >
                        Register Your Cooperative
                        <FiArrowRight className="w-4 h-4" />
                      </Link>
                      <Link
                        href="/tenant-select"
                        className="btn-secondary w-full sm:w-auto !py-3 !px-7"
                      >
                        Member Portal Login
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Footer */}
        <footer className="py-12 border-t border-[var(--hairline-border)]">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
              <div className="space-y-2.5">
                <Link href="/" className="inline-flex items-center gap-2.5 btn-tactile">
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                    <span className="text-white font-black italic text-lg tracking-tighter">C</span>
                  </div>
                  <span className="text-xl font-display font-normal text-primary-text tracking-[-0.02em]">
                    Cooperatives.io
                  </span>
                </Link>
                <p className="text-xs sm:text-sm text-secondary-text max-w-xs">
                  The definitive paperless operating system for modern cooperatives.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-8">
                <div className="flex items-center gap-6 text-sm font-medium text-secondary-text">
                  <Link href="#features" className="hover:text-primary-text transition-colors">
                    Features
                  </Link>
                  <Link href="#process" className="hover:text-primary-text transition-colors">
                    Workflow
                  </Link>
                  <Link href="#about" className="hover:text-primary-text transition-colors">
                    About
                  </Link>
                </div>
                <p className="text-xs text-tertiary-text">
                  &copy; {new Date().getFullYear()} Cooperatives.io
                </p>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
