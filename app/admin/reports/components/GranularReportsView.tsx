'use client';

import { FiAlertTriangle } from 'react-icons/fi';

interface GranularReportsViewProps {
  reportCategory: 'loans' | 'members' | 'transactions' | 'sureties';
  data: any;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  exposureThreshold: number;
  formatCurrency: (n: number) => string;
}

export default function GranularReportsView({
  reportCategory,
  data,
  activeTab,
  setActiveTab,
  exposureThreshold,
  formatCurrency,
}: GranularReportsViewProps) {
  if (reportCategory === 'loans') {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Loans Count
            </span>
            <span className="text-2xl font-bold text-primary-text">
              {data.summary?.totalCount || 0}
            </span>
          </div>
          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Principal Disbursed
            </span>
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(data.summary?.totalPrincipal)}
            </span>
          </div>
          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Outstanding Balance
            </span>
            <span className="text-2xl font-bold text-red-500">
              {formatCurrency(data.summary?.remainingAmount)}
            </span>
          </div>
          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Processing Fees
            </span>
            <span className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {formatCurrency(data.summary?.processingFees)}
            </span>
          </div>
        </div>

        <div className="surface-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--hairline-border)]">
            <h3 className="text-sm font-semibold text-primary-text">Detailed Loan Listings</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-secondary-text font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Borrower</th>
                  <th className="py-3.5 px-4 text-right">Principal</th>
                  <th className="py-3.5 px-4">Interest Style</th>
                  <th className="py-3.5 px-4 text-right">Rate</th>
                  <th className="py-3.5 px-4 text-right">Monthly Installment</th>
                  <th className="py-3.5 px-4 text-right">Remaining Bal.</th>
                  <th className="py-3.5 px-4">Sureties</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                {data.loans && data.loans.length > 0 ? (
                  data.loans.map((loan: any) => (
                    <tr key={loan._id} className="hover:bg-surface-lighter/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-primary-text">
                          {loan.user?.firstName} {loan.user?.lastName}
                        </div>
                        <span className="text-[11px] text-tertiary-text">
                          {loan.user?.memberIdentifier ||
                            loan.user?.accountNumber ||
                            'Manual Member'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-primary-text">
                        {formatCurrency(loan.amount)}
                      </td>
                      <td className="py-3.5 px-4 capitalize font-medium text-secondary-text">
                        {loan.interestStyle}
                      </td>
                      <td className="py-3.5 px-4 text-right text-secondary-text">
                        {loan.interestRate}%
                      </td>
                      <td className="py-3.5 px-4 text-right text-secondary-text">
                        {formatCurrency(loan.monthlyPayment)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-red-500 font-semibold">
                        {formatCurrency(loan.remainingAmount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          {loan.sureties && loan.sureties.length > 0 ? (
                            loan.sureties.map((s: any, idx: number) => (
                              <div key={idx} className="text-[11px]">
                                {s.user?.firstName} {s.user?.lastName}:{' '}
                                <span
                                  className={`font-semibold capitalize ${
                                    s.status === 'approved'
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-amber-600 dark:text-amber-400'
                                  }`}
                                >
                                  {s.status}
                                </span>
                              </div>
                            ))
                          ) : (
                            <span className="text-tertiary-text text-[11px]">No sureties</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`text-[11px] capitalize font-semibold px-2.5 py-0.5 rounded-full border ${
                            loan.status === 'active' || loan.status === 'approved'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                              : loan.status === 'completed' || loan.status === 'repaid'
                              ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
                              : loan.status === 'pending'
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                              : 'bg-red-500/10 text-red-500 border-red-500/20'
                          }`}
                        >
                          {loan.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-sm text-tertiary-text">
                      No loans found matching these criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (reportCategory === 'members') {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              New Registrations
            </span>
            <span className="text-2xl font-bold text-primary-text">
              {data.summary?.newMembersJoined || 0}
            </span>
          </div>
          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Share Capital Total
            </span>
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(data.summary?.totalShareCapital)}
            </span>
          </div>
          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Thrift Savings Total
            </span>
            <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {formatCurrency(data.summary?.totalThriftSavings)}
            </span>
          </div>
          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Total Asset Balances
            </span>
            <span className="text-2xl font-bold text-primary">
              {formatCurrency(data.summary?.totalAccountBalance)}
            </span>
          </div>
        </div>

        <div className="surface-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--hairline-border)]">
            <h3 className="text-sm font-semibold text-primary-text">Membership Registry</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-secondary-text font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Member</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4 text-right">Share Capital</th>
                  <th className="py-3.5 px-4 text-right">Thrift Savings</th>
                  <th className="py-3.5 px-4 text-right">Total Balance</th>
                  <th className="py-3.5 px-4 text-center">Origin</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Join Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                {data.members && data.members.length > 0 ? (
                  data.members.map((member: any) => (
                    <tr key={member._id} className="hover:bg-surface-lighter/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-primary-text">
                          {member.firstName} {member.lastName}
                        </div>
                        <span className="text-[11px] text-tertiary-text">
                          {member.memberIdentifier || 'Pending ID'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-secondary-text">{member.email}</td>
                      <td className="py-3.5 px-4 text-right text-secondary-text">
                        {formatCurrency(member.ledgerBalances?.shareCapital)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-secondary-text">
                        {formatCurrency(member.ledgerBalances?.thriftSavings)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-primary-text">
                        {formatCurrency(member.accountBalance)}
                      </td>
                      <td className="py-3.5 px-4 text-center text-[11px] font-medium text-secondary-text">
                        {member.isManual ? 'Manual' : 'Self-Signup'}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`text-[11px] capitalize font-semibold px-2.5 py-0.5 rounded-full border ${
                            member.status === 'active'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                          }`}
                        >
                          {member.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right text-secondary-text">
                        {new Date(member.joinDate).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-sm text-tertiary-text">
                      No members joined during this period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (reportCategory === 'transactions') {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Transaction Count
            </span>
            <span className="text-2xl font-bold text-primary-text">
              {data.summary?.count || 0}
            </span>
          </div>
          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Total Volume
            </span>
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(data.summary?.totalVolume)}
            </span>
          </div>
          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Share Capital Contributions
            </span>
            <span className="text-2xl font-bold text-primary">
              {formatCurrency(data.summary?.ledger?.shareCapital)}
            </span>
          </div>
          <div className="surface-card p-5">
            <span className="text-xs font-medium text-secondary-text block mb-1.5">
              Thrift Savings Contributions
            </span>
            <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {formatCurrency(data.summary?.ledger?.thriftSavings)}
            </span>
          </div>
        </div>

        <div className="surface-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--hairline-border)]">
            <h3 className="text-sm font-semibold text-primary-text">
              Detailed Transaction Ledger Entries
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-secondary-text font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Member</th>
                  <th className="py-3.5 px-4">Reference</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4">Description</th>
                  <th className="py-3.5 px-4">Audit Trail</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                {data.transactions && data.transactions.length > 0 ? (
                  data.transactions.map((tx: any) => (
                    <tr key={tx._id} className="hover:bg-surface-lighter/40 transition-colors">
                      <td className="py-3.5 px-4 text-secondary-text whitespace-nowrap">
                        {new Date(tx.date).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-primary-text">
                          {tx.user?.firstName} {tx.user?.lastName}
                        </div>
                        <span className="text-[11px] text-tertiary-text">
                          {tx.user?.memberIdentifier || tx.user?.accountNumber || 'Manual Member'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-secondary-text">
                        {tx.reference || 'N/A'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`text-[11px] capitalize font-semibold px-2.5 py-0.5 rounded-full border ${
                            tx.type === 'deposit'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                              : tx.type === 'withdrawal'
                              ? 'bg-red-500/10 text-red-500 border-red-500/20'
                              : tx.type === 'loan_repayment'
                              ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
                              : 'bg-primary/10 text-primary border-primary/20'
                          }`}
                        >
                          {tx.type.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-primary-text whitespace-nowrap">
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="py-3.5 px-4 text-secondary-text max-w-[200px] truncate">
                        {tx.description || tx.purpose || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-[11px] text-secondary-text whitespace-nowrap">
                        <div>
                          By:{' '}
                          <span className="font-medium text-primary-text">
                            {tx.initiatedBy
                              ? `${tx.initiatedBy.firstName} ${tx.initiatedBy.lastName}`
                              : 'N/A'}
                          </span>
                        </div>
                        <div>
                          Approved:{' '}
                          <span className="font-medium text-primary-text">
                            {tx.approvedBy
                              ? `${tx.approvedBy.firstName} ${tx.approvedBy.lastName}`
                              : 'N/A'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <span
                          className={`text-[11px] capitalize font-semibold ${
                            tx.status === 'completed' || tx.status === 'approved'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : tx.status === 'pending'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-red-500'
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-sm text-tertiary-text">
                      No transaction logs match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // reportCategory === 'sureties'
  return (
    <div className="space-y-6">
      {data.summary?.highRiskGuarantorsCount > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/25 p-4 rounded-2xl flex items-start gap-3 no-print">
          <FiAlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-semibold text-amber-600 dark:text-amber-400">
              Guarantor Exposure Alerts Detected
            </h4>
            <p className="text-xs text-secondary-text mt-1 leading-relaxed tabular-nums">
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                {data.summary.highRiskGuarantorsCount} members
              </span>{' '}
              currently guarantee active loans exceeding your threshold of{' '}
              <span className="font-semibold text-primary-text">
                {formatCurrency(exposureThreshold)}
              </span>
              . High guarantor exposure increases credit concentration risk.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
        <div className="surface-card p-5">
          <span className="text-xs font-medium text-secondary-text block mb-1.5">
            Active Guarantors
          </span>
          <span className="text-2xl font-bold text-primary-text">
            {data.summary?.totalGuarantorsCount || 0}
          </span>
        </div>
        <div className="surface-card p-5">
          <span className="text-xs font-medium text-secondary-text block mb-1.5">
            Exceeding Exposure Limit
          </span>
          <span className="text-2xl font-bold text-amber-600 dark:text-amber-400">
            {data.summary?.highRiskGuarantorsCount || 0}
          </span>
        </div>
        <div className="surface-card p-5">
          <span className="text-xs font-medium text-secondary-text block mb-1.5">
            Combined Guaranteed Exposure
          </span>
          <span className="text-2xl font-bold text-red-500">
            {formatCurrency(data.summary?.totalOutstandingExposureCombined)}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap bg-surface border border-[var(--hairline-border)] p-1 rounded-xl w-fit gap-1 no-print">
        <button
          type="button"
          onClick={() => setActiveTab('exposure')}
          className={`btn-tactile px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === 'exposure'
              ? 'bg-primary text-white'
              : 'text-secondary-text hover:text-primary-text hover:bg-surface-lighter'
          }`}
        >
          Risk Exposure Rankings
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`btn-tactile px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors tabular-nums ${
            activeTab === 'history'
              ? 'bg-primary text-white'
              : 'text-secondary-text hover:text-primary-text hover:bg-surface-lighter'
          }`}
        >
          Surety Requests History ({data.suretiesHistory?.length || 0})
        </button>
      </div>

      {activeTab === 'exposure' && (
        <div className="surface-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--hairline-border)]">
            <h3 className="text-sm font-semibold text-primary-text">
              Active Guarantor Liability Rankings
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-secondary-text font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Guarantor</th>
                  <th className="py-3.5 px-4 text-center">Guaranteed Loans</th>
                  <th className="py-3.5 px-4 text-right">Initial Guaranteed Sum</th>
                  <th className="py-3.5 px-4 text-right">Outstanding Exposure</th>
                  <th className="py-3.5 px-4">Phone</th>
                  <th className="py-3.5 px-4">Email</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                {data.guarantorExposureList && data.guarantorExposureList.length > 0 ? (
                  data.guarantorExposureList.map((g: any) => (
                    <tr
                      key={g._id}
                      className={
                        g.totalOutstandingExposure >= exposureThreshold
                          ? 'bg-red-500/[0.06]'
                          : 'hover:bg-surface-lighter/40 transition-colors'
                      }
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-primary-text">
                          {g.guarantorDetails?.firstName} {g.guarantorDetails?.lastName}
                        </div>
                        <span className="text-[11px] text-tertiary-text">
                          {g.guarantorDetails?.memberIdentifier || 'N/A'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-semibold text-primary-text">
                        {g.guaranteedLoansCount}
                      </td>
                      <td className="py-3.5 px-4 text-right text-secondary-text">
                        {formatCurrency(g.totalInitialGuaranteed)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-red-500">
                        {formatCurrency(g.totalOutstandingExposure)}
                      </td>
                      <td className="py-3.5 px-4 text-secondary-text">
                        {g.guarantorDetails?.phoneNumber || 'N/A'}
                      </td>
                      <td className="py-3.5 px-4 text-secondary-text">
                        {g.guarantorDetails?.email}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-sm text-tertiary-text">
                      No guarantors found exceeding the exposure threshold.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="surface-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--hairline-border)]">
            <h3 className="text-sm font-semibold text-primary-text">
              Surety Request Logs (Created in Cycle)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-secondary-text font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Borrower</th>
                  <th className="py-3.5 px-4 text-right">Loan Amount</th>
                  <th className="py-3.5 px-4">Guarantors Status</th>
                  <th className="py-3.5 px-4 text-center">Loan Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                {data.suretiesHistory && data.suretiesHistory.length > 0 ? (
                  data.suretiesHistory.map((lh: any) => (
                    <tr key={lh._id} className="hover:bg-surface-lighter/40 transition-colors">
                      <td className="py-3.5 px-4 text-secondary-text whitespace-nowrap">
                        {new Date(lh.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-primary-text">
                          {lh.user?.firstName} {lh.user?.lastName}
                        </div>
                        <span className="text-[11px] text-tertiary-text">
                          {lh.user?.memberIdentifier || lh.user?.accountNumber || 'Manual Member'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-primary-text">
                        {formatCurrency(lh.amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          {lh.sureties?.map((s: any, idx: number) => (
                            <div key={idx} className="text-[11px]">
                              <span className="font-medium text-primary-text">
                                {s.user?.firstName} {s.user?.lastName}
                              </span>
                              :{' '}
                              <span
                                className={`font-semibold capitalize ${
                                  s.status === 'approved'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                {s.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`text-[11px] capitalize font-semibold px-2.5 py-0.5 rounded-full border ${
                            lh.status === 'active' || lh.status === 'approved'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                          }`}
                        >
                          {lh.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-sm text-tertiary-text">
                      No loans with sureties created during this period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
