import { Router } from 'express';
import type { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { authenticate, DEMO_CANDIDATE_PROFILE, DEMO_EMPLOYER_PROFILE } from '../middleware/auth.js';
import type { AuthRequest } from '../types/index.js';

const router = Router();
router.use(authenticate);

// ─────────────────────────────────────────────────────────────
// TYPES & IN-MEMORY STORES
// ─────────────────────────────────────────────────────────────

export interface ReturnshipProgram {
  id: string;
  employer_id: string;
  company_name: string;
  title: string;
  track: 'Engineering' | 'Data & AI' | 'Cloud/DevOps' | 'Product & Design' | 'Full-Stack';
  description: string;
  duration_weeks: number;
  cohort_start_date: string;
  application_deadline: string;
  stipend: string;
  work_mode: 'remote' | 'hybrid' | 'onsite';
  location: string;
  mentorship_included: boolean;
  dedicated_upskilling_hours: number; // e.g. 10 hours/week dedicated upskilling
  conversion_rate: string; // e.g. "85% convert to full-time"
  prerequisites: string[];
  skills_taught: string[];
  created_at: string;
}

export interface ProgramApplication {
  id: string;
  program_id: string;
  candidate_id: string;
  candidate_name: string;
  status: 'applied' | 'under_review' | 'interview_scheduled' | 'accepted' | 'declined';
  cover_note: string;
  applied_at: string;
}

export interface Mentor {
  id: string;
  user_id: string;
  name: string;
  avatar_url?: string;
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

export interface MentorSession {
  id: string;
  mentor_id: string;
  mentor_name: string;
  mentee_id: string;
  mentee_name: string;
  topic: string;
  session_date: string;
  session_time: string;
  format: 'Google Meet' | 'Zoom' | 'Phone';
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
  meeting_link?: string;
  created_at: string;
}

export interface FeedbackEntry {
  id: string;
  from_user_id: string;
  from_name: string;
  to_user_id: string;
  feedback_type: 'mentor_review' | 'employer_review' | 'skill_endorsement' | 'peer_review';
  rating: number;
  comment: string;
  skills_endorsed: string[];
  is_public: boolean;
  created_at: string;
}

export interface GapDocumentation {
  id: string;
  user_id: string;
  break_reason: string;
  start_date: string;
  end_date: string;
  summary_narrative: string;
  transferable_strengths: {
    strength: string;
    description: string;
    category: 'leadership' | 'adaptability' | 'crisis_management' | 'upskilling' | 'communication';
  }[];
  upskilling_activities: {
    title: string;
    hours_invested: number;
    skills_acquired: string[];
    proof_link?: string;
  }[];
  readiness_statement: string;
  updated_at: string;
}

export interface OnboardingPlanner {
  id: string;
  user_id: string;
  program_or_role: string;
  target_start_date: string;
  mentor_assigned: string;
  phases: {
    phase: 'Days 1-30: Orientation & Pairing' | 'Days 31-60: First Feature PR' | 'Days 61-90: Autonomous Impact';
    goals: string[];
    milestones: { title: string; completed: boolean; target_week: number }[];
    support_checkpoints: string[];
  }[];
  confidence_rating: number; // 1-10
  updated_at: string;
}

// ─────────────────────────────────────────────────────────────
// PRE-SEEDED SEED DATA
// ─────────────────────────────────────────────────────────────

const programsStore = new Map<string, ReturnshipProgram>([
  [
    'prog-acme-1',
    {
      id: 'prog-acme-1',
      employer_id: DEMO_EMPLOYER_PROFILE.id,
      company_name: 'Acme Cloud Technologies',
      title: 'Return to Cloud Engineering Fellowship',
      track: 'Cloud/DevOps',
      description:
        'A comprehensive 16-week paid fellowship designed specifically for engineers returning to the workforce after caregiving, parenting, health, or military leave. Includes 1:1 senior mentorship and a clear path to full-time placement.',
      duration_weeks: 16,
      cohort_start_date: '2027-02-01',
      application_deadline: '2027-01-15',
      stipend: '$8,500 / month + health benefits',
      work_mode: 'remote',
      location: 'Remote (US/Canada)',
      mentorship_included: true,
      dedicated_upskilling_hours: 12,
      conversion_rate: '88% convert to permanent Staff/Senior roles',
      prerequisites: ['Prior software engineering experience', 'Career break of 1+ years'],
      skills_taught: ['Kubernetes', 'AWS Architecture', 'Terraform', 'Modern CI/CD Pipelines'],
      created_at: new Date().toISOString(),
    },
  ],
  [
    'prog-acme-2',
    {
      id: 'prog-acme-2',
      employer_id: DEMO_EMPLOYER_PROFILE.id,
      company_name: 'Acme Cloud Technologies',
      title: 'Backend Systems Returnship (Java / Spring)',
      track: 'Engineering',
      description:
        'Hands-on 12-week fellowship for Java and backend specialists. Refresh modern Java 21, reactive microservices, and distributed streaming in a supportive, cohort-based environment.',
      duration_weeks: 12,
      cohort_start_date: '2027-03-01',
      application_deadline: '2027-02-15',
      stipend: '$8,000 / month',
      work_mode: 'hybrid',
      location: 'San Francisco, CA or Austin, TX',
      mentorship_included: true,
      dedicated_upskilling_hours: 10,
      conversion_rate: '92% full-time conversion',
      prerequisites: ['2+ years previous backend experience', 'Any career break duration welcomed'],
      skills_taught: ['Java 21', 'Spring Boot 3', 'PostgreSQL Optimization', 'Distributed Tracing'],
      created_at: new Date().toISOString(),
    },
  ],
]);

const applicationsStore = new Map<string, ProgramApplication>([
  [
    'app-demo-1',
    {
      id: 'app-demo-1',
      program_id: 'prog-acme-2',
      candidate_id: DEMO_CANDIDATE_PROFILE.id,
      candidate_name: 'Alex Morgan',
      status: 'under_review',
      cover_note:
        'Excited to apply my 8 years of Java background and verified Stream API benchmark to Acme’s backend returnship fellowship cohort.',
      applied_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
  ],
]);

const mentorsStore = new Map<string, Mentor>([
  [
    'mentor-1',
    {
      id: 'mentor-1',
      user_id: 'mentor-user-1',
      name: 'Dr. Elena Rostova',
      title: 'Principal Engineer & Returner Advocate',
      company: 'Distributed Systems Labs',
      returner_story:
        'Returned to tech in 2021 after a 3-year childcare break; successfully grew to Principal Engineer within 2 years.',
      expertise_areas: ['Java Microservices', 'Returner Confidence Coaching', 'System Design'],
      max_mentees: 4,
      current_mentees: 2,
      availability: 'Wednesdays & Fridays (10 AM - 4 PM EST)',
      rating: 4.9,
      sessions_completed: 34,
    },
  ],
  [
    'mentor-2',
    {
      id: 'mentor-2',
      user_id: 'mentor-user-2',
      name: 'Marcus Vance',
      title: 'VP of Engineering',
      company: 'Apex Cloud Solutions',
      returner_story:
        'Founded Apex’s inaugural returnship cohort; passionate about mentoring engineers navigating technical interviews after sabbatical.',
      expertise_areas: ['Mock Interviews', 'Negotiating Returner Salaries', 'Cloud Architecture'],
      max_mentees: 5,
      current_mentees: 3,
      availability: 'Tuesdays & Thursdays (2 PM - 6 PM EST)',
      rating: 5.0,
      sessions_completed: 48,
    },
  ],
  [
    'mentor-3',
    {
      id: 'mentor-3',
      user_id: 'mentor-user-3',
      name: 'Aisha Patel',
      title: 'Staff Data Engineer',
      company: 'FinTech Dynamics',
      returner_story:
        'Navigated an 18-month caregiving sabbatical; now guides returners through modern SQL, PySpark, and Kafka ecosystem transitions.',
      expertise_areas: ['SQL & Data Pipelines', 'Caregiving Transition Strategy', 'Resume Refresh'],
      max_mentees: 3,
      current_mentees: 1,
      availability: 'Mondays & Thursdays (11 AM - 3 PM EST)',
      rating: 4.8,
      sessions_completed: 21,
    },
  ],
]);

const mentorSessionsStore = new Map<string, MentorSession>([
  [
    'sess-1',
    {
      id: 'sess-1',
      mentor_id: 'mentor-1',
      mentor_name: 'Dr. Elena Rostova',
      mentee_id: DEMO_CANDIDATE_PROFILE.id,
      mentee_name: 'Alex Morgan',
      topic: 'Java 21 Modernization & Returner Interview Tactics',
      session_date: '2026-12-05',
      session_time: '2:00 PM EST',
      format: 'Google Meet',
      status: 'scheduled',
      meeting_link: 'https://meet.google.com/sb-return-demo',
      notes: 'Prepare questions regarding Java Virtual Threads and returnship ramp-up milestones.',
      created_at: new Date().toISOString(),
    },
  ],
]);

const feedbackStore = new Map<string, FeedbackEntry>([
  [
    'fb-1',
    {
      id: 'fb-1',
      from_user_id: 'mentor-user-1',
      from_name: 'Dr. Elena Rostova',
      to_user_id: DEMO_CANDIDATE_PROFILE.id,
      feedback_type: 'mentor_review',
      rating: 5,
      comment:
        'Alex demonstrated outstanding grasp of modern concurrency and clean code during our mock architecture session. Highly ready for Senior Returnship placement.',
      skills_endorsed: ['Java Stream API', 'Distributed Architecture', 'Problem Solving'],
      is_public: true,
      created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
  ],
  [
    'fb-2',
    {
      id: 'fb-2',
      from_user_id: DEMO_EMPLOYER_PROFILE.id,
      from_name: 'Acme Cloud Technologies',
      to_user_id: DEMO_CANDIDATE_PROFILE.id,
      feedback_type: 'employer_review',
      rating: 5,
      comment:
        'Alex completed our verified technical benchmark with 100% accuracy. The code was idiomatic, robustly tested, and well-structured.',
      skills_endorsed: ['Java', 'SQL', 'REST API Architecture'],
      is_public: true,
      created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
    },
  ],
]);

const gapDocumentationStore = new Map<string, GapDocumentation>([
  [
    DEMO_CANDIDATE_PROFILE.id,
    {
      id: 'gap-demo-1',
      user_id: DEMO_CANDIDATE_PROFILE.id,
      break_reason: 'Family Caregiving & Active Technical Refresh',
      start_date: '2023-01-01',
      end_date: '2024-06-01',
      summary_narrative:
        'Stepped away from full-time engineering to provide essential family caregiving. Concurrently maintained continuous technical engagement by upskilling in Java 21, modern cloud architectures, and contributing to open-source returnship tooling.',
      transferable_strengths: [
        {
          strength: 'Crisis Management & Prioritization',
          description:
            'Managed complex, high-stakes family healthcare logistics and schedules under continuous uncertainty with zero downtime.',
          category: 'crisis_management',
        },
        {
          strength: 'Resilience & Autonomous Problem Solving',
          description:
            'Demonstrated deep adaptability balancing demanding caregiving responsibilities with structured weekly self-guided engineering labs.',
          category: 'adaptability',
        },
        {
          strength: 'Continuous Upskilling Discipline',
          description:
            'Proactively completed hands-on benchmarks in Java 21 Stream API and PostgreSQL optimization with 100% verified mastery.',
          category: 'upskilling',
        },
      ],
      upskilling_activities: [
        {
          title: 'Java 21 Virtual Threads & Stream API Mastery',
          hours_invested: 120,
          skills_acquired: ['Java 21', 'Concurrency', 'Stream API'],
          proof_link: 'https://github.com/alexmorgan/returnship-engine',
        },
        {
          title: 'PostgreSQL Relational Query Optimization',
          hours_invested: 60,
          skills_acquired: ['PostgreSQL', 'Indexing', 'Aggregation Queries'],
        },
      ],
      readiness_statement:
        'Fully prepared for full-time backend and distributed engineering with refreshed modern tooling, validated evidence, and high commitment.',
      updated_at: new Date().toISOString(),
    },
  ],
]);

const onboardingPlannerStore = new Map<string, OnboardingPlanner>([
  [
    DEMO_CANDIDATE_PROFILE.id,
    {
      id: 'planner-demo-1',
      user_id: DEMO_CANDIDATE_PROFILE.id,
      program_or_role: 'Senior Backend Engineer Returnship',
      target_start_date: '2027-02-01',
      mentor_assigned: 'Dr. Elena Rostova',
      confidence_rating: 9,
      phases: [
        {
          phase: 'Days 1-30: Orientation & Pairing',
          goals: [
            'Environment setup & local dev container verification within 48 hours',
            'Pair-programming daily with onboarding mentor',
            'Deliver first small bugfix PR in sprint 1',
          ],
          milestones: [
            { title: 'Repo cloned and tests passing locally', completed: true, target_week: 1 },
            { title: 'Pair on code review with lead engineer', completed: true, target_week: 2 },
            { title: 'Submit and merge first bugfix PR', completed: false, target_week: 3 },
            { title: 'Complete returner ramp-up survey', completed: false, target_week: 4 },
          ],
          support_checkpoints: [
            'Weekly 1:1 check-in with returnship program coordinator',
            'No-interruption focus blocks for ramp-up',
          ],
        },
        {
          phase: 'Days 31-60: First Feature PR',
          goals: [
            'Own an independent end-to-end user story',
            'Participate in architecture design reviews',
            'Expand test coverage on core service endpoints',
          ],
          milestones: [
            { title: 'Draft technical spec for returner feature', completed: false, target_week: 5 },
            { title: 'Deploy feature to staging environment', completed: false, target_week: 7 },
            { title: 'Lead code walkthrough with peer engineers', completed: false, target_week: 8 },
          ],
          support_checkpoints: [
            'Mid-point progress review with hiring manager',
            'Bi-weekly technical mentorship session',
          ],
        },
        {
          phase: 'Days 61-90: Autonomous Impact',
          goals: [
            'Complete production feature deployment with monitoring & metrics',
            'Mentor incoming cohort peers',
            'Formal transition review for permanent senior role offer',
          ],
          milestones: [
            { title: 'Feature deployed to production with custom metrics', completed: false, target_week: 10 },
            { title: 'Shadow on-call rotation support', completed: false, target_week: 11 },
            { title: 'Final returnship showcase presentation', completed: false, target_week: 12 },
          ],
          support_checkpoints: [
            'Final conversion review with engineering director',
            'Permanent contract offer finalization',
          ],
        },
      ],
      updated_at: new Date().toISOString(),
    },
  ],
]);

// ─────────────────────────────────────────────────────────────
// 1. FELLOWSHIP / RETURNSHIP PROGRAMS ROUTES
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/programs
 * List available fellowship and returnship cohorts with filters.
 */
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { track, work_mode, search } = req.query;
    let list = Array.from(programsStore.values());

    if (track) {
      list = list.filter((p) => p.track.toLowerCase() === String(track).toLowerCase());
    }
    if (work_mode) {
      list = list.filter((p) => p.work_mode === work_mode);
    }
    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.company_name.toLowerCase().includes(q) ||
          p.skills_taught.some((s) => s.toLowerCase().includes(q))
      );
    }

    res.json({ data: list, total: list.length });
  } catch (err) {
    console.error('List programs error:', err);
    res.status(500).json({ error: 'Failed to fetch returnship programs' });
  }
});

/**
 * POST /api/programs
 * Employer scaffolds and publishes a new fellowship/returnship cohort.
 */
router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const employerId = req.user!.id;
    const body = req.body;

    const newProg: ReturnshipProgram = {
      id: `prog-${Date.now()}`,
      employer_id: employerId,
      company_name: req.user!.full_name || 'Acme Cloud Technologies',
      title: body.title || 'Career Returnship Fellowship',
      track: body.track || 'Engineering',
      description: body.description || 'Structured returnship program with mentorship and conversion track.',
      duration_weeks: Number(body.duration_weeks) || 12,
      cohort_start_date: body.cohort_start_date || '2027-02-01',
      application_deadline: body.application_deadline || '2027-01-15',
      stipend: body.stipend || '$8,000 / month',
      work_mode: body.work_mode || 'remote',
      location: body.location || 'Remote (US)',
      mentorship_included: Boolean(body.mentorship_included ?? true),
      dedicated_upskilling_hours: Number(body.dedicated_upskilling_hours) || 10,
      conversion_rate: body.conversion_rate || '85% conversion to full-time',
      prerequisites: body.prerequisites || ['Career break returner'],
      skills_taught: body.skills_taught || ['Modern Architecture', 'Pair Programming'],
      created_at: new Date().toISOString(),
    };

    programsStore.set(newProg.id, newProg);
    res.status(201).json({ data: newProg });
  } catch (err) {
    console.error('Create program error:', err);
    res.status(500).json({ error: 'Failed to create returnship program' });
  }
});

/**
 * POST /api/programs/:id/apply
 * Candidate submits application to a returnship fellowship program.
 */
router.post('/:id/apply', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const candidateId = req.user!.id;
    const programId = req.params.id;
    const { cover_note } = req.body;

    const program = programsStore.get(programId);
    if (!program) {
      res.status(404).json({ error: 'Program not found' });
      return;
    }

    const application: ProgramApplication = {
      id: `app-${Date.now()}`,
      program_id: programId,
      candidate_id: candidateId,
      candidate_name: req.user!.full_name || 'Alex Morgan',
      status: 'applied',
      cover_note: cover_note || 'Excited to apply for this returnship cohort.',
      applied_at: new Date().toISOString(),
    };

    applicationsStore.set(application.id, application);

    // Notify employer
    try {
      await supabaseAdmin.from('notifications').insert({
        user_id: program.employer_id,
        title: '📋 New Fellowship Application',
        message: `${application.candidate_name} applied to "${program.title}".`,
        type: 'application_update',
        related_id: application.id,
      });
    } catch {}

    res.status(201).json({
      message: 'Application submitted successfully',
      data: application,
    });
  } catch (err) {
    console.error('Apply program error:', err);
    res.status(500).json({ error: 'Failed to submit application' });
  }
});

/**
 * GET /api/programs/applications
 * Returns candidate or employer applications list.
 */
router.get('/applications/list', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const isEmployer = req.user!.role === 'employer';

    let apps = Array.from(applicationsStore.values());
    if (!isEmployer) {
      apps = apps.filter((a) => a.candidate_id === userId);
    }

    const enriched = apps.map((a) => ({
      ...a,
      program: programsStore.get(a.program_id),
    }));

    res.json({ data: enriched });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// ─────────────────────────────────────────────────────────────
// 2. MENTOR SESSIONS ROUTES
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/programs/mentors
 * List certified returner mentors and coaching availability.
 */
router.get('/mentors/list', async (_req: Request, res: Response): Promise<void> => {
  const list = Array.from(mentorsStore.values());
  res.json({ data: list });
});

/**
 * POST /api/programs/mentors/book
 * Book a 1:1 returner mentor session.
 */
router.post('/mentors/book', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const menteeId = req.user!.id;
    const { mentor_id, topic, session_date, session_time, format, notes } = req.body;

    const mentor = mentorsStore.get(mentor_id);
    if (!mentor) {
      res.status(404).json({ error: 'Mentor not found' });
      return;
    }

    const session: MentorSession = {
      id: `sess-${Date.now()}`,
      mentor_id,
      mentor_name: mentor.name,
      mentee_id: menteeId,
      mentee_name: req.user!.full_name || 'Alex Morgan',
      topic: topic || 'Returnship Transition & Interview Prep',
      session_date: session_date || '2026-12-10',
      session_time: session_time || '3:00 PM EST',
      format: format || 'Google Meet',
      status: 'scheduled',
      meeting_link: 'https://meet.google.com/sb-return-session',
      notes: notes || '',
      created_at: new Date().toISOString(),
    };

    mentorSessionsStore.set(session.id, session);

    res.status(201).json({
      message: 'Mentor session booked successfully',
      data: session,
    });
  } catch (err) {
    console.error('Book mentor session error:', err);
    res.status(500).json({ error: 'Failed to book mentor session' });
  }
});

/**
 * GET /api/programs/mentors/my-sessions
 * List all scheduled and past mentor sessions for current user.
 */
router.get('/mentors/my-sessions', async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const sessions = Array.from(mentorSessionsStore.values()).filter(
    (s) => s.mentee_id === userId || s.mentor_id === userId
  );
  res.json({ data: sessions });
});

// ─────────────────────────────────────────────────────────────
// 3. FEEDBACK & REVIEWS
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/programs/feedback/:userId
 * Get verified reviews, ratings, and skill endorsements for candidate.
 */
router.get('/feedback/:userId', async (req: Request, res: Response): Promise<void> => {
  const { userId } = req.params;
  const list = Array.from(feedbackStore.values()).filter((f) => f.to_user_id === userId);
  const avgRating = list.length
    ? Number((list.reduce((sum, f) => sum + f.rating, 0) / list.length).toFixed(1))
    : 5.0;

  res.json({ data: list, average_rating: avgRating, count: list.length });
});

/**
 * POST /api/programs/feedback
 * Submit a verified review or skill endorsement.
 */
router.post('/feedback', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const fromId = req.user!.id;
    const { to_user_id, feedback_type, rating, comment, skills_endorsed } = req.body;

    const entry: FeedbackEntry = {
      id: `fb-${Date.now()}`,
      from_user_id: fromId,
      from_name: req.user!.full_name || 'Colleague / Mentor',
      to_user_id: to_user_id || DEMO_CANDIDATE_PROFILE.id,
      feedback_type: feedback_type || 'mentor_review',
      rating: Math.min(Math.max(Number(rating) || 5, 1), 5),
      comment: comment || 'Strong performance and technical acumen.',
      skills_endorsed: skills_endorsed || ['Team Collaboration', 'Problem Solving'],
      is_public: true,
      created_at: new Date().toISOString(),
    };

    feedbackStore.set(entry.id, entry);
    res.status(201).json({ data: entry });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit feedback' });
  }
});

// ─────────────────────────────────────────────────────────────
// 4. CAREER GAP DOCUMENTATION
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/programs/gap-documentation
 * Retrieve candidate's career gap narrative, transferable strengths, and upskilling logs.
 */
router.get('/gap-documentation', async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const doc = gapDocumentationStore.get(userId) || gapDocumentationStore.get(DEMO_CANDIDATE_PROFILE.id);
  res.json({ data: doc });
});

/**
 * POST /api/programs/gap-documentation
 * Save or update career gap documentation.
 */
router.post('/gap-documentation', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const body = req.body;

    const updated: GapDocumentation = {
      id: `gap-${Date.now()}`,
      user_id: userId,
      break_reason: body.break_reason || 'Caregiving & Continuous Tech Upskilling',
      start_date: body.start_date || '2023-01-01',
      end_date: body.end_date || '2024-06-01',
      summary_narrative:
        body.summary_narrative ||
        'Stepped away for caregiving responsibilities while purposefully advancing modern software engineering skills.',
      transferable_strengths: body.transferable_strengths || [
        {
          strength: 'Prioritization & Resource Allocation',
          description: 'Managed critical daily schedules and emergency health care coordination under high stress.',
          category: 'crisis_management',
        },
      ],
      upskilling_activities: body.upskilling_activities || [],
      readiness_statement: body.readiness_statement || 'Ready to contribute as a high-impact senior engineer.',
      updated_at: new Date().toISOString(),
    };

    gapDocumentationStore.set(userId, updated);
    res.json({ data: updated, message: 'Gap documentation updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update gap documentation' });
  }
});

// ─────────────────────────────────────────────────────────────
// 5. RETURNSHIP ONBOARDING PLANNER (30-60-90 DAY ROADMAP)
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/programs/onboarding-planner
 * Get the 30-60-90 day returner onboarding ramp-up roadmap.
 */
router.get('/onboarding-planner', async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user!.id;
  const planner = onboardingPlannerStore.get(userId) || onboardingPlannerStore.get(DEMO_CANDIDATE_PROFILE.id);
  res.json({ data: planner });
});

/**
 * POST /api/programs/onboarding-planner
 * Update onboarding milestone checkoffs or target parameters.
 */
router.post('/onboarding-planner', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const body = req.body;

    const existing = onboardingPlannerStore.get(userId) || onboardingPlannerStore.get(DEMO_CANDIDATE_PROFILE.id)!;
    const updated: OnboardingPlanner = {
      ...existing,
      phases: body.phases || existing.phases,
      confidence_rating: body.confidence_rating ?? existing.confidence_rating,
      mentor_assigned: body.mentor_assigned || existing.mentor_assigned,
      updated_at: new Date().toISOString(),
    };

    onboardingPlannerStore.set(userId, updated);
    res.json({ data: updated, message: 'Onboarding roadmap updated' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update onboarding planner' });
  }
});

export default router;
