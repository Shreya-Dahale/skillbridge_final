import React, { useState, useEffect } from 'react';
import {
  Users,
  Star,
  Calendar,
  Clock,
  Video,
  CheckCircle,
  MessageSquare,
  Sparkles,
  BookOpen,
  ArrowRight,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';

interface Mentor {
  id: string;
  name: string;
  title: string;
  company: string;
  returner_story: string;
  expertise_areas: string[];
  max_mentees: number;
  current_mentees: number;
  availability: string;
  rating: number;
  sessions_completed: number;
}

interface MentorSession {
  id: string;
  mentor_id: string;
  mentor_name: string;
  mentee_name: string;
  topic: string;
  session_date: string;
  session_time: string;
  format: string;
  status: string;
  meeting_link?: string;
  notes?: string;
}

export default function Mentors() {
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [mySessions, setMySessions] = useState<MentorSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingMentor, setBookingMentor] = useState<Mentor | null>(null);
  const [bookingForm, setBookingForm] = useState({
    topic: 'Returnship Ramp-up & Technical Architecture Strategy',
    session_date: '2026-12-08',
    session_time: '2:00 PM EST',
    format: 'Google Meet',
    notes: 'Looking forward to discussing Virtual Threads in Java 21 and returner confidence tactics.',
  });
  const [booking, setBooking] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [mentorsRes, sessionsRes] = await Promise.all([
        api.get<any>('/programs/mentors/list'),
        api.get<any>('/programs/mentors/my-sessions'),
      ]);
      setMentors(mentorsRes.data || []);
      setMySessions(sessionsRes.data || []);
    } catch {
      toast.error('Failed to load mentorship directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleBookSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingMentor) return;
    setBooking(true);
    try {
      await api.post('/programs/mentors/book', {
        mentor_id: bookingMentor.id,
        ...bookingForm,
      });
      toast.success(`1:1 Mentorship Session booked with ${bookingMentor.name}!`);
      setBookingMentor(null);
      fetchData();
    } catch {
      toast.error('Failed to book session');
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-teal-900 via-emerald-900 to-indigo-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-xl">
        <div className="max-w-2xl space-y-3 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-emerald-200 border border-white/10">
            <Sparkles className="w-3.5 h-3.5 text-accent-400" />
            Empowering Returner Mentorship
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            1:1 Returner Mentors &amp; Coaching
          </h1>
          <p className="text-emerald-100 text-sm sm:text-base leading-relaxed">
            Connect with seasoned engineering leaders and alumni who navigated their own career
            sabbaticals. Receive mock interviews, architecture reviews, and personalized transition
            guidance.
          </p>
        </div>
      </div>

      {/* Scheduled Sessions Strip */}
      {mySessions.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary-600" /> My Scheduled Mentorship Sessions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mySessions.map((sess) => (
              <div
                key={sess.id}
                className="bg-white rounded-2xl border border-gray-200 p-5 flex items-start justify-between shadow-xs hover:shadow-md transition-all gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100 capitalize">
                      {sess.status}
                    </span>
                    <span className="text-xs text-gray-400">
                      {sess.session_date} · {sess.session_time}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-gray-900 truncate">{sess.topic}</h3>
                  <p className="text-xs text-gray-600">With {sess.mentor_name}</p>
                  {sess.notes && (
                    <p className="text-xs text-gray-500 italic line-clamp-1">{sess.notes}</p>
                  )}
                </div>
                {sess.meeting_link && (
                  <a
                    href={sess.meeting_link}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-shrink-0 px-3.5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs"
                  >
                    <Video className="w-3.5 h-3.5" /> Join <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mentors Directory */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Certified Returner Mentors</h2>
          <p className="text-xs text-gray-500">
            Book free 1:1 strategy and interview coaching sessions with experienced returners
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {mentors.map((m) => (
              <div
                key={m.id}
                className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col justify-between hover:shadow-lg transition-all space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-600 to-indigo-600 text-white font-bold flex items-center justify-center text-lg shadow-sm">
                      {m.name.charAt(0)}
                    </div>
                    <div className="flex items-center gap-1 bg-amber-50 text-amber-700 px-2 py-0.5 rounded-lg text-xs font-bold border border-amber-100">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {m.rating} ({m.sessions_completed})
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-gray-900 text-base">{m.name}</h3>
                    <p className="text-xs text-primary-600 font-medium">{m.title}</p>
                    <p className="text-[11px] text-gray-400">{m.company}</p>
                  </div>

                  <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100 text-xs text-emerald-900 leading-relaxed">
                    <span className="font-semibold block mb-0.5 text-emerald-800">
                      Returner Journey:
                    </span>
                    {m.returner_story}
                  </div>

                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                      Coaching Focus
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {m.expertise_areas?.map((exp) => (
                        <span
                          key={exp}
                          className="text-[10px] font-medium bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md"
                        >
                          {exp}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="text-[11px] text-gray-500 flex items-center gap-1.5 pt-1">
                    <Clock className="w-3.5 h-3.5 text-gray-400" />
                    <span>{m.availability}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setBookingMentor(m)}
                  className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs"
                >
                  Book 1:1 Session <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Booking Modal */}
      {bookingMentor && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div>
              <span className="text-xs font-bold text-primary-600 uppercase tracking-wider">
                Book Mentorship Session
              </span>
              <h3 className="text-xl font-bold text-gray-900 mt-1">With {bookingMentor.name}</h3>
              <p className="text-xs text-gray-500">
                {bookingMentor.title} at {bookingMentor.company}
              </p>
            </div>

            <form onSubmit={handleBookSession} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Session Topic</label>
                <input
                  type="text"
                  required
                  value={bookingForm.topic}
                  onChange={(e) => setBookingForm({ ...bookingForm, topic: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 p-2.5 outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={bookingForm.session_date}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, session_date: e.target.value })
                    }
                    className="w-full rounded-xl border border-gray-300 p-2.5 outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Time</label>
                  <input
                    type="text"
                    required
                    value={bookingForm.session_time}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, session_time: e.target.value })
                    }
                    placeholder="e.g. 2:00 PM EST"
                    className="w-full rounded-xl border border-gray-300 p-2.5 outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Meeting Format</label>
                <select
                  value={bookingForm.format}
                  onChange={(e) => setBookingForm({ ...bookingForm, format: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 p-2.5 outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option>Google Meet</option>
                  <option>Zoom</option>
                  <option>Phone</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Preparation Notes / Specific Questions
                </label>
                <textarea
                  rows={3}
                  value={bookingForm.notes}
                  onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 p-2.5 outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setBookingMentor(null)}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={booking}
                  className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-xl flex items-center gap-2"
                >
                  {booking ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
