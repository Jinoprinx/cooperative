'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import {
  FiCheckCircle,
  FiDownload,
  FiFileText,
  FiShield,
} from 'react-icons/fi';
import AccountingModal from '@/app/components/AccountingModal';
import { useAuth } from '@/app/context/AuthContext';
import {
  accountingGet,
  accountingPost,
  downloadAccountingFile,
  formatDateShort,
  formatNairaVal,
} from '@/app/lib/accountingApi';

export default function LoanRegisterPage() {
  const { user, isMainAdmin } = useAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selectedBond, setSelectedBond] = useState<any>(null);
  const [cancelling, setCancelling] = useState(false);

  const canCancelBond = isMainAdmin || (user as any)?.officerTitle === 'president';

  const loadRegister = useCallback(async () => {
    try {
      setLoading(true);
      const data = await accountingGet('/books/loan-register', { status: statusFilter });
      setRows(data || []);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load Loan Register');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadRegister();
  }, [loadRegister]);

  const handleExport = async (format: 'pdf' | 'xlsx') => {
    try {
      await downloadAccountingFile('/books/loan-register', `loan-register.${format}`, {
        status: statusFilter,
        format,
      });
      toast.success(`Loan Register (${format.toUpperCase()}) downloaded`);
    } catch (err: any) {
      toast.error(err.message || 'Export failed');
    }
  };

  const openBondModal = async (loanId: string) => {
    try {
      const bond = await accountingGet(`/loans/${loanId}/bond`);
      setSelectedBond(bond);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load Loan Bond');
    }
  };

  const handleCancelBond = async (loanId: string) => {
    if (!window.confirm('Confirm President cancellation & discharge of this fully repaid Loan Bond?')) return;
    try {
      setCancelling(true);
      await accountingPost(`/loans/${loanId}/bond/cancel`);
      toast.success('Loan Bond cancelled & discharged by President');
      setSelectedBond(null);
      await loadRegister();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Unable to cancel Loan Bond');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-primary-text">
            Books 4 & 5: Loan Register & Loan Bonds
          </h1>
          <p className="text-xs text-secondary-text mt-1">
            Permanent cooperative credit register with Payment Voucher references, surety attestations, printable Loan Bonds, and President Bond Cancellation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-xs font-semibold text-primary-text"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="defaulted">Defaulted</option>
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

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-surface-lighter border-b border-[var(--hairline-border)] text-tertiary-text uppercase">
              <tr>
                <th className="px-3 py-3 text-left">S/N</th>
                <th className="px-3 py-3 text-left">Bond / PV No.</th>
                <th className="px-3 py-3 text-left">Borrower</th>
                <th className="px-3 py-3 text-right">Approved</th>
                <th className="px-3 py-3 text-right">Paid / Remaining</th>
                <th className="px-3 py-3 text-left">Sureties</th>
                <th className="px-3 py-3 text-left">Due Date</th>
                <th className="px-3 py-3 text-left">Bond Status</th>
                <th className="px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-tertiary-text">
                    Loading Loan Register…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-tertiary-text">
                    No loans recorded in the register.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.loanId} className="hover:bg-surface-lighter/50">
                    <td className="px-3 py-2.5 text-tertiary-text">{r.sn}</td>
                    <td className="px-3 py-2.5">
                      <div className="font-mono font-semibold text-primary-text">{r.loanBondNumber}</div>
                      <div className="font-mono text-[10px] text-tertiary-text">{r.paymentVoucherNumber}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-primary-text">{r.borrowerName}</div>
                      <div className="text-[10px] text-tertiary-text">#{r.memberIdentifier}</div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-primary-text">
                      {formatNairaVal(r.amountApproved || r.amountApplied)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="text-emerald-600 dark:text-emerald-400">{formatNairaVal(r.amountPaid)}</div>
                      <div className="text-[10px] text-tertiary-text">Bal: {formatNairaVal(r.remainingAmount)}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      {(r.sureties || []).map((s: any, i: number) => (
                        <div key={i} className="text-[11px] text-secondary-text">
                          {s.name} ({s.status})
                        </div>
                      ))}
                    </td>
                    <td className="px-3 py-2.5 text-secondary-text whitespace-nowrap">{formatDateShort(r.dueDate)}</td>
                    <td className="px-3 py-2.5">
                      {r.bondCancelledAt ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-500">
                          <FiCheckCircle className="h-3 w-3" /> Cancelled ({formatDateShort(r.bondCancelledAt)})
                        </span>
                      ) : (
                        <span className="capitalize px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface-lighter border border-[var(--hairline-border)] text-primary-text">
                          {r.status}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openBondModal(r.loanId)}
                        className="inline-flex items-center gap-1 text-primary font-semibold hover:underline"
                      >
                        <FiFileText className="h-3.5 w-3.5" /> Bond
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadAccountingFile(`/loans/${r.loanId}/bond`, `${r.loanBondNumber || 'loan-bond'}.pdf`, {
                            format: 'pdf',
                          })
                        }
                        className="inline-flex items-center gap-1 text-emerald-500 font-semibold hover:underline"
                      >
                        <FiDownload className="h-3.5 w-3.5" /> PDF
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Loan Bond Inspection & President Cancellation Modal */}
      <AccountingModal
        open={Boolean(selectedBond)}
        onClose={() => setSelectedBond(null)}
        title={`Cooperative Loan Bond — ${selectedBond?.loanBondNumber || 'Pending'}`}
        subtitle={`Payment Voucher: ${selectedBond?.paymentVoucherNumber || '—'}`}
        maxWidthClass="max-w-xl"
      >
        {selectedBond && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-xs bg-surface-lighter p-4 rounded-xl border border-[var(--hairline-border)]">
              <div>
                <span className="text-tertiary-text">Borrower</span>
                <p className="font-semibold text-primary-text">
                  {selectedBond.user?.firstName} {selectedBond.user?.lastName} (#{selectedBond.user?.memberIdentifier})
                </p>
              </div>
              <div>
                <span className="text-tertiary-text">Principal Approved</span>
                <p className="font-semibold text-primary-text">{formatNairaVal(selectedBond.amount)}</p>
              </div>
              <div>
                <span className="text-tertiary-text">Interest ({selectedBond.interestRate}%)</span>
                <p className="font-semibold text-primary-text">{formatNairaVal(selectedBond.totalInterest)}</p>
              </div>
              <div>
                <span className="text-tertiary-text">Due Date</span>
                <p className="font-semibold text-primary-text">{formatDateShort(selectedBond.endDate)}</p>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase text-tertiary-text mb-2">Surety Sign-offs</h3>
              <div className="space-y-1.5">
                {(selectedBond.sureties || []).map((s: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-surface-lighter border border-[var(--hairline-border)]">
                    <span className="font-medium text-primary-text">
                      {s.user?.firstName} {s.user?.lastName} ({s.user?.phoneNumber})
                    </span>
                    <span className="capitalize text-secondary-text">
                      {s.status} · {formatDateShort(s.signedAt || s.responseDate)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {selectedBond.bondCancelledAt ? (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                Bond Cancelled & Discharged by President ({selectedBond.bondCancelledBy?.firstName}{' '}
                {selectedBond.bondCancelledBy?.lastName}) on {formatDateShort(selectedBond.bondCancelledAt)}.
              </div>
            ) : (
              selectedBond.status === 'completed' &&
              canCancelBond && (
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={() => handleCancelBond(selectedBond._id)}
                  className="w-full btn-tactile inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 text-xs font-semibold"
                >
                  <FiShield className="h-4 w-4" />
                  {cancelling ? 'Cancelling Bond…' : 'Cancel & Discharge Bond (President Sign-Off)'}
                </button>
              )
            )}
          </div>
        )}
      </AccountingModal>
    </div>
  );
}
