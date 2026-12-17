'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { FiDownload } from 'react-icons/fi';
import {
  accountingGet,
  downloadAccountingFile,
  formatKobo,
} from '@/app/lib/accountingApi';

export default function AnalysisBookPage() {
  const [month, setMonth] = useState(() => String(new Date().getMonth() + 1));
  const [year, setYear] = useState(() => String(new Date().getFullYear()));
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const years = Array.from({ length: 10 }, (_, i) => String(new Date().getFullYear() - 5 + i));

  const fetchBook = useCallback(async () => {
    try {
      setLoading(true);
      const res = await accountingGet('/books/analysis', { month, year });
      setData(res);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load Analysis Book');
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    fetchBook();
  }, [fetchBook]);

  const handleExport = async (format: 'pdf' | 'xlsx') => {
    try {
      await downloadAccountingFile(
        '/books/analysis',
        `analysis-book-${year}-${month.padStart(2, '0')}.${format}`,
        { month, year, format }
      );
      toast.success(`Analysis Book (${format.toUpperCase()}) downloaded`);
    } catch (err: any) {
      toast.error(err.message || 'Export failed');
    }
  };

  const t = data?.totals || {};

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-primary-text">
            Book 1: Monthly Analysis Book
          </h1>
          <p className="text-xs text-secondary-text mt-1">
            Per-member monthly column breakdown of all cooperative inflows, loans granted, loan interest, and loan refunds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-xs font-semibold text-primary-text"
          >
            {months.map((name, idx) => (
              <option key={name} value={String(idx + 1)}>
                {name}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-xs font-semibold text-primary-text"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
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

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
        <div className="surface-card p-5">
          <p className="text-xs text-tertiary-text font-medium">Total Cash Inflow</p>
          <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {loading ? '—' : formatKobo(data?.totalCashInflowKobo || 0)}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs text-tertiary-text font-medium">Loans Granted</p>
          <p className="text-xl font-bold text-primary-text mt-1">
            {loading ? '—' : formatKobo(t.loanGrantedKobo || 0)}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs text-tertiary-text font-medium">Loan Interest Collected</p>
          <p className="text-xl font-bold text-primary-text mt-1">
            {loading ? '—' : formatKobo(t.loanInterestKobo || 0)}
          </p>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-surface-lighter border-b border-[var(--hairline-border)] text-tertiary-text uppercase">
              <tr>
                <th className="px-3 py-3 text-left font-semibold">S/N</th>
                <th className="px-3 py-3 text-left font-semibold">Name</th>
                <th className="px-3 py-3 text-right font-semibold">Ent. Fee</th>
                <th className="px-3 py-3 text-right font-semibold">S/Capital</th>
                <th className="px-3 py-3 text-right font-semibold">T/Saving</th>
                <th className="px-3 py-3 text-right font-semibold">Vol. Dep.</th>
                <th className="px-3 py-3 text-right font-semibold">Cap. Mob.</th>
                <th className="px-3 py-3 text-right font-semibold">Loan Granted</th>
                <th className="px-3 py-3 text-right font-semibold">Loan Int.</th>
                <th className="px-3 py-3 text-right font-semibold">Loan Refund</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-tertiary-text">
                    Loading Analysis Book…
                  </td>
                </tr>
              ) : (data?.rows || []).length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-tertiary-text">
                    No posted member transactions found for {months[Number(month) - 1]} {year}.
                  </td>
                </tr>
              ) : (
                data.rows.map((r: any) => (
                  <tr key={r.memberId} className="hover:bg-surface-lighter/60">
                    <td className="px-3 py-2.5 text-tertiary-text">{r.sn}</td>
                    <td className="px-3 py-2.5 font-semibold text-primary-text">
                      {r.name}
                      {r.memberIdentifier ? (
                        <span className="ml-1.5 text-[11px] font-mono text-tertiary-text">
                          #{r.memberIdentifier}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 text-right">{r.entranceFeeKobo ? formatKobo(r.entranceFeeKobo, false) : '—'}</td>
                    <td className="px-3 py-2.5 text-right">{r.shareCapitalKobo ? formatKobo(r.shareCapitalKobo, false) : '—'}</td>
                    <td className="px-3 py-2.5 text-right">{r.thriftSavingsKobo ? formatKobo(r.thriftSavingsKobo, false) : '—'}</td>
                    <td className="px-3 py-2.5 text-right">{r.voluntaryDepositKobo ? formatKobo(r.voluntaryDepositKobo, false) : '—'}</td>
                    <td className="px-3 py-2.5 text-right">{r.capitalMobilizationKobo ? formatKobo(r.capitalMobilizationKobo, false) : '—'}</td>
                    <td className="px-3 py-2.5 text-right text-amber-600 dark:text-amber-400 font-medium">
                      {r.loanGrantedKobo ? formatKobo(r.loanGrantedKobo, false) : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right">{r.loanInterestKobo ? formatKobo(r.loanInterestKobo, false) : '—'}</td>
                    <td className="px-3 py-2.5 text-right text-emerald-600 dark:text-emerald-400 font-medium">
                      {r.loanRefundKobo ? formatKobo(r.loanRefundKobo, false) : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {!loading && (data?.rows || []).length > 0 && (
              <tfoot className="bg-emerald-500/10 border-t-2 border-emerald-500/30 font-bold tabular-nums text-primary-text">
                <tr>
                  <td className="px-3 py-3" />
                  <td className="px-3 py-3">TOTAL</td>
                  <td className="px-3 py-3 text-right">{formatKobo(t.entranceFeeKobo || 0, false)}</td>
                  <td className="px-3 py-3 text-right">{formatKobo(t.shareCapitalKobo || 0, false)}</td>
                  <td className="px-3 py-3 text-right">{formatKobo(t.thriftSavingsKobo || 0, false)}</td>
                  <td className="px-3 py-3 text-right">{formatKobo(t.voluntaryDepositKobo || 0, false)}</td>
                  <td className="px-3 py-3 text-right">{formatKobo(t.capitalMobilizationKobo || 0, false)}</td>
                  <td className="px-3 py-3 text-right">{formatKobo(t.loanGrantedKobo || 0, false)}</td>
                  <td className="px-3 py-3 text-right">{formatKobo(t.loanInterestKobo || 0, false)}</td>
                  <td className="px-3 py-3 text-right">{formatKobo(t.loanRefundKobo || 0, false)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
