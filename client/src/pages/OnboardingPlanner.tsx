import React, { useState, useEffect } from 'react';
import {
  Compass,
  CheckCircle,
  Circle,
  Calendar,
  User,
  ShieldCheck,
  TrendingUp,
  Award,
  Sparkles,
  ArrowRight,
  Save,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';

interface Milestone {
  title: string;
  completed: boolean;
  target_week: number;
}

interface Phase {
  phase: string;
  goals: string[];
  milestones: Milestone[];
  support_checkpoints: string[];
}

interface PlannerData {
  program_or_role: string;
  target_start_date: string;
  mentor_assigned: string;
  confidence_rating: number;
  phases: Phase[];
}

export default function OnboardingPlanner() {
  const [planner, setPlanner] = useState<PlannerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchPlanner = async () => {
    setLoading(true);
    try {
      const res = await api.get<any>('/programs/onboarding-planner');
      if (res.data) {
        setPlanner(res.data);
      }
    } catch {
      toast.error('Failed to load onboarding planner');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlanner();
  }, []);

  const handleToggleMilestone = (phaseIdx: number, mIdx: number) => {
    if (!planner) return;
    const newPhases = [...planner.phases];
    newPhases[phaseIdx].milestones[mIdx].completed =
      !newPhases[phaseIdx].milestones[mIdx].completed;
    setPlanner({ ...planner, phases: newPhases });
  };

  const handleSave = async () => {
    if (!planner) return;
    setSaving(true);
    try {
      await api.post('/programs/onboarding-planner', planner);
      toast.success('Onboarding progress and milestones saved!');
    } catch {
      toast.error('Failed to save onboarding planner');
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

  // Calculate overall completed percentage
  const allMilestones = planner?.phases.flatMap((p) => p.milestones) || [];
  const completedCount = allMilestones.filter((m) => m.completed).length;
  const progressPercent = allMilestones.length
    ? Math.round((completedCount / allMilestones.length) * 100)
    : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      {/* Header & Ramp-up Summary */}
      <div className="bg-gradient-to-r from-primary-900 via-indigo-900 to-purple-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-xl">
        <div className="max-w-2xl space-y-3 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-primary-200 border border-white/10">
            <Compass className="w-3.5 h-3.5 text-accent-400" />
            Returner Ramp-Up Framework
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">30-60-90 Day Onboarding Planner</h1>
          <p className="text-primary-100 text-sm leading-relaxed">
            A structured, psychological-safety ramp-up plan specifically tailored for returners.
            Replaces sink-or-swim anxiety with progressive pairing, early wins, and clear conversion
            milestones.
          </p>

          <div className="pt-2 flex flex-wrap gap-4 text-xs font-medium text-primary-200">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-accent-400" /> Target Start:{' '}
              {planner?.target_start_date}
            </span>
            <span className="flex items-center gap-1.5">
              <User className="w-4 h-4 text-teal-400" /> Mentor: {planner?.mentor_assigned}
            </span>
          </div>
        </div>
      </div>

      {/* Progress & Confidence Stats Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-2 shadow-xs">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Overall Ramp-Up Progress
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold text-gray-900">{progressPercent}%</span>
            <span className="text-xs text-gray-400 font-medium">
              {completedCount} / {allMilestones.length} Milestones
            </span>
          </div>
          <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
            <div
              className="bg-primary-600 h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-2 shadow-xs">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Returner Confidence Meter
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold text-emerald-600">
              {planner?.confidence_rating} / 10
            </span>
            <span className="text-xs text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
              High Readiness
            </span>
          </div>
          <p className="text-[11px] text-gray-500">Self-assessed readiness for senior technical ownership</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-col justify-between shadow-xs">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Pairing &amp; Conversion Path
            </span>
            <p className="text-xs text-gray-700 font-medium mt-1">
              Protected 1:1 mentorship &amp; code reviews
            </p>
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="w-full py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save Progress
          </button>
        </div>
      </div>

      {/* 3 Phases Detailed Timeline */}
      <div className="space-y-6">
        {planner?.phases.map((ph, phaseIdx) => (
          <div
            key={phaseIdx}
            className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-primary-50 text-primary-700 font-bold flex items-center justify-center text-sm">
                  0{phaseIdx + 1}
                </div>
                <h2 className="text-base font-bold text-gray-900">{ph.phase}</h2>
              </div>
              <span className="text-xs font-medium text-gray-500">
                {ph.milestones.filter((m) => m.completed).length} of {ph.milestones.length} done
              </span>
            </div>

            {/* Phase Goals */}
            <div className="space-y-1.5 bg-gray-50 rounded-xl p-3.5 border border-gray-100">
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                Phase Objective &amp; Early Wins
              </p>
              <ul className="space-y-1 text-xs text-gray-700 list-disc list-inside">
                {ph.goals.map((g, gIdx) => (
                  <li key={gIdx}>{g}</li>
                ))}
              </ul>
            </div>

            {/* Checkable Milestones */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                Actionable Milestones
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ph.milestones.map((ms, mIdx) => (
                  <button
                    key={mIdx}
                    type="button"
                    onClick={() => handleToggleMilestone(phaseIdx, mIdx)}
                    className={`flex items-start gap-2.5 p-3 rounded-xl border text-left text-xs transition-all ${
                      ms.completed
                        ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                        : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    {ms.completed ? (
                      <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-gray-300 flex-shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <span className={`font-semibold block ${ms.completed ? 'line-through opacity-80' : ''}`}>
                        {ms.title}
                      </span>
                      <span className="text-[10px] text-gray-400">Target: Week {ms.target_week}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Support Checkpoints */}
            <div className="text-xs text-primary-700 bg-primary-50/70 rounded-xl p-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary-600 flex-shrink-0" />
              <span>
                <strong>Safety Net:</strong> {ph.support_checkpoints.join(' · ')}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
