'use client';

import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import {
  FiCheck,
  FiX,
  FiAlertCircle,
  FiClock,
  FiChevronDown,
  FiChevronUp,
  FiCheckCircle,
} from 'react-icons/fi';

interface SuretyUser {
  firstName: string;
  lastName: string;
  phoneNumber: string;
}

interface Surety {
  user: SuretyUser;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  responseDate?: string;
}

interface User {
  firstName: string;
  lastName: string;
  accountNumber: string;
}

interface Loan {
  _id: string;
  user: User;
  amount: number;
  purpose: string;
  durationMonths: number;
  createdAt: string;
  sureties: Surety[];
}

export default function PendingLoansPage() {
  const shouldReduceMotion = useReducedMotion();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedLoanId, setExpandedLoanId] = useState<string | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  const fetchPendingLoans = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/loans/pending`, config);
      setLoans(response.data);
    } catch (err) {
      console.error('Error fetching pending loans:', err);
      setError('Failed to load pending loans. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPendingLoans();
  }, [fetchPendingLoans]);

  const handleLoanAction = async (loanId: string, status: 'approved' | 'rejected') => {
    if (status === 'rejected') {
      setSelectedLoanId(loanId);
      setShowRejectModal(true);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/loans/${loanId}/status`,
        { status },
        config
      );
      toast.success('Loan approved successfully.');
      fetchPendingLoans();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || `Failed to ${status} loan`;
      const errorDetails = err.response?.data?.details || '';
      toast.error(errorDetails ? `${errorMessage}: ${errorDetails}` : errorMessage);
    }
  };

  const confirmReject = async () => {
    if (!selectedLoanId || !rejectionReason.trim()) return;
    setRejecting(true);
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/loans/${selectedLoanId}/status`,
        { status: 'rejected', reason: rejectionReason },
        config
      );
      setShowRejectModal(false);
      setRejectionReason('');
      setSelectedLoanId(null);
      toast.success('Loan application rejected.');
      fetchPendingLoans();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to reject loan.';
      toast.error(errorMessage);
    } finally {
      setRejecting(false);
    }
  };

  const getSuretyStatus = (loan: Loan) => {
    if (!loan.sureties || loan.sureties.length === 0) {
      return { total: 0, approved: 0, rejected: 0, pending: 0 };
    }

    const total = loan.sureties.length;
    const approved = loan.sureties.filter(s => s.status === 'approved').length;
    const rejected = loan.sureties.filter(s => s.status === 'rejected').length;
    const pending = loan.sureties.filter(s => s.status === 'pending').length;

    return { total, approved, rejected, pending };
  };

  const canApprove = (loan: Loan) => {
    if (!loan.sureties || loan.sureties.length === 0) {
      return false;
    }
    const { total, approved, rejected } = getSuretyStatus(loan);
    return approved === total && rejected === 0;
  };

  const isRejectedBySureties = (loan: Loan) => {
    if (!loan.sureties || loan.sureties.length === 0) {
      return false;
    }
    const { rejected } = getSuretyStatus(loan);
    return rejected > 0;
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-medium text-tertiary-text">Loading pending applications…</p>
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

  return (
    <div className="space-y-6 pb-20 text-primary-text">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-primary-text">
            Pending Loan Applications
          </h1>
          <p className="text-sm text-secondary-text mt-1">
            Verify guarantor approvals before releasing loan funds.
          </p>
        </div>
        <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-surface border border-[var(--hairline-border)] text-secondary-text tabular-nums">
          {loans.length} pending
        </span>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto min-h-[320px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-xs font-semibold text-secondary-text">
                <th className="px-6 py-3.5">Member</th>
                <th className="px-6 py-3.5">Amount</th>
                <th className="px-6 py-3.5">Purpose</th>
                <th className="px-6 py-3.5">Surety Status</th>
                <th className="px-6 py-3.5">Date Applied</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-border)] text-sm">
              {loans.map(loan => {
                const { total, approved, rejected } = getSuretyStatus(loan);
                const approveEnabled = canApprove(loan);
                const rejectedBySureties = isRejectedBySureties(loan);
                const isExpanded = expandedLoanId === loan._id;

                return (
                  <React.Fragment key={loan._id}>
                    <tr className="hover:bg-surface-lighter/50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-semibold text-primary-text">
                          {loan.user.firstName} {loan.user.lastName}
                        </div>
                        <div className="text-xs text-tertiary-text tabular-nums">
                          {loan.user.accountNumber}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap tabular-nums">
                        <div className="font-bold text-primary-text">
                          {new Intl.NumberFormat('en-NG', {
                            style: 'currency',
                            currency: 'NGN',
                          }).format(loan.amount)}
                        </div>
                        <div className="text-xs text-tertiary-text">
                          {loan.durationMonths} months
                        </div>
                      </td>
                      <td className="px-6 py-4 max-w-[220px]">
                        <p className="text-xs text-secondary-text truncate">
                          {loan.purpose || '—'}
                        </p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5 tabular-nums">
                          {rejectedBySureties ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/10 text-red-500 border border-red-500/20">
                              <FiAlertCircle className="h-3.5 w-3.5" />
                              Rejected by {rejected}
                            </span>
                          ) : approveEnabled ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              <FiCheck className="h-3.5 w-3.5" />
                              All Approved ({approved}/{total})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                              <FiClock className="h-3.5 w-3.5" />
                              {approved}/{total} Approved
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setExpandedLoanId(isExpanded ? null : loan._id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                          >
                            {isExpanded ? 'Hide' : 'Details'}
                            {isExpanded ? (
                              <FiChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <FiChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-xs text-secondary-text tabular-nums">
                        {new Date(loan.createdAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleLoanAction(loan._id, 'approved')}
                            disabled={!approveEnabled}
                            className={`btn-tactile w-8 h-8 flex items-center justify-center rounded-lg border transition-colors ${
                              approveEnabled
                                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white'
                                : 'bg-surface-lighter border-[var(--hairline-border)] text-tertiary-text/40 cursor-not-allowed'
                            }`}
                            title={
                              rejectedBySureties
                                ? 'Cannot approve — rejected by sureties'
                                : !approveEnabled
                                ? `Waiting for all sureties to approve (${approved}/${total})`
                                : 'Approve loan'
                            }
                            aria-label="Approve loan"
                          >
                            <FiCheck className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLoanAction(loan._id, 'rejected')}
                            className="btn-tactile w-8 h-8 flex items-center justify-center rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors"
                            title="Reject loan"
                            aria-label="Reject loan"
                          >
                            <FiX className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-6 py-4 bg-surface-lighter/70 border-b border-[var(--hairline-border)]"
                        >
                          <div className="space-y-2.5">
                            <h4 className="text-xs font-semibold text-secondary-text">
                              Surety Details
                            </h4>
                            <div className="grid gap-2 sm:grid-cols-2">
                              {loan.sureties.map((surety, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center justify-between py-2.5 px-3.5 bg-surface rounded-xl border border-[var(--hairline-border)] text-xs"
                                >
                                  <div>
                                    <span className="font-semibold text-primary-text">
                                      {surety.user.firstName} {surety.user.lastName}
                                    </span>
                                    <span className="text-tertiary-text ml-2 tabular-nums">
                                      ({surety.user.phoneNumber})
                                    </span>
                                  </div>
                                  <div className="flex items-center">
                                    {surety.status === 'approved' && (
                                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                                        <FiCheck className="h-3.5 w-3.5" /> Approved
                                      </span>
                                    )}
                                    {surety.status === 'rejected' && (
                                      <span className="text-red-500 font-semibold flex items-center gap-1">
                                        <FiX className="h-3.5 w-3.5" /> Rejected
                                        {surety.rejectionReason && (
                                          <span className="text-tertiary-text font-normal ml-1">
                                            ({surety.rejectionReason})
                                          </span>
                                        )}
                                      </span>
                                    )}
                                    {surety.status === 'pending' && (
                                      <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                                        <FiClock className="h-3.5 w-3.5" /> Pending
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}

              {loans.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-20 text-center">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto mb-3">
                      <FiCheckCircle className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-semibold text-primary-text">All caught up</p>
                    <p className="text-xs text-tertiary-text mt-1">
                      There are no pending loan applications at this time.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rejection Modal */}
      <AnimatePresence>
        {showRejectModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowRejectModal(false)}
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.01 }
                  : { type: 'spring', bounce: 0, duration: 0.3 }
              }
              className="relative surface-card p-6 w-full max-w-sm shadow-2xl"
            >
              <h3 className="font-display text-lg font-bold text-primary-text mb-1">
                Reject Loan Application
              </h3>
              <p className="text-xs text-secondary-text mb-4">
                Please provide a brief reason for rejecting this application.
              </p>
              <textarea
                className="input-apple resize-none mb-5"
                rows={4}
                placeholder="e.g., Inadequate surety history, income mismatch..."
                value={rejectionReason}
                onChange={e => setRejectionReason(e.target.value)}
                autoFocus
              />
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowRejectModal(false)}
                  className="flex-1 btn-tactile py-2.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text"
                  disabled={rejecting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmReject}
                  disabled={!rejectionReason.trim() || rejecting}
                  className="flex-1 btn-tactile py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {rejecting ? 'Rejecting…' : 'Reject'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
