'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import {
  FiAlertCircle,
  FiAward,
  FiDownload,
  FiPlus,
  FiRefreshCw,
  FiX,
} from 'react-icons/fi';
import AgmReportView from './AgmReportView';
import { useAuth } from '@/app/context/AuthContext';
import {
  accountingGet,
  accountingPost,
  accountingPut,
  downloadAccountingFile,
} from '@/app/lib/accountingApi';

export default function AgmStudioPage() {
  const { isMainAdmin } = useAuth();
  const [selectedYear, setSelectedYear] = useState(() => String(new Date().getFullYear()));
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Statutory appropriation & AGM configuration
  const [agmExpenses, setAgmExpenses] = useState<string>('0');
  const [reserveFundRate, setReserveFundRate] = useState<string>('25');
  const [educationFundRate, setEducationFundRate] = useState<string>('10');
  const [shareRate, setShareRate] = useState<string>('5');
  const [savingsRate, setSavingsRate] = useState<string>('5');
  const [depositRate, setDepositRate] = useState<string>('6');
  const [capitalMobRate, setCapitalMobRate] = useState<string>('7');
  const [committeeSittingRate, setCommitteeSittingRate] = useState<string>('10');
  const [secretaryHonorariumRate, setSecretaryHonorariumRate] = useState<string>('1');
  const [auditSupervisionFee, setAuditSupervisionFee] = useState<string>('0');
  const [entertainment, setEntertainment] = useState<string>('0');
  const [stationery, setStationery] = useState<string>('0');
  const [provisionBadDebt, setProvisionBadDebt] = useState<string>('0');
  const [miscExpenses, setMiscExpenses] = useState<string>('0');
  const [customItems, setCustomItems] = useState<{ name: string; amount: string }[]>([]);
  const [showMemberNames, setShowMemberNames] = useState<boolean>(true);

  // AGM Packet metadata & executive reports
  const [agmNumber, setAgmNumber] = useState<string>('1');
  const [meetingDate, setMeetingDate] = useState<string>('');
  const [venue, setVenue] = useState<string>('');
  const [presidentReport, setPresidentReport] = useState<string>('');
  const [secretaryReport, setSecretaryReport] = useState<string>('');
  const [treasurerReport, setTreasurerReport] = useState<string>('');
  const [supervisoryReport, setSupervisoryReport] = useState<string>('');
  const [auditNote, setAuditNote] = useState<string>('');

  const [savingDraft, setSavingDraft] = useState<boolean>(false);
  const [postingDividends, setPostingDividends] = useState<boolean>(false);
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'xlsx' | null>(null);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => String(currentYear - 5 + i));

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(amount || 0);

  const buildQueryParams = useCallback(
    () => ({
      agmExpenses: parseFloat(agmExpenses) || 0,
      reserveFundRate: parseFloat(reserveFundRate) || 25,
      educationFundRate: parseFloat(educationFundRate) || 10,
      shareRate: parseFloat(shareRate) || 5,
      savingsRate: parseFloat(savingsRate) || 5,
      depositRate: parseFloat(depositRate) || 6,
      capitalMobRate: parseFloat(capitalMobRate) || 7,
      committeeSittingRate: parseFloat(committeeSittingRate) || 10,
      secretaryHonorariumRate: parseFloat(secretaryHonorariumRate) || 1,
      auditSupervisionFee: parseFloat(auditSupervisionFee) || 0,
      entertainment: parseFloat(entertainment) || 0,
      stationery: parseFloat(stationery) || 0,
      provisionBadDebt: parseFloat(provisionBadDebt) || 0,
      miscExpenses: parseFloat(miscExpenses) || 0,
      customItems: JSON.stringify(customItems.filter((i) => i.name && parseFloat(i.amount) > 0)),
    }),
    [
      agmExpenses,
      reserveFundRate,
      educationFundRate,
      shareRate,
      savingsRate,
      depositRate,
      capitalMobRate,
      committeeSittingRate,
      secretaryHonorariumRate,
      auditSupervisionFee,
      entertainment,
      stationery,
      provisionBadDebt,
      miscExpenses,
      customItems,
    ]
  );

  const hydrateFromPacket = (agmData: any) => {
    const pack = agmData?.agmPack;
    if (!pack) return;
    if (agmData.agmNumber) setAgmNumber(String(agmData.agmNumber));
    if (pack.meetingDate) setMeetingDate(String(pack.meetingDate).slice(0, 10));
    if (pack.venue) setVenue(pack.venue);
    if (pack.narratives) {
      setPresidentReport(pack.narratives.presidentReport || '');
      setSecretaryReport(pack.narratives.secretaryReport || '');
      setTreasurerReport(pack.narratives.treasurerReport || '');
      setSupervisoryReport(pack.narratives.supervisoryReport || '');
      setAuditNote(pack.narratives.auditNote || '');
    }
  };

  const loadAgmPacket = useCallback(
    async (overrideParams?: Record<string, any>) => {
      try {
        setLoading(true);
        setError(null);
        const packet = await accountingGet(`/agm/${selectedYear}`, overrideParams);
        setData(packet);
        hydrateFromPacket(packet);
      } catch (err: any) {
        console.error('AGM Studio load error:', err);
        setError(err?.response?.data?.message || 'Failed to generate AGM Packet. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    [selectedYear]
  );

  useEffect(() => {
    loadAgmPacket();
  }, [loadAgmPacket]);

  const handleSaveAgmDraft = async () => {
    try {
      setSavingDraft(true);
      await accountingPut(`/agm/${selectedYear}`, {
        agmNumber: parseInt(agmNumber, 10) || 1,
        meetingDate: meetingDate || null,
        venue,
        narratives: {
          presidentReport,
          secretaryReport,
          treasurerReport,
          supervisoryReport,
          auditNote,
        },
        appropriationConfig: {
          reserveFundRate: parseFloat(reserveFundRate) || 25,
          educationFundRate: parseFloat(educationFundRate) || 10,
          shareRate: parseFloat(shareRate) || 5,
          savingsRate: parseFloat(savingsRate) || 5,
          depositRate: parseFloat(depositRate) || 6,
          capitalMobRate: parseFloat(capitalMobRate) || 7,
          committeeSittingRate: parseFloat(committeeSittingRate) || 10,
          secretaryHonorariumRate: parseFloat(secretaryHonorariumRate) || 1,
          auditSupervisionFee: parseFloat(auditSupervisionFee) || 0,
          entertainment: parseFloat(entertainment) || 0,
          stationery: parseFloat(stationery) || 0,
          provisionBadDebt: parseFloat(provisionBadDebt) || 0,
          miscExpenses: parseFloat(miscExpenses) || 0,
          customItems: customItems.filter((i) => i.name && parseFloat(i.amount) > 0),
        },
      });
      toast.success(`Saved FY ${selectedYear} AGM narratives & appropriation draft`);
      await loadAgmPacket(buildQueryParams());
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save AGM draft');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleDownloadAgmFile = async (format: 'pdf' | 'xlsx') => {
    try {
      setExportingFormat(format);
      await downloadAccountingFile(
        `/agm/${selectedYear}/export`,
        `AGM-Booklet-FY${selectedYear}.${format}`,
        { format, ...buildQueryParams() }
      );
      toast.success(`One-Click AGM Booklet (${format.toUpperCase()}) downloaded`);
    } catch (err: any) {
      toast.error(err.message || 'AGM export failed');
    } finally {
      setExportingFormat(null);
    }
  };

  const handlePostAgmDividends = async () => {
    if (
      !window.confirm(
        `Post FY ${selectedYear} AGM Dividends & Close Fiscal Year? This credits member Personal Ledgers and locks FY ${selectedYear} permanently.`
      )
    ) {
      return;
    }
    try {
      setPostingDividends(true);
      await accountingPost(`/agm/${selectedYear}/post-dividends`);
      toast.success(`FY ${selectedYear} dividends posted & fiscal year closed!`);
      await loadAgmPacket(buildQueryParams());
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to post AGM dividends');
    } finally {
      setPostingDividends(false);
    }
  };

  const handleExportCSV = () => {
    if (!data) return;
    let csvContent = `AGM ANNUAL REPORT | Fiscal Year: ${selectedYear}\n\n`;
    csvContent += 'PROPOSED APPROPRIATION ACCOUNT\n';
    csvContent += 'S/N,Narration,Rate/Basis,Amount (NGN)\n';
    data.dividendProjection?.appropriationAccount?.lineItems?.forEach((item: any, idx: number) => {
      csvContent += `${idx + 1},"${item.name}","${item.rate} of ${item.basis}",${item.amount}\n`;
    });
    csvContent += `,"General Reserve (Balancing Figure)",,${data.dividendProjection?.appropriationAccount?.generalReserve || 0}\n`;
    csvContent += `,"TOTAL",,${data.dividendProjection?.appropriationAccount?.netSurplus || 0}\n\n`;

    csvContent += 'MEMBER DIVIDEND SCHEDULE\n';
    csvContent += `Member Identifier,${
      showMemberNames ? 'Member Name,' : ''
    }Share Capital (NGN),Dividend on Shares (NGN),Thrift Savings (NGN),Interest on Savings (NGN),Deposits (NGN),Interest on Deposits (NGN),Capital Mobilization (NGN),Rebate on Cap. Mob. (NGN),Total Dividend (NGN),Status\n`;
    data.dividendProjection?.dividendSchedule?.forEach((m: any) => {
      csvContent += `"${m.memberIdentifier || 'N/A'}",${showMemberNames ? `"${m.name}",` : ''}${
        m.shareCapital
      },${m.shareDividend || 0},${m.thriftSavings},${m.savingsInterest || 0},${m.deposits},${
        m.depositInterest || 0
      },${m.capitalMobilization},${m.capitalMobRebate || 0},${m.totalDividend || 0},"${m.status}"\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `AGM_Dividend_Schedule_FY${selectedYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Studio Control Header */}
      <div className="surface-card p-6 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 mb-2">
              <FiAward className="h-3.5 w-3.5" /> GL-Backed Annual General Meeting Studio
            </div>
            <h1 className="font-display text-2xl font-bold text-primary-text tracking-tight">
              AGM Studio &amp; Statutory Booklet
            </h1>
            <p className="text-xs text-secondary-text mt-1">
              Review the Uriri-Oghene format Trial Balance, Income &amp; Expenditure Account, Balance Sheet, Appropriation Account, and Member Dividend Schedule for any fiscal year.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              aria-label="Fiscal Year"
              className="rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3.5 py-2.5 text-sm font-semibold text-primary-text tabular-nums"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  FY {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => loadAgmPacket(buildQueryParams())}
              disabled={loading}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] px-3.5 py-2.5 text-xs font-semibold text-primary-text hover:border-primary/40 disabled:opacity-60"
            >
              <FiRefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Recalculate
            </button>
            <button
              type="button"
              onClick={() => handleDownloadAgmFile('pdf')}
              disabled={exportingFormat !== null}
              className="btn-primary btn-tactile !rounded-xl inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold disabled:opacity-60"
            >
              <FiDownload className="h-3.5 w-3.5" />
              {exportingFormat === 'pdf' ? 'Exporting PDF…' : 'One-Click AGM PDF'}
            </button>
            <button
              type="button"
              onClick={() => handleDownloadAgmFile('xlsx')}
              disabled={exportingFormat !== null}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-60"
            >
              <FiDownload className="h-3.5 w-3.5" />
              {exportingFormat === 'xlsx' ? 'Exporting…' : 'AGM Excel'}
            </button>
          </div>
        </div>

        {/* Statutory Appropriation & Narratives Drawer */}
        <details className="mt-5 pt-5 border-t border-[var(--hairline-border)]">
          <summary className="cursor-pointer select-none text-xs font-semibold text-primary flex items-center justify-between">
            <span>Configure Statutory Appropriation Rates, AGM Metadata &amp; Executive Reports</span>
            <span className="text-[11px] font-normal text-tertiary-text">Click to expand / collapse</span>
          </summary>

          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 tabular-nums">
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-secondary-text">AGM Expenses (₦)</label>
                <input
                  type="number"
                  min="0"
                  value={agmExpenses}
                  onChange={(e) => setAgmExpenses(e.target.value)}
                  className="input-apple !py-2 text-xs font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-secondary-text">Reserve Fund (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={reserveFundRate}
                  onChange={(e) => setReserveFundRate(e.target.value)}
                  className="input-apple !py-2 text-xs font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-secondary-text">Education Fund (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={educationFundRate}
                  onChange={(e) => setEducationFundRate(e.target.value)}
                  className="input-apple !py-2 text-xs font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  Share Dividend (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={shareRate}
                  onChange={(e) => setShareRate(e.target.value)}
                  className="input-apple !py-2 text-xs font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  Savings Interest (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={savingsRate}
                  onChange={(e) => setSavingsRate(e.target.value)}
                  className="input-apple !py-2 text-xs font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  Deposit Interest (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={depositRate}
                  onChange={(e) => setDepositRate(e.target.value)}
                  className="input-apple !py-2 text-xs font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  Cap. Mob. Rebate (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={capitalMobRate}
                  onChange={(e) => setCapitalMobRate(e.target.value)}
                  className="input-apple !py-2 text-xs font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-secondary-text">Committee Sitting (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={committeeSittingRate}
                  onChange={(e) => setCommitteeSittingRate(e.target.value)}
                  className="input-apple !py-2 text-xs font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-secondary-text">Sec. Honorarium (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={secretaryHonorariumRate}
                  onChange={(e) => setSecretaryHonorariumRate(e.target.value)}
                  className="input-apple !py-2 text-xs font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-secondary-text">Entertainment (₦)</label>
                <input
                  type="number"
                  min="0"
                  value={entertainment}
                  onChange={(e) => setEntertainment(e.target.value)}
                  className="input-apple !py-2 text-xs font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-secondary-text">Stationery (₦)</label>
                <input
                  type="number"
                  min="0"
                  value={stationery}
                  onChange={(e) => setStationery(e.target.value)}
                  className="input-apple !py-2 text-xs font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-secondary-text">Prov. Bad Debt (₦)</label>
                <input
                  type="number"
                  min="0"
                  value={provisionBadDebt}
                  onChange={(e) => setProvisionBadDebt(e.target.value)}
                  className="input-apple !py-2 text-xs font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-secondary-text">Misc. Expenses (₦)</label>
                <input
                  type="number"
                  min="0"
                  value={miscExpenses}
                  onChange={(e) => setMiscExpenses(e.target.value)}
                  className="input-apple !py-2 text-xs font-semibold"
                />
              </div>
            </div>

            {/* Custom Line Items */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-secondary-text">Custom Appropriation Line Items</span>
                <button
                  type="button"
                  onClick={() => setCustomItems([...customItems, { name: '', amount: '0' }])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  <FiPlus className="h-3.5 w-3.5" /> Add Item
                </button>
              </div>
              {customItems.map((item, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <input
                    type="text"
                    placeholder="Item name"
                    value={item.name}
                    onChange={(e) => {
                      const updated = [...customItems];
                      updated[idx].name = e.target.value;
                      setCustomItems(updated);
                    }}
                    className="input-apple !py-2 text-xs flex-1"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="₦ Amount"
                    value={item.amount}
                    onChange={(e) => {
                      const updated = [...customItems];
                      updated[idx].amount = e.target.value;
                      setCustomItems(updated);
                    }}
                    className="input-apple !py-2 text-xs w-32 tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setCustomItems(customItems.filter((_, i) => i !== idx))}
                    aria-label="Remove item"
                    className="w-8 h-8 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition-colors"
                  >
                    <FiX className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Metadata & Narratives */}
            <div className="pt-4 border-t border-[var(--hairline-border)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-primary-text">
                  AGM Booklet Metadata &amp; Executive Committee Reports
                </span>
                <button
                  type="button"
                  onClick={handleSaveAgmDraft}
                  disabled={savingDraft}
                  className="btn-primary btn-tactile !rounded-xl px-4 py-1.5 text-xs font-semibold disabled:opacity-50"
                >
                  {savingDraft ? 'Saving Draft…' : 'Save AGM Draft'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-secondary-text mb-1">AGM Edition #</label>
                  <input
                    type="number"
                    min="1"
                    value={agmNumber}
                    onChange={(e) => setAgmNumber(e.target.value)}
                    className="input-apple !py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-secondary-text mb-1">Meeting Date</label>
                  <input
                    type="date"
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="input-apple !py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-secondary-text mb-1">Venue</label>
                  <input
                    type="text"
                    placeholder="Cooperative Hall"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    className="input-apple !py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-secondary-text mb-1">
                    Audit &amp; Supervision Fee (₦)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={auditSupervisionFee}
                    onChange={(e) => setAuditSupervisionFee(e.target.value)}
                    className="input-apple !py-2 text-xs tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <textarea
                  rows={2}
                  placeholder="President's Report (optional)"
                  value={presidentReport}
                  onChange={(e) => setPresidentReport(e.target.value)}
                  className="input-apple !py-2 text-xs"
                />
                <textarea
                  rows={2}
                  placeholder="Secretary's Report (optional)"
                  value={secretaryReport}
                  onChange={(e) => setSecretaryReport(e.target.value)}
                  className="input-apple !py-2 text-xs"
                />
                <textarea
                  rows={2}
                  placeholder="Treasurer's Financial Report (optional)"
                  value={treasurerReport}
                  onChange={(e) => setTreasurerReport(e.target.value)}
                  className="input-apple !py-2 text-xs"
                />
                <textarea
                  rows={2}
                  placeholder="Supervisory / Audit Note (optional)"
                  value={supervisoryReport}
                  onChange={(e) => setSupervisoryReport(e.target.value)}
                  className="input-apple !py-2 text-xs"
                />
              </div>
            </div>
          </div>
        </details>
      </div>

      {/* Loading / Error / AGM Report View */}
      {loading && !data ? (
        <div className="surface-card py-16 text-center">
          <div className="w-7 h-7 border-2 border-primary/25 border-t-primary rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-secondary-text">Compiling FY {selectedYear} AGM Booklet…</p>
        </div>
      ) : error ? (
        <div className="surface-card p-6 border-red-500/25 bg-red-500/5 flex items-center gap-3">
          <FiAlertCircle className="h-5 w-5 text-red-500 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-red-500">{error}</p>
          </div>
        </div>
      ) : data ? (
        <AgmReportView
          data={data}
          selectedYear={selectedYear}
          showMemberNames={showMemberNames}
          setShowMemberNames={setShowMemberNames}
          formatCurrency={formatCurrency}
          onPrint={() => window.print()}
          onExportCSV={handleExportCSV}
          onDownloadPdf={() => handleDownloadAgmFile('pdf')}
          onDownloadXlsx={() => handleDownloadAgmFile('xlsx')}
          exportingFormat={exportingFormat}
          onPostDividends={handlePostAgmDividends}
          postingDividends={postingDividends}
          isMainAdmin={isMainAdmin}
        />
      ) : null}
    </div>
  );
}
