'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import FloatingDock from '@/components/layout/FloatingDock';
import { api } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';
import { DownloadHistoryItem, UploadHistoryItem } from '@/lib/types';
import { formatLocalDateTime } from '@/lib/dateUtils';
import { FileText, Download, Trash2, ExternalLink, Search } from 'lucide-react';

export default function HistoryPage() {
  const [activeTab, setActiveTab] = useState<'uploads' | 'downloads'>('uploads');
  const [uploadLogs, setUploadLogs] = useState<UploadHistoryItem[]>([]);
  const [downloadLogs, setDownloadLogs] = useState<DownloadHistoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    api
      .get('/api/reports/history/uploads')
      .then((res) => setUploadLogs(res.data || []))
      .catch((e) => console.error(e));
    api
      .get('/api/reports/history/downloads')
      .then((res) => setDownloadLogs(res.data || []))
      .catch((e) => console.error(e));
  }, []);

  const handleDeleteUploadRecord = async (id: string) => {
    if (!confirm('Remove this upload history record?')) return;
    try {
      await api.delete(`/api/reports/history/uploads/${id}`);
      setUploadLogs((prev) => prev.filter((item) => item.id !== id));
    } catch (err: unknown) {
      alert(getApiErrorMessage(err, 'Failed to remove history record.'));
    }
  };

  const handleDeleteDownloadRecord = async (id: string) => {
    if (!confirm('Remove this download history record?')) return;
    try {
      await api.delete(`/api/reports/history/downloads/${id}`);
      setDownloadLogs((prev) => prev.filter((item) => item.id !== id));
    } catch (err: unknown) {
      alert(getApiErrorMessage(err, 'Failed to remove history record.'));
    }
  };

  const filteredUploads = uploadLogs.filter((log) =>
    log.report_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredDownloads = downloadLogs.filter(
    (log) =>
      log.report_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.excel_file?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen text-[#171717] pb-24" suppressHydrationWarning>
      <Navbar />

      <main className="pt-24 max-w-[1440px] mx-auto px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[rgba(23,23,23,0.08)] pb-6">
          <div>
            <h1 className="text-[28px] font-medium text-[#171717]">History</h1>
            <p className="text-[13px] text-[#525252] mt-1">
              Log of processed resume batches and exported workbooks
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative w-full sm:w-56">
              <Search className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
              <input
                type="text"
                suppressHydrationWarning
                placeholder="Search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-white border border-[rgba(23,23,23,0.12)] text-[13px] text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#2563eb]"
              />
            </div>

            <div
              className="flex p-1 rounded-lg bg-[#f4f4f5] border border-[rgba(23,23,23,0.08)] text-[13px]"
              suppressHydrationWarning
            >
              <button
                type="button"
                onClick={() => setActiveTab('uploads')}
                className={`px-3 py-1 rounded-md transition-colors duration-150 cursor-pointer font-mono tabular-nums ${
                  activeTab === 'uploads'
                    ? 'bg-white text-[#171717] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'text-[#525252] hover:text-[#171717]'
                }`}
              >
                Uploads ({filteredUploads.length})
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('downloads')}
                className={`px-3 py-1 rounded-md transition-colors duration-150 cursor-pointer font-mono tabular-nums ${
                  activeTab === 'downloads'
                    ? 'bg-white text-[#171717] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'text-[#525252] hover:text-[#171717]'
                }`}
              >
                Downloads ({filteredDownloads.length})
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] rounded-xl overflow-hidden">
          {activeTab === 'uploads' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[580px]">
                <thead>
                  <tr className="bg-[#fafafa] border-b border-[rgba(23,23,23,0.08)] text-[12px] text-[#737373] font-medium">
                    <th className="py-3 px-4">Report batch</th>
                    <th className="py-3 px-4 text-right">Resumes</th>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(23,23,23,0.06)] text-[13px] text-[#171717]">
                  {filteredUploads.length > 0 ? (
                    filteredUploads.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-[#fafafa] transition-colors duration-150"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <FileText className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                            <span className="font-medium text-[#171717]">{item.report_name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#171717]">
                          {item.resume_count}
                        </td>
                        <td className="py-3.5 px-4 text-[#525252]">
                          {formatLocalDateTime(item.created_at)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              href={`/candidates?session_id=${item.session_id || item.id}`}
                              aria-label={`Open ${item.report_name}`}
                              className="btn-secondary h-8 w-8 p-0 text-[#737373] hover:text-[#171717]"
                            >
                              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleDeleteUploadRecord(item.id)}
                              aria-label={`Delete ${item.report_name}`}
                              className="btn-secondary h-8 w-8 p-0 text-[#737373] hover:text-[#dc2626] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="p-12 text-center text-[#737373]">
                        No upload records found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[580px]">
                <thead>
                  <tr className="bg-[#fafafa] border-b border-[rgba(23,23,23,0.08)] text-[12px] text-[#737373] font-medium">
                    <th className="py-3 px-4">Report name</th>
                    <th className="py-3 px-4">File path</th>
                    <th className="py-3 px-4">Downloaded</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(23,23,23,0.06)] text-[13px] text-[#171717]">
                  {filteredDownloads.length > 0 ? (
                    filteredDownloads.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-[#fafafa] transition-colors duration-150"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <Download className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                            <span className="font-medium text-[#171717]">{item.report_name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[12px] text-[#737373] truncate max-w-[260px]">
                          {item.excel_file}
                        </td>
                        <td className="py-3.5 px-4 text-[#525252]">
                          {formatLocalDateTime(item.download_date)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteDownloadRecord(item.id)}
                            aria-label={`Delete ${item.report_name}`}
                            className="btn-secondary h-8 w-8 p-0 text-[#737373] hover:text-[#dc2626] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="p-12 text-center text-[#737373]">
                        No download records found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <FloatingDock />
    </div>
  );
}
