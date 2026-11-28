import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Star, Trash2, Eye, MessageSquare, Video, Phone, Mail,
  ChevronDown, ChevronUp, Loader2, User, Clock, CheckCircle,
  XCircle, AlertCircle, Send, Edit3, Save, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';

// ─── Types ───────────────────────────────────────────────────
interface ShortlistEntry {
  id: string;
  employer_id: string;
  candidate_id: string;
  job_id?: string;
  status: 'shortlisted' | 'interviewing' | 'offered' | 'rejected' | 'withdrawn';
  employer_notes?: string;
  created_at: string;
  updated_at: string;
  candidate?: {
    id: string;
    full_name: string;
    headline?: string;
    location?: string;
    target_role?: string;
    verified_skills?: string[];
    avatar_url?: string | null;
    share_token?: string | null;
  };
}

type InvitationType = 'interview' | 'contact' | 'screening';
type InvitationFormat = 'Video Call' | 'Phone Call' | 'On-site' | 'Email';

const STATUS_STYLES: Record<ShortlistEntry['status'], string> = {
  shortlisted: 'bg-blue-50 text-blue-700 border-blue-200',
  interviewing: 'bg-amber-50 text-amber-700 border-amber-200',
  offered: 'bg-green-50 text-green-700 border-green-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  withdrawn: 'bg-gray-100 text-gray-500 border-gray-200',
};

const STATUS_ICONS: Record<ShortlistEntry['status'], React.ReactNode> = {
  shortlisted: <Star className="w-3.5 h-3.5 fill-current" />,
  interviewing: <Clock className="w-3.5 h-3.5" />,
  offered: <CheckCircle className="w-3.5 h-3.5" />,
  rejected: <XCircle className="w-3.5 h-3.5" />,
  withdrawn: <AlertCircle className="w-3.5 h-3.5" />,
};

// ─── Invitation Modal ─────────────────────────────────────────
function InvitationModal({
  entry,
  onClose,
  onSent,
}: {
  entry: ShortlistEntry;
  onClose: () => void;
  onSent: () => void;
}) {
  const [form, setForm] = useState({
    type: 'interview' as InvitationType,
    message: '',
    interview_date: '',
    interview_format: 'Video Call' as InvitationFormat,
    job_title: 'Open Role',
  });
  const [sending, setSending] = useState(false);

  const candidateName = entry.candidate?.full_name || 'this candidate';

  const defaultMessages: Record<InvitationType, string> = {
    interview: `Hi ${candidateName},\n\nWe've reviewed your profile and evidence portfolio — we'd love to invite you to interview for a role that matches your background.\n\nWe're particularly impressed with your verified skills and your approach to your career return.\n\nLooking forward to speaking with you!`,
    contact: `Hi ${candidateName},\n\nWe came across your SkillBridge profile and think your background would be a great fit for opportunities at our company.\n\nWe'd love to have an initial conversation to learn more about your goals and share what we're building.\n\nWould you be open to a brief chat?`,
    screening: `Hi ${candidateName},\n\nThank you for being part of the SkillBridge platform. We'd like to schedule a short screening call to discuss your experience and what you're looking for in your next role.\n\nPlease let us know your availability.`,
  };

  const handleTypeChange = (type: InvitationType) => {
    setForm(f => ({ ...f, type, message: f.message || defaultMessages[type] }));
  };

  useEffect(() => {
    setForm(f => ({ ...f, message: defaultMessages[form.type] }));
  }, []);

  const handleSend = async () => {
    if (!form.message.trim()) {
      toast.error('Message is required');
      return;
    }
    setSending(true);
    try {
      await api.post('/hiring/invitations', {
        candidate_id: entry.candidate_id,
        shortlist_id: entry.id,
        type: form.type,
        message: form.message,
        interview_date: form.interview_date || undefined,
        interview_format: form.interview_format,
        job_title: form.job_title,
      });
      toast.success('Invitation sent successfully!');
      onSent();
    } catch (err) {
      toast.error('Failed to send invitation');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div>
            <h2 className="font-semibold text-gray-900">Send Invitation</h2>
            <p className="text-sm text-gray-500">To: {entry.candidate?.full_name}</p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Type */}
          <div>
            <label className="text-xs text-gray-500 mb-2 block font-medium">Invitation Type</label>
            <div className="grid grid-cols-3 gap-2">
              {(['interview', 'contact', 'screening'] as InvitationType[]).map(t => (
                <button
                  key={t}
                  onClick={() => handleTypeChange(t)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-medium transition-colors ${
                    form.type === t ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {t === 'interview' ? <Video className="w-4 h-4" /> : t === 'contact' ? <Mail className="w-4 h-4" /> : <Phone className="w-4 h-4" />}
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Interview-specific fields */}
          {form.type === 'interview' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Proposed Date (optional)</label>
                <input
                  type="datetime-local"
                  value={form.interview_date}
                  onChange={e => setForm(f => ({ ...f, interview_date: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Format</label>
                <select
                  value={form.interview_format}
                  onChange={e => setForm(f => ({ ...f, interview_format: e.target.value as InvitationFormat }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option>Video Call</option>
                  <option>Phone Call</option>
                  <option>On-site</option>
                  <option>Email</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Role / Position</label>
            <input
              type="text"
              value={form.job_title}
              onChange={e => setForm(f => ({ ...f, job_title: e.target.value }))}
              placeholder="e.g. Senior Backend Engineer"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Message */}
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Message</label>
            <textarea
              value={form.message}
              onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
              rows={7}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              placeholder="Write your message…"
            />
          </div>
        </div>

        <div className="flex gap-2 p-5 border-t border-gray-100">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSend}
            disabled={sending || !form.message.trim()}
            className="flex-1 py-2.5 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Send Invitation
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Shortlist Entry Card ─────────────────────────────────────
function ShortlistCard({
  entry,
  onRemove,
  onStatusChange,
  onSaveNotes,
  onInvite,
  onViewEvidence,
}: {
  entry: ShortlistEntry;
  onRemove: () => void;
  onStatusChange: (status: ShortlistEntry['status']) => void;
  onSaveNotes: (notes: string) => void;
  onInvite: () => void;
  onViewEvidence: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notes, setNotes] = useState(entry.employer_notes || '');
  const [savingNotes, setSavingNotes] = useState(false);

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    await onSaveNotes(notes);
    setEditingNotes(false);
    setSavingNotes(false);
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Card header */}
      <div className="p-4 flex items-start gap-3">
        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold flex-shrink-0">
          {entry.candidate?.full_name?.charAt(0) || '?'}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-gray-900 truncate">{entry.candidate?.full_name || 'Unknown'}</p>
              <p className="text-sm text-gray-500 truncate">{entry.candidate?.headline || entry.candidate?.target_role || '—'}</p>
            </div>
            <span className={`flex-shrink-0 inline-flex items-center gap-1 text-xs rounded-full px-2 py-1 border ${STATUS_STYLES[entry.status]}`}>
              {STATUS_ICONS[entry.status]}
              {entry.status.charAt(0).toUpperCase() + entry.status.slice(1)}
            </span>
          </div>

          {/* Verified skills */}
          {entry.candidate?.verified_skills && entry.candidate.verified_skills.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {entry.candidate.verified_skills.map(s => (
                <span key={s} className="inline-flex items-center gap-0.5 text-xs bg-green-50 text-green-700 border border-green-200 rounded-full px-2 py-0.5">
                  <CheckCircle className="w-3 h-3" /> {s}
                </span>
              ))}
            </div>
          )}
        </div>

        <button onClick={() => setExpanded(e => !e)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0">
          {expanded ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
        </button>
      </div>

      {/* Expanded panel */}
      {expanded && (
        <div className="border-t border-gray-100 p-4 space-y-4 bg-gray-50">
          {/* Status update */}
          <div>
            <label className="text-xs text-gray-500 mb-1.5 block font-medium">Update Status</label>
            <div className="flex flex-wrap gap-1.5">
              {(['shortlisted', 'interviewing', 'offered', 'rejected'] as ShortlistEntry['status'][]).map(s => (
                <button
                  key={s}
                  onClick={() => onStatusChange(s)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    entry.status === s ? STATUS_STYLES[s] + ' border' : 'border-gray-200 text-gray-600 hover:border-gray-300 bg-white'
                  }`}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Employer notes */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-gray-500 font-medium">Private Notes</label>
              {!editingNotes ? (
                <button onClick={() => setEditingNotes(true)} className="text-xs text-indigo-600 hover:underline flex items-center gap-1">
                  <Edit3 className="w-3 h-3" /> Edit
                </button>
              ) : (
                <div className="flex gap-2">
                  <button onClick={() => { setEditingNotes(false); setNotes(entry.employer_notes || ''); }} className="text-xs text-gray-500 hover:underline">Cancel</button>
                  <button onClick={handleSaveNotes} disabled={savingNotes} className="text-xs text-indigo-600 hover:underline flex items-center gap-1 disabled:opacity-60">
                    {savingNotes ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />} Save
                  </button>
                </div>
              )}
            </div>
            {editingNotes ? (
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={4}
                placeholder="Add your private notes about this candidate…"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none bg-white"
              />
            ) : (
              <p className="text-sm text-gray-700 bg-white rounded-lg border border-gray-200 px-3 py-2 min-h-[60px] whitespace-pre-wrap">
                {notes || <span className="text-gray-400 italic">No notes yet — click Edit to add</span>}
              </p>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button onClick={onViewEvidence} className="flex items-center gap-1.5 text-xs py-2 px-3 rounded-lg border border-gray-200 hover:border-indigo-300 hover:text-indigo-600 transition-colors bg-white">
              <Eye className="w-3.5 h-3.5" /> View Evidence
            </button>
            <button onClick={onInvite} className="flex items-center gap-1.5 text-xs py-2 px-3 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors">
              <Send className="w-3.5 h-3.5" /> Send Invitation
            </button>
            <button onClick={onRemove} className="flex items-center gap-1.5 text-xs py-2 px-3 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors bg-white ml-auto">
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────
export default function EmployerShortlist() {
  const navigate = useNavigate();
  const [shortlist, setShortlist] = useState<ShortlistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteTarget, setInviteTarget] = useState<ShortlistEntry | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const fetchShortlist = async () => {
    setLoading(true);
    try {
      const res = await api.get<any>('/hiring/shortlist');
      setShortlist(res.data.data || []);
    } catch (err) {
      toast.error('Failed to load shortlist');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchShortlist(); }, []);

  const handleRemove = async (id: string) => {
    if (!confirm('Remove this candidate from the shortlist?')) return;
    try {
      await api.delete(`/hiring/shortlist/${id}`);
      setShortlist(sl => sl.filter(e => e.id !== id));
      toast.success('Removed from shortlist');
    } catch {
      toast.error('Failed to remove');
    }
  };

  const handleStatusChange = async (id: string, status: ShortlistEntry['status']) => {
    try {
      await api.patch(`/hiring/shortlist/${id}`, { status });
      setShortlist(sl => sl.map(e => e.id === id ? { ...e, status, updated_at: new Date().toISOString() } : e));
      toast.success(`Status updated to "${status}"`);
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleSaveNotes = async (id: string, notes: string) => {
    try {
      await api.patch(`/hiring/shortlist/${id}/notes`, { notes });
      setShortlist(sl => sl.map(e => e.id === id ? { ...e, employer_notes: notes } : e));
      toast.success('Notes saved');
    } catch {
      toast.error('Failed to save notes');
    }
  };

  const filtered = statusFilter === 'all' ? shortlist : shortlist.filter(e => e.status === statusFilter);

  const statusCounts = shortlist.reduce((acc, e) => {
    acc[e.status] = (acc[e.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Shortlist</h1>
          <p className="text-sm text-gray-500 mt-1">Manage shortlisted candidates and send invitations</p>
        </div>
        <button
          onClick={() => navigate('/employer/candidates/search')}
          className="text-sm flex items-center gap-1.5 border border-indigo-200 text-indigo-600 hover:bg-indigo-50 px-4 py-2 rounded-lg transition-colors"
        >
          + Add Candidates
        </button>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-5 gap-3">
        {(['all', 'shortlisted', 'interviewing', 'offered', 'rejected'] as const).map(s => {
          const count = s === 'all' ? shortlist.length : (statusCounts[s] || 0);
          return (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`text-center py-2 px-3 rounded-xl border text-sm transition-colors ${
                statusFilter === s
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-medium'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              <div className="font-bold text-lg">{count}</div>
              <div className="text-xs capitalize">{s}</div>
            </button>
          );
        })}
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center h-48 text-gray-400">
          <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading shortlist…
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Star className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">{statusFilter === 'all' ? 'Your shortlist is empty' : `No ${statusFilter} candidates`}</p>
          {statusFilter === 'all' && (
            <button onClick={() => navigate('/employer/candidates/search')} className="mt-3 text-sm text-indigo-600 hover:underline">
              Search & shortlist candidates →
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(entry => (
            <ShortlistCard
              key={entry.id}
              entry={entry}
              onRemove={() => handleRemove(entry.id)}
              onStatusChange={status => handleStatusChange(entry.id, status)}
              onSaveNotes={notes => handleSaveNotes(entry.id, notes)}
              onInvite={() => setInviteTarget(entry)}
              onViewEvidence={() => navigate(`/employer/candidates/${entry.candidate_id}/evidence`)}
            />
          ))}
        </div>
      )}

      {/* Invitation modal */}
      {inviteTarget && (
        <InvitationModal
          entry={inviteTarget}
          onClose={() => setInviteTarget(null)}
          onSent={() => { setInviteTarget(null); fetchShortlist(); }}
        />
      )}
    </div>
  );
}
