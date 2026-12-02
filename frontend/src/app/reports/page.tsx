'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/layout/Navbar';
import FloatingDock from '@/components/layout/FloatingDock';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatLocalDateTime } from '@/lib/dateUtils';
import { FileSpreadsheet, Download, Trash2, Search } from 'lucide-react';

export default function ReportsPage() {
  const [history, setHistory] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const { token } = useAuth();

  useEffect(() => {
    if (token) {
      fetchUploadHistory();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUploadHistory = async () => {
    try {
      const res = await api.get('/api/reports/history/uploads');
      setHistory(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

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
    } catch (e: any) {
      alert(e.response?.data?.detail || 'Failed to delete report.');
    }
  };

  const filteredHistory = history.filter((item) =>
    item.report_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#141415] text-[#ededed] pb-24" suppressHydrationWarning>
      <Navbar />

      <main className="pt-24 max-w-[1440px] mx-auto px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[rgba(237,237,237,0.08)] pb-6">
          <div>
            <h1 className="text-[28px] font-medium text-[#ededed]">Reports</h1>
            <p className="text-[13px] text-[#a1a1a6] mt-1">
              Download formatted 7-column Excel sheets for any parsed folder batch
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#85858b] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
            <input
              type="text"
              placeholder="Search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.1)] text-[13px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#3b82f6]"
            />
          </div>
        </div>

        <div className="bg-[#19191b] border border-[rgba(237,237,237,0.08)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-[#141415] border-b border-[rgba(237,237,237,0.08)] text-[12px] text-[#85858b] font-medium">
                  <th className="py-3 px-4">Folder / report</th>
                  <th className="py-3 px-4 text-right">Resumes</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(237,237,237,0.06)] text-[13px] text-[#ededed]">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="p-12 text-center text-[#85858b]">
                      Loading reports
                    </td>
                  </tr>
                ) : filteredHistory.length > 0 ? (
                  filteredHistory.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-[#232325]/60 transition-colors duration-150"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <FileSpreadsheet className="w-4 h-4 text-[#85858b] shrink-0" strokeWidth={1.5} />
                          <div>
                            <p className="font-medium text-[#ededed]">{item.report_name}</p>
                            <p className="text-[12px] text-[#85858b] font-mono">.xlsx</p>
                          </div>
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
