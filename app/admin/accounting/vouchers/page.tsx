'use client';

import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import {
  FiPlus,
  FiDownload,
  FiCheck,
  FiSlash,
  FiFilePlus,
  FiTrash2,
} from 'react-icons/fi';
import AccountingModal from '@/app/components/AccountingModal';
import { useTenant } from '@/app/context/TenantContext';
import {
  accountingGet,
  accountingPost,
  downloadAccountingFile,
  formatDateShort,
  formatKobo,
  getAuthHeaders,
} from '@/app/lib/accountingApi';

interface VoucherLineDraft {
  accountCode: string;
  description: string;
  amount: string;
  side: 'debit' | 'credit';
}

export default function VouchersPage() {
  const { tenant } = useTenant();
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<'all' | 'receipt' | 'payment' | 'journal'>('all');

  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [voucherType, setVoucherType] = useState<'receipt' | 'payment' | 'journal'>('receipt');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payeeOrPayerType, setPayeeOrPayerType] = useState<'member' | 'external' | 'union'>('member');
  const [memberId, setMemberId] = useState('');
  const [payeeName, setPayeeName] = useState('');
  const [channel, setChannel] = useState<'cash' | 'bank'>('cash');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<VoucherLineDraft[]>([
    { accountCode: '4010', description: 'Member Entrance Fee', amount: '', side: 'credit' },
  ]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [vList, coa, memRes] = await Promise.all([
        accountingGet('/vouchers', { type: typeFilter }),
        accountingGet('/accounts'),
        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/members`, {
          headers: getAuthHeaders(),
          params: { limit: 250 },
        }),
      ]);
      setVouchers(vList || []);
      setAccounts(coa || []);
      setMembers(memRes.data?.members || []);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load vouchers');
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openNewModal = (preset: 'entrance_fee' | 'expense' | 'receipt' | 'journal') => {
    const defaultEntFee = tenant?.settings?.accounting?.entranceFeeAmount || 0;
    if (preset === 'entrance_fee') {
      setVoucherType('receipt');
      setPayeeOrPayerType('member');
      setChannel('cash');
      setItems([
        {
          accountCode: '4010',
          description: 'Entrance Fee Registration Receipt',
          amount: defaultEntFee > 0 ? String(defaultEntFee) : '',
          side: 'credit',
        },
      ]);
      setNotes('Manual Entrance Fee collection');
    } else if (preset === 'expense') {
      setVoucherType('payment');
      setPayeeOrPayerType('external');
      setMemberId('');
      setChannel('cash');
      setItems([
        { accountCode: '5030', description: 'Entertainment / Refreshments', amount: '', side: 'debit' },
      ]);
      setNotes('');
    } else if (preset === 'journal') {
      setVoucherType('journal');
      setPayeeOrPayerType('external');
      setMemberId('');
      setItems([
        { accountCode: '5040', description: 'Bank Charges', amount: '', side: 'debit' },
        { accountCode: '1020', description: 'Cash at Bank', amount: '', side: 'credit' },
      ]);
      setNotes('');
    } else {
      setVoucherType('receipt');
      setPayeeOrPayerType('external');
      setMemberId('');
      setChannel('bank');
      setItems([{ accountCode: '4080', description: 'Sundry Income', amount: '', side: 'credit' }]);
      setNotes('');
    }
    setPayeeName('');
    setShowModal(true);
  };

  const handleMemberSelect = (id: string) => {
    setMemberId(id);
    const found = members.find((m) => m._id === id);
    if (found) setPayeeName(`${found.firstName} ${found.lastName}`.trim());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items
      .filter((i) => i.accountCode && Number(i.amount) > 0)
      .map((i) => ({
        accountCode: i.accountCode,
        description: i.description,
        amount: Number(i.amount),
        side: voucherType === 'receipt' ? 'credit' : voucherType === 'payment' ? 'debit' : i.side,
      }));

    if (validItems.length === 0) {
      toast.error('Please enter at least one valid line item with a positive amount.');
      return;
    }

    if (voucherType === 'journal') {
      const dr = validItems.filter((i) => i.side === 'debit').reduce((s, i) => s + i.amount, 0);
      const cr = validItems.filter((i) => i.side === 'credit').reduce((s, i) => s + i.amount, 0);
      if (Math.abs(dr - cr) > 0.001) {
        toast.error(`Journal Voucher must balance: DR (₦${dr.toFixed(2)}) ≠ CR (₦${cr.toFixed(2)})`);
        return;
      }
    }

    try {
      setSubmitting(true);
      const res = await accountingPost('/vouchers', {
        voucherType,
        date,
        payeeOrPayerType,
        memberId: payeeOrPayerType === 'member' && memberId ? memberId : null,
        payeeName: payeeName || 'Cooperative Transaction',
        channel,
        items: validItems,
        notes,
        autoPost: true,
      });
      toast.success(`Issued & posted ${res.voucherNumber}`);
      setShowModal(false);
      await loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to issue voucher');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await accountingPost(`/vouchers/${id}/approve`);
      toast.success('Voucher approved & posted to GL');
      await loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Approval failed');
    }
  };

  const handleVoid = async (voucher: any) => {
    if (!window.confirm(`Void ${voucher.voucherNumber} and reverse its General Ledger journal entry?`)) return;
    try {
      await accountingPost(`/vouchers/${voucher._id}/void`, { reason: 'Voided by Admin' });
      toast.success(`${voucher.voucherNumber} voided & reversed`);
      await loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to void voucher');
    }
  };

  const handlePdf = async (voucher: any) => {
    try {
      await downloadAccountingFile(`/vouchers/${voucher._id}/pdf`, `${voucher.voucherNumber}.pdf`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to download PDF');
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-primary-text">
            Official Receipts & Payment Vouchers
          </h1>
          <p className="text-xs text-secondary-text mt-1">
            Sequential source documents powering your Cash Book, Analysis Book, and General Ledger. Collect manual Entrance Fees, record expenses, and issue Payment Vouchers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openNewModal('entrance_fee')}
            className="btn-primary btn-tactile !rounded-xl inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
          >
            <FiPlus className="h-3.5 w-3.5" /> Entrance Fee Receipt
          </button>
          <button
            type="button"
            onClick={() => openNewModal('expense')}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white px-3.5 py-2 text-xs font-semibold"
          >
            <FiPlus className="h-3.5 w-3.5" /> Payment Voucher
          </button>
          <button
            type="button"
            onClick={() => openNewModal('receipt')}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3.5 py-2 text-xs font-semibold text-primary-text"
          >
            <FiFilePlus className="h-3.5 w-3.5" /> Other Receipt
          </button>
          <button
            type="button"
            onClick={() => openNewModal('journal')}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3.5 py-2 text-xs font-semibold text-primary-text"
          >
            Journal Voucher
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(['all', 'receipt', 'payment', 'journal'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`btn-tactile px-4 py-1.5 rounded-xl text-xs font-semibold capitalize border transition-colors ${
              typeFilter === t
                ? 'bg-primary text-white border-primary'
                : 'bg-surface border-[var(--hairline-border)] text-secondary-text hover:text-primary-text'
            }`}
          >
            {t === 'all' ? 'All Documents' : `${t}s`}
          </button>
        ))}
      </div>

      {/* Vouchers Table */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-lighter border-b border-[var(--hairline-border)] text-tertiary-text uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Voucher No.</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Payee / Payer</th>
                <th className="px-4 py-3 font-semibold">Channel</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-border)]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-tertiary-text">
                    Loading vouchers…
                  </td>
                </tr>
              ) : vouchers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-tertiary-text">
                    No receipts or payment vouchers recorded yet.
                  </td>
                </tr>
              ) : (
                vouchers.map((v) => (
                  <tr key={v._id} className="hover:bg-surface-lighter/60">
                    <td className="px-4 py-3 font-mono font-semibold text-primary-text">
                      {v.voucherNumber}
                    </td>
                    <td className="px-4 py-3 text-secondary-text">{formatDateShort(v.date)}</td>
                    <td className="px-4 py-3 capitalize font-medium text-primary-text">
                      {v.voucherType}
                    </td>
                    <td className="px-4 py-3 text-primary-text">
                      <div>{v.payeeName}</div>
                      {v.notes && <div className="text-[11px] text-tertiary-text">{v.notes}</div>}
                    </td>
                    <td className="px-4 py-3 uppercase text-secondary-text">{v.channel}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-primary-text">
                      {formatKobo(v.totalAmountKobo)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                          v.status === 'voided'
                            ? 'bg-red-500/10 text-red-500'
                            : v.status === 'approved' || v.status === 'paid'
                            ? 'bg-emerald-500/10 text-emerald-500'
                            : 'bg-amber-500/10 text-amber-500'
                        }`}
                      >
                        {v.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handlePdf(v)}
                        className="btn-tactile inline-flex items-center gap-1 text-primary hover:underline font-semibold"
                      >
                        <FiDownload className="h-3.5 w-3.5" /> PDF
                      </button>
                      {!v.journalEntryId && v.status !== 'voided' && (
                        <button
                          type="button"
                          onClick={() => handleApprove(v._id)}
                          className="btn-tactile inline-flex items-center gap-1 text-emerald-500 hover:underline font-semibold"
                        >
                          <FiCheck className="h-3.5 w-3.5" /> Post
                        </button>
                      )}
                      {v.status !== 'voided' && (
                        <button
                          type="button"
                          onClick={() => handleVoid(v)}
                          className="btn-tactile inline-flex items-center gap-1 text-red-500 hover:underline font-semibold"
                        >
                          <FiSlash className="h-3.5 w-3.5" /> Void
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Voucher Modal */}
      <AccountingModal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={`New ${voucherType.charAt(0).toUpperCase() + voucherType.slice(1)} Document`}
        subtitle="Posts an immutable double-entry record to the General Ledger."
        maxWidthClass="max-w-2xl"
      >
            <form onSubmit={handleSubmit} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1">Type</label>
                  <select
                    value={voucherType}
                    onChange={(e) => setVoucherType(e.target.value as any)}
                    className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                  >
                    <option value="receipt">Official Receipt (Dr. Cash/Bank)</option>
                    <option value="payment">Payment Voucher (Cr. Cash/Bank)</option>
                    <option value="journal">Journal Voucher (Adjusting)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                  />
                </div>
                {voucherType !== 'journal' && (
                  <div>
                    <label className="block text-xs font-semibold text-secondary-text mb-1">Channel</label>
                    <select
                      value={channel}
                      onChange={(e) => setChannel(e.target.value as any)}
                      className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                    >
                      <option value="cash">Cash at Hand (1010)</option>
                      <option value="bank">Cash at Bank (1020)</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1">Party Type</label>
                  <select
                    value={payeeOrPayerType}
                    onChange={(e) => setPayeeOrPayerType(e.target.value as any)}
                    className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                  >
                    <option value="member">Cooperative Member</option>
                    <option value="external">External Vendor / Party</option>
                    <option value="union">Cooperative Union</option>
                  </select>
                </div>
                {payeeOrPayerType === 'member' ? (
                  <div>
                    <label className="block text-xs font-semibold text-secondary-text mb-1">Select Member</label>
                    <select
                      value={memberId}
                      onChange={(e) => handleMemberSelect(e.target.value)}
                      required
                      className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                    >
                      <option value="">Choose member…</option>
                      {members.map((m) => (
                        <option key={m._id} value={m._id}>
                          {m.firstName} {m.lastName} ({m.memberIdentifier || m.phoneNumber})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-secondary-text mb-1">
                      {voucherType === 'receipt' ? 'Received From' : 'Paid To'}
                    </label>
                    <input
                      type="text"
                      value={payeeName}
                      onChange={(e) => setPayeeName(e.target.value)}
                      required
                      placeholder="e.g. Stationery Supplier / Uyota Union"
                      className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                    />
                  </div>
                )}
              </div>

              {/* Line Items */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-secondary-text">Account Line Items</label>
                  <button
                    type="button"
                    onClick={() =>
                      setItems([
                        ...items,
                        {
                          accountCode: voucherType === 'receipt' ? '4080' : '5100',
                          description: '',
                          amount: '',
                          side: voucherType === 'receipt' ? 'credit' : 'debit',
                        },
                      ])
                    }
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    + Add Line
                  </button>
                </div>

                {items.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <select
                      value={item.accountCode}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx].accountCode = e.target.value;
                        setItems(next);
                      }}
                      className="col-span-5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-2.5 py-2 text-xs text-primary-text"
                    >
                      {accounts.map((a) => (
                        <option key={a._id} value={a.code}>
                          {a.code} — {a.name} (L/F {a.ledgerFolio})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Description"
                      value={item.description}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx].description = e.target.value;
                        setItems(next);
                      }}
                      className="col-span-3 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-2.5 py-2 text-xs text-primary-text"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Amount ₦"
                      value={item.amount}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx].amount = e.target.value;
                        setItems(next);
                      }}
                      required
                      className="col-span-2 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-2.5 py-2 text-xs text-right tabular-nums text-primary-text"
                    />
                    {voucherType === 'journal' ? (
                      <select
                        value={item.side}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx].side = e.target.value as 'debit' | 'credit';
                          setItems(next);
                        }}
                        className="col-span-1 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-1 py-2 text-xs text-primary-text"
                      >
                        <option value="debit">DR</option>
                        <option value="credit">CR</option>
                      </select>
                    ) : (
                      <span className="col-span-1 text-[10px] font-bold text-center text-tertiary-text uppercase">
                        {voucherType === 'receipt' ? 'CR' : 'DR'}
                      </span>
                    )}
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setItems(items.filter((_, i) => i !== idx))}
                        className="col-span-1 text-red-500 flex justify-center"
                      >
                        <FiTrash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-secondary-text mb-1">Notes / Reference</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional memo or teller reference"
                  className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-[var(--hairline-border)]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-tactile px-4 py-2 rounded-xl text-xs font-semibold bg-surface-lighter border border-[var(--hairline-border)] text-secondary-text"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary btn-tactile !rounded-xl px-5 py-2 text-xs font-semibold disabled:opacity-60"
                >
                  {submitting ? 'Posting…' : 'Issue & Post to GL'}
                </button>
              </div>
            </form>
      </AccountingModal>
    </div>
  );
}
