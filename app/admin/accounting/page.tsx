'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import {
  FiBookOpen,
  FiCheckCircle,
  FiAlertTriangle,
  FiDownload,
  FiFilePlus,
  FiGrid,
  FiDollarSign,
  FiLayers,
  FiClipboard,
  FiEdit3,
  FiUsers,
  FiAward,
  FiRefreshCw,
} from 'react-icons/fi';
import { useAuth } from '@/app/context/AuthContext';
import {
  accountingGet,
  accountingPost,
  downloadAccountingFile,
  formatKobo,
} from '@/app/lib/accountingApi';

export default function AccountingBooksHub() {
  const { isMainAdmin } = useAuth();
  const [selectedYear, setSelectedYear] = useState(() => String(new Date().getFullYear()));
  const [trialBalance, setTrialBalance] = useState<any>(null);
  const [cashBook, setCashBook] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<'pdf' | 'xlsx' | null>(null);
  const [backfilling, setBackfilling] = useState(false);

  const years = Array.from({ length: 10 }, (_, i) => String(new Date().getFullYear() - 5 + i));

  const fetchSummary = useCallback(async () => {
    try {
      setLoading(true);
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const [tb, cb] = await Promise.all([
        accountingGet('/books/trial-balance', { fiscalYear: selectedYear }),
        accountingGet('/books/cash-book', { startDate: startOfMonth, endDate: now.toISOString(), channel: 'all' }),
      ]);
      setTrialBalance(tb);
      setCashBook(cb);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load books summary');
    } finally {
      setLoading(false);
    }
  }, [selectedYear]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const handleOneClickAgm = async (format: 'pdf' | 'xlsx') => {
    try {
      setExporting(format);
      await downloadAccountingFile(
        `/agm/${selectedYear}/export`,
        `AGM-Booklet-FY${selectedYear}.${format}`,
        { format }
      );
      toast.success(`AGM Booklet (${format.toUpperCase()}) downloaded`);
    } catch (err: any) {
      toast.error(err.message || 'AGM export failed');
    } finally {
      setExporting(null);
    }
  };

  const handleBackfill = async () => {
    try {
      setBackfilling(true);
      const res = await accountingPost('/backfill-legacy');
      if (res.skipped) {
        toast(res.reason || 'Backfill skipped');
      } else {
        const txCount = res.replayedTransactions || 0;
        const loanCount = res.replayedLoans || 0;
        const adjCount = res.reconcilingEntries || 0;
        toast.success(
          `Synced ${txCount} transactions, ${loanCount} loans, and ${adjCount} balance adjustments into the General Ledger`
        );
        await fetchSummary();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to backfill legacy balances');
    } finally {
      setBackfilling(false);
    }
  };

  const books = [
    {
      title: '1. Monthly Analysis Book',
      desc: 'Per-member monthly column sheet (Entrance Fee, Share Capital, Thrift Savings, Vol. Deposit, Loans, Interest, Refunds).',
      href: '/admin/accounting/analysis-book',
      icon: FiGrid,
      color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
    },
    {
      title: '2 & 3. Personal Ledgers & Passbooks',
      desc: 'Authoritative 1:1 member running-balance ledgers mirrored identically to every member passbook.',
      href: '/admin/members',
      icon: FiUsers,
      color: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
    },
    {
      title: '4 & 5. Loan Register & Bonds',
      desc: 'Permanent loan register, surety signatures, Payment Vouchers, printable Loan Bonds & President cancellation.',
      href: '/admin/accounting/loan-register',
      icon: FiClipboard,
      color: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
    },
    {
      title: '6. Minutes Book (with FINANCE)',
      desc: 'General & Executive meeting proceedings with auto-locked Cash Book FINANCE summaries and officer sign-offs.',
      href: '/admin/accounting/minutes',
      icon: FiEdit3,
      color: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
    },
    {
      title: '7. Double-Sided Cash Book',
      desc: 'Receipts (Dr.) vs Payments (Cr.) with Bal. b/d, L/F references, Cash/Bank columns, and Bal. c/d.',
      href: '/admin/accounting/cash-book',
      icon: FiDollarSign,
      color: 'text-teal-500 bg-teal-500/10 border-teal-500/20',
    },
    {
      title: '8. General Ledger & Trial Balance',
      desc: 'Chart of Accounts (L/F), account drilldown, Uriri-Oghene Trial Balance, Opening Balances & Audit Trail.',
      href: '/admin/accounting/general-ledger',
      icon: FiLayers,
      color: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
    },
    {
      title: 'Official Receipts & Payment Vouchers',
      desc: 'Issue sequential Receipts (Entrance Fees, sundry income) & Payment Vouchers (operating expenses, union payouts).',
      href: '/admin/accounting/vouchers',
      icon: FiFilePlus,
      color: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
    },
    {
      title: 'One-Click AGM Studio',
      desc: 'Configure statutory appropriation rates, draft executive reports, post AGM dividends & export the full booklet.',
      href: '/admin/accounting/agm',
      icon: FiAward,
      color: 'text-primary bg-primary/10 border-primary/20',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top AGM Hero & Ledger Integrity Banner */}
      <div className="surface-card p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                <FiBookOpen className="h-3.5 w-3.5" /> Double-Entry Accounting Core
              </span>
              {!loading && trialBalance && (
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border ${
                    trialBalance.isBalanced
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
                  }`}
                >
                  {trialBalance.isBalanced ? (
                    <FiCheckCircle className="h-3.5 w-3.5" />
                  ) : (
                    <FiAlertTriangle className="h-3.5 w-3.5" />
                  )}
                  {trialBalance.isBalanced
                    ? 'Trial Balance Balanced (DR = CR)'
                    : `Discrepancy: ${formatKobo(trialBalance.discrepancyKobo)}`}
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary-text tracking-tight">
              Cooperative Books of Account
            </h1>
            <p className="text-sm text-secondary-text mt-1">
              Every financial event posts atomically in integer kobo across all 8 cooperative books and reconciles into your Annual General Meeting (AGM) packet.
            </p>
          </div>

          {/* One-Click AGM Download Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              aria-label="Select Fiscal Year"
              className="rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3.5 py-2.5 text-sm font-semibold text-primary-text"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  FY {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => handleOneClickAgm('pdf')}
              disabled={exporting !== null}
              className="btn-primary btn-tactile !rounded-xl flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold disabled:opacity-60"
            >
              <FiDownload className="h-4 w-4" />
              {exporting === 'pdf' ? 'Generating PDF…' : 'One-Click AGM PDF'}
            </button>
            <button
              type="button"
              onClick={() => handleOneClickAgm('xlsx')}
              disabled={exporting !== null}
              className="btn-tactile flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-60"
            >
              <FiDownload className="h-4 w-4" />
              {exporting === 'xlsx' ? 'Exporting…' : 'AGM Excel'}
            </button>
          </div>
        </div>

        {/* Live KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-[var(--hairline-border)] tabular-nums">
          <div className="bg-surface-lighter border border-[var(--hairline-border)] rounded-xl p-4 min-w-0">
            <p className="text-xs text-tertiary-text font-medium truncate">Cash at Hand (1010)</p>
            <p className="text-xl font-bold text-primary-text mt-1 truncate">
              {loading ? '—' : formatKobo(cashBook?.closingCashKobo || 0)}
            </p>
          </div>
          <div className="bg-surface-lighter border border-[var(--hairline-border)] rounded-xl p-4 min-w-0">
            <p className="text-xs text-tertiary-text font-medium truncate">Cash at Bank (1020)</p>
            <p className="text-xl font-bold text-primary-text mt-1 truncate">
              {loading ? '—' : formatKobo(cashBook?.closingBankKobo || 0)}
            </p>
          </div>
          <div className="bg-surface-lighter border border-[var(--hairline-border)] rounded-xl p-4 min-w-0">
            <p className="text-xs text-tertiary-text font-medium truncate">Trial Balance Total (DR)</p>
            <p className="text-xl font-bold text-primary-text mt-1 truncate">
              {loading ? '—' : formatKobo(trialBalance?.totalDebitKobo || 0)}
            </p>
          </div>
          <div className="bg-surface-lighter border border-[var(--hairline-border)] rounded-xl p-4 min-w-0">
            <p className="text-xs text-tertiary-text font-medium truncate">Trial Balance Total (CR)</p>
            <p className="text-xl font-bold text-primary-text mt-1 truncate">
              {loading ? '—' : formatKobo(trialBalance?.totalCreditKobo || 0)}
            </p>
          </div>
        </div>
      </div>

      {/* 8 Cooperative Books Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {books.map((book) => (
          <Link
            key={book.title}
            href={book.href}
            className="surface-card btn-tactile p-5 hover:border-primary/40 transition-colors flex flex-col justify-between group min-w-0"
          >
            <div>
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-3.5 ${book.color}`}>
                <book.icon className="h-5 w-5" />
              </div>
              <h2 className="text-sm font-bold text-primary-text group-hover:text-primary transition-colors">
                {book.title}
              </h2>
              <p className="text-xs text-secondary-text mt-1.5 leading-relaxed">{book.desc}</p>
            </div>
            <span className="text-xs font-semibold text-primary mt-4 inline-flex items-center gap-1">
              Open Book →
            </span>
          </Link>
        ))}
      </div>

      {/* Legacy Backfill Utility for Main Admin */}
      {isMainAdmin && (
        <div className="surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-primary-text">Legacy Cooperative Balance Migration</h3>
            <p className="text-xs text-secondary-text mt-0.5">
              Replays historical completed transactions and loans into member-level journal entries (populating Monthly Analysis Books, Passbooks, Cash Book, and Trial Balance) and reconciles any remaining opening balances. Safe to re-run to upgrade an earlier summary backfill.
            </p>
          </div>
          <button
            type="button"
            onClick={handleBackfill}
            disabled={backfilling}
            className="btn-tactile shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-4 py-2.5 text-xs font-semibold text-primary-text hover:border-primary/40 disabled:opacity-50"
          >
            <FiRefreshCw className={`h-3.5 w-3.5 ${backfilling ? 'animate-spin' : ''}`} />
            {backfilling ? 'Backfilling…' : 'Backfill Legacy Balances'}
          </button>
        </div>
      )}
    </div>
  );
}
