'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { FiArrowLeft, FiBookOpen, FiCheckCircle, FiDownload } from 'react-icons/fi';
import {
  accountingGet,
  downloadAccountingFile,
  formatDateShort,
  formatKobo,
} from '@/app/lib/accountingApi';

interface PassbookViewProps {
  endpoint: string;
  title?: string;
  backHref?: string;
  backLabel?: string;
}

export default function PassbookView({
  endpoint,
  title = 'Personal Ledger & Membership Passbook',
  backHref,
  backLabel = 'Back',
}: PassbookViewProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [downloading, setDownloading] = useState(false);

  const loadPassbook = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = `${endDate}T23:59:59`;
      const res = await accountingGet(endpoint, params);
      setData(res);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load passbook');
    } finally {
      setLoading(false);
    }
  }, [endpoint, startDate, endDate]);

  useEffect(() => {
    loadPassbook();
  }, [loadPassbook]);

  const handleDownloadPdf = async () => {
    try {
      setDownloading(true);
      const id = data?.member?.memberIdentifier || 'member';
      await downloadAccountingFile(endpoint, `passbook-${id}.pdf`, {
        format: 'pdf',
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate: `${endDate}T23:59:59` } : {}),
      });
      toast.success('Passbook PDF downloaded');
    } catch (err: any) {
      toast.error(err.message || 'Failed to download PDF');
    } finally {
      setDownloading(false);
    }
  };

  const summary = data?.summary || {};
  const legacy = data?.legacyFallback;
  const rows = data?.rows || [];

  const shareTotal = rows.length > 0 ? summary.shareCapitalKobo : legacy?.shareCapitalKobo ?? summary.shareCapitalKobo ?? 0;
  const thriftTotal = rows.length > 0 ? summary.thriftSavingsKobo : legacy?.thriftSavingsKobo ?? summary.thriftSavingsKobo ?? 0;
  const depositTotal = rows.length > 0 ? summary.voluntaryDepositKobo : legacy?.voluntaryDepositKobo ?? summary.voluntaryDepositKobo ?? 0;
  const capMobTotal = rows.length > 0 ? summary.capitalMobilizationKobo : legacy?.capitalMobilizationKobo ?? summary.capitalMobilizationKobo ?? 0;
  const totalAssets = rows.length > 0 ? summary.totalMemberAssetsKobo : legacy?.totalMemberAssetsKobo ?? summary.totalMemberAssetsKobo ?? 0;
  const loanTotal = summary.loanKobo || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="surface-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          {backHref && (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline mb-2"
            >
              <FiArrowLeft className="h-3.5 w-3.5" /> {backLabel}
            </Link>
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-primary-text flex items-center gap-2">
              <FiBookOpen className="h-5 w-5 text-primary" /> {title}
            </h1>
            {data?.member?.entranceFeePaid && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                <FiCheckCircle className="h-3 w-3" /> Entrance Fee Paid
                {data.member.entranceFeeReceiptNumber ? ` (${data.member.entranceFeeReceiptNumber})` : ''}
              </span>
            )}
          </div>
          {data?.member && (
            <p className="text-xs text-secondary-text mt-1">
              Member: <span className="font-semibold text-primary-text">{data.member.name}</span> · ID:{' '}
              <span className="font-mono">{data.member.memberIdentifier || 'N/A'}</span> · Account:{' '}
              <span className="font-mono">{data.member.accountNumber || 'N/A'}</span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloading || loading}
            className="btn-primary btn-tactile !rounded-xl inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold disabled:opacity-60"
          >
            <FiDownload className="h-3.5 w-3.5" />
            {downloading ? 'Generating…' : 'Download PDF Passbook'}
          </button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 tabular-nums">
        <div className="surface-card p-4 min-w-0">
          <p className="text-[11px] text-tertiary-text font-medium truncate">Total Member Equity</p>
          <p className="text-base font-bold text-primary mt-1 truncate">{loading ? '—' : formatKobo(totalAssets)}</p>
        </div>
        <div className="surface-card p-4 min-w-0">
          <p className="text-[11px] text-tertiary-text font-medium truncate">Share Capital</p>
          <p className="text-base font-bold text-primary-text mt-1 truncate">{loading ? '—' : formatKobo(shareTotal)}</p>
        </div>
        <div className="surface-card p-4 min-w-0">
          <p className="text-[11px] text-tertiary-text font-medium truncate">Thrift Savings</p>
          <p className="text-base font-bold text-primary-text mt-1 truncate">{loading ? '—' : formatKobo(thriftTotal)}</p>
        </div>
        <div className="surface-card p-4 min-w-0">
          <p className="text-[11px] text-tertiary-text font-medium truncate">Voluntary Deposit</p>
          <p className="text-base font-bold text-primary-text mt-1 truncate">{loading ? '—' : formatKobo(depositTotal)}</p>
        </div>
        <div className="surface-card p-4 min-w-0">
          <p className="text-[11px] text-tertiary-text font-medium truncate">Cap. Mobilization</p>
          <p className="text-base font-bold text-primary-text mt-1 truncate">{loading ? '—' : formatKobo(capMobTotal)}</p>
        </div>
        <div className="surface-card p-4 min-w-0">
          <p className="text-[11px] text-tertiary-text font-medium truncate">Outstanding Loan</p>
          <p className="text-base font-bold text-amber-600 dark:text-amber-400 mt-1 truncate">
            {loading ? '—' : formatKobo(loanTotal)}
          </p>
        </div>
      </div>

      {/* Legacy fallback notice if not yet migrated */}
      {legacy && rows.length === 0 && (
        <div className="surface-card p-4 border-amber-500/30 bg-amber-500/5 text-xs text-secondary-text">
          Showing pre-ledger legacy account balances. Once an Admin runs <strong>Backfill Legacy Balances</strong> in Books Hub, detailed General Ledger passbook lines will appear here.
        </div>
      )}

      {/* Optional Other Society Funds */}
      {(data?.otherFundsSummary || []).length > 0 && (
        <div className="surface-card p-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-tertiary-text mb-3">
            Other Society Funds / Special Contributions
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
            {data.otherFundsSummary.map((f: any) => (
              <div key={f.accountCode} className="bg-surface-lighter border border-[var(--hairline-border)] rounded-xl p-3">
                <p className="text-xs text-secondary-text">{f.accountName} (L/F {f.ledgerFolio})</p>
                <p className="text-sm font-bold text-primary-text mt-0.5">{formatKobo(f.balanceKobo)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Multi-Column Passbook Table (1:1 Personal Ledger) */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] border-collapse">
            <thead className="bg-surface-lighter border-b border-[var(--hairline-border)] text-tertiary-text uppercase">
              <tr>
                <th rowSpan={2} className="px-3 py-2.5 text-left border-r border-[var(--hairline-border)]">Date</th>
                <th rowSpan={2} className="px-3 py-2.5 text-left border-r border-[var(--hairline-border)]">Particulars / Ref</th>
                <th colSpan={3} className="px-2 py-1.5 text-center border-r border-[var(--hairline-border)]">Share Capital</th>
                <th colSpan={3} className="px-2 py-1.5 text-center border-r border-[var(--hairline-border)]">Thrift Savings</th>
                <th colSpan={3} className="px-2 py-1.5 text-center border-r border-[var(--hairline-border)]">Vol. Deposit</th>
                <th colSpan={3} className="px-2 py-1.5 text-center border-r border-[var(--hairline-border)]">Cap. Mob.</th>
                <th colSpan={3} className="px-2 py-1.5 text-center border-r border-[var(--hairline-border)]">Loan</th>
                <th rowSpan={2} className="px-3 py-2.5 text-right">Total Equity</th>
              </tr>
              <tr className="border-t border-[var(--hairline-border)]">
                {['SC', 'TS', 'VD', 'CM', 'LN'].map((k) => (
                  <>
                    <th key={`${k}-dr`} className="px-2 py-1 text-right">DR</th>
                    <th key={`${k}-cr`} className="px-2 py-1 text-right">CR</th>
                    <th key={`${k}-bal`} className="px-2 py-1 text-right border-r border-[var(--hairline-border)]">BAL</th>
                  </>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
              {loading ? (
                <tr>
                  <td colSpan={18} className="px-4 py-10 text-center text-tertiary-text">
                    Loading Passbook…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={18} className="px-4 py-10 text-center text-tertiary-text">
                    No posted ledger entries found for this member yet.
                  </td>
                </tr>
              ) : (
                rows.map((r: any, idx: number) => (
                  <tr key={idx} className="hover:bg-surface-lighter/50">
                    <td className="px-3 py-2 whitespace-nowrap text-secondary-text border-r border-[var(--hairline-border)]">
                      {formatDateShort(r.date)}
                    </td>
                    <td className="px-3 py-2 border-r border-[var(--hairline-border)] min-w-[180px]">
                      <div className="font-medium text-primary-text">{r.particular}</div>
                      <div className="font-mono text-[10px] text-tertiary-text">{r.refNo}</div>
                    </td>
                    {[r.shareCapital, r.thriftSavings, r.voluntaryDeposit, r.capitalMobilization, r.loan].map((grp, i) => (
                      <>
                        <td key={`dr-${i}`} className="px-2 py-2 text-right text-amber-600 dark:text-amber-400">
                          {grp?.drKobo > 0 ? formatKobo(grp.drKobo, false) : '—'}
                        </td>
                        <td key={`cr-${i}`} className="px-2 py-2 text-right text-emerald-600 dark:text-emerald-400">
                          {grp?.crKobo > 0 ? formatKobo(grp.crKobo, false) : '—'}
                        </td>
                        <td key={`bal-${i}`} className="px-2 py-2 text-right font-semibold text-primary-text border-r border-[var(--hairline-border)]">
                          {formatKobo(grp?.balKobo || 0, false)}
                        </td>
                      </>
                    ))}
                    <td className="px-3 py-2 text-right font-bold text-primary">
                      {formatKobo(r.totalEquityKobo || 0)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
