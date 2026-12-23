'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';
import { Mail, Lock, ShieldCheck, CheckCircle2, AlertCircle, Eye, EyeOff, ArrowLeft } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<'send_otp' | 'verify_otp' | 'new_password'>('send_otp');
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await api.post('/api/auth/send-otp', { email });
      setMessage(res.data.message || `Verification OTP sent to ${email}`);
      setStep('verify_otp');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Failed to send OTP code.'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const res = await api.post('/api/auth/verify-otp', { email, otp_code: otpCode });
      setMessage(res.data.message || 'Email verified');
      setStep('new_password');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Invalid or expired OTP code.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters and include uppercase, lowercase, number, and symbol.');
      return;
    }

    setLoading(true);

    try {
      const res = await api.post('/api/auth/reset-password-with-otp', {
        email,
        otp_code: otpCode,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setMessage(res.data.message || 'Password updated');
      setTimeout(() => {
        router.push('/login');
      }, 1200);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Password reset failed.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen text-[#171717] flex items-center justify-center p-6">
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
          <Link href="/login" className="text-[13px] text-[#525252] hover:text-[#171717] flex items-center gap-1.5">
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Sign in</span>
          </Link>
        </div>

        <div className="p-6 sm:p-8 rounded-xl bg-white border border-[rgba(23,23,23,0.1)] shadow-[0_1px_2px_rgba(0,0,0,0.05)] space-y-6">
          <div className="space-y-1">
            <h1 className="text-[24px] font-medium text-[#171717]">Reset password</h1>
            <p className="text-[13px] text-[#525252]">
              {step === 'send_otp' && 'Enter your registered email to receive a 6-digit verification code'}
              {step === 'verify_otp' && `Enter the 6-digit code sent to ${email}`}
              {step === 'new_password' && 'Choose a new password for your recruiter account'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 text-[12px]">
            {[
              { id: 'send_otp', label: '01 Email' },
              { id: 'verify_otp', label: '02 Verify' },
              { id: 'new_password', label: '03 Reset' },
            ].map((item, idx) => {
              const currentIdx = step === 'send_otp' ? 0 : step === 'verify_otp' ? 1 : 2;
              const isCurrent = idx === currentIdx;
              const isDone = idx < currentIdx;
              return (
                <div
                  key={item.id}
                  className={`px-3 py-2 rounded-lg border font-mono text-center ${
                    isCurrent
                      ? 'bg-[#f4f4f5] border-[#2563eb] text-[#171717] font-medium'
                      : isDone
                      ? 'bg-[#f0fdf4] border-[#bbf7d0] text-[#16a34a]'
                      : 'bg-[#fafafa] border-[rgba(23,23,23,0.08)] text-[#737373]'
                  }`}
                >
                  {item.label}
                </div>
              );
            })}
          </div>

          {message && (
            <div className="p-3 rounded-lg bg-[#f0fdf4] border border-[#bbf7d0] text-[#16a34a] text-[13px] flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              <span>{message}</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-[#dc2626] text-[13px] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              <span>{error}</span>
            </div>
          )}

          {step === 'send_otp' && (
            <form onSubmit={handleSendOTP} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="reset-email" className="block text-[13px] text-[#525252]">Email address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" strokeWidth={1.5} />
                  <input
                    id="reset-email"
                    type="email"
                    required
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-10 bg-white border border-[rgba(23,23,23,0.14)] text-[#171717] text-[14px] rounded-lg pl-9 pr-3 focus:outline-none focus:border-[#2563eb] placeholder-[#737373]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="sleek-btn-primary w-full h-10 text-[14px] cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Sending code' : 'Send verification code'}
              </button>
            </form>
          )}

          {step === 'verify_otp' && (
            <form onSubmit={handleVerifyOTP} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="otp-code" className="block text-[13px] text-[#525252]">6-digit OTP code</label>
                <div className="relative">
                  <ShieldCheck className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" strokeWidth={1.5} />
                  <input
                    id="otp-code"
                    type="text"
                    required
                    maxLength={6}
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    className="w-full h-10 bg-white border border-[rgba(23,23,23,0.14)] text-[#171717] text-[15px] font-mono tabular-nums tracking-[0.25em] text-center rounded-lg focus:outline-none focus:border-[#2563eb]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="sleek-btn-primary w-full h-10 text-[14px] cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Verifying' : 'Verify code'}
              </button>

              <button
                type="button"
                onClick={() => setStep('send_otp')}
                className="w-full text-center text-[13px] text-[#525252] hover:text-[#171717] cursor-pointer"
              >
                Use a different email
              </button>
            </form>
          )}

          {step === 'new_password' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="new-pass" className="block text-[13px] text-[#525252]">New password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" strokeWidth={1.5} />
                  <input
                    id="new-pass"
                    type={showNewPass ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full h-10 bg-white border border-[rgba(23,23,23,0.14)] text-[#171717] text-[14px] rounded-lg pl-9 pr-10 focus:outline-none focus:border-[#2563eb]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#171717]"
                  >
                    {showNewPass ? <EyeOff className="w-4 h-4" strokeWidth={1.5} /> : <Eye className="w-4 h-4" strokeWidth={1.5} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="confirm-pass" className="block text-[13px] text-[#525252]">Confirm password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" strokeWidth={1.5} />
                  <input
                    id="confirm-pass"
                    type={showConfirmPass ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full h-10 bg-white border border-[rgba(23,23,23,0.14)] text-[#171717] text-[14px] rounded-lg pl-9 pr-10 focus:outline-none focus:border-[#2563eb]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass(!showConfirmPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#171717]"
                  >
                    {showConfirmPass ? <EyeOff className="w-4 h-4" strokeWidth={1.5} /> : <Eye className="w-4 h-4" strokeWidth={1.5} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="sleek-btn-primary w-full h-10 text-[14px] cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Updating password' : 'Save new password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
