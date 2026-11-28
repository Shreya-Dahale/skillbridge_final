import React, { useState, useEffect } from 'react';
import {
  FileText,
  ShieldCheck,
  CheckCircle,
  Clock,
  Sparkles,
  ArrowRight,
  Save,
  BookOpen,
  Award,
  Loader2,
  HelpCircle,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';

interface TransferableStrength {
  strength: string;
  description: string;
  category: 'leadership' | 'adaptability' | 'crisis_management' | 'upskilling' | 'communication';
}

interface UpskillingActivity {
  title: string;
  hours_invested: number;
  skills_acquired: string[];
  proof_link?: string;
}

interface GapDocData {
  break_reason: string;
  start_date: string;
  end_date: string;
  summary_narrative: string;
  transferable_strengths: TransferableStrength[];
  upskilling_activities: UpskillingActivity[];
  readiness_statement: string;
}

export default function GapDocumentation() {
  const [data, setData] = useState<GapDocData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchDoc = async () => {
    setLoading(true);
    try {
      const res = await api.get<any>('/programs/gap-documentation');
      if (res.data) {
        setData(res.data);
      }
    } catch {
      toast.error('Failed to load career break documentation');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoc();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setSaving(true);
    try {
      await api.post('/programs/gap-documentation', data);
      toast.success('Career gap narrative & strengths updated successfully!');
    } catch {
      toast.error('Failed to save gap documentation');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700 border border-indigo-100">
          <Sparkles className="w-3.5 h-3.5 text-accent-600" />
          Strength-Based Career Narrative
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
          Career Gap Documentation &amp; Transferable Strengths
        </h1>
        <p className="text-sm text-gray-600 leading-relaxed max-w-2xl">
          Transform your time away from full-time tech into recognized engineering assets. Document
          crisis management, rapid upskilling, and adaptability alongside verified evidence.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Core Sabbatical Parameters */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 shadow-xs">
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary-600" /> Career Break Context
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Break Reason</label>
              <input
                type="text"
                value={data?.break_reason || ''}
                onChange={(e) => setData({ ...data!, break_reason: e.target.value })}
                className="w-full text-xs rounded-xl border border-gray-300 p-2.5 outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Start Date</label>
              <input
                type="date"
                value={data?.start_date || ''}
                onChange={(e) => setData({ ...data!, start_date: e.target.value })}
                className="w-full text-xs rounded-xl border border-gray-300 p-2.5 outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">End Date / Transition</label>
              <input
                type="date"
                value={data?.end_date || ''}
                onChange={(e) => setData({ ...data!, end_date: e.target.value })}
                className="w-full text-xs rounded-xl border border-gray-300 p-2.5 outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Executive Gap Narrative (for Employers &amp; Hiring Managers)
            </label>
            <textarea
              rows={4}
              value={data?.summary_narrative || ''}
              onChange={(e) => setData({ ...data!, summary_narrative: e.target.value })}
              className="w-full text-xs rounded-xl border border-gray-300 p-3 outline-none focus:ring-2 focus:ring-primary-500 leading-relaxed"
            />
          </div>
        </div>

        {/* Transferable Strengths */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-teal-600" /> Transferable Competencies Developed
            </h2>
            <span className="text-xs text-gray-400">Autonomously reframed</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data?.transferable_strengths?.map((str, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2 hover:bg-white hover:shadow-xs transition-all"
              >
                <div className="inline-block text-[10px] font-bold uppercase tracking-wider text-primary-700 bg-primary-100 px-2 py-0.5 rounded-md">
                  {str.category.replace('_', ' ')}
                </div>
                <h3 className="font-bold text-xs text-gray-900">{str.strength}</h3>
                <p className="text-[11px] text-gray-600 leading-relaxed">{str.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Upskilling Log */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 shadow-xs">
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600" /> Active Upskilling Activities &amp;
            Proof
          </h2>
          <div className="space-y-3">
            {data?.upskilling_activities?.map((act, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-100 text-xs"
              >
                <div>
                  <h4 className="font-bold text-gray-900">{act.title}</h4>
                  <p className="text-gray-500 text-[11px]">
                    {act.hours_invested} Hours Invested · Skills: {act.skills_acquired.join(', ')}
                  </p>
                </div>
                {act.proof_link && (
                  <a
                    href={act.proof_link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-primary-600 hover:text-primary-700"
                  >
                    View Repo <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Readiness Statement */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-3 shadow-xs">
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-600" /> Professional Readiness Statement
          </h2>
          <textarea
            rows={2}
            value={data?.readiness_statement || ''}
            onChange={(e) => setData({ ...data!, readiness_statement: e.target.value })}
            className="w-full text-xs rounded-xl border border-gray-300 p-3 outline-none focus:ring-2 focus:ring-primary-500 leading-relaxed"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm transition-all disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Career Narrative
          </button>
        </div>
      </form>
    </div>
  );
}
