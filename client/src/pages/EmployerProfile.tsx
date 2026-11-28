import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  DollarSign,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Gift,
  Globe,
  HeartHandshake,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

// ─────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────

interface JobSkillItem {
  id?: string;
  name: string;
  category?: string;
  is_required: boolean;
}

interface JobItem {
  id: string;
  employer_id?: string;
  title: string;
  description: string;
  requirements?: string | null;
  responsibilities?: string | null;
  job_type: 'full_time' | 'part_time' | 'contract' | 'internship' | 'returnship';
  experience_level: 'entry' | 'mid' | 'senior' | 'lead' | 'executive';
  location?: string | null;
  is_remote: boolean;
  salary_min?: number | null;
  salary_max?: number | null;
  benefits?: string | null;
  career_break_friendly: boolean;
  returner_support?: string | null;
  is_active: boolean;
  views_count?: number;
  applications_count?: number;
  created_at?: string;
  skills?: JobSkillItem[];
}

interface EmployerProfileForm {
  company_name: string;
  company_size: string;
  industry: string;
  website: string;
  description: string;
  headquarters: string;
  founded_year: string;
  tech_stack: string;
  benefits: string;
  culture_description: string;
  returnship_program: boolean;
  returnship_description: string;
  logo_url: string;
}

const DEFAULT_PROFILE_FORM: EmployerProfileForm = {
  company_name: '',
  company_size: '51-200',
  industry: '',
  website: '',
  description: '',
  headquarters: '',
  founded_year: '',
  tech_stack: '',
  benefits: '',
  culture_description: '',
  returnship_program: false,
  returnship_description: '',
  logo_url: '',
};

interface JobFormData {
  id?: string;
  title: string;
  description: string;
  requirements: string;
  responsibilities: string;
  job_type: 'full_time' | 'part_time' | 'contract' | 'internship' | 'returnship';
  experience_level: 'entry' | 'mid' | 'senior' | 'lead' | 'executive';
  location: string;
  is_remote: boolean;
  salary_min: string;
  salary_max: string;
  benefits: string;
  career_break_friendly: boolean;
  returner_support: string;
  required_skills: string[];
  preferred_skills: string[];
}

const DEFAULT_JOB_FORM: JobFormData = {
  title: '',
  description: '',
  requirements: '',
  responsibilities: '',
  job_type: 'returnship',
  experience_level: 'mid',
  location: '',
  is_remote: true,
  salary_min: '',
  salary_max: '',
  benefits: '',
  career_break_friendly: true,
  returner_support: 'Dedicated onboarding ramp-up, returnship mentorship, and peer support network.',
  required_skills: ['React', 'TypeScript', 'Node.js'],
  preferred_skills: ['PostgreSQL', 'Tailwind CSS', 'Docker'],
};

const formatSalary = (min?: number | null, max?: number | null): string => {
  if (!min && !max) return 'Competitive';
  const fmt = (n: number) => `$${n.toLocaleString()}`;
  if (min && max) return `${fmt(min)} – ${fmt(max)}`;
  if (min) return `From ${fmt(min)}`;
  return `Up to ${fmt(max!)}`;
};

export const EmployerProfile: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  // Company Profile state
  const [form, setForm] = useState<EmployerProfileForm>(DEFAULT_PROFILE_FORM);
  const [savedForm, setSavedForm] = useState<EmployerProfileForm>(DEFAULT_PROFILE_FORM);
  const [isEditingCompany, setIsEditingCompany] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [savingCompany, setSavingCompany] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Jobs state
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loadingJobs, setLoadingJobs] = useState<boolean>(false);

  // Job Modal state
  const [showJobModal, setShowJobModal] = useState<boolean>(false);
  const [jobForm, setJobForm] = useState<JobFormData>(DEFAULT_JOB_FORM);
  const [isEditingJob, setIsEditingJob] = useState<boolean>(false);
  const [analyzingJob, setAnalyzingJob] = useState<boolean>(false);
  const [savingJob, setSavingJob] = useState<boolean>(false);

  // Skill input tags helper
  const [newReqSkill, setNewReqSkill] = useState<string>('');
  const [newPrefSkill, setNewPrefSkill] = useState<string>('');

  const companyDisplayName = savedForm.company_name || 'Your Company';
  const companyInitials = companyDisplayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  // ─────────────────────────────────────────────────────────────
  // 1. FETCH PROFILE & JOBS
  // ─────────────────────────────────────────────────────────────

  const fetchProfileAndJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profileRes, jobsRes] = await Promise.allSettled([
        api.get<{ profile?: any; employerProfile?: any }>('/employers/profile'),
        api.get<{ jobs?: JobItem[] }>('/employers/jobs'),
      ]);

      if (profileRes.status === 'fulfilled' && profileRes.value) {
        const ep = profileRes.value.employerProfile || {};
        const bp = profileRes.value.profile || {};

        const mapped: EmployerProfileForm = {
          company_name: ep.company_name || '',
          company_size: ep.company_size || '51-200',
          industry: ep.industry || '',
          website: ep.company_website || '',
          description: ep.company_description || '',
          headquarters: ep.headquarters_location || bp.location || '',
          founded_year: ep.founded_year ? String(ep.founded_year) : '',
          tech_stack: ep.tech_stack || '',
          benefits: ep.benefits || '',
          culture_description: ep.culture_description || '',
          returnship_program: Boolean(ep.returnship_program),
          returnship_description: ep.returnship_description || '',
          logo_url: ep.company_logo_url || bp.avatar_url || '',
        };
        setForm(mapped);
        setSavedForm(mapped);
      }

      if (jobsRes.status === 'fulfilled' && jobsRes.value?.jobs) {
        setJobs(jobsRes.value.jobs);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load company profile.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfileAndJobs();
  }, [fetchProfileAndJobs]);

  // Open Create Job modal if URL param action=new-job is set
  useEffect(() => {
    if (searchParams.get('action') === 'new-job') {
      handleOpenCreateJob();
    }
  }, [searchParams]);

  // ─────────────────────────────────────────────────────────────
  // 2. COMPANY PROFILE UPDATE
  // ─────────────────────────────────────────────────────────────

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company_name.trim()) {
      toast.error('Company name is required.');
      return;
    }

    setSavingCompany(true);
    try {
      const payload = {
        company_name: form.company_name.trim(),
        company_size: form.company_size,
        industry: form.industry.trim(),
        company_website: form.website.trim(),
        company_description: form.description.trim(),
        headquarters_location: form.headquarters.trim(),
        founded_year: form.founded_year ? Number(form.founded_year) : null,
        tech_stack: form.tech_stack.trim(),
        benefits: form.benefits.trim(),
        culture_description: form.culture_description.trim(),
        returnship_program: form.returnship_program,
        returnship_description: form.returnship_description.trim(),
      };

      await api.put('/employers/profile', payload);
      setSavedForm({ ...form });
      setIsEditingCompany(false);
      toast.success('Company profile updated successfully!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update company profile.';
      toast.error(msg);
    } finally {
      setSavingCompany(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // 3. JOB CREATION, EDITING, DELETION & GEMINI ANALYSIS
  // ─────────────────────────────────────────────────────────────

  const handleOpenCreateJob = () => {
    setJobForm(DEFAULT_JOB_FORM);
    setIsEditingJob(false);
    setShowJobModal(true);
  };

  const handleOpenEditJob = (job: JobItem) => {
    const reqSkills = (job.skills || []).filter((s) => s.is_required).map((s) => s.name);
    const prefSkills = (job.skills || []).filter((s) => !s.is_required).map((s) => s.name);

    setJobForm({
      id: job.id,
      title: job.title,
      description: job.description,
      requirements: job.requirements || '',
      responsibilities: job.responsibilities || '',
      job_type: job.job_type,
      experience_level: job.experience_level,
      location: job.location || '',
      is_remote: job.is_remote,
      salary_min: job.salary_min ? String(job.salary_min) : '',
      salary_max: job.salary_max ? String(job.salary_max) : '',
      benefits: job.benefits || '',
      career_break_friendly: job.career_break_friendly,
      returner_support: job.returner_support || '',
      required_skills: reqSkills,
      preferred_skills: prefSkills,
    });
    setIsEditingJob(true);
    setShowJobModal(true);
  };

  const handleAnalyzeJobWithAI = async () => {
    if (!jobForm.description.trim()) {
      toast.error('Please enter a job description to analyze with Gemini.');
      return;
    }

    setAnalyzingJob(true);
    try {
      const res = await api.post<{
        success: boolean;
        analysis: {
          title: string;
          description: string;
          responsibilities: string;
          requirements: string;
          job_type: 'full_time' | 'part_time' | 'contract' | 'internship' | 'returnship';
          experience_level: 'entry' | 'mid' | 'senior' | 'lead' | 'executive';
          location: string;
          is_remote: boolean;
          salary_min: number | null;
          salary_max: number | null;
          career_break_friendly: boolean;
          returner_support?: string;
          required_skills: Array<{ name: string; category?: string }>;
          preferred_skills: Array<{ name: string; category?: string }>;
        };
      }>('/employers/jobs/analyze', {
        title: jobForm.title,
        description: jobForm.description,
      });

      if (res.analysis) {
        const a = res.analysis;
        setJobForm((prev) => ({
          ...prev,
          title: a.title || prev.title,
          description: a.description || prev.description,
          responsibilities: a.responsibilities || prev.responsibilities,
          requirements: a.requirements || prev.requirements,
          job_type: a.job_type || prev.job_type,
          experience_level: a.experience_level || prev.experience_level,
          location: a.location || prev.location,
          is_remote: a.is_remote !== undefined ? a.is_remote : prev.is_remote,
          salary_min: a.salary_min ? String(a.salary_min) : prev.salary_min,
          salary_max: a.salary_max ? String(a.salary_max) : prev.salary_max,
          career_break_friendly:
            a.career_break_friendly !== undefined ? a.career_break_friendly : prev.career_break_friendly,
          returner_support: a.returner_support || prev.returner_support,
          required_skills: (a.required_skills || []).map((s) => s.name),
          preferred_skills: (a.preferred_skills || []).map((s) => s.name),
        }));

        toast.success('Gemini analyzed the job description! Review and adjust below.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Job AI analysis failed';
      toast.error(msg);
    } finally {
      setAnalyzingJob(false);
    }
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobForm.title.trim() || !jobForm.description.trim()) {
      toast.error('Job title and description are required.');
      return;
    }

    setSavingJob(true);
    try {
      const payload = {
        title: jobForm.title.trim(),
        description: jobForm.description.trim(),
        requirements: jobForm.requirements.trim(),
        responsibilities: jobForm.responsibilities.trim(),
        job_type: jobForm.job_type,
        experience_level: jobForm.experience_level,
        location: jobForm.location.trim(),
        is_remote: jobForm.is_remote,
        salary_min: jobForm.salary_min ? Number(jobForm.salary_min) : null,
        salary_max: jobForm.salary_max ? Number(jobForm.salary_max) : null,
        benefits: jobForm.benefits.trim(),
        career_break_friendly: jobForm.career_break_friendly,
        returner_support: jobForm.returner_support.trim(),
        required_skills: jobForm.required_skills,
        preferred_skills: jobForm.preferred_skills,
      };

      if (isEditingJob && jobForm.id) {
        await api.put(`/employers/jobs/${jobForm.id}`, payload);
        toast.success('Job posting updated successfully!');
      } else {
        await api.post('/employers/jobs', payload);
        toast.success('Job posting published and skills saved to Supabase!');
      }

      setShowJobModal(false);
      // Refresh jobs list
      const updatedJobsRes = await api.get<{ jobs?: JobItem[] }>('/employers/jobs');
      if (updatedJobsRes.jobs) setJobs(updatedJobsRes.jobs);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save job posting';
      toast.error(msg);
    } finally {
      setSavingJob(false);
    }
  };

  const handleDeleteJob = async (id: string) => {
    if (!confirm('Are you sure you want to delete this job posting?')) return;

    try {
      await api.delete(`/employers/jobs/${id}`);
      setJobs((prev) => prev.filter((j) => j.id !== id));
      toast.success('Job posting deleted successfully.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete job posting';
      toast.error(msg);
    }
  };

  const addRequiredSkill = () => {
    if (!newReqSkill.trim()) return;
    if (!jobForm.required_skills.includes(newReqSkill.trim())) {
      setJobForm((p) => ({ ...p, required_skills: [...p.required_skills, newReqSkill.trim()] }));
    }
    setNewReqSkill('');
  };

  const removeRequiredSkill = (name: string) => {
    setJobForm((p) => ({ ...p, required_skills: p.required_skills.filter((s) => s !== name) }));
  };

  const addPreferredSkill = () => {
    if (!newPrefSkill.trim()) return;
    if (!jobForm.preferred_skills.includes(newPrefSkill.trim())) {
      setJobForm((p) => ({ ...p, preferred_skills: [...p.preferred_skills, newPrefSkill.trim()] }));
    }
    setNewPrefSkill('');
  };

  const removePreferredSkill = (name: string) => {
    setJobForm((p) => ({ ...p, preferred_skills: p.preferred_skills.filter((s) => s !== name) }));
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={fetchProfileAndJobs}>
            <RefreshCw className="h-4 w-4 mr-1.5" />
            Retry
          </Button>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. COMPANY PROFILE HEADER */}
      {/* ───────────────────────────────────────────────────────────── */}
      <Card className="overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-primary-800 via-primary-600 to-indigo-700" />
        <CardContent className="px-6 pb-6 pt-0">
          <div className="-mt-14 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              {savedForm.logo_url ? (
                <img
                  src={savedForm.logo_url}
                  alt={companyDisplayName}
                  className="h-24 w-24 rounded-2xl border-4 border-white bg-white object-contain p-1 shadow-md"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-primary-700 to-indigo-600 text-2xl font-bold text-white shadow-md">
                  {companyInitials || <Building2 className="h-10 w-10" />}
                </div>
              )}

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold text-gray-900">{companyDisplayName}</h1>
                  {savedForm.returnship_program && (
                    <Badge variant="success" className="gap-1">
                      <Sparkles className="h-3.5 w-3.5" />
                      Returnship Program
                    </Badge>
                  )}
                </div>
                <p className="text-sm font-medium text-gray-600">
                  {savedForm.industry || 'Technology & Innovation'} · {savedForm.company_size} employees
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-gray-500">
                  {savedForm.headquarters && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-primary-600" />
                      {savedForm.headquarters}
                    </span>
                  )}
                  {savedForm.website && (
                    <a
                      href={savedForm.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-primary-600 hover:underline"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      Website
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button onClick={() => setIsEditingCompany(!isEditingCompany)} variant="outline">
                <Edit3 className="h-4 w-4 mr-2" />
                {isEditingCompany ? 'Close Edit' : 'Edit Company'}
              </Button>
              <Button onClick={handleOpenCreateJob} className="bg-primary-600 hover:bg-primary-700">
                <Plus className="h-4 w-4 mr-2" />
                Create Job
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 2. EDIT COMPANY FORM */}
      {/* ───────────────────────────────────────────────────────────── */}
      {isEditingCompany && (
        <Card>
          <CardHeader>
            <CardTitle>Edit Company Profile</CardTitle>
            <CardDescription>
              Update your corporate overview, culture, and returnship support for candidates.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveCompany} className="space-y-6">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <Label htmlFor="company_name">Company Name *</Label>
                  <Input
                    id="company_name"
                    required
                    value={form.company_name}
                    onChange={(e) => setForm((p) => ({ ...p, company_name: e.target.value }))}
                    placeholder="Acme Technologies"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="industry">Industry</Label>
                  <Input
                    id="industry"
                    value={form.industry}
                    onChange={(e) => setForm((p) => ({ ...p, industry: e.target.value }))}
                    placeholder="e.g. Cloud Software, AI, FinTech"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="company_size">Company Size</Label>
                  <select
                    id="company_size"
                    value={form.company_size}
                    onChange={(e) => setForm((p) => ({ ...p, company_size: e.target.value }))}
                    className="input-field mt-1.5"
                  >
                    <option value="1-10">1–10 employees</option>
                    <option value="11-50">11–50 employees</option>
                    <option value="51-200">51–200 employees</option>
                    <option value="201-500">201–500 employees</option>
                    <option value="501-1000">501–1,000 employees</option>
                    <option value="1000+">1,000+ employees</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="headquarters">Headquarters</Label>
                  <Input
                    id="headquarters"
                    value={form.headquarters}
                    onChange={(e) => setForm((p) => ({ ...p, headquarters: e.target.value }))}
                    placeholder="e.g. San Francisco, CA"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    type="url"
                    value={form.website}
                    onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
                    placeholder="https://company.com"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="founded_year">Founded Year</Label>
                  <Input
                    id="founded_year"
                    type="number"
                    value={form.founded_year}
                    onChange={(e) => setForm((p) => ({ ...p, founded_year: e.target.value }))}
                    placeholder="e.g. 2018"
                    className="mt-1.5"
                  />
                </div>

                <div className="sm:col-span-2">
                  <Label htmlFor="description">Company Mission &amp; Overview</Label>
                  <textarea
                    id="description"
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Describe your company vision, products, and engineering culture..."
                    className="input-field mt-1.5 resize-y text-sm"
                  />
                </div>

                <div>
                  <Label htmlFor="tech_stack">Tech Stack (comma-separated)</Label>
                  <Input
                    id="tech_stack"
                    value={form.tech_stack}
                    onChange={(e) => setForm((p) => ({ ...p, tech_stack: e.target.value }))}
                    placeholder="React, TypeScript, Node.js, PostgreSQL, AWS"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="benefits">Benefits &amp; Perks</Label>
                  <Input
                    id="benefits"
                    value={form.benefits}
                    onChange={(e) => setForm((p) => ({ ...p, benefits: e.target.value }))}
                    placeholder="Flexible Schedule, Remote Stipend, Health, Childcare"
                    className="mt-1.5"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-accent-200 bg-accent-50/50 p-4">
                    <div>
                      <div className="text-sm font-semibold text-gray-900">
                        Active Returnship / Return-to-Work Program
                      </div>
                      <div className="text-xs text-gray-600">
                        Signal to career returners that your organization has dedicated ramps and mentors
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={form.returnship_program}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, returnship_program: e.target.checked }))
                      }
                      className="h-5 w-5 rounded border-gray-300 text-accent-600 focus:ring-accent-500"
                    />
                  </label>
                </div>

                {form.returnship_program && (
                  <div className="sm:col-span-2">
                    <Label htmlFor="returnship_desc">Returnship Program Details</Label>
                    <textarea
                      id="returnship_desc"
                      rows={3}
                      value={form.returnship_description}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, returnship_description: e.target.value }))
                      }
                      placeholder="Outline mentorship structure, length (e.g. 16 weeks), training stipend, and conversion pathway..."
                      className="input-field mt-1.5 resize-y text-sm"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <Button type="button" variant="outline" onClick={() => setIsEditingCompany(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={savingCompany}>
                  {savingCompany ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Company Profile
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 3. JOBS LISTING SECTION */}
      {/* ───────────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Briefcase className="h-5 w-5 text-primary-600" />
              Manage Job Postings ({jobs.length})
            </CardTitle>
            <CardDescription>
              Create, analyze with Gemini AI, and publish career-break-friendly positions and returnships.
            </CardDescription>
          </div>
          <Button onClick={handleOpenCreateJob} size="sm">
            <Plus className="h-4 w-4 mr-1.5" />
            Create Job
          </Button>
        </CardHeader>
        <CardContent>
          {jobs.length > 0 ? (
            <div className="space-y-4">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-xl border border-gray-200 bg-white p-5 transition-shadow hover:shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-gray-900">{job.title}</h3>
                        <Badge
                          variant={job.job_type === 'returnship' ? 'success' : 'secondary'}
                          className="capitalize"
                        >
                          {job.job_type.replace('_', ' ')}
                        </Badge>
                        <Badge variant="outline" className="capitalize">
                          {job.experience_level}
                        </Badge>
                        {job.career_break_friendly && (
                          <Badge variant="success" className="gap-1">
                            <HeartHandshake className="h-3 w-3" />
                            Returner Friendly
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-primary-600" />
                          {job.location || 'Flexible'} {job.is_remote ? '(Remote)' : ''}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <DollarSign className="h-3.5 w-3.5 text-primary-600" />
                          {formatSalary(job.salary_min, job.salary_max)}
                        </span>
                        {job.created_at && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-gray-400" />
                            Posted {new Date(job.created_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>

                      <p className="line-clamp-2 text-xs leading-relaxed text-gray-600">
                        {job.description}
                      </p>

                      {/* Skills tags */}
                      {job.skills && job.skills.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-[11px] font-semibold text-gray-500 mr-1">Skills:</span>
                          {job.skills.map((s, idx) => (
                            <span
                              key={idx}
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
                                s.is_required
                                  ? 'bg-primary-50 text-primary-700 border border-primary-200'
                                  : 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {s.name}
                              {s.is_required ? ' *' : ''}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 sm:self-start">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEditJob(job)}
                      >
                        <Edit3 className="h-3.5 w-3.5 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDeleteJob(job.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-8 text-center">
              <Briefcase className="mx-auto h-10 w-10 text-gray-400" />
              <h3 className="mt-2 text-sm font-semibold text-gray-900">No jobs posted yet</h3>
              <p className="mt-1 text-xs text-gray-500">
                Create your first job posting or returnship opportunity with Gemini AI analysis.
              </p>
              <Button onClick={handleOpenCreateJob} size="sm" className="mt-4">
                <Plus className="h-4 w-4 mr-1.5" />
                Create Job
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 4. CREATE / EDIT JOB MODAL WITH GEMINI ANALYSIS */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showJobModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
            {/* Modal Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-6 py-4">
              <div className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-primary-600" />
                <h2 className="text-lg font-bold text-gray-900">
                  {isEditingJob ? 'Edit Job Posting' : 'Create Job & AI Analysis'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowJobModal(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveJob} className="p-6 space-y-6">
              {/* Gemini AI Auto-Extract Banner */}
              <div className="rounded-xl border border-accent-200 bg-accent-50/60 p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 text-sm font-bold text-accent-900">
                      <Sparkles className="h-4 w-4 text-accent-600" />
                      Gemini Job Description Analyzer
                    </div>
                    <p className="text-xs text-accent-800">
                      Paste your raw job description below and click "Analyze with AI" to automatically
                      extract required skills, responsibilities, and experience level.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAnalyzeJobWithAI}
                    disabled={analyzingJob}
                    className="bg-accent-600 hover:bg-accent-700 text-white shrink-0 shadow-sm"
                  >
                    {analyzingJob ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                        Analyzing with Gemini...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-1.5" />
                        Analyze with AI
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Basic Info */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="job_title">Job Title *</Label>
                  <Input
                    id="job_title"
                    required
                    value={jobForm.title}
                    onChange={(e) => setJobForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Senior Full-Stack Returnship Engineer"
                    className="mt-1"
                  />
                </div>

                <div className="sm:col-span-2">
                  <Label htmlFor="job_desc">Job Description *</Label>
                  <textarea
                    id="job_desc"
                    required
                    rows={4}
                    value={jobForm.description}
                    onChange={(e) => setJobForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Paste your full job description here, then click 'Analyze with AI' to extract structured skills and responsibilities..."
                    className="input-field mt-1 resize-y text-xs"
                  />
                </div>

                <div>
                  <Label htmlFor="job_type">Employment Type</Label>
                  <select
                    id="job_type"
                    value={jobForm.job_type}
                    onChange={(e) => setJobForm((p) => ({ ...p, job_type: e.target.value as any }))}
                    className="input-field mt-1"
                  >
                    <option value="returnship">Returnship (Supported Return)</option>
                    <option value="full_time">Full-Time</option>
                    <option value="part_time">Part-Time</option>
                    <option value="contract">Contract</option>
                    <option value="internship">Internship</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="exp_level">Experience Level</Label>
                  <select
                    id="exp_level"
                    value={jobForm.experience_level}
                    onChange={(e) =>
                      setJobForm((p) => ({ ...p, experience_level: e.target.value as any }))
                    }
                    className="input-field mt-1"
                  >
                    <option value="entry">Entry Level</option>
                    <option value="mid">Mid Level</option>
                    <option value="senior">Senior</option>
                    <option value="lead">Lead / Principal</option>
                    <option value="executive">Executive</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="job_loc">Location</Label>
                  <Input
                    id="job_loc"
                    value={jobForm.location}
                    onChange={(e) => setJobForm((p) => ({ ...p, location: e.target.value }))}
                    placeholder="e.g. Austin, TX or Remote"
                    className="mt-1"
                  />
                </div>

                <div className="flex items-center pt-6">
                  <label className="flex cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={jobForm.is_remote}
                      onChange={(e) => setJobForm((p) => ({ ...p, is_remote: e.target.checked }))}
                      className="h-5 w-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-800">
                      Remote Friendly / Work from Anywhere
                    </span>
                  </label>
                </div>

                <div>
                  <Label htmlFor="j_salary_min">Minimum Salary ($)</Label>
                  <Input
                    id="j_salary_min"
                    type="number"
                    step="1000"
                    value={jobForm.salary_min}
                    onChange={(e) => setJobForm((p) => ({ ...p, salary_min: e.target.value }))}
                    placeholder="e.g. 110000"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="j_salary_max">Maximum Salary ($)</Label>
                  <Input
                    id="j_salary_max"
                    type="number"
                    step="1000"
                    value={jobForm.salary_max}
                    onChange={(e) => setJobForm((p) => ({ ...p, salary_max: e.target.value }))}
                    placeholder="e.g. 145000"
                    className="mt-1"
                  />
                </div>

                <div className="sm:col-span-2">
                  <Label htmlFor="job_resp">Key Responsibilities</Label>
                  <textarea
                    id="job_resp"
                    rows={3}
                    value={jobForm.responsibilities}
                    onChange={(e) => setJobForm((p) => ({ ...p, responsibilities: e.target.value }))}
                    placeholder="• Lead modern UI architecture&#10;• Coordinate sprint deliveries with engineers"
                    className="input-field mt-1 resize-y text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <Label htmlFor="job_req">Requirements &amp; Background</Label>
                  <textarea
                    id="job_req"
                    rows={3}
                    value={jobForm.requirements}
                    onChange={(e) => setJobForm((p) => ({ ...p, requirements: e.target.value }))}
                    placeholder="• 3+ years prior experience&#10;• Experience with modern cloud architectures"
                    className="input-field mt-1 resize-y text-xs"
                  />
                </div>
              </div>

              {/* Career Break & Returnship Settings */}
              <div className="rounded-xl border border-gray-200 bg-gray-50/50 p-4 space-y-3">
                <label className="flex cursor-pointer items-center justify-between">
                  <div>
                    <div className="text-sm font-bold text-gray-900">
                      Career Break Friendly Position
                    </div>
                    <div className="text-xs text-gray-500">
                      Welcome candidates returning to the workforce after sabbaticals or caregiving
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={jobForm.career_break_friendly}
                    onChange={(e) =>
                      setJobForm((p) => ({ ...p, career_break_friendly: e.target.checked }))
                    }
                    className="h-5 w-5 rounded border-gray-300 text-accent-600 focus:ring-accent-500"
                  />
                </label>

                {jobForm.career_break_friendly && (
                  <div>
                    <Label htmlFor="ret_support">Returner Accommodations &amp; Mentorship Support</Label>
                    <Input
                      id="ret_support"
                      value={jobForm.returner_support}
                      onChange={(e) =>
                        setJobForm((p) => ({ ...p, returner_support: e.target.value }))
                      }
                      placeholder="e.g. 1-on-1 mentorship, ramp-up grace period, peer returning buddy"
                      className="mt-1 bg-white"
                    />
                  </div>
                )}
              </div>

              {/* Skills Extraction & Management */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-gray-700">
                  Required &amp; Preferred Skills
                </h3>

                {/* Required Skills */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-primary-700">
                    Required Skills ({jobForm.required_skills.length})
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {jobForm.required_skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 border border-primary-200 px-3 py-1 text-xs font-semibold text-primary-700"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => removeRequiredSkill(skill)}
                          className="hover:text-red-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Input
                      value={newReqSkill}
                      onChange={(e) => setNewReqSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addRequiredSkill();
                        }
                      }}
                      placeholder="Add required skill (press enter)..."
                      className="h-8 text-xs max-w-xs"
                    />
                    <Button type="button" size="sm" variant="outline" onClick={addRequiredSkill}>
                      Add
                    </Button>
                  </div>
                </div>

                {/* Preferred Skills */}
                <div className="space-y-2 pt-2">
                  <Label className="text-xs font-semibold text-gray-700">
                    Preferred / Nice-to-Have Skills ({jobForm.preferred_skills.length})
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {jobForm.preferred_skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 border border-gray-200 px-3 py-1 text-xs font-medium text-gray-700"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => removePreferredSkill(skill)}
                          className="hover:text-red-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Input
                      value={newPrefSkill}
                      onChange={(e) => setNewPrefSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addPreferredSkill();
                        }
                      }}
                      placeholder="Add preferred skill..."
                      className="h-8 text-xs max-w-xs"
                    />
                    <Button type="button" size="sm" variant="outline" onClick={addPreferredSkill}>
                      Add
                    </Button>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="sticky bottom-0 z-10 flex items-center justify-end gap-3 border-t bg-gray-50 px-6 py-4">
                <Button type="button" variant="outline" onClick={() => setShowJobModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={savingJob} className="gap-2">
                  {savingJob ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving to Supabase...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      {isEditingJob ? 'Update Job Posting' : 'Publish Job & Save Skills'}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployerProfile;
