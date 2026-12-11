'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import axios from 'axios';
import Link from 'next/link';
import { FiAlertCircle, FiArrowLeft, FiArrowRight, FiCheckCircle } from 'react-icons/fi';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useTenant } from '@/app/context/TenantContext';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

const schema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
});

type FormData = z.infer<typeof schema>;

export default function ForgotPasswordForm() {
  const { tenant } = useTenant();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      setError(null);
      setSuccess(null);
      const effectiveTenantId = tenant?.id || tenant?._id;
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/forgot-password`,
        {
          ...data,
          origin: window.location.origin,
          ...(effectiveTenantId ? { tenantId: effectiveTenantId } : {}),
        }
      );
      setSuccess(response.data.message);
    } catch (err: any) {
      setError(err.response?.data?.message || 'An error occurred');
    }
  };

  if (success) {
    return (
      <motion.div
        initial={
          shouldReduceMotion
            ? { opacity: 0 }
            : { opacity: 0, scale: 0.94, filter: 'blur(4px)' }
        }
        animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
        transition={
          shouldReduceMotion
            ? { duration: 0.16 }
            : { type: 'spring', bounce: 0, duration: 0.35 }
        }
        className="text-center py-4"
      >
        <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-[0_0_0_1px_rgba(16,185,129,0.2)]">
          <FiCheckCircle className="text-emerald-500 w-7 h-7" />
        </div>
        <h3 className="font-display font-normal text-2xl text-primary-text mb-2">
          Reset Link Sent
        </h3>
        <p className="text-sm text-secondary-text leading-relaxed max-w-xs mx-auto mb-7">
          Check your email or phone number for your account recovery instructions.
        </p>
        <Link
          href="/auth/login"
          className="btn-secondary btn-tactile inline-flex items-center gap-2 !rounded-xl !px-6 !py-2.5 text-sm font-semibold"
        >
          <FiArrowLeft className="w-4 h-4" />
          Back to Sign In
        </Link>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <AnimatePresence initial={false}>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -6 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            role="alert"
            className="rounded-xl bg-red-500/10 border border-red-500/20 px-3.5 py-3 flex items-start gap-2.5"
          >
            <FiAlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <p className="text-xs font-medium text-red-500 leading-relaxed">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div>
        <label htmlFor="email" className="block text-xs font-semibold text-secondary-text mb-1.5">
          Email Address
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          className={`input-apple ${errors.email ? 'input-apple-error' : ''}`}
          placeholder="name@example.com"
          {...register('email')}
        />
        {errors.email && (
          <p className="mt-1.5 text-xs font-medium text-red-500">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-4">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full btn-primary btn-tactile !rounded-xl !py-3 text-sm font-semibold relative disabled:opacity-50"
        >
          <span className={isSubmitting ? 'opacity-0' : 'opacity-100 inline-flex items-center gap-2'}>
            Send Reset Link
            <FiArrowRight className="w-4 h-4" />
          </span>
          {isSubmitting && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            </div>
          )}
        </button>

        <Link
          href="/auth/login"
          className="flex items-center justify-center gap-2 text-xs font-semibold text-secondary-text hover:text-primary-text transition-colors py-1.5 btn-tactile"
        >
          <FiArrowLeft className="w-3.5 h-3.5" />
          Back to Sign In
        </Link>
      </div>
    </form>
  );
}
