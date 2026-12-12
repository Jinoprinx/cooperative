'use client';

import {
  FiArrowDown,
  FiArrowUp,
  FiBriefcase,
  FiCheckCircle,
  FiCreditCard,
  FiDollarSign,
  FiLayers,
  FiTrendingUp,
  FiUserPlus,
  FiUsers,
} from 'react-icons/fi';

interface GeneralReportViewProps {
  data: any;
  isMonthly: boolean;
  selectedMonth: string;
  selectedYear: string;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  formatCurrency: (n: number) => string;
  ledger: {
    shareCapital: number;
    thriftSavings: number;
    deposits: number;
    capitalMobilization: number;
  };
  totalLedgerBalance: number;
  getLedgerPercent: (val: number) => string;
}

export default function GeneralReportView({
  data,
  isMonthly,
  selectedMonth,
  selectedYear,
  activeTab,
  setActiveTab,
  formatCurrency,
  ledger,
  totalLedgerBalance,
  getLedgerPercent,
}: GeneralReportViewProps) {
  const netCashFlow = isMonthly
    ? data.transactionSummary?.netCashFlow
    : data.annualTotals?.netCashFlow;

  const issuedCapital = isMonthly
    ? (data.loanSummary?.loanBreakdown?.upfrontAmount || 0) +
      (data.loanSummary?.loanBreakdown?.deferredAmount || 0)
    : data.loanStats?.totalLoanAmount || 0;

  const statusCounts = [
    {
      label: 'Active',
      val: isMonthly
        ? (data.loanSummary?.loanStatusSummary?.active || 0) +
          (data.loanSummary?.loanStatusSummary?.approved || 0)
        : (data.loanStatusSummary?.active || 0) +
          (data.loanStatusSummary?.approved || 0),
    },
    {
      label: 'Completed',
      val:
        (isMonthly
          ? data.loanSummary?.loanStatusSummary?.completed
          : data.loanStatusSummary?.completed) || 0,
    },
    {
      label: 'Pending',
      val:
        (isMonthly
          ? data.loanSummary?.loanStatusSummary?.pending
          : data.loanStatusSummary?.pending) || 0,
    },
    {
      label: 'Defaulted',
      val:
        (isMonthly
          ? data.loanSummary?.loanStatusSummary?.defaulted
          : data.loanStatusSummary?.defaulted) || 0,
    },
  ];

  const tabs = [
    { id: 'overview', label: 'General Overview' },
    { id: 'ledger', label: 'Ledger Breakdown' },
    { id: 'loans', label: 'Loan Statistics' },
    {
      id: 'listings',
      label: isMonthly ? 'Transactions & Members' : 'Monthly Breakdown',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPIs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="surface-card p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-3">
            <h3 className="text-xs font-medium text-secondary-text">Total Deposits</h3>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <FiArrowUp className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">
            {formatCurrency(
              isMonthly ? data.transactionSummary?.totalDeposits : data.annualTotals?.deposits
            )}
          </p>
          <p className="text-[11px] text-tertiary-text mt-2">Inbound savings contribution</p>
        </div>

        <div className="surface-card p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-3">
            <h3 className="text-xs font-medium text-secondary-text">Total Withdrawals</h3>
            <div className="w-8 h-8 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
              <FiArrowDown className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-red-500 tracking-tight">
            {formatCurrency(
              isMonthly ? data.transactionSummary?.totalWithdrawals : data.annualTotals?.withdrawals
            )}
          </p>
          <p className="text-[11px] text-tertiary-text mt-2">Outbound member withdrawals</p>
        </div>

        <div className="surface-card p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-3">
            <h3 className="text-xs font-medium text-secondary-text">Loan Disbursements</h3>
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FiBriefcase className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-primary-text tracking-tight">
            {formatCurrency(
              isMonthly
                ? data.transactionSummary?.totalLoanDisbursements
                : data.annualTotals?.loanDisbursements
            )}
          </p>
          <p className="text-[11px] text-tertiary-text mt-2">Active loans payout volume</p>
        </div>

        <div className="surface-card p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-3">
            <h3 className="text-xs font-medium text-secondary-text">Loan Repayments</h3>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
              <FiCheckCircle className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-primary tracking-tight">
            {formatCurrency(
              isMonthly
                ? data.transactionSummary?.totalLoanRepayments
                : data.annualTotals?.loanRepayments
            )}
          </p>
          <p className="text-[11px] text-tertiary-text mt-2">Principal & interest collected</p>
        </div>

        <div className="surface-card !border-emerald-500/20 p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-3">
            <h3 className="text-xs font-medium text-secondary-text">Net Cash Flow</h3>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <FiTrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p
            className={`text-2xl font-bold tracking-tight ${
              (netCashFlow || 0) >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-500'
            }`}
          >
            {formatCurrency(netCashFlow)}
          </p>
          <p className="text-[11px] text-tertiary-text mt-2">Deposits + repayments minus outflows</p>
        </div>

        <div className="surface-card p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-3">
            <h3 className="text-xs font-medium text-secondary-text">Membership Registry</h3>
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FiUsers className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-primary-text tracking-tight">
            {isMonthly ? data.memberSummary?.totalActiveMembers : data.totalActiveMembers || 0}
          </p>
          <p className="text-[11px] text-tertiary-text mt-2 inline-flex items-center gap-1">
            <FiUserPlus className="h-3 w-3 text-primary" />+
            {isMonthly ? data.memberSummary?.newMembers : data.newMembersList?.length || 0} registered
            in cycle
          </p>
        </div>

        <div className="surface-card !border-primary/20 p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-3">
            <h3 className="text-xs font-medium text-secondary-text">Aggregate Balance</h3>
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FiLayers className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-primary tracking-tight">
            {formatCurrency(
              isMonthly
                ? data.financialSummary?.totalCooperativeBalance
                : data.loanStats?.totalLoanAmount
            )}
          </p>
          <p className="text-[11px] text-tertiary-text mt-2">
            {isMonthly ? 'Total assets in system' : 'Aggregate issued credit total'}
          </p>
        </div>

        <div className="surface-card p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-3">
            <h3 className="text-xs font-medium text-secondary-text">Processing Fees</h3>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
              <FiDollarSign className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 tracking-tight">
            {formatCurrency(
              isMonthly ? data.loanSummary?.totalProcessingFees : data.annualTotals?.processingFees
            )}
          </p>
          <p className="text-[11px] text-tertiary-text mt-2">
            Cooperative processing service revenue
          </p>
        </div>
      </div>

      {/* Local Tabs */}
      <div className="flex flex-wrap bg-surface border border-[var(--hairline-border)] p-1 rounded-xl w-fit gap-1 no-print">
        {tabs.map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`btn-tactile px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === t.id
                ? 'bg-primary text-white'
                : 'text-secondary-text hover:text-primary-text hover:bg-surface-lighter'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="surface-card p-6">
          <h3 className="text-sm font-semibold text-primary-text mb-3">Report Summary Overview</h3>
          <p className="text-sm text-secondary-text leading-relaxed tabular-nums">
            During this reporting cycle (
            {isMonthly ? `${selectedMonth}/${selectedYear}` : `Year ${selectedYear}`}), the
            cooperative recorded a total transaction volume of{' '}
            <span className="text-primary-text font-semibold">
              {isMonthly
                ? data.transactionSummary?.transactionCount || 0
                : data.annualTotals?.transactionCount || 0}
            </span>{' '}
            entries. Cash inflow via savings deposits stood at{' '}
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              {formatCurrency(
                isMonthly ? data.transactionSummary?.totalDeposits : data.annualTotals?.deposits
              )}
            </span>
            . Net cash flow resulted in{' '}
            <span
              className={`font-semibold ${
                (netCashFlow || 0) >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-500'
              }`}
            >
              {formatCurrency(netCashFlow)}
            </span>
            . Total cooperative liquid resources are tracked at{' '}
            <span className="text-primary-text font-semibold">
              {formatCurrency(
                isMonthly
                  ? data.financialSummary?.totalCooperativeBalance
                  : data.annualTotals?.deposits
              )}
            </span>{' '}
            with outstanding loans at{' '}
            <span className="text-primary-text font-semibold">
              {formatCurrency(
                isMonthly
                  ? data.financialSummary?.totalOutstandingLoans
                  : data.loanStats?.totalLoanAmount
              )}
            </span>
            .
          </p>
        </div>
      )}

      {activeTab === 'ledger' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="surface-card p-6 space-y-5">
            <h3 className="text-base font-semibold text-primary-text">Savings Ledger Allocation</h3>
            <div className="space-y-4 tabular-nums">
              {[
                { label: 'Share Capital', val: ledger.shareCapital, color: 'bg-primary' },
                { label: 'Thrift Savings', val: ledger.thriftSavings, color: 'bg-emerald-500' },
                { label: 'General Deposits', val: ledger.deposits, color: 'bg-blue-500' },
                {
                  label: 'Capital Mobilization',
                  val: ledger.capitalMobilization,
                  color: 'bg-amber-500',
                },
              ].map(item => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs font-medium mb-1.5">
                    <span className="text-secondary-text">{item.label}</span>
                    <span className="text-primary-text font-semibold">
                      {formatCurrency(item.val)} ({getLedgerPercent(item.val)})
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-surface-lighter rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: getLedgerPercent(item.val) }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="surface-card p-6 flex flex-col justify-center tabular-nums">
            <span className="text-xs font-semibold text-primary mb-2">Total Ledger Allocations</span>
            <p className="text-3xl font-bold text-primary-text tracking-tight">
              {formatCurrency(totalLedgerBalance)}
            </p>
            <p className="text-xs text-secondary-text mt-2 leading-relaxed">
              Total pooled savings contribution categories collected during the selected cycle.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'loans' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 tabular-nums">
          <div className="surface-card p-6 space-y-4">
            <h3 className="text-sm font-semibold text-primary-text">Portfolio Summary</h3>
            <div>
              <span className="text-xs text-tertiary-text block">Total Issued Capital</span>
              <span className="text-xl font-bold text-primary-text">
                {formatCurrency(issuedCapital)}
              </span>
            </div>
            <div>
              <span className="text-xs text-tertiary-text block">Total Interest Earned</span>
              <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(
                  isMonthly ? data.loanSummary?.totalInterestEarned : data.loanStats?.totalInterestEarned
                )}
              </span>
            </div>
          </div>

          <div className="surface-card p-6 lg:col-span-2">
            <h3 className="text-sm font-semibold text-primary-text mb-4">
              Application Status Counts
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              {statusCounts.map(item => (
                <div
                  key={item.label}
                  className="bg-surface-lighter border border-[var(--hairline-border)] p-4 rounded-xl"
                >
                  <span className="text-xs font-medium text-tertiary-text block mb-1">
                    {item.label}
                  </span>
                  <span className="text-2xl font-bold text-primary-text">{item.val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'listings' && (
        <div className="space-y-6">
          {isMonthly ? (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className="surface-card overflow-hidden">
                <div className="px-5 py-4 border-b border-[var(--hairline-border)] flex items-center gap-2">
                  <FiCreditCard className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold text-primary-text">Recent Transactions</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-secondary-text font-semibold">
                      <tr>
                        <th className="py-3 px-4">Member</th>
                        <th className="py-3 px-4">Type</th>
                        <th className="py-3 px-4 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                      {data.recentTransactions?.map((tx: any, idx: number) => (
                        <tr key={idx}>
                          <td className="py-3 px-4 font-medium text-primary-text">
                            {tx.user?.firstName} {tx.user?.lastName}
                          </td>
                          <td className="py-3 px-4 capitalize font-semibold text-primary">
                            {String(tx.type || '').replace('_', ' ')}
                          </td>
                          <td className="py-3 px-4 text-right font-semibold text-primary-text">
                            {formatCurrency(tx.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="surface-card overflow-hidden">
                <div className="px-5 py-4 border-b border-[var(--hairline-border)] flex items-center gap-2">
                  <FiBriefcase className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold text-primary-text">Recent Loans</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-secondary-text font-semibold">
                      <tr>
                        <th className="py-3 px-4">Borrower</th>
                        <th className="py-3 px-4">Style</th>
                        <th className="py-3 px-4 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                      {data.recentLoans?.map((l: any, idx: number) => (
                        <tr key={idx}>
                          <td className="py-3 px-4 font-medium text-primary-text">
                            {l.user?.firstName} {l.user?.lastName}
                          </td>
                          <td className="py-3 px-4 capitalize font-semibold text-primary">
                            {l.interestStyle}
                          </td>
                          <td className="py-3 px-4 text-right font-semibold text-primary-text">
                            {formatCurrency(l.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="surface-card overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--hairline-border)]">
                <h3 className="text-sm font-semibold text-primary-text">Monthly Breakdown</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-secondary-text font-semibold">
                    <tr>
                      <th className="py-3 px-4">Month</th>
                      <th className="py-3 px-4 text-right">Deposits</th>
                      <th className="py-3 px-4 text-right">Withdrawals</th>
                      <th className="py-3 px-4 text-right">Disbursements</th>
                      <th className="py-3 px-4 text-right">Repayments</th>
                      <th className="py-3 px-4 text-right">Net Flow</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                    {data.monthlyData?.map((m: any, idx: number) => (
                      <tr key={idx}>
                        <td className="py-3 px-4 font-semibold text-primary-text">
                          {m.monthName}
                        </td>
                        <td className="py-3 px-4 text-right text-emerald-600 dark:text-emerald-400 font-medium">
                          {formatCurrency(m.deposits)}
                        </td>
                        <td className="py-3 px-4 text-right text-red-500">
                          {formatCurrency(m.withdrawals)}
                        </td>
                        <td className="py-3 px-4 text-right text-primary-text">
                          {formatCurrency(m.loanDisbursements)}
                        </td>
                        <td className="py-3 px-4 text-right text-primary font-medium">
                          {formatCurrency(m.loanRepayments)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-bold ${
                            m.netCashFlow >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-red-500'
                          }`}
                        >
                          {formatCurrency(m.netCashFlow)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
