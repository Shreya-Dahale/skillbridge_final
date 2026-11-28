import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, CheckCircle, XCircle, Clock, Star, MessageSquare,
  ChevronRight, Loader2, AlertCircle, Video, Mail, Phone,
  Check, X, Inbox
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';

// ─── Types ───────────────────────────────────────────────────
interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  related_id?: string;
  related_type?: string;
  is_read: boolean;
  created_at: string;
}

interface Invitation {
  id: string;
  employer_id: string;
  candidate_id: string;
  type: 'interview' | 'contact' | 'screening';
  message: string;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  employer_name?: string;
  job_title?: string;
  interview_date?: string;
  interview_format?: string;
  created_at: string;
}

const TYPE_ICONS: Record<string, React.ReactNode> = {
  interview: <Video className="w-4 h-4" />,
  contact: <Mail className="w-4 h-4" />,
  screening: <Phone className="w-4 h-4" />,
};

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  accepted: 'bg-green-50 text-green-700 border-green-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  expired: 'bg-gray-100 text-gray-500 border-gray-200',
};

// ─── Invitation Card ──────────────────────────────────────────
function InvitationCard({
  invitation,
  onRespond,
}: {
  invitation: Invitation;
  onRespond: (id: string, action: 'accept' | 'reject') => Promise<void>;
}) {
  const [responding, setResponding] = useState<'accept' | 'reject' | null>(null);
  const [showMessage, setShowMessage] = useState(false);

  const handleRespond = async (action: 'accept' | 'reject') => {
    setResponding(action);
    await onRespond(invitation.id, action);
    setResponding(null);
  };

  const isPending = invitation.status === 'pending';

  return (
    <div className={`bg-white rounded-xl border shadow-sm overflow-hidden ${
      isPending ? 'border-indigo-200 ring-1 ring-indigo-100' : 'border-gray-200'
    }`}>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              invitation.type === 'interview' ? 'bg-purple-100 text-purple-600' :
              invitation.type === 'contact' ? 'bg-blue-100 text-blue-600' :
              'bg-green-100 text-green-600'
            }`}>
              {TYPE_ICONS[invitation.type]}
            </div>
            <div>
              <p className="font-semibold text-gray-900 text-sm">
                {invitation.type === 'interview' ? '🎯 Interview Invitation' :
                 invitation.type === 'contact' ? '💬 Contact Request' : '📋 Screening Invitation'}
              </p>
              <p className="text-xs text-gray-500">
                From: <span className="font-medium">{invitation.employer_name || 'Employer'}</span>
                {invitation.job_title && ` · ${invitation.job_title}`}
              </p>
            </div>
          </div>
          <span className={`flex-shrink-0 text-xs rounded-full border px-2.5 py-1 ${STATUS_STYLES[invitation.status]}`}>
            {invitation.status.charAt(0).toUpperCase() + invitation.status.slice(1)}
          </span>
        </div>

        {/* Meta */}
        <div className="mt-3 flex flex-wrap gap-3 text-xs text-gray-500">
          {invitation.interview_date && (
            <span className="flex items-center gap-1 text-indigo-700 font-medium">
              <Clock className="w-3.5 h-3.5" />
              {new Date(invitation.interview_date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
            </span>
          )}
          {invitation.interview_format && (
            <span className="flex items-center gap-1">📍 {invitation.interview_format}</span>
          )}
          <span>Received {new Date(invitation.created_at).toLocaleDateString()}</span>
        </div>

        {/* Message preview */}
        <div className="mt-3">
          <button
            onClick={() => setShowMessage(m => !m)}
            className="text-xs text-indigo-600 hover:underline"
          >
            {showMessage ? 'Hide message' : 'Read message'}
          </button>
          {showMessage && (
            <div className="mt-2 bg-gray-50 rounded-lg p-3 text-sm text-gray-700 whitespace-pre-wrap leading-relaxed border border-gray-100">
              {invitation.message}
            </div>
          )}
        </div>

        {/* Action buttons */}
        {isPending && (
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => handleRespond('reject')}
              disabled={responding !== null}
              className="flex-1 flex items-center justify-center gap-1.5 text-sm py-2.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors disabled:opacity-60"
            >
              {responding === 'reject' ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
              Decline
            </button>
            <button
              onClick={() => handleRespond('accept')}
              disabled={responding !== null}
              className="flex-1 flex items-center justify-center gap-1.5 text-sm py-2.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors disabled:opacity-60"
            >
              {responding === 'accept' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              Accept
            </button>
          </div>
        )}

        {!isPending && (
          <div className={`mt-3 flex items-center gap-2 text-xs rounded-lg px-3 py-2 ${STATUS_STYLES[invitation.status]}`}>
            {invitation.status === 'accepted'
              ? <><CheckCircle className="w-3.5 h-3.5" /> You accepted this invitation</>
              : invitation.status === 'rejected'
              ? <><XCircle className="w-3.5 h-3.5" /> You declined this invitation</>
              : <><AlertCircle className="w-3.5 h-3.5" /> This invitation has expired</>
            }
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Notification Item ────────────────────────────────────────
function NotificationItem({
  notification,
  onMarkRead,
}: {
  notification: Notification;
  onMarkRead: (id: string) => void;
}) {
  const icon =
    notification.type === 'profile_view' ? <Star className="w-4 h-4 text-amber-500" /> :
    notification.type === 'application_update' ? <MessageSquare className="w-4 h-4 text-indigo-500" /> :
    <Bell className="w-4 h-4 text-gray-500" />;

  return (
    <div
      className={`flex items-start gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
        notification.is_read ? 'bg-white border-gray-100 text-gray-500' : 'bg-indigo-50 border-indigo-100'
      }`}
      onClick={() => !notification.is_read && onMarkRead(notification.id)}
    >
      <div className="flex-shrink-0 mt-0.5">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium ${notification.is_read ? 'text-gray-600' : 'text-gray-900'}`}>
          {notification.title}
        </p>
        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{notification.message}</p>
        <p className="text-xs text-gray-400 mt-1">{new Date(notification.created_at).toLocaleString()}</p>
      </div>
      {!notification.is_read && (
        <div className="w-2 h-2 bg-indigo-500 rounded-full flex-shrink-0 mt-1.5" />
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────
export default function CandidateInbox() {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'invitations' | 'notifications'>('invitations');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [invRes, notifRes] = await Promise.all([
        api.get<any>('/hiring/my-invitations'),
        api.get<any>('/hiring/my-notifications'),
      ]);
      setInvitations((invRes as any).data || []);
      setNotifications((notifRes as any).data || []);
    } catch (err) {
      toast.error('Failed to load inbox');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleRespond = async (id: string, action: 'accept' | 'reject') => {
    try {
      await api.patch(`/hiring/invitations/${id}/respond`, { action });
      toast.success(action === 'accept' ? '✅ Invitation accepted!' : 'Invitation declined');
      setInvitations(prev => prev.map(i => i.id === id ? { ...i, status: action === 'accept' ? 'accepted' : 'rejected' } : i));
    } catch {
      toast.error('Failed to respond');
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await api.patch(`/hiring/my-notifications/${id}/read`, {});
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch {}
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;
  const pendingInvites = invitations.filter(i => i.status === 'pending').length;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Inbox className="w-6 h-6 text-indigo-600" />
          My Inbox
        </h1>
        <p className="text-sm text-gray-500 mt-1">Employer invitations and status updates</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('invitations')}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${
            activeTab === 'invitations' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Video className="w-4 h-4" />
          Invitations
          {pendingInvites > 0 && (
            <span className="bg-indigo-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{pendingInvites}</span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('notifications')}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${
            activeTab === 'notifications' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Bell className="w-4 h-4" />
          Notifications
          {unreadCount > 0 && (
            <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{unreadCount}</span>
          )}
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40 text-gray-400">
          <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading…
        </div>
      ) : activeTab === 'invitations' ? (
        <div className="space-y-3">
          {invitations.length === 0 ? (
            <div className="text-center py-14 text-gray-400">
              <Video className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-medium">No invitations yet</p>
              <p className="text-sm">When employers invite you, they'll appear here.</p>
            </div>
          ) : (
            invitations.map(inv => (
              <InvitationCard key={inv.id} invitation={inv} onRespond={handleRespond} />
            ))
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.length === 0 ? (
            <div className="text-center py-14 text-gray-400">
              <Bell className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-medium">No notifications</p>
            </div>
          ) : (
            <>
              {unreadCount > 0 && (
                <button
                  onClick={() => notifications.filter(n => !n.is_read).forEach(n => handleMarkRead(n.id))}
                  className="text-xs text-indigo-600 hover:underline"
                >
                  Mark all as read
                </button>
              )}
              {notifications.map(n => (
                <NotificationItem key={n.id} notification={n} onMarkRead={handleMarkRead} />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
