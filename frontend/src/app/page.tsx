'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import FloatingDock from '@/components/layout/FloatingDock';
import { useAuth } from '@/context/AuthContext';
import { ArrowRight } from 'lucide-react';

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
            <h1 className="text-[36px] sm:text-[48px] lg:text-[54px] font-medium leading-[1.08] tracking-[-0.025em] text-[#171717]">
              Structured spreadsheets from resume folders
            </h1>

            <p className="text-[16px] sm:text-[18px] leading-[1.6] text-[#525252] max-w-xl mx-auto">
              Upload PDF, DOCX, and TXT resume batches into named folders. Extract names, contact details, locations, titles, and skills into a formatted 7-column Excel workbook.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-5 pt-2">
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
        <section className="max-w-[1440px] mx-auto px-6 py-16 border-t border-[rgba(23,23,23,0.08)] space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-[24px] sm:text-[28px] font-medium leading-[1.15] text-[#171717]">
                Built for high-volume recruiting batches
              </h2>
              <p className="text-[14px] text-[#525252] leading-[1.6]">
                Replace manual copy-pasting from disparate CVs with a single batch queue and export pipeline.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            <div className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between space-y-2">
              <div className="space-y-2">
                <h3 className="text-[16px] font-medium text-[#171717]">Parallel batch parsing</h3>
                <p className="text-[13px] text-[#525252] leading-[1.6]">
                  Upload individual resumes or an entire folder into a named campaign. Worker threads parse PDF, DOCX, DOC, and TXT files in the background while tracking batch progress.
                </p>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between space-y-2">
              <div className="space-y-2">
                <h3 className="text-[16px] font-medium text-[#171717]">Multi-stage field extraction</h3>
                <p className="text-[13px] text-[#525252] leading-[1.6]">
                  Combines local Ollama or cloud LLM extraction with rule-based regex verification to isolate candidate names, contact info, locations, role titles, and technical stacks.
                </p>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between space-y-2">
              <div className="space-y-2">
                <h3 className="text-[16px] font-medium text-[#171717]">Formatted workbook export</h3>
                <p className="text-[13px] text-[#525252] leading-[1.6]">
                  Generates .xlsx sheets with frozen headers, alternating row fills, explicit column widths, and clean 7-column output ready for hiring managers.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section className="max-w-[1440px] mx-auto px-6 py-16 border-t border-[rgba(23,23,23,0.08)] space-y-8">
          <h2 className="text-[24px] font-medium text-[#171717]">Screening workflow</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {[
              { step: '01', title: 'Name the batch', body: 'Assign a folder or report title so candidates stay grouped by requisition.' },
              { step: '02', title: 'Upload resumes', body: 'Drop PDF, DOCX, DOC, or TXT files directly from your local directory.' },
              { step: '03', title: 'Inspect dossiers', body: 'Search candidates by skill, filter by folder, and review raw extracted text.' },
              { step: '04', title: 'Export spreadsheet', body: 'Download the formatted .xlsx summary from the upload modal or reports library.' },
            ].map((item) => (
              <div
                key={item.step}
                className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col space-y-2"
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
          <div className="flex items-center gap-2.5 text-[#171717] font-medium">
            <img
              src="/logo.png"
              alt="AI Resume Analyzer logo"
              className="w-6 h-6 rounded-md object-cover shrink-0 border border-[rgba(23,23,23,0.1)]"
            />
            <span>AI Resume Analyzer</span>
          </div>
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
