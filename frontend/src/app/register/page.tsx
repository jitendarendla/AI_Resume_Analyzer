'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage } from '@/lib/errors';
import GoogleAuthButton from '@/components/ui/GoogleAuthButton';
import { User, Mail, Building, Lock, AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const { registerUser } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters and include uppercase, lowercase, number, and symbol.');
      return;
    }

    setLoading(true);

    try {
      await registerUser(name.trim(), email.trim(), company.trim() || 'Recruitment Agency', password);
      setSuccess('Account created. Redirecting to dashboard');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Account registration failed.'));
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
          <Link href="/login" className="text-[13px] text-[#525252] hover:text-[#171717] transition-colors">
            Sign in
          </Link>
        </div>

        <div className="p-6 sm:p-8 rounded-xl bg-white border border-[rgba(23,23,23,0.1)] shadow-[0_1px_2px_rgba(0,0,0,0.05)] space-y-5">
          <div className="space-y-1">
            <h1 className="text-[24px] font-medium text-[#171717]">Create recruiter account</h1>
            <p className="text-[13px] text-[#525252]">Set up your workspace to upload and export candidate batches</p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-[#dc2626] text-[13px] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 rounded-lg bg-[#f0fdf4] border border-[#bbf7d0] text-[#16a34a] text-[13px] flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              <span>{success}</span>
            </div>
          )}

          <GoogleAuthButton
            label="Sign up with Google"
            dividerLabel="or register with work email"
            company={company}
            disabled={loading}
            onError={setError}
          />

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <label htmlFor="name" className="block text-[13px] text-[#525252]">Full name</label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" strokeWidth={1.5} />
                <input
                  id="name"
                  type="text"
                  required
                  placeholder="Hannah Abbott"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 bg-white border border-[rgba(23,23,23,0.14)] text-[#171717] text-[14px] rounded-lg pl-9 pr-3 focus:outline-none focus:border-[#2563eb] placeholder-[#737373]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-email" className="block text-[13px] text-[#525252]">Email address</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" strokeWidth={1.5} />
                <input
                  id="reg-email"
                  type="email"
                  required
                  placeholder="hannah@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 bg-white border border-[rgba(23,23,23,0.14)] text-[#171717] text-[14px] rounded-lg pl-9 pr-3 focus:outline-none focus:border-[#2563eb] placeholder-[#737373]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="company" className="block text-[13px] text-[#525252]">Company or agency</label>
              <div className="relative">
                <Building className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" strokeWidth={1.5} />
                <input
                  id="company"
                  type="text"
                  placeholder="Northstar Recruiting"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full h-10 bg-white border border-[rgba(23,23,23,0.14)] text-[#171717] text-[14px] rounded-lg pl-9 pr-3 focus:outline-none focus:border-[#2563eb] placeholder-[#737373]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-password" className="block text-[13px] text-[#525252]">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" strokeWidth={1.5} />
                <input
                  id="reg-password"
                  type="password"
                  required
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 bg-white border border-[rgba(23,23,23,0.14)] text-[#171717] text-[14px] rounded-lg pl-9 pr-3 focus:outline-none focus:border-[#2563eb] placeholder-[#737373]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-confirm" className="block text-[13px] text-[#525252]">Confirm password</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" strokeWidth={1.5} />
                <input
                  id="reg-confirm"
                  type="password"
                  required
                  placeholder="Repeat password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full h-10 bg-white border border-[rgba(23,23,23,0.14)] text-[#171717] text-[14px] rounded-lg pl-9 pr-3 focus:outline-none focus:border-[#2563eb] placeholder-[#737373]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="sleek-btn-primary w-full h-10 text-[14px] cursor-pointer disabled:opacity-50 mt-2"
            >
              <span>{loading ? 'Creating account' : 'Create account'}</span>
              {!loading && <ArrowRight className="w-4 h-4" strokeWidth={1.5} />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
