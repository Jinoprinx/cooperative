'use client';

import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
    FiSearch,
    FiSlash,
    FiCheckCircle,
    FiKey,
    FiEye,
    FiX,
    FiShield,
    FiClock,
    FiCreditCard,
    FiSliders,
    FiMail,
    FiHome,
    FiAlertTriangle,
} from 'react-icons/fi';

interface TenantBilling {
    tier?: string;
    subscriptionStatus?: string;
    platformBalance?: number;
    rebateReserve?: number;
    lastBillingDate?: string;
    nextBillingDate?: string;
    isAutoBillEnabled?: boolean;
    cardLast4?: string;
    gracePeriodEnd?: string;
}

interface TenantSettings {
    loanRules?: {
        maxApprovalAmount?: number;
        interestRate?: number;
        deductInterestAtSource?: boolean;
    };
    registrationOpen?: boolean;
    paymentAllocation?: {
        shareCapitalAmount?: number;
        thriftSavingsAmount?: number;
        capitalMobilization?: {
            enabled?: boolean;
            name?: string;
        };
    };
}

interface TenantBranding {
    primaryColor?: string;
    accentColor?: string;
    fontFamily?: string;
}

interface TenantEmailConfig {
    senderName?: string;
    senderEmail?: string;
}

interface TenantBankDetails {
    bankName?: string;
    accountNumber?: string;
    accountName?: string;
}

interface TenantItem {
    _id: string;
    name: string;
    subdomain: string;
    status: string;
    createdAt: string;
    customDomain?: string;
    billing?: TenantBilling;
    settings?: TenantSettings;
    branding?: TenantBranding;
    emailConfig?: TenantEmailConfig;
    bankDetails?: TenantBankDetails;
}

interface OverrideCodeOption {
    _id: string;
    code: string;
    status: string;
    durationDays: number;
    tenantId?: {
        _id: string;
        name: string;
    } | null;
}

export default function SuperAdminTenantsPage() {
    const [tenants, setTenants] = useState<TenantItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const shouldReduceMotion = useReducedMotion();

    // Billing override modal state
    const [showUnblockModal, setShowUnblockModal] = useState(false);
    const [selectedTenant, setSelectedTenant] = useState<TenantItem | null>(null);
    const [unblockMode, setUnblockMode] = useState<'existing' | 'generate'>('existing');
    const [overrideCode, setOverrideCode] = useState('');
    const [durationDays, setDurationDays] = useState(30);
    const [unblockReason, setUnblockReason] = useState('');
    const [unblocking, setUnblocking] = useState(false);
    const [availableCodes, setAvailableCodes] = useState<OverrideCodeOption[]>([]);

    // Tenant details modal state
    const [detailsTenant, setDetailsTenant] = useState<TenantItem | null>(null);

    const fetchTenants = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(
                `${process.env.NEXT_PUBLIC_API_URL}/super-admin/tenants`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setTenants(response.data);
        } catch (error) {
            console.error('Error fetching tenants:', error);
            toast.error('Failed to load cooperative tenants');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchTenants();
    }, [fetchTenants]);

    const toggleStatus = async (tenantId: string, currentStatus: string) => {
        const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
        if (
            !window.confirm(
                `Are you sure you want to ${nextStatus === 'suspended' ? 'SUSPEND' : 'ACTIVATE'} this cooperative?`
            )
        ) {
            return;
        }

        try {
            const token = localStorage.getItem('token');
            await axios.put(
                `${process.env.NEXT_PUBLIC_API_URL}/super-admin/tenants/${tenantId}/status`,
                { status: nextStatus },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            toast.success(`Cooperative successfully ${nextStatus}`);
            setDetailsTenant((prev) =>
                prev && prev._id === tenantId ? { ...prev, status: nextStatus } : prev
            );
            fetchTenants();
        } catch (error) {
            console.error('Error updating tenant status:', error);
            toast.error('Failed to update status');
        }
    };

    const openUnblockModal = async (tenant: TenantItem) => {
        setSelectedTenant(tenant);
        setOverrideCode('');
        setUnblockReason('');
        setUnblockMode('existing');
        setDurationDays(30);
        setShowUnblockModal(true);

        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(
                `${process.env.NEXT_PUBLIC_API_URL}/super-admin/override-codes`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            const activeCodes = response.data.filter(
                (c: OverrideCodeOption) =>
                    c.status === 'active' && (!c.tenantId || c.tenantId._id === tenant._id)
            );
            setAvailableCodes(activeCodes);
        } catch {
            setAvailableCodes([]);
        }
    };

    const closeUnblockModal = () => {
        setShowUnblockModal(false);
        setSelectedTenant(null);
        setOverrideCode('');
        setUnblockReason('');
    };

    const handleUnblockSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedTenant) return;

        if (unblockMode === 'existing' && !overrideCode.trim()) {
            toast.error('Please enter or select an override code');
            return;
        }

        setUnblocking(true);
        try {
            const token = localStorage.getItem('token');
            const payload =
                unblockMode === 'existing'
                    ? { overrideCode: overrideCode.trim(), reason: unblockReason }
                    : { autoGenerate: true, durationDays, reason: unblockReason };

            const response = await axios.post(
                `${process.env.NEXT_PUBLIC_API_URL}/super-admin/tenants/${selectedTenant._id}/unblock`,
                payload,
                { headers: { Authorization: `Bearer ${token}` } }
            );

            toast.success(response.data.message || 'Cooperative unblocked successfully');
            closeUnblockModal();
            fetchTenants();
        } catch (error: unknown) {
            const err = error as { response?: { data?: { message?: string } } };
            toast.error(err.response?.data?.message || 'Failed to unblock cooperative');
        } finally {
            setUnblocking(false);
        }
    };

    const filteredTenants = tenants
        .filter(
            (t) =>
                t.name?.toLowerCase().includes(search.toLowerCase()) ||
                t.subdomain?.toLowerCase().includes(search.toLowerCase())
        )
        .sort((a, b) => {
            const aSuspended =
                a.billing?.subscriptionStatus === 'suspended' || a.status === 'suspended' ? 0 : 1;
            const bSuspended =
                b.billing?.subscriptionStatus === 'suspended' || b.status === 'suspended' ? 0 : 1;
            return aSuspended - bSuspended;
        });

    const suspendedCount = tenants.filter(
        (t) => t.status === 'suspended' || t.billing?.subscriptionStatus === 'suspended'
    ).length;

    const modalTransition = shouldReduceMotion
        ? { duration: 0 }
        : { type: 'spring' as const, bounce: 0, duration: 0.25 };

    return (
        <div className="space-y-6">
            {/* Header & Search */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-primary-text">
                        Cooperative Tenants
                    </h1>
                    <p className="text-sm text-secondary-text mt-1">
                        {tenants.length} registered cooperatives
                        {suspendedCount > 0 && (
                            <span className="ml-2 inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-medium">
                                · {suspendedCount} suspended
                            </span>
                        )}
                    </p>
                </div>

                <div className="relative w-full md:w-80">
                    <FiSearch className="w-4 h-4 text-tertiary-text absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="text"
                        placeholder="Search name or subdomain..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="input-apple w-full !pl-10 !py-2.5 text-sm"
                    />
                </div>
            </div>

            {/* Directory Table / Cards */}
            <div className="surface-card overflow-hidden">
                {/* Desktop Table */}
                <div className="hidden lg:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-[11px] font-semibold uppercase tracking-wider text-tertiary-text">
                                <th className="py-3.5 px-5">Cooperative</th>
                                <th className="py-3.5 px-5">Subdomain</th>
                                <th className="py-3.5 px-5">Billing & Plan</th>
                                <th className="py-3.5 px-5">Status</th>
                                <th className="py-3.5 px-5">Created</th>
                                <th className="py-3.5 px-5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--hairline-border)]">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="py-12 text-center text-sm text-secondary-text">
                                        Loading cooperative tenants...
                                    </td>
                                </tr>
                            ) : filteredTenants.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-12 text-center text-sm text-secondary-text">
                                        No cooperative tenants match your search.
                                    </td>
                                </tr>
                            ) : (
                                filteredTenants.map((tenant) => {
                                    const isBillingSuspended =
                                        tenant.billing?.subscriptionStatus === 'suspended';
                                    const isStatusSuspended = tenant.status === 'suspended';

                                    return (
                                        <tr
                                            key={tenant._id}
                                            className={`hover:bg-surface-lighter/50 transition-colors ${
                                                isBillingSuspended || isStatusSuspended
                                                    ? 'bg-red-500/[0.03]'
                                                    : ''
                                            }`}
                                        >
                                            <td className="py-4 px-5">
                                                <div className="flex items-center gap-3">
                                                    <div
                                                        className={`w-9 h-9 rounded-xl border flex items-center justify-center font-semibold text-xs uppercase shrink-0 ${
                                                            isBillingSuspended || isStatusSuspended
                                                                ? 'bg-red-500/10 border-red-500/25 text-red-600 dark:text-red-400'
                                                                : 'bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-300'
                                                        }`}
                                                    >
                                                        {tenant.name?.slice(0, 2) || 'CO'}
                                                    </div>
                                                    <span className="text-sm font-medium text-primary-text">
                                                        {tenant.name}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-4 px-5">
                                                <span className="text-xs font-mono text-secondary-text">
                                                    {tenant.subdomain}.cooperatives.io
                                                </span>
                                            </td>
                                            <td className="py-4 px-5">
                                                <div className="flex flex-col gap-1">
                                                    <span className="text-xs font-semibold uppercase tracking-wide text-primary-text">
                                                        {tenant.billing?.tier || 'Starter'}
                                                    </span>
                                                    <span
                                                        className={`text-[11px] font-medium ${
                                                            isBillingSuspended
                                                                ? 'text-red-600 dark:text-red-400'
                                                                : tenant.billing?.subscriptionStatus === 'override'
                                                                ? 'text-amber-600 dark:text-amber-400'
                                                                : 'text-emerald-600 dark:text-emerald-400'
                                                        }`}
                                                    >
                                                        {tenant.billing?.subscriptionStatus === 'override' &&
                                                        tenant.billing?.gracePeriodEnd
                                                            ? `Override until ${new Date(
                                                                  tenant.billing.gracePeriodEnd
                                                              ).toLocaleDateString()}`
                                                            : tenant.billing?.subscriptionStatus || 'Active'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-4 px-5">
                                                <span
                                                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                                                        tenant.status === 'active'
                                                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                                                            : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
                                                    }`}
                                                >
                                                    {tenant.status}
                                                </span>
                                            </td>
                                            <td className="py-4 px-5 text-xs text-tertiary-text tabular-nums">
                                                {new Date(tenant.createdAt).toLocaleDateString()}
                                            </td>
                                            <td className="py-4 px-5">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => setDetailsTenant(tenant)}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-surface-lighter hover:bg-surface border border-[var(--hairline-border)] text-primary-text transition-colors btn-tactile"
                                                    >
                                                        <FiEye className="w-3.5 h-3.5" />
                                                        Details
                                                    </button>
                                                    {isBillingSuspended && (
                                                        <button
                                                            type="button"
                                                            onClick={() => openUnblockModal(tenant)}
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors btn-tactile"
                                                        >
                                                            <FiKey className="w-3.5 h-3.5" />
                                                            Unblock
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleStatus(tenant._id, tenant.status)}
                                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors btn-tactile ${
                                                            tenant.status === 'active'
                                                                ? 'bg-red-500/10 hover:bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/20'
                                                                : 'bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                                                        }`}
                                                    >
                                                        {tenant.status === 'active' ? (
                                                            <>
                                                                <FiSlash className="w-3.5 h-3.5" />
                                                                Suspend
                                                            </>
                                                        ) : (
                                                            <>
                                                                <FiCheckCircle className="w-3.5 h-3.5" />
                                                                Activate
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Mobile & Tablet Card List */}
                <div className="lg:hidden divide-y divide-[var(--hairline-border)]">
                    {loading ? (
                        <div className="p-8 text-center text-sm text-secondary-text">
                            Loading cooperative tenants...
                        </div>
                    ) : filteredTenants.length === 0 ? (
                        <div className="p-8 text-center text-sm text-secondary-text">
                            No cooperative tenants match your search.
                        </div>
                    ) : (
                        filteredTenants.map((tenant) => {
                            const isBillingSuspended =
                                tenant.billing?.subscriptionStatus === 'suspended';
                            return (
                                <div key={tenant._id} className="p-4 sm:p-5 space-y-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-700 dark:text-amber-300 font-semibold text-xs uppercase shrink-0">
                                                {tenant.name?.slice(0, 2) || 'CO'}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold text-primary-text truncate">
                                                    {tenant.name}
                                                </p>
                                                <p className="text-xs font-mono text-tertiary-text truncate">
                                                    {tenant.subdomain}.cooperatives.io
                                                </p>
                                            </div>
                                        </div>
                                        <span
                                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border shrink-0 ${
                                                tenant.status === 'active'
                                                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                                                    : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
                                            }`}
                                        >
                                            {tenant.status}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-secondary-text">
                                        <span>
                                            Plan: <strong className="text-primary-text uppercase">{tenant.billing?.tier || 'Starter'}</strong>{' '}
                                            ({tenant.billing?.subscriptionStatus || 'Active'})
                                        </span>
                                        <span className="tabular-nums text-tertiary-text">
                                            {new Date(tenant.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setDetailsTenant(tenant)}
                                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-surface-lighter border border-[var(--hairline-border)] text-primary-text"
                                        >
                                            <FiEye className="w-3.5 h-3.5" />
                                            Details
                                        </button>
                                        {isBillingSuspended && (
                                            <button
                                                type="button"
                                                onClick={() => openUnblockModal(tenant)}
                                                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500 text-slate-950"
                                            >
                                                <FiKey className="w-3.5 h-3.5" />
                                                Unblock
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => toggleStatus(tenant._id, tenant.status)}
                                            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border ${
                                                tenant.status === 'active'
                                                    ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
                                                    : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                                            }`}
                                        >
                                            {tenant.status === 'active' ? 'Suspend' : 'Activate'}
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Billing Override Unblock Modal */}
            <AnimatePresence>
                {showUnblockModal && selectedTenant && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                            onClick={closeUnblockModal}
                            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
                            transition={modalTransition}
                            className="relative w-full max-w-md surface-card p-6 shadow-2xl z-10"
                        >
                            <div className="flex items-start justify-between gap-4 mb-5">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-amber-500/12 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400">
                                        <FiKey className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-semibold text-primary-text">
                                            Billing Override Unblock
                                        </h3>
                                        <p className="text-xs text-secondary-text">
                                            Restore access for {selectedTenant.name}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeUnblockModal}
                                    className="p-1.5 rounded-lg text-tertiary-text hover:text-primary-text hover:bg-surface-lighter transition-colors"
                                    aria-label="Close unblock modal"
                                >
                                    <FiX className="w-4 h-4" />
                                </button>
                            </div>

                            <form onSubmit={handleUnblockSubmit} className="space-y-4">
                                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-surface-lighter border border-[var(--hairline-border)]">
                                    <button
                                        type="button"
                                        onClick={() => setUnblockMode('existing')}
                                        className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                                            unblockMode === 'existing'
                                                ? 'bg-amber-500 text-slate-950 shadow-sm'
                                                : 'text-secondary-text hover:text-primary-text'
                                        }`}
                                    >
                                        Use Existing Key
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setUnblockMode('generate')}
                                        className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                                            unblockMode === 'generate'
                                                ? 'bg-amber-500 text-slate-950 shadow-sm'
                                                : 'text-secondary-text hover:text-primary-text'
                                        }`}
                                    >
                                        Auto-Generate
                                    </button>
                                </div>

                                {unblockMode === 'existing' ? (
                                    <div className="space-y-3">
                                        <div>
                                            <label className="block text-xs font-medium text-secondary-text mb-1.5">
                                                Override Code
                                            </label>
                                            <input
                                                type="text"
                                                value={overrideCode}
                                                onChange={(e) => setOverrideCode(e.target.value.toUpperCase())}
                                                placeholder="OVR-XXXXXXXX"
                                                className="input-apple w-full font-mono uppercase tracking-wider text-sm"
                                            />
                                        </div>

                                        {availableCodes.length > 0 && (
                                            <div>
                                                <p className="text-[11px] font-medium text-tertiary-text mb-1.5">
                                                    Available Active Codes
                                                </p>
                                                <div className="max-h-28 overflow-y-auto space-y-1.5">
                                                    {availableCodes.map((c) => (
                                                        <button
                                                            key={c._id}
                                                            type="button"
                                                            onClick={() => setOverrideCode(c.code)}
                                                            className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between text-xs transition-colors ${
                                                                overrideCode === c.code
                                                                    ? 'bg-amber-500/12 border-amber-500/40 text-amber-700 dark:text-amber-300'
                                                                    : 'bg-surface-lighter border-[var(--hairline-border)] text-primary-text hover:border-amber-500/30'
                                                            }`}
                                                        >
                                                            <span className="font-mono font-semibold">{c.code}</span>
                                                            <span className="text-tertiary-text tabular-nums">
                                                                {c.durationDays}d
                                                            </span>
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div>
                                        <label className="block text-xs font-medium text-secondary-text mb-1.5">
                                            Grace Period Duration
                                        </label>
                                        <select
                                            value={durationDays}
                                            onChange={(e) => setDurationDays(Number(e.target.value))}
                                            className="input-apple w-full text-sm"
                                        >
                                            <option value={7}>7 Days (1 Week)</option>
                                            <option value={30}>30 Days (1 Month)</option>
                                            <option value={90}>90 Days (1 Quarter)</option>
                                            <option value={180}>180 Days (6 Months)</option>
                                            <option value={360}>360 Days (1 Year)</option>
                                        </select>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-medium text-secondary-text mb-1.5">
                                        Override Reason
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={unblockReason}
                                        onChange={(e) => setUnblockReason(e.target.value)}
                                        placeholder="e.g., Bank transfer received, awaiting gateway clearance..."
                                        className="input-apple w-full text-sm resize-none"
                                    />
                                </div>

                                <div className="flex items-center gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={closeUnblockModal}
                                        className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-surface-lighter hover:bg-surface border border-[var(--hairline-border)] text-primary-text transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={unblocking}
                                        className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 transition-colors btn-tactile"
                                    >
                                        {unblocking ? 'Unblocking...' : 'Confirm Unblock'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Tenant Details Modal */}
            <AnimatePresence>
                {detailsTenant && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                            onClick={() => setDetailsTenant(null)}
                            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
                            transition={modalTransition}
                            className="relative w-full max-w-3xl max-h-[88vh] overflow-y-auto surface-card p-6 sm:p-7 shadow-2xl z-10 space-y-6"
                        >
                            {/* Modal Header */}
                            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--hairline-border)]">
                                <div className="flex items-center gap-3.5 min-w-0">
                                    <div className="w-11 h-11 rounded-xl bg-amber-500/12 border border-amber-500/25 flex items-center justify-center text-amber-700 dark:text-amber-300 font-semibold text-sm uppercase shrink-0">
                                        {detailsTenant.name?.slice(0, 2) || 'CO'}
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="text-lg font-semibold tracking-tight text-primary-text truncate">
                                            {detailsTenant.name}
                                        </h3>
                                        <p className="text-xs font-mono text-tertiary-text truncate">
                                            {detailsTenant.subdomain}.cooperatives.io
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setDetailsTenant(null)}
                                    className="p-2 rounded-lg text-tertiary-text hover:text-primary-text hover:bg-surface-lighter transition-colors"
                                    aria-label="Close tenant details"
                                >
                                    <FiX className="w-4 h-4" />
                                </button>
                            </div>

                            {/* 4 Detail Sections */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* 1. Subscription & Financials */}
                                <div className="p-4 rounded-xl bg-surface-lighter/60 border border-[var(--hairline-border)] space-y-3">
                                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                                        <FiCreditCard className="w-3.5 h-3.5" />
                                        Subscription & Financials
                                    </div>
                                    <dl className="space-y-2 text-xs">
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Plan Tier</dt>
                                            <dd className="font-semibold uppercase text-primary-text">
                                                {detailsTenant.billing?.tier || 'Starter'}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Billing Status</dt>
                                            <dd className="font-medium capitalize text-primary-text">
                                                {detailsTenant.billing?.subscriptionStatus || 'Active'}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Platform Balance</dt>
                                            <dd className="font-mono tabular-nums text-primary-text">
                                                ₦{(detailsTenant.billing?.platformBalance ?? 0).toLocaleString()}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Rebate Reserve</dt>
                                            <dd className="font-mono tabular-nums text-primary-text">
                                                ₦{(detailsTenant.billing?.rebateReserve ?? 0).toLocaleString()}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Last Billing</dt>
                                            <dd className="tabular-nums text-secondary-text">
                                                {detailsTenant.billing?.lastBillingDate
                                                    ? new Date(detailsTenant.billing.lastBillingDate).toLocaleDateString()
                                                    : '—'}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Next Billing</dt>
                                            <dd className="tabular-nums text-secondary-text">
                                                {detailsTenant.billing?.nextBillingDate
                                                    ? new Date(detailsTenant.billing.nextBillingDate).toLocaleDateString()
                                                    : '—'}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Auto-Bill</dt>
                                            <dd className="text-primary-text">
                                                {detailsTenant.billing?.isAutoBillEnabled
                                                    ? `Enabled (${detailsTenant.billing?.cardLast4 ? `•••• ${detailsTenant.billing.cardLast4}` : 'Card on file'})`
                                                    : 'Disabled'}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>

                                {/* 2. Loan Rules & Settings */}
                                <div className="p-4 rounded-xl bg-surface-lighter/60 border border-[var(--hairline-border)] space-y-3">
                                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                                        <FiSliders className="w-3.5 h-3.5" />
                                        Loan Rules & Settings
                                    </div>
                                    <dl className="space-y-2 text-xs">
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Max Approval Limit</dt>
                                            <dd className="font-mono tabular-nums text-primary-text">
                                                {detailsTenant.settings?.loanRules?.maxApprovalAmount != null
                                                    ? `₦${detailsTenant.settings.loanRules.maxApprovalAmount.toLocaleString()}`
                                                    : 'Unlimited'}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Interest Rate</dt>
                                            <dd className="font-mono tabular-nums text-primary-text">
                                                {detailsTenant.settings?.loanRules?.interestRate ?? 5}%
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Deduct Interest at Source</dt>
                                            <dd className="text-primary-text">
                                                {detailsTenant.settings?.loanRules?.deductInterestAtSource ? 'Yes' : 'No'}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Member Registration</dt>
                                            <dd className="text-primary-text">
                                                {detailsTenant.settings?.registrationOpen !== false ? 'Open' : 'Closed'}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Share Capital Allocation</dt>
                                            <dd className="font-mono tabular-nums text-primary-text">
                                                ₦{(detailsTenant.settings?.paymentAllocation?.shareCapitalAmount ?? 0).toLocaleString()}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Thrift Savings Allocation</dt>
                                            <dd className="font-mono tabular-nums text-primary-text">
                                                ₦{(detailsTenant.settings?.paymentAllocation?.thriftSavingsAmount ?? 0).toLocaleString()}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Capital Mobilization</dt>
                                            <dd className="text-primary-text">
                                                {detailsTenant.settings?.paymentAllocation?.capitalMobilization?.enabled
                                                    ? detailsTenant.settings.paymentAllocation.capitalMobilization.name || 'Enabled'
                                                    : 'Disabled'}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>

                                {/* 3. Branding & Email */}
                                <div className="p-4 rounded-xl bg-surface-lighter/60 border border-[var(--hairline-border)] space-y-3">
                                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                                        <FiMail className="w-3.5 h-3.5" />
                                        Branding & Email
                                    </div>
                                    <dl className="space-y-2 text-xs">
                                        <div className="flex justify-between gap-2 items-center">
                                            <dt className="text-tertiary-text">Primary Color</dt>
                                            <dd className="flex items-center gap-2 font-mono text-primary-text">
                                                <span
                                                    className="w-3.5 h-3.5 rounded-full border border-[var(--hairline-border)]"
                                                    style={{
                                                        backgroundColor:
                                                            detailsTenant.branding?.primaryColor || '#3B82F6',
                                                    }}
                                                />
                                                {detailsTenant.branding?.primaryColor || 'Default'}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2 items-center">
                                            <dt className="text-tertiary-text">Accent Color</dt>
                                            <dd className="flex items-center gap-2 font-mono text-primary-text">
                                                <span
                                                    className="w-3.5 h-3.5 rounded-full border border-[var(--hairline-border)]"
                                                    style={{
                                                        backgroundColor:
                                                            detailsTenant.branding?.accentColor || '#10B981',
                                                    }}
                                                />
                                                {detailsTenant.branding?.accentColor || 'Default'}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Font Family</dt>
                                            <dd className="text-primary-text">
                                                {detailsTenant.branding?.fontFamily || 'System Default'}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Custom Domain</dt>
                                            <dd className="font-mono text-primary-text truncate">
                                                {detailsTenant.customDomain || 'None'}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Sender Name</dt>
                                            <dd className="text-primary-text truncate">
                                                {detailsTenant.emailConfig?.senderName || 'Platform Default'}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Sender Email</dt>
                                            <dd className="font-mono text-primary-text truncate">
                                                {detailsTenant.emailConfig?.senderEmail || 'Platform Default'}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>

                                {/* 4. Bank Details & Info */}
                                <div className="p-4 rounded-xl bg-surface-lighter/60 border border-[var(--hairline-border)] space-y-3">
                                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                        <FiHome className="w-3.5 h-3.5" />
                                        Bank Details & Info
                                    </div>
                                    <dl className="space-y-2 text-xs">
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Bank Name</dt>
                                            <dd className="text-primary-text">
                                                {detailsTenant.bankDetails?.bankName || 'Not set'}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Account Number</dt>
                                            <dd className="font-mono tabular-nums text-primary-text">
                                                {detailsTenant.bankDetails?.accountNumber || 'Not set'}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Account Name</dt>
                                            <dd className="text-primary-text truncate">
                                                {detailsTenant.bankDetails?.accountName || 'Not set'}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Created</dt>
                                            <dd className="tabular-nums text-secondary-text">
                                                {new Date(detailsTenant.createdAt).toLocaleString()}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-tertiary-text">Tenant Status</dt>
                                            <dd
                                                className={`font-semibold capitalize ${
                                                    detailsTenant.status === 'active'
                                                        ? 'text-emerald-600 dark:text-emerald-400'
                                                        : 'text-red-600 dark:text-red-400'
                                                }`}
                                            >
                                                {detailsTenant.status}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>
                            </div>

                            {/* Actions Panel */}
                            <div className="pt-4 border-t border-[var(--hairline-border)] flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-2 text-xs text-tertiary-text">
                                    <FiShield className="w-4 h-4 text-amber-500" />
                                    <span>Super admin actions take effect immediately.</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2.5">
                                    {detailsTenant.billing?.subscriptionStatus === 'suspended' && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const t = detailsTenant;
                                                setDetailsTenant(null);
                                                openUnblockModal(t);
                                            }}
                                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors btn-tactile"
                                        >
                                            <FiKey className="w-3.5 h-3.5" />
                                            Billing Override
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => toggleStatus(detailsTenant._id, detailsTenant.status)}
                                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors btn-tactile ${
                                            detailsTenant.status === 'active'
                                                ? 'bg-red-500/10 hover:bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/25'
                                                : 'bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                                        }`}
                                    >
                                        {detailsTenant.status === 'active' ? (
                                            <>
                                                <FiAlertTriangle className="w-3.5 h-3.5" />
                                                Suspend Cooperative
                                            </>
                                        ) : (
                                            <>
                                                <FiCheckCircle className="w-3.5 h-3.5" />
                                                Activate Cooperative
                                            </>
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDetailsTenant(null)}
                                        className="px-4 py-2 rounded-xl text-xs font-medium bg-surface-lighter hover:bg-surface border border-[var(--hairline-border)] text-primary-text transition-colors"
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
