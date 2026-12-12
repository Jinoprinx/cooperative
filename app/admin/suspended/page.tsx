'use client';

import { useState, useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useAuth } from '@/app/context/AuthContext';
import axios from 'axios';
import { FiLock, FiAlertTriangle, FiCreditCard, FiMail } from 'react-icons/fi';

export default function SuspendedPage() {
  const { user } = useAuth();
  const shouldReduceMotion = useReducedMotion();
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [billing, setBilling] = useState<any>(null);

  useEffect(() => {
    const fetchBilling = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setBilling(res.data.billing);
      } catch {
        // Silently fail — the page still works without billing details
      }
    };
    fetchBilling();
  }, []);

  const handlePay = async () => {
    try {
      setPaying(true);
      setError(null);
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/billing/initialize`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data.checkoutUrl) {
        window.location.href = response.data.checkoutUrl;
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message || 'Failed to initialize payment. Please try again.'
      );
    } finally {
      setPaying(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative isolate">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-grid-subtle opacity-75" aria-hidden="true" />
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-80 opacity-50"
        style={{
          background:
            'radial-gradient(60% 60% at 50% 0%, rgba(239, 68, 68, 0.14) 0%, transparent 100%)',
        }}
      />

      <motion.div
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          shouldReduceMotion
            ? { duration: 0.01 }
            : { type: 'spring', bounce: 0, duration: 0.35 }
        }
        className="relative z-10 w-full max-w-xl"
      >
        <div className="flex items-center justify-center gap-2 mb-5">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            Access Suspended
          </span>
        </div>

        <div className="surface-card !border-red-500/25 p-7 sm:p-10 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/25 mb-5 text-red-500">
            <FiLock className="h-6 w-6" />
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary-text tracking-tight mb-2.5">
            Subscription Suspended
          </h1>
          <p className="text-sm text-secondary-text max-w-md mx-auto leading-relaxed mb-2">
            Your cooperative&apos;s monthly subscription payment is overdue. Administrative
            actions are paused until payment is completed.
          </p>
          <p className="text-xs text-tertiary-text">
            Members can still log in and view their accounts during this time.
          </p>

          {billing && billing.tier !== 'free' && (
            <div className="mt-6 bg-surface-lighter rounded-2xl border border-[var(--hairline-border)] p-5 text-left max-w-sm mx-auto tabular-nums">
              <p className="text-xs font-semibold text-secondary-text mb-3">Amount Due</p>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-secondary-text">
                    ₦{(billing.memberMonthlyRate ?? 300).toLocaleString()} ×{' '}
                    {billing.memberCount ?? 0} members
                  </span>
                  <span className="text-primary-text font-semibold">
                    {formatCurrency(
                      (billing.memberMonthlyRate ?? 300) * (billing.memberCount ?? 0)
                    )}
                  </span>
                </div>
                {billing.platformBalance > 0 && (
                  <div className="flex justify-between">
                    <span className="text-secondary-text">Outstanding Balance</span>
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">
                      {formatCurrency(billing.platformBalance)}
                    </span>
                  </div>
                )}
                <div className="pt-2.5 border-t border-[var(--hairline-border)] flex justify-between items-center text-sm">
                  <span className="font-semibold text-primary-text">Total</span>
                  <span className="text-red-500 font-bold text-base">
                    {formatCurrency(billing.platformDues ?? 0)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-5 bg-red-500/10 border border-red-500/20 rounded-xl p-3.5 flex items-center gap-2.5 text-left">
              <FiAlertTriangle className="text-red-500 shrink-0 h-4 w-4" />
              <p className="text-red-500 text-xs font-medium">{error}</p>
            </div>
          )}

          <div className="mt-7 flex justify-center">
            <button
              type="button"
              onClick={handlePay}
              disabled={paying}
              className="btn-primary btn-tactile !rounded-xl inline-flex items-center justify-center gap-2.5 px-7 py-3 text-sm font-semibold disabled:opacity-50"
            >
              <FiCreditCard className="h-4 w-4" />
              {paying ? 'Redirecting to Checkout…' : 'Pay Now & Restore Access'}
            </button>
          </div>

          <div className="mt-7 pt-5 border-t border-[var(--hairline-border)]">
            <p className="text-xs text-tertiary-text inline-flex items-center gap-1.5 justify-center">
              <FiMail className="h-3.5 w-3.5 shrink-0" />
              Need help? Contact your platform administrator to manually restore access.
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-tertiary-text mt-5">
          Logged in as {user?.firstName} {user?.lastName}
        </p>
      </motion.div>
    </div>
  );
}
