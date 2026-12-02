'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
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
    } catch (err: any) {
      setError(err.message || 'Invalid email address or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#141415] text-[#ededed] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-[14px] font-medium text-[#ededed] hover:opacity-80 transition-opacity">
            AI Resume Analyzer
          </Link>
          <Link href="/register" className="text-[13px] text-[#a1a1a6] hover:text-[#ededed] transition-colors">
            Create account
          </Link>
        </div>

        <div className="p-6 sm:p-8 rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.08)] space-y-6">
          <div className="space-y-1">
            <h1 className="text-[24px] font-medium text-[#ededed]">Sign in</h1>
            <p className="text-[13px] text-[#a1a1a6]">Access your recruiter workspace and candidate batches</p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-[#e5484d]/10 border border-[#e5484d]/25 text-[#e5484d] text-[13px] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-[13px] text-[#a1a1a6]">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#85858b]" strokeWidth={1.5} />
                <input
                  id="email"
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 bg-[#141415] border border-[rgba(237,237,237,0.1)] text-[#ededed] text-[14px] rounded-lg pl-9 pr-3 focus:outline-none focus:border-[#3b82f6] placeholder-[#85858b]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-[13px] text-[#a1a1a6]">
                  Password
                </label>
                <Link href="/forgot-password" className="text-[12px] text-[#60a5fa] hover:underline">
                  Forgot password
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#85858b]" strokeWidth={1.5} />
                <input
                  id="password"
                  type="password"
                  required
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 bg-[#141415] border border-[rgba(237,237,237,0.1)] text-[#ededed] text-[14px] rounded-lg pl-9 pr-3 focus:outline-none focus:border-[#3b82f6] placeholder-[#85858b]"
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
