'use client';

import { useState } from 'react';
import axios from 'axios';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useAuth } from '@/app/context/AuthContext';
import { useTenant } from '@/app/context/TenantContext';
import { useDashboardData } from '@/app/hooks/useDashboardData';
import {
  FiArrowLeft,
  FiUploadCloud,
  FiFileText,
  FiShield,
  FiCheckCircle,
  FiAlertCircle,
  FiX,
} from 'react-icons/fi';
import { useRouter } from 'next/navigation';

export default function UploadReceiptPage() {
  const { user } = useAuth();
  const { tenant } = useTenant();
  const { refetch: refetchDashboardData } = useDashboardData();
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();

  const [file, setFile] = useState<File | null>(null);
  const [amount, setAmount] = useState('');
  const [savingsAmount, setSavingsAmount] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [includeCapitalMobilization, setIncludeCapitalMobilization] = useState(false);
  const [capitalMobilizationAmount, setCapitalMobilizationAmount] = useState('');

  const shareCapitalAmountFixed = tenant?.settings?.paymentAllocation?.shareCapitalAmount ?? 5000;
  const thriftSavingsAmountFixed = tenant?.settings?.paymentAllocation?.thriftSavingsAmount ?? 10000;
  const capitalMobilizationEnabled = tenant?.settings?.paymentAllocation?.capitalMobilization?.enabled ?? false;
  const capitalMobilizationName = tenant?.settings?.paymentAllocation?.capitalMobilization?.name ?? 'Capital Mobilization';

  const getLedgerBreakdown = () => {
    const creditVal = parseFloat(savingsAmount || '0');
    const capMobilizationVal = includeCapitalMobilization ? parseFloat(capitalMobilizationAmount || '0') : 0;

    const shareAllocated = Math.min(creditVal, shareCapitalAmountFixed);
    const remainingAfterShare = Math.max(0, creditVal - shareAllocated);

    const thriftAllocated = Math.min(remainingAfterShare, thriftSavingsAmountFixed);
    const remainingAfterThrift = Math.max(0, remainingAfterShare - thriftAllocated);

    const capAllocated = Math.min(remainingAfterThrift, capMobilizationVal);
    const depositsAllocated = Math.max(0, remainingAfterThrift - capAllocated);

    return {
      shareCapital: shareAllocated,
      thriftSavings: thriftAllocated,
      capitalMobilization: capAllocated,
      deposits: depositsAllocated,
      isShortfall: creditVal < shareCapitalAmountFixed + thriftSavingsAmountFixed + capMobilizationVal,
    };
  };

  const breakdown = getLedgerBreakdown();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleAmountChange = (val: string) => {
    setAmount(val);
    setSavingsAmount(val);
    setLoanAmount('0');
  };

  const handleSavingsChange = (val: string) => {
    setSavingsAmount(val);
    const total = parseFloat(amount || '0');
    const savings = parseFloat(val || '0');
    if (!isNaN(total) && !isNaN(savings)) {
      const remaining = Math.max(0, total - savings);
      setLoanAmount(remaining.toString());
    }
  };

  const handleLoanChange = (val: string) => {
    setLoanAmount(val);
    const total = parseFloat(amount || '0');
    const loan = parseFloat(val || '0');
    if (!isNaN(total) && !isNaN(loan)) {
      const remaining = Math.max(0, total - loan);
      setSavingsAmount(remaining.toString());
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !amount) {
      setError('Please provide a receipt and an amount.');
      return;
    }

    const total = parseFloat(amount);
    const savings = parseFloat(savingsAmount || '0');
    const loan = parseFloat(loanAmount || '0');

    if (isNaN(total) || total <= 0) {
      setError('Please provide a valid total amount.');
      return;
    }

    if (isNaN(savings) || savings < 0 || isNaN(loan) || loan < 0) {
      setError('Savings and loan allocations must be non-negative.');
      return;
    }

    if (Math.abs(savings + loan - total) > 0.01) {
      setError('The sum of Savings and Loan allocations must equal the Total Amount.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    const formData = new FormData();
    formData.append('receipt', file);
    formData.append('amount', amount);
    formData.append('purpose', 'split');
    formData.append('savingsAmount', savingsAmount || '0');
    formData.append('loanAmount', loanAmount || '0');
    formData.append('shareCapitalAmount', breakdown.shareCapital.toString());
    formData.append('thriftSavingsAmount', breakdown.thriftSavings.toString());
    formData.append('capitalMobilizationAmount', breakdown.capitalMobilization.toString());
    formData.append('depositsAmount', breakdown.deposits.toString());

    if (description) {
      formData.append('description', description);
    }

    try {
      const token = localStorage.getItem('token');
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/transactions/upload-receipt`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });
      setSuccess('Receipt uploaded successfully. It is now pending admin review.');
      setFile(null);
      setAmount('');
      setSavingsAmount('');
      setLoanAmount('');
      setDescription('');
      setIncludeCapitalMobilization(false);
      setCapitalMobilizationAmount('');
      refetchDashboardData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to upload receipt. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const enterTransition = shouldReduceMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, bounce: 0, duration: 0.35 };

  return (
    <div className="min-h-screen bg-background relative isolate pt-28 pb-20 px-4">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-grid-subtle opacity-75" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-80 opacity-40"
        style={{
          background:
            'radial-gradient(60% 60% at 50% 0%, rgba(var(--primary-rgb, 59, 130, 246), 0.14) 0%, transparent 100%)',
        }}
      />

      <motion.main
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={enterTransition}
        className="max-w-2xl mx-auto relative z-10"
      >
        {/* Back Button */}
        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-tertiary-text hover:text-primary-text transition-colors mb-8 btn-tactile"
        >
          <span className="w-8 h-8 rounded-xl bg-surface border border-[var(--hairline-border)] flex items-center justify-center">
            <FiArrowLeft className="h-4 w-4" />
          </span>
          <span>Back to Dashboard</span>
        </button>

        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4 text-primary">
            <FiFileText className="h-5 w-5" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary-text tracking-tight">
            Upload Payment Receipt
          </h1>
          <p className="text-sm text-secondary-text mt-1.5">
            {user?.firstName
              ? `Submit proof of payment for ${user.firstName} ${user.lastName ?? ''}`.trim()
              : 'Submit proof of payment to update your cooperative balance'}
          </p>
        </div>

        <div className="surface-card p-6 sm:p-8">
          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                key="error"
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="mb-6 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-2.5 text-red-500"
              >
                <FiAlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <p className="text-xs font-medium leading-relaxed">{error}</p>
              </motion.div>
            )}

            {success && (
              <motion.div
                key="success"
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="mb-6 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-2.5 text-emerald-500"
              >
                <FiCheckCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <p className="text-xs font-medium leading-relaxed">{success}</p>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Receipt Dropzone */}
              <div className="space-y-2">
                <label
                  htmlFor="receipt"
                  className="block text-xs font-semibold text-secondary-text"
                >
                  Receipt File
                </label>
                <div className="relative">
                  <input
                    type="file"
                    id="receipt"
                    onChange={handleFileChange}
                    className="hidden"
                    required
                  />
                  <label
                    htmlFor="receipt"
                    className={`flex flex-col items-center justify-center w-full min-h-[176px] p-5 rounded-2xl border border-dashed cursor-pointer transition-colors ${file
                      ? 'bg-primary/5 border-primary/40'
                      : 'bg-surface-lighter border-[var(--hairline-border-strong)] hover:border-primary/50 hover:bg-surface'
                      }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-surface border border-[var(--hairline-border)] flex items-center justify-center mb-3 text-primary">
                      <FiUploadCloud className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-semibold text-primary-text text-center break-all line-clamp-2">
                      {file ? file.name : 'Choose a receipt file'}
                    </p>
                    <p className="text-[11px] text-tertiary-text mt-1 tabular-nums">
                      {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'PNG, JPG or PDF'}
                    </p>
                  </label>
                  {file && (
                    <button
                      type="button"
                      onClick={() => setFile(null)}
                      aria-label="Remove selected file"
                      className="absolute top-2.5 right-2.5 w-7 h-7 rounded-lg bg-surface border border-[var(--hairline-border)] flex items-center justify-center text-tertiary-text hover:text-primary-text btn-tactile"
                    >
                      <FiX className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Amounts */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="amount" className="block text-xs font-semibold text-secondary-text">
                    Total Receipt Amount (NGN)
                  </label>
                  <input
                    type="number"
                    id="amount"
                    value={amount}
                    onChange={(e) => handleAmountChange(e.target.value)}
                    placeholder="0.00"
                    className="input-apple font-semibold text-base tabular-nums"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="savingsAmount" className="block text-xs font-semibold text-secondary-text">
                      Savings Allocation
                    </label>
                    <input
                      type="number"
                      id="savingsAmount"
                      value={savingsAmount}
                      onChange={(e) => handleSavingsChange(e.target.value)}
                      placeholder="0.00"
                      className="input-apple font-medium text-sm tabular-nums"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="loanAmount" className="block text-xs font-semibold text-secondary-text">
                      Loan Repayment
                    </label>
                    <input
                      type="number"
                      id="loanAmount"
                      value={loanAmount}
                      onChange={(e) => handleLoanChange(e.target.value)}
                      placeholder="0.00"
                      className="input-apple font-medium text-sm tabular-nums"
                      required
                    />
                  </div>
                </div>

                {/* Capital Mobilization Toggle and Input */}
                {capitalMobilizationEnabled && (
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)]">
                      <div className="min-w-0">
                        <label
                          htmlFor="includeCapitalMobilization"
                          className="block text-xs font-semibold text-primary-text cursor-pointer"
                        >
                          Include {capitalMobilizationName}
                        </label>
                        <span className="block text-[11px] text-tertiary-text mt-0.5">
                          Deduct contribution from this payment
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        id="includeCapitalMobilization"
                        aria-checked={includeCapitalMobilization}
                        onClick={() => {
                          const next = !includeCapitalMobilization;
                          setIncludeCapitalMobilization(next);
                          if (!next) setCapitalMobilizationAmount('');
                        }}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${includeCapitalMobilization ? 'bg-primary' : 'bg-border'
                          }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${includeCapitalMobilization ? 'translate-x-6' : 'translate-x-1'
                            }`}
                        />
                      </button>
                    </div>

                    <AnimatePresence>
                      {includeCapitalMobilization && (
                        <motion.div
                          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="space-y-1.5 pt-1">
                            <label className="block text-xs font-semibold text-secondary-text">
                              {capitalMobilizationName} Amount (NGN)
                            </label>
                            <input
                              type="number"
                              value={capitalMobilizationAmount}
                              onChange={(e) => setCapitalMobilizationAmount(e.target.value)}
                              placeholder="0.00"
                              className="input-apple font-medium text-sm tabular-nums"
                              required={includeCapitalMobilization}
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </div>

            {/* Ledger Breakdown Preview */}
            <AnimatePresence>
              {parseFloat(savingsAmount || '0') > 0 && (
                <motion.div
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.22 }}
                  className="p-5 rounded-2xl bg-surface-lighter border border-[var(--hairline-border)] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-primary-text">Ledger Split Preview</h4>
                    <span className="text-[11px] font-medium text-tertiary-text">Automatic allocation</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between items-center text-secondary-text">
                      <span>Share Capital (Fixed)</span>
                      <span className="font-semibold text-primary-text tabular-nums">
                        ₦{breakdown.shareCapital.toLocaleString()}{' '}
                        <span className="text-tertiary-text font-normal">
                          / ₦{shareCapitalAmountFixed.toLocaleString()}
                        </span>
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-secondary-text">
                      <span>Thrift Savings (Fixed)</span>
                      <span className="font-semibold text-primary-text tabular-nums">
                        ₦{breakdown.thriftSavings.toLocaleString()}{' '}
                        <span className="text-tertiary-text font-normal">
                          / ₦{thriftSavingsAmountFixed.toLocaleString()}
                        </span>
                      </span>
                    </div>
                    {includeCapitalMobilization && (
                      <div className="flex justify-between items-center text-secondary-text">
                        <span>{capitalMobilizationName}</span>
                        <span className="font-semibold text-primary-text tabular-nums">
                          ₦{breakdown.capitalMobilization.toLocaleString()}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between items-center border-t border-[var(--hairline-border)] pt-2.5 text-sm">
                      <span className="font-medium text-primary">Voluntary Deposits</span>
                      <span className="font-bold text-primary-text tabular-nums">
                        ₦{breakdown.deposits.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {breakdown.isShortfall && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2 text-amber-600 dark:text-amber-400">
                      <FiAlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <p className="text-xs leading-relaxed tabular-nums">
                        Savings allocation is below the monthly minimum of ₦
                        {(
                          shareCapitalAmountFixed +
                          thriftSavingsAmountFixed +
                          (includeCapitalMobilization ? parseFloat(capitalMobilizationAmount || '0') : 0)
                        ).toLocaleString()}
                        .
                      </p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Description */}
            <div className="space-y-1.5">
              <label htmlFor="description" className="block text-xs font-semibold text-secondary-text">
                Payment Note <span className="text-tertiary-text font-normal">(Optional)</span>
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add a reference or note for this payment..."
                rows={3}
                className="input-apple resize-none"
              />
            </div>

            {/* Integrity Notice */}
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-primary/5 border border-primary/15">
              <FiShield className="text-primary h-4 w-4 shrink-0 mt-0.5" />
              <p className="text-xs text-secondary-text leading-relaxed">
                By submitting, you confirm that this receipt represents a valid transaction. Fraudulent submissions may result in account suspension.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary btn-tactile !rounded-xl !py-3 text-sm font-semibold disabled:opacity-50"
            >
              {loading ? 'Submitting Receipt...' : 'Submit Payment Receipt'}
            </button>
          </form>
        </div>
      </motion.main>
    </div>
  );
}
