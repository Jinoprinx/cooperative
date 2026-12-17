export type User = {
  _id: string;
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  accountNumber: string;
  memberIdentifier?: string;
  accountBalance: number;
  /** Balance that existed before the passbook system was introduced (legacy balance). */
  prePassbookBalance?: number;
  ledgerBalances?: {
    shareCapital: number;
    thriftSavings: number;
    deposits: number;
    capitalMobilization: number;
  };
  role: 'user' | 'member' | 'admin' | 'super-admin';
  isMainAdmin?: boolean;
  authProvider?: 'local' | 'google';
  profileImage?: string;
  status: 'pending' | 'active' | 'rejected';
  isManual?: boolean;
  mustChangePassword?: boolean;
};

export type Member = {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  accountNumber: string;
  memberIdentifier?: string;
  joinDate: string;
  createdAt?: string;
  accountBalance: number;
  /** Balance that existed before the passbook system was introduced (legacy balance). */
  prePassbookBalance?: number;
  ledgerBalances?: {
    shareCapital: number;
    thriftSavings: number;
    deposits: number;
    capitalMobilization: number;
  };
  phoneNumber: string;
  role?: 'member' | 'admin' | 'super-admin';
  isMainAdmin?: boolean;
  isActive?: boolean;
  officerTitle?: string;
  entranceFeePaid?: boolean;
  entranceFeeReceiptNumber?: string;
  status: 'pending' | 'active' | 'rejected';
  isManual?: boolean;
  mustChangePassword?: boolean;
};

export type Transaction = {
  _id: string;
  memberId?: string;
  user?: {
    _id: string;
    firstName: string;
    lastName: string;
  };
  type: 'deposit' | 'withdrawal' | 'loan_repayment' | 'loan_disbursement' | 'interest_payment' | 'fee' | 'loan';
  amount: number;
  date: string;
  createdAt?: string;
  description?: string;
  purpose?: string;
  status: 'pending' | 'approved' | 'rejected';
  reference?: string;
  balanceAfter?: number;
  balanceBefore?: number;
  receiptUrl?: string;
  remainingAmount?: number;
  rejectionReason?: string;
  platformFee?: number;
  rebateAmount?: number;
};

export type Loan = {
  createdAt: string;
  _id: string;
  memberId: string;
  user?: {
    _id: string;
    firstName: string;
    lastName: string;
    accountNumber?: string;
  };
  amount: number;
  interestRate: number;
  durationMonths: number;
  startDate?: string;
  endDate: string;
  monthlyPayment: number;
  totalInterest: number;
  totalRepayment: number;
  amountPaid: number;
  remainingAmount: number;
  disbursedAmount?: number;
  nextPaymentDate?: string;
  repaymentHistory: { date: string; amount: number; reference?: string }[];
  sureties?: {
    user: string;
    status: 'pending' | 'approved' | 'rejected';
  }[];
  purpose: string;
  paymentDueDay: number;
  approvedBy?: string;
  approvalDate?: string;
  renewedFrom?: string;
  status: 'pending' | 'approved' | 'rejected' | 'active' | 'repaid' | 'completed' | 'defaulted' | 'renewed';
};

export type Stats = {
  totalMembers: number;
  activeMembers: number;
  totalBalance: number;
  totalDeposits: number;
  totalWithdrawals: number;
  activeLoans: number;
  totalLoanAmount: number;
  pendingLoans: number;
  billing?: {
    tier: string;
    rebateReserve: number;
    platformBalance: number;
    platformDues?: number;
    subscriptionStatus: string;
    nextBillingDate?: string;
    memberMonthlyRate?: number;
    memberCount?: number;
    freeThreshold?: number;
  };
};

export type TransactionSummary = {
  totalDeposits: number;
  totalWithdrawals: number;
  lastDepositAmount?: number;
};

export type ActiveLoan = Loan;

export type PaymentPayload = {
  email: string;
  shares: number;
  thrift: number;
  capital: number;
  deposits: number;
  loan: number;
  totalAsset?: number;
};

export type PaymentRecord = {
  _id: string;
  id: string;
  date: string;
  amount: number;
  paymentMethod: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
};