'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import FloatingDock from '@/components/layout/FloatingDock';
import { useAuth } from '@/context/AuthContext';
import { ArrowRight, FileSpreadsheet } from 'lucide-react';

const PREVIEW_ROWS = [
  {
    sno: '01',
    name: 'Darren Gendron',
    email: 'darren.gendron@example.com',
    location: 'Pinehurst, NC',
    title: 'Senior Golang Engineer',
    skills: ['Go', 'PostgreSQL', 'Docker', 'Kubernetes', 'gRPC'],
  },
  {
    sno: '02',
    name: 'Priya Subramanian',
    email: 'priya.s@example.com',
    location: 'Bengaluru, IN',
    title: 'Staff Backend Developer',
    skills: ['Python', 'FastAPI', 'AWS', 'Redis', 'Terraform'],
  },
  {
    sno: '03',
    name: 'Marcus Vance',
    email: 'm.vance@example.com',
    location: 'Austin, TX',
    title: 'Cloud Infrastructure Lead',
    skills: ['Kubernetes', 'TypeScript', 'Azure', 'CI/CD', 'Go'],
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

      <main className="flex-1 pt-24 pb-24">
        {/* Asymmetric Split Hero */}
        <section className="max-w-[1440px] mx-auto px-6 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-5 space-y-6">
              <h1 className="text-[36px] sm:text-[48px] lg:text-[52px] font-medium leading-[1.06] tracking-[-0.025em] text-[#171717]">
                Turn resume folders into structured hiring spreadsheets
              </h1>

              <p className="text-[16px] sm:text-[18px] leading-[1.6] text-[#525252] max-w-xl">
                Upload PDF, DOCX, and TXT resume batches into named folders. Extract candidate names, contact details, locations, titles, and skills into a formatted 7-column Excel workbook.
              </p>

              <div className="flex flex-wrap items-center gap-5 pt-2">
                <Link
                  href={isAuthed ? '/dashboard' : '/register'}
                  className="sleek-btn-primary h-11 px-5 text-[14px]"
                >
                  <span>{isAuthed ? 'Open workspace' : 'Start screening'}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </Link>

                {!isAuthed && (
                  <Link
                    href="/login"
                    className="text-[14px] text-[#525252] hover:text-[#171717] transition-colors duration-150"
                  >
                    Sign in to existing account
                  </Link>
                )}
              </div>

              <div className="pt-8 border-t border-[rgba(23,23,23,0.08)] grid grid-cols-3 gap-6 max-w-lg">
                <div>
                  <p className="text-[20px] font-medium font-mono tabular-nums text-[#171717]">1,000</p>
                  <p className="text-[12px] text-[#737373] mt-1">Files per batch</p>
                </div>
                <div>
                  <p className="text-[20px] font-medium font-mono tabular-nums text-[#171717]">7 cols</p>
                  <p className="text-[12px] text-[#737373] mt-1">Excel export schema</p>
                </div>
                <div>
                  <p className="text-[20px] font-medium font-mono tabular-nums text-[#171717]">4 formats</p>
                  <p className="text-[12px] text-[#737373] mt-1">PDF, DOCX, DOC, TXT</p>
                </div>
              </div>
            </div>

            {/* Right Product Preview Moment */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl bg-white border border-[rgba(23,23,23,0.1)] overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
                {/* Preview Window Bar */}
                <div className="px-5 py-3.5 bg-[#f4f4f5] border-b border-[rgba(23,23,23,0.08)] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileSpreadsheet className="w-4 h-4 text-[#1d4ed8] shrink-0" strokeWidth={1.5} />
                    <span className="text-[13px] font-mono text-[#171717] truncate">
                      Golang_Backend_Batch_Report.xlsx
                    </span>
                  </div>
                  <span className="text-[12px] font-mono tabular-nums text-[#16a34a] shrink-0">
                    3 parsed
                  </span>
                </div>

                {/* Preview Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[rgba(23,23,23,0.08)] bg-[#fafafa] text-[12px] text-[#737373] font-medium">
                        <th className="py-2.5 px-4 font-mono">S.No</th>
                        <th className="py-2.5 px-4">Candidate name</th>
                        <th className="py-2.5 px-4">Location</th>
                        <th className="py-2.5 px-4">Technology / title</th>
                        <th className="py-2.5 px-4">Skills</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[rgba(23,23,23,0.06)] text-[13px]">
                      {PREVIEW_ROWS.map((row) => (
                        <tr key={row.sno} className="hover:bg-[#fafafa] transition-colors duration-150">
                          <td className="py-3.5 px-4 font-mono tabular-nums text-[#737373]">{row.sno}</td>
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-[#171717]">{row.name}</p>
                            <p className="text-[12px] text-[#737373] font-mono">{row.email}</p>
                          </td>
                          <td className="py-3.5 px-4 text-[#525252] whitespace-nowrap">{row.location}</td>
                          <td className="py-3.5 px-4 text-[#1d4ed8] font-medium whitespace-nowrap">{row.title}</td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1">
                              {row.skills.slice(0, 3).map((sk) => (
                                <span
                                  key={sk}
                                  className="px-2 py-0.5 rounded bg-[#f4f4f5] border border-[rgba(23,23,23,0.08)] text-[11px] text-[#171717]"
                                >
                                  {sk}
                                </span>
                              ))}
                              <span className="px-1.5 py-0.5 text-[11px] font-mono text-[#737373]">
                                +{row.skills.length - 3}
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Preview Footer Bar */}
                <div className="px-5 py-3 bg-[#fafafa] border-t border-[rgba(23,23,23,0.08)] flex items-center justify-between text-[12px] text-[#737373]">
                  <span>Sheet: Candidate Summary</span>
                  <span className="font-mono tabular-nums">7 columns · Frozen header</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section className="max-w-[1440px] mx-auto px-6 py-16 border-t border-[rgba(23,23,23,0.08)] space-y-8">
          <div className="max-w-xl space-y-2">
            <h2 className="text-[28px] font-medium leading-[1.15] text-[#171717]">
              Built for high-volume recruiting batches
            </h2>
            <p className="text-[14px] text-[#525252] leading-[1.6]">
              Replace manual copy-pasting from disparate CVs with a single batch queue and export pipeline.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-2">
              <h3 className="text-[16px] font-medium text-[#171717]">Parallel batch parsing</h3>
              <p className="text-[13px] text-[#525252] leading-[1.6]">
                Upload individual resumes or an entire folder into a named campaign. Worker threads parse PDF, DOCX, DOC, and TXT files in the background while tracking batch progress.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-2">
              <h3 className="text-[16px] font-medium text-[#171717]">Multi-stage field extraction</h3>
              <p className="text-[13px] text-[#525252] leading-[1.6]">
                Combines local Ollama or cloud LLM extraction with rule-based regex verification to isolate candidate names, contact info, locations, role titles, and technical stacks.
              </p>
            </div>

            <div className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-2">
              <h3 className="text-[16px] font-medium text-[#171717]">Formatted workbook export</h3>
              <p className="text-[13px] text-[#525252] leading-[1.6]">
                Generates .xlsx sheets with frozen headers, alternating row fills, explicit column widths, and clean 7-column output ready for hiring managers.
              </p>
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section className="max-w-[1440px] mx-auto px-6 py-16 border-t border-[rgba(23,23,23,0.08)] space-y-8">
          <h2 className="text-[24px] font-medium text-[#171717]">Screening workflow</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Name the batch', body: 'Assign a folder or report title so candidates stay grouped by requisition.' },
              { step: '02', title: 'Upload resumes', body: 'Drop PDF, DOCX, DOC, or TXT files directly from your local directory.' },
              { step: '03', title: 'Inspect dossiers', body: 'Search candidates by skill, filter by folder, and review raw extracted text.' },
              { step: '04', title: 'Export spreadsheet', body: 'Download the formatted .xlsx summary from the upload modal or reports library.' },
            ].map((item) => (
              <div
                key={item.step}
                className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-2"
              >
                <span className="text-[12px] font-mono tabular-nums text-[#1d4ed8]">{item.step}</span>
                <h3 className="text-[15px] font-medium text-[#171717]">{item.title}</h3>
                <p className="text-[13px] text-[#525252] leading-[1.55]">{item.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[rgba(23,23,23,0.08)] bg-white py-8">
        <div className="max-w-[1440px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#737373]">
          <span>AI Resume Analyzer</span>
          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-[#171717] transition-colors duration-150">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-[#171717] transition-colors duration-150">
              Create account
            </Link>
          </div>
        </div>
      </footer>

      {isAuthed && <FloatingDock />}
    </div>
  );
}
