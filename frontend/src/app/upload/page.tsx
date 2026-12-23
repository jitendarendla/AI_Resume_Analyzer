'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import FloatingDock from '@/components/layout/FloatingDock';
import { api } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';
import {
  Upload,
  FileText,
  CheckCircle2,
  X,
  ArrowRight,
  RotateCw,
  Download,
} from 'lucide-react';

export default function UploadPage() {
  const [reportName, setReportName] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selected = Array.from(e.target.files);
      setFiles((prev) => [...prev, ...selected]);
    }
  };

  const handleFolderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selected = Array.from(e.target.files);
      setFiles((prev) => [...prev, ...selected]);
    }
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = () => {
    setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);

    if (e.dataTransfer.items) {
      const droppedFiles: File[] = [];
      Array.from(e.dataTransfer.items).forEach((item) => {
        if (item.kind === 'file') {
          const file = item.getAsFile();
          if (file) droppedFiles.push(file);
        }
      });
      if (droppedFiles.length > 0) {
        setFiles((prev) => [...prev, ...droppedFiles]);
      }
    } else if (e.dataTransfer.files) {
      setFiles((prev) => [...prev, ...Array.from(e.dataTransfer.files)]);
    }
  };

  const pollStatus = async (sessionId: string) => {
    const interval = setInterval(async () => {
      try {
        const res = await api.get(`/api/upload/status/${sessionId}`);
        const data = res.data;

        const total = data.total_files || 1;
        const done = data.processed_files || 0;
        const calculatedProgress = Math.min(Math.round((done / total) * 100), 99);

        setProgress(calculatedProgress);
        setProcessedCount(done);

        if (data.status === 'PROCESSING') {
          setStatusMessage(`Parsing candidate resumes (${done} of ${total})`);
        } else if (data.status === 'COMPLETED' || data.status === 'PARTIAL') {
          clearInterval(interval);
          setProgress(100);
          setStatusMessage(
            data.status === 'PARTIAL'
              ? `Finished with ${data.failed_files || 0} file error(s)`
              : 'Extraction finished'
          );
          setUploading(false);
          setShowSuccessModal(true);
        } else if (data.status === 'FAILED') {
          clearInterval(interval);
          setUploading(false);
          alert('Processing failed. Check uploaded file formats.');
        }
      } catch (err) {
        console.error('Polling error', err);
      }
    }, 1500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!reportName.trim()) {
      alert('Enter a folder or report title.');
      return;
    }
    if (files.length === 0) {
      alert('Select at least one PDF, DOCX, DOC, or TXT resume.');
      return;
    }

    setUploading(true);
    setProgress(10);
    setStatusMessage('Scanning file signatures and queuing batch');

    try {
      const formData = new FormData();
      formData.append('report_name', reportName.trim());
      formData.append('job_description', jobDescription.trim());

      files.forEach((file) => {
        formData.append('files', file);
      });

      const response = await api.post('/api/upload/resumes', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const sessionId = response.data.session_id;
      setCurrentSessionId(sessionId);
      pollStatus(sessionId);
    } catch (err: unknown) {
      setUploading(false);
      alert(getApiErrorMessage(err, 'Resume upload failed.'));
    }
  };

  const handleDownloadExcel = async () => {
    if (!currentSessionId) return;
    try {
      const response = await api.get(`/api/reports/export/${currentSessionId}`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `${reportName.replace(/\s+/g, '_')}_Report.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);
      setShowSuccessModal(false);
    } catch (e) {
      console.error('Download failed', e);
      alert('Failed to download Excel report. Please try again.');
    }
  };

  return (
    <div className="min-h-screen text-[#171717] pb-24" suppressHydrationWarning>
      <Navbar />

      <main className="pt-24 max-w-[1440px] mx-auto px-6 space-y-8">
        <div className="border-b border-[rgba(23,23,23,0.08)] pb-6">
          <h1 className="text-[28px] font-medium text-[#171717]">Upload resumes</h1>
          <p className="text-[13px] text-[#525252] mt-1">
            All-fields resume scoring (02–08), personalized candidate advice, and qualification-based project suggestions
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Upload Panel */}
          <div className="lg:col-span-2 p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="report-title" className="block text-[13px] text-[#525252]">
                Folder / report title
              </label>
              <input
                id="report-title"
                type="text"
                required
                suppressHydrationWarning
                placeholder="Campus Graduates & All-Fields Batch"
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
                className="w-full h-10 bg-white border border-[rgba(23,23,23,0.14)] text-[#171717] text-[14px] rounded-lg px-3 focus:outline-none focus:border-[#2563eb] placeholder-[#737373]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="job-desc" className="block text-[13px] text-[#525252]">
                Target role / job description <span className="text-[#737373]">(optional)</span>
              </label>
              <textarea
                id="job-desc"
                rows={3}
                placeholder="Optional: paste a job description for any field (Finance, Healthcare, Marketing, IT, Core Engineering...) to include role-fit matching"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                className="w-full bg-white border border-[rgba(23,23,23,0.14)] text-[#171717] text-[13px] rounded-lg p-3 focus:outline-none focus:border-[#2563eb] placeholder-[#737373]"
              />
            </div>

            {/* Dropzone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border border-dashed rounded-xl p-8 text-center transition-colors duration-150 ${
                dragActive
                  ? 'border-[#2563eb] bg-[#eff6ff]'
                  : 'border-[rgba(23,23,23,0.18)] bg-[#fafafa]'
              }`}
            >
              <div className="w-10 h-10 rounded-lg bg-white border border-[rgba(23,23,23,0.1)] text-[#525252] flex items-center justify-center mx-auto mb-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                <Upload className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <p className="text-[14px] font-medium text-[#171717]">
                Drop resume files or a folder here
              </p>
              <p className="text-[12px] text-[#737373] mt-1 mb-5">
                Supports PDF, DOCX, DOC, and TXT up to 10 MB per file
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <label className="sleek-btn-primary h-9 px-4 text-[13px] cursor-pointer w-full sm:w-auto">
                  <span>Select files</span>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.docx,.doc,.txt"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                <label className="btn-secondary h-9 px-4 text-[13px] cursor-pointer w-full sm:w-auto">
                  <span>Select folder</span>
                  <input
                    type="file"
                    // @ts-expect-error webkitdirectory is a non-standard folder upload attribute supported by Chromium/Firefox
                    webkitdirectory="true"
                    directory="true"
                    multiple
                    onChange={handleFolderChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Queued Files */}
            {files.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[#171717] font-medium font-mono tabular-nums">
                    {files.length} queued
                  </span>
                  <button
                    type="button"
                    onClick={() => setFiles([])}
                    className="text-[#dc2626] hover:underline cursor-pointer text-[12px]"
                  >
                    Clear list
                  </button>
                </div>

                <div className="max-h-48 overflow-y-auto divide-y divide-[rgba(23,23,23,0.06)] rounded-lg border border-[rgba(23,23,23,0.1)] bg-[#fafafa]">
                  {files.map((file, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-3 py-2.5 text-[13px]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                        <span className="truncate text-[#171717]">{file.name}</span>
                        <span className="text-[12px] text-[#737373] font-mono tabular-nums shrink-0">
                          {(file.size / 1024).toFixed(1)} KB
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        aria-label={`Remove ${file.name}`}
                        className="text-[#737373] hover:text-[#dc2626] p-1 cursor-pointer"
                      >
                        <X className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={uploading || files.length === 0}
              className="sleek-btn-primary w-full h-10 text-[14px] cursor-pointer disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <RotateCw className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                  <span>Processing batch</span>
                </>
              ) : (
                <>
                  <span>Start extraction</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </>
              )}
            </button>
          </div>

          {/* Specifications Card */}
          <div className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-5 h-fit">
            <h2 className="text-[16px] font-medium text-[#171717]">Extraction schema</h2>

            <div className="space-y-3 text-[13px] text-[#525252]">
              <div className="p-3.5 rounded-lg bg-[#fafafa] border border-[rgba(23,23,23,0.06)] space-y-1">
                <p className="font-medium text-[#171717]">All-fields scoring & advice (02–08)</p>
                <p className="text-[12px] text-[#737373] leading-relaxed">
                  Evaluates Technical/Domain Skills, Education, Projects, Internship/Experience, Certifications, Achievements, and Soft Skills, plus qualification-based project suggestions in the UI and 2-sheet Excel export.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-[#fafafa] border border-[rgba(23,23,23,0.06)] space-y-1">
                <p className="font-medium text-[#171717]">Upload limits</p>
                <p className="text-[12px] text-[#737373] leading-relaxed font-mono tabular-nums">
                  Up to 1,000 files per batch · Max 10 MB per file
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-[#fafafa] border border-[rgba(23,23,23,0.06)] space-y-1">
                <p className="font-medium text-[#171717]">Supported file types</p>
                <p className="text-[12px] text-[#737373] font-mono">.pdf, .docx, .doc, .txt</p>
              </div>
            </div>
          </div>
        </form>

        {/* Progress Modal */}
        {uploading && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="bg-white border border-[rgba(23,23,23,0.12)] shadow-[0_16px_48px_rgba(0,0,0,0.12)] rounded-2xl p-6 max-w-md w-full space-y-4">
              <div className="flex items-center gap-3">
                <RotateCw className="w-5 h-5 text-[#2563eb] animate-spin shrink-0" strokeWidth={1.5} />
                <div>
                  <h3 className="text-[16px] font-medium text-[#171717]">Processing batch</h3>
                  <p className="text-[13px] text-[#525252]">{statusMessage}</p>
                </div>
              </div>

              <div className="w-full bg-[#f4f4f5] h-2 rounded-full overflow-hidden">
                <div
                  className="bg-[#2563eb] h-full transition-[width] duration-300 rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <p className="text-[12px] font-mono tabular-nums text-[#737373] text-right">
                {progress}%
              </p>
            </div>
          </div>
        )}

        {/* Completion Modal */}
        {showSuccessModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="bg-white border border-[rgba(23,23,23,0.12)] shadow-[0_16px_48px_rgba(0,0,0,0.12)] rounded-2xl p-6 max-w-md w-full space-y-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#16a34a] shrink-0 mt-0.5" strokeWidth={1.5} />
                <div>
                  <h3 className="text-[16px] font-medium text-[#171717]">Batch completed</h3>
                  <p className="text-[13px] text-[#525252] mt-1">
                    Parsed <span className="font-mono tabular-nums text-[#171717]">{processedCount}</span> candidate profiles into <span className="text-[#171717] font-medium">{reportName}</span>.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleDownloadExcel}
                  className="sleek-btn-primary w-full h-10 text-[14px] cursor-pointer"
                >
                  <Download className="w-4 h-4" strokeWidth={1.5} />
                  <span>Download Excel report (.xlsx)</span>
                </button>

                <Link
                  href={`/candidates?session_id=${currentSessionId}`}
                  className="btn-secondary w-full h-10 text-[13px]"
                >
                  Open candidate directory
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>

      <FloatingDock />
    </div>
  );
}
