'use client';

import { useState, useRef, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { FiAlertCircle, FiArrowLeft, FiArrowRight, FiCheckCircle, FiMail } from 'react-icons/fi';
import AuthLayout from '@/app/components/auth/AuthLayout';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  const tenantId = searchParams.get('tenantId') || '';
  const initialWarning = searchParams.get('warning') || '';
  const shouldReduceMotion = useReducedMotion();

  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState(initialWarning);
  const [success, setSuccess] = useState('');
  const [timer, setTimer] = useState(initialWarning ? 0 : 60);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!email) {
      router.push('/auth/register');
    }
  }, [email, router]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleChange = (index: number, value: string) => {
    const digits = value.replace(/\D/g, '');
    if (!digits && value !== '') return;

    if (digits.length > 1) {
      const next = [...code];
      for (let i = 0; i < 6 && index + i < 6; i++) {
        next[index + i] = digits[i] || next[index + i];
      }
      setCode(next);
      const focusIdx = Math.min(index + digits.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const newCode = [...code];
    newCode[index] = digits;
    setCode(newCode);

    if (digits && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setCode(next);
    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const otp = code.join('');
    if (otp.length !== 6) {
      setError('Please enter the 6-digit code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/verify-email`, {
        email,
        code: otp,
        ...(tenantId ? { tenantId } : {}),
      });

      setSuccess(response.data.message);
      setTimeout(() => {
        router.push('/auth/login');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Verification failed');
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (timer > 0) return;

    setResending(true);
    setError('');
    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/resend-code`, {
        email,
        ...(tenantId ? { tenantId } : {}),
      });
      setSuccess('Verification code resent!');
      setTimer(60);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to resend code');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="mx-auto w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-3.5 shadow-[0_0_0_1px_var(--hairline-border)]">
          <FiMail className="w-5 h-5 text-primary" />
        </div>
        <p className="text-secondary-text text-xs sm:text-sm leading-relaxed">
          We&apos;ve sent a 6-digit verification code to{' '}
          <span className="text-primary-text font-semibold block mt-0.5">{email}</span>
        </p>
      </div>

      <form onSubmit={handleVerify} className="space-y-5">
        <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
          {code.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onPaste={handlePaste}
              onKeyDown={(e) => handleKeyDown(index, e)}
              aria-label={`Verification code digit ${index + 1}`}
              className="input-apple !px-0 h-12 sm:h-14 text-center text-lg sm:text-xl font-bold tabular-nums"
            />
          ))}
        </div>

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
          {success && (
            <motion.div
              initial={{ opacity: 0, y: shouldReduceMotion ? 0 : -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -6 }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
              className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-3 flex items-start gap-2.5"
            >
              <FiCheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <p className="text-xs font-medium text-emerald-500 leading-relaxed">{success}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="submit"
          disabled={loading || code.some((d) => !d)}
          className="w-full btn-primary btn-tactile !rounded-xl !py-3 text-sm font-semibold relative disabled:opacity-50"
        >
          <span className={loading ? 'opacity-0' : 'opacity-100 inline-flex items-center gap-2'}>
            Verify Email
            <FiArrowRight className="w-4 h-4" />
          </span>
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            </div>
          )}
        </button>

        <div className="text-center space-y-3 pt-1">
          <p className="text-xs text-secondary-text">
            Didn&apos;t receive the code?{' '}
            <button
              type="button"
              onClick={handleResend}
              disabled={timer > 0 || resending}
              className={`text-primary font-semibold hover:underline btn-tactile tabular-nums ${
                timer > 0 ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {resending ? 'Resending...' : timer > 0 ? `Resend in ${timer}s` : 'Resend Code'}
            </button>
          </p>

          <button
            type="button"
            onClick={() => router.push('/auth/register')}
            className="inline-flex items-center justify-center gap-2 text-xs font-semibold text-secondary-text hover:text-primary-text transition-colors mx-auto btn-tactile py-1"
          >
            <FiArrowLeft className="w-3.5 h-3.5" />
            Back to registration
          </button>
        </div>
      </form>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <AuthLayout
      title="Verify your Email"
      subtitle="Enter the code sent to your inbox"
      linkText="Sign in"
      linkHref="/auth/login"
    >
      <Suspense
        fallback={
          <div className="flex justify-center p-8">
            <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        }
      >
        <VerifyEmailContent />
      </Suspense>
    </AuthLayout>
  );
}
