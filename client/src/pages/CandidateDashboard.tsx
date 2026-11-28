import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Bell,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FolderGit2,
  HeartHandshake,
  Plus,
  RefreshCw,
  Sparkles,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';

interface CandidateProfileData {
  headline?: string;
  bio?: string;
  location?: string;
  years_of_experience?: number | null;
  education?: string;
  desired_role?: string;
  salary_min?: number | null;
  salary_max?: number | null;
  availability?: string;
  remote_preference?: string;
  linkedin_url?: string;
  portfolio_url?: string;
  career_break_reason?: string;
  career_break_duration?: string;
  profile_views?: number;
  skills?: SkillItem[];
  projects?: ProjectItem[];
  assessments?: unknown[];
}

interface SkillItem {
  id?: string;
  name?: string;
  skill_name?: string;
  proficiency?: string;
  level?: string;
  years?: number;
  verified?: boolean;
}

interface ProjectItem {
  id?: string;
  title?: string;
  name?: string;
  description?: string;
}

interface NotificationItem {
  id: string;
  title?: string;
  message?: string;
  content?: string;
  is_read?: boolean;
  read?: boolean;
  created_at?: string;
  type?: string;
}

const unwrapData = <T,>(res: unknown): T | null => {
  if (!res || typeof res !== 'object') return null;
  const obj = res as Record<string, unknown>;
  return ((obj.data ?? obj.profile ?? obj) as T) || null;
};

const unwrapArray = <T,>(res: unknown, keys: string[]): T[] => {
  if (Array.isArray(res)) return res as T[];
  if (!res || typeof res !== 'object') return [];
  const obj = res as Record<string, unknown>;
  for (const key of keys) {
    if (Array.isArray(obj[key])) return obj[key] as T[];
  }
  if (Array.isArray(obj.data)) return obj.data as T[];
  return [];
};

const formatRelativeDate = (iso?: string): string => {
  if (!iso) return 'Just now';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
};

const CandidateDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<CandidateProfileData | null>(null);
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [assessmentsCount, setAssessmentsCount] = useState<number>(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const userRecord = (user ?? {}) as Record<string, unknown>;
  const displayName =
    (userRecord.full_name as string) ||
    (userRecord.fullName as string) ||
    (userRecord.name as string) ||
    (userRecord.email as string)?.split('@')[0] ||
    'Returner';

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [profileRes, skillsRes, projectsRes, assessmentsRes, notificationsRes] =
        await Promise.allSettled([
          api.get('/candidates/profile'),
          api.get('/candidates/skills'),
          api.get('/candidates/projects'),
          api.get('/assessments'),
          api.get('/notifications'),
        ]);

      if (profileRes.status === 'rejected') {
        const reason = profileRes.reason;
        const status = (reason as { status?: number })?.status;
        if (status && status !== 404) {
          throw reason;
        }
      }

      const parsedProfile =
        profileRes.status === 'fulfilled'
          ? unwrapData<CandidateProfileData>(profileRes.value)
          : null;
      setProfile(parsedProfile);

      const parsedSkills =
        skillsRes.status === 'fulfilled'
          ? unwrapArray<SkillItem>(skillsRes.value, ['skills'])
          : parsedProfile?.skills || [];
      setSkills(parsedSkills);

      const parsedProjects =
        projectsRes.status === 'fulfilled'
          ? unwrapArray<ProjectItem>(projectsRes.value, ['projects'])
          : parsedProfile?.projects || [];
      setProjects(parsedProjects);

      if (assessmentsRes.status === 'fulfilled') {
        const list = unwrapArray<Record<string, unknown>>(assessmentsRes.value, [
          'assessments',
          'attempts',
          'results',
        ]);
        const completedCount = list.filter(
          (item) => item.status === 'completed' || item.score !== undefined || item.completed_at
        ).length;
        setAssessmentsCount(completedCount > 0 ? completedCount : list.length);
      } else if (Array.isArray(parsedProfile?.assessments)) {
        setAssessmentsCount(parsedProfile.assessments.length);
      } else {
        setAssessmentsCount(0);
      }

      if (notificationsRes.status === 'fulfilled') {
        const parsedNotifications = unwrapArray<NotificationItem>(notificationsRes.value, [
          'notifications',
        ]);
        setNotifications(parsedNotifications.slice(0, 6));
      } else {
        setNotifications([]);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to load dashboard data right now.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const profileCompletion = useMemo(() => {
    const checks: { label: string; filled: boolean }[] = [
      { label: 'Headline', filled: Boolean(profile?.headline?.trim()) },
      { label: 'Bio / Summary', filled: Boolean(profile?.bio?.trim()) },
      { label: 'Location', filled: Boolean(profile?.location?.trim()) },
      { label: 'Desired Role', filled: Boolean(profile?.desired_role?.trim()) },
      {
        label: 'Experience',
        filled:
          profile?.years_of_experience !== undefined && profile?.years_of_experience !== null,
      },
      { label: 'Education', filled: Boolean(profile?.education?.trim()) },
      { label: 'Availability', filled: Boolean(profile?.availability?.trim()) },
      { label: 'Remote Preference', filled: Boolean(profile?.remote_preference?.trim()) },
      {
        label: 'Career Break Context',
        filled: Boolean(
          profile?.career_break_reason?.trim() || profile?.career_break_duration?.trim()
        ),
      },
      { label: 'At least 1 Skill', filled: skills.length > 0 },
    ];

    const completed = checks.filter((c) => c.filled).length;
    const percentage = Math.round((completed / checks.length) * 100);
    const missing = checks.filter((c) => !c.filled).map((c) => c.label);

    return { percentage, missing };
  }, [profile, skills.length]);

  const handleMarkNotificationRead = async (notification: NotificationItem) => {
    if (notification.is_read || notification.read) return;
    try {
      await api.put(`/notifications/${notification.id}/read`, {});
      setNotifications((prev) =>
        prev.map((item) =>
          item.id === notification.id ? { ...item, is_read: true, read: true } : item
        )
      );
    } catch {
      // Silently ignore if endpoint differs
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* Skeleton Header */}
        <div className="card animate-pulse p-6">
          <div className="h-7 w-64 rounded-lg bg-slate-200" />
          <div className="mt-3 h-4 w-96 max-w-full rounded bg-slate-200" />
          <div className="mt-6 h-3 w-full rounded-full bg-slate-200" />
        </div>

        {/* Skeleton Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="card animate-pulse p-5">
              <div className="flex items-center justify-between">
                <div className="h-4 w-24 rounded bg-slate-200" />
                <div className="h-9 w-9 rounded-lg bg-slate-200" />
              </div>
              <div className="mt-4 h-8 w-16 rounded bg-slate-200" />
            </div>
          ))}
        </div>

        {/* Skeleton Main Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="card animate-pulse space-y-4 p-6 lg:col-span-2">
            <div className="h-5 w-40 rounded bg-slate-200" />
            <div className="h-20 rounded-lg bg-slate-200" />
            <div className="h-20 rounded-lg bg-slate-200" />
          </div>
          <div className="card animate-pulse space-y-4 p-6">
            <div className="h-5 w-40 rounded bg-slate-200" />
            <div className="h-14 rounded-lg bg-slate-200" />
            <div className="h-14 rounded-lg bg-slate-200" />
            <div className="h-14 rounded-lg bg-slate-200" />
          </div>
        </div>
      </div>
    );
  }

  const hasCareerBreak = Boolean(
    profile?.career_break_reason?.trim() || profile?.career_break_duration?.trim()
  );

  const statsCards = [
    {
      label: 'Skills Added',
      value: skills.length,
      icon: Wrench,
      color: 'bg-primary-50 text-primary-600',
    },
    {
      label: 'Projects',
      value: projects.length,
      icon: FolderGit2,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Assessments Taken',
      value: assessmentsCount,
      icon: ClipboardCheck,
      color: 'bg-accent-50 text-accent-600',
    },
    {
      label: 'Profile Views',
      value: profile?.profile_views ?? 0,
      icon: Eye,
      color: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Error Banner */}
      {error && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-sm">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchDashboardData}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-red-700 shadow-sm hover:bg-red-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Welcome & Profile Completion */}
      <div className="card overflow-hidden p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700">
              <Sparkles className="h-3.5 w-3.5" />
              Candidate Workspace
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              Welcome back, {displayName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {profile?.headline ||
                'Complete your profile and skill assessments to stand out to returnship employers.'}
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/candidate/profile')}
              className="btn-primary inline-flex items-center gap-2"
            >
              <UserCheck className="h-4 w-4" />
              Update Profile
            </button>
            <button
              type="button"
              onClick={() => navigate('/candidate/assessments')}
              className="btn-secondary inline-flex items-center gap-2"
            >
              <ClipboardCheck className="h-4 w-4" />
              Take Assessment
            </button>
            <button
              type="button"
              onClick={() => navigate('/candidate/projects')}
              className="btn-secondary inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Project
            </button>
          </div>
        </div>

        {/* Profile Completion Bar */}
        <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-slate-800">Profile Completion</span>
            <span className="font-bold text-primary-600">{profileCompletion.percentage}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary-600 to-accent-500 transition-all duration-500"
              style={{ width: `${profileCompletion.percentage}%` }}
            />
          </div>
          {profileCompletion.missing.length > 0 ? (
            <p className="mt-2 text-xs text-slate-600">
              Next to complete:{' '}
              <span className="font-medium text-slate-800">
                {profileCompletion.missing.slice(0, 3).join(', ')}
                {profileCompletion.missing.length > 3
                  ? ` +${profileCompletion.missing.length - 3} more`
                  : ''}
              </span>
            </p>
          ) : (
            <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Your profile is 100% complete and ready for top returnship matches!
            </p>
          )}
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statsCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card p-5 transition hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-600">{stat.label}</span>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 text-3xl font-extrabold text-slate-900">{stat.value}</div>
            </div>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Career Break Summary + Skills Overview */}
        <div className="space-y-6 lg:col-span-2">
          {/* Career Break Summary Card */}
          <div className="card p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
                  <HeartHandshake className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Career Break Summary</h2>
                  <p className="text-xs text-slate-500">
                    Share your break transparently with supportive employers
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/candidate/profile')}
                className="text-xs font-semibold text-primary-600 hover:text-primary-700"
              >
                {hasCareerBreak ? 'Edit' : 'Add Details'}
              </button>
            </div>

            {hasCareerBreak ? (
              <div className="mt-4 grid gap-4 rounded-xl border border-accent-100 bg-accent-50/40 p-4 sm:grid-cols-2">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Break Reason
                  </span>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {profile?.career_break_reason || 'Not specified'}
                  </p>
                </div>
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Duration
                  </span>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    <Clock className="h-4 w-4 text-accent-600" />
                    {profile?.career_break_duration || 'Not specified'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                You haven&apos;t added your career break context yet. Sharing your break reason and
                duration helps AI matching surface returnship-friendly roles.
              </div>
            )}
          </div>

          {/* Skills Overview Section */}
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Top Skills Overview</h2>
                  <p className="text-xs text-slate-500">
                    Skills highlighted on your candidate profile
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/candidate/profile')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700"
              >
                Manage Skills
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {skills.length > 0 ? (
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {skills.slice(0, 6).map((skill, idx) => {
                  const skillName = skill.name || skill.skill_name || `Skill ${idx + 1}`;
                  const proficiency = skill.proficiency || skill.level || 'Intermediate';
                  return (
                    <div
                      key={skill.id || `${skillName}-${idx}`}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-slate-900">
                          {skillName}
                        </div>
                        {skill.years !== undefined && (
                          <div className="text-xs text-slate-500">{skill.years} yrs exp.</div>
                        )}
                      </div>
                      <span
                        className={`ml-3 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          skill.verified
                            ? 'bg-accent-100 text-accent-700'
                            : 'bg-primary-100 text-primary-700'
                        }`}
                      >
                        {skill.verified ? 'Verified' : proficiency}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                <Briefcase className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm font-medium text-slate-700">No skills added yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Add your core technical and leadership skills or verify them via assessments.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/candidate/assessments')}
                  className="btn-secondary mt-4 inline-flex items-center gap-1.5 text-xs"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Take a Skill Assessment
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Recent Notifications */}
        <div className="card flex flex-col p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Bell className="h-4 w-4" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Notifications</h2>
            </div>
            {notifications.some((n) => !n.is_read && !n.read) && (
              <span className="rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-semibold text-primary-700">
                {notifications.filter((n) => !n.is_read && !n.read).length} new
              </span>
            )}
          </div>

          <div className="mt-5 flex-1 space-y-3">
            {notifications.length > 0 ? (
              notifications.map((item) => {
                const isUnread = !item.is_read && !item.read;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleMarkNotificationRead(item)}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      isUnread
                        ? 'border-primary-200 bg-primary-50/50 hover:bg-primary-50'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {item.title || 'Update'}
                      </span>
                      {isUnread && (
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary-600" />
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {item.message || item.content || ''}
                    </p>
                    <div className="mt-2 text-[11px] text-slate-400">
                      {formatRelativeDate(item.created_at)}
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="flex h-full min-h-[200px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                <Bell className="h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm font-medium text-slate-700">All caught up!</p>
                <p className="mt-1 text-xs text-slate-500">
                  Notifications about job matches, assessments, and messages will appear here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CandidateDashboard;
