'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import {
  FiAlertCircle,
  FiArrowDownLeft,
  FiArrowRight,
  FiArrowUpRight,
  FiBell,
  FiClock,
  FiCreditCard,
  FiEye,
  FiEyeOff,
  FiKey,
  FiMail,
  FiRepeat,
  FiShield,
  FiUser,
  FiVolume2,
  FiX,
} from 'react-icons/fi';
import { useUser } from '@/app/hooks/useUser';
import { useDashboardData } from '@/app/hooks/useDashboardData';
import { useAuth } from '@/app/context/AuthContext';
import PayNowButton from '../components/PayNowButton';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

interface Notification {
  _id: string;
  message: string;
  isRead: boolean;
  type: string;
}

export default function Dashboard() {
  const { user, loading: userLoading, error: userError } = useUser();
  const { transactions, activeLoan, summary, loading: dataLoading, error: dataError } = useDashboardData();
  const { logout } = useAuth();
  const shouldReduceMotion = useReducedMotion();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [balanceVisible, setBalanceVisible] = useState(true);

  // Announcement states
  const [announcement, setAnnouncement] = useState<any>(null);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);

  // Take over account states
  const [showTakeoverModal, setShowTakeoverModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [takeoverLoading, setTakeoverLoading] = useState(false);
  const [takeoverError, setTakeoverError] = useState('');

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
        const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/announcements`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data && res.data.length > 0) {
          const latest = res.data[0];
          const dismissed = localStorage.getItem(`dismissed_announcement_${latest._id}`);
          if (!dismissed) {
            setAnnouncement(latest);
            setShowAnnouncementModal(true);
          }
        }
      } catch (err) {
        console.error('Failed to fetch announcements:', err);
      }
    };
    fetchAnnouncements();
  }, []);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
        const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/notifications`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setNotifications(res.data);
      } catch (err) {
        console.error('Failed to fetch notifications:', err);
      }
    };
    fetchNotifications();
  }, []);

  const markNotificationAsRead = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications/${id}/read`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch (err) {
      console.error('Failed to mark notification as read', err);
    }
  };

  const handleTakeover = async (e: React.FormEvent) => {
    e.preventDefault();
    setTakeoverError('');
    if (newPassword !== confirmPassword) {
      setTakeoverError('Passwords do not match');
      return;
    }
    if (newPassword.length < 8) {
      setTakeoverError('Password must be at least 8 characters');
      return;
    }

    setTakeoverLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/take-over`,
        { password: newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success('Account taken over successfully! Please log in with your new password.');
      logout();
    } catch (err: any) {
      setTakeoverError(err.response?.data?.message || 'Failed to take over account');
    } finally {
      setTakeoverLoading(false);
    }
  };

  const loading = userLoading || dataLoading;
  const error = userError || dataError;

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-7 h-7 border-2 border-primary/25 border-t-primary rounded-full animate-spin" />
          <p className="text-secondary-text text-xs font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="surface-card p-8 text-center">
        <FiAlertCircle className="w-7 h-7 text-red-500 mx-auto mb-2.5" />
        <p className="text-sm font-semibold text-red-500">{error}</p>
      </div>
    );
  }

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(amount);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const unreadNotifications = notifications.filter((n) => !n.isRead);
  const loanProgress = activeLoan
    ? Math.min(1, activeLoan.amountPaid / (activeLoan.totalRepayment || 1))
    : 0;

  return (
    <div className="space-y-6 pb-16 max-w-full">
      {/* Manual Member Banner */}
      {user?.isManual && (
        <motion.div
          initial={{ opacity: 0, y: shouldReduceMotion ? 0 : -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
          className="surface-card p-4 sm:p-5 border-l-[3px] border-l-amber-500 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <FiShield className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-primary-text">Manual Mode Enabled</p>
              <p className="text-xs text-secondary-text mt-0.5">
                Your account is currently managed by administrators. Set a personal password to take full control.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowTakeoverModal(true)}
            className="w-full sm:w-auto px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-xl btn-tactile shrink-0"
          >
            Take Over Account
          </button>
        </motion.div>
      )}

      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3">
        <div className="min-w-0">
          <span className="text-xs font-semibold text-primary block mb-1">Overview</span>
          <h1 className="font-display font-normal text-3xl sm:text-4xl text-primary-text tracking-[-0.025em] truncate max-w-full">
            Welcome back, {user?.firstName || 'Member'}
          </h1>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)]">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="text-xs font-semibold text-secondary-text">
            {user?.isManual ? 'Manual Access' : 'Active Member'}
          </span>
        </div>
      </div>

      {/* Unread Notifications */}
      <AnimatePresence initial={false}>
        {unreadNotifications.length > 0 && (
          <div className="space-y-2.5">
            {unreadNotifications.map((notification) => {
              const accentClass =
                notification.type === 'success'
                  ? 'border-l-emerald-500'
                  : notification.type === 'alert'
                  ? 'border-l-amber-500'
                  : 'border-l-primary';
              const iconTone =
                notification.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-500'
                  : notification.type === 'alert'
                  ? 'bg-amber-500/10 text-amber-500'
                  : 'bg-primary/10 text-primary';

              return (
                <motion.div
                  key={notification._id}
                  initial={{ opacity: 0, y: shouldReduceMotion ? 0 : -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className={`surface-card p-4 border-l-[3px] ${accentClass} flex items-center justify-between gap-3`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 shrink-0 rounded-xl flex items-center justify-center ${iconTone}`}
                    >
                      <FiBell className="w-4 h-4" />
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-primary-text truncate">
                      {notification.message}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Dismiss notification"
                    onClick={() => markNotificationAsRead(notification._id)}
                    className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] text-tertiary-text hover:text-primary-text transition-colors btn-tactile"
                  >
                    <FiX className="w-4 h-4" />
                  </button>
                </motion.div>
              );
            })}
          </div>
        )}
      </AnimatePresence>

      {/* 3-Card KPI Grid */}
      <div className="grid gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
        {/* Total Assets Card */}
        <div className="surface-card p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 mb-5">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-xs font-medium text-secondary-text">Total Assets</span>
                  <button
                    type="button"
                    onClick={() => setBalanceVisible((prev) => !prev)}
                    className="text-tertiary-text hover:text-primary-text transition-colors p-0.5 rounded btn-tactile"
                    aria-label={balanceVisible ? 'Hide balance' : 'Show balance'}
                  >
                    {balanceVisible ? (
                      <FiEyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <FiEye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-primary-text tracking-tight truncate tabular-nums font-sans">
                  {balanceVisible ? (
                    formatCurrency(user?.accountBalance || 0)
                  ) : (
                    <span className="tracking-[0.2em]">••••••</span>
                  )}
                </h3>
              </div>
              <div className="w-10 h-10 shrink-0 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <FiCreditCard className="w-5 h-5" />
              </div>
            </div>

            <div className="mb-4">
              <span className="text-[11px] font-medium text-tertiary-text block mb-0.5">
                Member ID / Account No.
              </span>
              <p className="text-xs sm:text-sm font-mono font-semibold text-secondary-text truncate tabular-nums">
                {user?.memberIdentifier ? `${user.memberIdentifier} · ` : ''}
                {user?.accountNumber || '—'}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--hairline-border)]">
            <PayNowButton size="sm" />
          </div>
        </div>

        {/* Loan Summary Card */}
        {activeLoan ? (
          <div className="surface-card p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3 mb-5">
                <div className="min-w-0">
                  <span className="text-xs font-medium text-secondary-text block mb-1.5">
                    Outstanding Loan
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-bold text-red-500 tracking-tight truncate tabular-nums font-sans">
                    {formatCurrency(activeLoan.remainingAmount)}
                  </h3>
                </div>
                <div className="w-10 h-10 shrink-0 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center">
                  <FiRepeat className="w-5 h-5" />
                </div>
              </div>

              <div className="space-y-3.5">
                <div className="flex justify-between items-end gap-2 tabular-nums">
                  <div>
                    <span className="text-[11px] font-medium text-tertiary-text block">Next Due</span>
                    <span className="text-xs sm:text-sm font-semibold text-primary-text">
                      {activeLoan.nextPaymentDate ? formatDate(activeLoan.nextPaymentDate) : 'N/A'}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] font-medium text-tertiary-text block">
                      Monthly Payment
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-primary-text">
                      {formatCurrency(activeLoan.monthlyPayment)}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="h-2 w-full bg-[var(--surface-subtle)] rounded-full overflow-hidden shadow-[0_0_0_1px_var(--hairline-border)_inset]">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: loanProgress }}
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', bounce: 0, duration: 0.45 }
                      }
                      style={{ transformOrigin: 'left' }}
                      className="h-full w-full bg-red-500 rounded-full"
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-medium text-tertiary-text tabular-nums">
                    <span>Paid: {formatCurrency(activeLoan.amountPaid)}</span>
                    <span>Total: {formatCurrency(activeLoan.totalRepayment)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-[var(--hairline-border)]">
              <Link
                href="/dashboard/loans"
                className="inline-flex items-center justify-center gap-1.5 w-full text-xs font-semibold text-red-500 hover:text-red-400 transition-colors btn-tactile"
              >
                <span>View Loan Details</span>
                <FiArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="surface-card p-5 sm:p-6 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="text-xs font-medium text-secondary-text block mb-1">Loans</span>
                <h3 className="text-xl font-semibold text-primary-text font-sans tracking-tight">
                  No Active Loans
                </h3>
                <p className="text-xs text-secondary-text mt-1 leading-relaxed">
                  You have no outstanding balance. Apply for a cooperative loan whenever you need funding.
                </p>
              </div>
              <div className="w-10 h-10 shrink-0 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                <FiCreditCard className="w-5 h-5" />
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--hairline-border)]">
              <Link
                href="/dashboard/loans"
                className="btn-primary btn-tactile w-full !rounded-xl !py-2.5 text-xs font-semibold"
              >
                Apply for a Loan
                <FiArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* Activity Summary Card */}
        <div className="surface-card p-5 sm:p-6 flex flex-col justify-between md:col-span-2 lg:col-span-1">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-medium text-secondary-text">Activity Summary</span>
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                <FiClock className="w-4 h-4" />
              </div>
            </div>

            <div className="space-y-2.5 tabular-nums">
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)]">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                    <FiArrowDownLeft className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-medium text-secondary-text">Last Deposit</span>
                </div>
                <span className="text-sm font-semibold text-emerald-500">
                  {formatCurrency(summary.lastDepositAmount || 0)}
                </span>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)]">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center">
                    <FiArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-medium text-secondary-text">Debt Exposure</span>
                </div>
                <span className="text-sm font-semibold text-red-500">
                  {activeLoan ? formatCurrency(activeLoan.remainingAmount) : formatCurrency(0)}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-[var(--hairline-border)]">
            <Link
              href="/dashboard/transactions"
              className="inline-flex items-center justify-center gap-1.5 w-full text-xs font-semibold text-primary hover:underline btn-tactile"
            >
              <span>See Complete History</span>
              <FiArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Transactions + Quick Actions */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Recent Transactions */}
        <div className="lg:col-span-2">
          <div className="surface-card overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[var(--hairline-border)] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-primary-text font-sans tracking-tight">
                  Recent Transactions
                </h2>
                <p className="text-xs text-secondary-text mt-0.5">Latest movements on your ledger</p>
              </div>
              <Link
                href="/dashboard/transactions"
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-secondary-text hover:text-primary-text bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] btn-tactile"
              >
                View All
              </Link>
            </div>

            <div className="divide-y divide-[var(--hairline-border)]">
              {transactions.slice(0, 5).map((transaction) => {
                const isCredit = ['deposit', 'loan_disbursement'].includes(transaction.type);
                const badgeClass =
                  transaction.type === 'deposit'
                    ? 'bg-emerald-500/10 text-emerald-500'
                    : transaction.type === 'withdrawal'
                    ? 'bg-red-500/10 text-red-500'
                    : 'bg-blue-500/10 text-blue-500';

                return (
                  <div
                    key={transaction._id}
                    className="px-5 py-4 sm:px-6 flex items-center justify-between gap-3 hover:bg-[var(--surface-subtle)] transition-colors duration-150"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${
                          isCredit
                            ? 'bg-emerald-500/10 text-emerald-500'
                            : 'bg-red-500/10 text-red-500'
                        }`}
                      >
                        {isCredit ? (
                          <FiArrowDownLeft className="w-4 h-4" />
                        ) : (
                          <FiArrowUpRight className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-primary-text truncate">
                          {transaction.description}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full capitalize ${badgeClass}`}
                          >
                            {transaction.type.replace('_', ' ')}
                          </span>
                          <span className="text-xs text-tertiary-text whitespace-nowrap">
                            {formatDate(transaction.date)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <p
                        className={`text-sm sm:text-base font-semibold ${
                          isCredit ? 'text-emerald-500' : 'text-primary-text'
                        }`}
                      >
                        {isCredit ? '+' : '-'}
                        {formatCurrency(transaction.amount)}
                      </p>
                    </div>
                  </div>
                );
              })}

              {transactions.length === 0 && (
                <div className="p-10 text-center">
                  <FiClock className="w-7 h-7 text-tertiary-text mx-auto mb-2.5" />
                  <p className="text-sm font-medium text-primary-text">No transactions yet</p>
                  <p className="text-xs text-secondary-text mt-1">
                    Your deposits and repayments will appear here once recorded.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions Sidebar */}
        <div className="space-y-5">
          <div className="surface-card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-primary-text font-sans tracking-tight mb-4">
              Quick Actions
            </h2>

            <div className="mb-4">
              <PayNowButton />
            </div>

            <div className="space-y-2">
              <Link
                href="/dashboard/loans"
                className="flex items-center gap-3 p-3 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] hover:bg-surface-lighter transition-colors btn-tactile"
              >
                <div className="w-9 h-9 shrink-0 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
                  <FiCreditCard className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-primary-text truncate">Apply for Loan</p>
                  <p className="text-xs text-secondary-text">Request cooperative funding</p>
                </div>
                <FiArrowRight className="w-4 h-4 text-tertiary-text shrink-0" />
              </Link>

              <Link
                href="/dashboard/account"
                className="flex items-center gap-3 p-3 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] hover:bg-surface-lighter transition-colors btn-tactile"
              >
                <div className="w-9 h-9 shrink-0 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                  <FiRepeat className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-primary-text truncate">Auto-Payment</p>
                  <p className="text-xs text-secondary-text">Manage recurring savings</p>
                </div>
                <FiArrowRight className="w-4 h-4 text-tertiary-text shrink-0" />
              </Link>

              <Link
                href="/dashboard/account"
                className="flex items-center gap-3 p-3 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] hover:bg-surface-lighter transition-colors btn-tactile"
              >
                <div className="w-9 h-9 shrink-0 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center">
                  <FiUser className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-primary-text truncate">Account Security</p>
                  <p className="text-xs text-secondary-text">Review profile &amp; details</p>
                </div>
                <FiArrowRight className="w-4 h-4 text-tertiary-text shrink-0" />
              </Link>

              {user?.isManual && (
                <button
                  type="button"
                  onClick={() => setShowTakeoverModal(true)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-amber-500/10 shadow-[0_0_0_1px_rgba(245,158,11,0.25)] hover:bg-amber-500/15 transition-colors btn-tactile text-left"
                >
                  <div className="w-9 h-9 shrink-0 rounded-lg bg-amber-500/20 text-amber-500 flex items-center justify-center">
                    <FiShield className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-primary-text truncate">
                      Take Over Account
                    </p>
                    <p className="text-xs text-amber-500">Set personal password</p>
                  </div>
                  <FiArrowRight className="w-4 h-4 text-amber-500 shrink-0" />
                </button>
              )}
            </div>
          </div>

          <div className="surface-card p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-2">
              <FiMail className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold text-primary-text font-sans">Support Desk</h3>
            </div>
            <p className="text-xs text-secondary-text leading-relaxed mb-4">
              Need assistance with your contributions, receipts, or loan records?
            </p>
            <Link
              href="mailto:support@coop.com"
              className="btn-secondary btn-tactile w-full !rounded-xl !py-2.5 text-xs font-semibold"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </div>

      {/* Takeover Modal */}
      <AnimatePresence>
        {showTakeoverModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowTakeoverModal(false)}
          >
            <motion.div
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.16 }
                  : { type: 'spring', bounce: 0, duration: 0.28 }
              }
              onClick={(e) => e.stopPropagation()}
              className="surface-card p-6 sm:p-8 rounded-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto"
            >
              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto mb-4 shadow-[0_0_0_1px_rgba(245,158,11,0.2)]">
                  <FiKey className="w-5 h-5" />
                </div>
                <h3 className="font-display font-normal text-2xl text-primary-text mb-1.5">
                  Take Over Your Account
                </h3>
                <p className="text-xs sm:text-sm text-secondary-text">
                  Set a personal password to switch from admin-managed access.
                </p>
              </div>

              {takeoverError && (
                <div className="mb-4 rounded-xl bg-red-500/10 border border-red-500/20 px-3.5 py-3 flex items-start gap-2.5">
                  <FiAlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <p className="text-xs font-medium text-red-500">{takeoverError}</p>
                </div>
              )}

              <form onSubmit={handleTakeover} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPwd ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="input-apple !pr-10"
                      placeholder="Min. 8 characters"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPwd((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-tertiary-text hover:text-primary-text btn-tactile"
                    >
                      {showNewPwd ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPwd ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="input-apple !pr-10"
                      placeholder="Repeat password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPwd((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-tertiary-text hover:text-primary-text btn-tactile"
                    >
                      {showConfirmPwd ? (
                        <FiEyeOff className="w-4 h-4" />
                      ) : (
                        <FiEye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <p className="text-xs text-tertiary-text leading-relaxed">
                  Once completed, administrators will no longer be able to manage your credentials directly.
                </p>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowTakeoverModal(false)}
                    className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-secondary-text hover:text-primary-text bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] btn-tactile"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={takeoverLoading}
                    className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold btn-tactile disabled:opacity-50"
                  >
                    {takeoverLoading ? 'Updating...' : 'Set Password'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Announcement Greeting Modal */}
      <AnimatePresence>
        {showAnnouncementModal && announcement && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => {
              localStorage.setItem(`dismissed_announcement_${announcement._id}`, 'true');
              setShowAnnouncementModal(false);
            }}
          >
            <motion.div
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.16 }
                  : { type: 'spring', bounce: 0, duration: 0.28 }
              }
              onClick={(e) => e.stopPropagation()}
              className="surface-card p-6 sm:p-8 rounded-2xl w-full max-w-lg text-center max-h-[90dvh] overflow-y-auto"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4 shadow-[0_0_0_1px_var(--hairline-border)]">
                <FiVolume2 className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-primary block mb-1.5">
                Cooperative Notice
              </span>
              <h3 className="font-display font-normal text-2xl text-primary-text mb-4 leading-snug">
                {announcement.title}
              </h3>

              <p className="text-secondary-text text-sm leading-relaxed whitespace-pre-line text-left max-h-60 overflow-y-auto p-4 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] mb-5">
                {announcement.content}
              </p>

              <p className="text-xs text-tertiary-text mb-5">
                Published by{' '}
                {announcement.createdBy
                  ? `${announcement.createdBy.firstName} ${announcement.createdBy.lastName}`
                  : 'Cooperative Admin'}
              </p>

              <button
                type="button"
                onClick={() => {
                  localStorage.setItem(`dismissed_announcement_${announcement._id}`, 'true');
                  setShowAnnouncementModal(false);
                }}
                className="w-full btn-primary btn-tactile !rounded-xl !py-3 text-sm font-semibold"
              >
                Acknowledge Notice
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
