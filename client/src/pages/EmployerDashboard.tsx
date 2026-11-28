import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  FileText,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';

interface EmployerProfileData {
  company_name?: string;
  industry?: string;
  headquarters?: string;
  profile_views?: number;
  returnship_program?: boolean;
  has_returnship_program?: boolean;
}

interface JobItem {
  id: string;
  title?: string;
  location?: string;
  remote_type?: string;
  employment_type?: string;
  status?: string;
  is_active?: boolean;
  is_returnship?: boolean;
  applications_count?: number;
  applicant_count?: number;
  created_at?: string;
}

interface NotificationItem {
  id: string;
  title?: string;
  message?: string;
  content?: string;
  is_read?: boolean;
  read?: boolean;
  created_at?: string;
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

const getJobStatusBadge = (job: JobItem) => {
  const status = (job.status || (job.is_active === false ? 'closed' : 'active')).toLowerCase();
  if (status === 'active' || status === 'open' || status === 'published') {
    return { label: 'Active', classes: 'bg-accent-100 text-accent-700', dot: 'bg-accent-500' };
  }
  if (status === 'paused' || status === 'draft') {
    return { label: status, classes: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' };
  }
  return { label: status, classes: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' };
};

const EmployerDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<EmployerProfileData | null>(null);
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [applicationsCount, setApplicationsCount] = useState<number>(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const userRecord = (user ?? {}) as Record<string, unknown>;
  const companyName =
    profile?.company_name ||
    (userRecord.company_name as string) ||
    (userRecord.companyName as string) ||
    (userRecord.full_name as string) ||
    (userRecord.name as string) ||
    'Your Company';

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [profileRes, jobsRes, applicationsRes, notificationsRes] = await Promise.allSettled([
        api.get('/employers/profile'),
        api.get('/jobs/my'),
        api.get('/applications/employer'),
        api.get('/notifications'),
      ]);

      if (profileRes.status === 'rejected') {
        const status = (profileRes.reason as { status?: number })?.status;
        if (status && status !== 404) {
          throw profileRes.reason;
        }
      }

      const parsedProfile =
        profileRes.status === 'fulfilled'
          ? unwrapData<EmployerProfileData>(profileRes.value)
          : null;
      setProfile(parsedProfile);

      let parsedJobs: JobItem[] = [];
      if (jobsRes.status === 'fulfilled') {
        parsedJobs = unwrapArray<JobItem>(jobsRes.value, ['jobs']);
      } else {
        // Fallback if backend exposes /employers/jobs instead of /jobs/my
        try {
          const fallbackJobsRes = await api.get('/employers/jobs');
          parsedJobs = unwrapArray<JobItem>(fallbackJobsRes, ['jobs']);
        } catch {
          parsedJobs = [];
        }
      }
      setJobs(parsedJobs);

      if (applicationsRes.status === 'fulfilled') {
        const apps = unwrapArray<Record<string, unknown>>(applicationsRes.value, ['applications']);
        setApplicationsCount(apps.length);
      } else {
        const sumFromJobs = parsedJobs.reduce(
          (acc, j) => acc + (j.applications_count ?? j.applicant_count ?? 0),
          0
        );
        setApplicationsCount(sumFromJobs);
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
        err instanceof Error ? err.message : 'Unable to load employer dashboard right now.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const activeJobs = useMemo(
    () =>
      jobs.filter((job) => {
        const status = (job.status || '').toLowerCase();
        return (
          status === 'active' ||
          status === 'open' ||
          status === 'published' ||
          (job.status === undefined && job.is_active !== false)
        );
      }),
    [jobs]
  );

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
        <div className="card animate-pulse p-6">
          <div className="h-7 w-72 rounded-lg bg-slate-200" />
          <div className="mt-3 h-4 w-96 max-w-full rounded bg-slate-200" />
        </div>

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
          </div>
        </div>
      </div>
    );
  }

  const statsCards = [
    {
      label: 'Jobs Posted',
      value: jobs.length,
      icon: Briefcase,
      color: 'bg-primary-50 text-primary-600',
    },
    {
      label: 'Active Jobs',
      value: activeJobs.length,
      icon: CheckCircle2,
      color: 'bg-accent-50 text-accent-600',
    },
    {
      label: 'Total Applications',
      value: applicationsCount,
      icon: FileText,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Profile Views',
      value: profile?.profile_views ?? 0,
      icon: Eye,
      color: 'bg-amber-50 text-amber-600',
    },
  ];

  const hasReturnshipProgram = Boolean(
    profile?.returnship_program ?? profile?.has_returnship_program
  );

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

      {/* Welcome Header */}
      <div className="card p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700">
                <Building2 className="h-3.5 w-3.5" />
                Employer Hub
              </span>
              {hasReturnshipProgram && (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent-50 px-3 py-1 text-xs font-semibold text-accent-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Returnship Partner
                </span>
              )}
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              Welcome, {companyName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {profile?.industry || profile?.headquarters
                ? [profile?.industry, profile?.headquarters].filter(Boolean).join(' · ')
                : 'Manage your returnship openings, review applicants, and discover vetted returners.'}
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/employer/jobs/new')}
              className="btn-primary inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Post New Job
            </button>
            <button
              type="button"
              onClick={() => navigate('/employer/applications')}
              className="btn-secondary inline-flex items-center gap-2"
            >
              <Users className="h-4 w-4" />
              View Applications
            </button>
            <button
              type="button"
              onClick={() => navigate('/employer/candidates')}
              className="btn-secondary inline-flex items-center gap-2"
            >
              <Search className="h-4 w-4" />
              Search Candidates
            </button>
          </div>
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
        {/* Active Jobs List (2 cols) */}
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <Briefcase className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Your Job Postings</h2>
                <p className="text-xs text-slate-500">
                  Active and recent returnship &amp; full-time roles
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/employer/jobs')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700"
            >
              Manage All
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {jobs.length > 0 ? (
            <div className="mt-5 space-y-3">
              {jobs.slice(0, 5).map((job) => {
                const badge = getJobStatusBadge(job);
                const appCount = job.applications_count ?? job.applicant_count ?? 0;

                return (
                  <div
                    key={job.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-primary-200 hover:bg-slate-50/60 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-bold text-slate-900">
                          {job.title || 'Untitled Position'}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${badge.classes}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                        {job.is_returnship && (
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                            Returnship
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        {(job.location || job.remote_type) && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {job.location || job.remote_type}
                          </span>
                        )}
                        {job.employment_type && <span>{job.employment_type}</span>}
                        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                          <Users className="h-3.5 w-3.5 text-primary-600" />
                          {appCount} {appCount === 1 ? 'applicant' : 'applicants'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/employer/jobs/${job.id}`)}
                      className="btn-secondary shrink-0 px-3.5 py-1.5 text-xs"
                    >
                      View Details
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
              <Briefcase className="mx-auto h-9 w-9 text-slate-400" />
              <h3 className="mt-3 text-sm font-semibold text-slate-800">No jobs posted yet</h3>
              <p className="mt-1 text-xs text-slate-500">
                Publish your first role or returnship cohort to start receiving AI-matched
                candidate applications.
              </p>
              <button
                type="button"
                onClick={() => navigate('/employer/jobs/new')}
                className="btn-primary mt-4 inline-flex items-center gap-1.5 text-xs"
              >
                <Plus className="h-4 w-4" />
                Post Your First Job
              </button>
            </div>
          )}
        </div>

        {/* Recent Notifications */}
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
                        {item.title || 'Activity'}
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
                <p className="mt-2 text-sm font-medium text-slate-700">No recent notifications</p>
                <p className="mt-1 text-xs text-slate-500">
                  Updates on new candidate applications and matches will show up here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployerDashboard;
