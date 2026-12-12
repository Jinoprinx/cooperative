'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  FiSearch,
  FiCheck,
  FiX,
  FiRotateCcw,
  FiFileText,
} from 'react-icons/fi';
import axios from 'axios';
import { Transaction, Member } from '@/app/types';

export default function Transactions() {
  const shouldReduceMotion = useReducedMotion();
  const [searchQuery, setSearchQuery] = useState('');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedTransactionId, setSelectedTransactionId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  const fetchData = useCallback(async (params: Record<string, string> = {}) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` }, params };

      const [transactionsResponse, membersResponse, loansResponse] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/transactions`, config),
        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/members`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/loans`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const combinedTransactions = [
        ...transactionsResponse.data,
        ...loansResponse.data.map((loan: any) => ({ ...loan, type: 'loan' })),
      ];

      setTransactions(combinedTransactions);
      setMembers(membersResponse.data.members || membersResponse.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredTransactions = transactions.filter(transaction => {
    const memberId =
      transaction.memberId ||
      (typeof transaction.user === 'object' ? transaction.user?._id : transaction.user);
    const member = members.find(m => m._id === memberId);
    const searchString = searchQuery.toLowerCase();

    const firstName =
      member?.firstName ||
      (typeof transaction.user === 'object' ? transaction.user?.firstName : '') ||
      '';
    const lastName =
      member?.lastName ||
      (typeof transaction.user === 'object' ? transaction.user?.lastName : '') ||
      '';

    if (transaction.type === 'loan') {
      return (
        firstName.toLowerCase().includes(searchString) ||
        lastName.toLowerCase().includes(searchString) ||
        (transaction.purpose || '').toLowerCase().includes(searchString)
      );
    }
    return (
      firstName.toLowerCase().includes(searchString) ||
      lastName.toLowerCase().includes(searchString) ||
      (transaction.description || '').toLowerCase().includes(searchString)
    );
  });

  const handleApproveTransaction = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/transactions/${id}`,
        { status: 'approved' } as Partial<Transaction>,
        config
      );
      setTransactions(prev => prev.map(t => (t._id === id ? { ...t, status: 'approved' } : t)));
    } catch (error) {
      console.error('Error approving transaction:', error);
    }
  };

  const handleRejectTransaction = async () => {
    if (!selectedTransactionId || !rejectionReason.trim()) return;
    setRejecting(true);
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const isLoan =
        transactions.find(t => t._id === selectedTransactionId)?.type === 'loan';
      const endpoint = isLoan
        ? `${process.env.NEXT_PUBLIC_API_URL}/loans/${selectedTransactionId}/status`
        : `${process.env.NEXT_PUBLIC_API_URL}/transactions/reject/${selectedTransactionId}`;

      const payload = isLoan
        ? { status: 'rejected', rejectionReason }
        : { rejectionReason };

      await axios.post(endpoint, payload, config);

      setTransactions(prev =>
        prev.map(t =>
          t._id === selectedTransactionId
            ? { ...t, status: 'rejected', rejectionReason }
            : t
        )
      );
      setShowRejectModal(false);
      setRejectionReason('');
      setSelectedTransactionId(null);
    } catch (error) {
      console.error('Error rejecting transaction:', error);
    } finally {
      setRejecting(false);
    }
  };

  const openRejectModal = (id: string) => {
    setSelectedTransactionId(id);
    setShowRejectModal(true);
  };

  const handleSearch = () => {
    fetchData({ startDate, endDate });
  };

  const handleViewReceipt = (transactionId: string) => {
    const token = localStorage.getItem('token');
    window.open(
      `${process.env.NEXT_PUBLIC_API_URL}/transactions/${transactionId}/receipt?token=${token}`,
      '_blank'
    );
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-medium text-tertiary-text">Loading transactions…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 max-w-full">
      {/* Header & Date Filter */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary-text tracking-tight">
            Transactions
          </h1>
          <p className="text-sm text-secondary-text mt-1">
            Review member deposits, withdrawals, and loan records across the cooperative.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="flex flex-1 sm:flex-initial items-center bg-surface border border-[var(--hairline-border)] rounded-xl p-1 gap-1.5">
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              aria-label="Start date"
              className="bg-transparent text-primary-text text-xs font-medium outline-none px-2.5 py-1.5 focus:text-primary transition-colors min-w-0 flex-1 sm:flex-initial tabular-nums"
            />
            <span className="text-tertiary-text text-xs">to</span>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              aria-label="End date"
              className="bg-transparent text-primary-text text-xs font-medium outline-none px-2.5 py-1.5 focus:text-primary transition-colors min-w-0 flex-1 sm:flex-initial tabular-nums"
            />
            <button
              type="button"
              onClick={handleSearch}
              className="btn-primary btn-tactile !rounded-lg px-3.5 py-1.5 text-xs font-semibold shrink-0"
            >
              Filter
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setStartDate('');
              setEndDate('');
              fetchData();
            }}
            className="btn-tactile w-9 h-9 shrink-0 flex items-center justify-center rounded-xl bg-surface border border-[var(--hairline-border)] text-secondary-text hover:text-primary-text transition-colors"
            title="Reset filters"
            aria-label="Reset filters"
          >
            <FiRotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-tertiary-text h-4 w-4 pointer-events-none" />
        <input
          type="text"
          placeholder="Search by member name, description, or loan purpose..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="input-apple !pl-11"
        />
      </div>

      {/* Table */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto min-h-[300px]">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-xs font-semibold text-secondary-text">
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Member</th>
                <th className="px-5 py-3.5 text-center">Type</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Description</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-border)] text-sm">
              {filteredTransactions.map(transaction => {
                const memberId =
                  transaction.memberId ||
                  (typeof transaction.user === 'object'
                    ? transaction.user?._id
                    : transaction.user);
                const member = members.find(m => m._id === memberId);
                const isCredit = ['deposit', 'loan_disbursement'].includes(transaction.type);
                const isRejected = transaction.status === 'rejected';
                const memberName = member
                  ? `${member.firstName} ${member.lastName}`
                  : typeof transaction.user === 'object'
                  ? `${transaction.user?.firstName} ${transaction.user?.lastName}`
                  : 'Unknown';

                return (
                  <tr
                    key={transaction._id}
                    className={`hover:bg-surface-lighter/50 transition-colors ${
                      isRejected ? 'opacity-55' : ''
                    }`}
                  >
                    <td className="px-5 py-4 text-xs font-medium text-secondary-text whitespace-nowrap tabular-nums">
                      {formatDate(transaction.date || transaction.createdAt || '')}
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-semibold text-primary-text">{memberName}</span>
                    </td>
                    <td className="px-5 py-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${
                          transaction.type === 'deposit'
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                            : transaction.type === 'withdrawal'
                            ? 'bg-red-500/10 border-red-500/20 text-red-500'
                            : transaction.type === 'loan'
                            ? 'bg-purple-500/10 border-purple-500/20 text-purple-600 dark:text-purple-400'
                            : 'bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400'
                        }`}
                      >
                        {transaction.type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap tabular-nums">
                      <div className="flex flex-col">
                        <span
                          className={`font-bold ${
                            isCredit
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-primary-text'
                          } ${isRejected ? 'line-through' : ''}`}
                        >
                          {isCredit ? '+' : '-'} {formatCurrency(transaction.amount)}
                        </span>
                        {(transaction.type === 'loan' || (transaction.remainingAmount || 0) > 0) && (
                          <span className="text-[11px] text-tertiary-text">
                            Balance: {formatCurrency(transaction.remainingAmount || 0)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 max-w-[220px]">
                      <p
                        className={`text-xs text-secondary-text truncate ${
                          isRejected ? 'line-through' : ''
                        }`}
                      >
                        {transaction.description || transaction.purpose || '—'}
                      </p>
                      {isRejected && transaction.rejectionReason && (
                        <p className="text-[11px] text-red-500 mt-0.5 truncate">
                          Reason: {transaction.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${
                          transaction.status === 'approved'
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                            : isRejected
                            ? 'bg-red-500/10 border-red-500/20 text-red-500'
                            : 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            transaction.status === 'approved'
                              ? 'bg-emerald-500'
                              : isRejected
                              ? 'bg-red-500'
                              : 'bg-amber-500'
                          }`}
                        />
                        {transaction.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="flex justify-end items-center gap-2">
                        {transaction.receiptUrl && (
                          <button
                            type="button"
                            onClick={() => handleViewReceipt(transaction._id)}
                            className="btn-tactile inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:bg-primary/15 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-lg transition-colors"
                          >
                            <FiFileText className="h-3.5 w-3.5" />
                            Receipt
                          </button>
                        )}
                        {transaction.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleApproveTransaction(transaction._id)}
                              title="Approve transaction"
                              aria-label="Approve transaction"
                              className="btn-tactile w-8 h-8 flex items-center justify-center rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white transition-colors"
                            >
                              <FiCheck className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openRejectModal(transaction._id)}
                              title="Reject transaction"
                              aria-label="Reject transaction"
                              className="btn-tactile w-8 h-8 flex items-center justify-center rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors"
                            >
                              <FiX className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredTransactions.length === 0 && (
          <div className="py-20 text-center text-sm text-tertiary-text">
            No transactions match your current filters.
          </div>
        )}
      </div>

      {/* Rejection Modal */}
      <AnimatePresence>
        {showRejectModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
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
              <div className="mb-4">
                <h3 className="font-display text-lg font-bold text-primary-text">
                  Reject Transaction
                </h3>
                <p className="text-xs text-secondary-text mt-1">
                  Provide a brief reason explaining why this transaction is being rejected.
                </p>
              </div>

              <textarea
                className="input-apple resize-none mb-5"
                rows={4}
                placeholder="Reason for rejection..."
                value={rejectionReason}
                onChange={e => setRejectionReason(e.target.value)}
                autoFocus
              />

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowRejectModal(false)}
                  disabled={rejecting}
                  className="flex-1 btn-tactile py-2.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRejectTransaction}
                  disabled={!rejectionReason.trim() || rejecting}
                  className="flex-[2] btn-tactile py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {rejecting ? 'Rejecting…' : 'Confirm Rejection'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
