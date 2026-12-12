'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { FiSearch, FiEye, FiCheck, FiX } from 'react-icons/fi';
import axios from 'axios';
import { Loan, Member } from '@/app/types';

export default function Loans() {
  const shouldReduceMotion = useReducedMotion();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loans, setLoans] = useState<Loan[]>([]);
  const [, setMembers] = useState<Member[]>([]);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const config = { headers: { Authorization: `Bearer ${token}` } };
        const [loansResponse, membersResponse] = await Promise.all([
          axios.get(`${process.env.NEXT_PUBLIC_API_URL}/loans`, config),
          axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/members`, config),
        ]);
        setLoans(loansResponse.data);
        setMembers(membersResponse.data.members || membersResponse.data);
      } catch (error) {
        console.error('Error fetching loans or members:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredLoans = loans.filter(loan => {
    const memberName = loan.user
      ? `${loan.user.firstName || ''} ${loan.user.lastName || ''}`.toLowerCase()
      : '';
    const matchesSearch =
      memberName.includes(searchQuery.toLowerCase()) ||
      (loan.purpose || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter ? loan.status === statusFilter : true;
    const loanDate = new Date(loan.startDate || loan.nextPaymentDate || loan.createdAt || '');
    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;
    const matchesDate = (!start || loanDate >= start) && (!end || loanDate <= end);
    return matchesSearch && matchesStatus && matchesDate;
  });

  const totalRepayments = filteredLoans.reduce(
    (sum, loan) =>
      sum +
      (loan.repaymentHistory?.reduce((acc, payment) => {
        const paymentDate = new Date(payment.date);
        const start = startDate ? new Date(startDate) : null;
        const end = endDate ? new Date(endDate) : null;
        return (!start || paymentDate >= start) && (!end || paymentDate <= end)
          ? acc + payment.amount
          : acc;
      }, 0) || 0),
    0
  );

  const handleApproveLoan = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const loan = loans.find(l => l._id === id);
      if (!loan) return;
      const updatedLoan: Partial<Loan> = {
        status: 'approved',
        startDate: new Date().toISOString().split('T')[0],
        monthlyPayment: loan.amount / 6,
        endDate: new Date(new Date().setMonth(new Date().getMonth() + 6))
          .toISOString()
          .split('T')[0],
        nextPaymentDate: new Date(new Date().setMonth(new Date().getMonth() + 1))
          .toISOString()
          .split('T')[0],
      };
      await axios.patch(`${process.env.NEXT_PUBLIC_API_URL}/loans/${id}`, updatedLoan, config);
      setLoans(prev => prev.map(l => (l._id === id ? { ...l, ...updatedLoan } : l)));
    } catch (error) {
      console.error('Error approving loan:', error);
    }
  };

  const handleRejectLoan = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/loans/${id}`,
        { status: 'rejected' } as Partial<Loan>,
        config
      );
      setLoans(prev => prev.map(l => (l._id === id ? { ...l, status: 'rejected' } : l)));
    } catch (error) {
      console.error('Error rejecting loan:', error);
    }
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
          <p className="text-xs font-medium text-tertiary-text">Loading loans…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 max-w-full">
      {/* Header & Repayments Summary Pill */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary-text tracking-tight">
            Loan Portfolio
          </h1>
          <p className="text-sm text-secondary-text mt-1">
            Monitor member loans, track repayments, and manage pending loan requests.
          </p>
        </div>
        <div className="surface-card py-2.5 px-4 flex items-center gap-3 tabular-nums">
          <span className="text-xs font-medium text-secondary-text">Total Repayments</span>
          <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(totalRepayments)}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="relative flex-1">
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-tertiary-text h-4 w-4 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by member or purpose..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="input-apple !pl-11"
          />
        </div>

        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="input-apple md:w-44 text-sm font-medium"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="active">Active</option>
          <option value="repaid">Repaid</option>
          <option value="rejected">Rejected</option>
        </select>

        <div className="flex items-center gap-2 bg-surface rounded-xl border border-[var(--hairline-border)] p-1.5 tabular-nums">
          <input
            type="date"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            aria-label="Start date"
            className="bg-transparent text-primary-text text-xs font-medium outline-none px-2 py-1 min-w-0 flex-1"
          />
          <span className="text-tertiary-text text-xs">to</span>
          <input
            type="date"
            value={endDate}
            onChange={e => setEndDate(e.target.value)}
            aria-label="End date"
            className="bg-transparent text-primary-text text-xs font-medium outline-none px-2 py-1 min-w-0 flex-1"
          />
        </div>
      </div>

      {/* Loans Table */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto min-h-[300px]">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-xs font-semibold text-secondary-text">
                <th className="px-5 py-3.5">Borrower</th>
                <th className="px-5 py-3.5">Principal</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Purpose</th>
                <th className="px-5 py-3.5 text-center">Sureties</th>
                <th className="px-5 py-3.5">Balance</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-border)] text-sm">
              {filteredLoans.map(loan => {
                const approvedSureties =
                  loan.sureties?.filter(s => s.status === 'approved').length || 0;
                const totalSureties = loan.sureties?.length || 0;

                return (
                  <tr
                    key={loan._id}
                    className="hover:bg-surface-lighter/50 transition-colors"
                  >
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center font-semibold text-primary text-xs shrink-0">
                          {loan.user ? loan.user.firstName[0] + loan.user.lastName[0] : '?'}
                        </div>
                        <span className="font-semibold text-primary-text">
                          {loan.user
                            ? `${loan.user.firstName} ${loan.user.lastName}`
                            : 'Unknown Member'}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-semibold text-primary-text whitespace-nowrap tabular-nums">
                      {formatCurrency(loan.amount)}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${
                          loan.status === 'approved' || loan.status === 'active'
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                            : loan.status === 'pending'
                            ? 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
                            : loan.status === 'rejected'
                            ? 'bg-red-500/10 border-red-500/20 text-red-500'
                            : 'bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            loan.status === 'approved' || loan.status === 'active'
                              ? 'bg-emerald-500'
                              : loan.status === 'pending'
                              ? 'bg-amber-500'
                              : loan.status === 'rejected'
                              ? 'bg-red-500'
                              : 'bg-blue-500'
                          }`}
                        />
                        {loan.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-secondary-text text-xs truncate max-w-[180px]">
                      {loan.purpose || '—'}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <div className="flex -space-x-1.5">
                          {[...Array(totalSureties)].map((_, i) => (
                            <div
                              key={i}
                              className={`w-5 h-5 rounded-full border-2 border-surface ${
                                i < approvedSureties ? 'bg-emerald-500' : 'bg-surface-lighter'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs font-medium text-secondary-text tabular-nums">
                          {approvedSureties}/{totalSureties}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-semibold text-red-500 whitespace-nowrap tabular-nums">
                      {formatCurrency(loan.remainingAmount || 0)}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedLoan(loan)}
                          title="View loan details"
                          aria-label="View loan details"
                          className="btn-tactile w-8 h-8 flex items-center justify-center rounded-lg bg-surface-lighter border border-[var(--hairline-border)] text-secondary-text hover:text-primary hover:border-primary/40 transition-colors"
                        >
                          <FiEye className="h-4 w-4" />
                        </button>
                        {loan.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleApproveLoan(loan._id)}
                              disabled={approvedSureties < 2}
                              title={
                                approvedSureties < 2
                                  ? 'Requires at least 2 approved sureties'
                                  : 'Approve loan'
                              }
                              aria-label="Approve loan"
                              className="btn-tactile w-8 h-8 flex items-center justify-center rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                            >
                              <FiCheck className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRejectLoan(loan._id)}
                              title="Reject loan"
                              aria-label="Reject loan"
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

        {filteredLoans.length === 0 && (
          <div className="py-20 text-center text-sm text-tertiary-text">
            No loans match your current criteria.
          </div>
        )}
      </div>

      {/* Loan Detail & Repayment History Modal */}
      <AnimatePresence>
        {selectedLoan && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setSelectedLoan(null)}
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
              className="relative surface-card p-6 sm:p-7 w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="flex justify-between items-start gap-4 mb-5 shrink-0">
                <div>
                  <h3 className="font-display text-xl font-bold text-primary-text">
                    Loan Details &amp; Repayments
                  </h3>
                  <p className="text-xs text-secondary-text mt-0.5">
                    Summary of principal, guarantors, and scheduled payments
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLoan(null)}
                  aria-label="Close modal"
                  className="btn-tactile w-8 h-8 flex items-center justify-center rounded-lg bg-surface-lighter border border-[var(--hairline-border)] text-tertiary-text hover:text-primary-text"
                >
                  <FiX className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar space-y-5 mb-5">
                <div className="bg-surface-lighter border border-[var(--hairline-border)] p-4 sm:p-5 flex justify-between items-center rounded-2xl tabular-nums">
                  <div className="min-w-0">
                    <p className="text-xs text-tertiary-text">Borrower</p>
                    <p className="text-base sm:text-lg font-bold text-primary-text truncate">
                      {selectedLoan.user
                        ? `${selectedLoan.user.firstName} ${selectedLoan.user.lastName}`
                        : 'System User'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-tertiary-text">Remaining Balance</p>
                    <p className="text-lg sm:text-xl font-bold text-red-500">
                      {formatCurrency(selectedLoan.remainingAmount || 0)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Loan Details */}
                  <div className="bg-surface-lighter rounded-2xl p-4 sm:p-5 border border-[var(--hairline-border)]">
                    <h4 className="text-xs font-semibold text-secondary-text mb-3">Loan Terms</h4>
                    <div className="space-y-2.5 text-xs tabular-nums">
                      <div className="flex justify-between">
                        <span className="text-tertiary-text">Principal Amount</span>
                        <span className="font-semibold text-primary-text">
                          {formatCurrency(selectedLoan.amount)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-tertiary-text">Interest Rate</span>
                        <span className="font-semibold text-primary-text">
                          {selectedLoan.interestRate}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-tertiary-text">Total Repayment</span>
                        <span className="font-semibold text-primary-text">
                          {formatCurrency(selectedLoan.totalRepayment || selectedLoan.amount)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-tertiary-text">Paid to Date</span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(selectedLoan.amountPaid || 0)}
                        </span>
                      </div>
                      <hr className="border-[var(--hairline-border)] my-1.5" />
                      <div className="flex justify-between">
                        <span className="text-tertiary-text">Approval Date</span>
                        <span className="font-medium text-primary-text">
                          {selectedLoan.approvalDate
                            ? formatDate(selectedLoan.approvalDate)
                            : 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-tertiary-text">Start Date</span>
                        <span className="font-medium text-primary-text">
                          {selectedLoan.startDate ? formatDate(selectedLoan.startDate) : 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-tertiary-text">End Date</span>
                        <span className="font-medium text-primary-text">
                          {selectedLoan.endDate ? formatDate(selectedLoan.endDate) : 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Sureties */}
                  <div className="bg-surface-lighter rounded-2xl p-4 sm:p-5 border border-[var(--hairline-border)]">
                    <h4 className="text-xs font-semibold text-secondary-text mb-3">
                      Guarantors / Sureties
                    </h4>
                    <div className="space-y-2.5 overflow-y-auto max-h-[190px] custom-scrollbar pr-1">
                      {selectedLoan.sureties && selectedLoan.sureties.length > 0 ? (
                        selectedLoan.sureties.map((surety: any, idx: number) => (
                          <div
                            key={idx}
                            className="flex flex-col border-b border-[var(--hairline-border)] pb-2 last:border-none last:pb-0 text-xs"
                          >
                            <div className="flex justify-between items-center gap-2 mb-0.5">
                              <span className="font-semibold text-primary-text truncate">
                                {surety.user
                                  ? `${surety.user.firstName} ${surety.user.lastName}`
                                  : 'Unknown member'}
                              </span>
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] capitalize font-semibold border shrink-0 ${
                                  surety.status === 'approved'
                                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                                    : surety.status === 'rejected'
                                    ? 'bg-red-500/10 border-red-500/20 text-red-500'
                                    : 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                {surety.status}
                              </span>
                            </div>
                            <span className="text-[11px] text-tertiary-text tabular-nums">
                              Phone: {surety.user?.phoneNumber || 'N/A'}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-tertiary-text">No guarantors assigned.</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Repayments Log */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-semibold text-secondary-text">Repayment History</h4>
                  {selectedLoan.repaymentHistory && selectedLoan.repaymentHistory.length > 0 ? (
                    <div className="divide-y divide-[var(--hairline-border)] border border-[var(--hairline-border)] rounded-2xl overflow-hidden text-xs tabular-nums">
                      <div className="grid grid-cols-2 bg-surface-lighter px-5 py-3 font-semibold text-secondary-text">
                        <span>Date</span>
                        <span className="text-right">Amount Paid</span>
                      </div>
                      {selectedLoan.repaymentHistory.map((payment, index) => (
                        <div key={index} className="grid grid-cols-2 px-5 py-3">
                          <span className="text-secondary-text">{formatDate(payment.date)}</span>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400 text-right">
                            {formatCurrency(payment.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-10 text-center bg-surface-lighter rounded-2xl border border-dashed border-[var(--hairline-border)]">
                      <p className="text-xs text-tertiary-text">
                        No repayments recorded for this loan yet.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="shrink-0 pt-4 border-t border-[var(--hairline-border)]">
                <button
                  type="button"
                  onClick={() => setSelectedLoan(null)}
                  className="w-full btn-primary btn-tactile !rounded-xl !py-2.5 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
