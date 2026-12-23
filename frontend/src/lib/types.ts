export interface ParameterScoreItem {
  code: string;
  name: string;
  weight: number;
  score: number;
  evidence?: string[];
  advice?: string;
}

export interface ProjectSuggestionItem {
  title: string;
  difficulty: string;
  why_recommended: string;
  skills_gained?: string[];
  deliverable: string;
}

export interface CandidateEvaluation {
  domain?: string;
  is_student?: boolean;
  department?: string;
  qualification_level?: string;
  overall_score?: number;
  grade?: string;
  parameter_scores?: ParameterScoreItem[];
  overall_advice?: string[];
  strengths?: string[];
  project_suggestions?: ProjectSuggestionItem[];
}

export interface CandidateRecord {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  experience_years?: number;
  education?: string;
  domain?: string;
  role_title?: string;
  technology_title?: string;
  file_name?: string;
  skills?: string[];
  soft_skills?: string[];
  certifications?: string[];
  projects?: string[];
  internships?: string[];
  achievements?: string[];
  evaluation?: CandidateEvaluation;
  raw_text?: string;
  resume_file?: string;
}

export interface UploadHistoryItem {
  id: string;
  session_id?: string;
  report_name: string;
  resume_count: number;
  created_at: string;
  job_description?: string;
}

export interface DownloadHistoryItem {
  id: string;
  report_name: string;
  excel_file?: string;
  download_date?: string;
  downloaded_at?: string;
  created_at?: string;
}

export interface DashboardTrendPoint {
  label?: string;
  date?: string;
  week?: string;
  count: number;
  avg_score?: number;
}

export interface DashboardStats {
  total_resumes?: number;
  total_reports?: number;
  total_downloads?: number;
  ai_processing_status?: string;
  total_batches?: number;
  average_score?: number;
  top_skills?: { name: string; count: number }[];
  experience_distribution?: Record<string, number>;
  exp_by_folder?: Record<string, Record<string, number>>;
  date_wise_trends?: DashboardTrendPoint[];
  week_wise_trends?: DashboardTrendPoint[];
  recent_uploads?: UploadHistoryItem[];
}

export interface RecruiterSummary {
  id: string;
  name: string;
  email: string;
  company?: string;
  is_admin: boolean;
  upload_sessions: number;
  total_candidates: number;
}

export interface AuditLogItem {
  id: string;
  action: string;
  ip_address: string;
  timestamp: string;
}
