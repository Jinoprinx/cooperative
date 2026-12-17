'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import {
  FiCheckCircle,
  FiDownload,
  FiPlus,
  FiEdit3,
} from 'react-icons/fi';
import AccountingModal from '@/app/components/AccountingModal';
import {
  accountingGet,
  accountingPost,
  downloadAccountingFile,
  formatDateShort,
  formatKobo,
} from '@/app/lib/accountingApi';

export default function MinutesBookPage() {
  const [minutesList, setMinutesList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    meetingType: 'general',
    title: '',
    meetingDate: new Date().toISOString().slice(0, 10),
    venue: 'Society Secretariat',
    financeStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
    financeEnd: new Date().toISOString().slice(0, 10),
    agendaText: 'Opening Prayer\nReading of Previous Minutes\nFINANCE Report\nGeneral Business',
    proceedings: '',
  });

  const loadMinutes = useCallback(async () => {
    try {
      setLoading(true);
      const data = await accountingGet('/minutes');
      setMinutesList(data || []);
      if (data?.length > 0 && !selected) {
        setSelected(data[0]);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load Minutes Book');
    } finally {
      setLoading(false);
    }
  }, [selected]);

  useEffect(() => {
    loadMinutes();
  }, [loadMinutes]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const created = await accountingPost('/minutes', {
        meetingType: form.meetingType,
        title: form.title,
        meetingDate: form.meetingDate,
        venue: form.venue,
        agendaItems: form.agendaText.split('\n').map((s) => s.trim()).filter(Boolean),
        proceedings: form.proceedings,
        financePeriod: {
          startDate: form.financeStart,
          endDate: `${form.financeEnd}T23:59:59`,
        },
      });
      toast.success(`Recorded ${created.meetingNumber} with Cash Book FINANCE summary`);
      setShowCreate(false);
      setSelected(created);
      await loadMinutes();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to record minutes');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirm = async (id: string) => {
    try {
      const updated = await accountingPost(`/minutes/${id}/confirm`);
      setSelected(updated);
      toast.success('Minutes confirmed and FINANCE snapshot locked');
      await loadMinutes();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to confirm minutes');
    }
  };

  const handleSign = async (id: string, role: 'secretary' | 'president') => {
    try {
      const updated = await accountingPost(`/minutes/${id}/sign`, { role });
      setSelected(updated);
      toast.success(`Signed as ${role}`);
      await loadMinutes();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to sign minutes');
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-primary-text">
            Book 6: Cooperative Minutes Book
          </h1>
          <p className="text-xs text-secondary-text mt-1">
            General, Executive, and AGM meeting proceedings with auto-generated, Cash-Book-reconciled FINANCE tables and officer sign-offs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="btn-primary btn-tactile !rounded-xl inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold"
        >
          <FiPlus className="h-4 w-4" /> Record Meeting Minutes
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left List */}
        <div className="surface-card p-4 space-y-2.5 h-fit">
          <h2 className="text-xs font-bold uppercase tracking-wider text-tertiary-text px-2">
            Recorded Meetings
          </h2>
          {loading ? (
            <p className="text-xs text-tertiary-text p-3">Loading…</p>
          ) : minutesList.length === 0 ? (
            <p className="text-xs text-tertiary-text p-3">No minutes recorded yet.</p>
          ) : (
            minutesList.map((m) => (
              <button
                key={m._id}
                type="button"
                onClick={() => setSelected(m)}
                className={`btn-tactile w-full text-left p-3.5 rounded-xl border transition-colors ${
                  selected?._id === m._id
                    ? 'bg-primary/10 border-primary/40'
                    : 'bg-surface-lighter border-[var(--hairline-border)] hover:border-primary/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-primary">{m.meetingNumber}</span>
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-surface border border-[var(--hairline-border)] text-secondary-text">
                    {m.status}
                  </span>
                </div>
                <p className="text-sm font-semibold text-primary-text mt-1 truncate">{m.title}</p>
                <p className="text-[11px] text-tertiary-text mt-0.5">
                  {formatDateShort(m.meetingDate)} · {m.meetingType.toUpperCase()}
                </p>
              </button>
            ))
          )}
        </div>

        {/* Right Detail & FINANCE Summary */}
        <div className="lg:col-span-2">
          {!selected ? (
            <div className="surface-card p-10 text-center text-xs text-tertiary-text">
              Select a meeting or click &ldquo;Record Meeting Minutes&rdquo; to begin.
            </div>
          ) : (
            <div className="surface-card p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[var(--hairline-border)] pb-4">
                <div>
                  <span className="font-mono text-xs font-bold text-primary">{selected.meetingNumber}</span>
                  <h2 className="font-display text-xl font-bold text-primary-text mt-0.5">{selected.title}</h2>
                  <p className="text-xs text-secondary-text mt-1">
                    {formatDateShort(selected.meetingDate)} · {selected.venue || 'Secretariat'} ·{' '}
                    <span className="uppercase">{selected.meetingType}</span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => downloadAccountingFile(`/minutes/${selected._id}/pdf`, `${selected.meetingNumber}.pdf`)}
                    className="btn-primary btn-tactile !rounded-xl inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
                  >
                    <FiDownload className="h-3.5 w-3.5" /> PDF
                  </button>
                  {selected.status === 'draft' && (
                    <button
                      type="button"
                      onClick={() => handleConfirm(selected._id)}
                      className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white px-3.5 py-2 text-xs font-semibold"
                    >
                      <FiCheckCircle className="h-3.5 w-3.5" /> Lock Finance
                    </button>
                  )}
                  {!selected.secretarySignOff?.signedAt && (
                    <button
                      type="button"
                      onClick={() => handleSign(selected._id, 'secretary')}
                      className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-xs font-semibold text-primary-text"
                    >
                      <FiEdit3 className="h-3.5 w-3.5" /> Sign (Secretary)
                    </button>
                  )}
                  {!selected.presidentSignOff?.signedAt && (
                    <button
                      type="button"
                      onClick={() => handleSign(selected._id, 'president')}
                      className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 text-xs font-semibold"
                    >
                      <FiEdit3 className="h-3.5 w-3.5" /> Sign (President)
                    </button>
                  )}
                </div>
              </div>

              {/* Proceedings */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-tertiary-text mb-2">
                  Proceedings
                </h3>
                <p className="text-sm text-primary-text whitespace-pre-line leading-relaxed bg-surface-lighter p-4 rounded-xl border border-[var(--hairline-border)]">
                  {selected.proceedings || 'No proceedings recorded.'}
                </p>
              </div>

              {/* Mandatory FINANCE Section */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    FINANCE (Reconciled with Cash Book)
                  </h3>
                  <span className="text-xs font-semibold tabular-nums text-secondary-text">
                    Opening Cash/Bank: {formatKobo(selected.financeSnapshot?.openingCashBankKobo || 0)}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-[var(--hairline-border)] rounded-xl overflow-hidden">
                    <div className="bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      Income / Receipts
                    </div>
                    <div className="divide-y divide-[var(--hairline-border)] text-xs tabular-nums">
                      {(selected.financeSnapshot?.incomeLines || []).map((l: any, i: number) => (
                        <div key={i} className="flex justify-between px-3 py-2">
                          <span className="text-primary-text">{l.label}</span>
                          <span className="font-medium">{formatKobo(l.amountKobo)}</span>
                        </div>
                      ))}
                      <div className="flex justify-between px-3 py-2.5 bg-surface-lighter font-bold text-primary-text">
                        <span>Total (incl. Opening Bal.)</span>
                        <span>{formatKobo(selected.financeSnapshot?.totalIncomeKobo || 0)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="border border-[var(--hairline-border)] rounded-xl overflow-hidden">
                    <div className="bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-600 dark:text-amber-400">
                      Expenditure & Closing Balance
                    </div>
                    <div className="divide-y divide-[var(--hairline-border)] text-xs tabular-nums">
                      {(selected.financeSnapshot?.expenditureLines || []).map((l: any, i: number) => (
                        <div key={i} className="flex justify-between px-3 py-2">
                          <span className="text-primary-text">{l.label}</span>
                          <span className="font-medium">{formatKobo(l.amountKobo)}</span>
                        </div>
                      ))}
                      <div className="flex justify-between px-3 py-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <span>Closing Cash Balance</span>
                        <span>{formatKobo(selected.financeSnapshot?.closingCashBankKobo || 0)}</span>
                      </div>
                      <div className="flex justify-between px-3 py-2.5 bg-surface-lighter font-bold text-primary-text">
                        <span>Total Balanced</span>
                        <span>
                          {formatKobo(
                            (selected.financeSnapshot?.totalExpenditureKobo || 0) +
                              (selected.financeSnapshot?.closingCashBankKobo || 0)
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Officer Signatures */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--hairline-border)] text-xs">
                <div className="p-3 rounded-xl bg-surface-lighter border border-[var(--hairline-border)]">
                  <span className="text-tertiary-text">Secretary Sign-Off</span>
                  <p className="font-semibold text-primary-text mt-0.5">
                    {selected.secretarySignOff?.signedAt
                      ? `${selected.secretarySignOff.name} (${formatDateShort(selected.secretarySignOff.signedAt)})`
                      : 'Pending signature'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-surface-lighter border border-[var(--hairline-border)]">
                  <span className="text-tertiary-text">President Sign-Off</span>
                  <p className="font-semibold text-primary-text mt-0.5">
                    {selected.presidentSignOff?.signedAt
                      ? `${selected.presidentSignOff.name} (${formatDateShort(selected.presidentSignOff.signedAt)})`
                      : 'Pending signature'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Minutes Modal */}
      <AccountingModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Record Cooperative Minutes"
        subtitle="Automatically computes and attaches a Cash-Book-reconciled FINANCE summary."
        maxWidthClass="max-w-2xl"
      >
            <form onSubmit={handleCreate} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1">Meeting Type</label>
                  <select
                    value={form.meetingType}
                    onChange={(e) => setForm({ ...form, meetingType: e.target.value })}
                    className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                  >
                    <option value="general">General Meeting</option>
                    <option value="executive">Executive Committee</option>
                    <option value="committee">Committee Meeting</option>
                    <option value="agm">Annual General Meeting (AGM)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1">Meeting Date</label>
                  <input
                    type="date"
                    value={form.meetingDate}
                    onChange={(e) => setForm({ ...form, meetingDate: e.target.value })}
                    required
                    className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1">Venue</label>
                  <input
                    type="text"
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-secondary-text mb-1">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. October 2026 Monthly General Meeting"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1">FINANCE Period Start</label>
                  <input
                    type="date"
                    value={form.financeStart}
                    onChange={(e) => setForm({ ...form, financeStart: e.target.value })}
                    className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1">FINANCE Period End</label>
                  <input
                    type="date"
                    value={form.financeEnd}
                    onChange={(e) => setForm({ ...form, financeEnd: e.target.value })}
                    className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-secondary-text mb-1">Proceedings</label>
                <textarea
                  rows={5}
                  required
                  placeholder="Record attendance, reading of minutes, loan approvals, and resolutions..."
                  value={form.proceedings}
                  onChange={(e) => setForm({ ...form, proceedings: e.target.value })}
                  className="w-full rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3 py-2 text-primary-text"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--hairline-border)]">
                <button type="button" onClick={() => setShowCreate(false)} className="btn-tactile px-4 py-2 rounded-xl text-xs bg-surface-lighter">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary btn-tactile !rounded-xl px-5 py-2 text-xs font-semibold">
                  {saving ? 'Saving…' : 'Save Minutes & Compute FINANCE'}
                </button>
              </div>
            </form>
      </AccountingModal>
    </div>
  );
}
