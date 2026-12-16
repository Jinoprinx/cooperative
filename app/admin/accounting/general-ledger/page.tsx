'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import {
  FiCheckCircle,
  FiAlertTriangle,
  FiDownload,
  FiPlus,
  FiTrash2,
} from 'react-icons/fi';
import AccountingModal from '@/app/components/AccountingModal';
import { useAuth } from '@/app/context/AuthContext';
import {
  accountingGet,
  accountingPost,
  downloadAccountingFile,
  formatDateShort,
  formatKobo,
} from '@/app/lib/accountingApi';

type TabId = 'trial-balance' | 'general-ledger' | 'coa' | 'audit-logs';

export default function GeneralLedgerPage() {
  const { isMainAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>('trial-balance');
  const [fiscalYear, setFiscalYear] = useState(() => String(new Date().getFullYear()));
  const [accounts, setAccounts] = useState<any[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [trialBalance, setTrialBalance] = useState<any>(null);
  const [glData, setGlData] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Add custom account modal
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [newAcc, setNewAcc] = useState({
    code: '',
    name: '',
    category: 'asset',
    subCategory: 'fixed_asset',
    normalBalance: 'debit',
    description: '',
  });

  // Opening trial balance modal
  const [showOpeningModal, setShowOpeningModal] = useState(false);
  const [openingDate, setOpeningDate] = useState(() => `${new Date().getFullYear()}-01-01`);
  const [openingLines, setOpeningLines] = useState<{ accountCode: string; debit: string; credit: string }[]>([
    { accountCode: '1020', debit: '', credit: '' },
    { accountCode: '3010', debit: '', credit: '' },
  ]);

  const years = Array.from({ length: 10 }, (_, i) => String(new Date().getFullYear() - 5 + i));

  const loadTab = useCallback(async () => {
    try {
      setLoading(true);
      const coa = await accountingGet('/accounts');
      setAccounts(coa || []);
      const defaultAccId = selectedAccountId || coa?.[0]?._id || '';
      if (!selectedAccountId && defaultAccId) setSelectedAccountId(defaultAccId);

      if (activeTab === 'trial-balance') {
        const tb = await accountingGet('/books/trial-balance', { fiscalYear });
        setTrialBalance(tb);
      } else if (activeTab === 'general-ledger' && defaultAccId) {
        const gl = await accountingGet('/books/general-ledger', { accountId: defaultAccId });
        setGlData(gl);
      } else if (activeTab === 'audit-logs') {
        const logs = await accountingGet('/audit-logs', { limit: 150 });
        setAuditLogs(logs || []);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load ledger data');
    } finally {
      setLoading(false);
    }
  }, [activeTab, fiscalYear, selectedAccountId]);

  useEffect(() => {
    loadTab();
  }, [loadTab]);

  const handleExportTrialBalance = async (format: 'pdf' | 'xlsx') => {
    try {
      await downloadAccountingFile(
        '/books/trial-balance',
        `trial-balance-FY${fiscalYear}.${format}`,
        { fiscalYear, format }
      );
      toast.success(`Trial Balance (${format.toUpperCase()}) downloaded`);
    } catch (err: any) {
      toast.error(err.message || 'Export failed');
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await accountingPost('/accounts', newAcc);
      toast.success(`Added account ${newAcc.code} — ${newAcc.name}`);
      setShowAddAccount(false);
      setNewAcc({ code: '', name: '', category: 'asset', subCategory: 'fixed_asset', normalBalance: 'debit', description: '' });
      await loadTab();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add account');
    }
  };

  const handlePostOpening = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = openingLines
      .filter((l) => l.accountCode && (Number(l.debit) > 0 || Number(l.credit) > 0))
      .map((l) => ({
        accountCode: l.accountCode,
        debit: Number(l.debit || 0),
        credit: Number(l.credit || 0),
      }));
    const dr = lines.reduce((s, l) => s + l.debit, 0);
    const cr = lines.reduce((s, l) => s + l.credit, 0);
    if (Math.abs(dr - cr) > 0.001 || dr <= 0) {
      toast.error(`Opening Trial Balance must balance: DR (₦${dr.toFixed(2)}) ≠ CR (₦${cr.toFixed(2)})`);
      return;
    }
    try {
      await accountingPost('/opening-balances', {
        date: openingDate,
        particular: `Opening Trial Balance (${openingDate})`,
        lines,
      });
      toast.success('Opening Trial Balance posted to General Ledger');
      setShowOpeningModal(false);
      await loadTab();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to post opening balances');
    }
  };

  const selectedLedger = glData?.ledgers?.[0];

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-primary-text">
            Book 8: General Ledger & Trial Balance
          </h1>
          <p className="text-xs text-secondary-text mt-1">
            Immutable Chart of Accounts (L/F), double-entry General Ledger heads/subheads, Uriri-Oghene Trial Balance, and Audit Trail.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['trial-balance', 'general-ledger', 'coa', 'audit-logs'] as TabId[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`btn-tactile px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                activeTab === tab
                  ? 'bg-primary text-white border-primary'
                  : 'bg-surface-lighter border-[var(--hairline-border)] text-secondary-text hover:text-primary-text'
              }`}
            >
              {tab === 'trial-balance'
                ? 'Trial Balance'
                : tab === 'general-ledger'
                ? 'General Ledger'
                : tab === 'coa'
                ? 'Chart of Accounts'
                : 'Audit Trail'}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: TRIAL BALANCE */}
      {activeTab === 'trial-balance' && (
        <div className="space-y-4">
          <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <select
                value={fiscalYear}
                onChange={(e) => setFiscalYear(e.target.value)}
                className="rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-xs font-semibold text-primary-text"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    FY {y}
                  </option>
                ))}
              </select>
              {trialBalance && (
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border ${
                    trialBalance.isBalanced
                      ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                      : 'bg-red-500/10 text-red-500 border-red-500/20'
                  }`}
                >
                  {trialBalance.isBalanced ? <FiCheckCircle className="h-3.5 w-3.5" /> : <FiAlertTriangle className="h-3.5 w-3.5" />}
                  {trialBalance.isBalanced ? 'DR = CR (0.00 discrepancy)' : `Discrepancy: ${formatKobo(trialBalance.discrepancyKobo)}`}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleExportTrialBalance('pdf')}
                className="btn-primary btn-tactile !rounded-xl inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
              >
                <FiDownload className="h-3.5 w-3.5" /> PDF
              </button>
              <button
                type="button"
                onClick={() => handleExportTrialBalance('xlsx')}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 text-xs font-semibold"
              >
                <FiDownload className="h-3.5 w-3.5" /> Excel
              </button>
            </div>
          </div>

          <div className="surface-card overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-surface-lighter border-b border-[var(--hairline-border)] text-tertiary-text uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-center">L/F</th>
                  <th className="px-4 py-3 text-left">Account Head / Subhead</th>
                  <th className="px-4 py-3 text-right">DR (₦)</th>
                  <th className="px-4 py-3 text-right">CR (₦)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                <tr className="bg-surface-lighter/80 font-bold text-primary-text">
                  <td colSpan={5} className="px-4 py-2 uppercase tracking-wider text-[11px]">
                    Income and Expenditure
                  </td>
                </tr>
                {(trialBalance?.incomeAndExpenditure || []).map((r: any) => (
                  <tr key={r.code} className="hover:bg-surface-lighter/50">
                    <td className="px-4 py-2.5 font-mono text-tertiary-text">{r.code}</td>
                    <td className="px-4 py-2.5 text-center font-mono text-tertiary-text">{r.ledgerFolio}</td>
                    <td className="px-4 py-2.5 font-medium text-primary-text">{r.name}</td>
                    <td className="px-4 py-2.5 text-right">{r.debitKobo > 0 ? formatKobo(r.debitKobo, false) : ''}</td>
                    <td className="px-4 py-2.5 text-right">{r.creditKobo > 0 ? formatKobo(r.creditKobo, false) : ''}</td>
                  </tr>
                ))}

                <tr className="bg-surface-lighter/80 font-bold text-primary-text">
                  <td colSpan={5} className="px-4 py-2 uppercase tracking-wider text-[11px]">
                    Statement of Financial Position
                  </td>
                </tr>
                {(trialBalance?.statementOfFinancialPosition || []).map((r: any) => (
                  <tr key={r.code} className="hover:bg-surface-lighter/50">
                    <td className="px-4 py-2.5 font-mono text-tertiary-text">{r.code}</td>
                    <td className="px-4 py-2.5 text-center font-mono text-tertiary-text">{r.ledgerFolio}</td>
                    <td className="px-4 py-2.5 font-medium text-primary-text">{r.name}</td>
                    <td className="px-4 py-2.5 text-right">{r.debitKobo > 0 ? formatKobo(r.debitKobo, false) : ''}</td>
                    <td className="px-4 py-2.5 text-right">{r.creditKobo > 0 ? formatKobo(r.creditKobo, false) : ''}</td>
                  </tr>
                ))}

                {!loading &&
                  (trialBalance?.incomeAndExpenditure || []).length === 0 &&
                  (trialBalance?.statementOfFinancialPosition || []).length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-tertiary-text">
                        No posted General Ledger entries yet for FY {fiscalYear}.
                      </td>
                    </tr>
                  )}
              </tbody>
              <tfoot className="bg-emerald-500/10 border-t-2 border-emerald-500/30 font-bold tabular-nums text-primary-text">
                <tr>
                  <td colSpan={3} className="px-4 py-3">
                    TOTAL
                  </td>
                  <td className="px-4 py-3 text-right">{formatKobo(trialBalance?.totalDebitKobo || 0)}</td>
                  <td className="px-4 py-3 text-right">{formatKobo(trialBalance?.totalCreditKobo || 0)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: GENERAL LEDGER */}
      {activeTab === 'general-ledger' && (
        <div className="space-y-4">
          <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
            <select
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3.5 py-2 text-xs font-semibold text-primary-text min-w-[280px]"
            >
              {accounts.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.code} — {a.name} (L/F {a.ledgerFolio})
                </option>
              ))}
            </select>
            {selectedLedger && (
              <div className="text-xs font-semibold tabular-nums text-primary-text">
                Closing Balance:{' '}
                <span className="text-primary">{formatKobo(selectedLedger.closingBalanceKobo)}</span>
              </div>
            )}
          </div>

          <div className="surface-card overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-surface-lighter border-b border-[var(--hairline-border)] text-tertiary-text uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Ref / JE</th>
                  <th className="px-4 py-3 text-left">Particulars</th>
                  <th className="px-4 py-3 text-right">DR (₦)</th>
                  <th className="px-4 py-3 text-right">CR (₦)</th>
                  <th className="px-4 py-3 text-right">Balance (₦)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                {(selectedLedger?.rows || []).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-tertiary-text">
                      No entries posted to this account yet.
                    </td>
                  </tr>
                ) : (
                  selectedLedger.rows.map((r: any, i: number) => (
                    <tr key={i} className="hover:bg-surface-lighter/50">
                      <td className="px-4 py-2.5 text-secondary-text whitespace-nowrap">{formatDateShort(r.date)}</td>
                      <td className="px-4 py-2.5 font-mono text-tertiary-text">{r.refNo}</td>
                      <td className="px-4 py-2.5 text-primary-text">{r.particular}</td>
                      <td className="px-4 py-2.5 text-right">{r.debitKobo > 0 ? formatKobo(r.debitKobo, false) : '—'}</td>
                      <td className="px-4 py-2.5 text-right">{r.creditKobo > 0 ? formatKobo(r.creditKobo, false) : '—'}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-primary-text">{formatKobo(r.balanceKobo)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CHART OF ACCOUNTS */}
      {activeTab === 'coa' && (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-end gap-2.5">
            {isMainAdmin && (
              <button
                type="button"
                onClick={() => setShowOpeningModal(true)}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white px-4 py-2 text-xs font-semibold"
              >
                <FiPlus className="h-3.5 w-3.5" /> Post Opening Trial Balance
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAddAccount(true)}
              className="btn-primary btn-tactile !rounded-xl inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
            >
              <FiPlus className="h-3.5 w-3.5" /> Add Custom Account
            </button>
          </div>

          <div className="surface-card overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-surface-lighter border-b border-[var(--hairline-border)] text-tertiary-text uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-center">L/F</th>
                  <th className="px-4 py-3 text-left">Account Name</th>
                  <th className="px-4 py-3 text-left">Category</th>
                  <th className="px-4 py-3 text-left">Normal Bal</th>
                  <th className="px-4 py-3 text-left">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline-border)]">
                {accounts.map((a) => (
                  <tr key={a._id} className="hover:bg-surface-lighter/50">
                    <td className="px-4 py-2.5 font-mono font-semibold text-primary-text">{a.code}</td>
                    <td className="px-4 py-2.5 text-center font-mono text-tertiary-text">{a.ledgerFolio}</td>
                    <td className="px-4 py-2.5 font-medium text-primary-text">{a.name}</td>
                    <td className="px-4 py-2.5 capitalize text-secondary-text">{a.category}</td>
                    <td className="px-4 py-2.5 capitalize text-secondary-text">{a.normalBalance}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          a.isSystem ? 'bg-blue-500/10 text-blue-500' : 'bg-purple-500/10 text-purple-500'
                        }`}
                      >
                        {a.isSystem ? 'System' : 'Custom'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT TRAIL */}
      {activeTab === 'audit-logs' && (
        <div className="surface-card overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-surface-lighter border-b border-[var(--hairline-border)] text-tertiary-text uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Timestamp</th>
                <th className="px-4 py-3 text-left">Action</th>
                <th className="px-4 py-3 text-left">Officer / User</th>
                <th className="px-4 py-3 text-left">Target</th>
                <th className="px-4 py-3 text-left">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-border)]">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-tertiary-text">
                    No audit events logged yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-surface-lighter/50">
                    <td className="px-4 py-2.5 text-secondary-text whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-primary-text">{log.action}</td>
                    <td className="px-4 py-2.5 text-primary-text">
                      {log.userId ? `${log.userId.firstName} ${log.userId.lastName}` : 'System'}
                    </td>
                    <td className="px-4 py-2.5 text-secondary-text">{log.targetModel || '—'}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-tertiary-text max-w-md truncate">
                      {log.details ? JSON.stringify(log.details) : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Custom Account Modal */}
      <AccountingModal
        open={showAddAccount}
        onClose={() => setShowAddAccount(false)}
        title="Add Custom GL Account"
        subtitle="Automatically receives the next sequential Ledger Folio (L/F)."
        maxWidthClass="max-w-md"
      >
            <form onSubmit={handleCreateAccount} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-secondary-text mb-1">Account Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 1510"
                  value={newAcc.code}
                  onChange={(e) => setNewAcc({ ...newAcc, code: e.target.value })}
                  className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-secondary-text mb-1">Account Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Land at Ovwor"
                  value={newAcc.name}
                  onChange={(e) => setNewAcc({ ...newAcc, name: e.target.value })}
                  className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1">Category</label>
                  <select
                    value={newAcc.category}
                    onChange={(e) => {
                      const cat = e.target.value;
                      setNewAcc({
                        ...newAcc,
                        category: cat,
                        normalBalance: cat === 'asset' || cat === 'expense' ? 'debit' : 'credit',
                        subCategory:
                          cat === 'asset'
                            ? 'fixed_asset'
                            : cat === 'liability'
                            ? 'payable'
                            : cat === 'equity'
                            ? 'statutory_reserve'
                            : cat === 'income'
                            ? 'operating_income'
                            : 'operating_expense',
                      });
                    }}
                    className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                  >
                    <option value="asset">Asset</option>
                    <option value="liability">Liability</option>
                    <option value="equity">Equity / Reserve</option>
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1">Normal Balance</label>
                  <select
                    value={newAcc.normalBalance}
                    onChange={(e) => setNewAcc({ ...newAcc, normalBalance: e.target.value })}
                    className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                  >
                    <option value="debit">Debit</option>
                    <option value="credit">Credit</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setShowAddAccount(false)} className="btn-tactile px-4 py-2 rounded-xl text-xs font-semibold bg-surface-lighter">
                  Cancel
                </button>
                <button type="submit" className="btn-primary btn-tactile !rounded-xl px-4 py-2 text-xs font-semibold">
                  Create Account
                </button>
              </div>
            </form>
      </AccountingModal>

      {/* Opening Trial Balance Modal */}
      <AccountingModal
        open={showOpeningModal}
        onClose={() => setShowOpeningModal(false)}
        title="Post Opening Trial Balance"
        subtitle="Total Debits must equal Total Credits to the exact kobo."
        maxWidthClass="max-w-2xl"
      >
            <form onSubmit={handlePostOpening} className="space-y-4 text-xs">
              <div className="flex items-center justify-between gap-3">
                <input
                  type="date"
                  value={openingDate}
                  onChange={(e) => setOpeningDate(e.target.value)}
                  className="rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                />
                <button
                  type="button"
                  onClick={() => setOpeningLines([...openingLines, { accountCode: '1010', debit: '', credit: '' }])}
                  className="text-primary font-semibold hover:underline"
                >
                  + Add Row
                </button>
              </div>

              {openingLines.map((line, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-center">
                  <select
                    value={line.accountCode}
                    onChange={(e) => {
                      const next = [...openingLines];
                      next[i].accountCode = e.target.value;
                      setOpeningLines(next);
                    }}
                    className="col-span-6 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-2.5 py-2 text-primary-text"
                  >
                    {accounts.map((a) => (
                      <option key={a._id} value={a.code}>
                        {a.code} — {a.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="DR ₦"
                    value={line.debit}
                    onChange={(e) => {
                      const next = [...openingLines];
                      next[i].debit = e.target.value;
                      if (Number(e.target.value) > 0) next[i].credit = '';
                      setOpeningLines(next);
                    }}
                    className="col-span-2 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-2 py-2 text-right tabular-nums text-primary-text"
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder="CR ₦"
                    value={line.credit}
                    onChange={(e) => {
                      const next = [...openingLines];
                      next[i].credit = e.target.value;
                      if (Number(e.target.value) > 0) next[i].debit = '';
                      setOpeningLines(next);
                    }}
                    className="col-span-3 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-2 py-2 text-right tabular-nums text-primary-text"
                  />
                  {openingLines.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setOpeningLines(openingLines.filter((_, idx) => idx !== i))}
                      className="col-span-1 text-red-500 flex justify-center"
                    >
                      <FiTrash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--hairline-border)]">
                <button type="button" onClick={() => setShowOpeningModal(false)} className="btn-tactile px-4 py-2 rounded-xl bg-surface-lighter">
                  Cancel
                </button>
                <button type="submit" className="btn-primary btn-tactile !rounded-xl px-5 py-2 font-semibold">
                  Post Opening Balance
                </button>
              </div>
            </form>
      </AccountingModal>
    </div>
  );
}
