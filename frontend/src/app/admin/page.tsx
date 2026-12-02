'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import FloatingDock from '@/components/layout/FloatingDock';
import { api } from '@/lib/api';
import { formatLocalDateTime } from '@/lib/dateUtils';
import {
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Plus,
  X,
  Trash2,
  UserX,
} from 'lucide-react';

interface ServerHealth {
  server_status: string;
  timestamp: number;
  environment: {
    python_version: string;
    os_platform: string;
    process_id: number;
    active_threads: number;
  };
  load_balancer: {
    mode: string;
    active_node_pid: number;
    max_concurrent_upload_workers: number;
    health_status: string;
  };
  database: {
    engine: string;
    connection_status: string;
  };
  system_resources: {
    cpu_usage_percent: number;
    ram_used_mb: number;
    ram_total_mb: number;
    ram_usage_percent: number;
    disk_total_gb: number;
    disk_free_gb: number;
  };
}

interface SystemStats {
  total_recruiters: number;
  total_candidates: number;
  total_upload_sessions: number;
  total_audit_logs: number;
  storage_usage_mb: {
    uploads_folder: number;
    reports_folder: number;
    quarantine_folder: number;
    total_storage_mb: number;
  };
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    'health' | 'cors' | 'maintenance' | 'recruiters' | 'audit'
  >('health');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [health, setHealth] = useState<ServerHealth | null>(null);
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [recruiters, setRecruiters] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  const [newCorsDomain, setNewCorsDomain] = useState('');
  const [corsOriginsList, setCorsOriginsList] = useState<string[]>([]);
  const [savingCors, setSavingCors] = useState(false);
  const [maintenanceMsg, setMaintenanceMsg] = useState<string | null>(null);

  const fetchAdminData = async () => {
    setLoading(true);
    setError(null);

    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('token') || sessionStorage.getItem('token')
        : null;

    if (!token) {
      router.push('/login');
      return;
    }

    try {
      const [healthRes, corsRes, statsRes, recRes, logsRes] = await Promise.all([
        api.get('/api/admin/server-health'),
        api.get('/api/admin/cors-config'),
        api.get('/api/admin/system-stats'),
        api.get('/api/admin/recruiters'),
        api.get('/api/admin/audit-logs?limit=50'),
      ]);

      setHealth(healthRes.data);
      setCorsOriginsList(corsRes.data?.allowed_origins || []);
      setStats(statsRes.data);
      setRecruiters(recRes.data || []);
      setAuditLogs(logsRes.data || []);
    } catch (err: any) {
      if (err.response?.status === 403 || err.response?.status === 401) {
        setError('Administrator privileges are required to view server controls.');
      } else {
        setError(err.response?.data?.detail || err.message || 'Failed to load server metrics.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleAddDomain = () => {
    if (!newCorsDomain.trim()) return;
    const domain = newCorsDomain.trim().replace(/\/+$/, '');
    if (!corsOriginsList.includes(domain)) {
      setCorsOriginsList([...corsOriginsList, domain]);
    }
    setNewCorsDomain('');
  };

  const handleRemoveDomain = (domain: string) => {
    setCorsOriginsList(corsOriginsList.filter((d) => d !== domain));
  };

  const handleSaveCORS = async () => {
    setSavingCors(true);
    try {
      const res = await api.put('/api/admin/cors-config', { origins: corsOriginsList });
      if (res.data?.active_allowed_origins) {
        setCorsOriginsList(res.data.active_allowed_origins);
      }
      alert('CORS configuration saved.');
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update CORS configuration.');
    } finally {
      setSavingCors(false);
    }
  };

  const handleRunCleanup = async () => {
    if (!confirm('Purge quarantine storage and generated report caches?')) return;
    try {
      const res = await api.post('/api/admin/maintenance/cleanup');
      setMaintenanceMsg(res.data?.message || 'Cleanup finished');
      fetchAdminData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Cleanup failed.');
    }
  };

  const handleDeleteRecruiter = async (id: string, name: string) => {
    if (!confirm(`Delete recruiter account '${name}'?`)) return;
    try {
      await api.delete(`/api/admin/recruiters/${id}`);
      fetchAdminData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to delete recruiter.');
    }
  };

  return (
    <div className="min-h-screen bg-[#141415] text-[#ededed] pb-24" suppressHydrationWarning>
      <Navbar />

      <main className="pt-24 max-w-[1440px] mx-auto px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[rgba(237,237,237,0.08)] pb-6">
          <div>
            <h1 className="text-[28px] font-medium text-[#ededed]">Server control</h1>
            <p className="text-[13px] text-[#a1a1a6] mt-1">
              Cluster worker status, CORS origins, storage maintenance, and audit logs
            </p>
          </div>

          <button
            type="button"
            onClick={fetchAdminData}
            disabled={loading}
            className="btn-secondary h-9 px-3.5 text-[13px] cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#85858b] ${loading ? 'animate-spin' : ''}`} strokeWidth={1.5} />
            <span>Refresh</span>
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-[#e5484d]/10 border border-[#e5484d]/25 text-[#e5484d] text-[13px] flex items-center gap-3">
            <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.08)] text-[13px] w-fit">
          {[
            { id: 'health', label: 'Cluster health' },
            { id: 'cors', label: 'CORS origins' },
            { id: 'maintenance', label: 'Storage' },
            { id: 'recruiters', label: `Recruiters (${recruiters.length})` },
            { id: 'audit', label: `Audit logs (${auditLogs.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-lg transition-colors duration-150 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#232325] text-[#ededed] font-medium'
                  : 'text-[#85858b] hover:text-[#ededed]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Cluster Health */}
        {activeTab === 'health' && (
          <div className="space-y-6">
            <div className="p-6 rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.08)] space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-[16px] font-medium text-[#ededed]">Load balancer & cluster</h2>
                  <p className="text-[13px] text-[#85858b] mt-0.5">
                    {health?.load_balancer.mode || 'Multi-worker cluster mode'}
                  </p>
                </div>
                <span className="inline-flex items-center gap-2 text-[13px] text-[#4cc38a]">
                  <span className="w-2 h-2 rounded-full bg-[#4cc38a]" />
                  {health?.load_balancer.health_status || 'Operational'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[rgba(237,237,237,0.08)] text-[13px]">
                <div>
                  <span className="block text-[12px] text-[#85858b]">Worker PID</span>
                  <span className="font-mono tabular-nums text-[#ededed] font-medium">
                    {health?.environment.process_id ?? '--'}
                  </span>
                </div>
                <div>
                  <span className="block text-[12px] text-[#85858b]">Upload worker pool</span>
                  <span className="font-mono tabular-nums text-[#ededed] font-medium">
                    {health?.load_balancer.max_concurrent_upload_workers ?? 4} threads
                  </span>
                </div>
                <div>
                  <span className="block text-[12px] text-[#85858b]">Active threads</span>
                  <span className="font-mono tabular-nums text-[#ededed] font-medium">
                    {health?.environment.active_threads ?? '--'}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.08)] space-y-3">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[#a1a1a6]">CPU load</span>
                  <span className="font-mono tabular-nums text-[#ededed] font-medium">
                    {health?.system_resources.cpu_usage_percent ?? 0}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#232325] overflow-hidden">
                  <div
                    className="h-full bg-[#3b82f6] rounded-full transition-[width] duration-300"
                    style={{
                      width: `${Math.min(100, health?.system_resources.cpu_usage_percent || 0)}%`,
                    }}
                  />
                </div>
                <p className="text-[12px] text-[#85858b]">Worker host utilization</p>
              </div>

              <div className="p-5 rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.08)] space-y-3">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[#a1a1a6]">Memory usage</span>
                  <span className="font-mono tabular-nums text-[#ededed] font-medium">
                    {health?.system_resources.ram_used_mb ?? 0} MB
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#232325] overflow-hidden">
                  <div
                    className="h-full bg-[#3b82f6] rounded-full transition-[width] duration-300"
                    style={{
                      width: `${Math.min(100, health?.system_resources.ram_usage_percent || 0)}%`,
                    }}
                  />
                </div>
                <p className="text-[12px] text-[#85858b] font-mono tabular-nums">
                  {health?.system_resources.ram_total_mb ?? 0} MB total (
                  {health?.system_resources.ram_usage_percent ?? 0}%)
                </p>
              </div>

              <div className="p-5 rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.08)] space-y-3">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[#a1a1a6]">Database</span>
                  <span className="font-mono text-[12px] text-[#4cc38a]">
                    {health?.database.connection_status || 'connected'}
                  </span>
                </div>
                <div className="pt-2 border-t border-[rgba(237,237,237,0.08)] space-y-1.5 text-[12px]">
                  <div className="flex justify-between">
                    <span className="text-[#85858b]">Engine</span>
                    <span className="text-[#ededed]">{health?.database.engine || 'PostgreSQL'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#85858b]">Platform</span>
                    <span className="text-[#ededed] truncate max-w-[180px]">
                      {health?.environment.os_platform || '--'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: CORS */}
        {activeTab === 'cors' && (
          <div className="p-6 rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.08)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-[16px] font-medium text-[#ededed]">Allowed CORS origins</h2>
                <p className="text-[13px] text-[#85858b] mt-0.5">
                  Configure frontend origins permitted to query this API
                </p>
              </div>

              <button
                type="button"
                onClick={handleSaveCORS}
                disabled={savingCors}
                className="sleek-btn-primary h-9 px-4 text-[13px] cursor-pointer"
              >
                {savingCors ? 'Saving' : 'Save changes'}
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="https://your-frontend-domain.com"
                value={newCorsDomain}
                onChange={(e) => setNewCorsDomain(e.target.value)}
                className="flex-1 h-10 px-3 rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.1)] text-[13px] text-[#ededed] placeholder-[#85858b] focus:outline-none focus:border-[#3b82f6]"
              />
              <button
                type="button"
                onClick={handleAddDomain}
                className="btn-secondary h-10 px-3.5 text-[13px] cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
                <span>Add origin</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {corsOriginsList.map((domain, i) => (
                <div
                  key={i}
                  className="px-3 py-1.5 rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.08)] text-[13px] font-mono text-[#ededed] flex items-center gap-2"
                >
                  <span>{domain}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDomain(domain)}
                    aria-label={`Remove ${domain}`}
                    className="text-[#85858b] hover:text-[#e5484d] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Storage */}
        {activeTab === 'maintenance' && (
          <div className="p-6 rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.08)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-[16px] font-medium text-[#ededed]">Storage & maintenance</h2>
                <p className="text-[13px] text-[#85858b] mt-0.5">
                  Purge quarantined uploads and generated report files
                </p>
              </div>

              <button
                type="button"
                onClick={handleRunCleanup}
                className="btn-secondary h-9 px-3.5 text-[13px] text-[#e5484d] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                <span>Purge quarantine & reports</span>
              </button>
            </div>

            {maintenanceMsg && (
              <div className="p-3 rounded-lg bg-[#4cc38a]/10 border border-[#4cc38a]/25 text-[#4cc38a] text-[13px] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                <span>{maintenanceMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {[
                { label: 'Uploads', value: `${stats?.storage_usage_mb.uploads_folder ?? 0} MB` },
                { label: 'Reports', value: `${stats?.storage_usage_mb.reports_folder ?? 0} MB` },
                { label: 'Quarantine', value: `${stats?.storage_usage_mb.quarantine_folder ?? 0} MB` },
                { label: 'Total', value: `${stats?.storage_usage_mb.total_storage_mb ?? 0} MB` },
              ].map((s) => (
                <div
                  key={s.label}
                  className="p-4 rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.06)] space-y-1"
                >
                  <span className="block text-[12px] text-[#85858b]">{s.label}</span>
                  <span className="font-mono tabular-nums text-[18px] font-medium text-[#ededed]">
                    {s.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Recruiters */}
        {activeTab === 'recruiters' && (
          <div className="bg-[#19191b] border border-[rgba(237,237,237,0.08)] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[650px]">
                <thead>
                  <tr className="bg-[#141415] border-b border-[rgba(237,237,237,0.08)] text-[12px] text-[#85858b] font-medium">
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Company</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4 text-right">Sessions</th>
                    <th className="py-3 px-4 text-right">Candidates</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(237,237,237,0.06)] text-[13px] text-[#ededed]">
                  {recruiters.map((r) => (
                    <tr key={r.id} className="hover:bg-[#232325]/60 transition-colors duration-150">
                      <td className="py-3 px-4 font-medium">{r.name}</td>
                      <td className="py-3 px-4 text-[#a1a1a6]">{r.email}</td>
                      <td className="py-3 px-4 text-[#a1a1a6]">{r.company || '--'}</td>
                      <td className="py-3 px-4 font-mono text-[12px] text-[#85858b]">
                        {r.is_admin ? 'Admin' : 'Recruiter'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{r.upload_sessions}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{r.total_candidates}</td>
                      <td className="py-3 px-4 text-right">
                        {!r.is_admin && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRecruiter(r.id, r.name)}
                            aria-label={`Delete ${r.name}`}
                            className="btn-secondary h-8 w-8 p-0 text-[#85858b] hover:text-[#e5484d] cursor-pointer"
                          >
                            <UserX className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 5: Audit Logs */}
        {activeTab === 'audit' && (
          <div className="bg-[#19191b] border border-[rgba(237,237,237,0.08)] rounded-xl divide-y divide-[rgba(237,237,237,0.06)] max-h-[65vh] overflow-y-auto">
            {auditLogs.map((log: any) => (
              <div
                key={log.id}
                className="px-5 py-3.5 flex items-center justify-between gap-4 text-[13px]"
              >
                <div>
                  <p className="text-[#ededed]">{log.action}</p>
                  <p className="text-[12px] text-[#85858b] font-mono tabular-nums mt-0.5">
                    {log.ip_address} · {formatLocalDateTime(log.timestamp)}
                  </p>
                </div>
                <span className="text-[12px] font-mono text-[#85858b] shrink-0">
                  {log.id.substring(0, 8)}
                </span>
              </div>
            ))}
          </div>
        )}
      </main>

      <FloatingDock />
    </div>
  );
}
