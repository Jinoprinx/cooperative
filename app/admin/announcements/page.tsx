'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import {
  FiVolume2,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiX,
  FiCheckCircle,
  FiAlertCircle,
} from 'react-icons/fi';
import { useAuth } from '@/app/context/AuthContext';
import axios from 'axios';

interface Announcement {
  _id: string;
  title: string;
  content: string;
  isActive: boolean;
  createdAt: string;
  createdBy: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

export default function AdminAnnouncements() {
  const shouldReduceMotion = useReducedMotion();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Modal / Form states
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [formData, setFormData] = useState({ title: '', content: '' });

  // Delete modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [announcementToDelete, setAnnouncementToDelete] = useState<string | null>(null);

  const { token } = useAuth();

  const fetchAnnouncements = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/announcements/admin`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAnnouncements(response.data || []);
    } catch (err: any) {
      console.error('Error fetching announcements:', err);
      toast.error(err.response?.data?.message || 'Failed to fetch announcements');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchAnnouncements();
    }
  }, [token, fetchAnnouncements]);

  const handleOpenCreate = () => {
    setEditingAnnouncement(null);
    setFormData({ title: '', content: '' });
    setMessage({ type: '', text: '' });
    setShowFormModal(true);
  };

  const handleOpenEdit = (announcement: Announcement) => {
    setEditingAnnouncement(announcement);
    setFormData({ title: announcement.title, content: announcement.content });
    setMessage({ type: '', text: '' });
    setShowFormModal(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.content.trim()) {
      setMessage({ type: 'error', text: 'Title and content are required.' });
      return;
    }

    setIsSaving(true);
    setMessage({ type: '', text: '' });

    try {
      if (editingAnnouncement) {
        const res = await axios.put(
          `${process.env.NEXT_PUBLIC_API_URL}/announcements/${editingAnnouncement._id}`,
          formData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setMessage({ type: 'success', text: 'Announcement updated successfully.' });
        setAnnouncements(prev =>
          prev.map(a => (a._id === editingAnnouncement._id ? res.data.announcement : a))
        );
      } else {
        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/announcements`,
          formData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setMessage({ type: 'success', text: 'Announcement created successfully.' });
        setAnnouncements(prev => [res.data.announcement, ...prev]);
      }
      setTimeout(() => setShowFormModal(false), 600);
    } catch (err: any) {
      console.error('Error saving announcement:', err);
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save announcement.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (announcement: Announcement) => {
    try {
      const res = await axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/announcements/${announcement._id}/toggle`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAnnouncements(prev =>
        prev.map(a => (a._id === announcement._id ? res.data.announcement : a))
      );
      toast.success(
        res.data.announcement?.isActive ? 'Announcement published.' : 'Announcement moved to draft.'
      );
    } catch (err: any) {
      console.error('Error toggling announcement active status:', err);
      toast.error(err.response?.data?.message || 'Failed to update announcement status.');
    }
  };

  const handleDeleteClick = (id: string) => {
    setAnnouncementToDelete(id);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!announcementToDelete) return;
    try {
      await axios.delete(
        `${process.env.NEXT_PUBLIC_API_URL}/announcements/${announcementToDelete}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAnnouncements(prev => prev.filter(a => a._id !== announcementToDelete));
      setShowDeleteModal(false);
      setAnnouncementToDelete(null);
      toast.success('Announcement deleted.');
    } catch (err: any) {
      console.error('Error deleting announcement:', err);
      toast.error(err.response?.data?.message || 'Failed to delete announcement.');
    }
  };

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const modalTransition = shouldReduceMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, bounce: 0, duration: 0.3 };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-medium text-tertiary-text">Loading announcements…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 max-w-6xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary-text tracking-tight">
            Announcements
          </h1>
          <p className="text-sm text-secondary-text mt-1">
            Publish and manage notices visible on member dashboards.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="btn-primary btn-tactile !rounded-xl flex items-center gap-2 px-4 py-2.5 text-xs font-semibold"
        >
          <FiPlus className="h-4 w-4" />
          New Announcement
        </button>
      </div>

      {/* Announcements Table Card */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--hairline-border)] bg-surface-lighter/60 text-xs font-semibold text-secondary-text">
                <th className="px-6 py-3.5">Notice</th>
                <th className="px-6 py-3.5">Author & Date</th>
                <th className="px-6 py-3.5">Visibility</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-border)] text-sm">
              {announcements.map(announcement => (
                <tr
                  key={announcement._id}
                  className="hover:bg-surface-lighter/50 transition-colors"
                >
                  <td className="px-6 py-4 max-w-md">
                    <p className="text-primary-text font-semibold leading-snug">
                      {announcement.title}
                    </p>
                    <p className="text-xs text-secondary-text line-clamp-2 mt-0.5 leading-relaxed">
                      {announcement.content}
                    </p>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <p className="text-xs font-semibold text-primary-text">
                      {announcement.createdBy
                        ? `${announcement.createdBy.firstName} ${announcement.createdBy.lastName}`
                        : 'System Admin'}
                    </p>
                    <p className="text-[11px] text-tertiary-text tabular-nums mt-0.5">
                      {formatDate(announcement.createdAt)}
                    </p>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(announcement)}
                      title={announcement.isActive ? 'Move to draft' : 'Publish notice'}
                      className={`btn-tactile inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                        announcement.isActive
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                          : 'bg-surface-lighter border-[var(--hairline-border)] text-tertiary-text'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          announcement.isActive ? 'bg-emerald-500' : 'bg-tertiary-text/50'
                        }`}
                      />
                      {announcement.isActive ? 'Active' : 'Draft'}
                    </button>
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(announcement)}
                        title="Edit announcement"
                        aria-label="Edit announcement"
                        className="btn-tactile w-8 h-8 flex items-center justify-center rounded-lg bg-primary/10 border border-primary/20 text-primary hover:bg-primary hover:text-white transition-colors"
                      >
                        <FiEdit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteClick(announcement._id)}
                        title="Delete announcement"
                        aria-label="Delete announcement"
                        className="btn-tactile w-8 h-8 flex items-center justify-center rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors"
                      >
                        <FiTrash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {announcements.length === 0 && (
          <div className="py-20 text-center">
            <div className="w-11 h-11 rounded-2xl bg-surface-lighter border border-[var(--hairline-border)] flex items-center justify-center mx-auto mb-3 text-tertiary-text">
              <FiVolume2 className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-primary-text">No announcements yet</p>
            <p className="text-xs text-tertiary-text mt-1">
              Create your first notice using the button above.
            </p>
          </div>
        )}
      </div>

      {/* Creation / Editing Modal */}
      <AnimatePresence>
        {showFormModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowFormModal(false)}
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={modalTransition}
              className="relative w-full max-w-xl surface-card p-6 sm:p-7 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <FiVolume2 className="h-4 w-4" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-primary-text">
                    {editingAnnouncement ? 'Edit Announcement' : 'New Announcement'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  aria-label="Close modal"
                  className="btn-tactile w-8 h-8 flex items-center justify-center rounded-lg bg-surface-lighter border border-[var(--hairline-border)] text-tertiary-text hover:text-primary-text"
                >
                  <FiX className="h-4 w-4" />
                </button>
              </div>

              {message.text && (
                <div
                  className={`p-3 rounded-xl flex items-center gap-2 border mb-5 text-xs font-medium ${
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
                </div>
              )}

              <form onSubmit={handleFormSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Title
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={formData.title}
                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. End of Year AGM Update"
                    className="input-apple"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-secondary-text">
                    Message
                  </label>
                  <textarea
                    maxLength={2000}
                    rows={5}
                    value={formData.content}
                    onChange={e => setFormData({ ...formData, content: e.target.value })}
                    placeholder="Write the announcement details..."
                    className="input-apple resize-none"
                    required
                  />
                </div>

                <div className="flex gap-2.5 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setShowFormModal(false)}
                    className="btn-tactile px-4 py-2.5 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="btn-primary btn-tactile !rounded-xl px-5 py-2.5 text-xs font-semibold disabled:opacity-50"
                  >
                    {isSaving
                      ? 'Saving…'
                      : editingAnnouncement
                      ? 'Update Notice'
                      : 'Publish Notice'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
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
              className="relative w-full max-w-md surface-card p-6 shadow-2xl"
            >
              <h3 className="font-display text-lg font-bold text-primary-text mb-2">
                Delete Announcement?
              </h3>
              <p className="text-xs text-secondary-text mb-6 leading-relaxed">
                Members will no longer see this notice on their dashboard. This action cannot be
                undone.
              </p>
              <div className="flex gap-2.5 justify-end">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="btn-tactile px-4 py-2 rounded-xl bg-surface-lighter border border-[var(--hairline-border)] text-xs font-semibold text-primary-text"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="btn-tactile px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-semibold text-white transition-colors"
                >
                  Delete Notice
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
