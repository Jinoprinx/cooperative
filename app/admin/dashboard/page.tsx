'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  FiUsers,
  FiCreditCard,
  FiActivity,
  FiBriefcase,
  FiArrowDown,
  FiUserPlus,
  FiLock,
  FiUnlock,
  FiAlertTriangle,
  FiShield,
  FiX,
  FiFileText,
} from 'react-icons/fi';
import { useAuth } from '@/app/context/AuthContext';
import axios from 'axios';
import { Stats, Member, Loan } from '@/app/types';
import { RecentMember, PendingLoan, PendingPayment } from './types';
import { useSearchParams } from 'next/navigation';
import { toast } from 'react-hot-toast';

export default function AdminDashboard() {
  const shouldReduceMotion = useReducedMotion();
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentMembers, setRecentMembers] = useState<RecentMember[]>([]);
  const [pendingLoans, setPendingLoans] = useState<PendingLoan[]>([]);
  const [pendingPayments, setPendingPayments] = useState<PendingPayment[]>([]);
  const [pendingRegistrations, setPendingRegistrations] = useState<Member[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { user, isMainAdmin } = useAuth();
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [verifyingPin, setVerifyingPin] = useState(false);
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [showSuretyErrorModal, setShowSuretyErrorModal] = useState(false);
  const [suretyErrorMessage, setSuretyErrorMessage] = useState('');
  const [showLoanRejectionModal, setShowLoanRejectionModal] = useState(false);
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);
  const [loanRejectionReason, setLoanRejectionReason] = useState('');
  const [rejectingLoan, setRejectingLoan] = useState(false);
  const [showRegistrationApprovalModal, setShowRegistrationApprovalModal] = useState(false);
  const [selectedRegistrationId, setSelectedRegistrationId] = useState<string | null>(null);
  const [initialDepositAmount, setInitialDepositAmount] = useState('');
  const [initialLoanBalance, setInitialLoanBalance] = useState('');
  const [approvingRegistration, setApprovingRegistration] = useState(false);
  const [approvingPaymentId, setApprovingPaymentId] = useState<string | null>(null);

  const searchParams = useSearchParams();
  const paymentStatus = searchParams.get('payment');

  useEffect(() => {
    if (paymentStatus === 'success') {
      toast.success('Subscription payment successful!', {
        duration: 5000,
        position: 'top-center',
      });
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [paymentStatus]);

  const fetchData = useCallback(async (showLoadingSpinner = true) => {
    try {
      if (showLoadingSpinner) {
        setLoading(true);
      }
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Authentication required. Please log in.');
        setLoading(false);
        return;
      }

      const config = { headers: { Authorization: `Bearer ${token}` } };

      const membersResponse = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/members`, {
        params: { sortBy: 'createdAt', sortOrder: 'desc', limit: 10 },
        ...config,
      });
      const members: Member[] = membersResponse.data.members || [];
      const sortedMembers = [...members]
        .sort((a, b) => {
          const dateA = new Date(a.createdAt || a.joinDate || 0).getTime();
          const dateB = new Date(b.createdAt || b.joinDate || 0).getTime();
          return dateB - dateA;
        })
        .slice(0, 5);
      setRecentMembers(sortedMembers);

      const loansResponse = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/loans/pending`, config);
      const loans: Loan[] = loansResponse.data;
      const pending = loans
        .filter(loan => loan.status === 'pending')
        .slice(0, 3)
        .map(loan => ({
          ...loan,
          user:
            typeof loan.user === 'object' && loan.user !== null
              ? loan.user
              : members.find(m => m._id === (loan.memberId || loan.user)) || {
                  _id: '',
                  firstName: 'Unknown',
                  lastName: '',
                  accountNumber: '',
                },
          createdAt: loan.createdAt || new Date().toISOString().split('T')[0],
        }));
      setPendingLoans(pending);

      const statsResponse = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/stats`, config);
      setStats(statsResponse.data);

      const transactionsResponse = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/transactions`, config);
      const allTransactions = transactionsResponse.data.map((t: any) => ({
        ...t,
        type: t.type || 'transaction',
      }));
      const allLoans = loans.map((l: any) => ({ ...l, type: 'loan' }));
      const combined = [...allTransactions, ...allLoans]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5);
      setRecentTransactions(combined);

      const pendingPaymentsResponse = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/pending-payments`,
        config
      );
      setPendingPayments(pendingPaymentsResponse.data.pendingPayments || []);

      const pendingRegistrationsResponse = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/registrations/pending`,
        config
      );
      setPendingRegistrations(pendingRegistrationsResponse.data || []);

      setLoading(false);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Failed to load dashboard data. Please try again.');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-medium text-tertiary-text">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-sm font-medium text-red-500">{error}</p>
      </div>
    );
  }

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const handlePaySubscription = async () => {
    try {
      setLoading(true);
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
      console.error('Payment Error:', err);
      setError(err.response?.data?.message || 'Failed to initialize payment');
    } finally {
      setLoading(false);
    }
  };

  const handleApprovePayment = async (paymentId: string) => {
    if (approvingPaymentId) return;
    setApprovingPaymentId(paymentId);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Authentication required. Please log in.');
        return;
      }
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/transactions/approve/${paymentId}`, {}, config);
      setPendingPayments(prev => prev.filter(payment => payment._id !== paymentId));
      fetchData(false);
    } catch (err: any) {
      console.error('Error approving payment:', err);
      setError(err.response?.data?.message || 'Failed to approve payment. Please try again.');
    } finally {
      setApprovingPaymentId(null);
    }
  };

  const handleRejectPayment = async () => {
    if (!selectedPaymentId || !rejectionReason.trim()) return;
    setRejecting(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Authentication required. Please log in.');
        return;
      }
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/transactions/reject/${selectedPaymentId}`,
        { rejectionReason },
        config
      );
      setPendingPayments(prev => prev.filter(payment => payment._id !== selectedPaymentId));
      setShowRejectionModal(false);
      setRejectionReason('');
      setSelectedPaymentId(null);
      fetchData(false);
    } catch (err) {
      console.error('Error rejecting payment:', err);
      setError('Failed to reject payment. Please try again.');
    } finally {
      setRejecting(false);
    }
  };

  const openRejectModal = (paymentId: string) => {
    setSelectedPaymentId(paymentId);
    setShowRejectionModal(true);
  };

  const handleApproveLoan = async (loanId: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Authentication required. Please log in.');
        return;
      }
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/loans/${loanId}/status`,
        { status: 'approved' },
        config
      );
      setPendingLoans(prev => prev.filter(loan => loan._id !== loanId));
      fetchData(false);
    } catch (err: any) {
      console.error('Error approving loan:', err);
      const message = err.response?.data?.message || '';
      if (message.includes('sureties') || message.includes('approved until ALL')) {
        setSuretyErrorMessage(
          "You cannot approve this loan yet as one or more sureties haven't approved it."
        );
        setShowSuretyErrorModal(true);
      } else {
        setError(message || 'Failed to approve loan. Please try again.');
      }
    }
  };

  const handleRejectLoan = (loanId: string) => {
    setSelectedLoanId(loanId);
    setShowLoanRejectionModal(true);
  };

  const confirmRejectLoan = async () => {
    if (!selectedLoanId || !loanRejectionReason.trim()) return;
    setRejectingLoan(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Authentication required. Please log in.');
        return;
      }
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/loans/${selectedLoanId}/status`,
        { status: 'rejected', reason: loanRejectionReason },
        config
      );
      setPendingLoans(prev => prev.filter(loan => loan._id !== selectedLoanId));
      setShowLoanRejectionModal(false);
      setLoanRejectionReason('');
      setSelectedLoanId(null);
      fetchData(false);
    } catch (err) {
      console.error('Error rejecting loan:', err);
      setError('Failed to reject loan. Please try again.');
    } finally {
      setRejectingLoan(false);
    }
  };

  const handleApproveRegistrationClick = (userId: string) => {
    if (isMainAdmin) {
      setSelectedRegistrationId(userId);
      setShowRegistrationApprovalModal(true);
    } else {
      executeApproveRegistration(userId);
    }
  };

  const executeApproveRegistration = async (userId: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Authentication required. Please log in.');
        return;
      }
      setApprovingRegistration(true);
      const config = { headers: { Authorization: `Bearer ${token}` } };

      const payload: any = {};
      if (isMainAdmin && userId === selectedRegistrationId) {
        payload.initialDepositAmount = initialDepositAmount ? Number(initialDepositAmount) : 0;
        payload.initialLoanBalance = initialLoanBalance ? Number(initialLoanBalance) : 0;
      }

      await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/registrations/${userId}/approve`,
        payload,
        config
      );

      setPendingRegistrations(prev => prev.filter(u => u._id !== userId));
      setShowRegistrationApprovalModal(false);
      setSelectedRegistrationId(null);
      setInitialDepositAmount('');
      setInitialLoanBalance('');
      fetchData(false);
    } catch (err) {
      console.error('Error approving registration:', err);
      setError('Failed to approve registration. Please try again.');
    } finally {
      setApprovingRegistration(false);
    }
  };

  const handleRejectRegistration = async (userId: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Authentication required. Please log in.');
        return;
      }
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/registrations/${userId}/reject`,
        {},
        config
      );
      setPendingRegistrations(prev => prev.filter(u => u._id !== userId));
      fetchData(false);
    } catch (err) {
      console.error('Error rejecting registration:', err);
      setError('Failed to reject registration. Please try again.');
    }
  };

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    setVerifyingPin(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/verify-pin`,
        { pin },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data.unlocked) {
        setIsUnlocked(true);
        setShowPinModal(false);
        setPin('');
      }
    } catch (err: any) {
      setPinError(err.response?.data?.message || 'Invalid PIN');
    } finally {
      setVerifyingPin(false);
    }
  };

  const totalPendingCount =
    (stats?.pendingLoans || 0) + pendingPayments.length + pendingRegistrations.length;

  const modalTransition = shouldReduceMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, bounce: 0, duration: 0.3 };

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary-text tracking-tight">
            Admin Dashboard
          </h1>
          <p className="text-sm text-secondary-text mt-1">
            Monitor cooperative liquidity, member growth, and pending approvals.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-medium text-secondary-text bg-surface px-3.5 py-1.5 rounded-full border border-[var(--hairline-border)]">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          Live Overview
        </div>
      </div>

      {/* PIN Setup Alert */}
      {isMainAdmin && !user?.hasPin && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-3.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <FiAlertTriangle className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              Security PIN Not Configured
            </h3>
            <p className="text-xs text-secondary-text mt-0.5 leading-relaxed">
              Set a 4-digit security PIN to protect cooperative balance totals.{' '}
              <Link
                href="/admin/settings"
                className="text-amber-600 dark:text-amber-400 underline font-semibold"
              >
                Configure PIN in Settings
              </Link>
            </p>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 tabular-nums">
        {/* Total Members */}
        <div className="surface-card p-5 flex flex-col justify-between">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-11 h-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500 shrink-0">
              <FiUsers className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-secondary-text">Total Members</p>
              <h3 className="text-2xl font-bold text-primary-text tracking-tight">
                {stats?.totalMembers || 0}
              </h3>
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-tertiary-text">Active Members</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                {stats?.activeMembers || 0}
              </span>
            </div>
            <div className="h-1.5 w-full bg-surface-lighter rounded-full overflow-hidden">
              <div
                className="h-full w-full bg-blue-500 rounded-full origin-left transition-transform duration-300"
                style={{
                  transform: `scaleX(${Math.min(
                    1,
                    (stats?.activeMembers || 0) / (stats?.totalMembers || 1)
                  )})`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Total Liquidity */}
        <div className="surface-card p-5 flex flex-col justify-between">
          {!isMainAdmin ? (
            <div className="flex flex-col items-center justify-center py-4 text-center">
              <FiLock className="h-6 w-6 text-tertiary-text mb-2" />
              <p className="text-xs font-medium text-tertiary-text">Restricted to Main Admin</p>
            </div>
          ) : !isUnlocked ? (
            <button
              type="button"
              onClick={() => setShowPinModal(true)}
              className="btn-tactile flex flex-col items-center justify-center w-full py-3 group"
            >
              <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 mb-2.5 group-hover:bg-emerald-500/15 transition-colors">
                <FiLock className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Unlock Balance
              </p>
              <p className="text-[11px] text-tertiary-text mt-0.5">PIN required</p>
            </button>
          ) : (
            <>
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-medium text-secondary-text">Total Liquidity</p>
                <button
                  type="button"
                  onClick={() => setIsUnlocked(false)}
                  aria-label="Lock balance"
                  className="text-tertiary-text hover:text-primary-text transition-colors"
                >
                  <FiUnlock className="h-3.5 w-3.5" />
                </button>
              </div>
              <h3 className="text-xl font-bold text-primary-text tracking-tight mb-4 break-words">
                {formatCurrency(stats?.totalBalance || 0)}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-surface-lighter p-2 rounded-lg border border-[var(--hairline-border)]">
                  <span className="block text-[10px] text-tertiary-text">Deposits</span>
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                    {formatCurrency(stats?.totalDeposits || 0)}
                  </p>
                </div>
                <div className="bg-surface-lighter p-2 rounded-lg border border-[var(--hairline-border)]">
                  <span className="block text-[10px] text-tertiary-text">Withdrawals</span>
                  <p className="text-xs font-semibold text-rose-500 truncate">
                    {formatCurrency(stats?.totalWithdrawals || 0)}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Active Loans */}
        <div className="surface-card p-5 flex flex-col justify-between">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-11 h-11 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-500 shrink-0">
              <FiBriefcase className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-secondary-text">Active Loans</p>
              <h3 className="text-2xl font-bold text-primary-text tracking-tight">
                {stats?.activeLoans || 0}
              </h3>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-tertiary-text">Total Disbursed</span>
            <span className="text-purple-600 dark:text-purple-400 font-semibold">
              {formatCurrency(stats?.totalLoanAmount || 0)}
            </span>
          </div>
        </div>

        {/* Pending Actions */}
        <div className="surface-card !border-amber-500/25 p-5 flex flex-col justify-between">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
              <FiActivity className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-secondary-text">Pending Approvals</p>
              <h3 className="text-2xl font-bold text-primary-text tracking-tight">
                {totalPendingCount}
              </h3>
            </div>
          </div>
          <a
            href="#approvals-section"
            className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline inline-flex items-center gap-1.5"
          >
            View Action Queue
            <FiArrowDown className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Billing & Reserve (Main Admin Only) */}
        {isMainAdmin && stats?.billing && (
          <div className="surface-card !border-primary/25 p-5 sm:col-span-2 lg:col-span-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <span className="text-xs font-medium text-secondary-text">Billing Plan</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <h3 className="text-base font-bold text-primary-text">
                      {stats.billing.tier === 'free' ? 'Free Tier' : 'Per Member Plan'}
                    </h3>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border capitalize ${
                        stats.billing.subscriptionStatus === 'active'
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                          : stats.billing.subscriptionStatus === 'grace_period'
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                          : 'bg-red-500/10 text-red-500 border-red-500/20'
                      }`}
                    >
                      {stats.billing.subscriptionStatus.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                <div className="h-8 w-px bg-[var(--hairline-border)] hidden md:block mx-2" />

                {stats.billing.tier !== 'free' ? (
                  <div className="text-xs text-secondary-text">
                    <span className="block text-tertiary-text">Estimated Monthly Bill</span>
                    <span className="font-semibold text-primary-text">
                      ₦{(stats.billing.memberMonthlyRate ?? 300).toLocaleString()} ×{' '}
                      {stats.billing.memberCount ?? 0} members ={' '}
                      <span className="text-primary">
                        {formatCurrency(
                          (stats.billing.memberMonthlyRate ?? 300) *
                            (stats.billing.memberCount ?? 0)
                        )}
                      </span>
                    </span>
                  </div>
                ) : (
                  <div className="text-xs text-secondary-text">
                    <span className="block text-tertiary-text">Free Tier Usage</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {stats.billing.memberCount ?? 0} / {stats.billing.freeThreshold ?? 30} members
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <div>
                  <span className="block text-[11px] text-tertiary-text">Year-End Rebate</span>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(stats.billing.rebateReserve)}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-tertiary-text">Platform Dues</span>
                  <span className="text-sm font-bold text-primary-text">
                    {formatCurrency(stats.billing.platformDues ?? stats.billing.platformBalance)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-tertiary-text">
                    {stats.billing.subscriptionStatus === 'grace_period'
                      ? 'Grace ends in 3 days'
                      : stats.billing.nextBillingDate
                      ? `Next: ${formatDate(stats.billing.nextBillingDate)}`
                      : 'No active subscription'}
                  </span>
                  {stats.billing.tier !== 'free' && (
                    <button
                      type="button"
                      onClick={handlePaySubscription}
                      disabled={loading}
                      className="btn-primary btn-tactile !rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
                    >
                      {loading ? 'Processing…' : 'Pay Bills'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Content Split */}
      <div className="grid gap-6 lg:grid-cols-3 items-start">
        {/* Recent Activity Feed */}
        <div className="lg:col-span-2">
          <div className="surface-card overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[var(--hairline-border)] flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-primary-text">Recent Activity</h2>
                <p className="text-xs text-tertiary-text mt-0.5">
                  Latest cooperative transactions and loan requests
                </p>
              </div>
              <Link
                href="/admin/transactions"
                className="btn-tactile px-3.5 py-1.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text hover:border-primary/40 transition-colors"
              >
                View History
              </Link>
            </div>
            <div className="divide-y divide-[var(--hairline-border)]">
              {recentTransactions.length > 0 ? (
                recentTransactions.map(transaction => {
                  const isDebit = transaction.type === 'loan' || transaction.type === 'withdrawal';
                  return (
                    <div
                      key={transaction._id}
                      className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-surface-lighter/50 transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
                            isDebit
                              ? 'bg-purple-500/10 border-purple-500/20 text-purple-500'
                              : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                          }`}
                        >
                          {transaction.type === 'loan' ? (
                            <FiBriefcase className="h-4 w-4" />
                          ) : (
                            <FiCreditCard className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-semibold text-primary-text truncate ${
                              transaction.status === 'rejected' ? 'line-through opacity-50' : ''
                            }`}
                          >
                            {transaction.user?.firstName} {transaction.user?.lastName}
                          </p>
                          <p className="text-xs text-tertiary-text truncate">
                            {transaction.purpose || transaction.description || 'Transaction'}
                          </p>
                          {transaction.status === 'rejected' && transaction.rejectionReason && (
                            <span className="inline-block mt-1 bg-red-500/10 text-red-500 text-[11px] font-medium px-2 py-0.5 rounded-full border border-red-500/20">
                              Rejected: {transaction.rejectionReason}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right tabular-nums shrink-0">
                        <p
                          className={`text-sm font-bold ${
                            isDebit
                              ? 'text-primary-text'
                              : 'text-emerald-600 dark:text-emerald-400'
                          } ${transaction.status === 'rejected' ? 'line-through opacity-40' : ''}`}
                        >
                          {isDebit ? '-' : '+'} {formatCurrency(transaction.amount)}
                        </p>
                        <p className="text-[11px] text-tertiary-text">
                          {formatDate(transaction.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-12 text-center text-sm text-tertiary-text">
                  No recent transactions recorded.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar: New Members & Shortcuts */}
        <div className="space-y-6">
          <div className="surface-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--hairline-border)] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-primary-text">New Members</h2>
              <Link
                href="/admin/members"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Directory
              </Link>
            </div>
            <div className="p-3 space-y-2">
              {recentMembers.length > 0 ? (
                recentMembers.map(member => {
                  const initialFirst = (member.firstName?.[0] || 'M').toUpperCase();
                  const initialLast = (member.lastName?.[0] || '').toUpperCase();
                  const fullName =
                    `${member.firstName || ''} ${member.lastName || ''}`.trim() || 'Unnamed Member';

                  return (
                    <div
                      key={member._id}
                      className="flex items-center gap-3 p-3 rounded-xl bg-surface-lighter/60 border border-[var(--hairline-border)]"
                    >
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center font-bold text-primary text-xs border border-primary/20 shrink-0">
                        {initialFirst}
                        {initialLast}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-primary-text text-xs truncate">
                          {fullName}
                        </p>
                        <p className="text-[11px] text-tertiary-text truncate tabular-nums">
                          {member.memberIdentifier ? `${member.memberIdentifier} • ` : ''}
                          {member.accountNumber || member.phoneNumber}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-semibold text-primary tabular-nums">
                          {formatCurrency(member.accountBalance || 0)}
                        </p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-6 text-center text-xs text-tertiary-text">
                  No recent members recorded.
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/admin/transactions"
              className="surface-card-interactive p-4 text-center flex flex-col items-center gap-2"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                <FiCreditCard className="h-4 w-4" />
              </div>
              <span className="text-xs font-semibold text-primary-text">Transactions</span>
            </Link>
            <Link
              href="/admin/members"
              className="surface-card-interactive p-4 text-center flex flex-col items-center gap-2"
            >
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                <FiUserPlus className="h-4 w-4" />
              </div>
              <span className="text-xs font-semibold text-primary-text">Members</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Approvals Section */}
      {(pendingPayments.length > 0 ||
        pendingLoans.length > 0 ||
        pendingRegistrations.length > 0) && (
        <div id="approvals-section" className="space-y-4 pt-2">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-xl font-bold text-primary-text tracking-tight">
              Approval Queue
            </h2>
            <span className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 text-xs font-semibold px-2.5 py-0.5 rounded-full tabular-nums">
              {pendingPayments.length + pendingLoans.length + pendingRegistrations.length} items
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {/* Pending Payments */}
            {pendingPayments.map(payment => (
              <div
                key={payment._id}
                className="surface-card p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 border border-emerald-500/20">
                        <FiCreditCard className="h-4 w-4" />
                      </div>
                      {payment.isProxyPayment && (
                        <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                          Proxy
                        </span>
                      )}
                    </div>
                    <div className="text-right tabular-nums">
                      <span className="text-[11px] text-tertiary-text block">Payment</span>
                      <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(payment.amount)}
                      </p>
                    </div>
                  </div>
                  <p className="text-primary-text font-semibold text-sm truncate">
                    {payment.user?.firstName} {payment.user?.lastName}
                  </p>
                  <p className="text-tertiary-text text-xs line-clamp-1 mt-0.5">
                    {payment.description || 'Deposit receipt'}
                  </p>

                  {isMainAdmin && payment.initiatedBy && (
                    <div className="mt-3 flex items-center gap-2 bg-purple-500/10 border border-purple-500/20 px-2.5 py-1.5 rounded-lg">
                      <FiShield className="h-3.5 w-3.5 text-purple-500 shrink-0" />
                      <span className="text-[11px] font-medium text-purple-600 dark:text-purple-400 truncate">
                        Initiated by {payment.initiatedBy.firstName} {payment.initiatedBy.lastName}
                      </span>
                    </div>
                  )}
                </div>

                {payment.isProxyPayment && !isMainAdmin ? (
                  <div className="flex items-center gap-2.5 bg-amber-500/10 border border-amber-500/20 px-3 py-2.5 rounded-xl">
                    <FiLock className="h-4 w-4 text-amber-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-amber-600 dark:text-amber-400 text-xs font-semibold">
                        Main Admin Only
                      </p>
                      <p className="text-tertiary-text text-[11px]">
                        Proxy payments require main admin approval.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <a
                      href={payment.receiptUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-tactile px-3 py-2 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text inline-flex items-center gap-1.5"
                    >
                      <FiFileText className="h-3.5 w-3.5" />
                      Receipt
                    </a>
                    <button
                      type="button"
                      onClick={() => handleApprovePayment(payment._id)}
                      disabled={approvingPaymentId === payment._id}
                      className="flex-1 btn-tactile py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                    >
                      {approvingPaymentId === payment._id ? 'Approving…' : 'Approve'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openRejectModal(payment._id)}
                      aria-label="Reject payment"
                      className="btn-tactile w-9 h-9 flex items-center justify-center rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors"
                    >
                      <FiX className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}

            {/* Pending Loans */}
            {pendingLoans.map(loan => (
              <div
                key={loan._id}
                className="surface-card p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500 border border-purple-500/20">
                      <FiBriefcase className="h-4 w-4" />
                    </div>
                    <span className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 bg-purple-500/10 px-2.5 py-0.5 rounded-full border border-purple-500/20">
                      Loan Request
                    </span>
                  </div>
                  <p className="text-primary-text font-semibold text-sm truncate">
                    {loan.user?.firstName} {loan.user?.lastName}
                  </p>
                  <p className="text-sm font-bold text-primary-text tabular-nums mt-0.5">
                    {formatCurrency(loan.amount)}
                  </p>
                  <p className="text-tertiary-text text-xs line-clamp-2 mt-1">
                    {loan.purpose || 'Cooperative Loan Request'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleApproveLoan(loan._id)}
                    className="flex-1 btn-tactile py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition-colors"
                  >
                    Approve Loan
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRejectLoan(loan._id)}
                    className="btn-tactile px-3.5 py-2 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-red-500 hover:bg-red-500/10 transition-colors"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}

            {/* Pending Registrations */}
            {pendingRegistrations.map(pendingUser => (
              <div
                key={pendingUser._id}
                className="surface-card p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 border border-blue-500/20">
                      <FiUserPlus className="h-4 w-4" />
                    </div>
                    <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2.5 py-0.5 rounded-full border border-blue-500/20">
                      Registration
                    </span>
                  </div>
                  <p className="text-primary-text font-semibold text-sm truncate">
                    {pendingUser.firstName} {pendingUser.lastName}
                  </p>
                  <p className="text-tertiary-text text-xs truncate mt-0.5">{pendingUser.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleApproveRegistrationClick(pendingUser._id)}
                    className="flex-1 btn-primary btn-tactile !rounded-xl !py-2 text-xs font-semibold"
                  >
                    Approve Member
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRejectRegistration(pendingUser._id)}
                    className="btn-tactile px-3.5 py-2 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-red-500 hover:bg-red-500/10 transition-colors"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PIN Modal */}
      <AnimatePresence>
        {showPinModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowPinModal(false)}
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={modalTransition}
              className="relative surface-card p-6 sm:p-7 w-full max-w-sm shadow-2xl"
            >
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-primary/10 rounded-2xl border border-primary/20 mb-4 text-primary">
                  <FiLock className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-primary-text">
                  Unlock Balance Totals
                </h3>
                <p className="text-xs text-secondary-text mt-1">
                  Enter your 4-digit security PIN to view cooperative totals.
                </p>
              </div>

              <form onSubmit={handleVerifyPin} className="space-y-5">
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  value={pin}
                  onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
                  className="input-apple text-center text-2xl tracking-[0.5em] font-mono font-bold tabular-nums"
                  placeholder="••••"
                  autoFocus
                  required
                />

                {pinError && (
                  <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-xl text-center">
                    <p className="text-red-500 text-xs font-medium">{pinError}</p>
                  </div>
                )}

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowPinModal(false)}
                    className="flex-1 btn-tactile py-2.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={pin.length !== 4 || verifyingPin}
                    className="flex-1 btn-primary btn-tactile !rounded-xl !py-2.5 text-xs font-semibold disabled:opacity-50"
                  >
                    {verifyingPin ? 'Verifying…' : 'Unlock'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Payment Rejection Modal */}
      <AnimatePresence>
        {showRejectionModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowRejectionModal(false)}
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={modalTransition}
              className="relative surface-card p-6 w-full max-w-sm shadow-2xl"
            >
              <h3 className="font-display text-lg font-bold text-primary-text mb-1">
                Reject Payment
              </h3>
              <p className="text-xs text-secondary-text mb-4">
                Provide a brief explanation for the member.
              </p>
              <textarea
                className="input-apple resize-none min-h-[100px]"
                placeholder="e.g. Receipt is blurry or amount does not match..."
                value={rejectionReason}
                onChange={e => setRejectionReason(e.target.value)}
                autoFocus
              />
              <div className="flex gap-2.5 mt-5">
                <button
                  type="button"
                  onClick={() => setShowRejectionModal(false)}
                  className="flex-1 btn-tactile py-2.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRejectPayment}
                  disabled={!rejectionReason.trim() || rejecting}
                  className="flex-1 btn-tactile py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {rejecting ? 'Rejecting…' : 'Confirm Reject'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Registration Onboarding Modal */}
      <AnimatePresence>
        {showRegistrationApprovalModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowRegistrationApprovalModal(false)}
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={modalTransition}
              className="relative surface-card p-6 w-full max-w-md shadow-2xl"
            >
              <h3 className="font-display text-lg font-bold text-primary-text mb-1">
                Approve Member Registration
              </h3>
              <p className="text-xs text-secondary-text mb-5">
                Set optional opening balances for this member before activation.
              </p>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Opening Savings Balance (₦)
                  </label>
                  <input
                    type="number"
                    className="input-apple font-semibold tabular-nums"
                    placeholder="0.00"
                    value={initialDepositAmount}
                    onChange={e => setInitialDepositAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Existing Loan Balance (₦)
                  </label>
                  <input
                    type="number"
                    className="input-apple font-semibold tabular-nums"
                    placeholder="0.00"
                    value={initialLoanBalance}
                    onChange={e => setInitialLoanBalance(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-2.5 mt-6">
                <button
                  type="button"
                  onClick={() => setShowRegistrationApprovalModal(false)}
                  className="flex-1 btn-tactile py-2.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() =>
                    selectedRegistrationId && executeApproveRegistration(selectedRegistrationId)
                  }
                  disabled={approvingRegistration}
                  className="flex-[2] btn-primary btn-tactile !rounded-xl !py-2.5 text-xs font-semibold disabled:opacity-50"
                >
                  {approvingRegistration ? 'Activating…' : 'Approve & Activate'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Surety Error Modal */}
      <AnimatePresence>
        {showSuretyErrorModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowSuretyErrorModal(false)}
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={modalTransition}
              className="relative surface-card p-6 w-full max-w-sm text-center shadow-2xl"
            >
              <div className="inline-flex items-center justify-center w-12 h-12 bg-amber-500/10 rounded-2xl mb-4 border border-amber-500/20 text-amber-500">
                <FiAlertTriangle className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-primary-text mb-1.5">
                Approval Restricted
              </h3>
              <p className="text-xs text-secondary-text mb-5 leading-relaxed">
                {suretyErrorMessage}
              </p>
              <button
                type="button"
                onClick={() => setShowSuretyErrorModal(false)}
                className="w-full btn-primary btn-tactile !rounded-xl !py-2.5 text-xs font-semibold"
              >
                Understood
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Loan Rejection Reason Modal */}
      <AnimatePresence>
        {showLoanRejectionModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowLoanRejectionModal(false)}
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={modalTransition}
              className="relative surface-card p-6 w-full max-w-sm shadow-2xl"
            >
              <h3 className="font-display text-lg font-bold text-primary-text mb-1">
                Reject Loan Request
              </h3>
              <p className="text-xs text-secondary-text mb-4">
                Please provide a reason for rejecting this loan.
              </p>
              <textarea
                className="input-apple resize-none min-h-[100px]"
                placeholder="e.g. Inadequate surety history, income mismatch..."
                value={loanRejectionReason}
                onChange={e => setLoanRejectionReason(e.target.value)}
                autoFocus
              />
              <div className="flex gap-2.5 mt-5">
                <button
                  type="button"
                  onClick={() => setShowLoanRejectionModal(false)}
                  disabled={rejectingLoan}
                  className="flex-1 btn-tactile py-2.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmRejectLoan}
                  disabled={!loanRejectionReason.trim() || rejectingLoan}
                  className="flex-1 btn-tactile py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {rejectingLoan ? 'Rejecting…' : 'Confirm Reject'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
