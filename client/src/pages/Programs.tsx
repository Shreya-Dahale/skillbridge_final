import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Calendar,
  Clock,
  DollarSign,
  MapPin,
  CheckCircle,
  Briefcase,
  Users,
  Award,
  ArrowRight,
  Plus,
  Send,
  Loader2,
  Filter,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';

interface ReturnshipProgram {
  id: string;
  employer_id: string;
  company_name: string;
  title: string;
  track: string;
  description: string;
  duration_weeks: number;
  cohort_start_date: string;
  application_deadline: string;
  stipend: string;
  work_mode: string;
  location: string;
  mentorship_included: boolean;
  dedicated_upskilling_hours: number;
  conversion_rate: string;
  prerequisites: string[];
  skills_taught: string[];
}

export default function Programs() {
  const { role } = useAuth();
  const [programs, setPrograms] = useState<ReturnshipProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrack, setSelectedTrack] = useState('all');
  const [applyModalProgram, setApplyModalProgram] = useState<ReturnshipProgram | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [applying, setApplying] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newProgram, setNewProgram] = useState({
    title: '',
    track: 'Engineering',
    description: '',
    duration_weeks: 12,
    cohort_start_date: '2027-03-01',
    application_deadline: '2027-02-15',
    stipend: '$8,500 / month',
    work_mode: 'remote',
    location: 'Remote (US)',
    dedicated_upskilling_hours: 10,
    conversion_rate: '90% full-time conversion',
  });

  const fetchPrograms = async () => {
    setLoading(true);
    try {
      const res = await api.get<any>('/programs');
      setPrograms(res.data || []);
    } catch (err) {
      toast.error('Failed to load returnship programs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrograms();
  }, []);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyModalProgram) return;
    setApplying(true);
    try {
      await api.post(`/programs/${applyModalProgram.id}/apply`, {
        cover_note: coverNote,
      });
      toast.success(`Application submitted to ${applyModalProgram.title}!`);
      setApplyModalProgram(null);
      setCoverNote('');
    } catch {
      toast.error('Failed to submit application');
    } finally {
      setApplying(false);
    }
  };

  const handleCreateProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/programs', newProgram);
      toast.success('Fellowship program created successfully!');
      setCreateModalOpen(false);
      fetchPrograms();
    } catch {
      toast.error('Failed to create program');
    }
  };

  const tracks = ['all', 'Engineering', 'Cloud/DevOps', 'Data & AI', 'Full-Stack'];
  const filtered =
    selectedTrack === 'all'
      ? programs
      : programs.filter((p) => p.track.toLowerCase() === selectedTrack.toLowerCase());

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-primary-900 via-indigo-900 to-purple-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-xl">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-primary-200 border border-white/10">
            <Sparkles className="w-3.5 h-3.5 text-accent-400" />
            Supportive Return-to-Work Pathways
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Returnship &amp; Fellowship Programs
          </h1>
          <p className="text-primary-100 text-sm sm:text-base leading-relaxed">
            Structured, paid pathways designed specifically for experienced professionals returning
            to technology. Pair-programming, designated upskilling hours, and direct conversion to
            permanent senior roles.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            {role === 'employer' ? (
              <button
                type="button"
                onClick={() => setCreateModalOpen(true)}
                className="px-5 py-2.5 bg-accent-500 hover:bg-accent-600 text-gray-900 font-semibold rounded-xl text-sm transition-all shadow-md flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Post New Fellowship Cohort
              </button>
            ) : (
              <a
                href="#cohorts"
                className="px-5 py-2.5 bg-white text-primary-900 font-semibold rounded-xl text-sm hover:bg-primary-50 transition-all shadow-md inline-flex items-center gap-2"
              >
                Browse Open Cohorts <ArrowRight className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Track Filters */}
      <div id="cohorts" className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <Filter className="w-4 h-4 text-gray-400 mr-1" />
          {tracks.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSelectedTrack(t)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all capitalize ${
                selectedTrack === t
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {t === 'all' ? 'All Cohorts' : t}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500 font-medium">{filtered.length} active programs</p>
      </div>

      {/* Program Cards Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((prog) => (
            <div
              key={prog.id}
              className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col justify-between hover:shadow-lg transition-all duration-200 space-y-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded-md bg-primary-50 text-primary-700 mb-2">
                      {prog.track}
                    </span>
                    <h2 className="text-lg font-bold text-gray-900">{prog.title}</h2>
                    <p className="text-xs text-gray-500 font-medium">{prog.company_name}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-100">
                      {prog.conversion_rate}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-gray-600 leading-relaxed">{prog.description}</p>

                {/* Key Program Highlights Grid */}
                <div className="grid grid-cols-2 gap-2 text-xs bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                  <div className="flex items-center gap-2 text-gray-700 font-medium">
                    <Clock className="w-4 h-4 text-primary-600" />
                    <span>{prog.duration_weeks} Weeks Duration</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-700 font-medium">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    <span className="truncate">{prog.stipend}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-700 font-medium">
                    <Calendar className="w-4 h-4 text-indigo-600" />
                    <span>Starts: {new Date(prog.cohort_start_date).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-700 font-medium">
                    <MapPin className="w-4 h-4 text-accent-600" />
                    <span className="capitalize">{prog.work_mode}</span>
                  </div>
                </div>

                {/* Skills Trained */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Skills &amp; Modern Tools Covered
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {prog.skills_taught?.map((s) => (
                      <span
                        key={s}
                        className="text-[11px] font-medium bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Footer */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <Award className="w-4 h-4 text-primary-600" />
                  <span>{prog.dedicated_upskilling_hours}h/wk protected upskilling</span>
                </div>
                <button
                  type="button"
                  onClick={() => setApplyModalProgram(prog)}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 shadow-sm"
                >
                  Apply to Cohort <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Apply Modal */}
      {applyModalProgram && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div>
              <span className="text-xs font-bold text-primary-600 uppercase tracking-wider">
                Apply to Fellowship
              </span>
              <h3 className="text-xl font-bold text-gray-900 mt-1">{applyModalProgram.title}</h3>
              <p className="text-xs text-gray-500">{applyModalProgram.company_name}</p>
            </div>

            <div className="bg-primary-50 rounded-2xl p-4 border border-primary-100 space-y-2 text-xs text-primary-900">
              <div className="font-semibold flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-primary-600" /> Verified Evidence Linked
              </div>
              <p>
                Your verified skill assessments, career history, and Evidence Profile will be
                automatically shared with the cohort review committee.
              </p>
            </div>

            <form onSubmit={handleApply} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Why is this returnship cohort a good fit for you?
                </label>
                <textarea
                  rows={4}
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Share a brief note about your background, career break, and goals for this program..."
                  className="w-full text-xs rounded-xl border border-gray-300 p-3 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setApplyModalProgram(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={applying}
                  className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {applying ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Employer Create Cohort Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div>
              <h3 className="text-xl font-bold text-gray-900">Create Fellowship / Returnship Cohort</h3>
              <p className="text-xs text-gray-500">
                Publish a dedicated returner program for your company
              </p>
            </div>

            <form onSubmit={handleCreateProgram} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Program Title</label>
                <input
                  type="text"
                  required
                  value={newProgram.title}
                  onChange={(e) => setNewProgram({ ...newProgram, title: e.target.value })}
                  placeholder="e.g. Return to Engineering Fellowship"
                  className="w-full rounded-xl border border-gray-300 p-2.5 outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Track</label>
                  <select
                    value={newProgram.track}
                    onChange={(e) => setNewProgram({ ...newProgram, track: e.target.value })}
                    className="w-full rounded-xl border border-gray-300 p-2.5 outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option>Engineering</option>
                    <option>Cloud/DevOps</option>
                    <option>Data &amp; AI</option>
                    <option>Full-Stack</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Duration (Weeks)</label>
                  <input
                    type="number"
                    value={newProgram.duration_weeks}
                    onChange={(e) =>
                      setNewProgram({ ...newProgram, duration_weeks: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-gray-300 p-2.5 outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={newProgram.description}
                  onChange={(e) => setNewProgram({ ...newProgram, description: e.target.value })}
                  placeholder="Outline the program mission, mentorship approach, and full-time conversion opportunity..."
                  className="w-full rounded-xl border border-gray-300 p-2.5 outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Monthly Stipend</label>
                  <input
                    type="text"
                    value={newProgram.stipend}
                    onChange={(e) => setNewProgram({ ...newProgram, stipend: e.target.value })}
                    className="w-full rounded-xl border border-gray-300 p-2.5 outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Work Mode</label>
                  <select
                    value={newProgram.work_mode}
                    onChange={(e) => setNewProgram({ ...newProgram, work_mode: e.target.value })}
                    className="w-full rounded-xl border border-gray-300 p-2.5 outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="onsite">Onsite</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-xl"
                >
                  Publish Cohort
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
