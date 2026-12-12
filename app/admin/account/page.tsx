'use client';

import { useState } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { FiShield, FiSave, FiLock } from 'react-icons/fi';
import ProfileImageUpload from '@/app/components/auth/ProfileImageUpload';
import { useAuth } from '@/app/context/AuthContext';

export default function AdminAccount() {
  const { user, loading, updateUser } = useAuth();
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleUpdateSettings = async () => {
    try {
      setSaving(true);
      const token = localStorage.getItem('token');
      if (!token || !user) return;

      await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/profile`,
        { profileImage: profileImage || user.profileImage },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      updateUser({ ...user, profileImage: profileImage || user.profileImage });
      toast.success('Profile updated successfully.');
    } catch (error) {
      console.error('Error updating settings:', error);
      toast.error('Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-medium text-tertiary-text">Loading profile…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 text-primary-text max-w-4xl mx-auto">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-primary-text">
          Admin Profile
        </h1>
        <p className="text-sm text-secondary-text mt-1">
          View your administrative account details and update your profile photo.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3 items-start">
        <div className="lg:col-span-1">
          <div className="surface-card p-5 sm:p-6 space-y-5">
            <ProfileImageUpload setProfileImage={setProfileImage} />

            <div className="text-center">
              <h2 className="text-base font-semibold text-primary-text truncate">
                {user?.firstName} {user?.lastName}
              </h2>
              <p className="text-xs text-tertiary-text mt-0.5">Administrator Account</p>
            </div>

            <div className="pt-4 border-t border-[var(--hairline-border)] space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-secondary-text">Role</span>
                <span className="font-semibold text-primary capitalize bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/20">
                  {user?.role}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-secondary-text">Status</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                  Active
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-5">
          <div className="surface-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <FiShield className="h-4 w-4" />
              </div>
              <h2 className="text-base font-semibold text-primary-text">Account Details</h2>
            </div>

            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-tertiary-text">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={user?.firstName || ''}
                    disabled
                    className="input-apple opacity-60 cursor-not-allowed"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-tertiary-text">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={user?.lastName || ''}
                    disabled
                    className="input-apple opacity-60 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-tertiary-text">
                  Email Address
                </label>
                <input
                  type="text"
                  value={user?.email || ''}
                  disabled
                  className="input-apple opacity-60 cursor-not-allowed"
                />
              </div>

              <button
                type="button"
                onClick={handleUpdateSettings}
                disabled={saving}
                className="w-full btn-primary btn-tactile !rounded-xl !py-2.5 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {saving ? (
                  <div className="w-4 h-4 border-2 border-white/25 border-t-white rounded-full animate-spin" />
                ) : (
                  <FiSave className="h-4 w-4" />
                )}
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-3">
            <div className="w-8 h-8 shrink-0 rounded-lg bg-amber-500/15 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <FiLock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                Protected Identity Fields
              </p>
              <p className="text-xs text-secondary-text mt-0.5 leading-relaxed">
                Admin names and email addresses are locked for audit integrity. Contact platform
                support if these details need to be changed.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
