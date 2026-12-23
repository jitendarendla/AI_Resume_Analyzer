'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import FloatingDock from '@/components/layout/FloatingDock';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';
import { Lock, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';

export default function ChangePasswordPage() {
  const { user } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isSuccess, setIsSuccess] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!currentPassword) {
      setError('Enter your current password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters and include uppercase, lowercase, number, and symbol.');
      return;
    }

    setLoading(true);

    try {
      const res = await api.post('/api/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      setMessage(res.data.message || 'Password updated.');
      setIsSuccess(true);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Failed to update password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen text-[#171717] pb-24" suppressHydrationWarning>
      <Navbar />

      <main className="pt-24 max-w-lg mx-auto px-6 space-y-6">
        <div className="flex items-center justify-between border-b border-[rgba(23,23,23,0.08)] pb-4">
          <div>
            <h1 className="text-[28px] font-medium text-[#171717]">Change password</h1>
            <p className="text-[13px] text-[#737373] mt-1">{user?.email || 'Recruiter account'}</p>
          </div>
          <Link href="/dashboard" className="btn-secondary h-9 px-3 text-[13px]">
            <ArrowLeft className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
            <span>Back</span>
          </Link>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-[#dc2626] text-[13px] flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        {!isSuccess ? (
          <form
            onSubmit={handleChangePassword}
            className="bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] rounded-xl p-6 space-y-4"
          >
            <div className="space-y-1.5">
              <label htmlFor="current-pw" className="block text-[13px] text-[#525252]">Current password</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" strokeWidth={1.5} />
                <input
                  id="current-pw"
                  type="password"
                  required
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full h-10 bg-white border border-[rgba(23,23,23,0.14)] text-[#171717] text-[14px] rounded-lg pl-9 pr-3 focus:outline-none focus:border-[#2563eb] placeholder-[#737373]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="new-pw" className="block text-[13px] text-[#525252]">New password</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" strokeWidth={1.5} />
                <input
                  id="new-pw"
                  type="password"
                  required
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-10 bg-white border border-[rgba(23,23,23,0.14)] text-[#171717] text-[14px] rounded-lg pl-9 pr-3 focus:outline-none focus:border-[#2563eb] placeholder-[#737373]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="confirm-pw" className="block text-[13px] text-[#525252]">Confirm new password</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" strokeWidth={1.5} />
                <input
                  id="confirm-pw"
                  type="password"
                  required
                  placeholder="Repeat new password"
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
              {loading ? 'Updating password' : 'Update password'}
            </button>
          </form>
        ) : (
          <div className="bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-[#16a34a]">
              <CheckCircle2 className="w-5 h-5" strokeWidth={1.5} />
              <h2 className="text-[16px] font-medium text-[#171717]">Password updated</h2>
            </div>
            <p className="text-[13px] text-[#525252]">{message}</p>
            <Link href="/dashboard" className="sleek-btn-primary h-10 px-4 text-[14px]">
              Return to dashboard
            </Link>
          </div>
        )}
      </main>

      <FloatingDock />
    </div>
  );
}
