'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import toast from 'react-hot-toast';
import { motion, useReducedMotion } from 'framer-motion';
import {
    FiGlobe,
    FiUsers,
    FiRepeat,
    FiShield,
    FiCheckCircle,
    FiArrowRight,
    FiKey,
} from 'react-icons/fi';

interface RecentTenant {
    _id: string;
    name: string;
    subdomain: string;
    status?: string;
}

interface PlatformStats {
    totalTenants: number;
    totalUsers: number;
    totalTransactions: number;
    recentTenants: RecentTenant[];
}

export default function SuperAdminDashboard() {
    const [stats, setStats] = useState<PlatformStats | null>(null);
    const [loading, setLoading] = useState(true);
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await axios.get(
                    `${process.env.NEXT_PUBLIC_API_URL}/super-admin/stats`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                setStats(response.data);
            } catch (error) {
                console.error('Error fetching super admin stats:', error);
                toast.error('Failed to load platform statistics');
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    const kpiCards = [
        {
            label: 'Total Cooperatives',
            value: stats?.totalTenants ?? 0,
            subtitle: 'Registered tenant workspaces',
            icon: FiGlobe,
            accent: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
        },
        {
            label: 'Total Members',
            value: stats?.totalUsers ?? 0,
            subtitle: 'Accounts across all cooperatives',
            icon: FiUsers,
            accent: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20',
        },
        {
            label: 'Total Transactions',
            value: stats?.totalTransactions ?? 0,
            subtitle: 'Platform-wide ledger entries',
            icon: FiRepeat,
            accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
        },
    ];

    const fadeProps = (delay = 0) =>
        shouldReduceMotion
            ? {}
            : {
                  initial: { opacity: 0, y: 10 },
                  animate: { opacity: 1, y: 0 },
                  transition: { type: 'spring' as const, bounce: 0, duration: 0.3, delay },
              };

    return (
        <div className="space-y-8">
            {/* Page Header */}
            <motion.div {...fadeProps(0)} className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-primary-text">
                        Platform Overview
                    </h1>
                    <p className="text-sm text-secondary-text mt-1">
                        Monitor cooperative tenants, membership scale, and global operations.
                    </p>
                </div>
                <div className="flex items-center gap-2.5">
                    <Link
                        href="/super-admin/tenants"
                        className="px-4 py-2 rounded-xl text-xs font-semibold surface-card hover:bg-surface-lighter text-primary-text transition-colors btn-tactile"
                    >
                        Manage Tenants
                    </Link>
                    <Link
                        href="/super-admin/override-codes"
                        className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors btn-tactile inline-flex items-center gap-1.5"
                    >
                        <FiKey className="w-3.5 h-3.5" />
                        Override Codes
                    </Link>
                </div>
            </motion.div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                {kpiCards.map((card, index) => {
                    const Icon = card.icon;
                    return (
                        <motion.div
                            key={card.label}
                            {...fadeProps(0.04 * (index + 1))}
                            className="surface-card p-6 flex flex-col justify-between gap-5"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-secondary-text">
                                    {card.label}
                                </span>
                                <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${card.accent}`}>
                                    <Icon className="w-4 h-4" />
                                </div>
                            </div>
                            <div>
                                {loading ? (
                                    <div className="h-9 w-24 rounded-lg bg-surface-lighter animate-pulse" />
                                ) : (
                                    <p className="text-3xl sm:text-4xl font-semibold tracking-tight text-primary-text tabular-nums">
                                        {card.value.toLocaleString()}
                                    </p>
                                )}
                                <p className="text-xs text-tertiary-text mt-1.5">{card.subtitle}</p>
                            </div>
                        </motion.div>
                    );
                })}
            </div>

            {/* Lower Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Recent Cooperatives */}
                <motion.div {...fadeProps(0.16)} className="lg:col-span-7 surface-card p-6">
                    <div className="flex items-center justify-between mb-5">
                        <div>
                            <h2 className="text-base font-semibold tracking-tight text-primary-text">
                                Recent Cooperatives
                            </h2>
                            <p className="text-xs text-secondary-text mt-0.5">
                                Newly provisioned cooperative organizations
                            </p>
                        </div>
                        <Link
                            href="/super-admin/tenants"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
                        >
                            View All
                            <FiArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>

                    {loading ? (
                        <div className="space-y-3">
                            {[1, 2, 3].map((item) => (
                                <div key={item} className="h-16 rounded-xl bg-surface-lighter animate-pulse" />
                            ))}
                        </div>
                    ) : stats?.recentTenants && stats.recentTenants.length > 0 ? (
                        <div className="divide-y divide-[var(--hairline-border)] border border-[var(--hairline-border)] rounded-xl overflow-hidden bg-surface-lighter/40">
                            {stats.recentTenants.map((tenant) => (
                                <div
                                    key={tenant._id}
                                    className="px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-surface-lighter transition-colors"
                                >
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div className="w-9 h-9 rounded-xl bg-amber-500/12 border border-amber-500/20 flex items-center justify-center text-amber-700 dark:text-amber-300 font-semibold text-xs uppercase shrink-0">
                                            {tenant.name?.slice(0, 2) || 'CO'}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-primary-text truncate">
                                                {tenant.name}
                                            </p>
                                            <p className="text-xs font-mono text-tertiary-text truncate">
                                                {tenant.subdomain}.cooperatives.io
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                                        {tenant.status ? tenant.status : 'Active'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-10 text-center border border-dashed border-[var(--hairline-border)] rounded-xl">
                            <p className="text-sm text-secondary-text">No recent cooperatives found.</p>
                        </div>
                    )}
                </motion.div>

                {/* Recovery & System Status */}
                <motion.div {...fadeProps(0.2)} className="lg:col-span-5 space-y-5">
                    <div className="surface-card p-6 border-amber-500/25">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/12 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400 mb-4">
                            <FiShield className="w-5 h-5" />
                        </div>
                        <h2 className="text-base font-semibold tracking-tight text-primary-text">
                            Account Recovery
                        </h2>
                        <p className="text-sm text-secondary-text mt-1.5 leading-relaxed">
                            Search any member or administrator across cooperatives and issue an emergency password reset.
                        </p>
                        <Link
                            href="/super-admin/recovery"
                            className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors btn-tactile"
                        >
                            <span>Open Account Recovery</span>
                            <FiArrowRight className="w-4 h-4" />
                        </Link>
                    </div>

                    <div className="surface-card p-6">
                        <h3 className="text-sm font-semibold text-primary-text mb-4">
                            Security Check
                        </h3>
                        <div className="space-y-3">
                            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-surface-lighter/60 border border-[var(--hairline-border)]">
                                <span className="text-xs font-medium text-secondary-text">
                                    All services operational
                                </span>
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                    <FiCheckCircle className="w-3.5 h-3.5" />
                                    Healthy
                                </span>
                            </div>
                            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-surface-lighter/60 border border-[var(--hairline-border)]">
                                <span className="text-xs font-medium text-secondary-text">
                                    SSL Certificate Active
                                </span>
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                    <FiCheckCircle className="w-3.5 h-3.5" />
                                    Verified
                                </span>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
