import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  HelpCircle,
  Loader2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { api } from '../lib/api';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';

export type SkillGapStatus =
  | 'Demonstrated'
  | 'Needs Refresh'
  | 'Developing'
  | 'Not Yet Demonstrated';

export interface SkillGapItem {
  skill: string;
  category: string;
  historical_evidence: string;
  current_evidence: string;
  status: SkillGapStatus;
  is_required: boolean;
}

export interface JobOption {
  id: string;
  title: string;
  job_type: string;
  location?: string;
}

const getStatusBadge = (status: SkillGapStatus) => {
  switch (status) {
    case 'Demonstrated':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          Demonstrated
        </span>
      );
    case 'Needs Refresh':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 border border-amber-200">
          <Clock className="h-3.5 w-3.5 text-amber-600" />
          Needs Refresh
        </span>
      );
    case 'Developing':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800 border border-blue-200">
          <Sparkles className="h-3.5 w-3.5 text-blue-600" />
          Developing
        </span>
      );
    case 'Not Yet Demonstrated':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 border border-slate-200">
          <HelpCircle className="h-3.5 w-3.5 text-slate-500" />
          Not Yet Demonstrated
        </span>
      );
  }
};

export const SkillGap: React.FC = () => {
  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [breakdown, setBreakdown] = useState<SkillGapItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [analyzing, setAnalyzingJob] = useState<boolean>(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // 1. Fetch available jobs for comparison
  const fetchJobs = useCallback(async () => {
    try {
      const res = await api.get<{ jobs?: JobOption[] }>('/employers/jobs');
      const list = res.jobs || [];
      setJobs(list);
      if (list.length > 0 && !selectedJobId) {
        setSelectedJobId(list[0].id);
      }
    } catch {
      // Fallback
      setJobs([
        { id: 'default-job', title: 'Senior Full-Stack Returnship Engineer', job_type: 'returnship', location: 'Remote' },
      ]);
      setSelectedJobId('default-job');
    }
  }, [selectedJobId]);

  // 2. Fetch Skill Gap breakdown
  const fetchSkillGap = useCallback(async (jobId?: string) => {
    setAnalyzingJob(true);
    try {
      const res = await api.post<{ breakdown?: SkillGapItem[] }>('/skillgap/analyze', {
        job_id: jobId && jobId !== 'default-job' ? jobId : undefined,
      });
      if (res.breakdown) {
        setBreakdown(res.breakdown);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to analyze skill gap';
      toast.error(msg);
    } finally {
      setAnalyzingJob(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    if (selectedJobId) {
      fetchSkillGap(selectedJobId);
    } else {
      fetchSkillGap();
    }
  }, [selectedJobId, fetchSkillGap]);

  const filteredItems = breakdown.filter((item) => {
    if (filterStatus === 'all') return true;
    return item.status === filterStatus;
  });

  const demonstratedCount = breakdown.filter((b) => b.status === 'Demonstrated').length;
  const needsRefreshCount = breakdown.filter((b) => b.status === 'Needs Refresh').length;
  const developingCount = breakdown.filter((b) => b.status === 'Developing').length;
  const notDemonstratedCount = breakdown.filter((b) => b.status === 'Not Yet Demonstrated').length;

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
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Briefcase className="h-6 w-6 text-primary-600" />
            Skill Gap Breakdown
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Compare candidate skills and current evidence with target job requirements.
          </p>
        </div>

        {/* Job Selector Dropdown */}
        <div className="flex items-center gap-2">
          <label htmlFor="target-job" className="text-xs font-semibold text-gray-700 whitespace-nowrap">
            Compare Against Job:
          </label>
          <select
            id="target-job"
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="input-field py-1.5 text-xs max-w-xs font-medium"
          >
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title} ({j.job_type})
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchSkillGap(selectedJobId)}
            disabled={analyzing}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${analyzing ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Status Filter Cards (Strictly No Overall Score) */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setFilterStatus(filterStatus === 'Demonstrated' ? 'all' : 'Demonstrated')}
          className={`card text-left p-4 transition-all ${
            filterStatus === 'Demonstrated' ? 'ring-2 ring-emerald-500 bg-emerald-50/40' : 'hover:border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
            <span>Demonstrated</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-900">{demonstratedCount}</div>
          <p className="mt-0.5 text-[11px] text-gray-500">Verified via hands-on evidence</p>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus(filterStatus === 'Needs Refresh' ? 'all' : 'Needs Refresh')}
          className={`card text-left p-4 transition-all ${
            filterStatus === 'Needs Refresh' ? 'ring-2 ring-amber-500 bg-amber-50/40' : 'hover:border-amber-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-amber-800">
            <span>Needs Refresh</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-900">{needsRefreshCount}</div>
          <p className="mt-0.5 text-[11px] text-gray-500">Prior career practice &gt; 18 mos</p>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus(filterStatus === 'Developing' ? 'all' : 'Developing')}
          className={`card text-left p-4 transition-all ${
            filterStatus === 'Developing' ? 'ring-2 ring-blue-500 bg-blue-50/40' : 'hover:border-blue-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-blue-800">
            <span>Developing</span>
            <Sparkles className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-900">{developingCount}</div>
          <p className="mt-0.5 text-[11px] text-gray-500">Active self-study &amp; projects</p>
        </button>

        <button
          type="button"
          onClick={() =>
            setFilterStatus(filterStatus === 'Not Yet Demonstrated' ? 'all' : 'Not Yet Demonstrated')
          }
          className={`card text-left p-4 transition-all ${
            filterStatus === 'Not Yet Demonstrated'
              ? 'ring-2 ring-slate-500 bg-slate-50/60'
              : 'hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span>Not Yet Demonstrated</span>
            <HelpCircle className="h-4 w-4 text-slate-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{notDemonstratedCount}</div>
          <p className="mt-0.5 text-[11px] text-gray-500">Required by job, no evidence yet</p>
        </button>
      </div>

      {/* Main Skill Gap Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg">Detailed Skill Requirements &amp; Evidence Audit</CardTitle>
              <CardDescription>
                Audited against requirement specifications. No composite readiness percentage is generated.
              </CardDescription>
            </div>
            {filterStatus !== 'all' && (
              <Button variant="outline" size="sm" onClick={() => setFilterStatus('all')}>
                Clear Filter (Showing {filterStatus})
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-gray-50/75 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-6 py-3.5 font-bold">Skill</th>
                  <th className="px-6 py-3.5 font-bold">Historical Evidence</th>
                  <th className="px-6 py-3.5 font-bold">Current Evidence</th>
                  <th className="px-6 py-3.5 font-bold">Status</th>
                  <th className="px-6 py-3.5 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredItems.map((item, idx) => (
                  <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                    {/* Skill Name */}
                    <td className="px-6 py-4">
                      <div className="font-bold text-gray-900 flex items-center gap-1.5">
                        {item.skill}
                        {item.is_required && (
                          <span className="rounded bg-primary-100 px-1.5 py-0.5 text-[10px] font-semibold text-primary-800">
                            Required
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-gray-500 capitalize">{item.category}</span>
                    </td>

                    {/* Historical Evidence */}
                    <td className="px-6 py-4 text-xs text-gray-700 max-w-xs leading-relaxed">
                      {item.historical_evidence !== 'Not documented in prior roles' ? (
                        <div className="flex items-start gap-1.5">
                          <Briefcase className="h-3.5 w-3.5 text-gray-400 mt-0.5 shrink-0" />
                          <span>{item.historical_evidence}</span>
                        </div>
                      ) : (
                        <span className="text-gray-400 italic">{item.historical_evidence}</span>
                      )}
                    </td>

                    {/* Current Evidence */}
                    <td className="px-6 py-4 text-xs text-gray-700 max-w-xs leading-relaxed">
                      {item.current_evidence !== 'None currently' ? (
                        <div className="flex items-start gap-1.5 text-emerald-800 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mt-0.5 shrink-0" />
                          <span>{item.current_evidence}</span>
                        </div>
                      ) : (
                        <span className="text-gray-400 italic">{item.current_evidence}</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(item.status)}
                    </td>

                    {/* Action Shortcut */}
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      {item.status !== 'Demonstrated' ? (
                        <Link to="/candidate/assessments">
                          <Button size="sm" variant="outline" className="text-xs gap-1">
                            <Sparkles className="h-3 w-3 text-primary-600" />
                            Take Assessment
                          </Button>
                        </Link>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-700">Validated</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SkillGap;
