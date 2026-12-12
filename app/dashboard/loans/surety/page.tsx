'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import {
  FiAlertCircle,
  FiCheck,
  FiClock,
  FiShield,
  FiUser,
  FiX,
} from 'react-icons/fi';
import { Loan } from '@/app/types';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export default function SuretyPage() {
  const [requests, setRequests] = useState<Loan[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [respondingId, setRespondingId] = useState<string | null>(null);

  // Decline modal state
  const [declineTarget, setDeclineTarget] = useState<Loan | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const fetchSuretyData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/auth/login');
          return;
        }

        const [requestsRes, historyRes] = await Promise.all([
          axios.get(`${process.env.NEXT_PUBLIC_API_URL}/loans/surety-requests`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get(`${process.env.NEXT_PUBLIC_API_URL}/loans/surety-history`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        setRequests(requestsRes.data || []);
        setHistory(historyRes.data || []);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching surety data:', err);
        setError('Failed to load surety requests. Please try again.');
        setLoading(false);
      }
    };
    fetchSuretyData();
  }, [router]);

  const submitResponse = async (
    loanId: string,
    status: 'approved' | 'rejected',
    reason?: string
  ) => {
    setRespondingId(loanId);
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/loans/${loanId}/surety-response`,
        { status, rejectionReason: reason || undefined },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Surety request ${status} successfully.`);

      const respondedRequest = requests.find((req) => req._id === loanId);
      setRequests((prev) => prev.filter((req) => req._id !== loanId));
      if (respondedRequest) {
        setHistory((prev) => [{ ...respondedRequest, myStatus: status }, ...prev]);
      }
      setDeclineTarget(null);
      setRejectionReason('');
    } catch (err: any) {
      console.error('Error responding to surety request:', err);
      toast.error(
        err.response?.data?.message || 'Failed to respond to the request. Please try again.'
      );
    } finally {
      setRespondingId(null);
    }
  };

  const handleConfirmDecline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!declineTarget) return;
    if (!rejectionReason.trim()) {
      toast.error('Please provide a reason for declining.');
      return;
    }
    await submitResponse(declineTarget._id, 'rejected', rejectionReason.trim());
  };

  const getMySuretyStatus = (loan: any) => {
    if (loan.myStatus) return loan.myStatus;
    try {
      const myId = JSON.parse(atob(localStorage.getItem('token')?.split('.')[1] || '{}')).id;
      const mySuretyObj = loan.sureties?.find(
        (s: any) => s.user === myId || (s.user && s.user._id === myId)
      );
      return mySuretyObj?.status || 'unknown';
    } catch {
      return 'unknown';
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-7 h-7 border-2 border-primary/25 border-t-primary rounded-full animate-spin" />
          <p className="text-secondary-text text-xs font-medium">Loading surety requests...</p>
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

  return (
    <div className="space-y-8 pb-16 text-primary-text w-full max-w-full min-w-0">
      <div>
        <span className="text-xs font-semibold text-primary block mb-1">Guarantors</span>
        <h1 className="font-display font-normal text-3xl sm:text-4xl text-primary-text tracking-[-0.025em]">
          Surety Requests
        </h1>
      </div>

      {/* Pending Requests */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <FiShield className="text-primary w-4 h-4" />
          <h2 className="text-base font-semibold text-primary-text font-sans tracking-tight">
            Pending Requests
          </h2>
          {requests.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary tabular-nums">
              {requests.length}
            </span>
          )}
        </div>

        {requests.length === 0 ? (
          <div className="surface-card p-10 text-center">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto mb-3">
              <FiShield className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-primary-text">All caught up</p>
            <p className="text-xs text-secondary-text mt-1">
              You have no pending surety requests awaiting your response.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {requests.map((request) => {
              const isBusy = respondingId === request._id;
              return (
                <div key={request._id} className="surface-card p-5 sm:p-6 flex flex-col justify-between">
                  <div className="flex items-center gap-3.5 mb-5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <FiUser className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-base text-primary-text truncate">
                        {request.user
                          ? `${request.user.firstName} ${request.user.lastName}`
                          : 'Unknown Applicant'}
                      </p>
                      <p className="text-xs text-secondary-text">Loan Applicant</p>
                    </div>
                  </div>

                  <div className="rounded-xl p-4 bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] mb-5 text-center">
                    <p className="text-xs font-medium text-secondary-text mb-1">Loan Amount</p>
                    <p className="text-2xl font-bold text-primary-text tracking-tight tabular-nums">
                      ₦{request.amount?.toLocaleString('en-NG')}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => submitResponse(request._id, 'approved')}
                      className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white rounded-xl text-xs font-semibold transition-colors btn-tactile disabled:opacity-50"
                    >
                      <FiCheck className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setDeclineTarget(request);
                        setRejectionReason('');
                      }}
                      className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-xl text-xs font-semibold transition-colors btn-tactile disabled:opacity-50"
                    >
                      <FiX className="w-3.5 h-3.5" />
                      <span>Decline</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Surety History */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <FiClock className="text-primary w-4 h-4" />
          <h2 className="text-base font-semibold text-primary-text font-sans tracking-tight">
            Surety History
          </h2>
        </div>

        {history.length === 0 ? (
          <div className="surface-card p-10 text-center">
            <p className="text-sm font-medium text-primary-text">No past surety records</p>
            <p className="text-xs text-secondary-text mt-1">
              Your approved and declined endorsements will appear here.
            </p>
          </div>
        ) : (
          <div className="surface-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-[var(--hairline-border)] bg-[var(--surface-subtle)]">
                    <th className="px-5 py-3 text-xs font-semibold text-secondary-text">Role</th>
                    <th className="px-5 py-3 text-xs font-semibold text-secondary-text">
                      Associated Party
                    </th>
                    <th className="px-5 py-3 text-xs font-semibold text-secondary-text">Amount</th>
                    <th className="px-5 py-3 text-xs font-semibold text-secondary-text">Status</th>
                    <th className="px-5 py-3 text-xs font-semibold text-secondary-text text-right">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hairline-border)]">
                  {history.map((item) => {
                    let myUserId = '';
                    try {
                      const token = localStorage.getItem('token');
                      if (token) {
                        myUserId = JSON.parse(atob(token.split('.')[1] || '{}')).id;
                      }
                    } catch {
                      // ignore malformed token
                    }

                    const isApplicant = item.user?._id === myUserId || item.user === myUserId;
                    const status = getMySuretyStatus(item);
                    const approvedCount =
                      item.sureties?.filter((s: any) => s.status === 'approved').length || 0;
                    const totalCount = item.sureties?.length || 0;
                    const hasRejected = item.sureties?.some((s: any) => s.status === 'rejected');

                    return (
                      <tr
                        key={item._id}
                        className="hover:bg-[var(--surface-subtle)] transition-colors duration-150"
                      >
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              isApplicant
                                ? 'bg-blue-500/10 text-blue-500'
                                : 'bg-purple-500/10 text-purple-400'
                            }`}
                          >
                            {isApplicant ? 'Applicant' : 'Surety'}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          {isApplicant ? (
                            <div className="max-w-xs min-w-0">
                              <span className="text-[11px] font-medium text-tertiary-text block">
                                Your Sureties
                              </span>
                              <p className="text-sm font-medium text-primary-text truncate">
                                {item.sureties && item.sureties.length > 0
                                  ? item.sureties
                                      .map((s: any) => {
                                        const name = s.user
                                          ? `${s.user.firstName} ${s.user.lastName}`
                                          : 'Unknown member';
                                        return `${name} (${s.status})`;
                                      })
                                      .join(', ')
                                  : 'No sureties assigned'}
                              </p>
                            </div>
                          ) : (
                            <div className="min-w-0">
                              <span className="text-[11px] font-medium text-tertiary-text block">
                                Applicant
                              </span>
                              <p className="text-sm font-semibold text-primary-text truncate">
                                {item.user
                                  ? `${item.user.firstName} ${item.user.lastName}`
                                  : 'Cooperative Member'}
                              </p>
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap tabular-nums">
                          <span className="font-semibold text-sm text-primary-text">
                            ₦{item.amount?.toLocaleString('en-NG')}
                          </span>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          {isApplicant ? (
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                                approvedCount === totalCount
                                  ? 'bg-emerald-500/10 text-emerald-500'
                                  : hasRejected
                                  ? 'bg-red-500/10 text-red-500'
                                  : 'bg-amber-500/10 text-amber-500'
                              }`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />
                              {approvedCount}/{totalCount} Approved
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                                status === 'approved'
                                  ? 'bg-emerald-500/10 text-emerald-500'
                                  : 'bg-red-500/10 text-red-500'
                              }`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />
                              {status}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right text-xs font-medium text-secondary-text whitespace-nowrap">
                          {new Date(item.createdAt).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Decline Reason Modal */}
      <AnimatePresence>
        {declineTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setDeclineTarget(null)}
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
              className="surface-card p-6 sm:p-7 rounded-2xl w-full max-w-md"
            >
              <h3 className="font-display font-normal text-2xl text-primary-text mb-1.5">
                Decline Surety Request
              </h3>
              <p className="text-xs sm:text-sm text-secondary-text mb-5 leading-relaxed">
                Provide a brief reason for declining{' '}
                <span className="font-semibold text-primary-text">
                  {declineTarget.user
                    ? `${declineTarget.user.firstName} ${declineTarget.user.lastName}`
                    : 'this member'}
                </span>
                &apos;s loan request.
              </p>

              <form onSubmit={handleConfirmDecline} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1.5">
                    Reason for Declining
                  </label>
                  <textarea
                    required
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g. Unable to guarantee at this time"
                    className="input-apple h-24 resize-none"
                  />
                </div>

                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setDeclineTarget(null)}
                    className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-secondary-text hover:text-primary-text bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] btn-tactile"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={respondingId === declineTarget._id}
                    className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-semibold btn-tactile disabled:opacity-50"
                  >
                    {respondingId === declineTarget._id ? 'Submitting...' : 'Confirm Decline'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
