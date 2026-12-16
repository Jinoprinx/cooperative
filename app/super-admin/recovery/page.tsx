'use client';

import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
    FiSearch,
    FiKey,
    FiUser,
    FiCheckCircle,
    FiArrowLeft,
    FiShield,
    FiAward,
    FiAlertTriangle,
} from 'react-icons/fi';

interface SearchUserResult {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    role: string;
    isMainAdmin?: boolean;
    isManual?: boolean;
    isActive?: boolean;
    isDeleted?: boolean;
    status?: string;
    tenantId?: {
        _id?: string;
        name?: string;
        subdomain?: string;
    } | null;
}

export default function SuperAdminRecoveryPage() {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchUserResult[]>([]);
    const [searching, setSearching] = useState(false);
    const [selectedUser, setSelectedUser] = useState<SearchUserResult | null>(null);
    const [newPassword, setNewPassword] = useState('');
    const [resetting, setResetting] = useState(false);
    const [promotingMainAdmin, setPromotingMainAdmin] = useState(false);
    const shouldReduceMotion = useReducedMotion();

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;

        setSearching(true);
        setSelectedUser(null);
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(
                `${process.env.NEXT_PUBLIC_API_URL}/super-admin/users/search`,
                {
                    params: { query },
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            setResults(response.data);
            if (response.data.length === 0) {
                toast.error('No members found matching that criteria');
            }
        } catch (error) {
            console.error('Error searching users:', error);
            toast.error('Search failed');
        } finally {
            setSearching(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedUser) return;
        if (!newPassword || newPassword.length < 8) {
            toast.error('Password must be at least 8 characters');
            return;
        }

        setResetting(true);
        try {
            const token = localStorage.getItem('token');
            await axios.post(
                `${process.env.NEXT_PUBLIC_API_URL}/super-admin/users/${selectedUser._id}/reset-password`,
                { newPassword },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            toast.success('Member password successfully updated');
            setSelectedUser(null);
            setNewPassword('');
        } catch (error: unknown) {
            const err = error as { response?: { data?: { message?: string } } };
            toast.error(err.response?.data?.message || 'Password reset failed');
        } finally {
            setResetting(false);
        }
    };

    const handleAssignMainAdmin = async () => {
        if (!selectedUser) return;
        const coopLabel = selectedUser.tenantId?.name || 'their cooperative';
        const confirmed = window.confirm(
            `Designate ${selectedUser.firstName} ${selectedUser.lastName} (${selectedUser.email}) as the active Main Administrator of ${coopLabel}? Any other Main Admin flag in that cooperative will be transferred to this account.`
        );
        if (!confirmed) return;

        setPromotingMainAdmin(true);
        try {
            const token = localStorage.getItem('token');
            const response = await axios.post(
                `${process.env.NEXT_PUBLIC_API_URL}/super-admin/users/${selectedUser._id}/make-main-admin`,
                {},
                { headers: { Authorization: `Bearer ${token}` } }
            );
            const updated: SearchUserResult = response.data.user;
            setSelectedUser(updated);
            setResults((prev) =>
                prev.map((u) => {
                    if (u._id === updated._id) return updated;
                    if (
                        updated.tenantId?._id &&
                        u.tenantId?._id === updated.tenantId._id &&
                        u.isMainAdmin
                    ) {
                        return { ...u, isMainAdmin: false };
                    }
                    return u;
                })
            );
            toast.success(response.data.message || 'Main Admin restored successfully');
        } catch (error: unknown) {
            const err = error as { response?: { data?: { message?: string } } };
            toast.error(err.response?.data?.message || 'Failed to assign Main Admin');
        } finally {
            setPromotingMainAdmin(false);
        }
    };

    const panelTransition = shouldReduceMotion
        ? { duration: 0 }
        : { type: 'spring' as const, bounce: 0, duration: 0.25 };

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-primary-text">
                    Account &amp; Governance Recovery
                </h1>
                <p className="text-sm text-secondary-text mt-1">
                    Locate any member or cooperative administrator to issue a direct password override or restore Main Admin control of an orphaned cooperative.
                </p>
            </div>

            {/* Global Search Card */}
            <form onSubmit={handleSearch} className="surface-card p-5 sm:p-6">
                <label className="block text-xs font-medium text-secondary-text mb-2">
                    Search Member Directory
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <FiSearch className="w-4 h-4 text-tertiary-text absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            placeholder="Search by email, phone number, or full name..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            className="input-apple w-full !pl-10 !py-2.5 text-sm"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={searching}
                        className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 transition-colors btn-tactile shrink-0"
                    >
                        {searching ? 'Searching...' : 'Find Member'}
                    </button>
                </div>
            </form>

            {/* Results or Selected User Reset Form */}
            <AnimatePresence mode="wait">
                {selectedUser ? (
                    <motion.div
                        key="selected-user"
                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={panelTransition}
                        className="surface-card p-6 border-amber-500/30 space-y-6"
                    >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--hairline-border)]">
                            <div className="flex items-center gap-3.5">
                                <div className="w-11 h-11 rounded-xl bg-amber-500/12 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                                    <FiUser className="w-5 h-5" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h2 className="text-base font-semibold text-primary-text">
                                            {selectedUser.firstName} {selectedUser.lastName}
                                        </h2>
                                        {selectedUser.isMainAdmin && (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400">
                                                <FiAward className="w-3 h-3" />
                                                Main Admin
                                            </span>
                                        )}
                                        {selectedUser.isDeleted && (
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-500/10 border border-red-500/25 text-red-500">
                                                Soft-Deleted
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-secondary-text">
                                        {selectedUser.tenantId?.name || 'Platform Global'} ·{' '}
                                        <span className="uppercase font-medium text-amber-600 dark:text-amber-400">
                                            {selectedUser.role}
                                        </span>
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedUser(null)}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary-text hover:text-primary-text transition-colors"
                            >
                                <FiArrowLeft className="w-3.5 h-3.5" />
                                Back to results
                            </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div className="p-3.5 rounded-xl bg-surface-lighter/70 border border-[var(--hairline-border)]">
                                <p className="text-tertiary-text mb-1">Email Address</p>
                                <p className="font-mono text-primary-text truncate">{selectedUser.email}</p>
                            </div>
                            <div className="p-3.5 rounded-xl bg-surface-lighter/70 border border-[var(--hairline-border)]">
                                <p className="text-tertiary-text mb-1">Phone Number</p>
                                <p className="font-mono text-primary-text tabular-nums">
                                    {selectedUser.phoneNumber || 'Not provided'}
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleResetPassword} className="space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-secondary-text mb-1.5">
                                    New Temporary Password (min 8 characters)
                                </label>
                                <div className="relative">
                                    <FiKey className="w-4 h-4 text-tertiary-text absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    <input
                                        type="text"
                                        placeholder="Enter temporary password..."
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        className="input-apple w-full !pl-10 !py-2.5 text-sm font-mono"
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={resetting}
                                className="w-full py-2.5 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 transition-colors btn-tactile inline-flex items-center justify-center gap-2"
                            >
                                <FiCheckCircle className="w-4 h-4" />
                                {resetting ? 'Updating Password...' : 'Reset Member Password'}
                            </button>
                        </form>

                        {selectedUser.role !== 'super-admin' && selectedUser.tenantId && (
                            <div className="pt-5 border-t border-[var(--hairline-border)] space-y-3">
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <h3 className="text-sm font-semibold text-primary-text flex items-center gap-1.5">
                                            <FiAward className="w-4 h-4 text-emerald-500" />
                                            Cooperative Main Admin Governance
                                        </h3>
                                        <p className="text-xs text-secondary-text mt-0.5">
                                            Restore a locked-out or archived Main Admin, or designate this member as the authoritative Main Admin for{' '}
                                            <strong className="text-primary-text">
                                                {selectedUser.tenantId.name}
                                            </strong>
                                            .
                                        </p>
                                    </div>
                                </div>

                                {(selectedUser.isDeleted ||
                                    selectedUser.isActive === false ||
                                    (selectedUser.isMainAdmin && selectedUser.role !== 'admin')) && (
                                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 flex items-start gap-2.5 text-xs text-red-500">
                                        <FiAlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                        <span>
                                            Governance anomaly detected on this account (demoted or archived). Restoring as Main Admin will reactivate the account and reinstate full admin permissions.
                                        </span>
                                    </div>
                                )}

                                {selectedUser.isManual ? (
                                    <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
                                        Manual (offline) accounts without digital credentials cannot be assigned as Main Admin.
                                    </p>
                                ) : selectedUser.isMainAdmin &&
                                  selectedUser.role === 'admin' &&
                                  !selectedUser.isDeleted &&
                                  selectedUser.isActive !== false ? (
                                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                                        <FiCheckCircle className="w-4 h-4 shrink-0" />
                                        This account is currently the active Main Admin of{' '}
                                        {selectedUser.tenantId.name}.
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={promotingMainAdmin}
                                        onClick={handleAssignMainAdmin}
                                        className="w-full py-2.5 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white transition-colors btn-tactile inline-flex items-center justify-center gap-2"
                                    >
                                        <FiAward className="w-4 h-4" />
                                        {promotingMainAdmin
                                            ? 'Restoring Main Admin...'
                                            : `Restore / Designate as Main Admin`}
                                    </button>
                                )}
                            </div>
                        )}
                    </motion.div>
                ) : results.length > 0 ? (
                    <motion.div
                        key="search-results"
                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={panelTransition}
                        className="surface-card overflow-hidden"
                    >
                        <div className="px-5 py-3.5 border-b border-[var(--hairline-border)] flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wider text-tertiary-text">
                                Search Matches
                            </span>
                            <span className="text-xs text-tertiary-text tabular-nums">
                                {results.length} found
                            </span>
                        </div>
                        <div className="divide-y divide-[var(--hairline-border)]">
                            {results.map((u) => (
                                <button
                                    key={u._id}
                                    type="button"
                                    onClick={() => setSelectedUser(u)}
                                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-lighter/60 transition-colors group"
                                >
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                                            <FiUser className="w-4 h-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-primary-text truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                                                {u.firstName} {u.lastName}
                                            </p>
                                            <p className="text-xs text-secondary-text truncate">
                                                {u.email} · {u.tenantId?.name || 'Platform Global'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        {u.isMainAdmin && (
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400">
                                                Main Admin
                                            </span>
                                        )}
                                        {u.isDeleted && (
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-500/10 border border-red-500/25 text-red-500">
                                                Archived
                                            </span>
                                        )}
                                        <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-surface-lighter border border-[var(--hairline-border)] text-secondary-text uppercase">
                                            {u.role}
                                        </span>
                                        <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                                            Select
                                        </span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </motion.div>
                ) : (
                    <motion.div
                        key="empty-state"
                        initial={{ opacity: 1 }}
                        animate={{ opacity: 1 }}
                        className="surface-card p-10 text-center"
                    >
                        <div className="w-11 h-11 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] flex items-center justify-center text-tertiary-text mx-auto mb-3">
                            <FiShield className="w-5 h-5" />
                        </div>
                        <p className="text-sm font-medium text-primary-text">
                            Ready to recover an account
                        </p>
                        <p className="text-xs text-secondary-text mt-1">
                            Enter a member&apos;s email, phone number, or full name above to begin.
                        </p>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
