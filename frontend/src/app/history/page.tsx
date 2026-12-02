'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import FloatingDock from '@/components/layout/FloatingDock';
import { api } from '@/lib/api';
import { formatLocalDateTime } from '@/lib/dateUtils';
import { FileText, Download, Trash2, ExternalLink, Search } from 'lucide-react';

export default function HistoryPage() {
  const [activeTab, setActiveTab] = useState<'uploads' | 'downloads'>('uploads');
  const [uploadLogs, setUploadLogs] = useState<any[]>([]);
  const [downloadLogs, setDownloadLogs] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchUploadLogs();
    fetchDownloadLogs();
  }, []);

  const fetchUploadLogs = () => {
    api
      .get('/api/reports/history/uploads')
      .then((res) => setUploadLogs(res.data || []))
      .catch((e) => console.error(e));
  };

  const fetchDownloadLogs = () => {
    api
      .get('/api/reports/history/downloads')
      .then((res) => setDownloadLogs(res.data || []))
      .catch((e) => console.error(e));
  };

  const handleDeleteUploadRecord = async (id: string) => {
    if (!confirm('Remove this upload history record?')) return;
    try {
      await api.delete(`/api/reports/history/uploads/${id}`);
      setUploadLogs((prev) => prev.filter((item) => item.id !== id));
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to remove history record.');
    }
  };

  const handleDeleteDownloadRecord = async (id: string) => {
    if (!confirm('Remove this download history record?')) return;
    try {
      await api.delete(`/api/reports/history/downloads/${id}`);
      setDownloadLogs((prev) => prev.filter((item) => item.id !== id));
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to remove history record.');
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
    <div className="min-h-screen bg-[#141415] text-[#ededed] pb-24" suppressHydrationWarning>
      <Navbar />

      <main className="pt-24 max-w-[1440px] mx-auto px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[rgba(237,237,237,0.08)] pb-6">
          <div>
            <h1 className="text-[28px] font-medium text-[#ededed]">History</h1>
            <p className="text-[13px] text-[#a1a1a6] mt-1">
              Log of processed resume batches and exported workbooks
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative w-full sm:w-56">
              <Search className="w-4 h-4 text-[#85858b] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
              <input
                type="text"
                suppressHydrationWarning
                placeholder="Search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.1)] text-[13px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#3b82f6]"
              />
            </div>

            <div
              className="flex p-1 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.08)] text-[13px]"
              suppressHydrationWarning
            >
              <button
                type="button"
                onClick={() => setActiveTab('uploads')}
                className={`px-3 py-1 rounded-md transition-colors duration-150 cursor-pointer font-mono tabular-nums ${
                  activeTab === 'uploads'
                    ? 'bg-[#232325] text-[#ededed] font-medium'
                    : 'text-[#85858b] hover:text-[#ededed]'
                }`}
              >
                Uploads ({filteredUploads.length})
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('downloads')}
                className={`px-3 py-1 rounded-md transition-colors duration-150 cursor-pointer font-mono tabular-nums ${
                  activeTab === 'downloads'
                    ? 'bg-[#232325] text-[#ededed] font-medium'
                    : 'text-[#85858b] hover:text-[#ededed]'
                }`}
              >
                Downloads ({filteredDownloads.length})
              </button>
            </div>
          </div>
        </div>

        <div className="bg-[#19191b] border border-[rgba(237,237,237,0.08)] rounded-xl overflow-hidden">
          {activeTab === 'uploads' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[580px]">
                <thead>
                  <tr className="bg-[#141415] border-b border-[rgba(237,237,237,0.08)] text-[12px] text-[#85858b] font-medium">
                    <th className="py-3 px-4">Report batch</th>
                    <th className="py-3 px-4 text-right">Resumes</th>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(237,237,237,0.06)] text-[13px] text-[#ededed]">
                  {filteredUploads.length > 0 ? (
                    filteredUploads.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-[#232325]/60 transition-colors duration-150"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <FileText className="w-4 h-4 text-[#85858b] shrink-0" strokeWidth={1.5} />
                            <span className="font-medium text-[#ededed]">{item.report_name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#ededed]">
                          {item.resume_count}
                        </td>
                        <td className="py-3.5 px-4 text-[#a1a1a6]">
                          {formatLocalDateTime(item.created_at)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              href={`/candidates?session_id=${item.session_id || item.id}`}
                              aria-label={`Open ${item.report_name}`}
                              className="btn-secondary h-8 w-8 p-0 text-[#85858b] hover:text-[#ededed]"
                            >
                              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleDeleteUploadRecord(item.id)}
                              aria-label={`Delete ${item.report_name}`}
                              className="btn-secondary h-8 w-8 p-0 text-[#85858b] hover:text-[#e5484d] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="p-12 text-center text-[#85858b]">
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
                  <tr className="bg-[#141415] border-b border-[rgba(237,237,237,0.08)] text-[12px] text-[#85858b] font-medium">
                    <th className="py-3 px-4">Report name</th>
                    <th className="py-3 px-4">File path</th>
                    <th className="py-3 px-4">Downloaded</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(237,237,237,0.06)] text-[13px] text-[#ededed]">
                  {filteredDownloads.length > 0 ? (
                    filteredDownloads.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-[#232325]/60 transition-colors duration-150"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <Download className="w-4 h-4 text-[#85858b] shrink-0" strokeWidth={1.5} />
                            <span className="font-medium text-[#ededed]">{item.report_name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[12px] text-[#85858b] truncate max-w-[260px]">
                          {item.excel_file}
                        </td>
                        <td className="py-3.5 px-4 text-[#a1a1a6]">
                          {formatLocalDateTime(item.download_date)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteDownloadRecord(item.id)}
                            aria-label={`Delete ${item.report_name}`}
                            className="btn-secondary h-8 w-8 p-0 text-[#85858b] hover:text-[#e5484d] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="p-12 text-center text-[#85858b]">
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
