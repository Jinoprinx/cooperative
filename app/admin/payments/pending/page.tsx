'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useAuth } from '@/app/context/AuthContext';
import { FiCheck, FiX, FiFileText, FiAlertCircle, FiCheckCircle } from 'react-icons/fi';

interface Transaction {
  _id: string;
  user: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  amount: number;
  description: string;
  receiptUrl: string;
  date: string;
  isProxyPayment?: boolean;
  initiatedBy?: {
    firstName: string;
    lastName: string;
  };
}

export default function PendingPaymentsPage() {
  const { user, isMainAdmin } = useAuth();
  const shouldReduceMotion = useReducedMotion();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchPendingTransactions = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/transactions/pending`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        setTransactions(response.data);
      } catch {
        setError('Failed to fetch pending payments.');
      } finally {
        setLoading(false);
      }
    };

    if (user?.role === 'admin') {
      fetchPendingTransactions();
    }
  }, [user]);

  const handleApprove = async (transaction: Transaction) => {
    if (transaction.isProxyPayment && !isMainAdmin) {
      setError('Only the main admin can approve payments made on behalf of manual members.');
      return;
    }
    if (approvingId) return;
    setError(null);
    setApprovingId(transaction._id);
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/transactions/approve/${transaction._id}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setTransactions(prev => prev.filter(t => t._id !== transaction._id));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to approve payment.');
    } finally {
      setApprovingId(null);
    }
  };

  const handleReject = async (transaction: Transaction) => {
    if (transaction.isProxyPayment && !isMainAdmin) {
      setError('Only the main admin can reject payments made on behalf of manual members.');
      return;
    }
    if (rejectingId) return;
    setError(null);
    setRejectingId(transaction._id);
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/transactions/reject/${transaction._id}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setTransactions(prev => prev.filter(t => t._id !== transaction._id));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to reject payment.');
    } finally {
      setRejectingId(null);
    }
  };

  const handleViewReceipt = (transactionId: string) => {
    const token = localStorage.getItem('token');
    window.open(
      `${process.env.NEXT_PUBLIC_API_URL}/transactions/${transactionId}/receipt?token=${token}`,
      '_blank'
    );
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-medium text-tertiary-text">Loading pending payments…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 text-primary-text">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-primary-text">
            Pending Payments
          </h1>
          <p className="text-sm text-secondary-text mt-1">
            Review uploaded receipts and approve or decline member deposits.
          </p>
        </div>
        <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-surface border border-[var(--hairline-border)] text-secondary-text tabular-nums">
          {transactions.length} pending
        </span>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-between gap-3 text-red-500"
          >
            <div className="flex items-center gap-2.5 text-xs font-medium">
              <FiAlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="p-1 rounded-lg hover:bg-red-500/10 transition-colors"
            >
              <FiX className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto min-h-[360px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-xs font-semibold text-secondary-text">
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Member</th>
                <th className="px-6 py-4">Description</th>
                {isMainAdmin && <th className="px-6 py-4">Initiated By</th>}
                <th className="px-6 py-4 text-right">Amount</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-border)] text-sm">
              {transactions.map(transaction => {
                const isBusy = approvingId === transaction._id || rejectingId === transaction._id;
                return (
                  <tr
                    key={transaction._id}
                    className="group hover:bg-surface-lighter/50 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-xs font-medium text-secondary-text tabular-nums">
                      {new Date(transaction.date).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-primary-text">
                          {transaction.user.firstName} {transaction.user.lastName}
                        </span>
                        <span className="text-xs text-tertiary-text truncate max-w-[220px]">
                          {transaction.user.email}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-xs text-secondary-text max-w-[200px] truncate">
                        {transaction.description || '—'}
                      </p>
                      {transaction.isProxyPayment && (
                        <span className="inline-block mt-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                          Proxy Payment
                        </span>
                      )}
                    </td>
                    {isMainAdmin && (
                      <td className="px-6 py-4 whitespace-nowrap">
                        {transaction.initiatedBy ? (
                          <span className="text-xs font-medium text-purple-600 dark:text-purple-400">
                            {transaction.initiatedBy.firstName} {transaction.initiatedBy.lastName}
                          </span>
                        ) : (
                          <span className="text-xs text-tertiary-text">—</span>
                        )}
                      </td>
                    )}
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {new Intl.NumberFormat('en-NG', {
                          style: 'currency',
                          currency: 'NGN',
                        }).format(transaction.amount)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      {transaction.isProxyPayment && !isMainAdmin ? (
                        <span className="inline-flex items-center text-[11px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20">
                          Main Admin Only
                        </span>
                      ) : (
                        <div className="flex justify-end gap-2 items-center">
                          <button
                            type="button"
                            onClick={() => handleViewReceipt(transaction._id)}
                            className="btn-tactile inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:bg-primary/15 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-lg transition-colors"
                          >
                            <FiFileText className="h-3.5 w-3.5" />
                            Receipt
                          </button>
                          <div className="inline-flex gap-1 p-1 bg-surface-lighter rounded-xl border border-[var(--hairline-border)]">
                            <button
                              type="button"
                              onClick={() => handleApprove(transaction)}
                              disabled={isBusy}
                              title="Approve payment"
                              aria-label="Approve payment"
                              className="btn-tactile w-8 h-8 flex items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white transition-colors disabled:opacity-40"
                            >
                              <FiCheck className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReject(transaction)}
                              disabled={isBusy}
                              title="Reject payment"
                              aria-label="Reject payment"
                              className="btn-tactile w-8 h-8 flex items-center justify-center rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-colors disabled:opacity-40"
                            >
                              <FiX className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={isMainAdmin ? 6 : 5} className="py-20 text-center">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto mb-3">
                      <FiCheckCircle className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-semibold text-primary-text">All caught up</p>
                    <p className="text-xs text-tertiary-text mt-1">
                      There are no pending payments awaiting verification.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
