'use client';

import {
  FiAward,
  FiBookOpen,
  FiDownload,
  FiHome,
  FiLayers,
  FiPrinter,
  FiShield,
  FiTrendingUp,
  FiUserPlus,
  FiUsers,
  FiCheckCircle,
} from 'react-icons/fi';
import { formatKobo, formatOfficerTitle } from '@/app/lib/accountingApi';

interface AgmReportViewProps {
  data: any;
  selectedYear: string;
  showMemberNames: boolean;
  setShowMemberNames: (v: boolean) => void;
  formatCurrency: (n: number) => string;
  onPrint: () => void;
  onExportCSV: () => void;
  onDownloadPdf?: () => void;
  onDownloadXlsx?: () => void;
  exportingFormat?: 'pdf' | 'xlsx' | null;
  onPostDividends?: () => void;
  postingDividends?: boolean;
  isMainAdmin?: boolean;
}

export default function AgmReportView({
  data,
  selectedYear,
  showMemberNames,
  setShowMemberNames,
  formatCurrency,
  onPrint,
  onExportCSV,
  onDownloadPdf,
  onDownloadXlsx,
  exportingFormat,
  onPostDividends,
  postingDividends,
  isMainAdmin,
}: AgmReportViewProps) {
  return (
    <div className="space-y-10">
      {/* Executive AGM Cover Header */}
      <div className="surface-card !border-emerald-500/25 p-6 sm:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-[var(--hairline-border)] pb-6 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
              <span className="bg-emerald-600 text-white text-xs font-semibold px-3 py-1 rounded-full">
                Statutory AGM Packet • FY {data.year || selectedYear}
              </span>
              <span className="text-secondary-text text-xs font-medium">ICA Compliant</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-primary-text">
              {data.governance?.cooperativeName || 'Cooperative Society'}
            </h2>
            <p className="text-xs text-secondary-text mt-1">
              Subdomain:{' '}
              <span className="font-semibold text-primary-text">
                {data.governance?.subdomain || 'N/A'}
              </span>{' '}
              • Generated on{' '}
              {new Date(data.generatedAt || Date.now()).toLocaleDateString('en-NG', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto no-print">
            {onDownloadPdf && (
              <button
                type="button"
                onClick={onDownloadPdf}
                disabled={exportingFormat !== null}
                className="btn-primary btn-tactile !rounded-xl flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold disabled:opacity-50"
              >
                <FiDownload className="h-4 w-4" />
                {exportingFormat === 'pdf' ? 'Building PDF…' : 'One-Click PDF Booklet'}
              </button>
            )}
            {onDownloadXlsx && (
              <button
                type="button"
                onClick={onDownloadXlsx}
                disabled={exportingFormat !== null}
                className="btn-tactile flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
              >
                <FiDownload className="h-4 w-4" />
                {exportingFormat === 'xlsx' ? 'Exporting…' : 'Excel Workbook'}
              </button>
            )}
            <button
              type="button"
              onClick={onPrint}
              className="btn-tactile flex items-center justify-center gap-2 bg-surface-lighter border border-[var(--hairline-border)] text-primary-text px-4 py-2.5 rounded-xl text-xs font-semibold"
            >
              <FiPrinter className="h-4 w-4" /> Print
            </button>
            <button
              type="button"
              onClick={onExportCSV}
              className="btn-tactile flex items-center justify-center gap-2 bg-surface-lighter border border-[var(--hairline-border)] text-primary-text px-4 py-2.5 rounded-xl text-xs font-semibold"
            >
              <FiDownload className="h-4 w-4" /> CSV
            </button>
            {data.agmPack?.dividendsPosted ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
                <FiCheckCircle className="h-4 w-4" /> FY Closed &amp; Dividends Posted
              </span>
            ) : (
              isMainAdmin &&
              onPostDividends && (
                <button
                  type="button"
                  onClick={onPostDividends}
                  disabled={postingDividends}
                  className="btn-tactile flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-500 text-white px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  <FiAward className="h-4 w-4" />
                  {postingDividends ? 'Posting…' : 'Post Dividends & Close FY'}
                </button>
              )
            )}
          </div>
        </div>

        {/* Governance & Leadership Committee */}
        <div>
          <h3 className="text-xs font-semibold text-secondary-text mb-3 flex items-center gap-2">
            <FiHome className="text-emerald-500 h-4 w-4" />
            Executive Committee & Registered Admin Officers
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.governance?.officers?.map((officer: any, idx: number) => (
              <div
                key={idx}
                className="bg-surface-lighter border border-[var(--hairline-border)] p-3.5 rounded-xl flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-primary-text truncate">
                    {officer.firstName} {officer.lastName}
                  </p>
                  <p className="text-xs text-tertiary-text truncate">
                    {officer.email || officer.phoneNumber || 'Officer'}
                  </p>
                </div>
                <span className="text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 rounded-full border border-emerald-500/20 shrink-0">
                  {officer.officerTitle && officer.officerTitle !== 'none'
                    ? formatOfficerTitle(officer.officerTitle)
                    : officer.isMainAdmin
                    ? 'Main Admin'
                    : 'Admin'}
                </span>
              </div>
            ))}
            {(!data.governance?.officers || data.governance.officers.length === 0) && (
              <p className="text-xs text-tertiary-text">No executive officers found.</p>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 1: MEMBERSHIP DEMOGRAPHICS & GROWTH AUDIT */}
      <div className="space-y-4">
        <div className="border-l-4 border-emerald-500 pl-3.5">
          <h3 className="font-display text-lg font-bold tracking-tight text-primary-text">
            Section 1: Membership Demographics & Growth Audit
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="surface-card p-5">
            <div className="flex justify-between items-start mb-3">
              <span className="text-xs font-medium text-secondary-text">Total Registry</span>
              <FiUsers className="text-emerald-500 h-4 w-4" />
            </div>
            <p className="text-2xl font-bold text-primary-text">
              {data.membershipStats?.totalMembers || 0}
            </p>
            <p className="text-xs text-tertiary-text mt-1.5">
              Active:{' '}
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                {data.membershipStats?.activeMembers || 0}
              </span>{' '}
              • Pending: {data.membershipStats?.pendingMembers || 0}
            </p>
          </div>

          <div className="surface-card p-5">
            <div className="flex justify-between items-start mb-3">
              <span className="text-xs font-medium text-secondary-text">New FY Members</span>
              <FiUserPlus className="text-blue-500 h-4 w-4" />
            </div>
            <p className="text-2xl font-bold text-primary-text">
              {data.membershipStats?.newMembersCount || 0}
            </p>
            <p className="text-xs text-tertiary-text mt-1.5">
              Admitted in FY {data.year || selectedYear}
            </p>
          </div>

          <div className="surface-card p-5">
            <div className="flex justify-between items-start mb-3">
              <span className="text-xs font-medium text-secondary-text">Self-Signup Enrolment</span>
              <FiAward className="text-purple-500 h-4 w-4" />
            </div>
            <p className="text-2xl font-bold text-primary-text">
              {data.membershipStats?.selfSignups || 0}
            </p>
            <p className="text-xs text-tertiary-text mt-1.5">Online portal registrations</p>
          </div>

          <div className="surface-card p-5">
            <div className="flex justify-between items-start mb-3">
              <span className="text-xs font-medium text-secondary-text">Manual Enrolment</span>
              <FiBookOpen className="text-amber-500 h-4 w-4" />
            </div>
            <p className="text-2xl font-bold text-primary-text">
              {data.membershipStats?.manualEnrolments || 0}
            </p>
            <p className="text-xs text-tertiary-text mt-1.5">Executive admin enrolments</p>
          </div>
        </div>

        {data.membershipStats?.newMembersList && data.membershipStats.newMembersList.length > 0 && (
          <div className="surface-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--hairline-border)]">
              <h4 className="text-sm font-semibold text-primary-text tabular-nums">
                New Members Admitted During Fiscal Year ({data.membershipStats.newMembersList.length})
              </h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-secondary-text font-semibold">
                  <tr>
                    <th className="py-3 px-4">Member ID</th>
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Email / Phone</th>
                    <th className="py-3 px-4">Enrolment Mode</th>
                    <th className="py-3 px-4 text-right">Join Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                  {data.membershipStats.newMembersList.slice(0, 15).map((member: any, idx: number) => (
                    <tr key={idx} className="hover:bg-surface-lighter/40 transition-colors">
                      <td className="py-3 px-4 font-medium text-primary-text">
                        {member.memberIdentifier || 'N/A'}
                      </td>
                      <td className="py-3 px-4 font-semibold text-primary-text">
                        {member.firstName} {member.lastName}
                      </td>
                      <td className="py-3 px-4 text-secondary-text">
                        {member.email || member.phoneNumber || 'N/A'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary">
                          {member.isManual ? 'Manual Admin' : 'Self-Signup'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right text-secondary-text">
                        {new Date(member.joinDate || member.createdAt).toLocaleDateString('en-NG')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* GL TRIAL BALANCE & CASH SUMMARY */}
      {data.trialBalance && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-l-4 border-primary pl-3.5">
            <h3 className="font-display text-lg font-bold tracking-tight text-primary-text">
              General Ledger Trial Balance (As at 31st Dec, {data.year || selectedYear})
            </h3>
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                data.trialBalance.isBalanced
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                  : 'bg-red-500/10 text-red-500 border-red-500/20'
              }`}
            >
              {data.trialBalance.isBalanced ? 'BALANCED (DR = CR)' : 'UNBALANCED'}
            </span>
          </div>

          {data.receiptsAndPayments && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
              <div className="surface-card p-4">
                <span className="text-xs text-tertiary-text">Opening Cash &amp; Bank</span>
                <p className="text-base font-bold text-primary-text mt-1">
                  {formatKobo(data.receiptsAndPayments.openingTotalKobo)}
                </p>
              </div>
              <div className="surface-card p-4">
                <span className="text-xs text-tertiary-text">Total Receipts (Dr.)</span>
                <p className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                  {formatKobo(data.receiptsAndPayments.totalReceiptsKobo)}
                </p>
              </div>
              <div className="surface-card p-4">
                <span className="text-xs text-tertiary-text">Total Payments (Cr.)</span>
                <p className="text-base font-bold text-amber-600 dark:text-amber-400 mt-1">
                  {formatKobo(data.receiptsAndPayments.totalPaymentsKobo)}
                </p>
              </div>
              <div className="surface-card p-4">
                <span className="text-xs text-tertiary-text">Closing Cash &amp; Bank</span>
                <p className="text-base font-bold text-primary mt-1">
                  {formatKobo(data.receiptsAndPayments.closingTotalKobo)}
                </p>
              </div>
            </div>
          )}

          <div className="surface-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-surface-lighter border-b border-[var(--hairline-border)] text-tertiary-text uppercase">
                  <tr>
                    <th className="px-4 py-2.5 text-left">Account</th>
                    <th className="px-4 py-2.5 text-center">L/F</th>
                    <th className="px-4 py-2.5 text-right">DR (₦)</th>
                    <th className="px-4 py-2.5 text-right">CR (₦)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                  {[...(data.trialBalance.incomeAndExpenditure || []), ...(data.trialBalance.statementOfFinancialPosition || [])].map((r: any) => (
                    <tr key={r.code}>
                      <td className="px-4 py-2 font-medium text-primary-text">{r.name}</td>
                      <td className="px-4 py-2 text-center font-mono text-tertiary-text">{r.ledgerFolio}</td>
                      <td className="px-4 py-2 text-right">{r.debitKobo > 0 ? formatKobo(r.debitKobo, false) : ''}</td>
                      <td className="px-4 py-2 text-right">{r.creditKobo > 0 ? formatKobo(r.creditKobo, false) : ''}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-emerald-500/10 border-t border-emerald-500/30 font-bold tabular-nums">
                  <tr>
                    <td colSpan={2} className="px-4 py-2.5">TOTAL</td>
                    <td className="px-4 py-2.5 text-right">{formatKobo(data.trialBalance.totalDebitKobo)}</td>
                    <td className="px-4 py-2.5 text-right">{formatKobo(data.trialBalance.totalCreditKobo)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: STATEMENT OF FINANCIAL POSITION (BALANCE SHEET) */}
      <div className="space-y-4">
        <div className="border-l-4 border-emerald-500 pl-3.5">
          <h3 className="font-display text-lg font-bold tracking-tight text-primary-text">
            Section 2: Statement of Financial Position (Statutory Balance Sheet)
          </h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 tabular-nums">
          <div className="surface-card !border-emerald-500/25 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--hairline-border)] pb-3.5">
              <h4 className="text-sm font-semibold text-primary-text flex items-center gap-2">
                <FiTrendingUp className="text-emerald-500 h-4 w-4" />
                Cooperative Assets
              </h4>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                Assets
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-[var(--hairline-border)]">
                <span className="text-xs sm:text-sm text-secondary-text">
                  Liquid Bank & Cash Account Balances
                </span>
                <span className="text-sm font-semibold text-primary-text">
                  {formatCurrency(data.balanceSheet?.assets?.liquidBalances || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-[var(--hairline-border)]">
                <span className="text-xs sm:text-sm text-secondary-text">
                  Outstanding Loan Portfolio Receivables
                </span>
                <span className="text-sm font-semibold text-primary-text">
                  {formatCurrency(data.balanceSheet?.assets?.outstandingLoansReceivable || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between bg-emerald-500/10 p-4 rounded-xl border border-emerald-500/25">
                <span className="text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                  Total Cooperative Assets
                </span>
                <span className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
                  {formatCurrency(data.balanceSheet?.assets?.aggregateCooperativeAssets || 0)}
                </span>
              </div>
            </div>
          </div>

          <div className="surface-card !border-primary/25 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--hairline-border)] pb-3.5">
              <h4 className="text-sm font-semibold text-primary-text flex items-center gap-2">
                <FiLayers className="text-primary h-4 w-4" />
                Members&apos; Equity & Ledgers
              </h4>
              <span className="text-xs font-semibold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
                Equity & Reserves
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-[var(--hairline-border)]">
                <span className="text-xs sm:text-sm text-secondary-text">Share Capital Pool</span>
                <span className="text-sm font-semibold text-primary-text">
                  {formatCurrency(data.balanceSheet?.equityAndLiabilities?.shareCapital || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-[var(--hairline-border)]">
                <span className="text-xs sm:text-sm text-secondary-text">Thrift Savings Pool</span>
                <span className="text-sm font-semibold text-primary-text">
                  {formatCurrency(data.balanceSheet?.equityAndLiabilities?.thriftSavings || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-[var(--hairline-border)]">
                <span className="text-xs sm:text-sm text-secondary-text">General Deposits Pool</span>
                <span className="text-sm font-semibold text-primary-text">
                  {formatCurrency(data.balanceSheet?.equityAndLiabilities?.generalDeposits || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-[var(--hairline-border)]">
                <span className="text-xs sm:text-sm text-secondary-text">
                  Capital Mobilization Reserves
                </span>
                <span className="text-sm font-semibold text-primary-text">
                  {formatCurrency(
                    data.balanceSheet?.equityAndLiabilities?.capitalMobilization || 0
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between bg-primary/10 p-4 rounded-xl border border-primary/25">
                <span className="text-xs sm:text-sm font-semibold text-primary-text">
                  Total Member Equity Pool
                </span>
                <span className="text-lg font-bold text-primary-text">
                  {formatCurrency(data.balanceSheet?.equityAndLiabilities?.totalMemberEquity || 0)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: INCOME, EXPENDITURE & ANNUAL SURPLUS STATEMENT */}
      <div className="space-y-4">
        <div className="border-l-4 border-emerald-500 pl-3.5">
          <h3 className="font-display text-lg font-bold tracking-tight text-primary-text">
            Section 3: Income, Expenditure & Operating Surplus Statement (P&L)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 tabular-nums">
          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Loan Interest Earned
            </span>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(data.incomeAndExpenditure?.revenue?.loanInterestEarned || 0)}
            </p>
            <p className="text-xs text-tertiary-text mt-1">From active & repaid loan contracts</p>
          </div>

          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Processing Fees Earned
            </span>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {formatCurrency(data.incomeAndExpenditure?.revenue?.processingFeesEarned || 0)}
            </p>
            <p className="text-xs text-tertiary-text mt-1">Loan origination & processing fees</p>
          </div>

          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Other Fee Revenue
            </span>
            <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {formatCurrency(data.incomeAndExpenditure?.revenue?.otherFeeRevenue || 0)}
            </p>
            <p className="text-xs text-tertiary-text mt-1">Portal & administrative charges</p>
          </div>
        </div>

        <div className="surface-card p-6 tabular-nums">
          <h4 className="text-sm font-semibold text-primary-text mb-4">
            Annual Cash Flow & Operating Surplus
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-center">
            <div>
              <span className="text-xs text-tertiary-text block">Total Deposits</span>
              <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(data.incomeAndExpenditure?.cashFlow?.totalDeposits || 0)}
              </span>
            </div>
            <div>
              <span className="text-xs text-tertiary-text block">Loan Repayments</span>
              <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(data.incomeAndExpenditure?.cashFlow?.totalLoanRepayments || 0)}
              </span>
            </div>
            <div>
              <span className="text-xs text-tertiary-text block">Withdrawals</span>
              <span className="text-base font-bold text-red-500">
                {formatCurrency(data.incomeAndExpenditure?.cashFlow?.totalWithdrawals || 0)}
              </span>
            </div>
            <div>
              <span className="text-xs text-tertiary-text block">Loan Disbursements</span>
              <span className="text-base font-bold text-red-500">
                {formatCurrency(data.incomeAndExpenditure?.cashFlow?.totalLoanDisbursements || 0)}
              </span>
            </div>
            <div
              className={`p-3.5 rounded-xl border ${
                (data.incomeAndExpenditure?.cashFlow?.netCashFlow || 0) >= 0
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400'
              }`}
            >
              <span className="text-[11px] font-semibold block">Net FY Cash Flow</span>
              <span className="text-lg font-bold">
                {formatCurrency(data.incomeAndExpenditure?.cashFlow?.netCashFlow || 0)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 4: CREDIT COMMITTEE PORTFOLIO HEALTH & SURETY AUDIT */}
      <div className="space-y-4">
        <div className="border-l-4 border-emerald-500 pl-3.5">
          <h3 className="font-display text-lg font-bold tracking-tight text-primary-text">
            Section 4: Credit Committee Portfolio Health & Surety Risk Audit
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              FY Loans Issued
            </span>
            <p className="text-2xl font-bold text-primary-text">
              {data.loanPortfolio?.totalLoansIssuedCount || 0}
            </p>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
              {formatCurrency(data.loanPortfolio?.totalLoansIssuedAmount || 0)}
            </p>
          </div>

          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Active Portfolio
            </span>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {data.loanPortfolio?.activeLoansCount || 0} Loans
            </p>
            <p className="text-xs font-medium text-tertiary-text mt-1">
              {formatCurrency(data.loanPortfolio?.activeLoansAmount || 0)} outstanding
            </p>
          </div>

          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Completed / Repaid
            </span>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {data.loanPortfolio?.completedLoansCount || 0}
            </p>
            <p className="text-xs text-tertiary-text mt-1">Successfully retired loans</p>
          </div>

          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Delinquency Rate
            </span>
            <p
              className={`text-2xl font-bold ${
                (data.loanPortfolio?.delinquencyRate || 0) > 5
                  ? 'text-red-500'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {data.loanPortfolio?.delinquencyRate || 0}%
            </p>
            <p className="text-xs text-tertiary-text mt-1">
              {data.loanPortfolio?.defaultedLoansCount || 0} defaulted loans
            </p>
          </div>
        </div>

        <div className="surface-card p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 tabular-nums">
          <div className="space-y-1">
            <h4 className="text-sm font-semibold text-primary-text flex items-center gap-2">
              <FiShield className="text-amber-500 h-4 w-4" />
              Supervisory Committee Surety & Guarantor Exposure
            </h4>
            <p className="text-xs text-secondary-text">
              Combined exposure across {data.suretyRisk?.totalGuarantorsCount || 0} active
              guarantors
            </p>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right">
              <span className="text-[11px] font-medium text-tertiary-text block">
                Total Guaranteed Liability
              </span>
              <span className="text-base font-bold text-primary-text">
                {formatCurrency(data.suretyRisk?.totalGuaranteedLiability || 0)}
              </span>
            </div>
            <div className="text-right pl-6 border-l border-[var(--hairline-border)]">
              <span className="text-[11px] font-medium text-tertiary-text block">
                &gt; ₦500k High-Risk Guarantors
              </span>
              <span className="text-base font-bold text-amber-600 dark:text-amber-400">
                {data.suretyRisk?.highRiskGuarantorsCount || 0}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 5: PROPOSED APPROPRIATION ACCOUNT & MEMBER DIVIDEND SCHEDULE */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4 border-emerald-500 pl-3.5">
          <div>
            <h3 className="font-display text-lg font-bold tracking-tight text-primary-text">
              Section 5: Proposed Appropriation Account & Member Dividend Schedule
            </h3>
            <p className="text-xs text-secondary-text mt-0.5">
              Surplus appropriation with individual dividend and interest rates per equity stream.
              General Reserve serves as the balancing figure.
            </p>
          </div>
          {data.dividendProjection?.appropriationAccount?.isOverAppropriated && (
            <span className="text-xs font-semibold bg-red-500/10 text-red-500 px-3 py-1 rounded-full border border-red-500/25 shrink-0">
              Over-Appropriated
            </span>
          )}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Net Operating Surplus
            </span>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(
                data.dividendProjection?.appropriationAccount?.netSurplus ||
                  data.incomeAndExpenditure?.cashFlow?.netOperatingSurplus ||
                  0
              )}
            </p>
            <p className="text-xs text-tertiary-text mt-1">Surplus available for appropriation</p>
          </div>

          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Total Appropriated
            </span>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {formatCurrency(data.dividendProjection?.appropriationAccount?.totalAppropriated || 0)}
            </p>
            <p className="text-xs text-tertiary-text mt-1">Sum of all appropriation items</p>
          </div>

          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Total Member Dividends
            </span>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(data.dividendProjection?.dividendTotals?.grandTotalDividends || 0)}
            </p>
            <p className="text-xs text-tertiary-text mt-1">Across all 4 equity streams</p>
          </div>

          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              General Reserve
            </span>
            <p
              className={`text-2xl font-bold ${
                (data.dividendProjection?.appropriationAccount?.generalReserve || 0) < 0
                  ? 'text-red-500'
                  : 'text-primary-text'
              }`}
            >
              {formatCurrency(data.dividendProjection?.appropriationAccount?.generalReserve || 0)}
            </p>
            <p className="text-xs text-tertiary-text mt-1">
              Balancing figure (surplus − appropriations)
            </p>
          </div>
        </div>

        {/* Proposed Appropriation Account Table */}
        <div className="surface-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--hairline-border)]">
            <h4 className="text-sm font-semibold text-primary-text">
              Proposed Appropriation Account for the Year {data.year || ''}
            </h4>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-emerald-500/30 bg-surface-lighter/60 text-secondary-text font-semibold">
                <tr>
                  <th className="py-3 px-4 w-12">S/N</th>
                  <th className="py-3 px-4">Narration</th>
                  <th className="py-3 px-4 text-center">Rate</th>
                  <th className="py-3 px-4 text-right">Amount (₦)</th>
                  <th className="py-3 px-4 text-right">Net Surplus (₦)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                <tr className="bg-emerald-500/[0.06]">
                  <td className="py-3 px-4" />
                  <td className="py-3 px-4 font-bold text-emerald-700 dark:text-emerald-300">
                    Net Surplus
                  </td>
                  <td className="py-3 px-4" />
                  <td className="py-3 px-4" />
                  <td className="py-3 px-4 text-right font-bold text-emerald-700 dark:text-emerald-300 text-sm">
                    {formatCurrency(
                      data.dividendProjection?.appropriationAccount?.netSurplus || 0
                    )}
                  </td>
                </tr>

                {data.dividendProjection?.appropriationAccount?.lineItems?.map(
                  (item: any, idx: number) => (
                    <tr key={idx} className="hover:bg-surface-lighter/40 transition-colors">
                      <td className="py-3 px-4 text-tertiary-text">{idx + 1}.</td>
                      <td className="py-3 px-4 font-medium text-primary-text">{item.name}</td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            item.rate === 'Fixed'
                              ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {item.rate}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-primary-text">
                        {formatCurrency(item.amount || 0)}
                      </td>
                      <td className="py-3 px-4" />
                    </tr>
                  )
                )}

                <tr
                  className={
                    (data.dividendProjection?.appropriationAccount?.generalReserve || 0) < 0
                      ? 'bg-red-500/[0.06]'
                      : 'bg-blue-500/[0.05]'
                  }
                >
                  <td className="py-3 px-4 text-tertiary-text">
                    {(data.dividendProjection?.appropriationAccount?.lineItems?.length || 0) + 1}.
                  </td>
                  <td className="py-3 px-4 font-semibold text-primary-text">
                    General Reserve (Balancing Figure)
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400">
                      Balance
                    </span>
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-bold text-sm ${
                      (data.dividendProjection?.appropriationAccount?.generalReserve || 0) < 0
                        ? 'text-red-500'
                        : 'text-primary-text'
                    }`}
                  >
                    {formatCurrency(
                      data.dividendProjection?.appropriationAccount?.generalReserve || 0
                    )}
                  </td>
                  <td className="py-3 px-4" />
                </tr>

                <tr className="border-t-2 border-emerald-500/30 bg-emerald-500/[0.06]">
                  <td className="py-3.5 px-4" />
                  <td className="py-3.5 px-4 font-bold text-emerald-700 dark:text-emerald-300 text-sm">
                    TOTAL
                  </td>
                  <td className="py-3.5 px-4" />
                  <td className="py-3.5 px-4 text-right font-bold text-emerald-700 dark:text-emerald-300 text-sm">
                    {formatCurrency(
                      data.dividendProjection?.appropriationAccount?.netSurplus || 0
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-emerald-700 dark:text-emerald-300 text-sm">
                    {formatCurrency(
                      data.dividendProjection?.appropriationAccount?.netSurplus || 0
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Dividend Rates Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 tabular-nums">
          <div className="surface-card p-4 text-center">
            <span className="text-xs font-medium text-secondary-text block mb-1">
              Share Dividend
            </span>
            <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {data.dividendProjection?.dividendRates?.shareRate || 0}%
            </p>
            <p className="text-[11px] text-tertiary-text mt-1">
              {formatCurrency(data.dividendProjection?.dividendTotals?.totalShareDividend || 0)}
            </p>
          </div>
          <div className="surface-card p-4 text-center">
            <span className="text-xs font-medium text-secondary-text block mb-1">
              Savings Interest
            </span>
            <p className="text-lg font-bold text-blue-600 dark:text-blue-400">
              {data.dividendProjection?.dividendRates?.savingsRate || 0}%
            </p>
            <p className="text-[11px] text-tertiary-text mt-1">
              {formatCurrency(data.dividendProjection?.dividendTotals?.totalSavingsInterest || 0)}
            </p>
          </div>
          <div className="surface-card p-4 text-center">
            <span className="text-xs font-medium text-secondary-text block mb-1">
              Deposit Interest
            </span>
            <p className="text-lg font-bold text-purple-600 dark:text-purple-400">
              {data.dividendProjection?.dividendRates?.depositRate || 0}%
            </p>
            <p className="text-[11px] text-tertiary-text mt-1">
              {formatCurrency(data.dividendProjection?.dividendTotals?.totalDepositInterest || 0)}
            </p>
          </div>
          <div className="surface-card p-4 text-center">
            <span className="text-xs font-medium text-secondary-text block mb-1">
              Cap. Mob. Rebate
            </span>
            <p className="text-lg font-bold text-amber-600 dark:text-amber-400">
              {data.dividendProjection?.dividendRates?.capitalMobRate || 0}%
            </p>
            <p className="text-[11px] text-tertiary-text mt-1">
              {formatCurrency(data.dividendProjection?.dividendTotals?.totalCapMobRebate || 0)}
            </p>
          </div>
        </div>

        {/* Member Dividend Schedule Table */}
        <div className="surface-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--hairline-border)] flex items-center justify-between gap-4">
            <h4 className="text-sm font-semibold text-primary-text tabular-nums">
              Member Dividend Schedule ({data.dividendProjection?.eligibleMembersCount || 0}{' '}
              Eligible Members)
            </h4>
            <div className="flex items-center gap-2 no-print">
              <span className="text-xs font-medium text-secondary-text">Show Names</span>
              <button
                type="button"
                role="switch"
                aria-checked={showMemberNames}
                aria-label="Toggle member names"
                onClick={() => setShowMemberNames(!showMemberNames)}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  showMemberNames ? 'bg-emerald-500' : 'bg-border'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                    showMemberNames ? 'translate-x-4' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-secondary-text font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Member ID</th>
                  {showMemberNames && <th className="py-3.5 px-4">Name</th>}
                  <th className="py-3.5 px-4 text-right">Share Cap. (₦)</th>
                  <th className="py-3.5 px-4 text-right">Div. on Shares (₦)</th>
                  <th className="py-3.5 px-4 text-right">Thrift Sav. (₦)</th>
                  <th className="py-3.5 px-4 text-right">Int. on Savings (₦)</th>
                  <th className="py-3.5 px-4 text-right">Deposits (₦)</th>
                  <th className="py-3.5 px-4 text-right">Int. on Deposits (₦)</th>
                  <th className="py-3.5 px-4 text-right">Cap. Mob. (₦)</th>
                  <th className="py-3.5 px-4 text-right">Rebate (₦)</th>
                  <th className="py-3.5 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                    Total Div. (₦)
                  </th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                {data.dividendProjection?.dividendSchedule &&
                data.dividendProjection.dividendSchedule.length > 0 ? (
                  data.dividendProjection.dividendSchedule.map((member: any, idx: number) => (
                    <tr key={idx} className="hover:bg-surface-lighter/40 transition-colors">
                      <td className="py-3 px-4 font-medium text-primary-text">
                        {member.memberIdentifier || 'N/A'}
                      </td>
                      {showMemberNames && (
                        <td className="py-3 px-4 font-semibold text-primary-text">
                          {member.name}
                        </td>
                      )}
                      <td className="py-3 px-4 text-right text-secondary-text">
                        {formatCurrency(member.shareCapital || 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(member.shareDividend || 0)}
                      </td>
                      <td className="py-3 px-4 text-right text-secondary-text">
                        {formatCurrency(member.thriftSavings || 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-blue-600 dark:text-blue-400">
                        {formatCurrency(member.savingsInterest || 0)}
                      </td>
                      <td className="py-3 px-4 text-right text-secondary-text">
                        {formatCurrency(member.deposits || 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-purple-600 dark:text-purple-400">
                        {formatCurrency(member.depositInterest || 0)}
                      </td>
                      <td className="py-3 px-4 text-right text-secondary-text">
                        {formatCurrency(member.capitalMobilization || 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-amber-600 dark:text-amber-400">
                        {formatCurrency(member.capitalMobRebate || 0)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(member.totalDividend || 0)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            member.status === 'active' || !member.status
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {member.status || 'Active'}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={showMemberNames ? 12 : 11}
                      className="py-10 text-center text-sm text-tertiary-text"
                    >
                      No members with active contributions found for dividend schedule.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Statutory AGM Footer Note */}
        <div className="surface-card p-5 text-center">
          <p className="text-xs text-secondary-text leading-relaxed">
            This Statutory AGM Report is compiled from real-time member records, transaction ledgers,
            and loan schedules on the platform in accordance with Cooperative Societies Act standards.
            Dividends on shares, interest on savings/deposits, and rebates on capital mobilization are
            calculated individually per equity stream at the rates approved by the General Meeting.
          </p>
        </div>
      </div>
    </div>
  );
}
