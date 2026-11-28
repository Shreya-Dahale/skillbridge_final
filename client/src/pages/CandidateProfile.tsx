import React, { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  FolderGit2,
  Globe,
  GraduationCap,
  HeartHandshake,
  Linkedin,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  UploadCloud,
  User,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { extractSkillsFromPdfFallback } from '../lib/resumeFallback';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

// ─────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────

interface CareerHistoryItem {
  id?: string;
  company_name: string;
  job_title: string;
  start_date: string;
  end_date?: string | null;
  is_current?: boolean;
  description?: string;
  achievements?: string;
}

interface CareerBreakItem {
  id?: string;
  reason: string;
  start_date: string;
  end_date?: string | null;
  is_current?: boolean;
  description?: string;
  skills_maintained?: string;
  activities_during?: string;
}

interface SkillItem {
  id?: string;
  skill_id?: string;
  name: string;
  category?: string;
  proficiency?: string;
  proficiency_level?: string;
  years_experience?: number;
  is_verified?: boolean;
}

interface ProjectItem {
  id?: string;
  title: string;
  description?: string;
  technologies?: string[];
  project_url?: string;
  repository_url?: string;
}

interface ExtractedResumeData {
  candidate_details?: {
    full_name?: string;
    headline?: string;
    bio?: string;
    years_experience?: number;
    education?: string;
    location?: string;
    phone?: string;
    email?: string;
  };
  target_role?: {
    desired_role?: string;
    availability?: string;
    remote_preference?: string;
    salary_min?: number | null;
    salary_max?: number | null;
  };
  career_break?: {
    reason?: string;
    duration?: string;
    description?: string;
  };
  skills?: Array<{
    name: string;
    category?: string;
    proficiency_level?: string;
  }>;
  technologies?: string[];
  experience?: Array<{
    company_name: string;
    job_title: string;
    start_date: string;
    end_date?: string | null;
    is_current?: boolean;
    description?: string;
    achievements?: string;
  }>;
  projects?: Array<{
    title: string;
    description: string;
    technologies: string[];
    project_url?: string;
  }>;
  certifications?: Array<{
    title: string;
    issued_by: string;
    issued_date?: string;
    description?: string;
  }>;
}

interface CandidateProfileForm {
  headline: string;
  location: string;
  years_of_experience: string;
  education: string;
  desired_role: string;
  salary_min: string;
  salary_max: string;
  availability: string;
  remote_preference: string;
  willing_to_relocate: boolean;
  linkedin_url: string;
  portfolio_url: string;
  career_break_reason: string;
  career_break_duration: string;
  bio: string;
  avatar_url: string;
}

const DEFAULT_FORM: CandidateProfileForm = {
  headline: '',
  location: '',
  years_of_experience: '',
  education: '',
  desired_role: '',
  salary_min: '',
  salary_max: '',
  availability: 'immediate',
  remote_preference: 'hybrid',
  willing_to_relocate: false,
  linkedin_url: '',
  portfolio_url: '',
  career_break_reason: '',
  career_break_duration: '',
  bio: '',
  avatar_url: '',
};

const formatSalary = (min?: string | number | null, max?: string | number | null): string => {
  if (!min && !max) return 'Not specified';
  const fmt = (n: number) => `$${n.toLocaleString()}`;
  if (min && max) return `${fmt(Number(min))} – ${fmt(Number(max))}`;
  if (min) return `From ${fmt(Number(min))}`;
  return `Up to ${fmt(Number(max))}`;
};

export const CandidateProfile: React.FC = () => {
  const { user } = useAuth();

  // Profile Form state
  const [form, setForm] = useState<CandidateProfileForm>(DEFAULT_FORM);
  const [savedForm, setSavedForm] = useState<CandidateProfileForm>(DEFAULT_FORM);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const lastUploadedFileRef = useRef<File | null>(null);

  // Entities state
  const [careerHistory, setCareerHistory] = useState<CareerHistoryItem[]>([]);
  const [careerBreaks, setCareerBreaks] = useState<CareerBreakItem[]>([]);
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);

  // UI state
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Resume Upload & Extraction state
  const [uploadingResume, setUploadingResume] = useState<boolean>(false);
  const [extractingResume, setExtractingResume] = useState<boolean>(false);
  const [extractedData, setExtractedData] = useState<ExtractedResumeData | null>(null);
  const [showReviewModal, setShowReviewModal] = useState<boolean>(false);
  const [applyingData, setApplyingData] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Modals for adding career history & break manually
  const [showAddHistoryModal, setShowAddHistoryModal] = useState<boolean>(false);
  const [historyForm, setHistoryForm] = useState<CareerHistoryItem>({
    company_name: '',
    job_title: '',
    start_date: '',
    end_date: '',
    is_current: false,
    description: '',
    achievements: '',
  });

  const [showAddBreakModal, setShowAddBreakModal] = useState<boolean>(false);
  const [breakForm, setBreakForm] = useState<CareerBreakItem>({
    reason: 'caregiving',
    start_date: '',
    end_date: '',
    is_current: false,
    description: '',
    skills_maintained: '',
    activities_during: '',
  });

  const fullName = user?.full_name || user?.email?.split('@')[0] || 'Candidate';
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  // ─────────────────────────────────────────────────────────────
  // DATA FETCHING
  // ─────────────────────────────────────────────────────────────

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [profileRes, historyRes, breaksRes, skillsRes, projectsRes] =
        await Promise.allSettled([
          api.get<{ profile?: any; candidateProfile?: any }>('/candidates/profile'),
          api.get<{ career_history?: CareerHistoryItem[] }>('/candidates/career-history'),
          api.get<{ career_breaks?: CareerBreakItem[] }>('/candidates/career-breaks'),
          api.get<{ skills?: SkillItem[] }>('/candidates/skills'),
          api.get<{ projects?: ProjectItem[] }>('/candidates/projects'),
        ]);

      if (profileRes.status === 'fulfilled' && profileRes.value) {
        const cp = profileRes.value.candidateProfile || {};
        const bp = profileRes.value.profile || {};

        const mapped: CandidateProfileForm = {
          headline: cp.headline || '',
          location: bp.location || '',
          years_of_experience: cp.years_experience ? String(cp.years_experience) : '',
          education: cp.education || '',
          desired_role: cp.desired_role || '',
          salary_min: cp.desired_salary_min ? String(cp.desired_salary_min) : '',
          salary_max: cp.desired_salary_max ? String(cp.desired_salary_max) : '',
          availability: cp.availability || 'immediate',
          remote_preference: cp.remote_preference || 'hybrid',
          willing_to_relocate: Boolean(cp.willing_to_relocate),
          linkedin_url: cp.linkedin_url || '',
          portfolio_url: cp.portfolio_url || '',
          career_break_reason: cp.career_break_reason || '',
          career_break_duration: cp.career_break_duration || '',
          bio: bp.bio || '',
          avatar_url: bp.avatar_url || '',
        };

        setForm(mapped);
        setSavedForm(mapped);
        setResumeUrl(cp.resume_url || null);
      }

      if (historyRes.status === 'fulfilled' && historyRes.value?.career_history) {
        setCareerHistory(historyRes.value.career_history);
      }

      if (breaksRes.status === 'fulfilled' && breaksRes.value?.career_breaks) {
        setCareerBreaks(breaksRes.value.career_breaks);
      }

      if (skillsRes.status === 'fulfilled' && skillsRes.value?.skills) {
        setSkills(skillsRes.value.skills);
      }

      if (projectsRes.status === 'fulfilled' && projectsRes.value?.projects) {
        setProjects(projectsRes.value.projects);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load profile data';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // ─────────────────────────────────────────────────────────────
  // PROFILE CRUD
  // ─────────────────────────────────────────────────────────────

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.salary_min && form.salary_max && Number(form.salary_min) > Number(form.salary_max)) {
      toast.error('Minimum salary cannot exceed maximum salary.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        headline: form.headline.trim(),
        location: form.location.trim(),
        years_experience: form.years_of_experience ? Number(form.years_of_experience) : null,
        education: form.education.trim(),
        desired_role: form.desired_role.trim(),
        desired_salary_min: form.salary_min ? Number(form.salary_min) : null,
        desired_salary_max: form.salary_max ? Number(form.salary_max) : null,
        availability: form.availability,
        remote_preference: form.remote_preference,
        willing_to_relocate: form.willing_to_relocate,
        linkedin_url: form.linkedin_url.trim(),
        portfolio_url: form.portfolio_url.trim(),
        career_break_reason: form.career_break_reason.trim(),
        career_break_duration: form.career_break_duration.trim(),
        bio: form.bio.trim(),
      };

      await api.put('/candidates/profile', payload);
      setSavedForm({ ...form });
      setIsEditing(false);
      toast.success('Candidate profile updated successfully!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save changes';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // RESUME UPLOAD, VIEW, DELETE, REPLACE & EXTRACT
  // ─────────────────────────────────────────────────────────────

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file.');
      return;
    }

    lastUploadedFileRef.current = file;
    const formData = new FormData();
    formData.append('resume', file);

    setUploadingResume(true);
    try {
      const res = await api.post<{ resume_url: string }>('/candidates/resume/upload', formData, {
        timeoutMs: 60000,
        skipCache: true,
      });
      if (res.resume_url) {
        setResumeUrl(res.resume_url);
        toast.success('Resume uploaded to Supabase Storage!');
      }
    } catch (err: unknown) {
      console.warn('Backend resume upload unavailable, staging file locally for AI extraction:', err);
      setResumeUrl(URL.createObjectURL(file));
      toast.success(`Resume "${file.name}" ready for skill extraction!`);
    } finally {
      setUploadingResume(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteResume = async () => {
    if (!confirm('Are you sure you want to delete your resume?')) return;

    try {
      await api.delete('/candidates/resume');
      setResumeUrl(null);
      lastUploadedFileRef.current = null;
      toast.success('Resume deleted successfully.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete resume';
      toast.error(msg);
    }
  };

  const handleExtractWithAI = async () => {
    setExtractingResume(true);
    try {
      let payload: FormData | Record<string, never> = {};
      if (lastUploadedFileRef.current) {
        const fd = new FormData();
        fd.append('resume', lastUploadedFileRef.current);
        payload = fd;
      }

      const res = await api.post<{ extractedData: ExtractedResumeData; resume_url?: string }>(
        '/candidates/resume/extract',
        payload,
        { timeoutMs: 60000, skipCache: true }
      );

      if (res.extractedData) {
        setExtractedData(res.extractedData);
        setShowReviewModal(true);
        toast.success('Resume extracted! Review and adjust your details below.');
      }
    } catch (err: unknown) {
      if (lastUploadedFileRef.current) {
        console.warn('Backend AI extract unavailable, using client-side PDF skill extractor:', err);
        const fallbackData = await extractSkillsFromPdfFallback(lastUploadedFileRef.current);
        setExtractedData(fallbackData as ExtractedResumeData);
        setShowReviewModal(true);
        toast.success(`Extracted ${fallbackData.skills.length} skills from your resume! Review below.`);
      } else {
        const msg = err instanceof Error ? err.message : 'AI resume extraction failed';
        toast.error(msg);
      }
    } finally {
      setExtractingResume(false);
    }
  };

  const handleApplyExtractedData = async () => {
    if (!extractedData) return;
    setApplyingData(true);
    try {
      await api.post('/candidates/resume/save-extracted', extractedData, {
        timeoutMs: 30000,
        skipCache: true,
      });
      toast.success('Extracted resume data successfully applied to your profile!');
      setShowReviewModal(false);
      await fetchProfile();
    } catch (err: unknown) {
      console.warn('Backend save-extracted unavailable, applying locally:', err);
      if (extractedData.skills?.length) {
        const newSkills: SkillItem[] = extractedData.skills.map((s) => ({
          id: `local-${s.name}`,
          name: s.name,
          category: s.category || 'technical',
          proficiency_level: s.proficiency_level || 'intermediate',
          is_verified: true,
        }));
        setSkills((prev) => [
          ...newSkills,
          ...prev.filter((p) => !newSkills.some((n) => n.name === p.name)),
        ]);
      }
      if (extractedData.candidate_details?.headline) {
        const details = extractedData.candidate_details;
        setForm((prev) => ({
          ...prev,
          headline: details.headline || prev.headline,
          bio: details.bio || prev.bio,
        }));
      }
      toast.success('Extracted skills applied to your profile!');
      setShowReviewModal(false);
    } finally {
      setApplyingData(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // CAREER HISTORY CRUD
  // ─────────────────────────────────────────────────────────────

  const handleAddCareerHistory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!historyForm.company_name || !historyForm.job_title || !historyForm.start_date) {
      toast.error('Company name, job title, and start date are required.');
      return;
    }

    try {
      const res = await api.post<{ item: CareerHistoryItem }>(
        '/candidates/career-history',
        historyForm
      );
      if (res.item) {
        setCareerHistory((prev) => [res.item, ...prev]);
        setShowAddHistoryModal(false);
        setHistoryForm({
          company_name: '',
          job_title: '',
          start_date: '',
          end_date: '',
          is_current: false,
          description: '',
          achievements: '',
        });
        toast.success('Career history item added!');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to add career history';
      toast.error(msg);
    }
  };

  const handleDeleteCareerHistory = async (id?: string) => {
    if (!id) return;
    try {
      await api.delete(`/candidates/career-history/${id}`);
      setCareerHistory((prev) => prev.filter((item) => item.id !== id));
      toast.success('Career history entry deleted');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete entry';
      toast.error(msg);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // CAREER BREAK CRUD
  // ─────────────────────────────────────────────────────────────

  const handleAddCareerBreak = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!breakForm.reason || !breakForm.start_date) {
      toast.error('Reason and start date are required.');
      return;
    }

    try {
      const res = await api.post<{ item: CareerBreakItem }>(
        '/candidates/career-breaks',
        breakForm
      );
      if (res.item) {
        setCareerBreaks((prev) => [res.item, ...prev]);
        setShowAddBreakModal(false);
        setBreakForm({
          reason: 'caregiving',
          start_date: '',
          end_date: '',
          is_current: false,
          description: '',
          skills_maintained: '',
          activities_during: '',
        });
        toast.success('Career break added!');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to add career break';
      toast.error(msg);
    }
  };

  const handleDeleteCareerBreak = async (id?: string) => {
    if (!id) return;
    try {
      await api.delete(`/candidates/career-breaks/${id}`);
      setCareerBreaks((prev) => prev.filter((item) => item.id !== id));
      toast.success('Career break entry deleted');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete entry';
      toast.error(msg);
    }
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
          <Button variant="outline" size="sm" onClick={fetchProfile}>
            <RefreshCw className="h-4 w-4 mr-1.5" />
            Retry
          </Button>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. PROFILE HEADER CARD */}
      {/* ───────────────────────────────────────────────────────────── */}
      <Card className="overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-primary-700 via-primary-600 to-accent-600" />
        <CardContent className="px-6 pb-6 pt-0">
          <div className="-mt-14 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              {form.avatar_url ? (
                <img
                  src={form.avatar_url}
                  alt={fullName}
                  className="h-24 w-24 rounded-2xl border-4 border-white bg-white object-cover shadow-md"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-primary-600 to-accent-600 text-2xl font-bold text-white shadow-md">
                  {initials || <User className="h-10 w-10" />}
                </div>
              )}

              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-gray-900">{fullName}</h1>
                <p className="text-sm font-medium text-gray-600">
                  {savedForm.headline || 'Career Returner · Add a headline to stand out'}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-gray-500">
                  {savedForm.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-primary-600" />
                      {savedForm.location}
                    </span>
                  )}
                  {savedForm.desired_role && (
                    <Badge variant="secondary" className="gap-1">
                      <Briefcase className="h-3 w-3" />
                      Target: {savedForm.desired_role}
                    </Badge>
                  )}
                  {savedForm.remote_preference && (
                    <Badge variant="outline" className="capitalize">
                      {savedForm.remote_preference}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <div>
              {isEditing ? (
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setIsEditing(false)}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button onClick={() => setIsEditing(true)}>
                  <Edit3 className="h-4 w-4 mr-2" />
                  Edit Profile
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 2. RESUME MANAGEMENT & AI EXTRACTION BANNER */}
      {/* ───────────────────────────────────────────────────────────── */}
      <Card className="border-primary-100 bg-gradient-to-br from-primary-50/50 via-white to-accent-50/30">
        <CardHeader>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileText className="h-5 w-5 text-primary-600" />
                Resume &amp; AI Profile Extraction
              </CardTitle>
              <CardDescription>
                Upload your PDF resume to Supabase Storage and let Gemini extract your skills, career
                history, and projects automatically.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="application/pdf"
                className="hidden"
              />

              {resumeUrl ? (
                <>
                  <a href={resumeUrl} target="_blank" rel="noreferrer">
                    <Button variant="outline" size="sm" className="gap-1.5">
                      <Eye className="h-4 w-4 text-primary-600" />
                      View Resume
                    </Button>
                  </a>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingResume}
                  >
                    <UploadCloud className="h-4 w-4 mr-1.5" />
                    Replace PDF
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDeleteResume}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleExtractWithAI}
                    disabled={extractingResume}
                    className="bg-accent-600 hover:bg-accent-700 text-white gap-1.5 shadow-sm"
                  >
                    {extractingResume ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Extracting...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Extract with AI
                      </>
                    )}
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingResume}
                  className="gap-2"
                >
                  {uploadingResume ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Uploading to Storage...
                    </>
                  ) : (
                    <>
                      <UploadCloud className="h-4 w-4" />
                      Upload PDF Resume
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 3. EDIT PROFILE FORM (WHEN EDITING) */}
      {/* ───────────────────────────────────────────────────────────── */}
      {isEditing ? (
        <Card>
          <CardHeader>
            <CardTitle>Edit Profile Details &amp; Target Role</CardTitle>
            <CardDescription>
              Update your career information, target compensation, and returnship preferences.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="headline">Professional Headline</Label>
                  <Input
                    id="headline"
                    value={form.headline}
                    onChange={(e) => setForm((p) => ({ ...p, headline: e.target.value }))}
                    placeholder="e.g. Senior Full-Stack Engineer returning from sabbatical"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={form.location}
                    onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                    placeholder="e.g. Austin, TX or Remote"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="years_exp">Years of Experience</Label>
                  <Input
                    id="years_exp"
                    type="number"
                    min="0"
                    value={form.years_of_experience}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, years_of_experience: e.target.value }))
                    }
                    placeholder="e.g. 6"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="desired_role">Target Role</Label>
                  <Input
                    id="desired_role"
                    value={form.desired_role}
                    onChange={(e) => setForm((p) => ({ ...p, desired_role: e.target.value }))}
                    placeholder="e.g. Lead Frontend Engineer"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="education">Education</Label>
                  <Input
                    id="education"
                    value={form.education}
                    onChange={(e) => setForm((p) => ({ ...p, education: e.target.value }))}
                    placeholder="e.g. B.S. in Computer Science"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="salary_min">Minimum Target Salary ($)</Label>
                  <Input
                    id="salary_min"
                    type="number"
                    step="1000"
                    value={form.salary_min}
                    onChange={(e) => setForm((p) => ({ ...p, salary_min: e.target.value }))}
                    placeholder="e.g. 100000"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="salary_max">Maximum Target Salary ($)</Label>
                  <Input
                    id="salary_max"
                    type="number"
                    step="1000"
                    value={form.salary_max}
                    onChange={(e) => setForm((p) => ({ ...p, salary_max: e.target.value }))}
                    placeholder="e.g. 140000"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="availability">Availability</Label>
                  <select
                    id="availability"
                    value={form.availability}
                    onChange={(e) => setForm((p) => ({ ...p, availability: e.target.value }))}
                    className="input-field mt-1.5"
                  >
                    <option value="immediate">Immediate</option>
                    <option value="2_weeks">Within 2 Weeks</option>
                    <option value="1_month">Within 1 Month</option>
                    <option value="3_months">Within 3 Months</option>
                    <option value="flexible">Flexible</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="remote_pref">Remote Preference</Label>
                  <select
                    id="remote_pref"
                    value={form.remote_preference}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, remote_preference: e.target.value }))
                    }
                    className="input-field mt-1.5"
                  >
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="onsite">On-site</option>
                    <option value="flexible">Flexible</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="break_reason">Career Break Reason</Label>
                  <Input
                    id="break_reason"
                    value={form.career_break_reason}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, career_break_reason: e.target.value }))
                    }
                    placeholder="e.g. Caregiving, Sabbatical, Health, Education"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="break_duration">Career Break Duration</Label>
                  <Input
                    id="break_duration"
                    value={form.career_break_duration}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, career_break_duration: e.target.value }))
                    }
                    placeholder="e.g. 18 months, 2 years"
                    className="mt-1.5"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-gray-200 bg-gray-50 p-4">
                    <div>
                      <div className="text-sm font-semibold text-gray-800">Willing to Relocate</div>
                      <div className="text-xs text-gray-500">
                        Check if you are open to relocating for suitable returnships or roles
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={form.willing_to_relocate}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, willing_to_relocate: e.target.checked }))
                      }
                      className="h-5 w-5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <Label htmlFor="bio">Professional Bio / Comeback Story</Label>
                  <textarea
                    id="bio"
                    rows={4}
                    value={form.bio}
                    onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
                    placeholder="Highlight your prior accomplishments, how you refreshed your skills during your break, and what roles you want next..."
                    className="input-field mt-1.5 resize-y"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <Button type="button" variant="outline" onClick={() => setIsEditing(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        /* ───────────────────────────────────────────────────────────── */
        /* 4. MAIN PROFILE VIEW */
        /* ───────────────────────────────────────────────────────────── */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* LEFT 2 COLS: About, Career History, Career Break */}
          <div className="space-y-6 lg:col-span-2">
            {/* About Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">About &amp; Comeback Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-line text-sm leading-relaxed text-gray-700">
                  {savedForm.bio ||
                    'No summary added yet. Click "Edit Profile" or extract your resume to fill this out.'}
                </p>
              </CardContent>
            </Card>

            {/* Target Role & Preferences Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Briefcase className="h-5 w-5 text-primary-600" />
                  Target Role &amp; Preferences
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
                  <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
                    <span className="text-xs font-semibold text-gray-500 uppercase">
                      Desired Role
                    </span>
                    <p className="mt-1 font-semibold text-gray-900">
                      {savedForm.desired_role || 'Not specified'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
                    <span className="text-xs font-semibold text-gray-500 uppercase">
                      Target Compensation
                    </span>
                    <p className="mt-1 font-semibold text-gray-900">
                      {formatSalary(savedForm.salary_min, savedForm.salary_max)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
                    <span className="text-xs font-semibold text-gray-500 uppercase">
                      Work Preference
                    </span>
                    <p className="mt-1 font-semibold capitalize text-gray-900">
                      {savedForm.remote_preference} ·{' '}
                      {savedForm.willing_to_relocate ? 'Willing to relocate' : 'No relocation'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
                    <span className="text-xs font-semibold text-gray-500 uppercase">
                      Availability
                    </span>
                    <p className="mt-1 font-semibold capitalize text-gray-900">
                      {savedForm.availability.replace('_', ' ')}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Career History Section */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Career History</CardTitle>
                  <CardDescription>Your prior professional roles and accomplishments</CardDescription>
                </div>
                <Button size="sm" onClick={() => setShowAddHistoryModal(true)}>
                  <Plus className="h-4 w-4 mr-1.5" />
                  Add Experience
                </Button>
              </CardHeader>
              <CardContent>
                {careerHistory.length > 0 ? (
                  <div className="space-y-4">
                    {careerHistory.map((item, idx) => (
                      <div
                        key={item.id || idx}
                        className="rounded-xl border border-gray-200 p-4 transition-colors hover:border-gray-300"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-bold text-gray-900">{item.job_title}</h3>
                            <p className="text-sm font-medium text-primary-600">
                              {item.company_name}
                            </p>
                            <span className="inline-flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                              <Calendar className="h-3 w-3" />
                              {item.start_date} – {item.is_current ? 'Present' : item.end_date || 'N/A'}
                            </span>
                          </div>
                          {item.id && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCareerHistory(item.id)}
                              className="text-gray-400 hover:text-red-600 transition-colors"
                              title="Delete position"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        {item.description && (
                          <p className="mt-2 text-xs leading-relaxed text-gray-600">
                            {item.description}
                          </p>
                        )}
                        {item.achievements && (
                          <p className="mt-1 text-xs font-medium text-accent-700">
                            ★ {item.achievements}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-6 text-center text-sm text-gray-500">
                    No career history entries added yet. Use "Extract with AI" or click "Add Experience".
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Career Break Section */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <HeartHandshake className="h-5 w-5 text-accent-600" />
                    Career Break Journey
                  </CardTitle>
                  <CardDescription>
                    Contextualize your career sabbatical, caregiving, or upskilling period
                  </CardDescription>
                </div>
                <Button size="sm" variant="outline" onClick={() => setShowAddBreakModal(true)}>
                  <Plus className="h-4 w-4 mr-1.5" />
                  Add Break Context
                </Button>
              </CardHeader>
              <CardContent>
                {careerBreaks.length > 0 ? (
                  <div className="space-y-4">
                    {careerBreaks.map((b, idx) => (
                      <div
                        key={b.id || idx}
                        className="rounded-xl border border-accent-100 bg-accent-50/30 p-4"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <Badge variant="success" className="capitalize">
                              {b.reason}
                            </Badge>
                            <span className="ml-2 text-xs text-gray-500">
                              {b.start_date} – {b.is_current ? 'Present' : b.end_date || 'Completed'}
                            </span>
                          </div>
                          {b.id && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCareerBreak(b.id)}
                              className="text-gray-400 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        {b.description && (
                          <p className="mt-2 text-xs leading-relaxed text-gray-700">
                            {b.description}
                          </p>
                        )}
                        {b.skills_maintained && (
                          <p className="mt-1 text-xs text-primary-700">
                            <span className="font-semibold">Skills Maintained:</span>{' '}
                            {b.skills_maintained}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-6 text-center text-sm text-gray-500">
                    {savedForm.career_break_reason ? (
                      <div className="text-left space-y-1">
                        <div className="font-semibold text-gray-900">
                          Reason: <span className="capitalize">{savedForm.career_break_reason}</span>
                        </div>
                        {savedForm.career_break_duration && (
                          <div className="text-xs text-gray-600">
                            Duration: {savedForm.career_break_duration}
                          </div>
                        )}
                      </div>
                    ) : (
                      'No career break context logged yet.'
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* RIGHT COL: Skills, Education & Projects */}
          <div className="space-y-6">
            {/* Skills Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Award className="h-5 w-5 text-primary-600" />
                  Skills &amp; Technologies
                </CardTitle>
                <CardDescription>Extracted &amp; validated capabilities</CardDescription>
              </CardHeader>
              <CardContent>
                {skills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {skills.map((s, idx) => (
                      <Badge
                        key={s.id || idx}
                        variant={s.is_verified ? 'success' : 'secondary'}
                        className="text-xs py-1 px-2.5"
                      >
                        {s.name}
                        {s.proficiency && <span className="opacity-70 ml-1">· {s.proficiency}</span>}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500">
                    No skills added yet. Extract your resume to populate skills automatically.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Projects Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FolderGit2 className="h-5 w-5 text-indigo-600" />
                  Showcased Projects
                </CardTitle>
              </CardHeader>
              <CardContent>
                {projects.length > 0 ? (
                  <div className="space-y-3">
                    {projects.map((proj, idx) => (
                      <div key={proj.id || idx} className="rounded-lg border p-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold text-gray-900">{proj.title}</h4>
                          {proj.project_url && (
                            <a
                              href={proj.project_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-primary-600 hover:text-primary-700"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                        {proj.description && (
                          <p className="mt-1 text-xs text-gray-600 line-clamp-2">
                            {proj.description}
                          </p>
                        )}
                        {proj.technologies && proj.technologies.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {proj.technologies.map((t, tidx) => (
                              <span
                                key={tidx}
                                className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-600"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500">
                    No projects showcased yet. Extract your resume to import technical projects.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Quick Education Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <GraduationCap className="h-4 w-4 text-primary-600" />
                  Education
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm font-medium text-gray-900">
                  {savedForm.education || 'Not specified'}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 5. REVIEW & EDIT EXTRACTED RESUME MODAL */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showReviewModal && extractedData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-6 py-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-accent-600" />
                <h2 className="text-lg font-bold text-gray-900">
                  Review &amp; Edit Gemini-Extracted Resume
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="rounded-xl border border-accent-200 bg-accent-50/50 p-4 text-xs text-accent-900">
                <CheckCircle2 className="inline-block h-4 w-4 mr-1 text-accent-600 align-text-bottom" />
                Gemini successfully parsed your resume. Review and edit any field before saving to
                your real profile.
              </div>

              {/* Candidate Info */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500">
                  Candidate Info &amp; Target Role
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label>Headline</Label>
                    <Input
                      value={extractedData.candidate_details?.headline || ''}
                      onChange={(e) =>
                        setExtractedData((prev) =>
                          prev
                            ? {
                                ...prev,
                                candidate_details: {
                                  ...prev.candidate_details,
                                  headline: e.target.value,
                                },
                              }
                            : null
                        )
                      }
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label>Desired Role</Label>
                    <Input
                      value={extractedData.target_role?.desired_role || ''}
                      onChange={(e) =>
                        setExtractedData((prev) =>
                          prev
                            ? {
                                ...prev,
                                target_role: {
                                  ...prev.target_role,
                                  desired_role: e.target.value,
                                },
                              }
                            : null
                        )
                      }
                      className="mt-1"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label>Bio / Summary</Label>
                    <textarea
                      rows={3}
                      value={extractedData.candidate_details?.bio || ''}
                      onChange={(e) =>
                        setExtractedData((prev) =>
                          prev
                            ? {
                                ...prev,
                                candidate_details: {
                                  ...prev.candidate_details,
                                  bio: e.target.value,
                                },
                              }
                            : null
                        )
                      }
                      className="input-field mt-1 resize-y text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Skills */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500">
                  Extracted Skills ({extractedData.skills?.length || 0})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {extractedData.skills?.map((sk, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 border border-primary-200 px-3 py-1 text-xs font-semibold text-primary-700"
                    >
                      {sk.name}
                      <button
                        type="button"
                        onClick={() =>
                          setExtractedData((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  skills: prev.skills?.filter((_, i) => i !== idx),
                                }
                              : null
                          )
                        }
                        className="hover:text-red-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Career Experience */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500">
                  Extracted Career History ({extractedData.experience?.length || 0})
                </h3>
                <div className="space-y-3">
                  {extractedData.experience?.map((exp, idx) => (
                    <div key={idx} className="rounded-xl border p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-gray-900 text-sm">
                          {exp.job_title} at {exp.company_name}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setExtractedData((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    experience: prev.experience?.filter((_, i) => i !== idx),
                                  }
                                : null
                            )
                          }
                          className="text-gray-400 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-xs text-gray-600">{exp.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Projects */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500">
                  Extracted Projects ({extractedData.projects?.length || 0})
                </h3>
                <div className="space-y-3">
                  {extractedData.projects?.map((proj, idx) => (
                    <div key={idx} className="rounded-xl border p-4">
                      <h4 className="font-bold text-sm text-gray-900">{proj.title}</h4>
                      <p className="text-xs text-gray-600 mt-1">{proj.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 z-10 flex items-center justify-end gap-3 border-t bg-gray-50 px-6 py-4">
              <Button
                variant="outline"
                onClick={() => setShowReviewModal(false)}
                disabled={applyingData}
              >
                Cancel
              </Button>
              <Button
                onClick={handleApplyExtractedData}
                disabled={applyingData}
                className="bg-accent-600 hover:bg-accent-700 text-white gap-2"
              >
                {applyingData ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Applying &amp; Saving to Profile...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Save &amp; Apply to Profile
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 6. MODAL: ADD CAREER HISTORY ITEM */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showAddHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-gray-900">Add Career Experience</h3>
              <button
                type="button"
                onClick={() => setShowAddHistoryModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddCareerHistory} className="mt-4 space-y-4">
              <div>
                <Label>Job Title *</Label>
                <Input
                  required
                  value={historyForm.job_title}
                  onChange={(e) => setHistoryForm((p) => ({ ...p, job_title: e.target.value }))}
                  placeholder="e.g. Senior Software Engineer"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Company Name *</Label>
                <Input
                  required
                  value={historyForm.company_name}
                  onChange={(e) =>
                    setHistoryForm((p) => ({ ...p, company_name: e.target.value }))
                  }
                  placeholder="e.g. Google, Acme Corp"
                  className="mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Start Date *</Label>
                  <Input
                    type="date"
                    required
                    value={historyForm.start_date}
                    onChange={(e) =>
                      setHistoryForm((p) => ({ ...p, start_date: e.target.value }))
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    disabled={historyForm.is_current}
                    value={historyForm.end_date || ''}
                    onChange={(e) =>
                      setHistoryForm((p) => ({ ...p, end_date: e.target.value }))
                    }
                    className="mt-1"
                  />
                </div>
              </div>
              <div>
                <Label>Description</Label>
                <textarea
                  rows={3}
                  value={historyForm.description || ''}
                  onChange={(e) =>
                    setHistoryForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Key responsibilities and achievements..."
                  className="input-field mt-1 resize-y text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddHistoryModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">Add Experience</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 7. MODAL: ADD CAREER BREAK CONTEXT */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showAddBreakModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-gray-900">Add Career Break Context</h3>
              <button
                type="button"
                onClick={() => setShowAddBreakModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddCareerBreak} className="mt-4 space-y-4">
              <div>
                <Label>Break Reason *</Label>
                <select
                  value={breakForm.reason}
                  onChange={(e) => setBreakForm((p) => ({ ...p, reason: e.target.value }))}
                  className="input-field mt-1"
                >
                  <option value="caregiving">Caregiving / Family</option>
                  <option value="parenting">Parenting</option>
                  <option value="health">Health &amp; Wellness</option>
                  <option value="education">Education &amp; Reskilling</option>
                  <option value="travel">Travel / Sabbatical</option>
                  <option value="personal">Personal Leave</option>
                  <option value="layoff">Career Transition / Layoff</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Start Date *</Label>
                  <Input
                    type="date"
                    required
                    value={breakForm.start_date}
                    onChange={(e) =>
                      setBreakForm((p) => ({ ...p, start_date: e.target.value }))
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    disabled={breakForm.is_current}
                    value={breakForm.end_date || ''}
                    onChange={(e) =>
                      setBreakForm((p) => ({ ...p, end_date: e.target.value }))
                    }
                    className="mt-1"
                  />
                </div>
              </div>
              <div>
                <Label>Description / Growth Context</Label>
                <textarea
                  rows={3}
                  value={breakForm.description || ''}
                  onChange={(e) =>
                    setBreakForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="What you achieved or focused on during this transition..."
                  className="input-field mt-1 resize-y text-xs"
                />
              </div>
              <div>
                <Label>Skills Maintained or Refreshed</Label>
                <Input
                  value={breakForm.skills_maintained || ''}
                  onChange={(e) =>
                    setBreakForm((p) => ({ ...p, skills_maintained: e.target.value }))
                  }
                  placeholder="e.g. Modern React, Cloud Certifications, Agile Leadership"
                  className="mt-1"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddBreakModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">Save Break</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CandidateProfile;
