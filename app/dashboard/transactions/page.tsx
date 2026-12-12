'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { FiAlertCircle, FiBookOpen, FiFileText, FiFilter, FiSearch } from 'react-icons/fi';
import { Transaction } from '@/app/types';
import PayNowButton from '@/app/components/PayNowButton';

export default function Transactions() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  const [activeQuickFilter, setActiveQuickFilter] = useState<'all' | '5' | '10'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const fetchTransactions = useCallback(
    async (params: Record<string, string | number> = {}) => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/auth/login');
          return;
        }

        const response = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/transactions/history`,
          {
            headers: { Authorization: `Bearer ${token}` },
            params: { ...params },
          }
        );

        setFilteredTransactions(response.data.transactions || []);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching transactions:', err);
        setError('Failed to load transactions. Please try again.');
        setLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(amount);

  const handleFilter = () => {
    setActiveQuickFilter('all');
    fetchTransactions({ startDate, endDate });
  };

  const handleQuickFilter = (limit: 5 | 10) => {
    setActiveQuickFilter(String(limit) as '5' | '10');
    fetchTransactions({ limit });
  };

  const handleClear = () => {
    setStartDate('');
    setEndDate('');
    setActiveQuickFilter('all');
    fetchTransactions();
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
        <div className="flex flex-col items-center gap-3">
          <div className="w-7 h-7 border-2 border-primary/25 border-t-primary rounded-full animate-spin" />
          <p className="text-secondary-text text-xs font-medium">Loading transaction history...</p>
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
    <div className="space-y-6 pb-16 text-primary-text w-full max-w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div className="min-w-0">
          <span className="text-xs font-semibold text-primary block mb-1">Personal Ledger</span>
          <h1 className="font-display font-normal text-3xl sm:text-4xl text-primary-text tracking-[-0.025em]">
            Transactions
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto shrink-0">
          <Link
            href="/payment-ledger"
            className="btn-secondary btn-tactile !rounded-xl !py-2.5 !px-4 text-xs font-semibold inline-flex items-center gap-2 flex-1 sm:flex-initial justify-center"
          >
            <FiBookOpen className="w-3.5 h-3.5 text-primary" />
            <span>Payment Ledger</span>
          </Link>
          <div className="flex-1 sm:flex-initial min-w-0">
            <PayNowButton size="sm" />
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Filter Card */}
        <div className="lg:col-span-4 w-full min-w-0">
          <div className="surface-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-[var(--hairline-border)]">
              <FiFilter className="text-primary w-4 h-4" />
              <h2 className="text-sm font-semibold text-primary-text font-sans">Filter Records</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-secondary-text mb-1.5">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input-apple"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-secondary-text mb-1.5">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="input-apple"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleFilter}
              className="w-full btn-primary btn-tactile !rounded-xl !py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              <FiSearch className="w-3.5 h-3.5" />
              <span>Apply Filter</span>
            </button>

            <div className="pt-3 border-t border-[var(--hairline-border)]">
              <span className="block text-xs font-medium text-tertiary-text mb-2.5">
                Quick Filters
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickFilter(5)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold btn-tactile ${
                    activeQuickFilter === '5'
                      ? 'bg-primary text-white'
                      : 'bg-[var(--surface-subtle)] text-secondary-text hover:text-primary-text shadow-[0_0_0_1px_var(--hairline-border)]'
                  }`}
                >
                  Recent 5
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickFilter(10)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold btn-tactile ${
                    activeQuickFilter === '10'
                      ? 'bg-primary text-white'
                      : 'bg-[var(--surface-subtle)] text-secondary-text hover:text-primary-text shadow-[0_0_0_1px_var(--hairline-border)]'
                  }`}
                >
                  Recent 10
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="px-2.5 py-1.5 text-xs font-semibold text-primary hover:underline btn-tactile"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Transactions Table Card */}
        <div className="lg:col-span-8 w-full min-w-0">
          <div className="surface-card overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[var(--hairline-border)] flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-primary-text font-sans tracking-tight">
                  Transaction History
                </h2>
                <p className="text-xs text-secondary-text mt-0.5 tabular-nums">
                  {filteredTransactions.length} record{filteredTransactions.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto min-h-[280px]">
              <table className="w-full text-left border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-[var(--hairline-border)] bg-[var(--surface-subtle)]">
                    <th className="px-5 py-3 text-xs font-semibold text-secondary-text">Date</th>
                    <th className="px-5 py-3 text-xs font-semibold text-secondary-text">
                      Description
                    </th>
                    <th className="px-5 py-3 text-xs font-semibold text-secondary-text">Status</th>
                    <th className="px-5 py-3 text-xs font-semibold text-secondary-text text-right">
                      Amount
                    </th>
                    <th className="px-5 py-3 text-xs font-semibold text-secondary-text text-right">
                      Receipt
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hairline-border)]">
                  {filteredTransactions.map((transaction) => {
                    const isCredit = ['deposit', 'loan_disbursement'].includes(transaction.type);
                    const isRejected = transaction.status === 'rejected';
                    const typeTone =
                      transaction.type === 'deposit'
                        ? 'bg-emerald-500/10 text-emerald-500'
                        : transaction.type === 'withdrawal'
                        ? 'bg-red-500/10 text-red-500'
                        : 'bg-blue-500/10 text-blue-500';
                    const statusTone =
                      transaction.status === 'approved'
                        ? 'bg-emerald-500/10 text-emerald-500'
                        : isRejected
                        ? 'bg-red-500/10 text-red-500'
                        : 'bg-amber-500/10 text-amber-500';

                    return (
                      <tr
                        key={transaction._id}
                        className={`hover:bg-[var(--surface-subtle)] transition-colors duration-150 ${
                          isRejected ? 'opacity-55' : ''
                        }`}
                      >
                        <td className="px-5 py-4 whitespace-nowrap text-xs font-medium text-secondary-text">
                          {formatDate(transaction.date)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="max-w-xs min-w-0">
                            <p className="text-sm font-semibold text-primary-text truncate">
                              {transaction.description}
                            </p>
                            <span
                              className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${typeTone}`}
                            >
                              {transaction.type.replace('_', ' ')}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize w-fit ${statusTone}`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />
                              {transaction.status}
                            </span>
                            {isRejected && transaction.rejectionReason && (
                              <span className="text-[11px] text-red-500 max-w-[140px] truncate">
                                {transaction.rejectionReason}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap tabular-nums">
                          <span
                            className={`text-sm font-semibold ${
                              isRejected
                                ? 'line-through text-secondary-text'
                                : isCredit
                                ? 'text-emerald-500'
                                : 'text-primary-text'
                            }`}
                          >
                            {isCredit ? '+' : '-'}
                            {formatCurrency(transaction.amount)}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          {transaction.receiptUrl && (
                            <button
                              type="button"
                              onClick={() => handleViewReceipt(transaction._id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-primary bg-primary/10 hover:bg-primary hover:text-white transition-colors btn-tactile"
                            >
                              <FiFileText className="w-3.5 h-3.5" />
                              <span>Receipt</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}

                  {filteredTransactions.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-14 text-center">
                        <p className="text-sm font-medium text-primary-text">
                          No transactions found
                        </p>
                        <p className="text-xs text-secondary-text mt-1">
                          Try adjusting your date range or clearing filters.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
