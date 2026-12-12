'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { FiUser, FiRepeat, FiClock } from 'react-icons/fi';
import { Transaction } from '@/app/types';
import ProfileImageUpload from '@/app/components/auth/ProfileImageUpload';
import { useAuth } from '@/app/context/AuthContext';
import PayNowButton from '@/app/components/PayNowButton';

export default function Account() {
  const { user, loading, isAuthenticated, updateUser } = useAuth();
  const [accountActivity, setAccountActivity] = useState<Transaction[]>([]);
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingAutoPay, setSavingAutoPay] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    const fetchAccountActivity = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const transactionsResponse = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL}/transactions/history`,
          {
            headers: { Authorization: `Bearer ${token}` },
            params: { limit: 5 },
          }
        );
        setAccountActivity(transactionsResponse.data.transactions || []);
      } catch (err) {
        console.error('Error fetching account activity:', err);
        setError('Failed to load account activity. Please try again.');
      }
    };

    if (isAuthenticated) {
      fetchAccountActivity();
    }
  }, [loading, isAuthenticated, router]);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);

  const handleUpdateSettings = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token || !user) return;
      setSavingProfile(true);
      await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/profile`,
        { firstName: user.firstName, lastName: user.lastName, profileImage },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Profile updated successfully.');
    } catch (err) {
      console.error('Error updating settings:', err);
      toast.error('Failed to update profile. Please try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSetupAutoPayment = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      if (!bankName.trim() || !accountNumber.trim()) {
        toast.error('Please enter your bank name and account number.');
        return;
      }
      setSavingAutoPay(true);
      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/account/autopay`,
        { bankName, accountNumber },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Auto-payment configured successfully.');
      setBankName('');
      setAccountNumber('');
    } catch (err) {
      console.error('Error setting up auto payment:', err);
      toast.error('Failed to set up auto-payment. Please try again.');
    } finally {
      setSavingAutoPay(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-medium text-tertiary-text">Loading account…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-sm font-medium text-red-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 text-primary-text w-full max-w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary-text tracking-tight">
            Account Profile
          </h1>
          <p className="text-sm text-secondary-text mt-1">
            Manage your personal details, auto-payment preferences, and recent activity.
          </p>
        </div>
        <div className="w-full sm:w-auto shrink-0">
          <PayNowButton size="md" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5 items-start">
        {/* Left Column: Profile & Auto-Payment */}
        <div className="lg:col-span-2 space-y-6">
          <div className="surface-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <FiUser className="h-4 w-4" />
              </div>
              <h2 className="text-base font-semibold text-primary-text">Personal Details</h2>
            </div>

            <ProfileImageUpload setProfileImage={setProfileImage} />

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">
                  First Name
                </label>
                <input
                  type="text"
                  placeholder="First Name"
                  value={user?.firstName || ''}
                  onChange={e => updateUser(user ? { ...user, firstName: e.target.value } : user!)}
                  className="input-apple"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">
                  Last Name
                </label>
                <input
                  type="text"
                  placeholder="Last Name"
                  value={user?.lastName || ''}
                  onChange={e => updateUser(user ? { ...user, lastName: e.target.value } : user!)}
                  className="input-apple"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-tertiary-text">
                    Member ID
                  </label>
                  <input
                    type="text"
                    value={user?.memberIdentifier || 'N/A'}
                    disabled
                    className="input-apple opacity-60 cursor-not-allowed font-mono text-xs tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-tertiary-text">
                    Account Number
                  </label>
                  <input
                    type="text"
                    value={user?.accountNumber || '—'}
                    disabled
                    className="input-apple opacity-60 cursor-not-allowed font-mono text-xs tabular-nums"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleUpdateSettings}
                disabled={savingProfile}
                className="w-full btn-primary btn-tactile !rounded-xl !py-2.5 text-sm font-semibold disabled:opacity-50"
              >
                {savingProfile ? 'Saving Changes…' : 'Save Profile Changes'}
              </button>
            </div>
          </div>

          {/* Auto Payments */}
          <div className="surface-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                <FiRepeat className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-primary-text">Auto-Monthly Payment</h2>
                <p className="text-xs text-tertiary-text">Link a bank account for recurring savings.</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">
                  Bank Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. GTBank, Access Bank"
                  value={bankName}
                  onChange={e => setBankName(e.target.value)}
                  className="input-apple"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">
                  Account Number
                </label>
                <input
                  type="text"
                  placeholder="0123456789"
                  value={accountNumber}
                  onChange={e => setAccountNumber(e.target.value)}
                  className="input-apple font-mono tabular-nums"
                />
              </div>

              <button
                type="button"
                onClick={handleSetupAutoPayment}
                disabled={savingAutoPay}
                className="w-full btn-tactile py-2.5 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-600 dark:text-emerald-400 hover:text-white rounded-xl text-sm font-semibold border border-emerald-500/20 transition-colors disabled:opacity-50"
              >
                {savingAutoPay ? 'Saving…' : 'Save Auto-Payment'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Recent Activity */}
        <div className="lg:col-span-3">
          <div className="surface-card overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[var(--hairline-border)] flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <FiClock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-primary-text">Recent Activity</h2>
                <p className="text-xs text-tertiary-text">Your latest 5 account transactions</p>
              </div>
            </div>

            <div className="overflow-x-auto min-h-[280px]">
              <table className="w-full text-left border-collapse min-w-[420px]">
                <thead>
                  <tr className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-xs font-semibold text-secondary-text">
                    <th className="px-5 py-3.5">Description</th>
                    <th className="px-5 py-3.5 text-center">Status</th>
                    <th className="px-5 py-3.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hairline-border)] text-sm">
                  {accountActivity.map(activity => {
                    const isPositive = ['deposit', 'loan_disbursement'].includes(activity.type);
                    const isApproved = activity.status === 'approved';
                    return (
                      <tr
                        key={activity._id}
                        className="hover:bg-surface-lighter/50 transition-colors"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex flex-col max-w-[220px]">
                            <span className="font-medium text-primary-text truncate">
                              {activity.description || activity.type.replace('_', ' ')}
                            </span>
                            <span className="text-xs text-tertiary-text tabular-nums mt-0.5">
                              {formatDate(activity.date)}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${
                              isApproved
                                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                                : 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {activity.status || 'Verified'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <span
                            className={`font-semibold tabular-nums ${
                              isPositive
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-primary-text'
                            }`}
                          >
                            {isPositive ? '+' : '-'} {formatCurrency(activity.amount)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {accountActivity.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-16 text-center text-sm text-tertiary-text">
                        No recent account activity yet.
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
