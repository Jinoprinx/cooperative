'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { FiAlertCircle, FiArrowRight, FiCheck, FiEye, FiEyeOff } from 'react-icons/fi';
import { FcGoogle } from 'react-icons/fc';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { GoogleLogin } from '@react-oauth/google';
import axios from 'axios';
import { useAuth } from '@/app/context/AuthContext';
import { useTenant } from '@/app/context/TenantContext';
import { getMainDomain } from '@/app/utils/domain';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

const loginSchema = z.object({
  credential: z.string().min(1, 'Email or phone number is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginForm() {
  const { login, handleGoogleAuthSuccess, loading: authLoading } = useAuth();
  const [error, setError] = useState('');
  const [sessionNotice, setSessionNotice] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reason = new URLSearchParams(window.location.search).get('reason');
    if (reason === 'inactivity') {
      setSessionNotice('You were signed out due to inactivity. Please sign in again.');
    } else if (reason === 'session_expired') {
      setSessionNotice('Your session expired. Please sign in again.');
    }
  }, []);
  const [showPassword, setShowPassword] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [availableTenants, setAvailableTenants] = useState<any[]>([]);
  const [googleIdToken, setGoogleIdToken] = useState('');
  const shouldReduceMotion = useReducedMotion();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const { tenant } = useTenant();

  const onSubmit = async (data: LoginFormData) => {
    setError('');
    setSessionNotice('');
    setLoading(true);
    try {
      await login(data.credential, data.password, tenant?.id || tenant?._id);
    } catch (err: any) {
      setError(err.message || 'Failed to login. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    setGoogleIdToken(credentialResponse.credential);
    setLoading(true);
    setError('');
    try {
      const response = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/google/login`, {
        idToken: credentialResponse.credential,
        tenantId: tenant?.id || tenant?._id,
      });

      if (response.data.needsSelection) {
        setAvailableTenants(response.data.tenants);
        setShowPicker(true);
      } else {
        handleGoogleAuthSuccess(response.data.token, response.data.user);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Google Sign In failed');
    } finally {
      setLoading(false);
    }
  };

  const selectTenant = async (selectedTenantId: string) => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/google/select-tenant`, {
        idToken: googleIdToken,
        tenantId: selectedTenantId,
      });
      handleGoogleAuthSuccess(response.data.token, response.data.user);
      setShowPicker(false);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Tenant selection failed');
    } finally {
      setLoading(false);
    }
  };

  const redirectToMainDomain = () => {
    const mainDomain = getMainDomain();
    const protocol = window.location.protocol;
    // We add ?sso=true to bust the browser's 307 redirect cache from the old middleware
    window.location.href = `${protocol}//${mainDomain}/auth/login?sso=true`;
  };

  const isBusy = loading || authLoading;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <AnimatePresence initial={false}>
        {sessionNotice && !error && (
          <motion.div
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -6 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            role="status"
            className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3.5 py-3 flex items-start gap-2.5"
          >
            <FiAlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-xs font-medium text-amber-600 dark:text-amber-400 leading-relaxed">
              {sessionNotice}
            </p>
          </motion.div>
        )}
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

      {!tenant && !!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
        <div className="space-y-4">
          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => setError('Google Sign In failed: Request blocked or cancelled')}
              use_fedcm_for_prompt={true}
              theme="filled_black"
              shape="pill"
              text="signin_with"
            />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-px bg-[var(--hairline-border)] flex-1" />
            <span className="text-xs font-medium text-tertiary-text">or continue with email</span>
            <div className="h-px bg-[var(--hairline-border)] flex-1" />
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label
            htmlFor="credential"
            className="block text-xs font-semibold text-secondary-text mb-1.5"
          >
            Email or Phone Number
          </label>
          <input
            id="credential"
            type="text"
            autoComplete="email"
            className={`input-apple ${errors.credential ? 'input-apple-error' : ''}`}
            placeholder="name@example.com or 0803..."
            {...register('credential')}
          />
          {errors.credential && (
            <p className="mt-1.5 text-xs font-medium text-red-500">
              {errors.credential.message}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-secondary-text"
            >
              Password
            </label>
            <Link
              href="/auth/forgot-password"
              className="text-xs font-medium text-primary hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className={`input-apple !pr-10 ${errors.password ? 'input-apple-error' : ''}`}
              placeholder="Enter your password"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-tertiary-text hover:text-primary-text transition-colors btn-tactile"
            >
              {showPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1.5 text-xs font-medium text-red-500">
              {errors.password.message}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <label htmlFor="remember-me" className="inline-flex items-center gap-2.5 cursor-pointer select-none">
          <span className="relative flex items-center justify-center">
            <input
              id="remember-me"
              name="remember-me"
              type="checkbox"
              className="peer appearance-none h-4 w-4 rounded border border-[var(--hairline-border-strong)] bg-[var(--surface-subtle)] checked:bg-primary checked:border-primary transition-colors cursor-pointer"
            />
            <FiCheck className="w-3 h-3 text-white absolute pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity" />
          </span>
          <span className="text-xs font-medium text-secondary-text hover:text-primary-text transition-colors">
            Keep me signed in
          </span>
        </label>
      </div>

      <button
        type="submit"
        disabled={isBusy}
        className="w-full btn-primary btn-tactile !rounded-xl !py-3 text-sm font-semibold relative disabled:opacity-50"
      >
        <span className={isBusy ? 'opacity-0' : 'opacity-100 inline-flex items-center gap-2'}>
          Sign In
          <FiArrowRight className="w-4 h-4" />
        </span>
        {isBusy && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          </div>
        )}
      </button>

      {tenant && (
        <div className="space-y-4 pt-1">
          <div className="flex items-center gap-3">
            <div className="h-px bg-[var(--hairline-border)] flex-1" />
            <span className="text-xs font-medium text-tertiary-text">or</span>
            <div className="h-px bg-[var(--hairline-border)] flex-1" />
          </div>
          <button
            type="button"
            onClick={redirectToMainDomain}
            className="w-full bg-surface hover:bg-surface-lighter text-primary-text font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2.5 transition-colors shadow-[0_0_0_1px_var(--hairline-border-strong)] btn-tactile text-sm"
          >
            <FcGoogle className="text-lg" />
            <span>Sign in with Google</span>
          </button>
        </div>
      )}

      <AnimatePresence>
        {showPicker && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
          >
            <motion.div
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 8 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 8 }
              }
              transition={
                shouldReduceMotion
                  ? { duration: 0.16 }
                  : { type: 'spring', bounce: 0, duration: 0.28 }
              }
              className="surface-card p-6 sm:p-7 rounded-2xl w-full max-w-md relative"
            >
              <h3 className="font-display font-normal text-2xl mb-1.5 text-primary-text">
                Select Cooperative
              </h3>
              <p className="text-xs sm:text-sm text-secondary-text mb-5 leading-relaxed">
                You are a member of multiple cooperatives. Choose one to continue.
              </p>

              <div className="space-y-2.5">
                {availableTenants.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => selectTenant(t.id)}
                    disabled={loading}
                    className="surface-card-interactive btn-tactile w-full p-3.5 rounded-xl flex items-center justify-between gap-3 text-left group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <span className="font-bold text-base">{t.name[0]}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-primary-text group-hover:text-primary transition-colors truncate">
                          {t.name}
                        </div>
                        <div className="text-xs text-secondary-text truncate">
                          {t.subdomain}.cooperatives.io
                        </div>
                      </div>
                    </div>
                    <FiArrowRight className="w-4 h-4 text-tertiary-text group-hover:text-primary shrink-0" />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowPicker(false)}
                className="w-full mt-5 py-2.5 rounded-xl text-xs font-semibold text-secondary-text hover:text-primary-text bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] btn-tactile transition-colors"
              >
                Cancel
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
