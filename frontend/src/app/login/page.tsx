'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage } from '@/lib/errors';
import GoogleAuthButton from '@/components/ui/GoogleAuthButton';
import { Mail, Lock, AlertCircle, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { loginWithEmail } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await loginWithEmail(email.trim(), password);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Invalid email address or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen text-[#171717] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 text-[14px] font-medium text-[#171717] hover:opacity-80 transition-opacity">
            <img
              src="/logo.png"
              alt="AI Resume Analyzer logo"
              className="w-7 h-7 rounded-md object-cover shrink-0 border border-[rgba(23,23,23,0.1)]"
            />
            <span>AI Resume Analyzer</span>
          </Link>
          <Link href="/register" className="text-[13px] text-[#525252] hover:text-[#171717] transition-colors">
            Create account
          </Link>
        </div>

        <div className="p-6 sm:p-8 rounded-xl bg-white border border-[rgba(23,23,23,0.1)] shadow-[0_1px_2px_rgba(0,0,0,0.05)] space-y-6">
          <div className="space-y-1">
            <h1 className="text-[24px] font-medium text-[#171717]">Sign in</h1>
            <p className="text-[13px] text-[#525252]">Access your recruiter workspace and candidate batches</p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-[#dc2626] text-[13px] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              <span>{error}</span>
            </div>
          )}

          <GoogleAuthButton
            label="Continue with Google"
            dividerLabel="or sign in with email"
            disabled={loading}
            onError={setError}
          />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-[13px] text-[#525252]">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" strokeWidth={1.5} />
                <input
                  id="email"
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 bg-white border border-[rgba(23,23,23,0.14)] text-[#171717] text-[14px] rounded-lg pl-9 pr-3 focus:outline-none focus:border-[#2563eb] placeholder-[#737373]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-[13px] text-[#525252]">
                  Password
                </label>
                <Link href="/forgot-password" className="text-[12px] text-[#1d4ed8] hover:underline">
                  Forgot password
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" strokeWidth={1.5} />
                <input
                  id="password"
                  type="password"
                  required
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 bg-white border border-[rgba(23,23,23,0.14)] text-[#171717] text-[14px] rounded-lg pl-9 pr-3 focus:outline-none focus:border-[#2563eb] placeholder-[#737373]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="sleek-btn-primary w-full h-10 text-[14px] cursor-pointer disabled:opacity-50 mt-2"
            >
              <span>{loading ? 'Signing in' : 'Sign in'}</span>
              {!loading && <ArrowRight className="w-4 h-4" strokeWidth={1.5} />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
