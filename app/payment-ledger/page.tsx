'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { motion, useReducedMotion } from 'framer-motion';
import { useAuth } from '@/app/context/AuthContext';
import { FiArrowLeft, FiBookOpen, FiFileText } from 'react-icons/fi';

// Threshold date separating legacy (pre-passbook) from split transactions
const PASSBOOK_THRESHOLD = new Date('2026-05-14T00:00:00Z');

// ─── Types ────────────────────────────────────────────────────────────────────
interface PassbookRow {
  _id: string;
  date: string | null;
  particulars: string;
  isOpeningBalance?: boolean;
  isLegacy?: boolean;
  receiptUrl?: string;
  share:        { dr: number; cr: number; bal: number };
  thrift:       { dr: number; cr: number; bal: number };
  deposits:     { dr: number; cr: number; bal: number };
  loan:         { dr: number; cr: number; bal: number };
  mobilization: { dr: number; cr: number; bal: number };
  totalAssets:  { dr: number; cr: number; bal: number };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(n);

const fmtDate = (d: string | null) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const cell = (n: number, prefix = '') =>
  n > 0 ? `${prefix}₦${n.toLocaleString()}` : '—';

// ─── Component ────────────────────────────────────────────────────────────────
export default function PaymentLedger() {
  const { user, loading: authLoading } = useAuth();
  const shouldReduceMotion = useReducedMotion();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchTransactions = useCallback(async (params: Record<string, string> = {}) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/transactions/history`,
        {
          headers: { Authorization: `Bearer ${token}` },
          // Fetch all to compute correct running balances
          params: { limit: 1000, ...params },
        }
      );
      setTransactions(res.data.transactions || []);
    } catch (err) {
      console.error('Error fetching transactions:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) fetchTransactions();
  }, [user, fetchTransactions]);

  const handleViewReceipt = (txId: string) => {
    const token = localStorage.getItem('token');
    window.open(
      `${process.env.NEXT_PUBLIC_API_URL}/transactions/${txId}/receipt?token=${token}`,
      '_blank'
    );
  };

  // ── Loading spinner ──────────────────────────────────────────────────────────
  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background pt-32 pb-20 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-medium text-tertiary-text">Loading passbook…</p>
        </div>
      </div>
    );
  }

  // ── Derive key values from the authenticated user ────────────────────────────
  const prePassbookBalance = user?.prePassbookBalance ?? 0;

  // ── Sort all completed transactions oldest → newest ──────────────────────────
  const completedTxns = transactions
    .filter(tx => tx.status === 'completed')
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  // ── Compute how much of prePassbookBalance is already in the DB as legacy
  //    transactions so we can avoid double-counting.
  const legacyNetInDB = completedTxns
    .filter(tx => new Date(tx.date) < PASSBOOK_THRESHOLD && !tx.ledgerBreakdown)
    .reduce((sum, tx) => {
      if (tx.type === 'deposit') return sum + tx.amount;
      if (tx.type === 'withdrawal') return sum - (tx.amount + (tx.platformFee ?? 0));
      return sum;
    }, 0);

  const openingBalanceGap = Math.max(0, prePassbookBalance - legacyNetInDB);

  // ── Build passbook rows ──────────────────────────────────────────────────────
  let runningShare = 0;
  let runningThrift = 0;
  let runningDeposits = 0;
  let runningLoan = 0;
  let runningMobilization = 0;
  let runningAssets = 0;

  const passbookRows: PassbookRow[] = [];

  if (openingBalanceGap > 0) {
    runningAssets = openingBalanceGap;
    passbookRows.push({
      _id: '__opening_balance__',
      date: null,
      particulars: 'Opening Balance (Pre-Passbook)',
      isOpeningBalance: true,
      share: { dr: 0, cr: 0, bal: 0 },
      thrift: { dr: 0, cr: 0, bal: 0 },
      deposits: { dr: 0, cr: 0, bal: 0 },
      loan: { dr: 0, cr: 0, bal: 0 },
      mobilization: { dr: 0, cr: 0, bal: 0 },
      totalAssets: { dr: 0, cr: openingBalanceGap, bal: runningAssets },
    });
  }

  for (const tx of completedTxns) {
    const isLegacy = new Date(tx.date) < PASSBOOK_THRESHOLD && !tx.ledgerBreakdown;
    let particulars = tx.description || '';

    let shareDR = 0, shareCR = 0;
    let thriftDR = 0, thriftCR = 0;
    let depDR = 0, depCR = 0;
    let loanDR = 0, loanCR = 0;
    let mobDR = 0, mobCR = 0;
    let assetsCR = 0, assetsDR = 0;

    if (isLegacy) {
      if (tx.type === 'deposit') {
        particulars = particulars || 'Monthly Contribution';
        assetsCR = tx.amount;
      } else if (tx.type === 'withdrawal') {
        particulars = particulars || 'Debit Settlement';
        assetsDR = tx.amount + (tx.platformFee ?? 0);
      }
    } else {
      if (tx.type === 'deposit') {
        particulars = particulars || 'Monthly Contribution';
        const bd = tx.ledgerBreakdown ?? {
          shareCapital: 0,
          thriftSavings: 0,
          deposits: tx.amount,
          capitalMobilization: 0,
        };
        shareCR = bd.shareCapital ?? 0;
        thriftCR = bd.thriftSavings ?? 0;
        depCR = bd.deposits ?? 0;
        mobCR = bd.capitalMobilization ?? 0;
        assetsCR = shareCR + thriftCR + depCR + mobCR;
      } else if (tx.type === 'withdrawal') {
        particulars = particulars || 'Debit Settlement';
        depDR = tx.amount + (tx.platformFee ?? 0);
        assetsDR = depDR;
      } else if (tx.type === 'loan_disbursement') {
        particulars = particulars || 'Loan Disbursement';
        loanDR = tx.amount;
      } else if (tx.type === 'loan_repayment') {
        particulars = particulars || 'Loan Repayment';
        loanCR = tx.amount;
      } else if (tx.type === 'interest_payment') {
        particulars = particulars || 'Loan Interest Deduction';
        depDR = tx.amount;
        assetsDR = tx.amount;
      }
    }

    runningShare += shareCR - shareDR;
    runningThrift += thriftCR - thriftDR;
    runningDeposits += depCR - depDR;
    runningLoan += loanDR - loanCR;
    runningMobilization += mobCR - mobDR;
    runningAssets += assetsCR - assetsDR;

    passbookRows.push({
      _id: tx._id,
      date: tx.date,
      particulars,
      isLegacy,
      receiptUrl: tx.receiptUrl,
      share: { dr: shareDR, cr: shareCR, bal: runningShare },
      thrift: { dr: thriftDR, cr: thriftCR, bal: runningThrift },
      deposits: { dr: depDR, cr: depCR, bal: runningDeposits },
      loan: { dr: loanDR, cr: loanCR, bal: runningLoan },
      mobilization: { dr: mobDR, cr: mobCR, bal: runningMobilization },
      totalAssets: { dr: assetsDR, cr: assetsCR, bal: runningAssets },
    });
  }

  // Display newest first in the UI
  const displayRows = [...passbookRows].reverse();

  // ── Summary card values ──────────────────────────────────────────────────────
  const totalWithdrawable =
    prePassbookBalance + (user?.ledgerBalances?.deposits ?? 0);

  const shareCapitalBal = user?.ledgerBalances?.shareCapital ?? runningShare;
  const thriftSavingsBal = user?.ledgerBalances?.thriftSavings ?? runningThrift;
  const capitalMobilizationBal = user?.ledgerBalances?.capitalMobilization ?? runningMobilization;
  const totalAssetsBal = user?.accountBalance ?? runningAssets;

  const enterTransition = shouldReduceMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, bounce: 0, duration: 0.35 };

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-background relative isolate pt-24 sm:pt-28 pb-20 px-4 sm:px-6">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-grid-subtle opacity-75" aria-hidden="true" />
      <motion.main
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={enterTransition}
        className="max-w-[100rem] mx-auto space-y-6 sm:space-y-8"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <Link
              href="/dashboard/transactions"
              className="inline-flex items-center gap-2 text-xs font-semibold text-tertiary-text hover:text-primary-text transition-colors mb-4 btn-tactile"
            >
              <span className="w-7 h-7 rounded-lg bg-surface border border-[var(--hairline-border)] flex items-center justify-center">
                <FiArrowLeft className="h-3.5 w-3.5" />
              </span>
              <span>Back to Transactions</span>
            </Link>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-primary-text">
              Membership Passbook
            </h1>
            <p className="text-sm text-secondary-text mt-1">
              Running balances across your cooperative equity, savings, and loan accounts.
            </p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {/* Total Assets */}
          <div className="surface-card !bg-emerald-500/10 !border-emerald-500/25 p-5 flex flex-col justify-between col-span-1 sm:col-span-2 xl:col-span-1">
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-3">
              Total Assets
            </span>
            <div>
              <p className="text-xl font-bold tracking-tight text-emerald-700 dark:text-emerald-300 tabular-nums truncate">
                {fmt(totalAssetsBal)}
              </p>
              <span className="text-[11px] font-medium text-emerald-600/80 dark:text-emerald-400/80">
                All categories
              </span>
            </div>
          </div>

          {/* Withdrawable (deposits) */}
          <div className="surface-card p-5 flex flex-col justify-between">
            <span className="text-xs font-medium text-secondary-text mb-3">
              Withdrawable
            </span>
            <div>
              <p className="text-xl font-bold tracking-tight text-primary-text tabular-nums truncate">
                {fmt(totalWithdrawable)}
              </p>
              <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                Liquid balance
              </span>
            </div>
          </div>

          {/* Share Capital */}
          <div className="surface-card p-5 flex flex-col justify-between">
            <span className="text-xs font-medium text-secondary-text mb-3">
              Share Capital
            </span>
            <div>
              <p className="text-xl font-bold tracking-tight text-primary-text tabular-nums truncate">
                {fmt(shareCapitalBal)}
              </p>
              <span className="text-[11px] font-medium text-primary">
                Membership equity
              </span>
            </div>
          </div>

          {/* Thrift Savings */}
          <div className="surface-card p-5 flex flex-col justify-between">
            <span className="text-xs font-medium text-secondary-text mb-3">
              Thrift Savings
            </span>
            <div>
              <p className="text-xl font-bold tracking-tight text-primary-text tabular-nums truncate">
                {fmt(thriftSavingsBal)}
              </p>
              <span className="text-[11px] font-medium text-primary">
                Mandatory savings
              </span>
            </div>
          </div>

          {/* Capital Mobilization */}
          <div className="surface-card p-5 flex flex-col justify-between">
            <span className="text-xs font-medium text-secondary-text mb-3">
              Capital Mobilization
            </span>
            <div>
              <p className="text-xl font-bold tracking-tight text-primary-text tabular-nums truncate">
                {fmt(capitalMobilizationBal)}
              </p>
              <span className="text-[11px] font-medium text-tertiary-text">
                Special projects
              </span>
            </div>
          </div>

          {/* Outstanding Loan */}
          <div className="surface-card p-5 flex flex-col justify-between">
            <span className="text-xs font-medium text-secondary-text mb-3">
              Outstanding Loan
            </span>
            <div>
              <p
                className={`text-xl font-bold tracking-tight tabular-nums truncate ${
                  runningLoan > 0 ? 'text-rose-500' : 'text-primary-text'
                }`}
              >
                {fmt(runningLoan)}
              </p>
              <span className="text-[11px] font-medium text-tertiary-text">
                Repayment balance
              </span>
            </div>
          </div>
        </div>

        {/* Date Filters */}
        <div className="surface-card p-5">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1 space-y-1.5">
              <label className="block text-xs font-semibold text-secondary-text">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="input-apple text-sm tabular-nums"
              />
            </div>
            <div className="flex-1 space-y-1.5">
              <label className="block text-xs font-semibold text-secondary-text">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="input-apple text-sm tabular-nums"
              />
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => fetchTransactions({ startDate, endDate })}
                className="flex-1 sm:flex-initial btn-primary btn-tactile !rounded-xl px-5 h-[42px] text-xs font-semibold"
              >
                Apply Filter
              </button>
              <button
                type="button"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                  fetchTransactions();
                }}
                className="btn-tactile bg-surface-lighter hover:bg-surface border border-[var(--hairline-border)] text-primary-text font-semibold text-xs px-5 rounded-xl h-[42px] transition-colors"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Passbook Table */}
        <div className="surface-card overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-[var(--hairline-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <FiBookOpen className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-primary-text">
                  Transaction Passbook
                </h2>
                <p className="text-xs text-tertiary-text">
                  {displayRows.length} {displayRows.length === 1 ? 'entry' : 'entries'}
                </p>
              </div>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-4 text-xs text-secondary-text">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400 inline-block shrink-0" />
                Legacy (pre-passbook)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-primary inline-block shrink-0" />
                Split by category
              </span>
            </div>
          </div>

          <div className="overflow-x-auto min-h-[340px]">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-[11px] font-semibold text-secondary-text">
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Particulars</th>
                  <th className="py-3.5 px-3 text-center border-l border-[var(--hairline-border)]">
                    Share Capital
                    <span className="block text-[10px] font-normal text-tertiary-text">CR | BAL</span>
                  </th>
                  <th className="py-3.5 px-3 text-center border-l border-[var(--hairline-border)]">
                    Thrift Savings
                    <span className="block text-[10px] font-normal text-tertiary-text">CR | BAL</span>
                  </th>
                  <th className="py-3.5 px-3 text-center border-l border-[var(--hairline-border)]">
                    Vol. Deposits
                    <span className="block text-[10px] font-normal text-tertiary-text">DR / CR | BAL</span>
                  </th>
                  <th className="py-3.5 px-3 text-center border-l border-[var(--hairline-border)]">
                    Member Loan
                    <span className="block text-[10px] font-normal text-tertiary-text">DR / CR | BAL</span>
                  </th>
                  <th className="py-3.5 px-3 text-center border-l border-[var(--hairline-border)]">
                    Cap. Mobilization
                    <span className="block text-[10px] font-normal text-tertiary-text">CR | BAL</span>
                  </th>
                  <th className="py-3.5 px-3 text-center border-l border-emerald-500/25 text-emerald-600 dark:text-emerald-400">
                    Total Assets
                    <span className="block text-[10px] font-normal opacity-75">DR / CR | BAL</span>
                  </th>
                  <th className="py-3.5 px-4 text-right border-l border-[var(--hairline-border)]">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-border)] text-xs tabular-nums">
                {displayRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-16 text-center text-sm text-tertiary-text"
                    >
                      No entries recorded in your passbook yet.
                    </td>
                  </tr>
                ) : (
                  displayRows.map(row => {
                    const isOpening = row.isOpeningBalance;
                    const isLegacy = row.isLegacy;

                    const rowBg = isOpening
                      ? 'bg-emerald-500/[0.06]'
                      : isLegacy
                      ? 'bg-amber-500/[0.05]'
                      : '';

                    return (
                      <tr key={row._id} className={`hover:bg-primary/[0.04] transition-colors ${rowBg}`}>
                        {/* Date */}
                        <td className="py-3.5 px-4 font-medium text-primary-text whitespace-nowrap">
                          {fmtDate(row.date)}
                        </td>

                        {/* Particulars */}
                        <td className="py-3.5 px-4 text-primary-text max-w-[200px]">
                          <span className="truncate block font-medium">{row.particulars}</span>
                          {isOpening && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                              Opening Balance
                            </span>
                          )}
                          {isLegacy && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
                              Pre-Passbook
                            </span>
                          )}
                        </td>

                        {/* Share Capital */}
                        <td className="py-3.5 px-3 text-center border-l border-[var(--hairline-border)] text-secondary-text whitespace-nowrap">
                          {isLegacy || isOpening ? (
                            <span className="text-tertiary-text/40">—</span>
                          ) : (
                            <>
                              {cell(row.share.cr, '+')}{' '}
                              <span className="text-primary-text font-medium">
                                | ₦{row.share.bal.toLocaleString()}
                              </span>
                            </>
                          )}
                        </td>

                        {/* Thrift Savings */}
                        <td className="py-3.5 px-3 text-center border-l border-[var(--hairline-border)] text-secondary-text whitespace-nowrap">
                          {isLegacy || isOpening ? (
                            <span className="text-tertiary-text/40">—</span>
                          ) : (
                            <>
                              {cell(row.thrift.cr, '+')}{' '}
                              <span className="text-primary-text font-medium">
                                | ₦{row.thrift.bal.toLocaleString()}
                              </span>
                            </>
                          )}
                        </td>

                        {/* Vol. Deposits */}
                        <td className="py-3.5 px-3 text-center border-l border-[var(--hairline-border)] text-secondary-text whitespace-nowrap">
                          {isLegacy || isOpening ? (
                            <span className="text-tertiary-text/40">—</span>
                          ) : (
                            <>
                              {row.deposits.dr > 0 ? (
                                <span className="text-rose-500">-₦{row.deposits.dr.toLocaleString()}</span>
                              ) : (
                                cell(row.deposits.cr, '+')
                              )}{' '}
                              <span className="text-primary-text font-medium">
                                | ₦{row.deposits.bal.toLocaleString()}
                              </span>
                            </>
                          )}
                        </td>

                        {/* Member Loan */}
                        <td className="py-3.5 px-3 text-center border-l border-[var(--hairline-border)] text-secondary-text whitespace-nowrap">
                          {isOpening ? (
                            <span className="text-tertiary-text/40">—</span>
                          ) : (
                            <>
                              {row.loan.dr > 0 ? (
                                `+₦${row.loan.dr.toLocaleString()}`
                              ) : row.loan.cr > 0 ? (
                                <span className="text-emerald-600 dark:text-emerald-400">
                                  -₦{row.loan.cr.toLocaleString()}
                                </span>
                              ) : (
                                '—'
                              )}{' '}
                              <span className="text-rose-500 font-semibold">
                                | ₦{row.loan.bal.toLocaleString()}
                              </span>
                            </>
                          )}
                        </td>

                        {/* Cap. Mobilization */}
                        <td className="py-3.5 px-3 text-center border-l border-[var(--hairline-border)] text-secondary-text whitespace-nowrap">
                          {isLegacy || isOpening ? (
                            <span className="text-tertiary-text/40">—</span>
                          ) : (
                            <>
                              {cell(row.mobilization.cr, '+')}{' '}
                              <span className="text-primary-text font-medium">
                                | ₦{row.mobilization.bal.toLocaleString()}
                              </span>
                            </>
                          )}
                        </td>

                        {/* Total Assets */}
                        <td className="py-3.5 px-3 text-center border-l border-emerald-500/25 whitespace-nowrap">
                          {row.totalAssets.dr > 0 && (
                            <span className="text-rose-500 mr-1">
                              -₦{row.totalAssets.dr.toLocaleString()}
                            </span>
                          )}
                          {row.totalAssets.cr > 0 && (
                            <span className="text-emerald-600 dark:text-emerald-400 mr-1">
                              +₦{row.totalAssets.cr.toLocaleString()}
                            </span>
                          )}
                          {row.totalAssets.dr === 0 && row.totalAssets.cr === 0 && (
                            <span className="text-tertiary-text/40 mr-1">—</span>
                          )}
                          <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                            | ₦{row.totalAssets.bal.toLocaleString()}
                          </span>
                        </td>

                        {/* Receipt */}
                        <td className="py-3.5 px-4 text-right border-l border-[var(--hairline-border)] whitespace-nowrap">
                          {row.receiptUrl ? (
                            <button
                              type="button"
                              onClick={() => handleViewReceipt(row._id)}
                              className="btn-tactile bg-primary/10 hover:bg-primary/20 text-primary px-2.5 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1.5 text-xs font-semibold"
                            >
                              <FiFileText className="w-3.5 h-3.5" /> View
                            </button>
                          ) : isOpening ? (
                            <span className="text-emerald-600/70 dark:text-emerald-400/70 text-[11px]">
                              Opening Bal
                            </span>
                          ) : (
                            <span className="text-tertiary-text text-[11px]">System Manual</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </motion.main>
    </div>
  );
}
