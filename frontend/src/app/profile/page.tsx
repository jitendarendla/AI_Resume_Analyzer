'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import FloatingDock from '@/components/layout/FloatingDock';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';
import { formatLocalDateTime } from '@/lib/dateUtils';
import {
  User,
  Mail,
  Phone,
  Building,
  Briefcase,
  MapPin,
  Link2,
  Pencil,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Save,
  X,
} from 'lucide-react';

interface ProfileFormState {
  name: string;
  email: string;
  phone: string;
  company: string;
  job_title: string;
  location: string;
  linkedin: string;
  bio: string;
}

const emptyForm: ProfileFormState = {
  name: '',
  email: '',
  phone: '',
  company: '',
  job_title: '',
  location: '',
  linkedin: '',
  bio: '',
};

type ProfileRecord = Partial<ProfileFormState> & {
  id?: string;
  name?: string;
  email?: string;
  full_name?: string;
  created_at?: string;
  is_admin?: boolean;
};

export default function ProfilePage() {
  const router = useRouter();
  const { user, token, updateProfile, isLoading } = useAuth();

  const [profileData, setProfileData] = useState<ProfileRecord | null>(null);
  const [form, setForm] = useState<ProfileFormState>(emptyForm);
  const [isEditing, setIsEditing] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const syncFormFromUser = (src: Partial<ProfileRecord> | null | undefined) => {
    setForm({
      name: src?.name || '',
      email: src?.email || '',
      phone: src?.phone || '',
      company: src?.company || 'Recruitment Agency',
      job_title: src?.job_title || '',
      location: src?.location || '',
      linkedin: src?.linkedin || '',
      bio: src?.bio || '',
    });
  };

  useEffect(() => {
    if (!isLoading && !token) {
      router.replace('/login');
      return;
    }
    if (!token) return;

    let cancelled = false;
    const loadProfile = async () => {
      try {
        const res = await api.get('/api/auth/me');
        if (cancelled) return;
        const fresh = res.data as ProfileRecord;
        setProfileData(fresh);
        syncFormFromUser(fresh);
      } catch {
        if (cancelled) return;
        if (user) {
          setProfileData(user as ProfileRecord);
          syncFormFromUser(user as ProfileRecord);
        }
      } finally {
        if (!cancelled) setLoadingProfile(false);
      }
    };

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [token, isLoading, router, user]);

  const activeUser = profileData || user;

  const handleStartEdit = () => {
    setError('');
    setSuccess('');
    syncFormFromUser(activeUser);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setError('');
    syncFormFromUser(activeUser);
    setIsEditing(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!form.email.trim() || !form.email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProfile({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        company: form.company.trim() || 'Recruitment Agency',
        job_title: form.job_title.trim(),
        location: form.location.trim(),
        linkedin: form.linkedin.trim(),
        bio: form.bio.trim(),
      });
      setProfileData(updated);
      syncFormFromUser(updated);
      setIsEditing(false);
      setSuccess('Profile details updated successfully.');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Could not update profile details.'));
    } finally {
      setSaving(false);
    }
  };

  const displayName = activeUser?.full_name || activeUser?.name || 'Recruiter';
  const linkedinHref = activeUser?.linkedin
    ? activeUser.linkedin.startsWith('http')
      ? activeUser.linkedin
      : `https://${activeUser.linkedin}`
    : '';

  return (
    <div className="min-h-screen text-[#171717] pb-24" suppressHydrationWarning>
      <Navbar />

      <main className="pt-24 max-w-4xl mx-auto px-6 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[rgba(23,23,23,0.08)] pb-6">
          <div>
            <h1 className="text-[28px] font-medium text-[#171717]">Profile</h1>
            <p className="text-[13px] text-[#525252] mt-1">
              Manage your recruiter identity, contact details, and workspace preferences
            </p>
          </div>

          {!isEditing && !loadingProfile && activeUser && (
            <div className="flex items-center gap-2.5">
              <Link href="/change-password" className="btn-secondary h-9 px-3.5 text-[13px]">
                <KeyRound className="w-3.5 h-3.5 text-[#525252]" strokeWidth={1.5} />
                <span>Change password</span>
              </Link>
              <button
                type="button"
                onClick={handleStartEdit}
                className="sleek-btn-primary h-9 px-4 text-[13px] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Edit profile</span>
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-[#dc2626] text-[13px] flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-3.5 rounded-lg bg-[#ecfdf5] border border-[#a7f3d0] text-[#059669] text-[13px] flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span>{success}</span>
          </div>
        )}

        {loadingProfile ? (
          <div className="p-12 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] text-center text-[13px] text-[#737373]">
            Loading profile
          </div>
        ) : activeUser ? (
          isEditing ? (
            <form
              onSubmit={handleSave}
              className="p-6 sm:p-8 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-6"
            >
              <div className="flex items-center justify-between border-b border-[rgba(23,23,23,0.08)] pb-4">
                <div>
                  <h2 className="text-[16px] font-medium text-[#171717]">Edit profile details</h2>
                  <p className="text-[12px] text-[#737373] mt-0.5">
                    Update your contact number, email address, and recruiter profile information
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="profile-name" className="block text-[13px] text-[#525252]">
                    Full name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                    <input
                      id="profile-name"
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Full name"
                      className="w-full h-10 bg-white border border-[rgba(23,23,23,0.12)] text-[#171717] pl-9 pr-3 rounded-lg focus:outline-none focus:border-[#2563eb] text-[14px]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-email" className="block text-[13px] text-[#525252]">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                    <input
                      id="profile-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="name@company.com"
                      className="w-full h-10 bg-white border border-[rgba(23,23,23,0.12)] text-[#171717] pl-9 pr-3 rounded-lg focus:outline-none focus:border-[#2563eb] text-[14px]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-phone" className="block text-[13px] text-[#525252]">
                    Mobile number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                    <input
                      id="profile-phone"
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+1 512 555 0199"
                      className="w-full h-10 bg-white border border-[rgba(23,23,23,0.12)] text-[#171717] pl-9 pr-3 rounded-lg focus:outline-none focus:border-[#2563eb] text-[14px] font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-company" className="block text-[13px] text-[#525252]">
                    Company / Agency
                  </label>
                  <div className="relative">
                    <Building className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                    <input
                      id="profile-company"
                      type="text"
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      placeholder="Acme Staffing"
                      className="w-full h-10 bg-white border border-[rgba(23,23,23,0.12)] text-[#171717] pl-9 pr-3 rounded-lg focus:outline-none focus:border-[#2563eb] text-[14px]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-title" className="block text-[13px] text-[#525252]">
                    Job title / Role
                  </label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                    <input
                      id="profile-title"
                      type="text"
                      value={form.job_title}
                      onChange={(e) => setForm({ ...form, job_title: e.target.value })}
                      placeholder="Senior Technical Recruiter"
                      className="w-full h-10 bg-white border border-[rgba(23,23,23,0.12)] text-[#171717] pl-9 pr-3 rounded-lg focus:outline-none focus:border-[#2563eb] text-[14px]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-location" className="block text-[13px] text-[#525252]">
                    Location
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                    <input
                      id="profile-location"
                      type="text"
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                      placeholder="Austin, TX"
                      className="w-full h-10 bg-white border border-[rgba(23,23,23,0.12)] text-[#171717] pl-9 pr-3 rounded-lg focus:outline-none focus:border-[#2563eb] text-[14px]"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label htmlFor="profile-linkedin" className="block text-[13px] text-[#525252]">
                    LinkedIn profile URL
                  </label>
                  <div className="relative">
                    <Link2 className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                    <input
                      id="profile-linkedin"
                      type="text"
                      value={form.linkedin}
                      onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
                      placeholder="https://linkedin.com/in/username"
                      className="w-full h-10 bg-white border border-[rgba(23,23,23,0.12)] text-[#171717] pl-9 pr-3 rounded-lg focus:outline-none focus:border-[#2563eb] text-[14px]"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <label htmlFor="profile-bio" className="block text-[13px] text-[#525252]">
                    Bio / Hiring focus
                  </label>
                  <textarea
                    id="profile-bio"
                    rows={3}
                    maxLength={1000}
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    placeholder="Share your recruiting domain, regions, or hiring focus..."
                    className="w-full bg-white border border-[rgba(23,23,23,0.12)] text-[#171717] p-3 rounded-lg focus:outline-none focus:border-[#2563eb] text-[14px] resize-y"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[rgba(23,23,23,0.08)]">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={saving}
                  className="btn-secondary h-9 px-4 text-[13px] cursor-pointer disabled:opacity-50"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Cancel</span>
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="sleek-btn-primary h-9 px-4 text-[13px] cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{saving ? 'Saving changes...' : 'Save changes'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              {/* Identity Header Card */}
              <div className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-14 h-14 rounded-xl bg-[#f4f4f5] border border-[rgba(23,23,23,0.08)] flex items-center justify-center text-[20px] font-medium text-[#171717] shrink-0">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[18px] font-medium text-[#171717] truncate">{displayName}</h2>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                          activeUser.is_admin
                            ? 'bg-[#eff6ff] text-[#1d4ed8] border border-[#bfdbfe]'
                            : 'bg-[#f4f4f5] text-[#525252] border border-[rgba(23,23,23,0.08)]'
                        }`}
                      >
                        {activeUser.is_admin ? 'Admin' : 'Recruiter'}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#525252] truncate mt-0.5">
                      {activeUser.job_title ? `${activeUser.job_title} · ` : ''}
                      {activeUser.company || 'Recruitment Agency'}
                    </p>
                  </div>
                </div>

                {activeUser.created_at && (
                  <div className="text-left sm:text-right shrink-0">
                    <span className="block text-[11px] text-[#737373]">Member since</span>
                    <span className="text-[12px] font-mono tabular-nums text-[#525252]">
                      {formatLocalDateTime(activeUser.created_at)}
                    </span>
                  </div>
                )}
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-4">
                  <h3 className="text-[13px] font-medium text-[#525252]">Contact information</h3>
                  <div className="space-y-3 text-[13px]">
                    <div className="flex items-center gap-3">
                      <User className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                      <span className="text-[#171717] truncate">{displayName}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                      <span className="text-[#171717] truncate">{activeUser.email}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Phone className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                      <span className={activeUser.phone ? 'text-[#171717] font-mono tabular-nums' : 'text-[#737373]'}>
                        {activeUser.phone || 'Not added yet'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <MapPin className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                      <span className={activeUser.location ? 'text-[#171717]' : 'text-[#737373]'}>
                        {activeUser.location || 'Not added yet'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-4">
                  <h3 className="text-[13px] font-medium text-[#525252]">Workspace & professional details</h3>
                  <div className="space-y-3 text-[13px]">
                    <div className="flex items-center gap-3">
                      <Building className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                      <span className="text-[#171717] truncate">
                        {activeUser.company || 'Recruitment Agency'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Briefcase className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                      <span className={activeUser.job_title ? 'text-[#171717]' : 'text-[#737373]'}>
                        {activeUser.job_title || 'Not added yet'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Link2 className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                      {linkedinHref ? (
                        <a
                          href={linkedinHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#2563eb] hover:underline truncate"
                        >
                          {activeUser.linkedin}
                        </a>
                      ) : (
                        <span className="text-[#737373]">Not added yet</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Bio Card */}
              <div className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-2">
                <h3 className="text-[13px] font-medium text-[#525252]">Bio / Hiring focus</h3>
                <p className={`text-[13px] leading-relaxed ${activeUser.bio ? 'text-[#171717]' : 'text-[#737373]'}`}>
                  {activeUser.bio || 'No bio added yet. Click Edit profile to share your recruiting focus.'}
                </p>
              </div>
            </div>
          )
        ) : null}
      </main>

      <FloatingDock />
    </div>
  );
}
