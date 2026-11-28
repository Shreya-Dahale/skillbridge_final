import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../lib/api';

interface JobFormData {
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

const DEFAULT_FORM: JobFormData = {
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
  returner_support: 'Dedicated onboarding ramp-up, mentorship and peer support.',
  required_skills: [],
  preferred_skills: [],
};

const PostJob: React.FC = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState<JobFormData>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [newReqSkill, setNewReqSkill] = useState('');
  const [newPrefSkill, setNewPrefSkill] = useState('');

  const field = <K extends keyof JobFormData>(key: K, value: JobFormData[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const addSkill = (type: 'required' | 'preferred', skill: string) => {
    const trimmed = skill.trim();
    if (!trimmed) return;
    if (type === 'required') {
      if (!form.required_skills.includes(trimmed)) {
        setForm((f) => ({ ...f, required_skills: [...f.required_skills, trimmed] }));
      }
      setNewReqSkill('');
    } else {
      if (!form.preferred_skills.includes(trimmed)) {
        setForm((f) => ({ ...f, preferred_skills: [...f.preferred_skills, trimmed] }));
      }
      setNewPrefSkill('');
    }
  };

  const removeSkill = (type: 'required' | 'preferred', skill: string) => {
    if (type === 'required') {
      setForm((f) => ({ ...f, required_skills: f.required_skills.filter((s) => s !== skill) }));
    } else {
      setForm((f) => ({ ...f, preferred_skills: f.preferred_skills.filter((s) => s !== skill) }));
    }
  };

  const handleAnalyzeWithGemini = async () => {
    if (!form.description.trim()) {
      toast.error('Please enter a job description first to use AI analysis.');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await api.post<{ extractedData?: any }>('/employers/jobs/analyze', {
        description: form.description,
      });
      const data = res.extractedData || res;
      if (data) {
        setForm((f) => ({
          ...f,
          title: data.title || f.title,
          requirements: data.requirements || f.requirements,
          responsibilities: data.responsibilities || f.responsibilities,
          job_type: data.job_type || f.job_type,
          experience_level: data.experience_level || f.experience_level,
          location: data.location || f.location,
          is_remote: data.is_remote ?? f.is_remote,
          salary_min: data.salary_min ? String(data.salary_min) : f.salary_min,
          salary_max: data.salary_max ? String(data.salary_max) : f.salary_max,
          career_break_friendly: data.career_break_friendly ?? f.career_break_friendly,
          returner_support: data.returner_support || f.returner_support,
          required_skills: [
            ...new Set([...f.required_skills, ...(data.required_skills?.map((s: any) => s.name || s) || [])]),
          ],
          preferred_skills: [
            ...new Set([...f.preferred_skills, ...(data.preferred_skills?.map((s: any) => s.name || s) || [])]),
          ],
        }));
        toast.success('Gemini AI extracted job requirements. Review and save!');
      }
    } catch (err) {
      toast.error('AI analysis unavailable — fill in fields manually.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Job title is required.'); return; }
    if (!form.description.trim()) { toast.error('Job description is required.'); return; }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        requirements: form.requirements.trim(),
        responsibilities: form.responsibilities.trim(),
        job_type: form.job_type,
        experience_level: form.experience_level,
        location: form.location.trim() || null,
        is_remote: form.is_remote,
        salary_min: form.salary_min ? Number(form.salary_min) : null,
        salary_max: form.salary_max ? Number(form.salary_max) : null,
        benefits: form.benefits.trim() || null,
        career_break_friendly: form.career_break_friendly,
        returner_support: form.returner_support.trim() || null,
        required_skills: form.required_skills,
        preferred_skills: form.preferred_skills,
        is_active: true,
      };

      await api.post('/employers/jobs', payload);
      toast.success('Job posted successfully!');
      navigate('/employer/profile');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to post job.';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate('/employer/dashboard')}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Post a New Job</h1>
          <p className="text-sm text-slate-500">Create a returnship or full-time role and reach vetted returners.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="card p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <Briefcase className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Job Details</h2>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Job Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => field('title', e.target.value)}
              placeholder="e.g. Senior Full-Stack Engineer (Returnship)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Job Description *</label>
            <textarea
              value={form.description}
              onChange={(e) => field('description', e.target.value)}
              rows={5}
              placeholder="Describe the role, team, responsibilities, and why it's ideal for returners..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 resize-none"
              required
            />
            <button
              type="button"
              onClick={handleAnalyzeWithGemini}
              disabled={analyzing}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
            >
              {analyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              {analyzing ? 'Analyzing with Gemini AI...' : 'Auto-extract with Gemini AI'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Job Type</label>
              <select
                value={form.job_type}
                onChange={(e) => field('job_type', e.target.value as any)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
              >
                <option value="returnship">Returnship</option>
                <option value="full_time">Full-Time</option>
                <option value="part_time">Part-Time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Experience Level</label>
              <select
                value={form.experience_level}
                onChange={(e) => field('experience_level', e.target.value as any)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
              >
                <option value="entry">Entry</option>
                <option value="mid">Mid</option>
                <option value="senior">Senior</option>
                <option value="lead">Lead</option>
                <option value="executive">Executive</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Location</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => field('location', e.target.value)}
                  placeholder="City, State or leave blank for remote"
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                />
              </div>
            </div>
            <div className="flex items-center gap-6 pt-7">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.is_remote}
                  onChange={(e) => field('is_remote', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-primary-600"
                />
                Remote OK
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.career_break_friendly}
                  onChange={(e) => field('career_break_friendly', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-primary-600"
                />
                Career-Break Friendly
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Salary Min ($)</label>
              <input
                type="number"
                value={form.salary_min}
                onChange={(e) => field('salary_min', e.target.value)}
                placeholder="80000"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Salary Max ($)</label>
              <input
                type="number"
                value={form.salary_max}
                onChange={(e) => field('salary_max', e.target.value)}
                placeholder="120000"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
          </div>
        </div>

        {/* Requirements & Responsibilities */}
        <div className="card p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Requirements & Responsibilities</h2>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Requirements</label>
            <textarea
              value={form.requirements}
              onChange={(e) => field('requirements', e.target.value)}
              rows={4}
              placeholder="• 3+ years experience with modern web development&#10;• Strong problem solving skills"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 resize-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Responsibilities</label>
            <textarea
              value={form.responsibilities}
              onChange={(e) => field('responsibilities', e.target.value)}
              rows={4}
              placeholder="• Design and build robust web applications&#10;• Collaborate with cross-functional teams"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 resize-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">Returner Support</label>
            <textarea
              value={form.returner_support}
              onChange={(e) => field('returner_support', e.target.value)}
              rows={2}
              placeholder="e.g. 12-week onboarding ramp, senior mentor pairing..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 resize-none"
            />
          </div>
        </div>

        {/* Skills */}
        <div className="card p-6 space-y-5">
          <h2 className="text-lg font-bold text-slate-900">Required & Preferred Skills</h2>

          {/* Required Skills */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">Required Skills</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {form.required_skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 rounded-full bg-primary-100 px-3 py-1 text-xs font-semibold text-primary-800"
                >
                  {skill}
                  <button type="button" onClick={() => removeSkill('required', skill)}>
                    <X className="h-3 w-3 hover:text-primary-600" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newReqSkill}
                onChange={(e) => setNewReqSkill(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill('required', newReqSkill); } }}
                placeholder="Type skill and press Enter or click Add"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
              <button
                type="button"
                onClick={() => addSkill('required', newReqSkill)}
                className="inline-flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white hover:bg-primary-700"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </div>

          {/* Preferred Skills */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">Preferred Skills</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {form.preferred_skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  {skill}
                  <button type="button" onClick={() => removeSkill('preferred', skill)}>
                    <X className="h-3 w-3 hover:text-slate-500" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newPrefSkill}
                onChange={(e) => setNewPrefSkill(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill('preferred', newPrefSkill); } }}
                placeholder="Type skill and press Enter or click Add"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
              <button
                type="button"
                onClick={() => addSkill('preferred', newPrefSkill)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/employer/dashboard')}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-primary inline-flex items-center gap-2"
          >
            {saving ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Posting...</>
            ) : (
              <><CheckCircle2 className="h-4 w-4" /> Post Job</>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PostJob;
