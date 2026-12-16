
import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { Transaction, ActiveLoan, TransactionSummary } from '@/app/types';
import {
  isJwtExpired,
  isInactivityExceeded,
  isAuthExpiredError,
  clearSessionStorage,
} from '@/app/lib/session';

export function useDashboardData() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activeLoan, setActiveLoan] = useState<ActiveLoan | null>(null);
  const [summary, setSummary] = useState<TransactionSummary>({
    totalDeposits: 0,
    totalWithdrawals: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const fetchData = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.replace('/auth/login');
        return;
      }
      if (isInactivityExceeded() || isJwtExpired(token)) {
        const reason = isInactivityExceeded() ? 'inactivity' : 'session_expired';
        clearSessionStorage();
        router.replace(`/auth/login?reason=${reason}`);
        return;
      }

      const [loansResponse, transactionsResponse] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/loans/active`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${process.env.NEXT_PUBLIC_API_URL}/transactions/history`, {
          headers: { Authorization: `Bearer ${token}` },
          params: { limit: 5 },
        }),
      ]);

      const activeLoans = loansResponse.data;

      if (activeLoans.length > 0) {
        const loan = activeLoans[0];
        loan.remainingAmount = typeof loan.remainingAmount === 'number' ? loan.remainingAmount : 0;
        setActiveLoan(loan);
      } else {
        setActiveLoan(null);
      }
      setTransactions(transactionsResponse.data.transactions);
      setSummary({
        totalDeposits: transactionsResponse.data.summary?.totalDeposits || 0,
        totalWithdrawals: transactionsResponse.data.summary?.totalWithdrawals || 0,
        lastDepositAmount: transactionsResponse.data.lastDepositAmount || 0,
      });
      setError(null);
      setLoading(false);
    } catch (err) {
      if (isAuthExpiredError(err)) {
        clearSessionStorage();
        router.replace('/auth/login?reason=session_expired');
        return;
      }
      console.error('Error fetching dashboard data:', err);
      setError('Failed to load dashboard data. Please try again.');
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchData();

    const handleTransactionSuccess = () => {
      fetchData();
    };

    window.addEventListener('transaction-success', handleTransactionSuccess);

    return () => {
      window.removeEventListener('transaction-success', handleTransactionSuccess);
    };
  }, [fetchData]);

  return { transactions, activeLoan, summary, loading, error, refetch: fetchData };
}
