'use client';

import React, { useState, useEffect, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import FloatingDock from '@/components/layout/FloatingDock';
import StatCard from '@/components/ui/StatCard';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { DashboardStats, UploadHistoryItem } from '@/lib/types';
import { formatLocalDateTime } from '@/lib/dateUtils';
import { Upload, Users, ArrowUpRight, ChevronRight } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [barAnalysisMode, setBarAnalysisMode] = useState<'date' | 'week'>('date');
  const [selectedExpFolder, setSelectedExpFolder] = useState<string>('All Folders');

  const { token } = useAuth();

  useEffect(() => {
    if (!token) {
      if (mounted) {
        void Promise.resolve().then(() => setLoading(false));
      }
      return;
    }

    let cancelled = false;
    api
      .get('/api/reports/stats')
      .then((res) => {
        if (!cancelled) setStats(res.data);
      })
      .catch((e) => console.error(e))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, mounted]);

  const expByFolderDict = stats?.exp_by_folder || {};
  const rawFolderList = Object.keys(expByFolderDict);
  const folderNamesList = ['All Folders', ...rawFolderList.filter((f) => f !== 'All Folders')];

  const activeExpObj =
    selectedExpFolder === 'All Folders'
      ? stats?.experience_distribution || {}
      : expByFolderDict[selectedExpFolder] || stats?.experience_distribution || {};

  const expData =
    Object.keys(activeExpObj).length > 0
      ? Object.entries(activeExpObj).map(([name, value]) => ({
          name,
          value: Number(value) || 0,
        }))
      : [];

  const totalExpCount = expData.reduce((acc, item) => acc + item.value, 0);

  const barChartData =
    barAnalysisMode === 'date'
      ? stats?.date_wise_trends || []
      : stats?.week_wise_trends || [];

  return (
    <div className="min-h-screen text-[#171717] pb-24" suppressHydrationWarning>
      <Navbar />

      <main className="pt-24 max-w-[1440px] mx-auto px-6 space-y-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[rgba(23,23,23,0.08)] pb-6">
          <div>
            <h1 className="text-[28px] font-medium text-[#171717] leading-tight">Dashboard</h1>
            <p className="text-[13px] text-[#525252] mt-1">
              Batch volume, parsed candidate metrics, and recent report exports
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/candidates" className="btn-secondary h-9 px-3.5 text-[13px]">
              <Users className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
              <span>Candidates</span>
            </Link>
            <Link href="/upload" className="sleek-btn-primary h-9 px-3.5 text-[13px]">
              <Upload className="w-4 h-4" strokeWidth={1.5} />
              <span>Upload batch</span>
            </Link>
          </div>
        </div>

        {/* Stat Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total resumes"
            value={stats?.total_resumes ?? 0}
            subtitle="Parsed candidate profiles"
          />
          <StatCard
            title="Upload batches"
            value={stats?.total_reports ?? 0}
            subtitle="Named folder campaigns"
          />
          <StatCard
            title="Excel exports"
            value={stats?.total_downloads ?? 0}
            subtitle="Generated .xlsx workbooks"
          />
          <StatCard
            title="Parser status"
            value={(stats?.total_resumes ?? 0) > 0 ? 'Ready' : 'Idle'}
            subtitle={stats?.ai_processing_status || 'Awaiting uploads'}
          />
        </div>

        {/* Analytics Section: 2/3 Primary Chart + 1/3 Ranked Experience List */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Primary Chart */}
          <div className="lg:col-span-2 p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-[16px] font-medium text-[#171717]">
                  {barAnalysisMode === 'date' ? 'Daily upload volume' : 'Weekly upload volume'}
                </h2>
                <p className="text-[13px] text-[#737373] mt-0.5">
                  {barAnalysisMode === 'date'
                    ? 'Resumes processed across the past 10 days'
                    : 'Resumes processed across the past 4 weeks'}
                </p>
              </div>

              <div
                className="flex p-1 rounded-lg bg-[#f4f4f5] border border-[rgba(23,23,23,0.08)] text-[12px] self-start sm:self-auto"
                suppressHydrationWarning
              >
                <button
                  type="button"
                  onClick={() => setBarAnalysisMode('date')}
                  className={`px-3 py-1.5 rounded-md transition-colors duration-150 cursor-pointer ${
                    barAnalysisMode === 'date'
                      ? 'bg-white text-[#171717] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                      : 'text-[#525252] hover:text-[#171717]'
                  }`}
                >
                  Daily
                </button>
                <button
                  type="button"
                  onClick={() => setBarAnalysisMode('week')}
                  className={`px-3 py-1.5 rounded-md transition-colors duration-150 cursor-pointer ${
                    barAnalysisMode === 'week'
                      ? 'bg-white text-[#171717] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                      : 'text-[#525252] hover:text-[#171717]'
                  }`}
                >
                  Weekly
                </button>
              </div>
            </div>

            <div className="h-[280px]">
              {mounted && !loading ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="rgba(23,23,23,0.07)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke="#737373"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    />
                    <YAxis
                      stroke="#737373"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(23,23,23,0.04)' }}
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: 'rgba(23,23,23,0.12)',
                        borderRadius: '8px',
                        color: '#171717',
                        fontSize: '12px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      }}
                    />
                    <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full rounded-lg bg-[#fafafa] border border-[rgba(23,23,23,0.06)] flex items-center justify-center text-[13px] text-[#737373]">
                  Loading chart data
                </div>
              )}
            </div>
          </div>

          {/* Ranked Experience Breakdown List */}
          <div className="p-6 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-medium text-[#171717]">Experience brackets</h2>

                {folderNamesList.length > 0 && (
                  <select
                    aria-label="Filter experience by folder"
                    value={selectedExpFolder}
                    onChange={(e) => setSelectedExpFolder(e.target.value)}
                    className="h-8 px-2.5 rounded-lg bg-[#fafafa] border border-[rgba(23,23,23,0.12)] text-[12px] text-[#171717] focus:outline-none focus:border-[#2563eb] max-w-[140px] truncate cursor-pointer"
                  >
                    {folderNamesList.map((folder, idx) => (
                      <option key={idx} value={folder} className="bg-white text-[#171717]">
                        {folder}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <p className="text-[13px] text-[#737373]">
                Candidate distribution by years of experience
              </p>

              <div className="space-y-4 pt-2">
                {expData.length > 0 ? (
                  expData.map((item) => {
                    const pct = totalExpCount > 0 ? Math.round((item.value / totalExpCount) * 100) : 0;
                    return (
                      <div key={item.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="text-[#171717]">{item.name}</span>
                          <span className="font-mono tabular-nums text-[#525252]">
                            {item.value} <span className="text-[#737373]">({pct}%)</span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#f4f4f5] overflow-hidden">
                          <div
                            className="h-full bg-[#2563eb] rounded-full transition-[width] duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-[13px] text-[#737373] py-8">No candidate experience records yet</p>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-[rgba(23,23,23,0.08)] flex items-center justify-between text-[12px] text-[#737373]">
              <span>Folder scope</span>
              <span className="font-mono tabular-nums text-[#171717]">{totalExpCount} total</span>
            </div>
          </div>
        </div>

        {/* Recent Upload Batches */}
        <div className="rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
          <div className="px-6 py-4 border-b border-[rgba(23,23,23,0.08)] flex items-center justify-between">
            <h2 className="text-[16px] font-medium text-[#171717]">Recent upload batches</h2>
            <Link
              href="/history"
              className="text-[13px] text-[#1d4ed8] hover:underline flex items-center gap-1"
            >
              <span>View history</span>
              <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
            </Link>
          </div>

          {stats?.recent_uploads && stats.recent_uploads.length > 0 ? (
            <div className="divide-y divide-[rgba(23,23,23,0.06)]">
              {stats.recent_uploads.map((upload: UploadHistoryItem) => (
                <div
                  key={upload.id}
                  className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#fafafa] transition-colors duration-150"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-[#171717] truncate">
                      {upload.report_name}
                    </p>
                    <p className="text-[12px] text-[#737373]">
                      {formatLocalDateTime(upload.created_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-[13px] font-mono tabular-nums text-[#525252]">
                      {upload.resume_count} resumes
                    </span>
                    <Link
                      href={`/candidates?session_id=${upload.session_id || upload.id}`}
                      className="btn-secondary h-8 px-3 text-[12px]"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#737373]" strokeWidth={1.5} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-6 py-10 text-center text-[13px] text-[#737373]">
              No upload batches recorded yet. Upload a folder to begin parsing resumes.
            </div>
          )}
        </div>
      </main>

      <FloatingDock />
    </div>
  );
}
