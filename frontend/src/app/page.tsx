'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import FloatingDock from '@/components/layout/FloatingDock';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  ArrowRight,
  FolderUp,
  UserCheck,
  FileSpreadsheet,
  Check,
  FolderPlus,
  UploadCloud,
  Search,
  Download,
  Users,
  Briefcase,
  Layers,
  Mail,
  Send,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const CAPABILITIES = [
  {
    icon: FolderUp,
    title: 'Parallel batch uploads',
    description:
      'Upload individual CVs or an entire folder of resumes into a named requisition. Every batch processes smoothly in the background while you continue reviewing candidates.',
    highlights: [
      'Up to 1,000 resumes queued per folder',
      'Live progress counter per batch',
      'Supports PDF, DOCX, DOC, and TXT files',
    ],
  },
  {
    icon: UserCheck,
    title: 'Consistent candidate summaries',
    description:
      'Automatically organize candidate names, contact numbers, emails, locations, role titles, and core skills into one structured view ready for quick recruiter screening.',
    highlights: [
      'Clean candidate cards and quick search',
      'Side-by-side parsed fields and original text',
      'Consistent 7-column spreadsheet mapping',
    ],
  },
  {
    icon: FileSpreadsheet,
    title: 'Shareable Excel reports',
    description:
      'Download formatted .xlsx workbooks with clear headers, alternating rows, and clean spacing so hiring managers can review shortlists immediately without manual edits.',
    highlights: [
      'S.No, Name, Email, Phone, Location, Title, Skills',
      'Ready to share with clients or hiring leads',
      'Re-download anytime from your Reports library',
    ],
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    icon: FolderPlus,
    title: 'Name the batch',
    body: 'Create a folder or requisition name so every candidate stays organized by role or hiring campaign.',
  },
  {
    step: '02',
    icon: UploadCloud,
    title: 'Upload resume files',
    body: 'Select PDF, DOCX, DOC, or TXT resumes directly from your computer into the active batch queue.',
  },
  {
    step: '03',
    icon: Search,
    title: 'Inspect & filter',
    body: 'Search candidates by skill, email, or folder batch, and open any profile card to review full details.',
  },
  {
    step: '04',
    icon: Download,
    title: 'Export .xlsx shortlist',
    body: 'Download a cleanly formatted Excel workbook for hiring managers and keep your download history tracked.',
  },
];

const WORKSPACE_HIGHLIGHTS = [
  {
    label: 'Named Requisition Folders',
    detail: 'Keep client submissions, campus drives, and role pipelines separated in clean batches.',
  },
  {
    label: 'Fast Candidate Filtering',
    detail: 'Filter by batch folder, search across skills and contact info, and sort candidates in seconds.',
  },
  {
    label: 'Full Batch & Export History',
    detail: 'Track every uploaded batch and re-download past Excel reports whenever a hiring manager asks.',
  },
  {
    label: 'Private Recruiter Workspaces',
    detail: 'Every account maintains its own isolated folders, candidate dossiers, and report history.',
  },
];

const USE_CASES = [
  {
    icon: Briefcase,
    title: 'Staffing & consulting agencies',
    body: 'Turn folders of dozens or hundreds of vendor-submitted resumes into a standardized client-ready Excel tracker in seconds.',
  },
  {
    icon: Users,
    title: 'In-house recruiting teams',
    body: 'Consolidate job-board PDF exports and Word CVs into searchable candidate lists grouped by open requisition.',
  },
  {
    icon: Layers,
    title: 'High-volume hiring drives',
    body: 'Organize campus recruitment, walk-in drives, and contractor bench rosters without manual spreadsheet entry.',
  },
];

export default function RootHomePage() {
  const { user, token } = useAuth();
  const [mounted, setMounted] = useState(false);

  const [faqName, setFaqName] = useState('');
  const [faqEmail, setFaqEmail] = useState('');
  const [faqMessage, setFaqMessage] = useState('');
  const [sendingFaq, setSendingFaq] = useState(false);
  const [faqError, setFaqError] = useState('');
  const [faqSuccess, setFaqSuccess] = useState('');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (user) {
      setFaqName((prev) => prev || user.full_name || user.name || '');
      setFaqEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  const isAuthed = mounted && Boolean(token);

  const handleFaqSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFaqError('');
    setFaqSuccess('');

    if (faqName.trim().length < 2) {
      setFaqError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!faqEmail.trim() || !faqEmail.includes('@')) {
      setFaqError('Please enter a valid email address.');
      return;
    }
    if (faqMessage.trim().length < 5) {
      setFaqError('Please enter your question (at least 5 characters).');
      return;
    }

    setSendingFaq(true);
    try {
      const res = await api.post('/api/auth/faq-email', {
        name: faqName.trim(),
        email: faqEmail.trim(),
        message: faqMessage.trim(),
      });
      setFaqSuccess(res.data?.message || 'Your question has been sent. We will reply to your email shortly.');
      setFaqMessage('');
    } catch (err: any) {
      setFaqError(err.response?.data?.detail || 'Could not send your question right now. Please try again.');
    } finally {
      setSendingFaq(false);
    }
  };

  return (
    <div className="min-h-screen text-[#171717] flex flex-col" suppressHydrationWarning>
      <Navbar />

      <main className="flex-1 pt-16">
        {/* Centered Hero */}
        <section className="max-w-[1440px] mx-auto px-6 py-20 sm:py-24 lg:py-28">
          <div className="max-w-2xl mx-auto text-center space-y-6 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[rgba(23,23,23,0.1)] text-[12px] text-[#525252] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb]" />
              <span>Bulk resume screening &amp; Excel reporting</span>
            </div>

            <h1 className="text-[36px] sm:text-[48px] lg:text-[54px] font-medium leading-[1.08] tracking-[-0.025em] text-[#171717]">
              Structured spreadsheets from resume folders
            </h1>

            <p className="text-[16px] sm:text-[18px] leading-[1.6] text-[#525252] max-w-xl mx-auto">
              Upload PDF, DOCX, DOC, and TXT resume batches into named folders. Organize names, contact details, locations, titles, and skills into a formatted 7-column Excel workbook.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <Link
                href={isAuthed ? '/upload' : '/register'}
                className="sleek-btn-primary h-11 px-5 text-[14px]"
              >
                <span>{isAuthed ? 'Upload a batch' : 'Start screening'}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </Link>

              {isAuthed ? (
                <Link
                  href="/dashboard"
                  className="btn-secondary h-11 px-5 text-[14px]"
                >
                  Open dashboard
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="btn-secondary h-11 px-5 text-[14px]"
                >
                  Sign in
                </Link>
              )}
            </div>

            <div className="pt-8 mt-4 border-t border-[rgba(23,23,23,0.08)] grid grid-cols-3 gap-6 max-w-md mx-auto">
              <div>
                <p className="text-[20px] font-medium font-mono tabular-nums text-[#171717]">1,000</p>
                <p className="text-[12px] text-[#737373] mt-1">Files per batch</p>
              </div>
              <div>
                <p className="text-[20px] font-medium font-mono tabular-nums text-[#171717]">7 cols</p>
                <p className="text-[12px] text-[#737373] mt-1">Excel schema</p>
              </div>
              <div>
                <p className="text-[20px] font-medium font-mono tabular-nums text-[#171717]">4 types</p>
                <p className="text-[12px] text-[#737373] mt-1">PDF, DOCX, DOC, TXT</p>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section
          id="capabilities"
          className="max-w-[1440px] mx-auto px-6 py-16 border-t border-[rgba(23,23,23,0.08)] space-y-8"
        >
          <div className="max-w-xl space-y-2">
            <h2 className="text-[24px] sm:text-[28px] font-medium leading-[1.15] text-[#171717]">
              Built for high-volume recruiting batches
            </h2>
            <p className="text-[14px] text-[#525252] leading-[1.6]">
              Replace manual copy-pasting from disparate CVs with a single batch queue, verification view, and Excel export workflow.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between space-y-5 hover-lift"
                >
                  <div className="space-y-3">
                    <div className="w-9 h-9 rounded-lg bg-[#f4f4f5] border border-[rgba(23,23,23,0.08)] flex items-center justify-center text-[#171717]">
                      <Icon className="w-4 h-4" strokeWidth={1.5} />
                    </div>
                    <h3 className="text-[16px] font-medium text-[#171717]">{cap.title}</h3>
                    <p className="text-[13px] text-[#525252] leading-[1.6]">{cap.description}</p>
                  </div>

                  <ul className="space-y-2 pt-4 border-t border-[rgba(23,23,23,0.06)] text-[12px] text-[#525252]">
                    {cap.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#1d4ed8] shrink-0 mt-0.5" strokeWidth={1.75} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recruiter Workspace Benefits */}
        <section className="max-w-[1440px] mx-auto px-6 py-16 border-t border-[rgba(23,23,23,0.08)]">
          <div className="p-6 sm:p-8 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-3">
              <h2 className="text-[22px] sm:text-[24px] font-medium text-[#171717]">
                From messy CV folders to client-ready shortlists
              </h2>
              <p className="text-[14px] text-[#525252] leading-[1.6]">
                Stop opening dozens of individual documents just to collect phone numbers, emails, and locations into a tracker. Upload your entire role folder once and export a clean workbook ready for hiring leads.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {WORKSPACE_HIGHLIGHTS.map((item) => (
                <div
                  key={item.label}
                  className="p-4 rounded-lg bg-[#fafafa] border border-[rgba(23,23,23,0.06)] space-y-1.5"
                >
                  <h3 className="text-[14px] font-medium text-[#171717]">{item.label}</h3>
                  <p className="text-[13px] text-[#525252] leading-[1.55]">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Screening Workflow */}
        <section
          id="workflow"
          className="max-w-[1440px] mx-auto px-6 py-16 border-t border-[rgba(23,23,23,0.08)] space-y-8"
        >
          <div className="max-w-xl space-y-2">
            <h2 className="text-[24px] sm:text-[28px] font-medium text-[#171717]">Screening workflow</h2>
            <p className="text-[14px] text-[#525252] leading-[1.6]">
              From raw folder upload to a client-ready Excel deliverable in four predictable steps.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col space-y-3 hover-lift"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-mono tabular-nums text-[#1d4ed8]">{item.step}</span>
                    <Icon className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-[15px] font-medium text-[#171717]">{item.title}</h3>
                  <p className="text-[13px] text-[#525252] leading-[1.55]">{item.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recruiting Use Cases */}
        <section className="max-w-[1440px] mx-auto px-6 py-16 border-t border-[rgba(23,23,23,0.08)] space-y-8">
          <div className="max-w-xl space-y-2">
            <h2 className="text-[24px] sm:text-[28px] font-medium text-[#171717]">Designed for everyday recruiting teams</h2>
            <p className="text-[14px] text-[#525252] leading-[1.6]">
              Practical tooling for teams managing consultant rosters, agency submissions, and active requisitions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {USE_CASES.map((uc) => {
              const Icon = uc.icon;
              return (
                <div
                  key={uc.title}
                  className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-3 hover-lift"
                >
                  <Icon className="w-4 h-4 text-[#1d4ed8]" strokeWidth={1.5} />
                  <h3 className="text-[15px] font-medium text-[#171717]">{uc.title}</h3>
                  <p className="text-[13px] text-[#525252] leading-[1.6]">{uc.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Ask / Email FAQ */}
        <section id="faq" className="max-w-[1440px] mx-auto px-6 py-16 border-t border-[rgba(23,23,23,0.08)]">
          <div className="p-6 sm:p-8 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-3">
              <div className="w-9 h-9 rounded-lg bg-[#f4f4f5] border border-[rgba(23,23,23,0.08)] flex items-center justify-center text-[#171717]">
                <Mail className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <h2 className="text-[24px] font-medium text-[#171717]">Questions? Ask by email</h2>
              <p className="text-[14px] text-[#525252] leading-[1.6]">
                Have questions about batch uploads, supported resume layouts, team accounts, or Excel exports? Send your question directly and our team will reply to your email.
              </p>
            </div>

            <form onSubmit={handleFaqSubmit} className="lg:col-span-7 space-y-4">
              {faqError && (
                <div className="p-3 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-[#dc2626] text-[13px] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>{faqError}</span>
                </div>
              )}

              {faqSuccess && (
                <div className="p-3 rounded-lg bg-[#ecfdf5] border border-[#a7f3d0] text-[#059669] text-[13px] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>{faqSuccess}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="faq-name" className="block text-[13px] text-[#525252]">
                    Your name
                  </label>
                  <input
                    id="faq-name"
                    type="text"
                    required
                    value={faqName}
                    onChange={(e) => setFaqName(e.target.value)}
                    placeholder="Full name"
                    className="w-full h-10 bg-white border border-[rgba(23,23,23,0.12)] text-[#171717] px-3 rounded-lg focus:outline-none focus:border-[#2563eb] text-[14px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="faq-email" className="block text-[13px] text-[#525252]">
                    Email address
                  </label>
                  <input
                    id="faq-email"
                    type="email"
                    required
                    value={faqEmail}
                    onChange={(e) => setFaqEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full h-10 bg-white border border-[rgba(23,23,23,0.12)] text-[#171717] px-3 rounded-lg focus:outline-none focus:border-[#2563eb] text-[14px]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="faq-message" className="block text-[13px] text-[#525252]">
                  Your question
                </label>
                <textarea
                  id="faq-message"
                  rows={3}
                  required
                  value={faqMessage}
                  onChange={(e) => setFaqMessage(e.target.value)}
                  placeholder="Write your question here..."
                  className="w-full bg-white border border-[rgba(23,23,23,0.12)] text-[#171717] p-3 rounded-lg focus:outline-none focus:border-[#2563eb] text-[14px] resize-y"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={sendingFaq}
                  className="sleek-btn-primary h-10 px-5 text-[14px] cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" strokeWidth={1.5} />
                  <span>{sendingFaq ? 'Sending...' : 'Send question'}</span>
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="max-w-[1440px] mx-auto px-6 pb-20 pt-4">
          <div className="p-8 sm:p-10 rounded-xl bg-white border border-[rgba(23,23,23,0.1)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-[22px] sm:text-[24px] font-medium text-[#171717]">
                Ready to convert your next resume folder?
              </h2>
              <p className="text-[14px] text-[#525252]">
                Create a recruiter workspace to parse candidates and export your first 7-column .xlsx report.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href={isAuthed ? '/upload' : '/register'}
                className="sleek-btn-primary h-10 px-5 text-[14px]"
              >
                <span>{isAuthed ? 'Upload resumes' : 'Create account'}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </Link>
              <Link
                href={isAuthed ? '/reports' : '/login'}
                className="btn-secondary h-10 px-4 text-[14px]"
              >
                {isAuthed ? 'View reports' : 'Sign in'}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[rgba(23,23,23,0.08)] bg-white pt-10 pb-24 md:pb-10">
        <div className="max-w-[1440px] mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-[13px] text-[#737373]">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 text-[#171717] font-medium">
              <img
                src="/logo.png"
                alt="AI Resume Analyzer logo"
                className="w-6 h-6 rounded-md object-cover shrink-0 border border-[rgba(23,23,23,0.1)]"
              />
              <span>AI Resume Analyzer</span>
            </div>
            <p className="text-[12px] text-[#737373]">
              Bulk CV screening, candidate dossiers, and structured 7-column Excel reports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            {isAuthed ? (
              <>
                <Link href="/dashboard" className="hover:text-[#171717] transition-colors duration-150">
                  Dashboard
                </Link>
                <Link href="/upload" className="hover:text-[#171717] transition-colors duration-150">
                  Upload
                </Link>
                <Link href="/candidates" className="hover:text-[#171717] transition-colors duration-150">
                  Candidates
                </Link>
                <Link href="/reports" className="hover:text-[#171717] transition-colors duration-150">
                  Reports
                </Link>
                <Link href="/profile" className="hover:text-[#171717] transition-colors duration-150">
                  Profile
                </Link>
              </>
            ) : (
              <>
                <Link href="/login" className="hover:text-[#171717] transition-colors duration-150">
                  Sign in
                </Link>
                <Link href="/register" className="hover:text-[#171717] transition-colors duration-150">
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      </footer>

      {isAuthed && <FloatingDock />}
    </div>
  );
}
