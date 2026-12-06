'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import FloatingDock from '@/components/layout/FloatingDock';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowRight,
  FolderUp,
  Cpu,
  FileSpreadsheet,
  ShieldCheck,
  Check,
  FolderPlus,
  UploadCloud,
  Search,
  Download,
  Lock,
  FileCheck2,
  Users,
  Briefcase,
  Layers,
} from 'lucide-react';

const CAPABILITIES = [
  {
    icon: FolderUp,
    title: 'Parallel batch parsing',
    description:
      'Upload individual resumes or an entire folder into a named requisition. Background worker threads process PDF, DOCX, binary DOC, and TXT files concurrently without blocking your workspace.',
    highlights: [
      'Up to 1,000 files queued per batch',
      'Live processed counter per folder session',
      'Automatic handling for DOCX headers & tables',
    ],
  },
  {
    icon: Cpu,
    title: 'Multi-stage field extraction',
    description:
      'Pairs structured AI extraction with sub-millisecond regex & heuristic cleanup to normalize names, emails, phone numbers, physical locations, role titles, and full technical stacks.',
    highlights: [
      'Recovers PDF mailto links & wrapped emails',
      'Filters MS Word style artifacts & noise',
      'Normalizes US, EMEA & APAC city formats',
    ],
  },
  {
    icon: FileSpreadsheet,
    title: 'Formatted Excel export',
    description:
      'Generate executive-ready 7-column .xlsx workbooks with frozen headers, clean typography, safe XML cell sanitization, and explicit column widths for hiring managers.',
    highlights: [
      'S.No, Name, Email, Phone, Location, Title, Skills',
      'Formula-safe & control-character sanitized cells',
      'Re-export anytime from Upload or Reports',
    ],
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    icon: FolderPlus,
    title: 'Name the batch',
    body: 'Create a folder or requisition name—such as "SAP Ariba Q4" or "Backend Pipeline"—to keep every candidate grouped cleanly.',
  },
  {
    step: '02',
    icon: UploadCloud,
    title: 'Drop resume files',
    body: 'Select PDF, DOCX, DOC, or TXT resumes directly from disk. Every upload is checked for file extension and magic-byte safety.',
  },
  {
    step: '03',
    icon: Search,
    title: 'Inspect & filter',
    body: 'Search candidates by skill, email, or folder batch. Open any dossier to verify extracted details alongside the raw source text.',
  },
  {
    step: '04',
    icon: Download,
    title: 'Export .xlsx shortlist',
    body: 'Download a cleanly styled 7-column Excel report for clients or hiring managers, with full download history logged.',
  },
];

const EXTRACTED_FIELDS = [
  {
    field: 'Candidate Name',
    detail: 'Isolated from top header lines, email handles, or filenames while filtering document boilerplate.',
  },
  {
    field: 'Email Address',
    detail: 'Extracted from body text, DOCX headers/footers, PDF mailto annotations, and wrapped sidebar columns.',
  },
  {
    field: 'Mobile / Phone',
    detail: 'Captures US and international dialing formats while rejecting employment date ranges.',
  },
  {
    field: 'Location',
    detail: 'Resolves labeled locations and City, State / Country formats across North America, Europe, APAC, and MENA.',
  },
  {
    field: 'Technology / Role Title',
    detail: 'Maps primary discipline and acronym casing (SAP Ariba, QA Engineer, Senior Golang Developer, Data Engineer).',
  },
  {
    field: 'Technical Skills',
    detail: 'Normalizes languages, frameworks, cloud platforms, ERP modules, databases, and tooling tags.',
  },
];

const SECURITY_GUARDS = [
  {
    icon: FileCheck2,
    title: 'Magic-byte file validation & quarantine',
    body: 'Every uploaded file (up to 10 MB) is inspected beyond its extension. Disguised executables and unsupported binaries are blocked and quarantined automatically.',
  },
  {
    icon: Lock,
    title: 'Per-recruiter tenant isolation',
    body: 'Uploaded resumes, candidate dossiers, reports, and audit logs are strictly scoped to your authenticated recruiter account—never shared across workspaces.',
  },
  {
    icon: ShieldCheck,
    title: 'Google OAuth 2.0 & JWT security',
    body: 'Sign in with Google or BCrypt-hashed credentials backed by access/refresh token rotation, server-side revocation, and rate-limited endpoints.',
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
    body: 'Consolidate job-board PDF exports and legacy Word CVs into searchable candidate lists grouped by open requisition.',
  },
  {
    icon: Layers,
    title: 'Enterprise ERP & engineering drives',
    body: 'Screen specialized SAP, Cloud, DevOps, and Full Stack talent pools with accurate acronym titles and verified contact data.',
  },
];

const FAQS = [
  {
    q: 'Which resume file formats are supported?',
    a: 'You can upload .pdf, .docx, legacy binary .doc, and .txt resumes (up to 10 MB per file and up to 1,000 resumes per batch).',
  },
  {
    q: 'Can other users see the resumes or Excel reports I upload?',
    a: 'No. Every batch, candidate record, and export history entry is isolated by recruiter account on both the API and database query layer.',
  },
  {
    q: 'What columns are included in the exported Excel sheet?',
    a: 'Every .xlsx workbook exports a standardized Candidate Summary sheet with 7 columns: S.No, Candidate Name, Email ID, Phone Number, Location, Technology/Title, and Skills.',
  },
  {
    q: 'Can I verify how a field was parsed from the original resume?',
    a: 'Yes. Open any candidate from the Candidates table to inspect parsed fields side-by-side with the extracted Source text tab.',
  },
];

export default function RootHomePage() {
  const { token } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAuthed = mounted && Boolean(token);

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#171717] flex flex-col" suppressHydrationWarning>
      <Navbar />

      <main className="flex-1 pt-16">
        {/* Centered Hero */}
        <section className="max-w-[1440px] mx-auto px-6 py-20 sm:py-24 lg:py-28">
          <div className="max-w-2xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[rgba(23,23,23,0.1)] text-[12px] text-[#525252] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb]" />
              <span>Bulk resume parsing &amp; Excel reporting</span>
            </div>

            <h1 className="text-[36px] sm:text-[48px] lg:text-[54px] font-medium leading-[1.08] tracking-[-0.025em] text-[#171717]">
              Structured spreadsheets from resume folders
            </h1>

            <p className="text-[16px] sm:text-[18px] leading-[1.6] text-[#525252] max-w-xl mx-auto">
              Upload PDF, DOCX, DOC, and TXT resume batches into named folders. Extract names, contact details, locations, titles, and skills into a formatted 7-column Excel workbook.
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
              Replace manual copy-pasting from disparate CVs with a single batch queue, verification view, and Excel export pipeline.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between space-y-5"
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

        {/* Extracted Schema & Security Controls */}
        <section className="max-w-[1440px] mx-auto px-6 py-16 border-t border-[rgba(23,23,23,0.08)]">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            {/* Left: Extracted Fields */}
            <div className="p-6 sm:p-8 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-[20px] font-medium text-[#171717]">What gets extracted from every resume</h2>
                <p className="text-[13px] text-[#525252]">
                  Normalized fields mapped directly to your candidate table and 7-column .xlsx summary
                </p>
              </div>

              <div className="divide-y divide-[rgba(23,23,23,0.06)]">
                {EXTRACTED_FIELDS.map((item) => (
                  <div key={item.field} className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
                    <span className="text-[13px] font-medium text-[#171717] sm:w-44 shrink-0">
                      {item.field}
                    </span>
                    <span className="text-[13px] text-[#525252] leading-[1.5]">
                      {item.detail}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Security & Governance */}
            <div className="p-6 sm:p-8 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-[20px] font-medium text-[#171717]">Security and workspace isolation</h2>
                <p className="text-[13px] text-[#525252]">
                  Built with upload validation, isolated recruiter workspaces, and complete audit trails
                </p>
              </div>

              <div className="space-y-4">
                {SECURITY_GUARDS.map((guard) => {
                  const Icon = guard.icon;
                  return (
                    <div
                      key={guard.title}
                      className="p-4 rounded-lg bg-[#fafafa] border border-[rgba(23,23,23,0.06)] flex items-start gap-3.5"
                    >
                      <div className="w-8 h-8 rounded-md bg-white border border-[rgba(23,23,23,0.08)] flex items-center justify-center text-[#171717] shrink-0 mt-0.5">
                        <Icon className="w-4 h-4" strokeWidth={1.5} />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-[14px] font-medium text-[#171717]">{guard.title}</h3>
                        <p className="text-[13px] text-[#525252] leading-[1.55]">{guard.body}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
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
                  className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col space-y-3"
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
              Practical tooling for teams managing technical bench rosters, agency submissions, and hiring campaigns.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {USE_CASES.map((uc) => {
              const Icon = uc.icon;
              return (
                <div
                  key={uc.title}
                  className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-3"
                >
                  <Icon className="w-4 h-4 text-[#1d4ed8]" strokeWidth={1.5} />
                  <h3 className="text-[15px] font-medium text-[#171717]">{uc.title}</h3>
                  <p className="text-[13px] text-[#525252] leading-[1.6]">{uc.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* FAQ */}
        <section className="max-w-[1440px] mx-auto px-6 py-16 border-t border-[rgba(23,23,23,0.08)] space-y-8">
          <div className="max-w-xl space-y-2">
            <h2 className="text-[24px] font-medium text-[#171717]">Common questions</h2>
            <p className="text-[14px] text-[#525252]">
              Quick answers about supported formats, data isolation, and report exports.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-2"
              >
                <h3 className="text-[15px] font-medium text-[#171717]">{item.q}</h3>
                <p className="text-[13px] text-[#525252] leading-[1.6]">{item.a}</p>
              </div>
            ))}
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
                Sign in with Google or create a recruiter workspace to parse candidates and export your first .xlsx report.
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
              Bulk CV extraction, candidate dossiers, and structured 7-column Excel reports.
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
