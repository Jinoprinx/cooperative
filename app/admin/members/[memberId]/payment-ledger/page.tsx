'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axios from 'axios';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { PaymentRecord, Member } from '@/app/types';
import { FiArrowLeft, FiUploadCloud, FiX, FiFileText, FiAlertCircle } from 'react-icons/fi';
import PassbookView from '@/app/components/PassbookView';

export default function MemberPaymentLedger() {
  const params = useParams();
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const { memberId } = params;

  const [paymentRecords, setPaymentRecords] = useState<PaymentRecord[]>([]);
  const [member, setMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'passbook' | 'receipts'>('passbook');

  // Filter states
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Upload form states
  const [amount, setAmount] = useState('');
  const [purpose, setPurpose] = useState('deposit');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const fetchMemberDetails = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/members/${memberId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMember(response.data.member);
    } catch (error) {
      console.error('Error fetching member details:', error);
    }
  }, [memberId]);

  const fetchPaymentRecords = useCallback(
    async (queryParams: Record<string, string | number> = {}) => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        const response = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/admin/members/${memberId}/payment-ledger`,
          {
            headers: { Authorization: `Bearer ${token}` },
            params: queryParams,
          }
        );
        setPaymentRecords(response.data.paymentRecords);
      } catch (error) {
        console.error('Error fetching payment records:', error);
      } finally {
        setLoading(false);
      }
    },
    [memberId]
  );

  useEffect(() => {
    if (memberId) {
      fetchMemberDetails();
      fetchPaymentRecords();
    }
  }, [memberId, fetchMemberDetails, fetchPaymentRecords]);

  const handleUploadReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !amount) return;

    setUploading(true);
    setUploadError(null);
    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('receipt', file);
    formData.append('amount', amount);
    formData.append('purpose', purpose);
    formData.append('description', description);
    formData.append('targetUserId', memberId as string);

    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/transactions/upload-receipt`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      setShowUploadModal(false);
      setAmount('');
      setDescription('');
      setFile(null);
      fetchPaymentRecords();
    } catch (error: any) {
      console.error('Upload error:', error);
      setUploadError(error.response?.data?.message || 'Failed to upload receipt. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(val);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const handleFilter = () => {
    fetchPaymentRecords({ startDate, endDate });
  };

  const handleQuickFilter = (limit: number) => {
    fetchPaymentRecords({ limit });
  };

  const handleViewReceipt = (transactionId: string) => {
    const token = localStorage.getItem('token');
    window.open(
      `${process.env.NEXT_PUBLIC_API_URL}/transactions/${transactionId}/receipt?token=${token}`,
      '_blank'
    );
  };

  if (loading && !member) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-medium text-tertiary-text">Loading payment ledger…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 text-primary-text">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-xs font-semibold text-tertiary-text hover:text-primary-text transition-colors mb-4 btn-tactile"
          >
            <span className="w-7 h-7 rounded-lg bg-surface border border-[var(--hairline-border)] flex items-center justify-center">
              <FiArrowLeft className="h-3.5 w-3.5" />
            </span>
            <span>Back to Directory</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary-text tracking-tight">
            Payment Ledger
          </h1>
          {member && (
            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-sm text-secondary-text">
              <span className="font-semibold text-primary-text">
                {member.firstName} {member.lastName}
              </span>
              <span className="text-tertiary-text tabular-nums">({member.accountNumber})</span>
              {member.isManual && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400">
                  Manual Member
                </span>
              )}
            </div>
          )}
        </div>

        {member?.isManual && (
          <button
            type="button"
            onClick={() => {
              setUploadError(null);
              setShowUploadModal(true);
            }}
            className="btn-primary btn-tactile !rounded-xl px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-2"
          >
            <FiUploadCloud className="h-4 w-4" />
            Upload Receipt for Member
          </button>
        )}
      </div>

      {/* Tab Switcher: 1:1 Personal Ledger Passbook vs Uploaded Receipts */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('passbook')}
          className={`btn-tactile px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
            activeTab === 'passbook'
              ? 'bg-primary text-white border-primary'
              : 'bg-surface border-[var(--hairline-border)] text-secondary-text hover:text-primary-text'
          }`}
        >
          Personal Ledger (1:1 Passbook)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('receipts')}
          className={`btn-tactile px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
            activeTab === 'receipts'
              ? 'bg-primary text-white border-primary'
              : 'bg-surface border-[var(--hairline-border)] text-secondary-text hover:text-primary-text'
          }`}
        >
          Uploaded Payment Receipts ({paymentRecords.length})
        </button>
      </div>

      {activeTab === 'passbook' ? (
        <PassbookView
          endpoint={`/books/personal-ledger/${memberId}`}
          title="Personal Ledger (1:1 Member Passbook)"
        />
      ) : (
        <>
      {/* Filter Section */}
      <div className="surface-card p-5">
        <div className="flex flex-col lg:flex-row lg:items-end gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-secondary-text">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="input-apple text-sm tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-secondary-text">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="input-apple text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleFilter}
              className="btn-primary btn-tactile !rounded-xl px-5 h-[42px] text-xs font-semibold"
            >
              Apply Filter
            </button>
            <button
              type="button"
              onClick={() => handleQuickFilter(5)}
              className="btn-tactile px-3.5 h-[42px] bg-surface-lighter hover:bg-surface border border-[var(--hairline-border)] rounded-xl text-xs font-semibold text-secondary-text hover:text-primary-text transition-colors"
            >
              Last 5
            </button>
            <button
              type="button"
              onClick={() => handleQuickFilter(10)}
              className="btn-tactile px-3.5 h-[42px] bg-surface-lighter hover:bg-surface border border-[var(--hairline-border)] rounded-xl text-xs font-semibold text-secondary-text hover:text-primary-text transition-colors"
            >
              Last 10
            </button>
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
                fetchPaymentRecords();
              }}
              className="btn-tactile px-3.5 h-[42px] text-xs font-semibold text-primary hover:underline"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto min-h-[340px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-xs font-semibold text-secondary-text">
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Method</th>
                <th className="px-6 py-4 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-border)] text-sm">
              {paymentRecords.map(record => (
                <tr
                  key={record._id}
                  className="hover:bg-surface-lighter/50 transition-colors"
                >
                  <td className="px-6 py-4 whitespace-nowrap text-xs font-medium text-secondary-text tabular-nums">
                    {formatDate(record.date)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatCurrency(record.amount)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-surface-lighter border border-[var(--hairline-border)] text-secondary-text capitalize">
                      {record.paymentMethod}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap">
                    {(record as any).receiptUrl ? (
                      <button
                        type="button"
                        onClick={() => handleViewReceipt(record._id)}
                        className="btn-tactile inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:bg-primary/15 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-lg transition-colors"
                      >
                        <FiFileText className="h-3.5 w-3.5" />
                        View Receipt
                      </button>
                    ) : (
                      <span className="text-xs text-tertiary-text">—</span>
                    )}
                  </td>
                </tr>
              ))}
              {paymentRecords.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-20 text-center text-sm text-tertiary-text">
                    No ledger records found for this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* Upload Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowUploadModal(false)}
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
              className="relative surface-card p-6 sm:p-7 w-full max-w-lg shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 mb-5">
                <div>
                  <h3 className="font-display text-lg font-bold text-primary-text">
                    Upload Member Receipt
                  </h3>
                  <p className="text-xs text-secondary-text mt-0.5">
                    Recording a payment on behalf of{' '}
                    <span className="font-semibold text-primary-text">
                      {member?.firstName} {member?.lastName}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-lg bg-surface-lighter border border-[var(--hairline-border)] flex items-center justify-center text-tertiary-text hover:text-primary-text btn-tactile"
                >
                  <FiX className="h-4 w-4" />
                </button>
              </div>

              {uploadError && (
                <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-2 text-red-500 text-xs">
                  <FiAlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{uploadError}</span>
                </div>
              )}

              <form onSubmit={handleUploadReceipt} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Amount (NGN)
                  </label>
                  <input
                    type="number"
                    required
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    className="input-apple font-semibold tabular-nums"
                    placeholder="50000"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Payment Purpose
                  </label>
                  <select
                    value={purpose}
                    onChange={e => setPurpose(e.target.value)}
                    className="input-apple"
                  >
                    <option value="deposit">Deposit / Savings</option>
                    <option value="loan_repayment">Loan Repayment</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Description <span className="text-tertiary-text font-normal">(Optional)</span>
                  </label>
                  <textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    rows={3}
                    className="input-apple resize-none"
                    placeholder="Notes about this transaction..."
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Receipt File
                  </label>
                  <input
                    type="file"
                    id="admin-member-receipt"
                    required
                    onChange={e => setFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                  <label
                    htmlFor="admin-member-receipt"
                    className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-surface-lighter border border-dashed border-[var(--hairline-border-strong)] hover:border-primary/50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FiUploadCloud className="h-4 w-4 text-primary shrink-0" />
                      <span className="text-xs font-medium text-primary-text truncate">
                        {file ? file.name : 'Choose receipt image or PDF'}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-primary shrink-0">Browse</span>
                  </label>
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowUploadModal(false)}
                    className="flex-1 btn-tactile py-2.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={uploading}
                    className="flex-1 btn-primary btn-tactile !rounded-xl !py-2.5 text-xs font-semibold disabled:opacity-50"
                  >
                    {uploading ? 'Uploading…' : 'Submit Receipt'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
