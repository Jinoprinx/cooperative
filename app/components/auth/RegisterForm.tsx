'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { GoogleLogin } from '@react-oauth/google';
import { FcGoogle } from 'react-icons/fc';
import { FiAlertCircle, FiArrowRight, FiEye, FiEyeOff } from 'react-icons/fi';
import { useTenant } from '@/app/context/TenantContext';
import { getMainDomain } from '@/app/utils/domain';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

const registerSchema = z
  .object({
    firstName: z.string().min(2, 'First name must be at least 2 characters'),
    lastName: z.string().min(2, 'Last name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    countryCode: z.string().min(1, 'Required'),
    phoneNumber: z.string().min(7, 'Invalid number'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Confirm password is required'),
    coopName: z.string().optional(),
    subdomain: z.string().optional(),
    superAdminKey: z.string().optional(),
    referredByName: z.string().optional(),
    referredByPhone: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

export default function RegisterForm() {
  const router = useRouter();
  const { tenant, loading: tenantLoading } = useTenant();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [baseDomain, setBaseDomain] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const searchParams = useSearchParams();
  const rawJoinTenantId = searchParams.get('joinTenant');
  const joinTenantId =
    rawJoinTenantId && rawJoinTenantId !== 'undefined' && rawJoinTenantId !== 'null'
      ? rawJoinTenantId
      : null;
  const isJoiningTenant = !!tenant || !!joinTenantId;
  const effectiveTenantId = tenant?.id || tenant?._id || joinTenantId;

  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [googleIdToken, setGoogleIdToken] = useState('');
  const [googlePhone, setGooglePhone] = useState('');
  const [googleRefName, setGoogleRefName] = useState('');
  const [googleRefPhone, setGoogleRefPhone] = useState('');

  useEffect(() => {
    setBaseDomain(window.location.host);
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      countryCode: '+234',
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    setLoading(true);
    setError('');

    try {
      if (isJoiningTenant && !effectiveTenantId) {
        setError('Cooperative details could not be loaded. Please refresh the page and try again.');
        setLoading(false);
        return;
      }

      const localPhone = data.phoneNumber.trim().replace(/^0+/, '');
      const payload: any = {
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        email: data.email.trim().toLowerCase(),
        password: data.password,
        phoneNumber: `${data.countryCode}${localPhone}`,
        coopName: data.coopName,
        subdomain: data.subdomain,
        superAdminKey: data.superAdminKey,
        tenantId: effectiveTenantId,
      };

      if (data.referredByName || data.referredByPhone) {
        payload.referredBy = {
          name: data.referredByName,
          phoneNumber: data.referredByPhone,
        };
      }

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/register${isJoiningTenant ? '/member' : ''}`,
        payload
      );

      if (data.superAdminKey) {
        router.push(
          `/auth/login?message=${encodeURIComponent('Super Admin account activated. Please sign in.')}`
        );
      } else {
        const resolvedTid = response.data?.tenantId || response.data?.tenant?.id || effectiveTenantId || '';
        const params = new URLSearchParams({
          email: data.email.trim().toLowerCase(),
        });
        if (resolvedTid) params.set('tenantId', String(resolvedTid));
        if (response.data?.emailSent === false && response.data?.warning) {
          params.set('warning', response.data.warning);
        }
        router.push(`/auth/verify-email?${params.toString()}`);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to register. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = (credentialResponse: any) => {
    setGoogleIdToken(credentialResponse.credential);
    setShowCompletionModal(true);
  };

  const submitGoogleSignup = async () => {
    if (!googlePhone) {
      setError('Phone number is required');
      setShowCompletionModal(false);
      return;
    }
    if (!effectiveTenantId) {
      setError('Cooperative details could not be loaded. Please refresh the page and try again.');
      setShowCompletionModal(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const payload: any = {
        idToken: googleIdToken,
        tenantId: effectiveTenantId,
        phoneNumber: googlePhone,
      };
      if (googleRefName || googleRefPhone) {
        payload.referredBy = {
          name: googleRefName,
          phoneNumber: googleRefPhone,
        };
      }
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/google/register`,
        payload
      );
      router.push(`/auth/login?message=${encodeURIComponent(response.data.message)}`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Google registration failed');
      setShowCompletionModal(false);
    } finally {
      setLoading(false);
    }
  };

  const redirectToMainDomain = () => {
    const tid = tenant?.id || tenant?._id;
    if (!tid) {
      setError('Cooperative details are still loading. Please try again in a moment.');
      return;
    }
    const mainDomain = getMainDomain();
    const protocol = window.location.protocol;
    window.location.href = `${protocol}//${mainDomain}/auth/register?joinTenant=${tid}`;
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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

      {!tenant && isJoiningTenant && !!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
        <div className="space-y-4 pb-1">
          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => setError('Google Sign Up failed: Request blocked or cancelled')}
              use_fedcm_for_prompt={true}
              theme="filled_black"
              shape="pill"
              text="signup_with"
            />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-px bg-[var(--hairline-border)] flex-1" />
            <span className="text-xs font-medium text-tertiary-text">or fill in your details</span>
            <div className="h-px bg-[var(--hairline-border)] flex-1" />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="firstName" className="block text-xs font-semibold text-secondary-text mb-1.5">
            First Name
          </label>
          <input
            id="firstName"
            type="text"
            className={`input-apple ${errors.firstName ? 'input-apple-error' : ''}`}
            placeholder="John"
            {...register('firstName')}
          />
          {errors.firstName && (
            <p className="mt-1.5 text-xs font-medium text-red-500">{errors.firstName.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="lastName" className="block text-xs font-semibold text-secondary-text mb-1.5">
            Last Name
          </label>
          <input
            id="lastName"
            type="text"
            className={`input-apple ${errors.lastName ? 'input-apple-error' : ''}`}
            placeholder="Doe"
            {...register('lastName')}
          />
          {errors.lastName && (
            <p className="mt-1.5 text-xs font-medium text-red-500">{errors.lastName.message}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="email" className="block text-xs font-semibold text-secondary-text mb-1.5">
          Email Address
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          className={`input-apple ${errors.email ? 'input-apple-error' : ''}`}
          placeholder="john@example.com"
          {...register('email')}
        />
        {errors.email && (
          <p className="mt-1.5 text-xs font-medium text-red-500">{errors.email.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="phoneNumber" className="block text-xs font-semibold text-secondary-text mb-1.5">
          Phone Number
        </label>
        <div className="flex gap-2.5">
          <select
            aria-label="Country code"
            className="input-apple !w-28 shrink-0 cursor-pointer"
            {...register('countryCode')}
          >
            <option value="+234" className="bg-surface text-primary-text">
              🇳🇬 +234
            </option>
            <option value="+1" className="bg-surface text-primary-text">
              🇺🇸 +1
            </option>
            <option value="+44" className="bg-surface text-primary-text">
              🇬🇧 +44
            </option>
            <option value="+233" className="bg-surface text-primary-text">
              🇬🇭 +233
            </option>
          </select>
          <input
            id="phoneNumber"
            type="tel"
            className={`input-apple flex-1 ${errors.phoneNumber ? 'input-apple-error' : ''}`}
            placeholder="0803 123 4567"
            {...register('phoneNumber')}
          />
        </div>
        {(errors.phoneNumber || errors.countryCode) && (
          <p className="mt-1.5 text-xs font-medium text-red-500">
            {errors.phoneNumber?.message || errors.countryCode?.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="password" className="block text-xs font-semibold text-secondary-text mb-1.5">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className={`input-apple !pr-10 ${errors.password ? 'input-apple-error' : ''}`}
              placeholder="Min. 8 characters"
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
            <p className="mt-1.5 text-xs font-medium text-red-500">{errors.password.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="confirmPassword" className="block text-xs font-semibold text-secondary-text mb-1.5">
            Confirm Password
          </label>
          <div className="relative">
            <input
              id="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className={`input-apple !pr-10 ${errors.confirmPassword ? 'input-apple-error' : ''}`}
              placeholder="Repeat password"
              {...register('confirmPassword')}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-tertiary-text hover:text-primary-text transition-colors btn-tactile"
            >
              {showConfirmPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1.5 text-xs font-medium text-red-500">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>
      </div>

      {isJoiningTenant && (
        <div className="pt-4 mt-2 border-t border-[var(--hairline-border)] space-y-3">
          <div>
            <h3 className="text-xs font-semibold text-primary-text">Referral (Optional)</h3>
            <p className="text-xs text-tertiary-text mt-0.5">
              Let your cooperative know who referred you.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="referredByName" className="block text-xs font-semibold text-secondary-text mb-1.5">
                Referrer Name
              </label>
              <input
                id="referredByName"
                type="text"
                className="input-apple"
                placeholder="Full name"
                {...register('referredByName')}
              />
            </div>
            <div>
              <label htmlFor="referredByPhone" className="block text-xs font-semibold text-secondary-text mb-1.5">
                Referrer Phone
              </label>
              <input
                id="referredByPhone"
                type="tel"
                className="input-apple"
                placeholder="Phone number"
                {...register('referredByPhone')}
              />
            </div>
          </div>
        </div>
      )}

      {!isJoiningTenant && (
        <div className="pt-4 mt-2 border-t border-[var(--hairline-border)] space-y-4">
          <div>
            <h3 className="text-xs font-semibold text-primary-text">Cooperative Details</h3>
            <p className="text-xs text-tertiary-text mt-0.5">
              Set up your society&apos;s dedicated subdomain and portal.
            </p>
          </div>

          <div>
            <label htmlFor="coopName" className="block text-xs font-semibold text-secondary-text mb-1.5">
              Cooperative Name
            </label>
            <input
              id="coopName"
              type="text"
              className={`input-apple ${errors.coopName ? 'input-apple-error' : ''}`}
              placeholder="e.g. Nexus Alpha Cooperative"
              {...register('coopName')}
            />
            {errors.coopName && (
              <p className="mt-1.5 text-xs font-medium text-red-500">{errors.coopName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="subdomain" className="block text-xs font-semibold text-secondary-text mb-1.5">
              Desired Subdomain
            </label>
            <div className="flex items-stretch">
              <input
                id="subdomain"
                type="text"
                className={`input-apple !rounded-r-none flex-1 min-w-0 ${errors.subdomain ? 'input-apple-error' : ''}`}
                placeholder="nexus-alpha"
                {...register('subdomain')}
              />
              <div className="px-3 flex items-center rounded-r-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border-strong)] text-xs font-medium text-secondary-text max-w-[160px] truncate">
                .{baseDomain || 'cooperatives.io'}
              </div>
            </div>
            {errors.subdomain && (
              <p className="mt-1.5 text-xs font-medium text-red-500">{errors.subdomain.message}</p>
            )}
          </div>
        </div>
      )}

      <div>
        <label htmlFor="superAdminKey" className="block text-xs font-semibold text-secondary-text mb-1.5">
          Super Admin Key (Optional)
        </label>
        <input
          id="superAdminKey"
          type="text"
          className="input-apple"
          placeholder="Access key if applicable"
          {...register('superAdminKey')}
        />
      </div>

      <button
        type="submit"
        disabled={loading || tenantLoading}
        className="w-full btn-primary btn-tactile !rounded-xl !py-3 text-sm font-semibold relative mt-2 disabled:opacity-50"
      >
        <span className={loading ? 'opacity-0' : 'opacity-100 inline-flex items-center gap-2'}>
          {isJoiningTenant ? 'Register Membership' : 'Register Cooperative'}
          <FiArrowRight className="w-4 h-4" />
        </span>
        {loading && (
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
            <span>Sign up with Google</span>
          </button>
        </div>
      )}

      <AnimatePresence>
        {showCompletionModal && (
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
                Complete Profile
              </h3>
              <p className="text-xs sm:text-sm text-secondary-text mb-5 leading-relaxed">
                Just one more step to finish your cooperative account.
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={googlePhone}
                    onChange={(e) => setGooglePhone(e.target.value)}
                    className="input-apple"
                    placeholder="08031234567"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1.5">
                    Referred By Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={googleRefName}
                    onChange={(e) => setGoogleRefName(e.target.value)}
                    className="input-apple"
                    placeholder="Name"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-secondary-text mb-1.5">
                    Referred By Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={googleRefPhone}
                    onChange={(e) => setGoogleRefPhone(e.target.value)}
                    className="input-apple"
                    placeholder="Phone"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCompletionModal(false)}
                    className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-secondary-text hover:text-primary-text bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] btn-tactile transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={submitGoogleSignup}
                    disabled={loading}
                    className="flex-1 btn-primary btn-tactile !rounded-xl !py-2.5 text-xs font-semibold disabled:opacity-50"
                  >
                    Complete
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
