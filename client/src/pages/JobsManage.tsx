import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  Users,
  Eye,
} from 'lucide-react';
import { api } from '../lib/api';

interface JobItem {
  id: string;
  title?: string;
  location?: string;
  job_type?: string;
  experience_level?: string;
  status?: string;
  is_active?: boolean;
  applications_count?: number;
  applicant_count?: number;
  created_at?: string;
  is_returnship?: boolean;
}

const JobsManage: React.FC = () => {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ jobs?: JobItem[] } | JobItem[]>('/employers/jobs');
      const list = Array.isArray(res) ? res : (res as any)?.jobs || [];
      setJobs(list);
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleToggleActive = async (job: JobItem) => {
    try {
      await api.put(`/employers/jobs/${job.id}`, { is_active: !job.is_active });
      setJobs((prev) => prev.map((j) => j.id === job.id ? { ...j, is_active: !j.is_active } : j));
      toast.success(`Job ${!job.is_active ? 'activated' : 'paused'}.`);
    } catch {
      toast.error('Could not update job status.');
    }
  };

  const handleDelete = async (jobId: string) => {
    if (!confirm('Delete this job? This cannot be undone.')) return;
    try {
      await api.delete(`/employers/jobs/${jobId}`);
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      toast.success('Job deleted.');
    } catch {
      toast.error('Could not delete job.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate('/employer/dashboard')}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Manage All Jobs</h1>
            <p className="text-sm text-slate-500">{jobs.length} job{jobs.length !== 1 ? 's' : ''} posted</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('/employer/jobs/new')}
          className="btn-primary inline-flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Post New Job
        </button>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-primary-600" />
        </div>
      ) : jobs.length > 0 ? (
        <div className="space-y-3">
          {jobs.map((job) => {
            const appCount = job.applications_count ?? job.applicant_count ?? 0;
            const isActive = job.is_active !== false && job.status !== 'closed';
            return (
              <div key={job.id} className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{job.title || 'Untitled Position'}</h3>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {isActive ? 'Active' : 'Paused'}
                    </span>
                    {job.is_returnship && (
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">Returnship</span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    {job.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{job.location}</span>}
                    {job.job_type && <span>{job.job_type.replace('_', ' ')}</span>}
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <Users className="h-3.5 w-3.5 text-primary-600" />
                      {appCount} applicant{appCount !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(job)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${isActive ? 'border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100' : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                  >
                    {isActive ? 'Pause' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/employer/candidates/search')}
                    className="btn-secondary text-xs px-3 py-1.5"
                  >
                    View Applicants
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(job.id)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-12 text-center">
          <Briefcase className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-700">No jobs posted yet</h3>
          <p className="mt-1 text-sm text-slate-500">Post your first role to start receiving vetted returner applications.</p>
          <button
            type="button"
            onClick={() => navigate('/employer/jobs/new')}
            className="btn-primary mt-4 inline-flex items-center gap-1.5 text-sm"
          >
            <Plus className="h-4 w-4" />
            Post First Job
          </button>
        </div>
      )}
    </div>
  );
};

export default JobsManage;
