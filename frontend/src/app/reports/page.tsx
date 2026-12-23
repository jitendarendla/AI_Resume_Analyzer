'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/layout/Navbar';
import FloatingDock from '@/components/layout/FloatingDock';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';
import { UploadHistoryItem } from '@/lib/types';
import { formatLocalDateTime } from '@/lib/dateUtils';
import { FileSpreadsheet, Download, Trash2, Search } from 'lucide-react';

export default function ReportsPage() {
  const [history, setHistory] = useState<UploadHistoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const { token } = useAuth();

  useEffect(() => {
    if (!token) {
      void Promise.resolve().then(() => setLoading(false));
      return;
    }

    let cancelled = false;
    api
      .get('/api/reports/history/uploads')
      .then((res) => {
        if (!cancelled) setHistory(res.data || []);
      })
      .catch((e) => console.error(e))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleDownload = async (identifier: string, reportName: string) => {
    try {
      const response = await api.get(`/api/reports/export/${identifier}`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `${reportName.replace(/ /g, '_')}_Report.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (e) {
      console.error('Download failed', e);
      alert('Failed to download Excel report. Please try again.');
    }
  };

  const handleDeleteReport = async (identifier: string) => {
    if (!confirm('Delete this generated Excel report?')) return;
    try {
      await api.delete(`/api/reports/export/${identifier}`);
      setHistory((prev) => prev.filter((item) => (item.session_id || item.id) !== identifier));
    } catch (e: unknown) {
      alert(getApiErrorMessage(e, 'Failed to delete report.'));
    }
  };

  const filteredHistory = history.filter((item) =>
    item.report_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen text-[#171717] pb-24" suppressHydrationWarning>
      <Navbar />

      <main className="pt-24 max-w-[1440px] mx-auto px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[rgba(23,23,23,0.08)] pb-6">
          <div>
            <h1 className="text-[28px] font-medium text-[#171717]">Reports</h1>
            <p className="text-[13px] text-[#525252] mt-1">
              Download formatted 7-column Excel sheets for any parsed folder batch
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
            <input
              type="text"
              placeholder="Search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-white border border-[rgba(23,23,23,0.12)] text-[13px] text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#2563eb]"
            />
          </div>
        </div>

        <div className="bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-[#fafafa] border-b border-[rgba(23,23,23,0.08)] text-[12px] text-[#737373] font-medium">
                  <th className="py-3 px-4">Folder / report</th>
                  <th className="py-3 px-4 text-right">Resumes</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(23,23,23,0.06)] text-[13px] text-[#171717]">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="p-12 text-center text-[#737373]">
                      Loading reports
                    </td>
                  </tr>
                ) : filteredHistory.length > 0 ? (
                  filteredHistory.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-[#fafafa] transition-colors duration-150"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <FileSpreadsheet className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                          <div>
                            <p className="font-medium text-[#171717]">{item.report_name}</p>
                            <p className="text-[12px] text-[#737373] font-mono">.xlsx</p>
                          </div>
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
                          <button
                            type="button"
                            onClick={() => handleDownload(item.session_id || item.id, item.report_name)}
                            className="sleek-btn-primary h-8 px-3 text-[12px] cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Export .xlsx</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteReport(item.session_id || item.id)}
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
                      No reports found. Upload resumes to generate an Excel report.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <FloatingDock />
    </div>
  );
}
