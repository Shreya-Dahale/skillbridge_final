import type { Session } from '@supabase/supabase-js';

export type UserRole = 'candidate' | 'employer';

export interface User {
  id: string;
  email: string;
  role?: UserRole;
  full_name?: string;
  avatar_url?: string | null;
  user_metadata?: {
    full_name?: string;
    role?: UserRole;
    company_name?: string;
    avatar_url?: string;
    [key: string]: unknown;
  };
  created_at?: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  phone: string | null;
  location: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

export type AvailabilityStatus =
  | 'immediate'
  | '2_weeks'
  | '1_month'
  | '3_months'
  | 'not_looking';

export type RemotePreference = 'remote' | 'hybrid' | 'onsite' | 'flexible';

export interface CandidateProfile {
  id: string;
  user_id: string;
  headline: string | null;
  years_experience: number;
  education: string | null;
  resume_url: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  availability: AvailabilityStatus | null;
  desired_salary_min: number | null;
  desired_salary_max: number | null;
  desired_role: string | null;
  willing_to_relocate: boolean;
  remote_preference: RemotePreference | null;
  career_break_reason: string | null;
  career_break_duration: string | null;
  returning_confidence: number | null;
  created_at: string;
  updated_at: string;
  profile?: Profile;
}

export type CompanySize =
  | '1-10'
  | '11-50'
  | '51-200'
  | '201-500'
  | '501-1000'
  | '1000+';

export interface EmployerProfile {
  id: string;
  user_id: string;
  company_name: string;
  company_size: CompanySize | null;
  industry: string | null;
  company_website: string | null;
  company_logo_url: string | null;
  company_description: string | null;
  headquarters_location: string | null;
  founded_year: number | null;
  tech_stack: string | null;
  benefits: string | null;
  culture_description: string | null;
  returnship_program: boolean;
  returnship_description: string | null;
  created_at: string;
  updated_at: string;
  profile?: Profile;
}

export interface CareerHistory {
  id: string;
  user_id: string;
  company_name: string;
  job_title: string;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  description: string | null;
  achievements: string | null;
  created_at: string;
}

export type CareerBreakReason =
  | 'parenting'
  | 'caregiving'
  | 'health'
  | 'education'
  | 'travel'
  | 'personal'
  | 'layoff'
  | 'other';

export interface CareerBreak {
  id: string;
  user_id: string;
  reason: CareerBreakReason;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  description: string | null;
  skills_maintained: string | null;
  activities_during: string | null;
  created_at: string;
}

export type SkillCategory =
  | 'technical'
  | 'soft'
  | 'industry'
  | 'tool'
  | 'language'
  | 'certification';

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory | null;
  created_at: string;
}

export type ProficiencyLevel =
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'expert';

export interface UserSkill {
  id: string;
  user_id: string;
  skill_id: string;
  proficiency_level: ProficiencyLevel | null;
  years_experience: number;
  is_verified: boolean;
  skill?: Skill;
}

export type JobType =
  | 'full_time'
  | 'part_time'
  | 'contract'
  | 'internship'
  | 'returnship';

export type ExperienceLevel =
  | 'entry'
  | 'mid'
  | 'senior'
  | 'lead'
  | 'executive';

export interface Job {
  id: string;
  employer_id: string;
  title: string;
  description: string;
  requirements: string | null;
  responsibilities: string | null;
  job_type: JobType | null;
  experience_level: ExperienceLevel | null;
  location: string | null;
  is_remote: boolean;
  salary_min: number | null;
  salary_max: number | null;
  currency: string;
  benefits: string | null;
  application_deadline: string | null;
  is_active: boolean;
  career_break_friendly: boolean;
  returner_support: string | null;
  views_count: number;
  applications_count: number;
  created_at: string;
  updated_at: string;
  employer?: EmployerProfile;
  skills?: JobSkill[];
}

export interface JobSkill {
  id: string;
  job_id: string;
  skill_id: string;
  is_required: boolean;
  skill?: Skill;
}

export type AssessmentDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface Assessment {
  id: string;
  title: string;
  description: string | null;
  skill_id: string | null;
  difficulty: AssessmentDifficulty | null;
  time_limit_minutes: number | null;
  passing_score: number;
  questions: unknown;
  created_by: string | null;
  is_active: boolean;
  created_at: string;
  skill?: Skill;
}

export interface Submission {
  id: string;
  assessment_id: string;
  user_id: string;
  answers: unknown;
  score: number | null;
  passed: boolean | null;
  time_taken_minutes: number | null;
  feedback: string | null;
  submitted_at: string;
  assessment?: Assessment;
}

export type ProjectStatus = 'in_progress' | 'completed' | 'archived';

export interface Project {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  project_url: string | null;
  repository_url: string | null;
  image_url: string | null;
  technologies: string[] | null;
  status: ProjectStatus | null;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
}

export type EvidenceType =
  | 'certificate'
  | 'publication'
  | 'award'
  | 'recommendation'
  | 'portfolio'
  | 'volunteer'
  | 'course'
  | 'other';

export interface Evidence {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  evidence_type: EvidenceType | null;
  file_url: string | null;
  external_url: string | null;
  issued_by: string | null;
  issued_date: string | null;
  created_at: string;
}

export interface SharedProfile {
  id: string;
  user_id: string;
  share_token: string;
  shared_with_email: string | null;
  shared_with_employer_id: string | null;
  includes_career_history: boolean;
  includes_skills: boolean;
  includes_projects: boolean;
  includes_assessments: boolean;
  includes_evidence: boolean;
  expires_at: string | null;
  is_active: boolean;
  views_count: number;
  created_at: string;
}

export interface Mentor {
  id: string;
  user_id: string;
  expertise_areas: string[] | null;
  max_mentees: number;
  current_mentees: number;
  availability: string | null;
  mentor_bio: string | null;
  is_active: boolean;
  created_at: string;
  profile?: Profile;
}

export type FeedbackType =
  | 'mentor_review'
  | 'employer_review'
  | 'skill_endorsement'
  | 'general';

export interface Feedback {
  id: string;
  from_user_id: string | null;
  to_user_id: string;
  feedback_type: FeedbackType | null;
  rating: number | null;
  comment: string | null;
  is_public: boolean;
  created_at: string;
}

export type NotificationType =
  | 'job_match'
  | 'application_update'
  | 'assessment_result'
  | 'mentor_request'
  | 'profile_view'
  | 'feedback'
  | 'system';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType | null;
  related_id: string | null;
  related_type: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AuthState {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  loading: boolean;
  role: UserRole | null;
}
