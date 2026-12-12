'use client';

import { useState } from 'react';
import axios from 'axios';
import { useAuth } from '@/app/context/AuthContext';
import { getImageUrl } from '@/app/utils/imageUtils';
import { FiUploadCloud, FiCheckCircle, FiAlertCircle, FiUser } from 'react-icons/fi';

export default function ProfileImageUpload({
  setProfileImage,
}: {
  setProfileImage: (url: string) => void;
}) {
  const { user, updateUser } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [success, setSuccess] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
      setSuccess(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!file) {
      setError('Please select an image first.');
      setSuccess(null);
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    const formData = new FormData();
    formData.append('profileImage', file);

    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      };
      const prefix = user?.role === 'admin' ? 'admin' : 'auth';
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/${prefix}/profile/image`,
        formData,
        config
      );
      if (user) {
        updateUser({ ...user, profileImage: response.data.user.profileImage });
      }
      setProfileImage(response.data.user.profileImage);
      setSuccess('Profile photo updated.');
      setFile(null);
      (e.target as HTMLFormElement).reset();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to upload image.');
      setSuccess(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-surface-lighter border border-[var(--hairline-border)] space-y-4">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-full overflow-hidden border border-[var(--hairline-border-strong)] bg-surface shrink-0 flex items-center justify-center">
          {user?.profileImage ? (
            <img
              src={getImageUrl(user.profileImage)}
              alt="Profile"
              width={64}
              height={64}
              className="w-full h-full object-cover"
            />
          ) : (
            <FiUser className="h-6 w-6 text-tertiary-text" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-primary-text">Profile Photo</h3>
          <p className="text-xs text-tertiary-text mt-0.5">
            PNG or JPG, displayed across your cooperative profile.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <input
            type="file"
            id="profile-image"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <label
            htmlFor="profile-image"
            className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-surface border border-dashed border-[var(--hairline-border-strong)] hover:border-primary/50 cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-2 min-w-0">
              <FiUploadCloud className="h-4 w-4 text-primary shrink-0" />
              <span className="text-xs font-medium text-primary-text truncate">
                {file ? file.name : 'Choose a new photo'}
              </span>
            </span>
            <span className="text-[11px] font-semibold text-primary shrink-0">Browse</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={loading || !file}
          className="w-full btn-primary btn-tactile !rounded-xl !py-2.5 text-xs font-semibold disabled:opacity-50"
        >
          {loading ? 'Uploading…' : 'Upload Photo'}
        </button>
      </form>

      {error && (
        <div className="flex items-center gap-2 text-xs text-red-500">
          <FiAlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
          <FiCheckCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}
    </div>
  );
}
