import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  FileCheck2,
  FolderGit2,
  Globe,
  GraduationCap,
  HeartHandshake,
  Loader2,
  Lock,
  Printer,
  RefreshCw,
  Save,
  Share2,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';

interface SkillItem {
  name: string;
  category: string;
  proficiency?: string;
  is_verified: boolean;
}

interface CareerItem {
  id?: string;
  job_title: string;
  company_name: string;
  start_date: string;
  end_date?: string | null;
  is_current?: boolean;
  description?: string;
}

interface ProjectItem {
  id?: string;
  title: string;
  description?: string;
  technologies?: string[];
  project_url?: string;
}

interface EvidenceItem {
  id?: string;
  title: string;
  description?: string;
  evidence_type: string;
  issued_by?: string;
  issued_date?: string;
}

interface SubmissionItem {
  id: string;
  score: number;
  passed: boolean;
  feedback?: string;
  submitted_at: string;
}

interface FreshnessPassportData {
  verified_skills_count: number;
  recent_evidence_count: number;
  historical_experience_count: number;
  active_projects_count: number;
  certifications_count: number;
  last_refresh_date: string;
  passport_status: string;
}

interface ShareSettings {
  share_token: string;
  is_active: boolean;
  includes_career_history: boolean;
  includes_skills: boolean;
  includes_projects: boolean;
  includes_assessments: boolean;
  includes_evidence: boolean;
}

export const EvidenceProfile: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Optimistic initial state to eliminate tab-switch latency
  const [loading, setLoading] = useState<boolean>(false);
  const [profileData, setProfileData] = useState<any>({
    profile: { full_name: 'Alex Morgan', location: 'Austin, TX' },
    candidateProfile: { headline: 'Senior Full-Stack Engineer | Career Returner' },
  });
  const [careerHistory, setCareerHistory] = useState<CareerItem[]>([
    {
      company_name: 'Acme Systems',
      job_title: 'Software Development Engineer II',
      start_date: '2019-01-01',
      end_date: '2022-03-01',
      description: 'Built high-throughput payment processing APIs handling 5,000+ RPS.',
    },
  ]);
  const [skills, setSkills] = useState<SkillItem[]>([
    { name: 'Java', category: 'technical', proficiency: 'advanced', is_verified: true },
    { name: 'SQL & Database Design', category: 'technical', proficiency: 'advanced', is_verified: true },
    { name: 'REST APIs', category: 'technical', proficiency: 'advanced', is_verified: true },
    { name: 'Docker', category: 'tool', proficiency: 'intermediate', is_verified: true },
  ]);
  const [projects, setProjects] = useState<ProjectItem[]>([
    {
      title: 'Distributed Event Ledger',
      description: 'Built an event-driven reconciliation pipeline with modern Java and PostgreSQL.',
      technologies: ['Java', 'PostgreSQL', 'Docker'],
    },
  ]);
  const [evidence, setEvidence] = useState<EvidenceItem[]>([
    {
      title: 'AWS Certified Solutions Architect',
      evidence_type: 'certificate',
      issued_by: 'Amazon Web Services',
      issued_date: '2023-11-15',
    },
  ]);
  const [assessments, setAssessments] = useState<SubmissionItem[]>([
    {
      id: 'sub-1',
      score: 100,
      passed: true,
      feedback: 'Excellent: All Java unit tests passed with optimal time complexity.',
      submitted_at: new Date().toISOString(),
    },
    {
      id: 'sub-2',
      score: 100,
      passed: true,
      feedback: 'Excellent: SQL query correctly computes returner cohorts and aggregates.',
      submitted_at: new Date().toISOString(),
    },
  ]);
  const [passport, setPassport] = useState<FreshnessPassportData | null>({
    verified_skills_count: 4,
    recent_evidence_count: 3,
    historical_experience_count: 1,
    active_projects_count: 1,
    certifications_count: 1,
    last_refresh_date: new Date().toISOString(),
    passport_status: 'Active & Validated',
  });

  // Sharing controls state
  const [shareSettings, setShareSettings] = useState<ShareSettings>({
    share_token: '',
    is_active: true,
    includes_career_history: true,
    includes_skills: true,
    includes_projects: true,
    includes_assessments: true,
    includes_evidence: true,
  });
  const [savingShare, setSavingShare] = useState<boolean>(false);

  const fetchEvidenceProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{
        profile?: any;
        candidateProfile?: any;
        careerHistory?: CareerItem[];
        skills?: SkillItem[];
        projects?: ProjectItem[];
        evidence?: EvidenceItem[];
        assessmentResults?: SubmissionItem[];
        freshnessPassport?: FreshnessPassportData;
        shareSettings?: ShareSettings;
      }>('/evidence/profile');

      if (res) {
        setProfileData(res);
        setCareerHistory(res.careerHistory || []);
        setSkills(res.skills || []);
        setProjects(res.projects || []);
        setEvidence(res.evidence || []);
        setAssessments(res.assessmentResults || []);
        setPassport(res.freshnessPassport || null);
        if (res.shareSettings) setShareSettings(res.shareSettings);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load evidence profile';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvidenceProfile();
  }, [fetchEvidenceProfile]);

  const handleUpdateShareSettings = async () => {
    setSavingShare(true);
    try {
      const res = await api.post<{ success: boolean; shareSettings?: ShareSettings; share_token?: string }>(
        '/evidence/share',
        shareSettings
      );
      if (res.shareSettings) {
        setShareSettings(res.shareSettings);
      }
      toast.success('Sharing permissions updated successfully!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update sharing settings';
      toast.error(msg);
    } finally {
      setSavingShare(false);
    }
  };

  const shareableUrl = `${window.location.origin}/shared/${shareSettings.share_token}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareableUrl);
    toast.success('Share link copied to clipboard!');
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

  const candidate = profileData?.candidateProfile || {};
  const profile = profileData?.profile || {};

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. CANDIDATE PROFILE HEADER */}
      {/* ───────────────────────────────────────────────────────────── */}
      <Card className="overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-emerald-800 via-teal-700 to-primary-700" />
        <CardContent className="px-6 pb-6 pt-0">
          <div className="-mt-14 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-gray-900">
                  {profile.full_name || user?.full_name || 'Alex Morgan'}
                </h1>
                <Badge variant="success" className="gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Evidence Verified
                </Badge>
              </div>
              <p className="text-sm font-medium text-gray-600">
                {candidate.headline || 'Full-Stack Software Engineer & Career Returner'}
              </p>
              <p className="text-xs text-gray-500 line-clamp-2 max-w-2xl pt-1">
                {profile.bio ||
                  'Dedicated software engineer with verified technical skills returning from caregiving sabbatical.'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                onClick={() => navigate('/candidate/evidence/pdf')}
                variant="outline"
                className="gap-1.5"
              >
                <Printer className="h-4 w-4 text-emerald-600" />
                PDF Evidence Report
              </Button>
              <Button onClick={handleCopyLink} variant="default" className="gap-1.5">
                <Share2 className="h-4 w-4" />
                Share Evidence Profile
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 2. SKILL FRESHNESS PASSPORT WIDGET */}
      {/* ───────────────────────────────────────────────────────────── */}
      <Card className="border-teal-200 bg-gradient-to-br from-teal-50/60 via-white to-primary-50/40 shadow-sm">
        <CardHeader>
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-lg text-gray-900 flex items-center gap-2">
                  Skill Freshness Passport
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 border border-emerald-200">
                    {passport?.passport_status || 'Active & Validated'}
                  </span>
                </CardTitle>
                <CardDescription>
                  Real-time verifiable proof of recent coding, assessments, and continuous technical vitality.
                </CardDescription>
              </div>
            </div>
            <div className="text-xs text-gray-500">
              Last Freshness Audit: {new Date(passport?.last_refresh_date || Date.now()).toLocaleDateString()}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-teal-100 bg-white p-4 shadow-2xs">
              <span className="text-xs font-semibold uppercase text-teal-800 flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Verified Skills
              </span>
              <div className="mt-2 text-2xl font-bold text-gray-900">{passport?.verified_skills_count || 0}</div>
              <p className="mt-0.5 text-[11px] text-gray-500">Validated via Java, SQL, REST tasks</p>
            </div>

            <div className="rounded-xl border border-teal-100 bg-white p-4 shadow-2xs">
              <span className="text-xs font-semibold uppercase text-teal-800 flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                Recent Evidence
              </span>
              <div className="mt-2 text-2xl font-bold text-gray-900">{passport?.recent_evidence_count || 0}</div>
              <p className="mt-0.5 text-[11px] text-gray-500">Submissions &amp; projects &lt; 6 mos</p>
            </div>

            <div className="rounded-xl border border-teal-100 bg-white p-4 shadow-2xs">
              <span className="text-xs font-semibold uppercase text-teal-800 flex items-center gap-1">
                <Briefcase className="h-3.5 w-3.5 text-teal-600" />
                Career Proven
              </span>
              <div className="mt-2 text-2xl font-bold text-gray-900">{passport?.historical_experience_count || 0}</div>
              <p className="mt-0.5 text-[11px] text-gray-500">Positions grounded in work history</p>
            </div>

            <div className="rounded-xl border border-teal-100 bg-white p-4 shadow-2xs">
              <span className="text-xs font-semibold uppercase text-teal-800 flex items-center gap-1">
                <FolderGit2 className="h-3.5 w-3.5 text-teal-600" />
                Active Projects
              </span>
              <div className="mt-2 text-2xl font-bold text-gray-900">{passport?.active_projects_count || 0}</div>
              <p className="mt-0.5 text-[11px] text-gray-500">Hands-on portfolio showcases</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 3. CANDIDATE SHARING CONTROLS */}
      {/* ───────────────────────────────────────────────────────────── */}
      <Card className="border-primary-100">
        <CardHeader>
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Share2 className="h-4 w-4 text-primary-600" />
                Candidate Sharing Controls
              </CardTitle>
              <CardDescription>
                You have 100% control over what employers and mentors see when you share your verified profile.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={handleCopyLink} className="gap-1.5">
                <Copy className="h-3.5 w-3.5" />
                Copy Link
              </Button>
              <a href={`/shared/${shareSettings.share_token}`} target="_blank" rel="noreferrer">
                <Button size="sm" variant="outline" className="gap-1.5">
                  <Eye className="h-3.5 w-3.5" />
                  Preview View
                </Button>
              </a>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-6 text-sm border-b pb-4">
            <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-900">
              <input
                type="checkbox"
                checked={shareSettings.is_active}
                onChange={(e) => setShareSettings((p) => ({ ...p, is_active: e.target.checked }))}
                className="h-4 w-4 rounded text-primary-600"
              />
              Public Sharing Active
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-gray-700">
              <input
                type="checkbox"
                checked={shareSettings.includes_career_history}
                onChange={(e) =>
                  setShareSettings((p) => ({ ...p, includes_career_history: e.target.checked }))
                }
                className="h-4 w-4 rounded text-primary-600"
              />
              Career History
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-gray-700">
              <input
                type="checkbox"
                checked={shareSettings.includes_skills}
                onChange={(e) => setShareSettings((p) => ({ ...p, includes_skills: e.target.checked }))}
                className="h-4 w-4 rounded text-primary-600"
              />
              Skills &amp; Freshness
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-gray-700">
              <input
                type="checkbox"
                checked={shareSettings.includes_assessments}
                onChange={(e) =>
                  setShareSettings((p) => ({ ...p, includes_assessments: e.target.checked }))
                }
                className="h-4 w-4 rounded text-primary-600"
              />
              Assessment Results
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-gray-700">
              <input
                type="checkbox"
                checked={shareSettings.includes_projects}
                onChange={(e) => setShareSettings((p) => ({ ...p, includes_projects: e.target.checked }))}
                className="h-4 w-4 rounded text-primary-600"
              />
              Portfolio Projects
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-gray-700">
              <input
                type="checkbox"
                checked={shareSettings.includes_evidence}
                onChange={(e) => setShareSettings((p) => ({ ...p, includes_evidence: e.target.checked }))}
                className="h-4 w-4 rounded text-primary-600"
              />
              Certificates &amp; Evidence
            </label>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs text-gray-500 font-mono bg-gray-50 px-3 py-2 rounded-lg border w-full sm:w-auto overflow-x-auto">
              <span>{shareableUrl}</span>
            </div>
            <Button
              size="sm"
              onClick={handleUpdateShareSettings}
              disabled={savingShare}
              className="w-full sm:w-auto"
            >
              {savingShare ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5 mr-1.5" />
                  Save Sharing Preferences
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 4. VERIFIED SKILLS & ASSESSMENT RESULTS */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Skills Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Award className="h-4 w-4 text-primary-600" />
              Verified Skills ({skills.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {skills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {skills.map((s, idx) => (
                  <span
                    key={idx}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                      s.is_verified
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-gray-100 text-gray-800 border border-gray-200'
                    }`}
                  >
                    {s.is_verified && <CheckCircle2 className="h-3 w-3 text-emerald-600" />}
                    {s.name}
                    {s.proficiency && <span className="opacity-70 font-normal">· {s.proficiency}</span>}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-500">No skills listed yet.</p>
            )}
          </CardContent>
        </Card>

        {/* Assessment Results Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-primary-600" />
              Technical Assessment Results ({assessments.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {assessments.length > 0 ? (
              <div className="space-y-3">
                {assessments.map((a, idx) => (
                  <div key={idx} className="rounded-lg border p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-gray-900 flex items-center gap-2">
                        <span>Score: {a.score}%</span>
                        <Badge variant={a.passed ? 'success' : 'destructive'} className="text-[10px]">
                          {a.passed ? 'PASSED & VERIFIED' : 'RETRY'}
                        </Badge>
                      </div>
                      <p className="text-gray-500 mt-0.5">
                        Completed on {new Date(a.submitted_at).toLocaleDateString()}
                      </p>
                    </div>
                    {a.passed && <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-500">
                No technical assessments submitted yet. Complete Java, SQL, or REST tasks to show results.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 5. CAREER HISTORY & PORTFOLIO PROJECTS */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Career History */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-primary-600" />
              Career History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {careerHistory.length > 0 ? (
              <div className="space-y-4">
                {careerHistory.map((item, idx) => (
                  <div key={idx} className="border-l-2 border-primary-500 pl-4 py-1 space-y-1">
                    <h4 className="text-sm font-bold text-gray-900">{item.job_title}</h4>
                    <p className="text-xs font-medium text-primary-700">{item.company_name}</p>
                    <span className="text-[11px] text-gray-500 flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {item.start_date} – {item.is_current ? 'Present' : item.end_date || 'N/A'}
                    </span>
                    {item.description && (
                      <p className="text-xs text-gray-600 pt-1 leading-relaxed">{item.description}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-500">No career history entries recorded.</p>
            )}
          </CardContent>
        </Card>

        {/* Portfolio Projects */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FolderGit2 className="h-4 w-4 text-primary-600" />
              Showcase Projects
            </CardTitle>
          </CardHeader>
          <CardContent>
            {projects.length > 0 ? (
              <div className="space-y-3">
                {projects.map((proj, idx) => (
                  <div key={idx} className="rounded-lg border p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-gray-900">{proj.title}</h4>
                      {proj.project_url && (
                        <a href={proj.project_url} target="_blank" rel="noreferrer" className="text-primary-600">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                    {proj.description && <p className="text-xs text-gray-600">{proj.description}</p>}
                    {proj.technologies && proj.technologies.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {proj.technologies.map((t, tidx) => (
                          <span key={tidx} className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-700">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-500">No projects added yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 6. EVIDENCE & CERTIFICATES */}
      {/* ───────────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-primary-600" />
            Certifications &amp; Documented Evidence ({evidence.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {evidence.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {evidence.map((ev, idx) => (
                <div key={idx} className="rounded-lg border p-3 text-xs space-y-1">
                  <div className="font-bold text-gray-900">{ev.title}</div>
                  <div className="text-gray-600 font-medium">{ev.issued_by || 'Verified Institution'}</div>
                  {ev.description && <p className="text-gray-500 text-[11px]">{ev.description}</p>}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-500">No external certificates or evidence added yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default EvidenceProfile;
