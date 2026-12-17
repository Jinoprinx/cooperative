'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import {
  FiSearch,
  FiUserPlus,
  FiTrash2,
  FiShield,
  FiClock,
  FiX,
  FiRepeat,
  FiKey,
  FiCopy,
  FiCheck,
  FiMail,
  FiAlertTriangle,
  FiLock,
  FiAward,
} from 'react-icons/fi';
import { useAuth } from '@/app/context/AuthContext';
import axios from 'axios';
import { Member } from '@/app/types';
import Link from 'next/link';
import { OFFICER_TITLES, formatOfficerTitle } from '@/app/lib/accountingApi';

export default function Members() {
  const shouldReduceMotion = useReducedMotion();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [members, setMembers] = useState<Member[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMember, setNewMember] = useState({
    firstName: '',
    lastName: '',
    accountNumber: '',
    joinDate: '',
    accountBalance: 0,
    phoneNumber: '',
    email: '',
  });
  const [loading, setLoading] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const router = useRouter();
  const { user, isMainAdmin, updateSession } = useAuth();
  const currentUserId = String(user?._id || user?.id || '');

  const [showSuretyModal, setShowSuretyModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [suretyHistory, setSuretyHistory] = useState<any[]>([]);
  const [loadingSurety, setLoadingSurety] = useState(false);

  const [showAccessRoleModal, setShowAccessRoleModal] = useState(false);
  const [memberForAccessChange, setMemberForAccessChange] = useState<Member | null>(null);
  const [updatingAccessRole, setUpdatingAccessRole] = useState(false);
  const [accessRoleError, setAccessRoleError] = useState<string | null>(null);
  const [issuedCredentials, setIssuedCredentials] = useState<{
    memberName: string;
    memberIdentifier?: string;
    newAccessRole: 'Manual Member' | 'Regular Member';
    isManual: boolean;
    loginIdentifier: string;
    email: string | null;
    phoneNumber: string | null;
    temporaryPassword: string;
    emailSent: boolean;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<'password' | 'all' | null>(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<string | null>(null);

  const [memberForAdminToggle, setMemberForAdminToggle] = useState<Member | null>(null);
  const [togglingAdminRole, setTogglingAdminRole] = useState(false);

  const [memberForOwnershipTransfer, setMemberForOwnershipTransfer] = useState<Member | null>(null);
  const [transferConfirmPhrase, setTransferConfirmPhrase] = useState('');
  const [transferPassword, setTransferPassword] = useState('');
  const [postTransferRole, setPostTransferRole] = useState<'admin' | 'member'>('admin');
  const [transferringOwnership, setTransferringOwnership] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/admin/members`, {
          params: { page, limit: 10, search: debouncedSearchQuery },
          headers: { Authorization: `Bearer ${token}` },
        });
        setMembers(response.data.members || []);
        setTotalPages(response.data.totalPages || 1);
      } catch (error) {
        console.error('Error fetching members:', error);
      } finally {
        setLoading(false);
        setInitialLoading(false);
      }
    };
    fetchMembers();
  }, [page, debouncedSearchQuery]);

  const filteredMembers = members;

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const memberToAdd = { ...newMember, accountBalance: Number(newMember.accountBalance) };
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/members`,
        memberToAdd,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMembers(prev => [...prev, response.data.member]);
      setNewMember({
        firstName: '',
        lastName: '',
        accountNumber: '',
        joinDate: '',
        accountBalance: 0,
        phoneNumber: '',
        email: '',
      });
      setShowAddModal(false);
      toast.success('Member enrolled successfully.');
    } catch (error: any) {
      console.error('Error adding member:', error);
      toast.error(
        error.response?.data?.message ||
        'Failed to enrol member. Please check your connection and try again.'
      );
    }
  };

  const handleDeleteClick = (member: Member) => {
    if (member.isMainAdmin || (currentUserId && String(member._id) === currentUserId)) {
      toast.error(
        'The Main Admin account cannot be removed. Transfer Main Admin ownership to another active member first.'
      );
      return;
    }
    setMemberToDelete(member._id);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!memberToDelete) return;
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${process.env.NEXT_PUBLIC_API_URL}/admin/members/${memberToDelete}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMembers(prev => prev.filter(member => member._id !== memberToDelete));
      setShowDeleteModal(false);
      setMemberToDelete(null);
      toast.success('Member removed.');
    } catch (error: any) {
      console.error('Error deleting member:', error);
      toast.error(error.response?.data?.message || 'Failed to delete member.');
    }
  };

  const handleRequestToggleAdmin = (member: Member) => {
    if (!isMainAdmin) return;
    if (member.isMainAdmin || (currentUserId && String(member._id) === currentUserId)) {
      toast.error(
        'You cannot remove your own Main Admin role. Use "Transfer Main Admin" on another active member if you wish to hand over leadership.'
      );
      return;
    }
    if (member.role === 'admin') {
      // Confirm before revoking an existing admin's privileges
      setMemberForAdminToggle(member);
      return;
    }
    executeToggleAdmin(member);
  };

  const executeToggleAdmin = async (member: Member) => {
    if (!isMainAdmin) return;
    setTogglingAdminRole(true);
    try {
      const token = localStorage.getItem('token');
      const newRole = member.role === 'admin' ? 'member' : 'admin';
      const response = await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/members/${member._id}`,
        { isAdmin: newRole === 'admin' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMembers(prev => prev.map(m => (m._id === member._id ? { ...m, role: newRole } : m)));
      setMemberForAdminToggle(null);
      toast.success(response.data.message || `Updated role to ${newRole}.`);
    } catch (error: any) {
      console.error('Error toggling admin role:', error);
      toast.error(error.response?.data?.message || 'Failed to update role.');
    } finally {
      setTogglingAdminRole(false);
    }
  };

  const handleOpenOwnershipTransfer = (member: Member) => {
    if (!isMainAdmin) return;
    if (member.isMainAdmin || (currentUserId && String(member._id) === currentUserId)) return;
    if (member.isManual) {
      toast.error(
        'Switch this member from Manual to Regular Member and elevate them to Admin first before transferring Main Admin ownership.'
      );
      return;
    }
    if (member.role !== 'admin') {
      toast.error(
        'Promote this member to Admin first before transferring Main Admin ownership.'
      );
      return;
    }
    setMemberForOwnershipTransfer(member);
    setTransferConfirmPhrase('');
    setTransferPassword('');
    setPostTransferRole('admin');
    setTransferError(null);
  };

  const handleCloseOwnershipTransfer = () => {
    if (transferringOwnership) return;
    setMemberForOwnershipTransfer(null);
    setTransferConfirmPhrase('');
    setTransferPassword('');
    setTransferError(null);
  };

  const handleConfirmOwnershipTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberForOwnershipTransfer || !isMainAdmin) return;

    if (transferConfirmPhrase.trim().toUpperCase() !== 'TRANSFER') {
      setTransferError('Please type TRANSFER in capital letters to confirm.');
      return;
    }

    const requiresLocalPassword = user?.authProvider !== 'google';
    if (requiresLocalPassword && !transferPassword) {
      setTransferError('Please enter your current password to authorize this handover.');
      return;
    }

    setTransferringOwnership(true);
    setTransferError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/members/${memberForOwnershipTransfer._id}/transfer-main-admin`,
        {
          confirmPhrase: transferConfirmPhrase.trim(),
          password: transferPassword || undefined,
          postTransferRole,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const targetId = memberForOwnershipTransfer._id;
      const updatedOutgoingUser = response.data.currentUser;
      const freshToken = response.data.token;

      if (freshToken && updatedOutgoingUser) {
        updateSession(freshToken, updatedOutgoingUser);
      }

      setMembers(prev =>
        prev.map(m => {
          if (m._id === targetId) {
            return { ...m, role: 'admin', isMainAdmin: true };
          }
          if (currentUserId && String(m._id) === currentUserId) {
            return { ...m, role: postTransferRole, isMainAdmin: false };
          }
          return m;
        })
      );

      setMemberForOwnershipTransfer(null);
      toast.success(
        response.data.message ||
          `Main Admin ownership transferred to ${memberForOwnershipTransfer.firstName}.`
      );

      if (postTransferRole === 'member') {
        router.push('/dashboard');
      }
    } catch (error: any) {
      console.error('Error transferring Main Admin ownership:', error);
      setTransferError(
        error.response?.data?.message || 'Failed to transfer Main Admin ownership.'
      );
    } finally {
      setTransferringOwnership(false);
    }
  };

  const handleAssignOfficerTitle = async (member: Member, officerTitle: string) => {
    if (!isMainAdmin) return;
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/members/${member._id}`,
        { officerTitle },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMembers(prev =>
        prev.map(m => (m._id === member._id ? { ...m, officerTitle } : m))
      );
      toast.success(
        officerTitle === 'none'
          ? 'Officer title cleared'
          : `Assigned ${formatOfficerTitle(officerTitle)}`
      );
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update officer title');
    }
  };

  const handleAccessRoleClick = (member: Member) => {
    if (!isMainAdmin) return;
    if (member.role === 'admin' || member.role === 'super-admin') return;
    setMemberForAccessChange(member);
    setAccessRoleError(null);
    setShowAccessRoleModal(true);
  };

  const handleDiscardAccessRoleChange = () => {
    if (updatingAccessRole) return;
    setShowAccessRoleModal(false);
    setMemberForAccessChange(null);
    setAccessRoleError(null);
  };

  const handleConfirmAccessRoleChange = async () => {
    if (!memberForAccessChange || !isMainAdmin) return;
    const targetIsManual = !memberForAccessChange.isManual;
    setUpdatingAccessRole(true);
    setAccessRoleError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/members/${memberForAccessChange._id}/access-type`,
        { isManual: targetIsManual },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const updatedIsManual = Boolean(response.data?.member?.isManual ?? targetIsManual);
      setMembers(prev =>
        prev.map(m =>
          m._id === memberForAccessChange._id
            ? { ...m, isManual: updatedIsManual, mustChangePassword: true }
            : m
        )
      );

      const creds = response.data?.defaultCredentials;
      setShowAccessRoleModal(false);
      setMemberForAccessChange(null);

      if (creds?.temporaryPassword) {
        setIssuedCredentials({
          memberName: `${memberForAccessChange.firstName} ${memberForAccessChange.lastName}`,
          memberIdentifier: memberForAccessChange.memberIdentifier,
          newAccessRole: updatedIsManual ? 'Manual Member' : 'Regular Member',
          isManual: updatedIsManual,
          loginIdentifier:
            creds.loginIdentifier || memberForAccessChange.phoneNumber || memberForAccessChange.email,
          email: creds.email || null,
          phoneNumber: creds.phoneNumber || null,
          temporaryPassword: creds.temporaryPassword,
          emailSent: Boolean(creds.emailSent),
        });
      }
    } catch (error: any) {
      console.error('Error updating member access role:', error);
      setAccessRoleError(
        error.response?.data?.message || 'Failed to update member access role. Please try again.'
      );
    } finally {
      setUpdatingAccessRole(false);
    }
  };

  const handleCopyCredential = async (text: string, field: 'password' | 'all') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      toast.error(
        'Unable to copy automatically. Please highlight and copy the temporary password manually.'
      );
    }
  };

  const handleCloseCredentialsModal = () => {
    setIssuedCredentials(null);
    setCopiedField(null);
  };

  const handleViewSuretyHistory = async (member: Member) => {
    setSelectedMember(member);
    setShowSuretyModal(true);
    setLoadingSurety(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/members/${member._id}/surety-history`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuretyHistory(response.data);
    } catch (error) {
      console.error('Error fetching member surety history:', error);
      toast.error('Failed to load surety record.');
    } finally {
      setLoadingSurety(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const modalTransition = shouldReduceMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, bounce: 0, duration: 0.3 };

  if (initialLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-medium text-tertiary-text">Loading members…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary-text tracking-tight">
            Member Directory
          </h1>
          <p className="text-sm text-secondary-text mt-1">
            View member balances, manage admin permissions, and enroll manual accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="btn-primary btn-tactile !rounded-xl inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold"
        >
          <FiUserPlus className="h-4 w-4" />
          Enroll Member
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        {loading ? (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-primary/25 border-t-primary rounded-full animate-spin" />
        ) : (
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-tertiary-text h-4 w-4 pointer-events-none" />
        )}
        <input
          type="text"
          placeholder="Search by first or last name..."
          value={searchQuery}
          onChange={e => {
            setSearchQuery(e.target.value);
            setPage(1);
          }}
          className="input-apple !pl-11"
        />
      </div>

      {/* Directory Table */}
      <div
        className={`surface-card overflow-hidden transition-opacity duration-200 ${loading ? 'opacity-60 pointer-events-none' : ''
          }`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-xs font-semibold text-secondary-text">
                <th className="px-6 py-3.5">Member</th>
                <th className="px-6 py-3.5">Member ID / Account</th>
                <th className="px-6 py-3.5">Joined</th>
                <th className="px-6 py-3.5">Balance</th>
                <th className="px-6 py-3.5">Access Role</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-border)] text-sm">
              {filteredMembers.map(member => {
                const isCurrentUserRow = Boolean(
                  currentUserId && String(member._id) === currentUserId
                );
                const isTargetMainAdmin =
                  Boolean(member.isMainAdmin) || (isMainAdmin && isCurrentUserRow);
                const isProtectedRow = isTargetMainAdmin || isCurrentUserRow;
                const canTransferOwnership =
                  member.role === 'admin' && !member.isManual && member.status === 'active';

                return (
                <tr key={member._id} className="hover:bg-surface-lighter/50 transition-colors">
                  <td className="px-6 py-4">
                    <Link
                      href={`/admin/members/${member._id}/payment-ledger`}
                      className="flex items-center gap-3 group"
                    >
                      <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center font-semibold text-primary text-xs shrink-0">
                        {member.firstName[0]}
                        {member.lastName[0]}
                      </div>
                      <div className="min-w-0">
                        <span className="flex items-center gap-1.5 font-semibold text-primary-text group-hover:text-primary transition-colors truncate">
                          <span className="truncate">
                            {member.firstName} {member.lastName}
                          </span>
                          {isCurrentUserRow && (
                            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 shrink-0">
                              You
                            </span>
                          )}
                        </span>
                        <span className="text-[11px] text-tertiary-text">View payment ledger</span>
                      </div>
                    </Link>
                  </td>
                  <td className="px-6 py-4 tabular-nums">
                    <span className="block text-xs font-semibold text-primary-text">
                      {member.memberIdentifier || 'N/A'}
                    </span>
                    <span className="text-[11px] text-tertiary-text font-mono">
                      {member.accountNumber}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs text-secondary-text whitespace-nowrap tabular-nums">
                    {formatDate(member.joinDate)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap tabular-nums">
                    <span className="font-bold text-primary-text">
                      {formatCurrency(member.accountBalance)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {member.role === 'admin' || member.role === 'super-admin' || isTargetMainAdmin ? (
                      <div className="flex flex-col gap-1">
                        {isTargetMainAdmin ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400 w-fit">
                            <FiAward className="h-3 w-3" />
                            Main Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border bg-purple-500/10 border-purple-500/20 text-purple-600 dark:text-purple-400 w-fit">
                            <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                            {member.role}
                          </span>
                        )}
                        {member.officerTitle && member.officerTitle !== 'none' && (
                          <span className="text-[10px] font-semibold text-primary">
                            {formatOfficerTitle(member.officerTitle)}
                          </span>
                        )}
                        {isMainAdmin && (
                          <select
                            value={member.officerTitle || 'none'}
                            onChange={(e) => handleAssignOfficerTitle(member, e.target.value)}
                            aria-label="Assign officer title"
                            className="mt-1 rounded-lg bg-surface-lighter border border-[var(--hairline-border)] px-2 py-1 text-[11px] text-primary-text"
                          >
                            {OFFICER_TITLES.map((t) => (
                              <option key={t.value} value={t.value}>
                                {t.label}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    ) : isMainAdmin ? (
                      <button
                        type="button"
                        onClick={() => handleAccessRoleClick(member)}
                        title={
                          member.isManual
                            ? 'Click to switch back to Regular Member'
                            : 'Click to switch to Manual Member'
                        }
                        className={`btn-tactile inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${member.isManual
                            ? 'bg-amber-500/10 border-amber-500/25 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20'
                            : 'bg-surface-lighter border-[var(--hairline-border)] text-secondary-text hover:border-primary/50 hover:text-primary'
                          }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${member.isManual ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                        />
                        <span>{member.isManual ? 'Manual' : 'Member'}</span>
                        <FiRepeat className="h-3 w-3 opacity-70" />
                      </button>
                    ) : (
                      <span
                        title="Only the Main Admin can change member access role"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${member.isManual
                            ? 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
                            : 'bg-surface-lighter border-[var(--hairline-border)] text-secondary-text'
                          }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${member.isManual ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                        />
                        {member.isManual ? 'Manual' : 'Member'}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap">
                    <div className="flex justify-end items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleViewSuretyHistory(member)}
                        className="btn-tactile w-8 h-8 flex items-center justify-center rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 hover:bg-blue-500 hover:text-white transition-colors"
                        title="View Surety History"
                        aria-label="View Surety History"
                      >
                        <FiClock className="h-4 w-4" />
                      </button>
                      {isMainAdmin && (
                        isProtectedRow ? (
                          <span
                            title="Main Admin role is protected against self-demotion or deletion. Use 'Transfer Main Admin' on another active member to hand over ownership."
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-lighter border border-[var(--hairline-border)] text-[11px] font-semibold text-tertiary-text select-none"
                          >
                            <FiLock className="h-3.5 w-3.5" />
                            Protected
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRequestToggleAdmin(member)}
                              className={`btn-tactile w-8 h-8 flex items-center justify-center rounded-lg border transition-colors ${member.role === 'admin'
                                  ? 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400 hover:bg-amber-500 hover:text-white'
                                  : 'bg-primary/10 border-primary/20 text-primary hover:bg-primary hover:text-white'
                                }`}
                              title={
                                member.role === 'admin' ? 'Remove Admin Role' : 'Make Admin'
                              }
                              aria-label={
                                member.role === 'admin' ? 'Remove Admin Role' : 'Make Admin'
                              }
                            >
                              <FiShield className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              disabled={!canTransferOwnership}
                              onClick={() => canTransferOwnership && handleOpenOwnershipTransfer(member)}
                              className={`w-8 h-8 flex items-center justify-center rounded-lg border transition-colors ${
                                canTransferOwnership
                                  ? 'btn-tactile bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white cursor-pointer'
                                  : 'bg-surface-lighter border-[var(--hairline-border)] text-tertiary-text opacity-40 cursor-not-allowed'
                              }`}
                              title={
                                canTransferOwnership
                                  ? 'Transfer Main Admin Ownership'
                                  : 'Elevate this member to Admin first to transfer Main Admin ownership'
                              }
                              aria-label={
                                canTransferOwnership
                                  ? 'Transfer Main Admin Ownership'
                                  : 'Transfer Main Admin Ownership (requires Admin role)'
                              }
                            >
                              <FiAward className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteClick(member)}
                              className="btn-tactile w-8 h-8 flex items-center justify-center rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors"
                              title="Delete Member"
                              aria-label="Delete Member"
                            >
                              <FiTrash2 className="h-4 w-4" />
                            </button>
                          </>
                        )
                      )}
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredMembers.length === 0 && (
          <div className="py-20 text-center text-sm text-tertiary-text">
            No members found in the directory.
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex justify-between items-center px-6 py-4 border-t border-[var(--hairline-border)] bg-surface-lighter/40 tabular-nums">
            <div className="text-xs font-medium text-secondary-text">
              Page {page} of {totalPages}
            </div>
            <div className="flex gap-2">
              {page > 1 && (
                <button
                  type="button"
                  onClick={() => setPage(p => Math.max(p - 1, 1))}
                  className="btn-tactile px-4 py-1.5 rounded-lg border border-[var(--hairline-border)] bg-surface text-xs font-semibold text-primary-text hover:bg-surface-lighter transition-colors"
                >
                  Previous
                </button>
              )}
              {page < totalPages && (
                <button
                  type="button"
                  onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                  className="btn-primary btn-tactile !rounded-lg px-4 py-1.5 text-xs font-semibold"
                >
                  Next
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Enroll Manual Member Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowAddModal(false)}
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={modalTransition}
              className="relative surface-card p-6 sm:p-7 w-full max-w-lg shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 mb-5">
                <div>
                  <h3 className="font-display text-lg font-bold text-primary-text">
                    Enroll Manual Member
                  </h3>
                  <p className="text-xs text-secondary-text mt-0.5">
                    For members without digital access. Default password:{' '}
                    <span className="font-semibold text-primary">password123</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  aria-label="Close modal"
                  className="btn-tactile w-8 h-8 rounded-lg bg-surface-lighter border border-[var(--hairline-border)] flex items-center justify-center text-tertiary-text hover:text-primary-text"
                >
                  <FiX className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleAddMember} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-secondary-text">
                      First Name
                    </label>
                    <input
                      type="text"
                      placeholder="First Name"
                      value={newMember.firstName}
                      onChange={e => setNewMember({ ...newMember, firstName: e.target.value })}
                      className="input-apple"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-secondary-text">
                      Last Name
                    </label>
                    <input
                      type="text"
                      placeholder="Last Name"
                      value={newMember.lastName}
                      onChange={e => setNewMember({ ...newMember, lastName: e.target.value })}
                      className="input-apple"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    placeholder="Unique mobile number"
                    value={newMember.phoneNumber}
                    onChange={e => setNewMember({ ...newMember, phoneNumber: e.target.value })}
                    className="input-apple tabular-nums"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Email Address <span className="text-tertiary-text font-normal">(Optional)</span>
                  </label>
                  <input
                    type="email"
                    placeholder="member@example.com"
                    value={newMember.email}
                    onChange={e => setNewMember({ ...newMember, email: e.target.value })}
                    className="input-apple"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-secondary-text">
                      Join Date
                    </label>
                    <input
                      type="date"
                      value={newMember.joinDate}
                      onChange={e => setNewMember({ ...newMember, joinDate: e.target.value })}
                      className="input-apple tabular-nums"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-secondary-text">
                      Opening Balance (₦)
                    </label>
                    <input
                      type="number"
                      placeholder="0.00"
                      value={newMember.accountBalance || ''}
                      onChange={e =>
                        setNewMember({ ...newMember, accountBalance: Number(e.target.value) })
                      }
                      className="input-apple font-semibold tabular-nums"
                      required
                    />
                  </div>
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 btn-tactile py-2.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-[2] btn-primary btn-tactile !rounded-xl !py-2.5 text-xs font-semibold"
                  >
                    Enroll Member
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Access Role Confirmation Modal */}
      <AnimatePresence>
        {showAccessRoleModal && memberForAccessChange && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={handleDiscardAccessRoleChange}
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={modalTransition}
              className="relative surface-card !border-amber-500/25 p-6 sm:p-7 w-full max-w-md shadow-2xl"
            >
              <div className="w-12 h-12 bg-amber-500/10 rounded-2xl flex items-center justify-center text-amber-500 mx-auto mb-4 border border-amber-500/20">
                <FiRepeat className="h-5 w-5" />
              </div>

              <div className="text-center mb-5">
                <span className="text-amber-600 dark:text-amber-400 text-xs font-semibold block mb-1">
                  Confirm Access Role Change
                </span>
                <h3 className="font-display text-lg font-bold text-primary-text">
                  Switch Member Access Type?
                </h3>
                <p className="text-secondary-text text-xs font-medium mt-1">
                  {memberForAccessChange.firstName} {memberForAccessChange.lastName}
                  {memberForAccessChange.memberIdentifier
                    ? ` (#${memberForAccessChange.memberIdentifier})`
                    : ''}
                </p>
              </div>

              <div className="flex items-center justify-center gap-3 py-3 px-4 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] mb-4">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${memberForAccessChange.isManual
                      ? 'bg-amber-500/10 border-amber-500/25 text-amber-600 dark:text-amber-400'
                      : 'bg-surface border-[var(--hairline-border)] text-secondary-text'
                    }`}
                >
                  {memberForAccessChange.isManual ? 'Manual' : 'Member'}
                </span>
                <span className="text-tertiary-text text-xs">→</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${!memberForAccessChange.isManual
                      ? 'bg-amber-500/10 border-amber-500/25 text-amber-600 dark:text-amber-400'
                      : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400'
                    }`}
                >
                  {!memberForAccessChange.isManual ? 'Manual Member' : 'Regular Member'}
                </span>
              </div>

              <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3.5 mb-5 flex items-start gap-2.5">
                <FiAlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-xs text-secondary-text leading-relaxed">
                  Confirming will immediately{' '}
                  <strong className="text-primary-text">revoke active sessions</strong>, generate a{' '}
                  <strong className="text-primary-text">one-time temporary login credential</strong>
                  , and require a password reset on next login.
                </p>
              </div>

              {accessRoleError && (
                <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs font-medium text-red-500 text-center">
                  {accessRoleError}
                </div>
              )}

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={handleDiscardAccessRoleChange}
                  disabled={updatingAccessRole}
                  className="flex-1 btn-tactile py-2.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAccessRoleChange}
                  disabled={updatingAccessRole}
                  className="flex-1 btn-primary btn-tactile !rounded-xl !py-2.5 text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {updatingAccessRole ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Updating…
                    </>
                  ) : (
                    'Confirm Switch'
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* One-Time Temporary Credential Modal */}
      <AnimatePresence>
        {issuedCredentials && (
          <div className="fixed inset-0 z-[210] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={modalTransition}
              className="relative surface-card !border-emerald-500/25 p-6 sm:p-7 w-full max-w-lg shadow-2xl"
            >
              <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500 mx-auto mb-4 border border-emerald-500/20">
                <FiKey className="h-5 w-5" />
              </div>

              <div className="text-center mb-5">
                <span className="text-emerald-600 dark:text-emerald-400 text-xs font-semibold block mb-1">
                  Temporary Login Credential Issued
                </span>
                <h3 className="font-display text-lg font-bold text-primary-text">
                  Access Role Updated
                </h3>
                <p className="text-xs text-secondary-text mt-1">
                  {issuedCredentials.memberName} is now a{' '}
                  <span
                    className={`font-semibold ${issuedCredentials.isManual
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                  >
                    {issuedCredentials.newAccessRole}
                  </span>
                </p>
              </div>

              <div className="space-y-3 bg-surface-lighter border border-[var(--hairline-border)] rounded-2xl p-4 mb-4">
                <div>
                  <span className="text-[11px] font-medium text-tertiary-text block mb-0.5">
                    Login Identifier (Phone / Email)
                  </span>
                  <p className="text-sm font-semibold text-primary-text break-all">
                    {issuedCredentials.loginIdentifier}
                    {issuedCredentials.email &&
                      issuedCredentials.email !== issuedCredentials.loginIdentifier && (
                        <span className="block text-xs text-secondary-text font-normal mt-0.5">
                          {issuedCredentials.email}
                        </span>
                      )}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--hairline-border)]">
                  <span className="text-[11px] font-medium text-tertiary-text block mb-1.5">
                    One-Time Temporary Password
                  </span>
                  <div className="flex items-center justify-between gap-3 bg-surface border border-amber-500/30 rounded-xl px-3.5 py-2.5">
                    <code className="text-sm font-mono font-bold tracking-wider text-amber-600 dark:text-amber-400 select-all">
                      {issuedCredentials.temporaryPassword}
                    </code>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyCredential(issuedCredentials.temporaryPassword, 'password')
                      }
                      className="btn-tactile inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 hover:bg-amber-500 hover:text-white text-xs font-semibold transition-colors shrink-0"
                    >
                      {copiedField === 'password' ? (
                        <FiCheck className="h-3.5 w-3.5" />
                      ) : (
                        <FiCopy className="h-3.5 w-3.5" />
                      )}
                      {copiedField === 'password' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              </div>

              <div
                className={`flex items-start gap-2.5 p-3.5 rounded-xl border mb-4 text-xs leading-relaxed ${issuedCredentials.emailSent
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                    : 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
                  }`}
              >
                <FiMail className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  {issuedCredentials.emailSent
                    ? `A security alert with the temporary password was emailed to ${issuedCredentials.email}.`
                    : 'No valid email was sent (placeholder email or mail delivery unavailable). Please share these credentials securely with the member.'}
                </span>
              </div>

              <p className="text-xs text-tertiary-text text-center mb-5 leading-relaxed">
                This temporary password is displayed{' '}
                <strong className="text-primary-text">only once</strong> and cannot be retrieved
                after closing. The member will be required to choose a new password on next login.
              </p>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyCredential(
                      `Member: ${issuedCredentials.memberName}\nAccess Role: ${issuedCredentials.newAccessRole}\nLogin: ${issuedCredentials.loginIdentifier}\nTemporary Password: ${issuedCredentials.temporaryPassword}\n(You will be prompted to change this password on your next login.)`,
                      'all'
                    )
                  }
                  className="flex-1 btn-tactile py-2.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text flex items-center justify-center gap-1.5"
                >
                  {copiedField === 'all' ? (
                    <FiCheck className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <FiCopy className="h-3.5 w-3.5" />
                  )}
                  {copiedField === 'all' ? 'Copied All' : 'Copy Details'}
                </button>
                <button
                  type="button"
                  onClick={handleCloseCredentialsModal}
                  className="flex-1 btn-primary btn-tactile !rounded-xl !py-2.5 text-xs font-semibold"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Confirm Revoke Co-Admin Role Modal */}
      <AnimatePresence>
        {memberForAdminToggle && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => !togglingAdminRole && setMemberForAdminToggle(null)}
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={modalTransition}
              className="relative surface-card !border-amber-500/25 p-6 w-full max-w-sm text-center shadow-2xl"
            >
              <div className="w-12 h-12 bg-amber-500/10 rounded-2xl flex items-center justify-center text-amber-500 mx-auto mb-4 border border-amber-500/20">
                <FiShield className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-primary-text mb-1.5">
                Remove Admin Access?
              </h3>
              <p className="text-xs text-secondary-text mb-6 leading-relaxed">
                <strong className="text-primary-text">
                  {memberForAdminToggle.firstName} {memberForAdminToggle.lastName}
                </strong>{' '}
                will return to standard member permissions and will no longer have access to the
                admin dashboard.
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={togglingAdminRole}
                  onClick={() => setMemberForAdminToggle(null)}
                  className="flex-1 btn-tactile py-2.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={togglingAdminRole}
                  onClick={() => executeToggleAdmin(memberForAdminToggle)}
                  className="flex-1 btn-tactile py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold disabled:opacity-50"
                >
                  {togglingAdminRole ? 'Updating…' : 'Remove Admin'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Transfer Main Admin Ownership Modal */}
      <AnimatePresence>
        {memberForOwnershipTransfer && (
          <div className="fixed inset-0 z-[205] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/65 backdrop-blur-sm"
              onClick={handleCloseOwnershipTransfer}
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={modalTransition}
              className="relative surface-card !border-emerald-500/25 p-6 sm:p-7 w-full max-w-md shadow-2xl"
            >
              <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500 mx-auto mb-4 border border-emerald-500/20">
                <FiAward className="h-5 w-5" />
              </div>

              <div className="text-center mb-5">
                <span className="text-emerald-600 dark:text-emerald-400 text-xs font-semibold block mb-1">
                  Cooperative Governance Handover
                </span>
                <h3 className="font-display text-lg font-bold text-primary-text">
                  Transfer Main Admin Ownership
                </h3>
                <p className="text-xs text-secondary-text mt-1">
                  New Main Admin:{' '}
                  <strong className="text-primary-text">
                    {memberForOwnershipTransfer.firstName} {memberForOwnershipTransfer.lastName}
                  </strong>
                </p>
              </div>

              <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3.5 mb-4 flex items-start gap-2.5">
                <FiAlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-xs text-secondary-text leading-relaxed">
                  Transferring Main Admin ownership grants{' '}
                  <strong className="text-primary-text">
                    {memberForOwnershipTransfer.firstName}
                  </strong>{' '}
                  exclusive authority to manage administrators, assign officer titles, and control
                  cooperative governance. Only the new Main Admin can transfer ownership back.
                </p>
              </div>

              <form onSubmit={handleConfirmOwnershipTransfer} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Your Role After Handover
                  </label>
                  <select
                    value={postTransferRole}
                    onChange={e => setPostTransferRole(e.target.value as 'admin' | 'member')}
                    className="input-apple text-xs"
                  >
                    <option value="admin">Remain as Co-Admin (Recommended)</option>
                    <option value="member">Step down completely to Regular Member</option>
                  </select>
                </div>

                {user?.authProvider !== 'google' && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-secondary-text">
                      Confirm Your Current Password
                    </label>
                    <input
                      type="password"
                      placeholder="Enter your password"
                      value={transferPassword}
                      onChange={e => setTransferPassword(e.target.value)}
                      className="input-apple text-xs"
                      required
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Type <span className="font-mono text-primary-text">TRANSFER</span> to confirm
                  </label>
                  <input
                    type="text"
                    placeholder="TRANSFER"
                    value={transferConfirmPhrase}
                    onChange={e => setTransferConfirmPhrase(e.target.value)}
                    className="input-apple font-mono text-xs uppercase tracking-wider"
                    required
                  />
                </div>

                {transferError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs font-medium text-red-500 text-center">
                    {transferError}
                  </div>
                )}

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={transferringOwnership}
                    onClick={handleCloseOwnershipTransfer}
                    className="flex-1 btn-tactile py-2.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={transferringOwnership}
                    className="flex-[1.4] btn-tactile py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {transferringOwnership ? 'Transferring…' : 'Transfer Ownership'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Member Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowDeleteModal(false)}
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={modalTransition}
              className="relative surface-card !border-red-500/25 p-6 w-full max-w-sm text-center shadow-2xl"
            >
              <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center text-red-500 mx-auto mb-4 border border-red-500/20">
                <FiTrash2 className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-primary-text mb-1.5">
                Delete Member?
              </h3>
              <p className="text-xs text-secondary-text mb-6 leading-relaxed">
                This will permanently remove the member and all associated financial records.
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 btn-tactile py-2.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="flex-1 btn-tactile py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Surety History Modal */}
      <AnimatePresence>
        {showSuretyModal && selectedMember && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/65 backdrop-blur-sm"
              onClick={() => setShowSuretyModal(false)}
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={modalTransition}
              className="relative surface-card p-6 sm:p-7 w-full max-w-4xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="flex justify-between items-start gap-4 mb-5 shrink-0">
                <div>
                  <h3 className="font-display text-xl font-bold text-primary-text">
                    Surety History
                  </h3>
                  <p className="text-xs text-secondary-text mt-0.5">
                    Guarantor &amp; loan surety records for{' '}
                    <span className="font-semibold text-primary-text">
                      {selectedMember.firstName} {selectedMember.lastName}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSuretyModal(false)}
                  aria-label="Close modal"
                  className="btn-tactile w-8 h-8 flex items-center justify-center rounded-lg bg-surface-lighter border border-[var(--hairline-border)] text-tertiary-text hover:text-primary-text"
                >
                  <FiX className="h-4 w-4" />
                </button>
              </div>

              {loadingSurety ? (
                <div className="flex-1 flex items-center justify-center py-20">
                  <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
                </div>
              ) : suretyHistory.length === 0 ? (
                <div className="flex-1 py-16 text-center bg-surface-lighter rounded-2xl border border-dashed border-[var(--hairline-border)] mb-5">
                  <p className="text-xs font-medium text-tertiary-text">
                    No surety records found for this member.
                  </p>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto custom-scrollbar mb-5 border border-[var(--hairline-border)] rounded-2xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--hairline-border)] bg-surface-lighter text-secondary-text font-semibold">
                        <th className="px-5 py-3.5">Role</th>
                        <th className="px-5 py-3.5">Associated Party</th>
                        <th className="px-5 py-3.5">Loan Amount</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5 text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--hairline-border)] tabular-nums">
                      {suretyHistory.map(item => {
                        const isApplicant =
                          item.user?._id === selectedMember._id ||
                          item.user === selectedMember._id;

                        const mySuretyObj = item.sureties?.find(
                          (s: any) =>
                            s.user?._id === selectedMember._id || s.user === selectedMember._id
                        );
                        const suretyStatus = mySuretyObj?.status || 'unknown';

                        const approvedCount =
                          item.sureties?.filter((s: any) => s.status === 'approved').length || 0;
                        const totalCount = item.sureties?.length || 0;
                        const hasRejected = item.sureties?.some(
                          (s: any) => s.status === 'rejected'
                        );

                        return (
                          <tr
                            key={item._id}
                            className="hover:bg-surface-lighter/50 transition-colors"
                          >
                            <td className="px-5 py-3.5 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${isApplicant
                                    ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
                                    : 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20'
                                  }`}
                              >
                                {isApplicant ? 'Applicant' : 'Surety'}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-primary-text">
                              {isApplicant ? (
                                <div className="space-y-0.5">
                                  <span className="text-[11px] text-tertiary-text block">
                                    Sureties:
                                  </span>
                                  <span className="font-medium">
                                    {item.sureties && item.sureties.length > 0
                                      ? item.sureties
                                        .map((s: any) => {
                                          const name = s.user
                                            ? `${s.user.firstName} ${s.user.lastName}`
                                            : 'Unknown member';
                                          return `${name} (${s.status})`;
                                        })
                                        .join(', ')
                                      : 'No sureties'}
                                  </span>
                                </div>
                              ) : (
                                <div className="space-y-0.5">
                                  <span className="text-[11px] text-tertiary-text block">
                                    Applicant:
                                  </span>
                                  <span className="font-semibold">
                                    {item.user
                                      ? `${item.user.firstName} ${item.user.lastName}`
                                      : 'Unknown Applicant'}
                                  </span>
                                </div>
                              )}
                            </td>
                            <td className="px-5 py-3.5 font-semibold text-primary-text whitespace-nowrap">
                              ₦{item.amount?.toLocaleString()}
                            </td>
                            <td className="px-5 py-3.5 whitespace-nowrap">
                              {isApplicant ? (
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${approvedCount === totalCount
                                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                                      : hasRejected
                                        ? 'bg-red-500/10 border-red-500/20 text-red-500'
                                        : 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
                                    }`}
                                >
                                  {approvedCount}/{totalCount} Approved
                                </span>
                              ) : (
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${suretyStatus === 'approved'
                                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                                      : suretyStatus === 'rejected'
                                        ? 'bg-red-500/10 border-red-500/20 text-red-500'
                                        : 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
                                    }`}
                                >
                                  {suretyStatus}
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-right text-secondary-text whitespace-nowrap">
                              {new Date(item.createdAt).toLocaleDateString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="shrink-0">
                <button
                  type="button"
                  onClick={() => setShowSuretyModal(false)}
                  className="w-full btn-primary btn-tactile !rounded-xl !py-2.5 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
