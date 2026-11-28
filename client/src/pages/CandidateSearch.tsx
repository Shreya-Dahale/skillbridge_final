import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Filter, ChevronDown, ChevronUp, User, MapPin, Clock, Briefcase,
  Star, CheckCircle, Eye, ExternalLink, SlidersHorizontal, X, Loader2, Award
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';

// ─── Types ───────────────────────────────────────────────────
interface CandidateSkill { name: string; category: string; proficiency: string; is_verified: boolean; }
interface AssessmentScore { title?: string; score: number; passed: boolean; }
interface Candidate {
  id: string;
  full_name: string;
  email?: string;
  location?: string;
  avatar_url?: string | null;
  headline?: string;
  years_experience?: number;
  target_role?: string;
  remote_preference?: string;
  availability?: string;
  career_break_reason?: string;
  career_break_duration?: string;
  verified_skills?: string[];
  skills?: CandidateSkill[];
  assessment_scores?: AssessmentScore[];
  share_token?: string | null;
  is_shortlisted?: boolean;
}

const AVAILABILITY_LABELS: Record<string, string> = {
  immediate: 'Available Immediately',
  '2_weeks': 'Available in 2 Weeks',
  '1_month': 'Available in 1 Month',
  '3_months': 'Available in 3 Months',
  not_looking: 'Not Currently Looking',
};

const REMOTE_LABELS: Record<string, string> = {
  remote: 'Remote', hybrid: 'Hybrid', onsite: 'Onsite', flexible: 'Flexible',
};

const PROFICIENCY_COLORS: Record<string, string> = {
  expert: 'bg-purple-100 text-purple-800',
  advanced: 'bg-blue-100 text-blue-800',
  intermediate: 'bg-green-100 text-green-800',
  beginner: 'bg-gray-100 text-gray-700',
};

// ─── CandidateCard ────────────────────────────────────────────
function CandidateCard({
  candidate,
  onViewEvidence,
  onShortlist,
  shortlisting,
}: {
  candidate: Candidate;
  onViewEvidence: (c: Candidate) => void;
  onShortlist: (c: Candidate) => void;
  shortlisting: string | null;
}) {
  const verifiedCount = candidate.verified_skills?.length || 0;
  const passedAssessments = candidate.assessment_scores?.filter(a => a.passed).length || 0;
  const avgScore = candidate.assessment_scores?.length
    ? Math.round(candidate.assessment_scores.reduce((s, a) => s + a.score, 0) / candidate.assessment_scores.length)
    : null;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
            {candidate.full_name?.charAt(0) || '?'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-gray-900 truncate">{candidate.full_name}</h3>
              {verifiedCount > 0 && (
                <span className="inline-flex items-center gap-1 text-xs bg-green-50 text-green-700 border border-green-200 rounded-full px-2 py-0.5">
                  <CheckCircle className="w-3 h-3" /> {verifiedCount} verified
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500 truncate">{candidate.headline || candidate.target_role || '—'}</p>
          </div>
        </div>
        {candidate.is_shortlisted && (
          <span className="flex-shrink-0 inline-flex items-center gap-1 text-xs bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-2 py-0.5">
            <Star className="w-3 h-3 fill-current" /> Shortlisted
          </span>
        )}
      </div>

      {/* Meta */}
      <div className="flex flex-wrap gap-3 text-sm text-gray-600">
        {candidate.location && (
          <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-gray-400" />{candidate.location}</span>
        )}
        {candidate.years_experience !== undefined && (
          <span className="flex items-center gap-1"><Briefcase className="w-3.5 h-3.5 text-gray-400" />{candidate.years_experience}y exp</span>
        )}
        {candidate.remote_preference && (
          <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-gray-400" />{REMOTE_LABELS[candidate.remote_preference] || candidate.remote_preference}</span>
        )}
        {candidate.career_break_reason && (
          <span className="text-xs bg-blue-50 text-blue-700 rounded-full px-2 py-0.5">
            Break: {candidate.career_break_reason} · {candidate.career_break_duration || ''}
          </span>
        )}
      </div>

      {/* Skills */}
      {candidate.skills && candidate.skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {candidate.skills.slice(0, 7).map(skill => (
            <span
              key={skill.name}
              className={`inline-flex items-center gap-1 text-xs rounded-full px-2 py-0.5 ${
                skill.is_verified ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-gray-100 text-gray-700'
              }`}
            >
              {skill.is_verified && <CheckCircle className="w-3 h-3" />}
              {skill.name}
            </span>
          ))}
          {candidate.skills.length > 7 && (
            <span className="text-xs text-gray-400">+{candidate.skills.length - 7} more</span>
          )}
        </div>
      )}

      {/* Assessment stats */}
      {passedAssessments > 0 && avgScore !== null && (
        <div className="flex items-center gap-2 text-xs text-indigo-700 bg-indigo-50 rounded-lg px-3 py-2">
          <Award className="w-4 h-4" />
          <span>{passedAssessments} assessment{passedAssessments !== 1 ? 's' : ''} passed · avg score {avgScore}%</span>
        </div>
      )}

      {/* Availability */}
      {candidate.availability && (
        <div className="text-xs text-gray-500">
          {AVAILABILITY_LABELS[candidate.availability] || candidate.availability}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 pt-1">
        <button
          onClick={() => onViewEvidence(candidate)}
          className="flex-1 flex items-center justify-center gap-1.5 text-sm py-2 px-3 rounded-lg border border-gray-200 hover:border-indigo-300 hover:text-indigo-600 transition-colors"
        >
          <Eye className="w-4 h-4" /> View Evidence
        </button>
        {candidate.is_shortlisted ? (
          <button
            disabled
            className="flex-1 flex items-center justify-center gap-1.5 text-sm py-2 px-3 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 cursor-default"
          >
            <Star className="w-4 h-4 fill-current" /> Shortlisted
          </button>
        ) : (
          <button
            onClick={() => onShortlist(candidate)}
            disabled={shortlisting === candidate.id}
            className="flex-1 flex items-center justify-center gap-1.5 text-sm py-2 px-3 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors disabled:opacity-60"
          >
            {shortlisting === candidate.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Star className="w-4 h-4" />}
            Shortlist
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────
export default function CandidateSearch() {
  const navigate = useNavigate();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(false);
  const [shortlisting, setShortlisting] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    q: '',
    skills: '',
    role: '',
    min_experience: '',
    max_experience: '',
    availability: '',
    remote_preference: '',
    verified_only: false,
    has_assessments: false,
  });

  const fetchCandidates = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.q) params.set('q', filters.q);
      if (filters.skills) params.set('skills', filters.skills);
      if (filters.role) params.set('role', filters.role);
      if (filters.min_experience) params.set('min_experience', filters.min_experience);
      if (filters.max_experience) params.set('max_experience', filters.max_experience);
      if (filters.availability) params.set('availability', filters.availability);
      if (filters.remote_preference) params.set('remote_preference', filters.remote_preference);
      if (filters.verified_only) params.set('verified_only', 'true');
      if (filters.has_assessments) params.set('has_assessments', 'true');

      const res = await api.get<any>(`/hiring/candidates/search?${params.toString()}`);
      setCandidates(res.data.data || []);
    } catch (err) {
      toast.error('Failed to load candidates');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchCandidates();
  }, []); // Initial load

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCandidates();
  };

  const handleViewEvidence = (candidate: Candidate) => {
    navigate(`/employer/candidates/${candidate.id}/evidence`);
  };

  const handleShortlist = async (candidate: Candidate) => {
    setShortlisting(candidate.id);
    try {
      await api.post('/hiring/shortlist', { candidate_id: candidate.id });
      toast.success(`${candidate.full_name} added to shortlist!`);
      setCandidates(prev => prev.map(c => c.id === candidate.id ? { ...c, is_shortlisted: true } : c));
    } catch (err: any) {
      if (err?.response?.status === 409) {
        toast.error('Candidate is already shortlisted');
      } else {
        toast.error('Failed to shortlist candidate');
      }
    } finally {
      setShortlisting(null);
    }
  };

  const clearFilters = () => {
    setFilters({ q: '', skills: '', role: '', min_experience: '', max_experience: '', availability: '', remote_preference: '', verified_only: false, has_assessments: false });
  };

  const activeFilterCount = [
    filters.skills, filters.role, filters.min_experience, filters.max_experience,
    filters.availability, filters.remote_preference,
    filters.verified_only ? 'v' : '', filters.has_assessments ? 'a' : '',
  ].filter(Boolean).length;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Candidate Search</h1>
          <p className="text-gray-500 text-sm mt-1">Discover returning professionals with verified skills and evidence</p>
        </div>
        <button
          onClick={() => navigate('/employer/shortlist')}
          className="flex items-center gap-2 text-sm bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Star className="w-4 h-4" /> My Shortlist
        </button>
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={filters.q}
            onChange={e => setFilters(f => ({ ...f, q: e.target.value }))}
            placeholder="Search by name, role, skill, or location…"
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowFilters(f => !f)}
          className={`flex items-center gap-2 px-4 py-2.5 border rounded-lg text-sm transition-colors ${showFilters ? 'border-indigo-500 text-indigo-600 bg-indigo-50' : 'border-gray-200 text-gray-700 hover:border-gray-300'}`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters
          {activeFilterCount > 0 && (
            <span className="bg-indigo-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{activeFilterCount}</span>
          )}
          {showFilters ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
        <button
          type="submit"
          className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 transition-colors"
        >
          Search
        </button>
      </form>

      {/* Filters panel */}
      {showFilters && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-700 flex items-center gap-2"><Filter className="w-4 h-4" />Advanced Filters</h3>
            {activeFilterCount > 0 && (
              <button onClick={clearFilters} className="text-xs text-red-600 hover:underline flex items-center gap-1"><X className="w-3 h-3" />Clear all</button>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Skills (comma-separated)</label>
              <input
                type="text"
                value={filters.skills}
                onChange={e => setFilters(f => ({ ...f, skills: e.target.value }))}
                placeholder="Java, Python, React…"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Target Role</label>
              <input
                type="text"
                value={filters.role}
                onChange={e => setFilters(f => ({ ...f, role: e.target.value }))}
                placeholder="Backend Engineer…"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Availability</label>
              <select
                value={filters.availability}
                onChange={e => setFilters(f => ({ ...f, availability: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Any</option>
                <option value="immediate">Immediate</option>
                <option value="2_weeks">2 Weeks</option>
                <option value="1_month">1 Month</option>
                <option value="3_months">3 Months</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Work Preference</label>
              <select
                value={filters.remote_preference}
                onChange={e => setFilters(f => ({ ...f, remote_preference: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Any</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Min Experience (years)</label>
              <input
                type="number"
                value={filters.min_experience}
                onChange={e => setFilters(f => ({ ...f, min_experience: e.target.value }))}
                placeholder="0"
                min="0"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Max Experience (years)</label>
              <input
                type="number"
                value={filters.max_experience}
                onChange={e => setFilters(f => ({ ...f, max_experience: e.target.value }))}
                placeholder="20"
                min="0"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.verified_only}
                onChange={e => setFilters(f => ({ ...f, verified_only: e.target.checked }))}
                className="rounded text-indigo-600"
              />
              Verified skills only
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.has_assessments}
                onChange={e => setFilters(f => ({ ...f, has_assessments: e.target.checked }))}
                className="rounded text-indigo-600"
              />
              Has completed assessments
            </label>
          </div>
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="flex items-center justify-center h-48 text-gray-500">
          <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading candidates…
        </div>
      ) : candidates.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <User className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No candidates found</p>
          <p className="text-sm">Try adjusting your filters or search term</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-500">{candidates.length} candidate{candidates.length !== 1 ? 's' : ''} found</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {candidates.map(c => (
              <CandidateCard
                key={c.id}
                candidate={c}
                onViewEvidence={handleViewEvidence}
                onShortlist={handleShortlist}
                shortlisting={shortlisting}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
