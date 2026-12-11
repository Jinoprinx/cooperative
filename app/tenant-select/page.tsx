'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { FiArrowLeft, FiArrowRight, FiBriefcase, FiPlus, FiSearch, FiX } from 'react-icons/fi';
import { useTenant } from '@/app/context/TenantContext';
import Navbar from '@/app/components/Navbar';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

interface FoundTenant {
  id: string;
  _id?: string;
  name: string;
  subdomain: string;
}

export default function TenantSelectPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<FoundTenant[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const { searchTenants } = useTenant();
  const resultsRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const heroOffset = shouldReduceMotion ? 0 : 12;

  useEffect(() => {
    if (results.length > 0 && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [results]);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setHasSearched(false);
    try {
      const found = await searchTenants(query);
      setResults(found || []);
    } finally {
      setLoading(false);
      setHasSearched(true);
    }
  };

  const handleSelect = (tenant: FoundTenant) => {
    const hostname = window.location.hostname;
    const port = window.location.port ? `:${window.location.port}` : '';
    const protocol = window.location.protocol;

    let newHostname = '';
    const parts = hostname.split('.');

    if (hostname === 'localhost' || (parts.length > 1 && parts[parts.length - 1] === 'localhost')) {
      newHostname = `${tenant.subdomain}.localhost`;
    } else {
      if (parts.length <= 2 || parts[0] === 'www') {
        newHostname = `${tenant.subdomain}.${hostname.replace('www.', '')}`;
      } else {
        parts[0] = tenant.subdomain;
        newHostname = parts.join('.');
      }
    }

    window.location.href = `${protocol}//${newHostname}${port}/auth/login`;
  };

  const handleRegisterNew = (e: React.MouseEvent) => {
    e.preventDefault();
    const hostname = window.location.hostname;
    const port = window.location.port ? `:${window.location.port}` : '';
    const protocol = window.location.protocol;

    let mainDomain = hostname;
    const parts = hostname.split('.');

    if (hostname.endsWith('localhost')) {
      mainDomain = 'localhost';
    } else if (hostname.endsWith('.vercel.app')) {
      mainDomain = parts.slice(-3).join('.');
    } else if (parts.length > 2 && parts[0] !== 'www') {
      mainDomain = parts.slice(1).join('.');
    }

    window.location.href = `${protocol}//${mainDomain}${port}/auth/register`;
  };

  return (
    <div className="min-h-screen bg-background text-primary-text relative overflow-x-hidden selection:bg-primary selection:text-white">
      {/* Subtle architectural grid & radial wash */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-grid-subtle opacity-80" />
        <div className="absolute inset-x-0 top-0 h-[460px] hero-gradient opacity-80" />
      </div>

      <Navbar />

      <main className="container mx-auto px-4 pt-28 pb-20 max-w-2xl relative z-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-secondary-text hover:text-primary-text transition-colors duration-150 mb-8 btn-tactile py-1.5 pr-3 rounded-full"
        >
          <FiArrowLeft className="w-3.5 h-3.5" />
          <span>Return Home</span>
        </Link>

        {/* Materialize badge */}
        <motion.div
          initial={{
            opacity: 0,
            scale: shouldReduceMotion ? 1 : 0.92,
            filter: shouldReduceMotion ? 'none' : 'blur(4px)',
          }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={
            shouldReduceMotion
              ? { duration: 0.16 }
              : { type: 'spring', bounce: 0, duration: 0.35 }
          }
          className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-6 shadow-[0_0_0_1px_var(--hairline-border)]"
        >
          <FiBriefcase className="w-6 h-6" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: heroOffset }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: shouldReduceMotion ? 0 : 0.04, ease: EASE_OUT }}
        >
          <h1 className="font-display font-normal text-4xl sm:text-5xl text-primary-text tracking-[-0.03em] leading-[1.08] text-balance mb-3">
            Locate your <span className="text-primary">Society.</span>
          </h1>
          <p className="text-sm sm:text-base text-secondary-text leading-relaxed mb-8 max-w-lg text-pretty">
            Enter your cooperative&apos;s name or subdomain to open your dedicated member portal.
          </p>
        </motion.div>

        {/* Search Card */}
        <motion.div
          initial={{ opacity: 0, y: heroOffset }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: shouldReduceMotion ? 0 : 0.08, ease: EASE_OUT }}
          className="surface-card p-3 sm:p-4 mb-6"
        >
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 flex items-center">
              <FiSearch className="w-4 h-4 text-tertiary-text absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by cooperative name or subdomain"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (hasSearched) setHasSearched(false);
                }}
                aria-label="Cooperative name or subdomain"
                className="input-apple !pl-10 !pr-9"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setResults([]);
                    setHasSearched(false);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 p-1 rounded-full text-tertiary-text hover:text-primary-text transition-colors btn-tactile"
                >
                  <FiX className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="btn-primary btn-tactile !rounded-xl !px-6 !py-3 text-sm font-semibold shrink-0 disabled:opacity-50"
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
          </form>
        </motion.div>

        {/* Search Results */}
        <div ref={resultsRef} className="space-y-3 mb-8">
          <AnimatePresence mode="popLayout">
            {results.length > 0 &&
              results.map((t, idx) => (
                <motion.button
                  key={t.subdomain}
                  type="button"
                  initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -6 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0.16 }
                      : {
                          type: 'spring',
                          bounce: 0,
                          duration: 0.32,
                          delay: Math.min(idx * 0.05, 0.15),
                        }
                  }
                  onClick={() => handleSelect(t)}
                  className="surface-card-interactive btn-tactile w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left group"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-[0_0_0_1px_var(--hairline-border)]">
                      <span className="font-bold text-lg">{t.name.charAt(0).toUpperCase()}</span>
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-primary-text group-hover:text-primary transition-colors truncate font-sans">
                        {t.name}
                      </h2>
                      <p className="text-xs text-secondary-text truncate mt-0.5">
                        {t.subdomain}.cooperatives.io
                      </p>
                    </div>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-white transition-colors duration-150">
                    <FiArrowRight className="w-4 h-4 text-secondary-text group-hover:text-white transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5" />
                  </div>
                </motion.button>
              ))}
          </AnimatePresence>

          {hasSearched && !loading && results.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="surface-card p-8 text-center"
            >
              <p className="text-sm font-medium text-primary-text mb-1">
                No matching societies found
              </p>
              <p className="text-xs text-secondary-text">
                Check the spelling or try searching by your cooperative&apos;s exact subdomain.
              </p>
            </motion.div>
          )}
        </div>

        {/* Divider */}
        <div className="flex items-center gap-4 my-6">
          <div className="h-px bg-[var(--hairline-border)] flex-1" />
          <span className="text-xs font-medium text-tertiary-text">Or register a new society</span>
          <div className="h-px bg-[var(--hairline-border)] flex-1" />
        </div>

        {/* Register Cooperative CTA */}
        <button
          type="button"
          onClick={handleRegisterNew}
          className="surface-card-interactive btn-tactile w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--surface-subtle)] shadow-[0_0_0_1px_var(--hairline-border)] flex items-center justify-center text-primary shrink-0">
              <FiPlus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-primary-text group-hover:text-primary transition-colors">
                Register a New Cooperative Portal
              </div>
              <div className="text-xs text-secondary-text mt-0.5">
                Launch a dedicated subdomain and admin workspace in minutes.
              </div>
            </div>
          </div>
          <FiArrowRight className="w-4 h-4 text-tertiary-text group-hover:text-primary shrink-0 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5" />
        </button>
      </main>
    </div>
  );
}
