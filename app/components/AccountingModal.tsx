'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { FiX } from 'react-icons/fi';

interface AccountingModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export default function AccountingModal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-xl',
  children,
}: AccountingModalProps) {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 8 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 4 }
            }
            transition={{
              duration: reduceMotion ? 0.12 : 0.22,
              ease: EASE_OUT,
            }}
            className={`relative surface-card w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto p-6 shadow-2xl min-w-0`}
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[var(--hairline-border)] mb-5">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-primary-text truncate">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-xs text-tertiary-text mt-0.5 truncate">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="btn-tactile w-8 h-8 rounded-lg bg-surface-lighter border border-[var(--hairline-border)] flex items-center justify-center text-secondary-text hover:text-primary-text shrink-0"
              >
                <FiX className="h-4 w-4" />
              </button>
            </div>

            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
