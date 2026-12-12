'use client';

import React, { useState } from 'react';
import { useTenant } from '../../context/TenantContext';
import api from '../../lib/api';
import { toast } from 'react-hot-toast';
import { FiSliders, FiDroplet, FiShield, FiSave } from 'react-icons/fi';

export default function SettingsPage() {
  const { tenant } = useTenant();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: tenant?.name || '',
    logoUrl: tenant?.branding?.logoUrl || '',
    primaryColor: tenant?.branding?.primaryColor || '#F59E0B',
    maxApprovalAmount: tenant?.settings?.loanRules?.maxApprovalAmount || 500000,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.patch('/tenants', {
        name: formData.name,
        branding: {
          logoUrl: formData.logoUrl,
          primaryColor: formData.primaryColor,
        },
        settings: {
          loanRules: {
            maxApprovalAmount: formData.maxApprovalAmount,
          },
        },
      });
      toast.success('Settings updated successfully.');
      window.location.reload();
    } catch (error) {
      console.error('Update settings error:', error);
      toast.error('Failed to update settings.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-4 sm:py-6 text-primary-text pb-20 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-primary-text">
          Cooperative Settings
        </h1>
        <p className="text-sm text-secondary-text mt-1">
          Configure your society name, brand accent color, logo, and loan approval limits.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="surface-card p-6 sm:p-8 space-y-8">
        <section className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <FiSliders className="h-4 w-4" />
            </div>
            <h2 className="text-base font-semibold text-primary-text">General Information</h2>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-secondary-text">
              Cooperative Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="input-apple"
            />
          </div>
        </section>

        <section className="space-y-4 pt-6 border-t border-[var(--hairline-border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <FiDroplet className="h-4 w-4" />
            </div>
            <h2 className="text-base font-semibold text-primary-text">Branding & Appearance</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-secondary-text">
                Primary Brand Color
              </label>
              <div className="flex gap-3 items-center input-apple !py-2">
                <input
                  type="color"
                  value={formData.primaryColor}
                  onChange={e => setFormData({ ...formData, primaryColor: e.target.value })}
                  className="h-7 w-12 bg-transparent cursor-pointer rounded-md border border-[var(--hairline-border)] overflow-hidden shrink-0"
                />
                <input
                  type="text"
                  value={formData.primaryColor}
                  onChange={e => setFormData({ ...formData, primaryColor: e.target.value })}
                  className="flex-1 min-w-0 bg-transparent text-primary-text outline-none font-mono text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-secondary-text">
                Logo URL
              </label>
              <input
                type="text"
                value={formData.logoUrl}
                onChange={e => setFormData({ ...formData, logoUrl: e.target.value })}
                className="input-apple"
                placeholder="https://example.com/logo.png"
              />
            </div>
          </div>
        </section>

        <section className="space-y-4 pt-6 border-t border-[var(--hairline-border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <FiShield className="h-4 w-4" />
            </div>
            <h2 className="text-base font-semibold text-primary-text">Loan Rules</h2>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-secondary-text">
              Maximum Approval Amount (NGN)
            </label>
            <input
              type="number"
              value={formData.maxApprovalAmount}
              onChange={e =>
                setFormData({ ...formData, maxApprovalAmount: parseInt(e.target.value, 10) || 0 })
              }
              className="input-apple font-semibold tabular-nums"
            />
          </div>
        </section>

        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary btn-tactile !rounded-xl !py-3 flex justify-center items-center gap-2 text-sm font-semibold disabled:opacity-50"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/25 border-t-white rounded-full animate-spin" />
            ) : (
              <FiSave className="h-4 w-4" />
            )}
            {loading ? 'Saving Changes…' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
