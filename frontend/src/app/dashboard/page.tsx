'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import FloatingDock from '@/components/layout/FloatingDock';
import StatCard from '@/components/ui/StatCard';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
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
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [barAnalysisMode, setBarAnalysisMode] = useState<'date' | 'week'>('date');
  const [selectedExpFolder, setSelectedExpFolder] = useState<string>('All Folders');

  const { token } = useAuth();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (token) {
      fetchStats();
    } else if (mounted) {
      setLoading(false);
    }
  }, [token, mounted]);

  const fetchStats = async () => {
    try {
      const res = await api.get('/api/reports/stats');
      setStats(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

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
    <div className="min-h-screen bg-[#141415] text-[#ededed] pb-24" suppressHydrationWarning>
      <Navbar />

      <main className="pt-24 max-w-[1440px] mx-auto px-6 space-y-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[rgba(237,237,237,0.08)] pb-6">
          <div>
            <h1 className="text-[28px] font-medium text-[#ededed] leading-tight">Dashboard</h1>
            <p className="text-[13px] text-[#a1a1a6] mt-1">
              Batch volume, parsed candidate metrics, and recent report exports
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/candidates" className="btn-secondary h-9 px-3.5 text-[13px]">
              <Users className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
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
            value={stats?.total_resumes > 0 ? 'Ready' : 'Idle'}
            subtitle={stats?.ai_processing_status || 'Awaiting uploads'}
          />
        </div>

        {/* Analytics Section: 2/3 Primary Chart + 1/3 Ranked Experience List */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Primary Chart */}
          <div className="lg:col-span-2 p-6 rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.08)] space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-[16px] font-medium text-[#ededed]">
                  {barAnalysisMode === 'date' ? 'Daily upload volume' : 'Weekly upload volume'}
                </h2>
                <p className="text-[13px] text-[#85858b] mt-0.5">
                  {barAnalysisMode === 'date'
                    ? 'Resumes processed across the past 10 days'
                    : 'Resumes processed across the past 4 weeks'}
                </p>
              </div>

              <div
                className="flex p-1 rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.08)] text-[12px] self-start sm:self-auto"
                suppressHydrationWarning
              >
                <button
                  type="button"
                  onClick={() => setBarAnalysisMode('date')}
                  className={`px-3 py-1.5 rounded-md transition-colors duration-150 cursor-pointer ${
                    barAnalysisMode === 'date'
                      ? 'bg-[#232325] text-[#ededed] font-medium'
                      : 'text-[#85858b] hover:text-[#ededed]'
                  }`}
                >
                  Daily
                </button>
                <button
                  type="button"
                  onClick={() => setBarAnalysisMode('week')}
                  className={`px-3 py-1.5 rounded-md transition-colors duration-150 cursor-pointer ${
                    barAnalysisMode === 'week'
                      ? 'bg-[#232325] text-[#ededed] font-medium'
                      : 'text-[#85858b] hover:text-[#ededed]'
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
                    <CartesianGrid stroke="rgba(237,237,237,0.06)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke="#85858b"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    />
                    <YAxis
                      stroke="#85858b"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(237,237,237,0.04)' }}
                      contentStyle={{
                        backgroundColor: '#19191b',
                        borderColor: 'rgba(237,237,237,0.12)',
                        borderRadius: '8px',
                        color: '#ededed',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.06)] flex items-center justify-center text-[13px] text-[#85858b]">
                  Loading chart data
                </div>
              )}
            </div>
          </div>

          {/* Ranked Experience Breakdown List */}
          <div className="p-6 rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.08)] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-medium text-[#ededed]">Experience brackets</h2>

                {folderNamesList.length > 0 && (
                  <select
                    aria-label="Filter experience by folder"
                    value={selectedExpFolder}
                    onChange={(e) => setSelectedExpFolder(e.target.value)}
                    className="h-8 px-2.5 rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.1)] text-[12px] text-[#ededed] focus:outline-none focus:border-[#3b82f6] max-w-[140px] truncate cursor-pointer"
                  >
                    {folderNamesList.map((folder, idx) => (
                      <option key={idx} value={folder} className="bg-[#19191b] text-[#ededed]">
                        {folder}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <p className="text-[13px] text-[#85858b]">
                Candidate distribution by years of experience
              </p>

              <div className="space-y-4 pt-2">
                {expData.length > 0 ? (
                  expData.map((item) => {
                    const pct = totalExpCount > 0 ? Math.round((item.value / totalExpCount) * 100) : 0;
                    return (
                      <div key={item.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="text-[#ededed]">{item.name}</span>
                          <span className="font-mono tabular-nums text-[#a1a1a6]">
                            {item.value} <span className="text-[#85858b]">({pct}%)</span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#232325] overflow-hidden">
                          <div
                            className="h-full bg-[#3b82f6] rounded-full transition-[width] duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-[13px] text-[#85858b] py-8">No candidate experience records yet</p>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-[rgba(237,237,237,0.08)] flex items-center justify-between text-[12px] text-[#85858b]">
              <span>Folder scope</span>
              <span className="font-mono tabular-nums text-[#ededed]">{totalExpCount} total</span>
            </div>
          </div>
        </div>

        {/* Recent Upload Batches */}
        <div className="rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.08)] overflow-hidden">
          <div className="px-6 py-4 border-b border-[rgba(237,237,237,0.08)] flex items-center justify-between">
            <h2 className="text-[16px] font-medium text-[#ededed]">Recent upload batches</h2>
            <Link
              href="/history"
              className="text-[13px] text-[#60a5fa] hover:underline flex items-center gap-1"
            >
              <span>View history</span>
              <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
            </Link>
          </div>

          {stats?.recent_uploads && stats.recent_uploads.length > 0 ? (
            <div className="divide-y divide-[rgba(237,237,237,0.06)]">
              {stats.recent_uploads.map((upload: any) => (
                <div
                  key={upload.id}
                  className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#232325]/50 transition-colors duration-150"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-[#ededed] truncate">
                      {upload.report_name}
                    </p>
                    <p className="text-[12px] text-[#85858b]">
                      {formatLocalDateTime(upload.created_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-[13px] font-mono tabular-nums text-[#a1a1a6]">
                      {upload.resume_count} resumes
                    </span>
                    <Link
                      href={`/candidates?session_id=${upload.session_id || upload.id}`}
                      className="btn-secondary h-8 px-3 text-[12px]"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-6 py-10 text-center text-[13px] text-[#85858b]">
              No upload batches recorded yet. Upload a folder to begin parsing resumes.
            </div>
          )}
        </div>
      </main>

      <FloatingDock />
    </div>
  );
}
