'use client';

import React, { useState } from 'react';
import { X, Mail, Phone, MapPin, Briefcase, FileText } from 'lucide-react';

interface CandidateModalProps {
  candidate: any;
  onClose: () => void;
}

export default function CandidateModal({ candidate, onClose }: CandidateModalProps) {
  const [activeTab, setActiveTab] = useState<'parsed' | 'text'>('parsed');

  if (!candidate) return null;

  const candidateName = candidate.name || 'Candidate';
  const email = candidate.email || 'Not provided';
  const phone = candidate.phone || 'Not provided';
  const location = candidate.location || 'Not provided';
  const experienceYears = candidate.experience_years ?? 0;
  const skills: string[] = Array.isArray(candidate.skills) ? candidate.skills : [];

  const getTechnologyTitle = (cand: any) => {
    if (cand.technology_title && cand.technology_title !== 'Software Engineer') {
      return cand.technology_title;
    }
    const skillsLower = (cand.skills || []).map((s: string) => String(s).toLowerCase());
    const hasJava = skillsLower.some((s: string) => s.includes('java'));
    const hasGo = skillsLower.some((s: string) => s === 'go' || s === 'golang');
    const hasPython = skillsLower.some((s: string) => s.includes('python'));
    const hasNet = skillsLower.some((s: string) => s === '.net' || s === 'c#');
    const hasCloud = skillsLower.some((s: string) => ['aws', 'azure', 'gcp', 'docker', 'kubernetes'].includes(s));
    const hasData = skillsLower.some((s: string) => ['spark', 'snowflake', 'hadoop', 'kafka'].includes(s));

    if (hasJava && hasCloud) return 'Senior Java / Cloud Developer';
    if (hasJava) return 'Senior Java Developer';
    if (hasGo) return 'Senior Golang Developer';
    if (hasNet && hasCloud) return 'Senior .NET / Cloud Developer';
    if (hasNet) return 'Senior .NET Developer';
    if (hasPython) return 'Python Developer';
    if (hasData) return 'Data Engineer';
    if (hasCloud) return 'Cloud / DevOps Engineer';
    return cand.technology_title || 'Software Engineer';
  };

  const techTitle = getTechnologyTitle(candidate);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Candidate dossier for ${candidateName}`}
    >
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-white border border-[rgba(23,23,23,0.12)] rounded-2xl overflow-hidden flex flex-col text-[#171717] shadow-[0_16px_48px_rgba(0,0,0,0.12)] animate-pop-in">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-[rgba(23,23,23,0.08)] bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#f4f4f5] border border-[rgba(23,23,23,0.08)] flex items-center justify-center font-medium text-[#171717] text-base shrink-0">
              {candidateName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="text-[18px] font-medium text-[#171717] truncate">{candidateName}</h2>
              <p className="text-[12px] text-[#737373] truncate font-mono">{candidate.file_name}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex p-1 rounded-lg bg-[#f4f4f5] border border-[rgba(23,23,23,0.08)] text-[13px]">
              <button
                type="button"
                onClick={() => setActiveTab('parsed')}
                className={`px-3 py-1 rounded-md transition-colors duration-150 cursor-pointer ${
                  activeTab === 'parsed'
                    ? 'bg-white text-[#171717] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'text-[#525252] hover:text-[#171717]'
                }`}
              >
                Parsed fields
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('text')}
                className={`px-3 py-1 rounded-md transition-colors duration-150 flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'text'
                    ? 'bg-white text-[#171717] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'text-[#525252] hover:text-[#171717]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Source text</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 rounded-lg bg-white border border-[rgba(23,23,23,0.1)] text-[#737373] hover:text-[#171717] hover:bg-[#f4f4f5] transition-colors duration-150 cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#fafafa]">
          {activeTab === 'parsed' ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] space-y-3">
                  <h3 className="text-[13px] font-medium text-[#525252]">Contact details</h3>
                  <div className="space-y-2.5 text-[13px] text-[#171717]">
                    <div className="flex items-center gap-2.5">
                      <Mail className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                      <span className="truncate">{email}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Phone className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                      <span className="font-mono tabular-nums">{phone}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <MapPin className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                      <span>{location}</span>
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] space-y-3">
                  <h3 className="text-[13px] font-medium text-[#525252]">Role and experience</h3>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2.5">
                      <Briefcase className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                      <span className="text-[14px] font-medium text-[#1d4ed8]">{techTitle}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[rgba(23,23,23,0.08)] text-[13px]">
                      <div>
                        <span className="block text-[12px] text-[#737373]">Experience</span>
                        <span className="font-mono tabular-nums text-[#171717] font-medium">
                          {experienceYears} yrs
                        </span>
                      </div>
                      <div>
                        <span className="block text-[12px] text-[#737373]">Extracted skills</span>
                        <span className="font-mono tabular-nums text-[#171717] font-medium">
                          {skills.length}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-medium text-[#525252]">Technical skills</h3>
                  <span className="text-[12px] font-mono tabular-nums text-[#737373]">
                    {skills.length} extracted
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {skills.length > 0 ? (
                    skills.map((sk, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-md bg-[#f4f4f5] border border-[rgba(23,23,23,0.08)] text-[12px] text-[#171717]"
                      >
                        {sk}
                      </span>
                    ))
                  ) : (
                    <span className="text-[13px] text-[#737373]">No technical skills extracted</span>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] font-mono text-[12px] text-[#525252] whitespace-pre-wrap leading-relaxed max-h-[60vh] overflow-y-auto">
              {candidate.raw_text || 'No extracted text available for this resume.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
