'use client';

import { useState } from 'react';
import axios from 'axios';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import {
  FiAlertCircle,
  FiAward,
  FiDownload,
  FiFileText,
  FiPlus,
  FiPrinter,
  FiX,
} from 'react-icons/fi';
import GeneralReportView from './components/GeneralReportView';
import GranularReportsView from './components/GranularReportsView';
import AgmReportView from './components/AgmReportView';

type ReportCategory = 'general' | 'loans' | 'members' | 'transactions' | 'sureties' | 'agm';

export default function Reports() {
  const shouldReduceMotion = useReducedMotion();
  const [reportCategory, setReportCategory] = useState<ReportCategory>('general');
  const [reportType, setReportType] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // AGM Custom variables
  const [agmExpenses, setAgmExpenses] = useState<string>('0');
  const [reserveFundRate, setReserveFundRate] = useState<string>('15');
  const [educationFundRate, setEducationFundRate] = useState<string>('10');
  const [shareRate, setShareRate] = useState<string>('5');
  const [savingsRate, setSavingsRate] = useState<string>('5');
  const [depositRate, setDepositRate] = useState<string>('6');
  const [capitalMobRate, setCapitalMobRate] = useState<string>('7');
  const [committeeSittingRate, setCommitteeSittingRate] = useState<string>('10');
  const [secretaryHonorariumRate, setSecretaryHonorariumRate] = useState<string>('1');
  const [entertainment, setEntertainment] = useState<string>('0');
  const [stationery, setStationery] = useState<string>('0');
  const [provisionBadDebt, setProvisionBadDebt] = useState<string>('0');
  const [miscExpenses, setMiscExpenses] = useState<string>('0');
  const [customItems, setCustomItems] = useState<{ name: string; amount: string }[]>([]);
  const [showMemberNames, setShowMemberNames] = useState<boolean>(true);

  const [activeTab, setActiveTab] = useState<string>('overview');
  const [rawReportData, setRawReportData] = useState<any | null>(null);

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return String(d.getMonth() + 1).padStart(2, '0');
  });

  const [selectedYear, setSelectedYear] = useState(() => String(new Date().getFullYear()));

  // Granular report filters
  const [loanStatus, setLoanStatus] = useState<string>('all');
  const [interestStyle, setInterestStyle] = useState<string>('all');
  const [memberStatus, setMemberStatus] = useState<string>('all');
  const [isManual, setIsManual] = useState<string>('all');
  const [txType, setTxType] = useState<string>('all');
  const [txStatus, setTxStatus] = useState<string>('all');
  const [exposureThreshold, setExposureThreshold] = useState<number>(500000);

  const months = [
    { value: '01', name: 'January' },
    { value: '02', name: 'February' },
    { value: '03', name: 'March' },
    { value: '04', name: 'April' },
    { value: '05', name: 'May' },
    { value: '06', name: 'June' },
    { value: '07', name: 'July' },
    { value: '08', name: 'August' },
    { value: '09', name: 'September' },
    { value: '10', name: 'October' },
    { value: '11', name: 'November' },
    { value: '12', name: 'December' },
  ];

  const years = Array.from({ length: 16 }, (_, i) => String(2020 + i));

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount || 0);

  const handleGenerateReport = async () => {
    if (reportType === 'monthly' && !selectedMonth) {
      toast.error('Please select a month.');
      return;
    }
    if (reportType === 'yearly' && !selectedYear) {
      toast.error('Please select a year.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      let response;

      if (reportCategory === 'agm') {
        response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/reports/agm`, {
          ...config,
          params: {
            year: selectedYear,
            expenses: parseFloat(agmExpenses) || 0,
            reserveFundRate: parseFloat(reserveFundRate) || 15,
            educationFundRate: parseFloat(educationFundRate) || 10,
            shareRate: parseFloat(shareRate) || 5,
            savingsRate: parseFloat(savingsRate) || 5,
            depositRate: parseFloat(depositRate) || 6,
            capitalMobRate: parseFloat(capitalMobRate) || 7,
            committeeSittingRate: parseFloat(committeeSittingRate) || 10,
            secretaryHonorariumRate: parseFloat(secretaryHonorariumRate) || 1,
            entertainment: parseFloat(entertainment) || 0,
            stationery: parseFloat(stationery) || 0,
            provisionBadDebt: parseFloat(provisionBadDebt) || 0,
            miscExpenses: parseFloat(miscExpenses) || 0,
            customItems: JSON.stringify(
              customItems.filter(i => i.name && parseFloat(i.amount) > 0)
            ),
          },
        });
      } else if (reportCategory === 'general') {
        if (reportType === 'monthly') {
          response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/reports/monthly`, {
            ...config,
            params: { month: selectedMonth, year: selectedYear },
          });
        } else {
          response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/reports/annual`, {
            ...config,
            params: { year: selectedYear },
          });
        }
      } else {
        const params: any = {
          type: reportCategory,
          cycle: reportType,
          year: selectedYear,
          month: reportType === 'monthly' ? selectedMonth : undefined,
        };

        if (reportCategory === 'loans') {
          params.status = loanStatus;
          params.interestStyle = interestStyle;
        } else if (reportCategory === 'members') {
          params.status = memberStatus;
          params.isManual = isManual;
        } else if (reportCategory === 'transactions') {
          params.txType = txType;
          params.status = txStatus;
        } else if (reportCategory === 'sureties') {
          params.exposureThreshold = exposureThreshold;
        }

        response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/reports/granular`, {
          ...config,
          params,
        });
      }

      setRawReportData(response.data);
      setActiveTab(reportCategory === 'sureties' ? 'exposure' : 'overview');
    } catch (err: any) {
      console.error('Error generating report:', err);
      setError(
        err?.response?.data?.message ||
          'Failed to generate report. Please check your credentials or connection.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAGMReport = async (targetYearParam?: string) => {
    const y = targetYearParam || selectedYear;
    setReportCategory('agm');
    setReportType('yearly');
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/reports/agm`, {
        ...config,
        params: {
          year: y,
          expenses: parseFloat(agmExpenses) || 0,
          reserveFundRate: parseFloat(reserveFundRate) || 15,
          educationFundRate: parseFloat(educationFundRate) || 10,
          shareRate: parseFloat(shareRate) || 5,
          savingsRate: parseFloat(savingsRate) || 5,
          depositRate: parseFloat(depositRate) || 6,
          capitalMobRate: parseFloat(capitalMobRate) || 7,
          committeeSittingRate: parseFloat(committeeSittingRate) || 10,
          secretaryHonorariumRate: parseFloat(secretaryHonorariumRate) || 1,
          entertainment: parseFloat(entertainment) || 0,
          stationery: parseFloat(stationery) || 0,
          provisionBadDebt: parseFloat(provisionBadDebt) || 0,
          miscExpenses: parseFloat(miscExpenses) || 0,
          customItems: JSON.stringify(
            customItems.filter(i => i.name && parseFloat(i.amount) > 0)
          ),
        },
      });
      setRawReportData(response.data);
      setActiveTab('overview');
    } catch (err: any) {
      console.error('Error generating AGM report:', err);
      setError(
        err?.response?.data?.message ||
          'Failed to generate AGM Report. Please check your credentials or connection.'
      );
    } finally {
      setLoading(false);
    }
  };

  const downloadCSV = (csvData: string, filename: string) => {
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportCSV = () => {
    if (!rawReportData) return;

    let csvContent = '';
    const headerPrefix = `${reportCategory.toUpperCase()} REPORT | Cycle: ${reportType.toUpperCase()} | Year: ${selectedYear}${
      reportType === 'monthly' ? `, Month: ${selectedMonth}` : ''
    }\n\n`;
    csvContent += headerPrefix;

    if (reportCategory === 'general') {
      if (reportType === 'monthly') {
        csvContent += 'Financial Metrics,Amount (NGN)\n';
        csvContent += `Total Deposits,${rawReportData.transactionSummary?.totalDeposits || 0}\n`;
        csvContent += `Total Withdrawals,${rawReportData.transactionSummary?.totalWithdrawals || 0}\n`;
        csvContent += `Loan Disbursements,${rawReportData.transactionSummary?.totalLoanDisbursements || 0}\n`;
        csvContent += `Loan Repayments,${rawReportData.transactionSummary?.totalLoanRepayments || 0}\n`;
        csvContent += `Net Cash Flow,${rawReportData.transactionSummary?.netCashFlow || 0}\n`;
        csvContent += `Transaction Count,${rawReportData.transactionSummary?.transactionCount || 0}\n`;
        csvContent += `Cooperative Aggregate Balance,${rawReportData.financialSummary?.totalCooperativeBalance || 0}\n`;
        csvContent += `Total Outstanding Loans,${rawReportData.financialSummary?.totalOutstandingLoans || 0}\n\n`;

        csvContent += 'LEDGER ALLOCATION SUMMARY\n';
        csvContent += 'Ledger Category,Amount (NGN)\n';
        csvContent += `Share Capital,${rawReportData.financialSummary?.ledgerSummary?.shareCapital || 0}\n`;
        csvContent += `Thrift Savings,${rawReportData.financialSummary?.ledgerSummary?.thriftSavings || 0}\n`;
        csvContent += `General Deposits,${rawReportData.financialSummary?.ledgerSummary?.deposits || 0}\n`;
        csvContent += `Capital Mobilization,${rawReportData.financialSummary?.ledgerSummary?.capitalMobilization || 0}\n\n`;

        csvContent += 'NEW MEMBERS REGISTERED\n';
        csvContent += 'Name,Email,Phone,Join Date,Status\n';
        rawReportData.memberSummary?.newMembersList?.forEach((m: any) => {
          csvContent += `"${m.firstName} ${m.lastName}","${m.email}","${m.phoneNumber}","${new Date(
            m.joinDate
          ).toLocaleDateString()}",${m.status}\n`;
        });
        downloadCSV(csvContent, `Monthly_Report_${selectedMonth}_${selectedYear}.csv`);
      } else {
        csvContent += 'MONTHLY FINANCIAL BREAKDOWN\n';
        csvContent +=
          'Month,Deposits,Withdrawals,Loan Disbursements,Loan Repayments,Processing Fees,Net Cash Flow,Transaction Count\n';
        rawReportData.monthlyData?.forEach((m: any) => {
          csvContent += `"${m.monthName}",${m.deposits},${m.withdrawals},${m.loanDisbursements},${m.loanRepayments},${m.processingFees},${m.netCashFlow},${m.transactionCount}\n`;
        });
        csvContent += `\nANNUAL TOTALS,${rawReportData.annualTotals?.deposits || 0},${rawReportData.annualTotals?.withdrawals || 0},${rawReportData.annualTotals?.loanDisbursements || 0},${rawReportData.annualTotals?.loanRepayments || 0},${rawReportData.annualTotals?.processingFees || 0},${rawReportData.annualTotals?.netCashFlow || 0},${rawReportData.annualTotals?.transactionCount || 0}\n\n`;

        csvContent += 'LOAN PORTFOLIO HEALTH SUMMARY\n';
        csvContent += `Total Loans Issued,${rawReportData.loanStats?.totalLoansIssued || 0}\n`;
        csvContent += `Total Issued Amount,${rawReportData.loanStats?.totalLoanAmount || 0}\n`;
        csvContent += `Active Loans Count,${rawReportData.loanStats?.activeLoans || 0}\n`;
        csvContent += `Completed Loans Count,${rawReportData.loanStats?.completedLoans || 0}\n`;
        csvContent += `Defaulted Loans Count,${rawReportData.loanStats?.defaultedLoans || 0}\n`;
        csvContent += `Total Interest Earned,${rawReportData.loanStats?.totalInterestEarned || 0}\n\n`;

        csvContent += 'YEARLY LEDGER ALLOCATIONS\n';
        csvContent += 'Ledger Category,Amount (NGN)\n';
        csvContent += `Share Capital,${rawReportData.ledgerSummary?.shareCapital || 0}\n`;
        csvContent += `Thrift Savings,${rawReportData.ledgerSummary?.thriftSavings || 0}\n`;
        csvContent += `General Deposits,${rawReportData.ledgerSummary?.deposits || 0}\n`;
        csvContent += `Capital Mobilization,${rawReportData.ledgerSummary?.capitalMobilization || 0}\n`;

        downloadCSV(csvContent, `Annual_Report_${selectedYear}.csv`);
      }
    } else if (reportCategory === 'loans') {
      csvContent += 'SUMMARY STATS\n';
      csvContent += `Total Applications,${rawReportData.summary?.totalCount || 0}\n`;
      csvContent += `Total Principal Payout,${rawReportData.summary?.totalPrincipal || 0}\n`;
      csvContent += `Total Interest Expected,${rawReportData.summary?.totalInterest || 0}\n`;
      csvContent += `Total Repayment Value,${rawReportData.summary?.totalRepayment || 0}\n`;
      csvContent += `Total Amount Collected,${rawReportData.summary?.amountPaid || 0}\n`;
      csvContent += `Outstanding Remaining Liability,${rawReportData.summary?.remainingAmount || 0}\n`;
      csvContent += `Monetized Processing Fees,${rawReportData.summary?.processingFees || 0}\n\n`;

      csvContent += 'LOANS PORTFOLIO LEDGER\n';
      csvContent +=
        'Borrower,Member ID,Amount,Interest Style,Rate (%),Monthly Installment,Amount Paid,Remaining,Status,Date\n';
      rawReportData.loans?.forEach((l: any) => {
        csvContent += `"${l.user?.firstName} ${l.user?.lastName}","${
          l.user?.memberIdentifier || ''
        }",${l.amount},"${l.interestStyle}",${l.interestRate},${l.monthlyPayment},${
          l.amountPaid
        },${l.remainingAmount},"${l.status}","${new Date(l.createdAt).toLocaleDateString()}"\n`;
      });

      downloadCSV(csvContent, `Loans_Granular_Report_${selectedYear}.csv`);
    } else if (reportCategory === 'members') {
      csvContent += 'SUMMARY BALANCE TOTALS\n';
      csvContent += `New Registrations,${rawReportData.summary?.newMembersJoined || 0}\n`;
      csvContent += `Total Active Registry,${rawReportData.summary?.totalActiveInSystem || 0}\n`;
      csvContent += `Total Pending Registry,${rawReportData.summary?.totalPendingInSystem || 0}\n`;
      csvContent += `Total Share Capital,${rawReportData.summary?.totalShareCapital || 0}\n`;
      csvContent += `Total Thrift Savings,${rawReportData.summary?.totalThriftSavings || 0}\n`;
      csvContent += `Total Liquid Deposits,${rawReportData.summary?.totalDeposits || 0}\n`;
      csvContent += `Total Capital Mobilization,${rawReportData.summary?.totalCapitalMobilization || 0}\n`;
      csvContent += `Total System Asset Balances,${rawReportData.summary?.totalAccountBalance || 0}\n\n`;

      csvContent += 'MEMBERSHIP RECORDS\n';
      csvContent +=
        'Member Identifier,Full Name,Email,Phone,Shares,Thrift,Deposits,Capital Mobilization,Total Balance,Origin,Status,Join Date\n';
      rawReportData.members?.forEach((m: any) => {
        csvContent += `"${m.memberIdentifier || ''}","${m.firstName} ${m.lastName}","${m.email}","${
          m.phoneNumber || ''
        }",${m.ledgerBalances?.shareCapital || 0},${m.ledgerBalances?.thriftSavings || 0},${
          m.ledgerBalances?.deposits || 0
        },${m.ledgerBalances?.capitalMobilization || 0},${m.accountBalance},"${
          m.isManual ? 'Manual' : 'Self Signup'
        }","${m.status}","${new Date(m.joinDate).toLocaleDateString()}"\n`;
      });

      downloadCSV(csvContent, `Members_Granular_Report_${selectedYear}.csv`);
    } else if (reportCategory === 'transactions') {
      csvContent += 'TRANSACTION STATISTICS\n';
      csvContent += `Total Transactions,${rawReportData.summary?.count || 0}\n`;
      csvContent += `Total Volume,${rawReportData.summary?.totalVolume || 0}\n`;
      csvContent += `Share Capital Inflows,${rawReportData.summary?.ledger?.shareCapital || 0}\n`;
      csvContent += `Thrift Inflows,${rawReportData.summary?.ledger?.thriftSavings || 0}\n`;
      csvContent += `Deposits Inflows,${rawReportData.summary?.ledger?.deposits || 0}\n`;
      csvContent += `Capital Mobilization Inflows,${rawReportData.summary?.ledger?.capitalMobilization || 0}\n\n`;

      csvContent += 'TRANSACTION LEDGER ENTRIES\n';
      csvContent +=
        'Date,Borrower/Depositor,Member ID,Reference,Type,Amount,Status,Description,Initiated By,Approved By\n';
      rawReportData.transactions?.forEach((t: any) => {
        csvContent += `"${new Date(t.date).toLocaleDateString()}","${t.user?.firstName} ${
          t.user?.lastName
        }","${t.user?.memberIdentifier || ''}","${t.reference || ''}","${t.type}",${t.amount},"${
          t.status
        }","${t.description || ''}","${
          t.initiatedBy ? `${t.initiatedBy.firstName} ${t.initiatedBy.lastName}` : ''
        }","${t.approvedBy ? `${t.approvedBy.firstName} ${t.approvedBy.lastName}` : ''}"\n`;
      });

      downloadCSV(csvContent, `Transactions_Granular_Report_${selectedYear}.csv`);
    } else if (reportCategory === 'sureties') {
      csvContent += 'COOPERATIVE RISK EXPOSURE\n';
      csvContent += `Guarantors Count,${rawReportData.summary?.totalGuarantorsCount || 0}\n`;
      csvContent += `Guarantors Exceeding Exposure Limit,${rawReportData.summary?.highRiskGuarantorsCount || 0}\n`;
      csvContent += `Combined Guaranteed Exposure Liability,${rawReportData.summary?.totalOutstandingExposureCombined || 0}\n\n`;

      csvContent += 'ACTIVE GUARANTOR LIABILITY RANKINGS\n';
      csvContent +=
        'Guarantor Name,Guaranteed Loans Count,Initial Guaranteed Sum,Outstanding Exposure,Phone,Email\n';
      rawReportData.guarantorExposureList?.forEach((g: any) => {
        csvContent += `"${g.guarantorDetails?.firstName} ${g.guarantorDetails?.lastName}",${g.guaranteedLoansCount},${g.totalInitialGuaranteed},${g.totalOutstandingExposure},"${
          g.guarantorDetails?.phoneNumber || ''
        }","${g.guarantorDetails?.email || ''}"\n`;
      });

      downloadCSV(csvContent, `Surety_Risk_Audit_${selectedYear}.csv`);
    } else if (reportCategory === 'agm') {
      csvContent += 'STATUTORY ANNUAL GENERAL MEETING (AGM) REPORT\n';
      csvContent += `Cooperative Name,"${rawReportData.governance?.cooperativeName || ''}"\n`;
      csvContent += `Fiscal Year,${rawReportData.governance?.fiscalYear || selectedYear}\n`;
      csvContent += `Generated At,"${new Date(rawReportData.generatedAt || Date.now()).toLocaleString()}"\n\n`;

      csvContent += 'MEMBERSHIP DEMOGRAPHICS & GROWTH\n';
      csvContent += `Total Members,${rawReportData.membershipStats?.totalMembers || 0}\n`;
      csvContent += `Active Members,${rawReportData.membershipStats?.activeMembers || 0}\n`;
      csvContent += `Pending Members,${rawReportData.membershipStats?.pendingMembers || 0}\n`;
      csvContent += `New Members Admitted (${selectedYear}),${rawReportData.membershipStats?.newMembersCount || 0}\n`;
      csvContent += `Self-Signup Enrolment,${rawReportData.membershipStats?.selfSignups || 0}\n`;
      csvContent += `Manual Enrolment,${rawReportData.membershipStats?.manualEnrolments || 0}\n\n`;

      csvContent += 'STATEMENT OF FINANCIAL POSITION (BALANCE SHEET)\n';
      csvContent += 'Category,Amount (NGN)\n';
      csvContent += `Liquid Bank/Account Balances,${rawReportData.balanceSheet?.assets?.liquidBalances || 0}\n`;
      csvContent += `Outstanding Loans Receivable,${rawReportData.balanceSheet?.assets?.outstandingLoansReceivable || 0}\n`;
      csvContent += `TOTAL COOPERATIVE ASSETS,${rawReportData.balanceSheet?.assets?.aggregateCooperativeAssets || 0}\n`;
      csvContent += `Share Capital Pool,${rawReportData.balanceSheet?.equityAndLiabilities?.shareCapital || 0}\n`;
      csvContent += `Thrift Savings Pool,${rawReportData.balanceSheet?.equityAndLiabilities?.thriftSavings || 0}\n`;
      csvContent += `General Deposits Pool,${rawReportData.balanceSheet?.equityAndLiabilities?.generalDeposits || 0}\n`;
      csvContent += `Capital Mobilization Pool,${rawReportData.balanceSheet?.equityAndLiabilities?.capitalMobilization || 0}\n`;
      csvContent += `TOTAL MEMBERS EQUITY,${rawReportData.balanceSheet?.equityAndLiabilities?.totalMemberEquity || 0}\n\n`;

      csvContent += 'INCOME & EXPENDITURE STATEMENT\n';
      csvContent += `Loan Interest Earned,${rawReportData.incomeAndExpenditure?.revenue?.loanInterestEarned || 0}\n`;
      csvContent += `Processing Fees Earned,${rawReportData.incomeAndExpenditure?.revenue?.processingFeesEarned || 0}\n`;
      csvContent += `Other Fee Revenue,${rawReportData.incomeAndExpenditure?.revenue?.otherFeeRevenue || 0}\n`;
      csvContent += `Total Annual Deposits,${rawReportData.incomeAndExpenditure?.cashFlow?.totalDeposits || 0}\n`;
      csvContent += `Total Annual Withdrawals,${rawReportData.incomeAndExpenditure?.cashFlow?.totalWithdrawals || 0}\n`;
      csvContent += `Total Loan Disbursements,${rawReportData.incomeAndExpenditure?.cashFlow?.totalLoanDisbursements || 0}\n`;
      csvContent += `Total Loan Repayments,${rawReportData.incomeAndExpenditure?.cashFlow?.totalLoanRepayments || 0}\n`;
      csvContent += `NET OPERATING SURPLUS / CASH FLOW,${rawReportData.incomeAndExpenditure?.cashFlow?.netCashFlow || 0}\n\n`;

      csvContent += 'LOAN PORTFOLIO PERFORMANCE\n';
      csvContent += `Loans Issued Count,${rawReportData.loanPortfolio?.totalLoansIssuedCount || 0}\n`;
      csvContent += `Loans Issued Amount,${rawReportData.loanPortfolio?.totalLoansIssuedAmount || 0}\n`;
      csvContent += `Active Loans Count,${rawReportData.loanPortfolio?.activeLoansCount || 0}\n`;
      csvContent += `Active Loans Amount,${rawReportData.loanPortfolio?.activeLoansAmount || 0}\n`;
      csvContent += `Completed Loans Count,${rawReportData.loanPortfolio?.completedLoansCount || 0}\n`;
      csvContent += `Defaulted Loans Count,${rawReportData.loanPortfolio?.defaultedLoansCount || 0}\n`;
      csvContent += `Delinquency Rate (%),${rawReportData.loanPortfolio?.delinquencyRate || 0}%\n\n`;

      csvContent += 'SURETY & RISK EXPOSURE AUDIT\n';
      csvContent += `Total Guarantors Count,${rawReportData.suretyRisk?.totalGuarantorsCount || 0}\n`;
      csvContent += `Total Guaranteed Exposure,${rawReportData.suretyRisk?.totalGuaranteedLiability || 0}\n`;
      csvContent += `Guarantors Exceeding 500k Exposure,${rawReportData.suretyRisk?.highRiskGuarantorsCount || 0}\n\n`;

      csvContent += 'PROPOSED APPROPRIATION ACCOUNT\n';
      csvContent += 'S/N,Narration,Rate/Basis,Amount (NGN)\n';
      rawReportData.dividendProjection?.appropriationAccount?.lineItems?.forEach(
        (item: any, idx: number) => {
          csvContent += `${idx + 1},"${item.name}","${item.rate} of ${item.basis}",${item.amount}\n`;
        }
      );
      csvContent += `,"General Reserve (Balancing Figure)",,${rawReportData.dividendProjection?.appropriationAccount?.generalReserve || 0}\n`;
      csvContent += `,"TOTAL",,${rawReportData.dividendProjection?.appropriationAccount?.netSurplus || 0}\n\n`;

      csvContent += 'MEMBER DIVIDEND SCHEDULE\n';
      csvContent += `Member Identifier,${
        showMemberNames ? 'Member Name,' : ''
      }Share Capital (NGN),Dividend on Shares (NGN),Thrift Savings (NGN),Interest on Savings (NGN),Deposits (NGN),Interest on Deposits (NGN),Capital Mobilization (NGN),Rebate on Cap. Mob. (NGN),Total Dividend (NGN),Status\n`;
      rawReportData.dividendProjection?.dividendSchedule?.forEach((m: any) => {
        csvContent += `"${m.memberIdentifier || 'N/A'}",${showMemberNames ? `"${m.name}",` : ''}${
          m.shareCapital
        },${m.shareDividend || 0},${m.thriftSavings},${m.savingsInterest || 0},${m.deposits},${
          m.depositInterest || 0
        },${m.capitalMobilization},${m.capitalMobRebate || 0},${m.totalDividend || 0},"${
          m.status
        }"\n`;
      });

      downloadCSV(csvContent, `AGM_Annual_Report_${selectedYear}.csv`);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const isMonthly = reportType === 'monthly';
  const data = rawReportData;
  const ledger = data?.financialSummary?.ledgerSummary ||
    data?.ledgerSummary ||
    data?.summary?.ledger || {
      shareCapital: 0,
      thriftSavings: 0,
      deposits: 0,
      capitalMobilization: 0,
    };
  const totalLedgerBalance =
    ledger.shareCapital + ledger.thriftSavings + ledger.deposits + ledger.capitalMobilization;
  const getLedgerPercent = (val: number) => {
    if (!totalLedgerBalance) return '0%';
    return `${Math.round((val / totalLedgerBalance) * 100)}%`;
  };

  const enterTransition = shouldReduceMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, bounce: 0, duration: 0.3 };

  return (
    <div className="space-y-6 pb-20 text-primary-text print-container">
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          header, nav, aside, button, select, input, label, .no-print, [role="dialog"], .sticky, .fixed {
            display: none !important;
          }
          body, html, main, .print-container, .lg\\:pl-64, .lg\\:pl-80 {
            background: white !important;
            color: black !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            left: 0 !important;
            top: 0 !important;
            position: relative !important;
          }
          .lg\\:pl-64, .lg\\:pl-80 {
            padding-left: 0 !important;
          }
          .surface-card, .card-premium, .card {
            border: 1px solid #e2e8f0 !important;
            box-shadow: none !important;
            background: transparent !important;
            color: black !important;
            break-inside: avoid !important;
          }
          .text-emerald-500, .text-emerald-400, .text-emerald-600 {
            color: #059669 !important;
          }
          .text-red-500, .text-red-400 {
            color: #dc2626 !important;
          }
          .text-primary, .text-primary-text {
            color: black !important;
          }
          table {
            border-collapse: collapse !important;
            width: 100% !important;
            break-inside: auto !important;
          }
          tr {
            break-inside: avoid !important;
            break-after: auto !important;
          }
          thead {
            display: table-header-group !important;
          }
        }
      `,
        }}
      />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-primary-text">
            Financial Reports
          </h1>
          <p className="text-sm text-secondary-text mt-1">
            Generate statutory AGM packets, monthly financial summaries, and granular cooperative
            audits.
          </p>
        </div>
      </div>

      {/* Statutory AGM Report Generator Banner */}
      <div className="surface-card !border-emerald-500/25 p-5 sm:p-6 no-print">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-emerald-500/25">
                Statutory AGM Feature
              </span>
              <span className="text-tertiary-text text-xs font-medium">
                ICA & Statutory Compliance
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-primary-text">
              Annual General Meeting (AGM) Packet
            </h2>
            <p className="text-xs sm:text-sm text-secondary-text leading-relaxed">
              Compile your society&apos;s complete statutory AGM report from live member records,
              including governance, balance sheet, P&amp;L, loan health, surety exposure, and
              dividend schedules.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-end gap-3 w-full lg:w-auto shrink-0">
            <div className="space-y-1 min-w-[120px]">
              <label className="block text-xs font-semibold text-secondary-text">Fiscal Year</label>
              <select
                value={selectedYear}
                onChange={e => setSelectedYear(e.target.value)}
                className="input-apple !py-2.5 text-sm font-semibold tabular-nums"
              >
                {years.map(y => (
                  <option key={y} value={y}>
                    FY {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1 min-w-[140px]">
              <label className="block text-xs font-semibold text-secondary-text">
                Expenses (₦)
              </label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 50000"
                value={agmExpenses}
                onChange={e => setAgmExpenses(e.target.value)}
                className="input-apple !py-2.5 text-sm font-medium tabular-nums"
              />
            </div>

            <button
              type="button"
              onClick={() => handleGenerateAGMReport()}
              disabled={loading}
              className="btn-tactile inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 h-[42px]"
            >
              <FiAward className="h-4 w-4 shrink-0" />
              <span>
                {loading && reportCategory === 'agm' ? 'Generating…' : 'Generate AGM Report'}
              </span>
            </button>
          </div>
        </div>

        {/* Collapsible Appropriation Configuration */}
        <details className="mt-4 pt-4 border-t border-[var(--hairline-border)]">
          <summary className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 cursor-pointer hover:underline select-none">
            Configure Appropriation Rates &amp; Expenses
          </summary>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 tabular-nums">
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-secondary-text">
                Reserve Fund (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={reserveFundRate}
                onChange={e => setReserveFundRate(e.target.value)}
                className="input-apple !py-2 text-xs font-semibold"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-secondary-text">
                Education Fund (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={educationFundRate}
                onChange={e => setEducationFundRate(e.target.value)}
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
                onChange={e => setShareRate(e.target.value)}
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
                onChange={e => setSavingsRate(e.target.value)}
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
                onChange={e => setDepositRate(e.target.value)}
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
                onChange={e => setCapitalMobRate(e.target.value)}
                className="input-apple !py-2 text-xs font-semibold"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-secondary-text">
                Committee Sitting (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={committeeSittingRate}
                onChange={e => setCommitteeSittingRate(e.target.value)}
                className="input-apple !py-2 text-xs font-semibold"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-secondary-text">
                Sec. Honorarium (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={secretaryHonorariumRate}
                onChange={e => setSecretaryHonorariumRate(e.target.value)}
                className="input-apple !py-2 text-xs font-semibold"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-secondary-text">
                Entertainment (₦)
              </label>
              <input
                type="number"
                min="0"
                value={entertainment}
                onChange={e => setEntertainment(e.target.value)}
                className="input-apple !py-2 text-xs font-semibold"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-secondary-text">
                Stationery (₦)
              </label>
              <input
                type="number"
                min="0"
                value={stationery}
                onChange={e => setStationery(e.target.value)}
                className="input-apple !py-2 text-xs font-semibold"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-secondary-text">
                Prov. Bad Debt (₦)
              </label>
              <input
                type="number"
                min="0"
                value={provisionBadDebt}
                onChange={e => setProvisionBadDebt(e.target.value)}
                className="input-apple !py-2 text-xs font-semibold"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-secondary-text">
                Misc. Expenses (₦)
              </label>
              <input
                type="number"
                min="0"
                value={miscExpenses}
                onChange={e => setMiscExpenses(e.target.value)}
                className="input-apple !py-2 text-xs font-semibold"
              />
            </div>
          </div>

          {/* Custom Line Items */}
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-secondary-text">Custom Line Items</span>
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
                  onChange={e => {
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
                  onChange={e => {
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

          <div className="mt-4 flex items-center gap-2.5">
            <button
              type="button"
              role="switch"
              aria-checked={showMemberNames}
              aria-label="Show member names in dividend schedule"
              onClick={() => setShowMemberNames(!showMemberNames)}
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                showMemberNames ? 'bg-emerald-500' : 'bg-border'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                  showMemberNames ? 'translate-x-4' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="text-xs font-medium text-secondary-text">
              Show member names in dividend schedule
            </span>
          </div>
        </details>
      </div>

      {/* Report Configuration Card */}
      <div className="surface-card p-5 sm:p-6 space-y-5 no-print">
        <h2 className="text-base font-semibold text-primary-text">Report Configuration</h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-secondary-text">
              Report Category
            </label>
            <select
              value={reportCategory}
              onChange={e => {
                setReportCategory(e.target.value as ReportCategory);
                setRawReportData(null);
              }}
              className="input-apple text-sm font-medium"
            >
              <option value="agm">Statutory AGM Report (Annual Packet)</option>
              <option value="general">General Financial Summary</option>
              <option value="loans">Granular Loans Portfolio</option>
              <option value="members">Granular Members Registry</option>
              <option value="transactions">Ledger Transactions Audit</option>
              <option value="sureties">Surety &amp; Liability Exposure</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-secondary-text">Report Cycle</label>
            <select
              value={reportType}
              onChange={e => {
                setReportType(e.target.value as 'monthly' | 'yearly');
                setRawReportData(null);
              }}
              className="input-apple text-sm font-medium"
            >
              <option value="monthly">Monthly Cycle</option>
              <option value="yearly">Annual Cycle</option>
            </select>
          </div>

          {reportType === 'monthly' ? (
            <>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">Month</label>
                <select
                  value={selectedMonth}
                  onChange={e => setSelectedMonth(e.target.value)}
                  className="input-apple text-sm font-medium"
                >
                  {months.map(m => (
                    <option key={m.value} value={m.value}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">Year</label>
                <select
                  value={selectedYear}
                  onChange={e => setSelectedYear(e.target.value)}
                  className="input-apple text-sm font-medium tabular-nums"
                >
                  {years.map(y => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold text-secondary-text">Year</label>
              <select
                value={selectedYear}
                onChange={e => setSelectedYear(e.target.value)}
                className="input-apple text-sm font-medium tabular-nums"
              >
                {years.map(y => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Dynamic Advanced Filters */}
        {reportCategory !== 'general' && (
          <div className="grid gap-4 sm:grid-cols-3 border-t border-[var(--hairline-border)] pt-5 items-end">
            {reportCategory === 'loans' && (
              <>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Loan Status
                  </label>
                  <select
                    value={loanStatus}
                    onChange={e => setLoanStatus(e.target.value)}
                    className="input-apple text-sm"
                  >
                    <option value="all">All Loan Statuses</option>
                    <option value="pending">Pending Approval</option>
                    <option value="approved">Approved</option>
                    <option value="active">Active (Disbursed)</option>
                    <option value="completed">Completed / Repaid</option>
                    <option value="defaulted">Defaulted (Bad Debt)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Interest Style
                  </label>
                  <select
                    value={interestStyle}
                    onChange={e => setInterestStyle(e.target.value)}
                    className="input-apple text-sm"
                  >
                    <option value="all">All Interest Styles</option>
                    <option value="upfront">Upfront Interest</option>
                    <option value="deferred">Deferred Interest</option>
                  </select>
                </div>
              </>
            )}

            {reportCategory === 'members' && (
              <>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Membership Status
                  </label>
                  <select
                    value={memberStatus}
                    onChange={e => setMemberStatus(e.target.value)}
                    className="input-apple text-sm"
                  >
                    <option value="all">All Member Statuses</option>
                    <option value="active">Active Members</option>
                    <option value="pending">Pending Approval</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Enrolment Type
                  </label>
                  <select
                    value={isManual}
                    onChange={e => setIsManual(e.target.value)}
                    className="input-apple text-sm"
                  >
                    <option value="all">All Formats</option>
                    <option value="manual">Manual Enrolment</option>
                    <option value="auto">Self Signup / Portal</option>
                  </select>
                </div>
              </>
            )}

            {reportCategory === 'transactions' && (
              <>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Transaction Type
                  </label>
                  <select
                    value={txType}
                    onChange={e => setTxType(e.target.value)}
                    className="input-apple text-sm"
                  >
                    <option value="all">All Types</option>
                    <option value="deposit">Deposit (Savings)</option>
                    <option value="withdrawal">Withdrawal</option>
                    <option value="loan_disbursement">Loan Disbursement</option>
                    <option value="loan_repayment">Loan Repayment</option>
                    <option value="interest_payment">Interest Payment</option>
                    <option value="fee">Processing / Portal Fee</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Payment Status
                  </label>
                  <select
                    value={txStatus}
                    onChange={e => setTxStatus(e.target.value)}
                    className="input-apple text-sm"
                  >
                    <option value="all">All Statuses</option>
                    <option value="completed">Completed / Confirmed</option>
                    <option value="pending">Pending Approval</option>
                  </select>
                </div>
              </>
            )}

            {reportCategory === 'sureties' && (
              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-semibold text-secondary-text">
                  Guarantor Liability Exposure Threshold (₦)
                </label>
                <input
                  type="number"
                  step="50000"
                  value={exposureThreshold}
                  onChange={e => setExposureThreshold(Number(e.target.value))}
                  className="input-apple text-sm tabular-nums"
                  placeholder="Identify guarantors exceeding this sum"
                />
                <p className="text-[11px] text-tertiary-text">
                  Highlights members backing active loans above this threshold.
                </p>
              </div>
            )}

            {reportCategory === 'agm' && (
              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-semibold text-secondary-text">
                  Operating Expenses (₦)
                </label>
                <input
                  type="number"
                  min="0"
                  value={agmExpenses}
                  onChange={e => setAgmExpenses(e.target.value)}
                  className="input-apple text-sm tabular-nums"
                  placeholder="e.g. 50000"
                />
                <p className="text-[11px] text-tertiary-text">
                  Adjust appropriation rates in the AGM banner above if needed.
                </p>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleGenerateReport}
                disabled={loading}
                className="w-full btn-primary btn-tactile !rounded-xl py-2.5 text-xs font-semibold disabled:opacity-50"
              >
                {loading ? 'Generating…' : 'Generate Report'}
              </button>
            </div>
          </div>
        )}

        {reportCategory === 'general' && (
          <div className="flex justify-end pt-3 border-t border-[var(--hairline-border)]">
            <button
              type="button"
              onClick={handleGenerateReport}
              disabled={loading}
              className="btn-primary btn-tactile !rounded-xl px-6 py-2.5 text-xs font-semibold disabled:opacity-50"
            >
              {loading ? 'Generating…' : 'Generate General Summary'}
            </button>
          </div>
        )}
      </div>

      {/* Error Alert */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="bg-red-500/10 border border-red-500/25 text-red-500 p-4 rounded-2xl flex items-start gap-3 no-print"
          >
            <FiAlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold">Unable to Generate Report</h4>
              <p className="text-xs opacity-90 mt-0.5">{error}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading Spinner */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-20 text-center no-print">
          <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mb-3" />
          <p className="text-xs font-medium text-tertiary-text">Loading report data…</p>
        </div>
      )}

      {/* Generated Report Output */}
      <AnimatePresence mode="wait">
        {data && !loading && (
          <motion.div
            key={`${reportCategory}-${reportType}`}
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={enterTransition}
            className="space-y-6 print-container"
          >
            {/* Print Headers */}
            <div className="hidden print:block border-b border-border pb-6 mb-8">
              <h1 className="text-3xl font-bold uppercase tracking-tight text-black">
                Cooperative Financial Report ({reportCategory.toUpperCase()})
              </h1>
              <p className="text-sm text-gray-500 mt-2">
                Generated on {new Date().toLocaleString()} | Period:{' '}
                {isMonthly ? `${selectedMonth}/${selectedYear}` : `Year ${selectedYear}`}
              </p>
            </div>

            {/* Action Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline-border)] pb-4 no-print">
              <div className="text-sm font-semibold text-primary-text capitalize">
                Report Result: <span className="text-primary">{reportCategory}</span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="btn-tactile inline-flex items-center justify-center gap-2 bg-surface hover:bg-surface-lighter border border-[var(--hairline-border)] text-primary-text px-4 py-2 rounded-xl text-xs font-semibold transition-colors"
                >
                  <FiPrinter className="text-primary h-4 w-4" /> Print Report
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="btn-primary btn-tactile !rounded-xl inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold"
                >
                  <FiDownload className="h-4 w-4" /> Export CSV
                </button>
              </div>
            </div>

            {reportCategory === 'general' && (
              <GeneralReportView
                data={data}
                isMonthly={isMonthly}
                selectedMonth={selectedMonth}
                selectedYear={selectedYear}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                formatCurrency={formatCurrency}
                ledger={ledger}
                totalLedgerBalance={totalLedgerBalance}
                getLedgerPercent={getLedgerPercent}
              />
            )}

            {(reportCategory === 'loans' ||
              reportCategory === 'members' ||
              reportCategory === 'transactions' ||
              reportCategory === 'sureties') && (
              <GranularReportsView
                reportCategory={reportCategory}
                data={data}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                exposureThreshold={exposureThreshold}
                formatCurrency={formatCurrency}
              />
            )}

            {reportCategory === 'agm' && (
              <AgmReportView
                data={data}
                selectedYear={selectedYear}
                showMemberNames={showMemberNames}
                setShowMemberNames={setShowMemberNames}
                formatCurrency={formatCurrency}
                onPrint={handlePrint}
                onExportCSV={handleExportCSV}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Empty State */}
      {!data && !loading && (
        <div className="surface-card py-16 px-6 text-center flex flex-col items-center justify-center border-dashed">
          <div className="w-12 h-12 rounded-2xl bg-surface-lighter border border-[var(--hairline-border)] flex items-center justify-center mb-3 text-tertiary-text">
            <FiFileText className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-primary-text">No report generated yet</h3>
          <p className="text-xs sm:text-sm text-secondary-text max-w-sm mt-1">
            Select a report category and period above to compile a financial report.
          </p>
        </div>
      )}
    </div>
  );
}
