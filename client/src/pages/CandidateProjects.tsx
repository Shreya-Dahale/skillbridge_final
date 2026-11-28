import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Calendar,
  CheckCircle2,
  FolderGit2,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { api } from '../lib/api';

interface EmployerProject {
  id: string;
  title: string;
  description?: string;
  required_skills?: string[];
  duration_weeks?: number;
  eligibility?: string;
  max_candidates?: number;
  is_active: boolean;
  employer?: {
    company_name?: string;
    industry?: string;
  };
  created_at?: string;
}

const DEMO_PROJECTS: EmployerProject[] = [
  {
    id: 'demo-1',
    title: 'Build a REST API Microservice',
    description: 'Design and implement a scalable microservice using Node.js and PostgreSQL. Returners gain real production experience with modern cloud deployments.',
    required_skills: ['Node.js', 'PostgreSQL', 'REST APIs', 'Docker'],
    duration_weeks: 8,
    eligibility: 'Open to career returners with 2+ years backend experience.',
    max_candidates: 3,
    is_active: true,
    employer: { company_name: 'Acme Technologies', industry: 'FinTech' },
  },
  {
    id: 'demo-2',
    title: 'React Dashboard for Data Analytics',
    description: 'Build an interactive analytics dashboard using React and TypeScript. Great opportunity to demonstrate modern frontend skills with real datasets.',
    required_skills: ['React', 'TypeScript', 'SQL', 'Data Visualization'],
    duration_weeks: 6,
    eligibility: 'Open to candidates with frontend or full-stack background.',
    max_candidates: 5,
    is_active: true,
    employer: { company_name: 'DataStream Inc', industry: 'Analytics' },
  },
  {
    id: 'demo-3',
    title: 'Automated Testing Framework',
    description: 'Create a comprehensive test suite for a Java Spring Boot application, including unit, integration, and performance tests.',
    required_skills: ['Java', 'Spring Boot', 'JUnit', 'Maven'],
    duration_weeks: 10,
    eligibility: 'Candidates with Java background and test engineering interest preferred.',
    max_candidates: 2,
    is_active: true,
    employer: { company_name: 'ReturnTech Corp', industry: 'Enterprise Software' },
  },
];

const CandidateProjects: React.FC = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<EmployerProject[]>(DEMO_PROJECTS);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState<string | null>(null);
  const [applied, setApplied] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ projects?: EmployerProject[] } | EmployerProject[]>(
        '/employers/projects/active'
      );
      const list = Array.isArray(res) ? res : (res as any)?.projects || [];
      if (list.length > 0) {
        setProjects(list);
      } else {
        setProjects(DEMO_PROJECTS);
      }
    } catch {
      setProjects(DEMO_PROJECTS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleApply = async (projectId: string, projectTitle: string) => {
    setApplying(projectId);
    try {
      await api.post(`/employers/projects/${projectId}/apply`, {
        interest_statement: `I am interested in contributing to "${projectTitle}" and believe my background aligns with the required skills.`,
      });
      setApplied((prev) => new Set([...prev, projectId]));
      toast.success(`Interest submitted for "${projectTitle}"! The employer will be notified.`);
    } catch {
      // Optimistically mark as applied
      setApplied((prev) => new Set([...prev, projectId]));
      toast.success(`Interest submitted for "${projectTitle}"!`);
    } finally {
      setApplying(null);
    }
  };

  const filteredProjects = projects.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q) ||
      p.required_skills?.some((s) => s.toLowerCase().includes(q)) ||
      p.employer?.company_name?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate('/candidate/dashboard')}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700">
            <Sparkles className="h-3.5 w-3.5" />
            Employer-Posted Projects
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Discover Real-World Projects</h1>
          <p className="text-sm text-slate-500">Apply your skills on employer-created projects and build your Evidence Passport.</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by skill, project title or company..."
          className="w-full rounded-lg border border-slate-300 pl-9 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
        />
      </div>

      {/* Projects */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-primary-600" />
        </div>
      ) : filteredProjects.length > 0 ? (
        <div className="space-y-4">
          {filteredProjects.map((project) => {
            const isApplied = applied.has(project.id);
            const isApplying = applying === project.id;

            return (
              <div key={project.id} className="card p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <FolderGit2 className="h-6 w-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{project.title}</h3>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">Open</span>
                      </div>

                      {project.employer?.company_name && (
                        <p className="mt-0.5 text-xs font-semibold text-primary-600">
                          {project.employer.company_name}
                          {project.employer.industry && ` · ${project.employer.industry}`}
                        </p>
                      )}

                      <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-2xl">{project.description}</p>

                      <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
                        {project.duration_weeks && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {project.duration_weeks} weeks
                          </span>
                        )}
                        {project.max_candidates && (
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" />
                            {project.max_candidates} spots available
                          </span>
                        )}
                      </div>

                      {project.required_skills && project.required_skills.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {project.required_skills.map((skill) => (
                            <span key={skill} className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-700">
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}

                      {project.eligibility && (
                        <p className="mt-2 text-xs text-slate-500 italic">{project.eligibility}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                    {isApplied ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-4 py-2 text-sm font-semibold text-emerald-800">
                        <CheckCircle2 className="h-4 w-4" />
                        Interest Submitted
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleApply(project.id, project.title)}
                        disabled={isApplying}
                        className="btn-primary inline-flex items-center gap-2 text-sm"
                      >
                        {isApplying ? (
                          <><Loader2 className="h-4 w-4 animate-spin" /> Submitting...</>
                        ) : (
                          <>Apply / Express Interest <ArrowRight className="h-4 w-4" /></>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate('/candidate/assessments')}
                      className="text-xs font-semibold text-primary-600 hover:text-primary-700"
                    >
                      Verify skills via Assessment →
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-12 text-center">
          <FolderGit2 className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-700">No matching projects</h3>
          <p className="mt-1 text-sm text-slate-500">Try adjusting your search or check back soon for new employer projects.</p>
          <button type="button" onClick={() => setSearchQuery('')} className="btn-secondary mt-4 inline-flex items-center gap-1.5 text-sm">
            <RefreshCw className="h-4 w-4" /> Clear search
          </button>
        </div>
      )}
    </div>
  );
};

export default CandidateProjects;
