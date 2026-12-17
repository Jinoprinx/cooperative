'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { FiCheckCircle, FiDownload } from 'react-icons/fi';
import {
  accountingGet,
  downloadAccountingFile,
  formatDateShort,
  formatKobo,
} from '@/app/lib/accountingApi';

export default function CashBookPage() {
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [channel, setChannel] = useState<'all' | 'cash' | 'bank'>('all');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchCashBook = useCallback(async () => {
    try {
      setLoading(true);
      const res = await accountingGet('/books/cash-book', {
        startDate,
        endDate: `${endDate}T23:59:59`,
        channel,
      });
      setData(res);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load Cash Book');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, channel]);

  useEffect(() => {
    fetchCashBook();
  }, [fetchCashBook]);

  const handleExport = async (format: 'pdf' | 'xlsx') => {
    try {
      await downloadAccountingFile(`/books/cash-book`, `cash-book-${startDate}-to-${endDate}.${format}`, {
        startDate,
        endDate: `${endDate}T23:59:59`,
        channel,
        format,
      });
      toast.success(`Cash Book (${format.toUpperCase()}) downloaded`);
    } catch (err: any) {
      toast.error(err.message || 'Export failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="font-display text-2xl font-bold text-primary-text">
              Book 7: Cash Book (Dr. Receipts / Cr. Payments)
            </h1>
            {data?.isBalanced && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                <FiCheckCircle className="h-3 w-3" /> Balanced
              </span>
            )}
          </div>
          <p className="text-xs text-secondary-text">
            Double-sided cooperative Cash & Bank Book showing Opening Bal. b/d, Ledger Folio (L/F), and Closing Bal. c/d.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-xs text-primary-text"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-xs text-primary-text"
          />
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value as any)}
            className="rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-xs font-semibold text-primary-text"
          >
            <option value="all">Cash + Bank</option>
            <option value="cash">Cash at Hand (1010)</option>
            <option value="bank">Cash at Bank (1020)</option>
          </select>
          <button
            type="button"
            onClick={() => handleExport('pdf')}
            className="btn-primary btn-tactile !rounded-xl inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
          >
            <FiDownload className="h-3.5 w-3.5" /> PDF
          </button>
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 text-xs font-semibold"
          >
            <FiDownload className="h-3.5 w-3.5" /> Excel
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="surface-card p-4">
          <p className="text-xs text-tertiary-text">Opening Bal. b/d</p>
          <p className="text-lg font-bold text-primary-text mt-1">
            {loading ? '—' : formatKobo(data?.openingTotalKobo || 0)}
          </p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs text-tertiary-text">Period Receipts (Dr.)</p>
          <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {loading ? '—' : formatKobo(data?.periodReceiptsTotalKobo || 0)}
          </p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs text-tertiary-text">Period Payments (Cr.)</p>
          <p className="text-lg font-bold text-amber-600 dark:text-amber-400 mt-1">
            {loading ? '—' : formatKobo(data?.periodPaymentsTotalKobo || 0)}
          </p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs text-tertiary-text">Closing Bal. c/d</p>
          <p className="text-lg font-bold text-primary-text mt-1">
            {loading ? '—' : formatKobo(data?.closingTotalKobo || 0)}
          </p>
        </div>
      </div>

      {/* Classic Double-Sided Cash Book */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Debit Side (Receipts) */}
        <div className="surface-card overflow-hidden">
          <div className="px-4 py-3 bg-emerald-500/10 border-b border-emerald-500/20 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Debit Side (Dr.) — Receipts
            </span>
            <span className="text-xs font-bold tabular-nums text-primary-text">
              Total: {formatKobo(data?.totalDrKobo || 0)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-surface-lighter border-b border-[var(--hairline-border)] text-tertiary-text">
                <tr>
                  <th className="px-3 py-2.5 text-left">Date</th>
                  <th className="px-3 py-2.5 text-left">Particular</th>
                  <th className="px-3 py-2.5 text-center">L/F</th>
                  <th className="px-3 py-2.5 text-right">Cash</th>
                  <th className="px-3 py-2.5 text-right">Bank</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                <tr className="bg-surface-lighter/50 font-semibold">
                  <td className="px-3 py-2">{formatDateShort(startDate)}</td>
                  <td className="px-3 py-2">To Balance b/d</td>
                  <td className="px-3 py-2 text-center">B/d</td>
                  <td className="px-3 py-2 text-right">{formatKobo(data?.openingCashKobo || 0, false)}</td>
                  <td className="px-3 py-2 text-right">{formatKobo(data?.openingBankKobo || 0, false)}</td>
                </tr>
                {(data?.debits || []).map((d: any, idx: number) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 text-secondary-text whitespace-nowrap">{formatDateShort(d.date)}</td>
                    <td className="px-3 py-2 text-primary-text">
                      <div className="font-medium">{d.particular}</div>
                      <div className="text-[10px] text-tertiary-text font-mono">{d.refNo}</div>
                    </td>
                    <td className="px-3 py-2 text-center font-mono text-tertiary-text">{d.ledgerFolio}</td>
                    <td className="px-3 py-2 text-right">{d.cashKobo ? formatKobo(d.cashKobo, false) : '—'}</td>
                    <td className="px-3 py-2 text-right">{d.bankKobo ? formatKobo(d.bankKobo, false) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Credit Side (Payments) */}
        <div className="surface-card overflow-hidden">
          <div className="px-4 py-3 bg-amber-500/10 border-b border-amber-500/20 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Credit Side (Cr.) — Payments
            </span>
            <span className="text-xs font-bold tabular-nums text-primary-text">
              Total: {formatKobo(data?.totalCrKobo || 0)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-surface-lighter border-b border-[var(--hairline-border)] text-tertiary-text">
                <tr>
                  <th className="px-3 py-2.5 text-left">Date</th>
                  <th className="px-3 py-2.5 text-left">Particular</th>
                  <th className="px-3 py-2.5 text-center">L/F</th>
                  <th className="px-3 py-2.5 text-right">Cash</th>
                  <th className="px-3 py-2.5 text-right">Bank</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                {(data?.credits || []).map((c: any, idx: number) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 text-secondary-text whitespace-nowrap">{formatDateShort(c.date)}</td>
                    <td className="px-3 py-2 text-primary-text">
                      <div className="font-medium">{c.particular}</div>
                      <div className="text-[10px] text-tertiary-text font-mono">{c.refNo}</div>
                    </td>
                    <td className="px-3 py-2 text-center font-mono text-tertiary-text">{c.ledgerFolio}</td>
                    <td className="px-3 py-2 text-right">{c.cashKobo ? formatKobo(c.cashKobo, false) : '—'}</td>
                    <td className="px-3 py-2 text-right">{c.bankKobo ? formatKobo(c.bankKobo, false) : '—'}</td>
                  </tr>
                ))}
                <tr className="bg-surface-lighter/50 font-semibold">
                  <td className="px-3 py-2">{formatDateShort(endDate)}</td>
                  <td className="px-3 py-2">By Balance c/d</td>
                  <td className="px-3 py-2 text-center">C/d</td>
                  <td className="px-3 py-2 text-right">{formatKobo(data?.closingCashKobo || 0, false)}</td>
                  <td className="px-3 py-2 text-right">{formatKobo(data?.closingBankKobo || 0, false)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
