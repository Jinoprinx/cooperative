'use client';

import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
    FiKey,
    FiPlus,
    FiCopy,
    FiCheck,
    FiTrash2,
    FiX,
    FiClock,
    FiGlobe,
    FiShield,
} from 'react-icons/fi';

interface TenantRef {
    _id: string;
    name: string;
    subdomain?: string;
}

interface CreatorRef {
    firstName?: string;
    lastName?: string;
    email?: string;
}

interface OverrideCodeItem {
    _id: string;
    code: string;
    status: 'active' | 'used' | 'revoked';
    durationDays: number;
    reason?: string;
    createdAt: string;
    usedAt?: string;
    tenantId?: TenantRef | null;
    usedByTenant?: TenantRef | null;
    createdBy?: CreatorRef | null;
}

export default function SuperAdminOverrideCodesPage() {
    const [codes, setCodes] = useState<OverrideCodeItem[]>([]);
    const [tenants, setTenants] = useState<TenantRef[]>([]);
    const [loading, setLoading] = useState(true);
    const [copiedCode, setCopiedCode] = useState<string | null>(null);
    const shouldReduceMotion = useReducedMotion();

    // Generate Modal State
    const [showModal, setShowModal] = useState(false);
    const [selectedTenantId, setSelectedTenantId] = useState('');
    const [durationDays, setDurationDays] = useState(30);
    const [reason, setReason] = useState('');
    const [generating, setGenerating] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            const headers = { Authorization: `Bearer ${token}` };

            const [codesRes, tenantsRes] = await Promise.all([
                axios.get(`${process.env.NEXT_PUBLIC_API_URL}/super-admin/override-codes`, { headers }),
                axios.get(`${process.env.NEXT_PUBLIC_API_URL}/super-admin/tenants`, { headers }),
            ]);

            setCodes(codesRes.data);
            setTenants(tenantsRes.data);
        } catch (error) {
            console.error('Error fetching override codes:', error);
            toast.error('Failed to load override codes');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        setGenerating(true);

        try {
            const token = localStorage.getItem('token');
            await axios.post(
                `${process.env.NEXT_PUBLIC_API_URL}/super-admin/override-codes`,
                {
                    tenantId: selectedTenantId || undefined,
                    durationDays,
                    reason,
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            toast.success('Override code generated');
            setShowModal(false);
            setSelectedTenantId('');
            setDurationDays(30);
            setReason('');
            fetchData();
        } catch (error: unknown) {
            const err = error as { response?: { data?: { message?: string } } };
            toast.error(err.response?.data?.message || 'Failed to generate code');
        } finally {
            setGenerating(false);
        }
    };

    const handleRevoke = async (codeId: string, codeString: string) => {
        if (
            !window.confirm(
                `Are you sure you want to revoke the code "${codeString}"? It will no longer be usable.`
            )
        ) {
            return;
        }

        try {
            const token = localStorage.getItem('token');
            await axios.post(
                `${process.env.NEXT_PUBLIC_API_URL}/super-admin/override-codes/${codeId}/revoke`,
                {},
                { headers: { Authorization: `Bearer ${token}` } }
            );
            toast.success('Code revoked');
            fetchData();
        } catch (error) {
            console.error('Error revoking code:', error);
            toast.error('Failed to revoke code');
        }
    };

    const handleCopy = (codeText: string) => {
        navigator.clipboard.writeText(codeText);
        setCopiedCode(codeText);
        toast.success('Code copied to clipboard');
        setTimeout(() => setCopiedCode(null), 2000);
    };

    const activeCount = codes.filter((c) => c.status === 'active').length;
    const usedCount = codes.filter((c) => c.status === 'used').length;

    const modalTransition = shouldReduceMotion
        ? { duration: 0 }
        : { type: 'spring' as const, bounce: 0, duration: 0.25 };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-primary-text">
                        Override Codes
                    </h1>
                    <p className="text-sm text-secondary-text mt-1">
                        Create, assign, and revoke single-use billing grace override keys for cooperatives.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setShowModal(true)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors btn-tactile shrink-0"
                >
                    <FiPlus className="w-4 h-4" />
                    Generate Override Key
                </button>
            </div>

            {/* Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="surface-card p-5 flex items-center justify-between">
                    <div>
                        <p className="text-xs font-medium text-secondary-text">Active Keys</p>
                        <p className="text-2xl font-semibold text-primary-text tabular-nums mt-1">
                            {activeCount}
                        </p>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                        <FiKey className="w-4 h-4" />
                    </div>
                </div>
                <div className="surface-card p-5 flex items-center justify-between">
                    <div>
                        <p className="text-xs font-medium text-secondary-text">Redeemed Keys</p>
                        <p className="text-2xl font-semibold text-primary-text tabular-nums mt-1">
                            {usedCount}
                        </p>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
                        <FiClock className="w-4 h-4" />
                    </div>
                </div>
                <div className="surface-card p-5 flex items-center justify-between">
                    <div>
                        <p className="text-xs font-medium text-secondary-text">Total Issued</p>
                        <p className="text-2xl font-semibold text-primary-text tabular-nums mt-1">
                            {codes.length}
                        </p>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
                        <FiShield className="w-4 h-4" />
                    </div>
                </div>
            </div>

            {/* Codes Log Table */}
            <div className="surface-card overflow-hidden">
                <div className="px-5 py-4 border-b border-[var(--hairline-border)] flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-primary-text">Override Key Ledger</h2>
                    <span className="text-xs text-tertiary-text tabular-nums">
                        {codes.length} {codes.length === 1 ? 'record' : 'records'}
                    </span>
                </div>

                {/* Desktop Table */}
                <div className="hidden lg:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-[11px] font-semibold uppercase tracking-wider text-tertiary-text">
                                <th className="py-3.5 px-5">Code</th>
                                <th className="py-3.5 px-5">Target Cooperative</th>
                                <th className="py-3.5 px-5">Grace Duration</th>
                                <th className="py-3.5 px-5">Issued By</th>
                                <th className="py-3.5 px-5">Status</th>
                                <th className="py-3.5 px-5">Notes / Redemption</th>
                                <th className="py-3.5 px-5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--hairline-border)]">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="py-12 text-center text-sm text-secondary-text">
                                        Loading override codes...
                                    </td>
                                </tr>
                            ) : codes.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-12 text-center text-sm text-secondary-text">
                                        No override codes generated yet.
                                    </td>
                                </tr>
                            ) : (
                                codes.map((c) => (
                                    <tr key={c._id} className="hover:bg-surface-lighter/50 transition-colors">
                                        <td className="py-4 px-5">
                                            <div className="flex items-center gap-2">
                                                <code className="px-2.5 py-1 rounded-lg bg-surface-lighter border border-[var(--hairline-border)] font-mono text-xs font-semibold text-amber-700 dark:text-amber-300 tracking-wider">
                                                    {c.code}
                                                </code>
                                                {c.status === 'active' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopy(c.code)}
                                                        className="p-1.5 rounded-lg text-tertiary-text hover:text-primary-text hover:bg-surface-lighter transition-colors"
                                                        title="Copy code"
                                                        aria-label={`Copy ${c.code}`}
                                                    >
                                                        {copiedCode === c.code ? (
                                                            <FiCheck className="w-3.5 h-3.5 text-emerald-500" />
                                                        ) : (
                                                            <FiCopy className="w-3.5 h-3.5" />
                                                        )}
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                        <td className="py-4 px-5">
                                            {c.tenantId ? (
                                                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-text">
                                                    <FiGlobe className="w-3.5 h-3.5 text-tertiary-text" />
                                                    {c.tenantId.name}
                                                </span>
                                            ) : (
                                                <span className="text-xs font-medium text-tertiary-text">
                                                    Universal (Any Cooperative)
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-4 px-5 text-xs font-medium text-primary-text tabular-nums">
                                            {c.durationDays} Days
                                        </td>
                                        <td className="py-4 px-5 text-xs text-secondary-text">
                                            {c.createdBy
                                                ? `${c.createdBy.firstName || ''} ${c.createdBy.lastName || ''}`.trim() ||
                                                  c.createdBy.email
                                                : 'Super Admin'}
                                        </td>
                                        <td className="py-4 px-5">
                                            <span
                                                className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium border capitalize ${
                                                    c.status === 'active'
                                                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                                                        : c.status === 'used'
                                                        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
                                                        : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
                                                }`}
                                            >
                                                {c.status}
                                            </span>
                                        </td>
                                        <td className="py-4 px-5 text-xs text-secondary-text max-w-xs">
                                            {c.status === 'used' && c.usedByTenant ? (
                                                <div>
                                                    <p className="font-medium text-primary-text truncate">
                                                        Used by {c.usedByTenant.name}
                                                    </p>
                                                    {c.usedAt && (
                                                        <p className="text-[11px] text-tertiary-text tabular-nums">
                                                            {new Date(c.usedAt).toLocaleDateString()}
                                                        </p>
                                                    )}
                                                </div>
                                            ) : c.reason ? (
                                                <span className="truncate block">{c.reason}</span>
                                            ) : (
                                                <span className="text-tertiary-text">—</span>
                                            )}
                                        </td>
                                        <td className="py-4 px-5 text-right">
                                            {c.status === 'active' ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleRevoke(c._id, c.code)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/10 hover:bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/20 transition-colors btn-tactile"
                                                >
                                                    <FiTrash2 className="w-3.5 h-3.5" />
                                                    Revoke
                                                </button>
                                            ) : (
                                                <span className="text-xs text-tertiary-text">—</span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Mobile & Tablet List */}
                <div className="lg:hidden divide-y divide-[var(--hairline-border)]">
                    {loading ? (
                        <div className="p-8 text-center text-sm text-secondary-text">
                            Loading override codes...
                        </div>
                    ) : codes.length === 0 ? (
                        <div className="p-8 text-center text-sm text-secondary-text">
                            No override codes generated yet.
                        </div>
                    ) : (
                        codes.map((c) => (
                            <div key={c._id} className="p-4 sm:p-5 space-y-3">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                        <code className="px-2.5 py-1 rounded-lg bg-surface-lighter border border-[var(--hairline-border)] font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
                                            {c.code}
                                        </code>
                                        {c.status === 'active' && (
                                            <button
                                                type="button"
                                                onClick={() => handleCopy(c.code)}
                                                className="p-1.5 rounded-lg text-tertiary-text hover:text-primary-text bg-surface-lighter"
                                                aria-label={`Copy ${c.code}`}
                                            >
                                                {copiedCode === c.code ? (
                                                    <FiCheck className="w-3.5 h-3.5 text-emerald-500" />
                                                ) : (
                                                    <FiCopy className="w-3.5 h-3.5" />
                                                )}
                                            </button>
                                        )}
                                    </div>
                                    <span
                                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border capitalize ${
                                            c.status === 'active'
                                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                                                : c.status === 'used'
                                                ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
                                                : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
                                        }`}
                                    >
                                        {c.status}
                                    </span>
                                </div>

                                <div className="text-xs text-secondary-text space-y-1">
                                    <p>
                                        Target:{' '}
                                        <strong className="text-primary-text">
                                            {c.tenantId ? c.tenantId.name : 'Universal (Any Cooperative)'}
                                        </strong>
                                    </p>
                                    <p className="tabular-nums">Duration: {c.durationDays} Days</p>
                                    {c.reason && <p className="text-tertiary-text">{c.reason}</p>}
                                </div>

                                {c.status === 'active' && (
                                    <button
                                        type="button"
                                        onClick={() => handleRevoke(c._id, c.code)}
                                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20"
                                    >
                                        <FiTrash2 className="w-3.5 h-3.5" />
                                        Revoke Code
                                    </button>
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Generate Code Modal */}
            <AnimatePresence>
                {showModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
                            onClick={() => setShowModal(false)}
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
                                            Generate Override Key
                                        </h3>
                                        <p className="text-xs text-secondary-text">
                                            Single-use billing grace key
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="p-1.5 rounded-lg text-tertiary-text hover:text-primary-text hover:bg-surface-lighter transition-colors"
                                    aria-label="Close modal"
                                >
                                    <FiX className="w-4 h-4" />
                                </button>
                            </div>

                            <form onSubmit={handleGenerate} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-medium text-secondary-text mb-1.5">
                                        Target Cooperative (Optional)
                                    </label>
                                    <select
                                        value={selectedTenantId}
                                        onChange={(e) => setSelectedTenantId(e.target.value)}
                                        className="input-apple w-full text-sm"
                                    >
                                        <option value="">Universal — Any Cooperative</option>
                                        {tenants.map((t) => (
                                            <option key={t._id} value={t._id}>
                                                {t.name} ({t.subdomain})
                                            </option>
                                        ))}
                                    </select>
                                </div>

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

                                <div className="p-3.5 rounded-xl bg-amber-500/8 border border-amber-500/20 text-xs text-secondary-text space-y-1">
                                    <p className="font-semibold text-amber-700 dark:text-amber-300">
                                        Key Scope Preview
                                    </p>
                                    <p>
                                        Valid for{' '}
                                        <strong className="text-primary-text">
                                            {selectedTenantId
                                                ? tenants.find((t) => t._id === selectedTenantId)?.name ||
                                                  'selected cooperative'
                                                : 'any cooperative'}
                                        </strong>{' '}
                                        for <strong className="text-primary-text">{durationDays} days</strong> upon
                                        redemption.
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-secondary-text mb-1.5">
                                        Reason / Reference Note
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={reason}
                                        onChange={(e) => setReason(e.target.value)}
                                        placeholder="e.g., Manual wire payment verification or enterprise grace period"
                                        className="input-apple w-full text-sm resize-none"
                                    />
                                </div>

                                <div className="flex items-center gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowModal(false)}
                                        className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-surface-lighter hover:bg-surface border border-[var(--hairline-border)] text-primary-text transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={generating}
                                        className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 transition-colors btn-tactile"
                                    >
                                        {generating ? 'Generating...' : 'Generate Key'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
