'use client';

import React, { useState } from 'react';
import {
  X,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  FileText,
  GraduationCap,
  BarChart3,
  Lightbulb,
  CheckCircle2,
  Award,
  FolderGit2,
} from 'lucide-react';

interface CandidateModalProps {
  candidate: any;
  onClose: () => void;
}

export default function CandidateModal({ candidate, onClose }: CandidateModalProps) {
  const [activeTab, setActiveTab] = useState<'scorecard' | 'projects' | 'parsed' | 'text'>('scorecard');

  if (!candidate) return null;

  const candidateName = candidate.name || 'Candidate';
  const email = candidate.email || 'Not provided';
  const phone = candidate.phone || 'Not provided';
  const location = candidate.location || 'Not provided';
  const experienceYears = candidate.experience_years ?? 0;
  const skills: string[] = Array.isArray(candidate.skills) ? candidate.skills : [];
  const softSkills: string[] = Array.isArray(candidate.soft_skills) ? candidate.soft_skills : [];
  const certifications: string[] = Array.isArray(candidate.certifications) ? candidate.certifications : [];
  const projects: string[] = Array.isArray(candidate.projects) ? candidate.projects : [];
  const internships: string[] = Array.isArray(candidate.internships) ? candidate.internships : [];
  const achievements: string[] = Array.isArray(candidate.achievements) ? candidate.achievements : [];

  const domain = candidate.domain || candidate.evaluation?.domain || 'General';
  const roleTitle = candidate.role_title || candidate.technology_title || 'Candidate';
  const evaluation = candidate.evaluation || {};
  const isStudent = Boolean(evaluation.is_student);
  const department = (evaluation.department || '').trim();
  const cleanEduDisplay = (candidate.education || '').replace(/[\uFFFD\uE000-\uF8FF]/g, ' ').replace(/\s{2,}/g, ' ').trim();
  const academicLabel = isStudent
    ? `${department || domain} Department`
    : department || cleanEduDisplay || 'Qualification not specified';
  const overallScore = evaluation.overall_score ?? 0;
  const atsScore = candidate.match?.ats_score ?? candidate.ats_score ?? 0;
  const grade =
    evaluation.grade ||
    (overallScore >= 80 ? 'Strong' : overallScore >= 60 ? 'Developing' : 'Needs Improvement');
  const parameterScores: any[] = evaluation.parameter_scores || [];
  const overallAdvice: string[] = evaluation.overall_advice || [];
  const strengths: string[] = evaluation.strengths || [];
  const projectSuggestions: any[] = evaluation.project_suggestions || [];

  const getScoreBadgeClass = (score: number) => {
    if (score >= 80) return 'bg-[#ecfdf5] text-[#15803d] border-[#bbf7d0]';
    if (score >= 60) return 'bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]';
    if (score >= 40) return 'bg-[#fffbeb] text-[#b45309] border-[#fde68a]';
    return 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]';
  };

  const getBarClass = (score: number) => {
    if (score >= 80) return 'bg-[#16a34a]';
    if (score >= 60) return 'bg-[#2563eb]';
    if (score >= 40) return 'bg-[#d97706]';
    return 'bg-[#dc2626]';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Candidate dossier for ${candidateName}`}
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white border border-[rgba(23,23,23,0.12)] rounded-2xl overflow-hidden flex flex-col text-[#171717] shadow-[0_16px_48px_rgba(0,0,0,0.12)] animate-pop-in">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-[rgba(23,23,23,0.08)] bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#f4f4f5] border border-[rgba(23,23,23,0.08)] flex items-center justify-center font-medium text-[#171717] text-base shrink-0">
              {candidateName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[18px] font-medium text-[#171717] truncate">{candidateName}</h2>
                <span className="px-2 py-0.5 rounded-md bg-[#f4f4f5] border border-[rgba(23,23,23,0.08)] text-[11px] font-medium text-[#525252]">
                  {domain}
                </span>
                <span className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-medium ${getScoreBadgeClass(atsScore)}`}>
                  ATS: {atsScore}%
                </span>
                <span className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-medium ${getScoreBadgeClass(overallScore)}`}>
                  Overall: {overallScore}% · {grade}
                </span>
              </div>
              <p className="text-[12px] text-[#737373] truncate">
                {roleTitle} · {academicLabel} ·{' '}
                <span className="font-mono">{candidate.file_name}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex flex-wrap p-1 rounded-lg bg-[#f4f4f5] border border-[rgba(23,23,23,0.08)] text-[12px]">
              <button
                type="button"
                onClick={() => setActiveTab('scorecard')}
                className={`px-2.5 py-1 rounded-md transition-colors duration-150 flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'scorecard'
                    ? 'bg-white text-[#171717] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'text-[#525252] hover:text-[#171717]'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Score & advice</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('projects')}
                className={`px-2.5 py-1 rounded-md transition-colors duration-150 flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'projects'
                    ? 'bg-white text-[#171717] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'text-[#525252] hover:text-[#171717]'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Project ideas ({projectSuggestions.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('parsed')}
                className={`px-2.5 py-1 rounded-md transition-colors duration-150 cursor-pointer ${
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
                className={`px-2.5 py-1 rounded-md transition-colors duration-150 flex items-center gap-1.5 cursor-pointer ${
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
          {activeTab === 'scorecard' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-lg bg-[#fafafa] border border-[rgba(23,23,23,0.08)]">
                        <h3 className="text-[11px] font-medium text-[#737373]">ATS score</h3>
                        <span className="text-[24px] font-mono font-medium text-[#1d4ed8] tabular-nums block mt-1">
                          {atsScore}%
                        </span>
                      </div>
                      <div className="p-3 rounded-lg bg-[#fafafa] border border-[rgba(23,23,23,0.08)]">
                        <h3 className="text-[11px] font-medium text-[#737373]">Overall score</h3>
                        <span className="text-[24px] font-mono font-medium text-[#171717] tabular-nums block mt-1">
                          {overallScore}%
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded-md border text-[11px] font-medium ${getScoreBadgeClass(overallScore)}`}>
                        {grade}
                      </span>
                      <span className="text-[11px] text-[#737373]">
                        {isStudent ? `Dept: ${department || domain}` : `Qual: ${evaluation.qualification_level || cleanEduDisplay || 'General'}`}
                      </span>
                    </div>
                  </div>

                  {strengths.length > 0 && (
                    <div className="pt-3 border-t border-[rgba(23,23,23,0.08)] space-y-1.5">
                      <span className="block text-[11px] font-medium text-[#525252]">Key strengths</span>
                      {strengths.map((st, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 text-[12px] text-[#171717]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#16a34a] shrink-0" strokeWidth={1.5} />
                          <span>{st}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="md:col-span-2 p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] space-y-3">
                  <h3 className="text-[13px] font-medium text-[#171717]">Personalized advice & improvement plan</h3>
                  <div className="space-y-2">
                    {overallAdvice.length > 0 ? (
                      overallAdvice.map((adv, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-lg bg-[#fafafa] border border-[rgba(23,23,23,0.08)] text-[12px] text-[#171717] leading-relaxed"
                        >
                          {adv}
                        </div>
                      ))
                    ) : (
                      <p className="text-[13px] text-[#737373]">Balanced profile across all parameters.</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-medium text-[#171717]">Parameter breakdown (02 – 08)</h3>
                  <span className="text-[12px] text-[#737373]">Weighted multi-field rubric</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {parameterScores.map((param) => (
                    <div
                      key={param.code}
                      className="p-4 rounded-xl bg-[#fafafa] border border-[rgba(23,23,23,0.08)] space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[11px] font-mono text-[#737373] mr-1.5">{param.code}</span>
                          <span className="text-[13px] font-medium text-[#171717]">{param.name}</span>
                          <span className="text-[11px] text-[#737373] ml-1.5">({param.weight}%)</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-medium ${getScoreBadgeClass(param.score)}`}>
                          {param.score}%
                        </span>
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-[#e4e4e7] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${getBarClass(param.score)}`}
                          style={{ width: `${Math.min(100, Math.max(4, param.score))}%` }}
                        />
                      </div>

                      {param.evidence && param.evidence.length > 0 && (
                        <p className="text-[11px] text-[#525252] truncate">
                          <span className="text-[#737373]">Detected:</span> {param.evidence.join(', ')}
                        </p>
                      )}

                      {param.score < 100 && param.advice && (
                        <p className="text-[12px] text-[#525252] leading-relaxed bg-white p-2.5 rounded-lg border border-[rgba(23,23,23,0.06)]">
                          <span className="font-medium text-[#171717]">Advice: </span>
                          {param.advice}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'projects' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-white border border-[rgba(23,23,23,0.08)]">
                <h3 className="text-[14px] font-medium text-[#171717] flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-[#2563eb]" strokeWidth={1.5} />
                  <span>
                    {isStudent
                      ? `Recommended projects for ${department || domain} department`
                      : `Recommended projects for ${department || cleanEduDisplay || domain}`}
                  </span>
                </h3>
                <p className="text-[12px] text-[#525252] mt-1">
                  {isStudent
                    ? `Tailored project suggestions aligned with your department (${department || domain}), field (${domain}), and skill/project gaps.`
                    : `Tailored project suggestions aligned with the candidate's qualification, field (${domain}), and skill/project gaps.`}
                </p>
              </div>

              <div className="space-y-3">
                {projectSuggestions.length > 0 ? (
                  projectSuggestions.map((proj, idx) => (
                    <div
                      key={idx}
                      className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="w-6 h-6 rounded-md bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] font-mono text-[12px] flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <h4 className="text-[15px] font-medium text-[#171717]">{proj.title}</h4>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-[#f4f4f5] border border-[rgba(23,23,23,0.08)] text-[11px] font-medium text-[#525252]">
                          {proj.difficulty}
                        </span>
                      </div>

                      <p className="text-[13px] text-[#525252] leading-relaxed">{proj.why_recommended}</p>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-[#737373] mr-1">Skills gained:</span>
                        {(proj.skills_gained || []).map((sk: string, sIdx: number) => (
                          <span
                            key={sIdx}
                            className="px-2 py-0.5 rounded-md bg-[#f4f4f5] border border-[rgba(23,23,23,0.08)] text-[11px] text-[#171717]"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>

                      <div className="p-3 rounded-lg bg-[#ecfdf5] border border-[#bbf7d0] text-[12px] text-[#166534]">
                        <span className="font-medium">Resume deliverable: </span>
                        {proj.deliverable}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-[13px] text-[#737373]">No project recommendations available.</p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'parsed' && (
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
                  <h3 className="text-[13px] font-medium text-[#525252]">
                    {isStudent ? 'Role, field and department' : 'Role, field and qualification'}
                  </h3>
                  <div className="space-y-2.5 text-[13px]">
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                      <span className="font-medium text-[#1d4ed8]">{roleTitle}</span>
                      <span className="text-[11px] text-[#737373]">({domain})</span>
                    </div>
                    <div className="flex items-start gap-2 text-[#525252]">
                      <GraduationCap className="w-4 h-4 text-[#737373] shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        {isStudent
                          ? `Department: ${department || domain}`
                          : cleanEduDisplay || 'Qualification not specified'}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-[rgba(23,23,23,0.08)] flex justify-between text-[12px]">
                      <span className="text-[#737373]">Experience</span>
                      <span className="font-mono tabular-nums text-[#171717] font-medium">{experienceYears} yrs</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[13px] font-medium text-[#525252]">02 · Technical / domain skills</h3>
                    <span className="text-[12px] font-mono tabular-nums text-[#737373]">{skills.length}</span>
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
                      <span className="text-[13px] text-[#737373]">None extracted</span>
                    )}
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[13px] font-medium text-[#525252]">08 · Soft skills</h3>
                    <span className="text-[12px] font-mono tabular-nums text-[#737373]">{softSkills.length}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {softSkills.length > 0 ? (
                      softSkills.map((sk, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-md bg-[#eff6ff] border border-[#bfdbfe] text-[12px] text-[#1d4ed8]"
                        >
                          {sk}
                        </span>
                      ))
                    ) : (
                      <span className="text-[13px] text-[#737373]">None explicitly listed</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] space-y-2.5">
                  <h3 className="text-[13px] font-medium text-[#525252] flex items-center gap-1.5">
                    <FolderGit2 className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
                    <span>04 · Projects & 05 · Internships</span>
                  </h3>
                  <div className="space-y-2 text-[12px] text-[#525252]">
                    {projects.length > 0 && (
                      <ul className="list-disc pl-4 space-y-1">
                        {projects.map((p, i) => <li key={i}>{p}</li>)}
                      </ul>
                    )}
                    {internships.length > 0 && (
                      <ul className="list-disc pl-4 space-y-1">
                        {internships.map((it, i) => <li key={i}>{it}</li>)}
                      </ul>
                    )}
                    {projects.length === 0 && internships.length === 0 && (
                      <p className="text-[#737373]">No projects or internships extracted.</p>
                    )}
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] space-y-2.5">
                  <h3 className="text-[13px] font-medium text-[#525252] flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
                    <span>06 · Certifications & 07 · Achievements</span>
                  </h3>
                  <div className="space-y-2 text-[12px] text-[#525252]">
                    {certifications.length > 0 && (
                      <ul className="list-disc pl-4 space-y-1">
                        {certifications.map((c, i) => <li key={i}>{c}</li>)}
                      </ul>
                    )}
                    {achievements.length > 0 && (
                      <ul className="list-disc pl-4 space-y-1">
                        {achievements.map((a, i) => <li key={i}>{a}</li>)}
                      </ul>
                    )}
                    {certifications.length === 0 && achievements.length === 0 && (
                      <p className="text-[#737373]">No certifications or achievements extracted.</p>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'text' && (
            <div className="p-5 rounded-xl bg-white border border-[rgba(23,23,23,0.08)] font-mono text-[12px] text-[#525252] whitespace-pre-wrap leading-relaxed max-h-[60vh] overflow-y-auto">
              {candidate.raw_text || 'No extracted text available for this resume.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
