'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useTenant } from '@/app/context/TenantContext';
import { useAuth } from '@/app/context/AuthContext';
import axios from 'axios';
import {
  FiDroplet,
  FiSliders,
  FiDollarSign,
  FiSave,
  FiCheckCircle,
  FiAlertCircle,
  FiLock,
  FiMail,
  FiLayers,
} from 'react-icons/fi';

function ToggleSwitch({
  id,
  checked,
  onChange,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
        checked ? 'bg-primary' : 'bg-border'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export default function SettingsPage() {
  const { tenant, refreshTenant } = useTenant();
  const { token, user, updateUser, isMainAdmin } = useAuth();
  const shouldReduceMotion = useReducedMotion();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [pinData, setPinData] = useState({ pin: '', confirmPin: '' });
  const [pinMessage, setPinMessage] = useState({ type: '', text: '' });
  const [pinLoading, setPinLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    branding: {
      primaryColor: '#F59E0B',
      accentColor: '#8B5CF6',
      fontFamily: 'Inter',
      logoUrl: '',
    },
    emailConfig: {
      senderName: '',
      senderEmail: '',
    },
    settings: {
      loanRules: {
        maxApprovalAmount: 500000,
        interestRate: 5,
        deductInterestAtSource: true,
      },
      registrationOpen: true,
      paymentAllocation: {
        shareCapitalAmount: 5000,
        thriftSavingsAmount: 10000,
        capitalMobilization: {
          enabled: false,
          name: 'Capital Mobilization',
        },
      },
      accounting: {
        fiscalYearStartMonth: 1,
        entranceFeeAmount: 0,
        statutoryReserveRate: 25,
        educationFundRate: 10,
        agmNumberCounter: 1,
      },
    },
  });

  useEffect(() => {
    if (tenant) {
      setFormData({
        name: tenant.name || '',
        branding: {
          primaryColor: tenant.branding?.primaryColor || '#F59E0B',
          accentColor: tenant.branding?.accentColor || '#8B5CF6',
          fontFamily: tenant.branding?.fontFamily || 'Inter',
          logoUrl: tenant.branding?.logoUrl || '',
        },
        emailConfig: {
          senderName: (tenant as any).emailConfig?.senderName || tenant.name || '',
          senderEmail: (tenant as any).emailConfig?.senderEmail || '',
        },
        settings: {
          loanRules: {
            maxApprovalAmount: tenant.settings?.loanRules?.maxApprovalAmount || 500000,
            interestRate: tenant.settings?.loanRules?.interestRate || 5,
            deductInterestAtSource: tenant.settings?.loanRules?.deductInterestAtSource ?? true,
          },
          registrationOpen: tenant.settings?.registrationOpen ?? true,
          paymentAllocation: {
            shareCapitalAmount: tenant.settings?.paymentAllocation?.shareCapitalAmount ?? 5000,
            thriftSavingsAmount: tenant.settings?.paymentAllocation?.thriftSavingsAmount ?? 10000,
            capitalMobilization: {
              enabled:
                tenant.settings?.paymentAllocation?.capitalMobilization?.enabled ?? false,
              name:
                tenant.settings?.paymentAllocation?.capitalMobilization?.name ||
                'Capital Mobilization',
            },
          },
          accounting: {
            fiscalYearStartMonth: tenant.settings?.accounting?.fiscalYearStartMonth ?? 1,
            entranceFeeAmount: tenant.settings?.accounting?.entranceFeeAmount ?? 0,
            statutoryReserveRate: tenant.settings?.accounting?.statutoryReserveRate ?? 25,
            educationFundRate: tenant.settings?.accounting?.educationFundRate ?? 10,
            agmNumberCounter: tenant.settings?.accounting?.agmNumberCounter ?? 1,
          },
        },
      });
    }
  }, [tenant]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      await axios.patch(`${process.env.NEXT_PUBLIC_API_URL}/tenants`, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      await refreshTenant();
      setMessage({ type: 'success', text: 'Settings updated successfully.' });
    } catch (error: any) {
      console.error('Error updating settings:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to update settings.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinData.pin !== pinData.confirmPin) {
      setPinMessage({ type: 'error', text: 'PINs do not match.' });
      return;
    }
    if (pinData.pin.length !== 4) {
      setPinMessage({ type: 'error', text: 'PIN must be 4 digits.' });
      return;
    }

    setPinLoading(true);
    setPinMessage({ type: '', text: '' });

    try {
      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/setup-pin`,
        { pin: pinData.pin },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPinMessage({ type: 'success', text: 'Balance PIN updated successfully.' });
      setPinData({ pin: '', confirmPin: '' });

      if (user) {
        updateUser({ ...user, hasPin: true });
      }
    } catch (error: any) {
      console.error('Error updating PIN:', error);
      setPinMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to update PIN.',
      });
    } finally {
      setPinLoading(false);
    }
  };

  const handleBrandingChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      branding: { ...prev.branding, [name]: value },
    }));
  };

  const handleLoanRulesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        loanRules: { ...prev.settings.loanRules, [name]: parseFloat(value) },
      },
    }));
  };

  const handlePaymentAllocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        paymentAllocation: {
          ...prev.settings.paymentAllocation,
          [name]: parseFloat(value) || 0,
        },
      },
    }));
  };

  return (
    <div className="space-y-6 pb-20 text-primary-text max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-primary-text">
            Cooperative Settings
          </h1>
          <p className="text-sm text-secondary-text mt-1">
            Configure society branding, email identity, loan rules, and monthly ledger allocations.
          </p>
        </div>
      </div>

      <AnimatePresence>
        {message.text && (
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className={`p-3.5 rounded-xl flex items-center gap-2.5 border text-xs font-medium ${
              message.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                : 'bg-red-500/10 border-red-500/20 text-red-500'
            }`}
          >
            {message.type === 'success' ? (
              <FiCheckCircle className="h-4 w-4 shrink-0" />
            ) : (
              <FiAlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{message.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* General Info */}
          <div className="surface-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <FiSliders className="h-4 w-4" />
              </div>
              <h2 className="text-base font-semibold text-primary-text">General Information</h2>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">
                  Cooperative Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="input-apple"
                  required
                />
              </div>

              <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-surface-lighter border border-[var(--hairline-border)]">
                <div>
                  <label
                    htmlFor="registrationOpen"
                    className="block text-xs font-semibold text-primary-text cursor-pointer"
                  >
                    Open Member Registration
                  </label>
                  <p className="text-[11px] text-tertiary-text mt-0.5">
                    Allow new members to sign up on your society portal.
                  </p>
                </div>
                <ToggleSwitch
                  id="registrationOpen"
                  checked={formData.settings.registrationOpen}
                  onChange={checked =>
                    setFormData({
                      ...formData,
                      settings: { ...formData.settings, registrationOpen: checked },
                    })
                  }
                />
              </div>
            </div>
          </div>

          {/* Branding */}
          <div className="surface-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <FiDroplet className="h-4 w-4" />
              </div>
              <h2 className="text-base font-semibold text-primary-text">Branding & Colors</h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">
                  Primary Color
                </label>
                <div className="flex items-center gap-3 input-apple !py-2">
                  <input
                    type="color"
                    name="primaryColor"
                    value={formData.branding.primaryColor}
                    onChange={handleBrandingChange}
                    className="h-7 w-10 bg-transparent cursor-pointer rounded border border-[var(--hairline-border)] shrink-0"
                  />
                  <input
                    type="text"
                    name="primaryColor"
                    value={formData.branding.primaryColor}
                    onChange={handleBrandingChange}
                    className="flex-1 min-w-0 bg-transparent text-primary-text outline-none font-mono text-xs uppercase"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">
                  Accent Color
                </label>
                <div className="flex items-center gap-3 input-apple !py-2">
                  <input
                    type="color"
                    name="accentColor"
                    value={formData.branding.accentColor}
                    onChange={handleBrandingChange}
                    className="h-7 w-10 bg-transparent cursor-pointer rounded border border-[var(--hairline-border)] shrink-0"
                  />
                  <input
                    type="text"
                    name="accentColor"
                    value={formData.branding.accentColor}
                    onChange={handleBrandingChange}
                    className="flex-1 min-w-0 bg-transparent text-primary-text outline-none font-mono text-xs uppercase"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">
                  Logo Image URL
                </label>
                <input
                  type="url"
                  name="logoUrl"
                  value={formData.branding.logoUrl}
                  onChange={handleBrandingChange}
                  className="input-apple font-mono text-xs"
                  placeholder="https://example.com/logo.png"
                />
              </div>
            </div>
          </div>

          {/* Email Identity */}
          <div className="surface-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <FiMail className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-primary-text">Email Identity</h2>
                <p className="text-xs text-tertiary-text">
                  Display name and Reply-To address for member emails.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">
                  Sender Display Name
                </label>
                <input
                  type="text"
                  value={formData.emailConfig.senderName}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      emailConfig: { ...formData.emailConfig, senderName: e.target.value },
                    })
                  }
                  className="input-apple"
                  placeholder={formData.name || 'Cooperative Society'}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">
                  Cooperative Reply-To Email
                </label>
                <input
                  type="email"
                  value={formData.emailConfig.senderEmail}
                  onChange={e =>
                    setFormData({
                      ...formData,
                      emailConfig: { ...formData.emailConfig, senderEmail: e.target.value },
                    })
                  }
                  className="input-apple font-mono text-xs"
                  placeholder="support@yourcooperative.org"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary btn-tactile !rounded-xl !py-3 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/25 border-t-white rounded-full animate-spin" />
            ) : (
              <FiSave className="h-4 w-4" />
            )}
            {loading ? 'Saving Settings…' : 'Save All Settings'}
          </button>
        </form>

        <div className="space-y-6">
          {/* Loan Rules */}
          <div className="surface-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <FiDollarSign className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-primary-text">Loan Rules</h2>
                <p className="text-xs text-tertiary-text">
                  Approval ceiling and interest calculation preferences.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Max Approval Amount (NGN)
                  </label>
                  <input
                    type="number"
                    name="maxApprovalAmount"
                    value={formData.settings.loanRules.maxApprovalAmount}
                    onChange={handleLoanRulesChange}
                    className="input-apple font-semibold tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Interest Rate (%)
                  </label>
                  <input
                    type="number"
                    name="interestRate"
                    step="0.1"
                    value={formData.settings.loanRules.interestRate}
                    onChange={handleLoanRulesChange}
                    className="input-apple font-semibold tabular-nums"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-surface-lighter border border-[var(--hairline-border)]">
                <div>
                  <label
                    htmlFor="deductInterestAtSource"
                    className="block text-xs font-semibold text-primary-text cursor-pointer"
                  >
                    Deduct Interest at Source
                  </label>
                  <p className="text-[11px] text-tertiary-text mt-0.5">
                    {formData.settings.loanRules.deductInterestAtSource
                      ? 'Interest is subtracted from disbursement'
                      : 'Interest is added to total repayment'}
                  </p>
                </div>
                <ToggleSwitch
                  id="deductInterestAtSource"
                  checked={formData.settings.loanRules.deductInterestAtSource}
                  onChange={checked =>
                    setFormData({
                      ...formData,
                      settings: {
                        ...formData.settings,
                        loanRules: {
                          ...formData.settings.loanRules,
                          deductInterestAtSource: checked,
                        },
                      },
                    })
                  }
                />
              </div>
            </div>
          </div>

          {/* Ledger Allocation Rules */}
          <div className="surface-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <FiLayers className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-primary-text">
                  Monthly Payment Allocation
                </h2>
                <p className="text-xs text-tertiary-text">
                  Default fixed splits applied to member deposits.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Share Capital (NGN)
                  </label>
                  <input
                    type="number"
                    name="shareCapitalAmount"
                    value={formData.settings.paymentAllocation?.shareCapitalAmount || ''}
                    onChange={handlePaymentAllocationChange}
                    className="input-apple font-semibold tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Thrift Savings (NGN)
                  </label>
                  <input
                    type="number"
                    name="thriftSavingsAmount"
                    value={formData.settings.paymentAllocation?.thriftSavingsAmount || ''}
                    onChange={handlePaymentAllocationChange}
                    className="input-apple font-semibold tabular-nums"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-surface-lighter border border-[var(--hairline-border)]">
                <div>
                  <label
                    htmlFor="capitalMobilizationEnabled"
                    className="block text-xs font-semibold text-primary-text cursor-pointer"
                  >
                    Enable Capital Mobilization
                  </label>
                  <p className="text-[11px] text-tertiary-text mt-0.5">
                    Allow members to contribute to a special project fund.
                  </p>
                </div>
                <ToggleSwitch
                  id="capitalMobilizationEnabled"
                  checked={
                    formData.settings.paymentAllocation?.capitalMobilization?.enabled || false
                  }
                  onChange={checked =>
                    setFormData(prev => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        paymentAllocation: {
                          ...prev.settings.paymentAllocation,
                          capitalMobilization: {
                            ...prev.settings.paymentAllocation?.capitalMobilization,
                            enabled: checked,
                          },
                        },
                      },
                    }))
                  }
                />
              </div>

              {formData.settings.paymentAllocation?.capitalMobilization?.enabled && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Special Fund Name
                  </label>
                  <input
                    type="text"
                    value={formData.settings.paymentAllocation?.capitalMobilization?.name || ''}
                    onChange={e =>
                      setFormData(prev => ({
                        ...prev,
                        settings: {
                          ...prev.settings,
                          paymentAllocation: {
                            ...prev.settings.paymentAllocation,
                            capitalMobilization: {
                              ...prev.settings.paymentAllocation?.capitalMobilization,
                              name: e.target.value,
                            },
                          },
                        },
                      }))
                    }
                    className="input-apple"
                    placeholder="e.g. Building Fund Levy"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Cooperative Accounting & AGM Defaults */}
          <div className="surface-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                <FiDollarSign className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-primary-text">
                  Accounting &amp; AGM Defaults
                </h2>
                <p className="text-xs text-tertiary-text">
                  Entrance fees are collected manually via Official Receipts in Books of Account.
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">
                  Default Entrance Fee (NGN)
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.settings.accounting?.entranceFeeAmount ?? 0}
                  onChange={e =>
                    setFormData(prev => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        accounting: {
                          ...prev.settings.accounting,
                          entranceFeeAmount: parseFloat(e.target.value) || 0,
                        },
                      },
                    }))
                  }
                  className="input-apple font-semibold tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">
                  Next AGM Number
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.settings.accounting?.agmNumberCounter ?? 1}
                  onChange={e =>
                    setFormData(prev => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        accounting: {
                          ...prev.settings.accounting,
                          agmNumberCounter: parseInt(e.target.value, 10) || 1,
                        },
                      },
                    }))
                  }
                  className="input-apple font-semibold tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">
                  Statutory Reserve Rate (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.settings.accounting?.statutoryReserveRate ?? 25}
                  onChange={e =>
                    setFormData(prev => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        accounting: {
                          ...prev.settings.accounting,
                          statutoryReserveRate: parseFloat(e.target.value) || 0,
                        },
                      },
                    }))
                  }
                  className="input-apple font-semibold tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-secondary-text">
                  Education Fund Rate (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.settings.accounting?.educationFundRate ?? 10}
                  onChange={e =>
                    setFormData(prev => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        accounting: {
                          ...prev.settings.accounting,
                          educationFundRate: parseFloat(e.target.value) || 0,
                        },
                      },
                    }))
                  }
                  className="input-apple font-semibold tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Security - Balance PIN Management (Main Admin Only) */}
          {isMainAdmin && (
            <div className="surface-card !border-red-500/20 p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center">
                  <FiLock className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-primary-text">
                    Balance Security PIN
                  </h2>
                  <p className="text-xs text-tertiary-text">
                    4-digit PIN required to authorize sensitive balance adjustments.
                  </p>
                </div>
              </div>

              {pinMessage.text && (
                <div
                  className={`p-3 rounded-xl text-xs font-medium border flex items-center gap-2 ${
                    pinMessage.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-500'
                  }`}
                >
                  {pinMessage.type === 'success' ? (
                    <FiCheckCircle className="h-4 w-4 shrink-0" />
                  ) : (
                    <FiAlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{pinMessage.text}</span>
                </div>
              )}

              <form onSubmit={handlePinSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-secondary-text">
                      New 4-Digit PIN
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      value={pinData.pin}
                      onChange={e =>
                        setPinData({ ...pinData, pin: e.target.value.replace(/\D/g, '') })
                      }
                      className="input-apple text-center text-lg tracking-[0.5em] font-mono tabular-nums"
                      placeholder="••••"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-secondary-text">
                      Confirm PIN
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      value={pinData.confirmPin}
                      onChange={e =>
                        setPinData({ ...pinData, confirmPin: e.target.value.replace(/\D/g, '') })
                      }
                      className="input-apple text-center text-lg tracking-[0.5em] font-mono tabular-nums"
                      placeholder="••••"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={pinLoading || pinData.pin.length !== 4}
                  className="w-full btn-tactile py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {pinLoading ? 'Updating PIN…' : 'Update Security PIN'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
