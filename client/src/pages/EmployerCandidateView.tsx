import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle, Star, Send, Briefcase, MapPin, Clock, Award,
  BookOpen, FolderOpen, Shield, Loader2, User, FileText, ExternalLink
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';

// ─── Types ───────────────────────────────────────────────────
interface Profile { id: string; full_name: string; email?: string; avatar_url?: string | null; location?: string; bio?: string; }
interface CandidateProfile { headline?: string; years_experience?: number; target_role?: string; remote_preference?: string; availability?: string; career_break_reason?: string; career_break_duration?: string; }
interface Skill { name: string; category: string; proficiency?: string; is_verified: boolean; }
interface CareerEntry { id: string; company_name: string; job_title: string; start_date: string; end_date?: string; description?: string; }
interface AssessmentResult { id: string; score: number; passed: boolean; submitted_at: string; feedback?: string; }

const PROFICIENCY_PILL: Record<string, string> = {
  expert: 'bg-purple-100 text-purple-700',
  advanced: 'bg-blue-100 text-blue-700',
  intermediate: 'bg-green-100 text-green-700',
  beginner: 'bg-gray-100 text-gray-600',
};

const AVAILABILITY_LABELS: Record<string, string> = {
  immediate: 'Immediate', '2_weeks': '2 Weeks', '1_month': '1 Month',
  '3_months': '3 Months', not_looking: 'Not Looking',
};

export default function EmployerCandidateView() {
  const { candidateId } = useParams<{ candidateId: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [shortlisting, setShortlisting] = useState(false);
  const [sending, setSending] = useState(false);
  const [showInvitePanel, setShowInvitePanel] = useState(false);
  const [inviteMsg, setInviteMsg] = useState('');
  const [inviteType, setInviteType] = useState<'interview' | 'contact' | 'screening'>('interview');
  const [inviteDate, setInviteDate] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'evidence' | 'assessments'>('overview');

  useEffect(() => {
    if (!candidateId) return;
    setLoading(true);
    api.get<any>(`/hiring/candidates/${candidateId}/evidence`)
      .then((res: any) => {
        setData(res.data);
        const name = res.data?.profile?.full_name || 'this candidate';
        setInviteMsg(`Hi ${name},\n\nWe've reviewed your profile and evidence portfolio — we'd love to invite you to interview for a role that matches your background.\n\nLooking forward to speaking with you!`);
      })
      .catch(() => toast.error('Failed to load candidate profile'))
      .finally(() => setLoading(false));
  }, [candidateId]);

  const handleShortlist = async () => {
    setShortlisting(true);
    try {
      await api.post('/hiring/shortlist', { candidate_id: candidateId });
      toast.success('Added to shortlist!');
      setData((d: any) => d ? { ...d, shortlistEntry: { status: 'shortlisted' } } : d);
    } catch (err: any) {
      if (err?.response?.status === 409) toast.error('Already shortlisted');
      else toast.error('Failed to shortlist');
    } finally {
      setShortlisting(false);
    }
  };

  const handleSendInvite = async () => {
    if (!inviteMsg.trim()) { toast.error('Message is required'); return; }
    setSending(true);
    try {
      await api.post('/hiring/invitations', {
        candidate_id: candidateId,
        shortlist_id: data?.shortlistEntry?.id,
        type: inviteType,
        message: inviteMsg,
        interview_date: inviteDate || undefined,
        job_title: data?.candidateProfile?.target_role || 'Open Role',
      });
      toast.success('Invitation sent!');
      setShowInvitePanel(false);
    } catch {
      toast.error('Failed to send invitation');
    } finally {
      setSending(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
    </div>
  );

  if (!data?.profile) return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center text-gray-500">
      <User className="w-12 h-12 mx-auto mb-3 opacity-30" />
      <p className="font-medium">Candidate profile not found or sharing is disabled.</p>
      <button onClick={() => navigate(-1)} className="mt-4 text-sm text-indigo-600 hover:underline flex items-center gap-1 justify-center">
        <ArrowLeft className="w-4 h-4" /> Go back
      </button>
    </div>
  );

  const { profile, candidateProfile: cp, careerHistory, skills, projects, evidence, assessmentResults, shareSettings, shortlistEntry } = data;

  const verifiedSkills = skills?.filter((s: Skill) => s.is_verified) || [];
  const passedCount = assessmentResults?.filter((a: AssessmentResult) => a.passed).length || 0;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Back */}
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to search
      </button>

      {/* Hero card */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="flex items-start gap-4 flex-wrap">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
            {profile.full_name?.charAt(0) || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-gray-900">{profile.full_name}</h1>
              {verifiedSkills.length > 0 && (
                <span className="inline-flex items-center gap-1 text-xs bg-green-50 text-green-700 border border-green-200 rounded-full px-2 py-0.5">
                  <CheckCircle className="w-3 h-3" /> {verifiedSkills.length} verified skills
                </span>
              )}
            </div>
            <p className="text-gray-600 mt-0.5">{cp?.headline || cp?.target_role || '—'}</p>
            <div className="flex flex-wrap gap-3 mt-2 text-sm text-gray-500">
              {profile.location && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{profile.location}</span>}
              {cp?.years_experience && <span className="flex items-center gap-1"><Briefcase className="w-3.5 h-3.5" />{cp.years_experience}y experience</span>}
              {cp?.availability && <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{AVAILABILITY_LABELS[cp.availability] || cp.availability}</span>}
            </div>
            {cp?.career_break_reason && (
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs bg-blue-50 text-blue-700 border border-blue-200 rounded-full px-3 py-1">
                Career break: {cp.career_break_reason} · {cp.career_break_duration || 'duration unspecified'}
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex flex-col gap-2 w-full sm:w-auto">
            {shortlistEntry ? (
              <div className="flex items-center gap-1.5 text-sm bg-amber-50 text-amber-700 border border-amber-200 rounded-lg px-4 py-2 justify-center">
                <Star className="w-4 h-4 fill-current" /> Shortlisted
              </div>
            ) : (
              <button
                onClick={handleShortlist}
                disabled={shortlisting}
                className="flex items-center gap-1.5 text-sm bg-indigo-600 text-white rounded-lg px-4 py-2 hover:bg-indigo-700 transition-colors disabled:opacity-60 justify-center"
              >
                {shortlisting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Star className="w-4 h-4" />}
                Shortlist
              </button>
            )}
            <button
              onClick={() => setShowInvitePanel(e => !e)}
              className="flex items-center gap-1.5 text-sm border border-gray-200 rounded-lg px-4 py-2 hover:border-indigo-300 hover:text-indigo-600 transition-colors justify-center"
            >
              <Send className="w-4 h-4" /> Send Invitation
            </button>
          </div>
        </div>

        {/* Bio */}
        {profile.bio && <p className="mt-4 text-sm text-gray-600 leading-relaxed">{profile.bio}</p>}

        {/* Sharing banner */}
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <span className="text-gray-400 font-medium mr-1">Candidate shares:</span>
          {shareSettings?.includes_career_history && <span className="bg-gray-100 text-gray-600 rounded-full px-2 py-0.5">Career History</span>}
          {shareSettings?.includes_skills && <span className="bg-gray-100 text-gray-600 rounded-full px-2 py-0.5">Skills</span>}
          {shareSettings?.includes_projects && <span className="bg-gray-100 text-gray-600 rounded-full px-2 py-0.5">Projects</span>}
          {shareSettings?.includes_assessments && <span className="bg-gray-100 text-gray-600 rounded-full px-2 py-0.5">Assessments</span>}
          {shareSettings?.includes_evidence && <span className="bg-gray-100 text-gray-600 rounded-full px-2 py-0.5">Evidence</span>}
        </div>
      </div>

      {/* Invite panel */}
      {showInvitePanel && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-5 space-y-4">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2"><Send className="w-4 h-4 text-indigo-600" />Send Invitation to {profile.full_name}</h3>
          <div className="grid grid-cols-3 gap-2">
            {(['interview', 'contact', 'screening'] as const).map(t => (
              <button key={t} onClick={() => setInviteType(t)}
                className={`text-xs py-2 rounded-lg border font-medium transition-colors ${inviteType === t ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'}`}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          {inviteType === 'interview' && (
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Proposed Interview Date (optional)</label>
              <input type="datetime-local" value={inviteDate} onChange={e => setInviteDate(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          )}
          <textarea value={inviteMsg} onChange={e => setInviteMsg(e.target.value)} rows={6}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />
          <div className="flex gap-2">
            <button onClick={() => setShowInvitePanel(false)} className="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm bg-white text-gray-600 hover:bg-gray-50 transition-colors">Cancel</button>
            <button onClick={handleSendInvite} disabled={sending}
              className="flex-1 py-2.5 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Send
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        {(['overview', 'evidence', 'assessments'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors -mb-px capitalize ${
              activeTab === tab ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {tab === 'overview' ? 'Overview' : tab === 'evidence' ? 'Evidence & Projects' : 'Assessments'}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* Skills */}
          {shareSettings?.includes_skills && skills?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><Shield className="w-4 h-4 text-indigo-600" />Skills</h2>
              <div className="flex flex-wrap gap-2">
                {skills.map((s: Skill) => (
                  <span key={s.name} className={`inline-flex items-center gap-1.5 text-sm rounded-full px-3 py-1 ${
                    s.is_verified ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-gray-100 text-gray-700'
                  } ${PROFICIENCY_PILL[s.proficiency || ''] || ''}`}>
                    {s.is_verified && <CheckCircle className="w-3.5 h-3.5" />}
                    {s.name}
                    {s.proficiency && <span className="text-xs opacity-70">· {s.proficiency}</span>}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Career history */}
          {shareSettings?.includes_career_history && careerHistory?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><Briefcase className="w-4 h-4 text-indigo-600" />Career History</h2>
              <div className="space-y-3">
                {careerHistory.map((h: CareerEntry) => (
                  <div key={h.id} className="pl-3 border-l-2 border-indigo-200">
                    <p className="font-medium text-gray-800">{h.job_title}</p>
                    <p className="text-sm text-gray-600">{h.company_name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {h.start_date?.slice(0, 7)} – {h.end_date ? h.end_date.slice(0, 7) : 'Present'}
                    </p>
                    {h.description && <p className="text-sm text-gray-600 mt-1">{h.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Evidence & Projects */}
      {activeTab === 'evidence' && (
        <div className="space-y-5">
          {shareSettings?.includes_projects && projects?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><FolderOpen className="w-4 h-4 text-indigo-600" />Projects</h2>
              <div className="space-y-3">
                {projects.map((p: any) => (
                  <div key={p.id} className="p-3 bg-gray-50 rounded-lg">
                    <p className="font-medium text-gray-800">{p.title}</p>
                    {p.description && <p className="text-sm text-gray-600 mt-0.5">{p.description}</p>}
                    {p.technologies && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {(Array.isArray(p.technologies) ? p.technologies : [p.technologies]).map((t: string) => (
                          <span key={t} className="text-xs bg-blue-50 text-blue-700 rounded-full px-2 py-0.5">{t}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          {shareSettings?.includes_evidence && evidence?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><FileText className="w-4 h-4 text-indigo-600" />Documented Evidence</h2>
              <div className="space-y-2">
                {evidence.map((e: any) => (
                  <div key={e.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                    <Shield className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-gray-800 text-sm">{e.title}</p>
                      {e.description && <p className="text-xs text-gray-500 mt-0.5">{e.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {(!shareSettings?.includes_projects || !projects?.length) && (!shareSettings?.includes_evidence || !evidence?.length) && (
            <div className="text-center py-10 text-gray-400 text-sm">No evidence or projects shared by candidate.</div>
          )}
        </div>
      )}

      {/* Assessments */}
      {activeTab === 'assessments' && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><Award className="w-4 h-4 text-indigo-600" />Assessment Results</h2>
          {!shareSettings?.includes_assessments ? (
            <p className="text-sm text-gray-500">Candidate has not shared assessment results.</p>
          ) : assessmentResults?.length === 0 ? (
            <p className="text-sm text-gray-500">No assessments completed yet.</p>
          ) : (
            <div className="space-y-3">
              {assessmentResults.map((a: AssessmentResult) => (
                <div key={a.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    {a.passed
                      ? <CheckCircle className="w-5 h-5 text-green-600" />
                      : <div className="w-5 h-5 rounded-full border-2 border-red-400" />
                    }
                    <div>
                      <p className="text-sm font-medium text-gray-800">{(a as any).title || 'Assessment'}</p>
                      {a.feedback && <p className="text-xs text-gray-500">{a.feedback}</p>}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-lg font-bold ${a.score >= 80 ? 'text-green-600' : a.score >= 60 ? 'text-amber-600' : 'text-red-600'}`}>
                      {a.score}%
                    </span>
                    <p className="text-xs text-gray-400">{new Date(a.submitted_at).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          {passedCount > 0 && (
            <div className="mt-4 flex items-center gap-2 text-sm text-indigo-700 bg-indigo-50 rounded-lg px-3 py-2">
              <Award className="w-4 h-4" /> {passedCount} assessment{passedCount !== 1 ? 's' : ''} passed on this platform
            </div>
          )}
        </div>
      )}
    </div>
  );
}
