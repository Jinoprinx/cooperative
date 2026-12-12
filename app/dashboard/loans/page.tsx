'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import {
  FiAlertCircle,
  FiArrowRight,
  FiCheckCircle,
  FiCreditCard,
  FiPlus,
  FiTrash2,
} from 'react-icons/fi';
import { Loan } from '@/app/types';
import { useDashboardData } from '@/app/hooks/useDashboardData';
import { useAuth } from '@/app/context/AuthContext';

interface SuretyEntry {
  phone: string;
  name: string;
  found: boolean;
  error?: string;
}

export default function Loans() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loanAmount, setLoanAmount] = useState('');
  const [purpose, setPurpose] = useState('');
  const [durationMonths, setDurationMonths] = useState('');
  const [sureties, setSureties] = useState<SuretyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const { refetch: refetchDashboardData } = useDashboardData();

  useEffect(() => {
    const fetchLoanData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/auth/login');
          return;
        }

        const loansHistoryResponse = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/loans/history`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        setLoans(loansHistoryResponse.data.history || []);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching loan data:', err);
        setError('Failed to load loan data. Please try again.');
        setLoading(false);
      }
    };
    fetchLoanData();
  }, [router]);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const handleApplyLoan = async () => {
    if (!loanAmount || parseFloat(loanAmount) <= 0) {
      toast.error('Please enter a valid loan amount.');
      return;
    }
    if (!durationMonths || parseInt(durationMonths, 10) <= 0) {
      toast.error('Please enter a valid loan duration in months.');
      return;
    }
    if (!purpose.trim()) {
      toast.error('Please enter the purpose of the loan.');
      return;
    }
    if (sureties.length < 1) {
      toast.error('You need at least one surety to apply for a loan.');
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/auth/login');
        return;
      }

      const suretyIds = sureties.map((s) => s.phone);

      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/loans/apply`,
        {
          amount: parseFloat(loanAmount),
          purpose,
          durationMonths: parseInt(durationMonths, 10),
          sureties: suretyIds,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Loan application submitted! Your surety requests have been sent.');
      setLoanAmount('');
      setPurpose('');
      setDurationMonths('');
      setSureties([]);

      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/loans/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setLoans(response.data.history || []);
      refetchDashboardData();
    } catch (err: any) {
      console.error('Error applying for loan:', err);
      toast.error(err.response?.data?.message || 'Failed to apply for loan. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSuretyChange = async (index: number, phone: string) => {
    const newSureties = [...sureties];
    newSureties[index] = { phone, name: '', found: false, error: undefined };

    if (phone.length === 11) {
      if (currentUser?.phoneNumber === phone) {
        newSureties[index].error = 'You or any admin cannot be a surety for this loan.';
        setSureties(newSureties);
        return;
      }
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/users/search?phone=${phone}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (response.data) {
          const foundRole: string = response.data.role;
          if (foundRole === 'admin' || foundRole === 'super-admin') {
            newSureties[index].error = 'You or any admin cannot be a surety for this loan.';
            newSureties[index].name = '';
            newSureties[index].found = false;
          } else {
            newSureties[index].name = response.data.name;
            newSureties[index].found = true;
          }
        }
      } catch (err) {
        console.error('Error searching for member:', err);
        newSureties[index].name = 'Member not found';
      }
    }
    setSureties(newSureties);
  };

  const addSurety = () => {
    if (sureties.length < 5) {
      setSureties([...sureties, { phone: '', name: '', found: false }]);
    }
  };

  const removeSurety = (index: number) => {
    setSureties(sureties.filter((_, i) => i !== index));
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-7 h-7 border-2 border-primary/25 border-t-primary rounded-full animate-spin" />
          <p className="text-secondary-text text-xs font-medium">Loading loan history...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="surface-card p-8 text-center">
        <FiAlertCircle className="w-7 h-7 text-red-500 mx-auto mb-2.5" />
        <p className="text-sm font-semibold text-red-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16 text-primary-text w-full max-w-full min-w-0">
      <div>
        <span className="text-xs font-semibold text-primary block mb-1">Loans</span>
        <h1 className="font-display font-normal text-3xl sm:text-4xl text-primary-text tracking-[-0.025em]">
          Personal Loan Portfolio
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-5 items-start w-full min-w-0">
        {/* Loan Application Card */}
        <div className="lg:col-span-2 w-full min-w-0">
          <div className="surface-card p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <FiCreditCard className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-primary-text font-sans tracking-tight">
                  Apply for a Loan
                </h2>
                <p className="text-xs text-secondary-text">
                  Submit a request for surety and admin review
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-secondary-text mb-1.5">
                  Principal Amount (₦)
                </label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(e.target.value)}
                  className="input-apple font-semibold tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-secondary-text mb-1.5">
                  Repayment Duration (Months)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 12"
                  value={durationMonths}
                  onChange={(e) => setDurationMonths(e.target.value)}
                  className="input-apple tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-secondary-text mb-1.5">
                  Loan Purpose
                </label>
                <textarea
                  placeholder="Describe why you need this loan..."
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="input-apple h-24 resize-none"
                />
              </div>

              {/* Sureties Management */}
              <div className="pt-3 border-t border-[var(--hairline-border)] space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-secondary-text">
                    Guarantors / Sureties
                  </span>
                  {sureties.length < 5 && (
                    <button
                      type="button"
                      onClick={addSurety}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline btn-tactile"
                    >
                      <FiPlus className="w-3.5 h-3.5" />
                      <span>Add Surety</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {sureties.map((surety, index) => (
                    <div key={index} className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1 min-w-0">
                          <input
                            type="tel"
                            placeholder="11-digit mobile number"
                            value={surety.phone}
                            onChange={(e) => handleSuretyChange(index, e.target.value)}
                            className={`input-apple ${surety.found ? '!pr-24' : ''} ${
                              surety.error ? 'input-apple-error' : ''
                            }`}
                          />
                          {surety.found && (
                            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full text-[11px] font-semibold">
                              <FiCheckCircle className="w-3 h-3" />
                              Verified
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeSurety(index)}
                          aria-label="Remove surety"
                          className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-colors btn-tactile"
                        >
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {surety.name && (
                        <p
                          className={`text-xs font-medium px-1 truncate ${
                            surety.found ? 'text-emerald-500' : 'text-red-500'
                          }`}
                        >
                          {surety.name}
                        </p>
                      )}
                      {surety.error && (
                        <p className="text-xs font-medium text-red-500 px-1">{surety.error}</p>
                      )}
                    </div>
                  ))}

                  {sureties.length === 0 && (
                    <button
                      type="button"
                      onClick={addSurety}
                      className="w-full py-5 px-4 text-center text-xs font-medium text-secondary-text hover:text-primary-text border border-dashed border-[var(--hairline-border-strong)] rounded-xl transition-colors btn-tactile"
                    >
                      + Tap to add a member surety
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleApplyLoan}
                disabled={submitting}
                className="w-full btn-primary btn-tactile !rounded-xl !py-3 text-sm font-semibold relative mt-2 disabled:opacity-50"
              >
                <span className={submitting ? 'opacity-0' : 'opacity-100 inline-flex items-center gap-2'}>
                  Submit Loan Request
                  <FiArrowRight className="w-4 h-4" />
                </span>
                {submitting && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  </div>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Loan History Table */}
        <div className="lg:col-span-3 w-full min-w-0">
          <div className="surface-card overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[var(--hairline-border)]">
              <h2 className="text-base sm:text-lg font-semibold text-primary-text font-sans tracking-tight">
                Loan History
              </h2>
              <p className="text-xs text-secondary-text mt-0.5">
                Track active, pending, and completed loans
              </p>
            </div>

            <div className="overflow-x-auto min-h-[260px]">
              <table className="w-full text-left border-collapse min-w-[520px]">
                <thead>
                  <tr className="border-b border-[var(--hairline-border)] bg-[var(--surface-subtle)]">
                    <th className="px-5 py-3 text-xs font-semibold text-secondary-text">Date</th>
                    <th className="px-5 py-3 text-xs font-semibold text-secondary-text">Purpose</th>
                    <th className="px-5 py-3 text-xs font-semibold text-secondary-text">Status</th>
                    <th className="px-5 py-3 text-xs font-semibold text-secondary-text text-right">
                      Amount
                    </th>
                    <th className="px-5 py-3 text-xs font-semibold text-secondary-text text-right">
                      Balance
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hairline-border)]">
                  {(loans || []).map((item) => {
                    const statusClass = ['approved', 'active', 'completed'].includes(item.status)
                      ? 'bg-emerald-500/10 text-emerald-500'
                      : item.status === 'renewed'
                      ? 'bg-purple-500/10 text-purple-400'
                      : item.status === 'pending'
                      ? 'bg-amber-500/10 text-amber-500'
                      : 'bg-red-500/10 text-red-500';

                    return (
                      <tr
                        key={item._id}
                        className="hover:bg-[var(--surface-subtle)] transition-colors duration-150"
                      >
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="text-xs font-medium text-secondary-text">
                              {formatDate(item.startDate || item.createdAt)}
                            </span>
                            {item.renewedFrom && (
                              <span className="text-[11px] font-semibold text-primary mt-0.5">
                                Renewed
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-sm font-medium text-primary-text max-w-[180px] truncate">
                            {item.purpose}
                          </p>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${statusClass}`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                            {item.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right font-semibold text-sm text-primary-text whitespace-nowrap tabular-nums">
                          {formatCurrency(item.amount)}
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap tabular-nums">
                          <span
                            className={`text-sm font-semibold ${
                              item.remainingAmount > 0
                                ? 'text-red-500'
                                : 'text-secondary-text'
                            }`}
                          >
                            {item.status !== 'pending'
                              ? formatCurrency(item.remainingAmount || 0)
                              : '—'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}

                  {(loans || []).length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-14 text-center">
                        <p className="text-sm font-medium text-primary-text">No loan records yet</p>
                        <p className="text-xs text-secondary-text mt-1">
                          Submitted loan applications will appear here.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
