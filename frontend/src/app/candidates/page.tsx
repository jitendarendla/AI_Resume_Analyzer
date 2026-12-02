'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/layout/Navbar';
import FloatingDock from '@/components/layout/FloatingDock';
import CandidateModal from '@/components/ui/CandidateModal';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { Search, Eye, ChevronLeft, ChevronRight } from 'lucide-react';

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [minAts, setMinAts] = useState(0);
  const [sortBy, setSortBy] = useState('ats_score');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedFolder, setSelectedFolder] = useState('All Folders');
  const [availableFolders, setAvailableFolders] = useState<string[]>(['All Folders']);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedCandidate, setSelectedCandidate] = useState<any | null>(null);

  const { token } = useAuth();

  useEffect(() => {
    if (token) {
      fetchFolders();
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchCandidates();
    } else {
      setLoading(false);
    }
  }, [token, search, minAts, sortBy, sortOrder, selectedFolder, page, pageSize]);

  const fetchFolders = async () => {
    try {
      const res = await api.get('/api/reports/history/uploads');
      const history = res.data || [];
      const names = Array.from(
        new Set(history.map((h: any) => h.report_name).filter(Boolean))
      ) as string[];
      setAvailableFolders(['All Folders', ...names]);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchCandidates = async () => {
    setLoading(true);
    try {
      const params: any = {
        page,
        limit: pageSize,
        sort_by: sortBy,
        sort_order: sortOrder,
      };
      if (search) params.search = search;
      if (minAts > 0) params.min_ats_score = minAts;
      if (selectedFolder && selectedFolder !== 'All Folders') {
        params.report_name = selectedFolder;
      }

      const response = await api.get('/api/analysis/candidates', { params });
      setCandidates(response.data.candidates || []);
      setTotalPages(
        response.data.total_pages ||
          Math.ceil((response.data.total_count || response.data.total || 1) / pageSize) ||
          1
      );
      setTotalCount(response.data.total_count || response.data.total || 0);
    } catch (err) {
      console.error('Failed to fetch candidates', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#141415] text-[#ededed] pb-24" suppressHydrationWarning>
      <Navbar />

      <main className="pt-24 max-w-[1440px] mx-auto px-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[rgba(237,237,237,0.08)] pb-6">
          <div>
            <h1 className="text-[28px] font-medium text-[#ededed]">Candidates</h1>
            <p className="text-[13px] text-[#a1a1a6] mt-1">
              Parsed candidate profiles organized by folder batch
            </p>
          </div>
          <span className="text-[13px] font-mono tabular-nums text-[#85858b]">
            {totalCount} total · Page {page} of {totalPages}
          </span>
        </div>

        {/* Filters Bar */}
        <div className="p-4 rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.08)] flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#85858b]" strokeWidth={1.5} />
            <input
              type="text"
              placeholder="Search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full h-9 bg-[#141415] border border-[rgba(237,237,237,0.1)] text-[13px] text-[#ededed] pl-9 pr-3 rounded-lg focus:outline-none focus:border-[#3b82f6] placeholder-[#85858b]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by folder"
              value={selectedFolder}
              onChange={(e) => {
                setSelectedFolder(e.target.value);
                setPage(1);
              }}
              className="h-9 px-3 rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.1)] text-[13px] text-[#ededed] focus:outline-none focus:border-[#3b82f6] max-w-[180px] truncate cursor-pointer"
            >
              {availableFolders.map((folder, idx) => (
                <option key={idx} value={folder} className="bg-[#19191b] text-[#ededed]">
                  {folder}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by minimum ATS score"
              value={minAts}
              onChange={(e) => {
                setMinAts(Number(e.target.value));
                setPage(1);
              }}
              className="h-9 px-3 rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.1)] text-[13px] text-[#ededed] focus:outline-none focus:border-[#3b82f6] cursor-pointer"
            >
              <option value={0} className="bg-[#19191b]">All scores</option>
              <option value={50} className="bg-[#19191b]">50%+</option>
              <option value={70} className="bg-[#19191b]">70%+</option>
              <option value={85} className="bg-[#19191b]">85%+</option>
            </select>

            <select
              aria-label="Sort candidates"
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [sb, so] = e.target.value.split('-');
                setSortBy(sb);
                setSortOrder(so as 'asc' | 'desc');
              }}
              className="h-9 px-3 rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.1)] text-[13px] text-[#ededed] focus:outline-none focus:border-[#3b82f6] cursor-pointer"
            >
              <option value="ats_score-desc" className="bg-[#19191b]">ATS score: high to low</option>
              <option value="ats_score-asc" className="bg-[#19191b]">ATS score: low to high</option>
              <option value="experience-desc" className="bg-[#19191b]">Experience: high to low</option>
              <option value="name-asc" className="bg-[#19191b]">Name: A to Z</option>
            </select>

            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-9 px-3 rounded-lg bg-[#141415] border border-[rgba(237,237,237,0.1)] text-[13px] text-[#ededed] focus:outline-none focus:border-[#3b82f6] font-mono tabular-nums cursor-pointer"
            >
              <option value={10} className="bg-[#19191b]">10 / page</option>
              <option value={20} className="bg-[#19191b]">20 / page</option>
              <option value={50} className="bg-[#19191b]">50 / page</option>
              <option value={100} className="bg-[#19191b]">100 / page</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-[#19191b] border border-[rgba(237,237,237,0.08)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="bg-[#141415] border-b border-[rgba(237,237,237,0.08)] text-[12px] text-[#85858b] font-medium">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Title / location</th>
                  <th className="py-3 px-4 text-right">ATS score</th>
                  <th className="py-3 px-4">Experience</th>
                  <th className="py-3 px-4">Skills</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(237,237,237,0.06)] text-[13px] text-[#ededed]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="p-12 text-center text-[#85858b]">
                      Loading candidate records
                    </td>
                  </tr>
                ) : candidates.length > 0 ? (
                  candidates.map((candidate, idx) => {
                    const atsScore = candidate.match?.ats_score ?? candidate.ats_score;
                    return (
                      <tr
                        key={candidate.id}
                        className="hover:bg-[#232325]/60 transition-colors duration-150"
                      >
                        <td className="py-3.5 px-4 font-mono tabular-nums text-[#85858b]">
                          {idx + 1 + (page - 1) * pageSize}
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="font-medium text-[#ededed]">{candidate.name}</p>
                          <p className="text-[12px] text-[#85858b] truncate max-w-[200px]">
                            {candidate.email || 'No email'}
                          </p>
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="text-[#60a5fa] truncate max-w-[200px]">
                            {candidate.technology_title || 'Software Engineer'}
                          </p>
                          <p className="text-[12px] text-[#85858b] truncate max-w-[200px]">
                            {candidate.location || 'Location unspecified'}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#ededed]">
                          {atsScore !== undefined && atsScore !== null ? `${atsScore}%` : '--'}
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="font-mono tabular-nums text-[#ededed]">
                            {candidate.experience_years ?? 0} yrs
                          </p>
                          <p className="text-[12px] text-[#85858b] truncate max-w-[180px]">
                            {candidate.education || 'Education unspecified'}
                          </p>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1 max-w-[220px]">
                            {candidate.skills &&
                              candidate.skills.slice(0, 3).map((sk: string, sIdx: number) => (
                                <span
                                  key={sIdx}
                                  className="px-2 py-0.5 rounded bg-[#232325] border border-[rgba(237,237,237,0.08)] text-[11px] text-[#ededed]"
                                >
                                  {sk}
                                </span>
                              ))}
                            {candidate.skills && candidate.skills.length > 3 && (
                              <span className="text-[11px] font-mono tabular-nums text-[#85858b] self-center px-1">
                                +{candidate.skills.length - 3}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedCandidate(candidate)}
                            className="btn-secondary h-8 px-3 text-[12px] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                            <span>Inspect</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="p-12 text-center text-[#85858b]">
                      No candidates match the current filters
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 bg-[#141415] border-t border-[rgba(237,237,237,0.08)] flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-[#a1a1a6]">
            <div className="font-mono tabular-nums">
              Showing {candidates.length > 0 ? (page - 1) * pageSize + 1 : 0} to{' '}
              {Math.min(page * pageSize, totalCount)} of {totalCount}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                className="btn-secondary h-8 px-2.5 text-[12px] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
                <span>Previous</span>
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                  let pNum = i + 1;
                  if (totalPages > 7 && page > 4) {
                    pNum = page - 3 + i;
                    if (pNum > totalPages) pNum = totalPages - (6 - i);
                  }
                  if (pNum <= 0) return null;
                  return (
                    <button
                      key={pNum}
                      type="button"
                      onClick={() => setPage(pNum)}
                      className={`w-8 h-8 rounded-lg text-[12px] font-mono tabular-nums transition-colors duration-150 cursor-pointer ${
                        page === pNum
                          ? 'bg-[#232325] border border-[rgba(237,237,237,0.16)] text-[#ededed] font-medium'
                          : 'text-[#85858b] hover:text-[#ededed] hover:bg-[#19191b]'
                      }`}
                    >
                      {pNum}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                className="btn-secondary h-8 px-2.5 text-[12px] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      </main>

      {selectedCandidate && (
        <CandidateModal
          candidate={selectedCandidate}
          onClose={() => setSelectedCandidate(null)}
        />
      )}

      <FloatingDock />
    </div>
  );
}
