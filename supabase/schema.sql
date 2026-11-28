-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ═══ PROFILES (extends Supabase auth.users) ═══
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text unique not null,
  full_name text not null,
  role text not null check (role in ('candidate', 'employer')),
  avatar_url text,
  phone text,
  location text,
  bio text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ═══ CANDIDATE PROFILES ═══
create table public.candidate_profiles (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade unique not null,
  headline text,
  years_experience integer default 0,
  education text,
  resume_url text,
  linkedin_url text,
  portfolio_url text,
  availability text check (availability in ('immediate', '2_weeks', '1_month', '3_months', 'not_looking')),
  desired_salary_min integer,
  desired_salary_max integer,
  desired_role text,
  willing_to_relocate boolean default false,
  remote_preference text check (remote_preference in ('remote', 'hybrid', 'onsite', 'flexible')),
  career_break_reason text,
  career_break_duration text,
  returning_confidence integer check (returning_confidence between 1 and 10),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ═══ EMPLOYER PROFILES ═══
create table public.employer_profiles (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade unique not null,
  company_name text not null,
  company_size text check (company_size in ('1-10', '11-50', '51-200', '201-500', '501-1000', '1000+')),
  industry text,
  company_website text,
  company_logo_url text,
  company_description text,
  headquarters_location text,
  founded_year integer,
  tech_stack text,
  benefits text,
  culture_description text,
  returnship_program boolean default false,
  returnship_description text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ═══ CAREER HISTORY ═══
create table public.career_history (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  company_name text not null,
  job_title text not null,
  start_date date not null,
  end_date date,
  is_current boolean default false,
  description text,
  achievements text,
  created_at timestamptz default now()
);

-- ═══ CAREER BREAKS ═══
create table public.career_breaks (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  reason text not null check (reason in ('parenting', 'caregiving', 'health', 'education', 'travel', 'personal', 'layoff', 'other')),
  start_date date not null,
  end_date date,
  is_current boolean default false,
  description text,
  skills_maintained text,
  activities_during text,
  created_at timestamptz default now()
);

-- ═══ SKILLS ═══
create table public.skills (
  id uuid default uuid_generate_v4() primary key,
  name text unique not null,
  category text check (category in ('technical', 'soft', 'industry', 'tool', 'language', 'certification')),
  created_at timestamptz default now()
);

-- ═══ USER SKILLS (junction) ═══
create table public.user_skills (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  skill_id uuid references public.skills(id) on delete cascade not null,
  proficiency_level text check (proficiency_level in ('beginner', 'intermediate', 'advanced', 'expert')),
  years_experience integer default 0,
  is_verified boolean default false,
  unique(user_id, skill_id)
);

-- ═══ JOBS ═══
create table public.jobs (
  id uuid default uuid_generate_v4() primary key,
  employer_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  description text not null,
  requirements text,
  responsibilities text,
  job_type text check (job_type in ('full_time', 'part_time', 'contract', 'internship', 'returnship')),
  experience_level text check (experience_level in ('entry', 'mid', 'senior', 'lead', 'executive')),
  location text,
  is_remote boolean default false,
  salary_min integer,
  salary_max integer,
  currency text default 'USD',
  benefits text,
  application_deadline date,
  is_active boolean default true,
  career_break_friendly boolean default false,
  returner_support text,
  views_count integer default 0,
  applications_count integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ═══ JOB SKILLS (junction) ═══
create table public.job_skills (
  id uuid default uuid_generate_v4() primary key,
  job_id uuid references public.jobs(id) on delete cascade not null,
  skill_id uuid references public.skills(id) on delete cascade not null,
  is_required boolean default true,
  unique(job_id, skill_id)
);

-- ═══ ASSESSMENTS ═══
create table public.assessments (
  id uuid default uuid_generate_v4() primary key,
  title text not null,
  description text,
  skill_id uuid references public.skills(id) on delete set null,
  difficulty text check (difficulty in ('beginner', 'intermediate', 'advanced')),
  time_limit_minutes integer,
  passing_score integer default 70,
  questions jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- ═══ SUBMISSIONS ═══
create table public.submissions (
  id uuid default uuid_generate_v4() primary key,
  assessment_id uuid references public.assessments(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  answers jsonb,
  score integer,
  passed boolean,
  time_taken_minutes integer,
  feedback text,
  submitted_at timestamptz default now()
);

-- ═══ PROJECTS ═══
create table public.projects (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  description text,
  project_url text,
  repository_url text,
  image_url text,
  technologies text[],
  status text check (status in ('in_progress', 'completed', 'archived')),
  start_date date,
  end_date date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ═══ EVIDENCE ═══
create table public.evidence (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  description text,
  evidence_type text check (evidence_type in ('certificate', 'publication', 'award', 'recommendation', 'portfolio', 'volunteer', 'course', 'other')),
  file_url text,
  external_url text,
  issued_by text,
  issued_date date,
  created_at timestamptz default now()
);

-- ═══ SHARED PROFILES ═══
create table public.shared_profiles (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  share_token text unique not null default encode(gen_random_bytes(32), 'hex'),
  shared_with_email text,
  shared_with_employer_id uuid references public.profiles(id) on delete set null,
  includes_career_history boolean default true,
  includes_skills boolean default true,
  includes_projects boolean default true,
  includes_assessments boolean default true,
  includes_evidence boolean default true,
  expires_at timestamptz,
  is_active boolean default true,
  views_count integer default 0,
  created_at timestamptz default now()
);

-- ═══ MENTORS ═══
create table public.mentors (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade unique not null,
  expertise_areas text[],
  max_mentees integer default 5,
  current_mentees integer default 0,
  availability text,
  mentor_bio text,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- ═══ MENTOR RELATIONSHIPS ═══
create table public.mentor_relationships (
  id uuid default uuid_generate_v4() primary key,
  mentor_id uuid references public.mentors(id) on delete cascade not null,
  mentee_id uuid references public.profiles(id) on delete cascade not null,
  status text check (status in ('pending', 'active', 'completed', 'cancelled')),
  started_at timestamptz default now(),
  ended_at timestamptz,
  unique(mentor_id, mentee_id)
);

-- ═══ FEEDBACK ═══
create table public.feedback (
  id uuid default uuid_generate_v4() primary key,
  from_user_id uuid references public.profiles(id) on delete set null,
  to_user_id uuid references public.profiles(id) on delete cascade not null,
  feedback_type text check (feedback_type in ('mentor_review', 'employer_review', 'skill_endorsement', 'general')),
  rating integer check (rating between 1 and 5),
  comment text,
  is_public boolean default true,
  created_at timestamptz default now()
);

-- ═══ NOTIFICATIONS ═══
create table public.notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  message text not null,
  type text check (type in ('job_match', 'application_update', 'assessment_result', 'mentor_request', 'profile_view', 'feedback', 'system')),
  related_id uuid,
  related_type text,
  is_read boolean default false,
  created_at timestamptz default now()
);

-- ═══ INDEXES ═══
create index idx_profiles_role on public.profiles(role);
create index idx_profiles_email on public.profiles(email);
create index idx_candidate_profiles_user on public.candidate_profiles(user_id);
create index idx_employer_profiles_user on public.employer_profiles(user_id);
create index idx_career_history_user on public.career_history(user_id);
create index idx_career_breaks_user on public.career_breaks(user_id);
create index idx_user_skills_user on public.user_skills(user_id);
create index idx_user_skills_skill on public.user_skills(skill_id);
create index idx_jobs_employer on public.jobs(employer_id);
create index idx_jobs_active on public.jobs(is_active);
create index idx_job_skills_job on public.job_skills(job_id);
create index idx_submissions_user on public.submissions(user_id);
create index idx_submissions_assessment on public.submissions(assessment_id);
create index idx_projects_user on public.projects(user_id);
create index idx_evidence_user on public.evidence(user_id);
create index idx_shared_profiles_token on public.shared_profiles(share_token);
create index idx_shared_profiles_user on public.shared_profiles(user_id);
create index idx_notifications_user on public.notifications(user_id);
create index idx_notifications_unread on public.notifications(user_id, is_read) where is_read = false;
create index idx_feedback_to_user on public.feedback(to_user_id);

-- ═══ ROW LEVEL SECURITY ═══
alter table public.profiles enable row level security;
alter table public.candidate_profiles enable row level security;
alter table public.employer_profiles enable row level security;
alter table public.career_history enable row level security;
alter table public.career_breaks enable row level security;
alter table public.skills enable row level security;
alter table public.user_skills enable row level security;
alter table public.jobs enable row level security;
alter table public.job_skills enable row level security;
alter table public.assessments enable row level security;
alter table public.submissions enable row level security;
alter table public.projects enable row level security;
alter table public.evidence enable row level security;
alter table public.shared_profiles enable row level security;
alter table public.mentors enable row level security;
alter table public.mentor_relationships enable row level security;
alter table public.feedback enable row level security;
alter table public.notifications enable row level security;

-- RLS Policies
-- Profiles: users can read all, update own
create policy "Profiles are viewable by everyone" on public.profiles for select using (true);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);

-- Candidate profiles: viewable by all, editable by owner
create policy "Candidate profiles viewable by all" on public.candidate_profiles for select using (true);
create policy "Candidates can update own profile" on public.candidate_profiles for update using (auth.uid() = user_id);
create policy "Candidates can insert own profile" on public.candidate_profiles for insert with check (auth.uid() = user_id);

-- Employer profiles: viewable by all, editable by owner
create policy "Employer profiles viewable by all" on public.employer_profiles for select using (true);
create policy "Employers can update own profile" on public.employer_profiles for update using (auth.uid() = user_id);
create policy "Employers can insert own profile" on public.employer_profiles for insert with check (auth.uid() = user_id);

-- Career history: viewable by all, editable by owner
create policy "Career history viewable by all" on public.career_history for select using (true);
create policy "Users can manage own career history" on public.career_history for all using (auth.uid() = user_id);

-- Career breaks: viewable by all, editable by owner
create policy "Career breaks viewable by all" on public.career_breaks for select using (true);
create policy "Users can manage own career breaks" on public.career_breaks for all using (auth.uid() = user_id);

-- Skills: viewable by all
create policy "Skills viewable by all" on public.skills for select using (true);
create policy "Anyone can insert skills" on public.skills for insert with check (true);

-- User skills: viewable by all, editable by owner
create policy "User skills viewable by all" on public.user_skills for select using (true);
create policy "Users can manage own skills" on public.user_skills for all using (auth.uid() = user_id);

-- Jobs: viewable by all, editable by employer owner
create policy "Jobs viewable by all" on public.jobs for select using (true);
create policy "Employers can manage own jobs" on public.jobs for all using (auth.uid() = employer_id);

-- Job skills: viewable by all, editable by job owner
create policy "Job skills viewable by all" on public.job_skills for select using (true);
create policy "Job owners can manage job skills" on public.job_skills for all using (
  auth.uid() in (select employer_id from public.jobs where id = job_id)
);

-- Assessments: viewable by all
create policy "Assessments viewable by all" on public.assessments for select using (true);
create policy "Creators can manage assessments" on public.assessments for all using (auth.uid() = created_by);

-- Submissions: viewable by owner
create policy "Users can view own submissions" on public.submissions for select using (auth.uid() = user_id);
create policy "Users can create submissions" on public.submissions for insert with check (auth.uid() = user_id);

-- Projects: viewable by all, editable by owner
create policy "Projects viewable by all" on public.projects for select using (true);
create policy "Users can manage own projects" on public.projects for all using (auth.uid() = user_id);

-- Evidence: viewable by all, editable by owner
create policy "Evidence viewable by all" on public.evidence for select using (true);
create policy "Users can manage own evidence" on public.evidence for all using (auth.uid() = user_id);

-- Shared profiles: viewable by token or owner
create policy "Shared profiles viewable by owner" on public.shared_profiles for select using (auth.uid() = user_id);
create policy "Users can manage own shared profiles" on public.shared_profiles for all using (auth.uid() = user_id);

-- Mentors: viewable by all
create policy "Mentors viewable by all" on public.mentors for select using (true);
create policy "Users can manage own mentor profile" on public.mentors for all using (auth.uid() = user_id);

-- Mentor relationships
create policy "Mentor relationships viewable by participants" on public.mentor_relationships for select using (
  auth.uid() = mentee_id or auth.uid() in (select user_id from public.mentors where id = mentor_id)
);
create policy "Mentees can create relationships" on public.mentor_relationships for insert with check (auth.uid() = mentee_id);

-- Feedback: public feedback viewable by all
create policy "Public feedback viewable by all" on public.feedback for select using (is_public = true or auth.uid() = to_user_id or auth.uid() = from_user_id);
create policy "Users can create feedback" on public.feedback for insert with check (auth.uid() = from_user_id);

-- Notifications: viewable by owner
create policy "Users can view own notifications" on public.notifications for select using (auth.uid() = user_id);
create policy "Users can update own notifications" on public.notifications for update using (auth.uid() = user_id);
create policy "System can create notifications" on public.notifications for insert with check (true);

-- ═══ FUNCTIONS ═══
-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'candidate')
  );
  
  -- Create role-specific profile
  if coalesce(new.raw_user_meta_data->>'role', 'candidate') = 'candidate' then
    insert into public.candidate_profiles (user_id) values (new.id);
  elsif new.raw_user_meta_data->>'role' = 'employer' then
    insert into public.employer_profiles (user_id, company_name) 
    values (new.id, coalesce(new.raw_user_meta_data->>'company_name', 'My Company'));
  end if;
  
  return new;
end;
$$ language plpgsql security definer;

-- Trigger for new user
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Updated_at trigger function
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Apply updated_at triggers
create trigger set_updated_at before update on public.profiles
  for each row execute procedure public.handle_updated_at();
create trigger set_updated_at before update on public.candidate_profiles
  for each row execute procedure public.handle_updated_at();
create trigger set_updated_at before update on public.employer_profiles
  for each row execute procedure public.handle_updated_at();
create trigger set_updated_at before update on public.jobs
  for each row execute procedure public.handle_updated_at();
create trigger set_updated_at before update on public.projects
  for each row execute procedure public.handle_updated_at();

-- Seed some common skills
insert into public.skills (name, category) values
  ('JavaScript', 'technical'),
  ('TypeScript', 'technical'),
  ('React', 'technical'),
  ('Node.js', 'technical'),
  ('Python', 'technical'),
  ('Java', 'technical'),
  ('SQL', 'technical'),
  ('HTML/CSS', 'technical'),
  ('AWS', 'tool'),
  ('Docker', 'tool'),
  ('Git', 'tool'),
  ('Figma', 'tool'),
  ('Project Management', 'soft'),
  ('Communication', 'soft'),
  ('Leadership', 'soft'),
  ('Problem Solving', 'soft'),
  ('Team Collaboration', 'soft'),
  ('Data Analysis', 'technical'),
  ('Machine Learning', 'technical'),
  ('UI/UX Design', 'technical'),
  ('Agile/Scrum', 'soft'),
  ('Public Speaking', 'soft'),
  ('Marketing', 'industry'),
  ('Sales', 'industry'),
  ('Finance', 'industry'),
  ('Healthcare', 'industry'),
  ('Education', 'industry'),
  ('Excel', 'tool'),
  ('Tableau', 'tool'),
  ('Photoshop', 'tool')
on conflict (name) do nothing;

-- Employer Projects & Candidate Project Applications
create table if not exists public.employer_projects (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  required_skills text[] default '{}',
  duration_weeks integer,
  eligibility text,
  max_candidates integer,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.project_applications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.employer_projects(id) on delete cascade,
  candidate_id uuid references public.profiles(id) on delete cascade,
  interest_statement text,
  status text default 'pending',
  created_at timestamptz default now(),
  unique(project_id, candidate_id)
);