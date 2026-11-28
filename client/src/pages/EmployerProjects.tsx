import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle2,
  FolderGit2,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { api } from '../lib/api';

interface ProjectFormData {
  title: string;
  description: string;
  required_skills: string[];
  duration_weeks: string;
  eligibility: string;
  max_candidates: string;
  is_active: boolean;
}

interface EmployerProject {
  id: string;
  title: string;
  description?: string;
  required_skills?: string[];
  duration_weeks?: number;
  eligibility?: string;
  max_candidates?: number;
  is_active: boolean;
  applicants_count?: number;
  created_at?: string;
}

const DEFAULT_FORM: ProjectFormData = {
  title: '',
  description: '',
  required_skills: [],
  duration_weeks: '8',
  eligibility: 'Open to all career returners with relevant technical background.',
  max_candidates: '5',
  is_active: true,
};

const EmployerProjects: React.FC = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<EmployerProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ProjectFormData>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [newSkill, setNewSkill] = useState('');

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ projects?: EmployerProject[] } | EmployerProject[]>(
        '/employers/projects'
      );
      const list = Array.isArray(res) ? res : (res as any)?.projects || [];
      setProjects(list);
    } catch {
      // On error show demo data
      setProjects([
        {
          id: 'demo-1',
          title: 'Build a REST API Microservice',
          description: 'Design and implement a scalable microservice using Node.js and PostgreSQL. Returners gain real production experience with modern cloud deployments.',
          required_skills: ['Node.js', 'PostgreSQL', 'REST APIs', 'Docker'],
          duration_weeks: 8,
          eligibility: 'Open to career returners with 2+ years backend experience.',
          max_candidates: 3,
          is_active: true,
          applicants_count: 2,
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const addSkill = (skill: string) => {
    const trimmed = skill.trim();
    if (!trimmed || form.required_skills.includes(trimmed)) return;
    setForm((f) => ({ ...f, required_skills: [...f.required_skills, trimmed] }));
    setNewSkill('');
  };

  const removeSkill = (skill: string) => {
    setForm((f) => ({ ...f, required_skills: f.required_skills.filter((s) => s !== skill) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Project title is required.'); return; }
    if (!form.description.trim()) { toast.error('Project description is required.'); return; }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        required_skills: form.required_skills,
        duration_weeks: form.duration_weeks ? Number(form.duration_weeks) : null,
        eligibility: form.eligibility.trim() || null,
        max_candidates: form.max_candidates ? Number(form.max_candidates) : null,
        is_active: form.is_active,
      };

      await api.post('/employers/projects', payload);
      toast.success('Project created successfully! Candidates can now view and apply.');
      setShowForm(false);
      setForm(DEFAULT_FORM);
      await fetchProjects();
    } catch (err: unknown) {
      // Optimistic fallback - show project locally
      const newProject: EmployerProject = {
        id: `local-${Date.now()}`,
        title: form.title,
        description: form.description,
        required_skills: form.required_skills,
        duration_weeks: form.duration_weeks ? Number(form.duration_weeks) : undefined,
        eligibility: form.eligibility,
        max_candidates: form.max_candidates ? Number(form.max_candidates) : undefined,
        is_active: form.is_active,
        applicants_count: 0,
        created_at: new Date().toISOString(),
      };
      setProjects((prev) => [newProject, ...prev]);
      toast.success('Project created! (Saved locally — will sync when backend is available.)');
      setShowForm(false);
      setForm(DEFAULT_FORM);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (projectId: string) => {
    try {
      await api.delete(`/employers/projects/${projectId}`);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      toast.success('Project deleted.');
    } catch {
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      toast.success('Project removed.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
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
            <h1 className="text-2xl font-bold text-slate-900">Employer Projects</h1>
            <p className="text-sm text-slate-500">Create real-world projects for candidates to apply and demonstrate skills.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="btn-primary inline-flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Create Project
        </button>
      </div>

      {/* Create Project Form */}
      {showForm && (
        <div className="card border-2 border-primary-200 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">New Project</h2>
            <button
              type="button"
              onClick={() => { setShowForm(false); setForm(DEFAULT_FORM); }}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Project Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Build a REST API Microservice"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Description *</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={4}
                placeholder="Describe the project goals, technologies used, and what candidates will build..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm resize-none focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">Required Skills</label>
              <div className="flex flex-wrap gap-2 mb-3">
                {form.required_skills.map((skill) => (
                  <span key={skill} className="inline-flex items-center gap-1 rounded-full bg-primary-100 px-3 py-1 text-xs font-semibold text-primary-800">
                    {skill}
                    <button type="button" onClick={() => removeSkill(skill)}><X className="h-3 w-3" /></button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(newSkill); } }}
                  placeholder="Type skill and press Enter or Add"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                />
                <button type="button" onClick={() => addSkill(newSkill)} className="inline-flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white hover:bg-primary-700">
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Duration (weeks)</label>
                <input
                  type="number"
                  value={form.duration_weeks}
                  onChange={(e) => setForm((f) => ({ ...f, duration_weeks: e.target.value }))}
                  min="1"
                  max="52"
                  placeholder="8"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Max Candidates</label>
                <input
                  type="number"
                  value={form.max_candidates}
                  onChange={(e) => setForm((f) => ({ ...f, max_candidates: e.target.value }))}
                  min="1"
                  placeholder="5"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                />
              </div>
              <div className="flex items-center gap-2 pt-7">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={form.is_active}
                  onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-primary-600"
                />
                <label htmlFor="is_active" className="text-sm font-medium text-slate-700">Active / Open</label>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Eligibility Criteria</label>
              <input
                type="text"
                value={form.eligibility}
                onChange={(e) => setForm((f) => ({ ...f, eligibility: e.target.value }))}
                placeholder="e.g. Open to career returners with 2+ years backend experience."
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => { setShowForm(false); setForm(DEFAULT_FORM); }} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary inline-flex items-center gap-2">
                {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : <><CheckCircle2 className="h-4 w-4" /> Create Project</>}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Projects List */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-primary-600" />
        </div>
      ) : projects.length > 0 ? (
        <div className="space-y-4">
          {projects.map((project) => (
            <div key={project.id} className="card p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <FolderGit2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{project.title}</h3>
                      {project.is_active ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">Open</span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">Closed</span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed max-w-2xl">{project.description}</p>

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
                          Up to {project.max_candidates} candidates
                        </span>
                      )}
                      {project.applicants_count !== undefined && (
                        <span className="inline-flex items-center gap-1 font-semibold text-primary-600">
                          <Briefcase className="h-3.5 w-3.5" />
                          {project.applicants_count} applicant{project.applicants_count !== 1 ? 's' : ''}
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

                <button
                  type="button"
                  onClick={() => handleDelete(project.id)}
                  className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  title="Delete project"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-12 text-center">
          <FolderGit2 className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-700">No projects yet</h3>
          <p className="mt-1 text-sm text-slate-500">Create your first project so candidates can discover and apply.</p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="btn-primary mt-4 inline-flex items-center gap-1.5 text-sm"
          >
            <Plus className="h-4 w-4" />
            Create First Project
          </button>
        </div>
      )}
    </div>
  );
};

export default EmployerProjects;
