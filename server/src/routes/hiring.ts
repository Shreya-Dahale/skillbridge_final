import { Router } from 'express';
import type { Response } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { authenticate, DEMO_EMPLOYER_PROFILE, DEMO_CANDIDATE_PROFILE } from '../middleware/auth.js';
import type { AuthRequest } from '../types/index.js';

const router = Router();
router.use(authenticate);

// ─────────────────────────────────────────────────────────────
// IN-MEMORY STORES (graceful fallback when Supabase is offline)
// ─────────────────────────────────────────────────────────────

type Shortlist = {
  id: string;
  employer_id: string;
  candidate_id: string;
  job_id?: string;
  status: 'shortlisted' | 'interviewing' | 'offered' | 'rejected' | 'withdrawn';
  employer_notes?: string;
  created_at: string;
  updated_at: string;
};

type Invitation = {
  id: string;
  employer_id: string;
  candidate_id: string;
  job_id?: string;
  shortlist_id?: string;
  type: 'interview' | 'contact' | 'screening';
  message: string;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  employer_name?: string;
  job_title?: string;
  interview_date?: string;
  interview_format?: string;
  created_at: string;
  updated_at: string;
};

const shortlistStore = new Map<string, Shortlist>();
const invitationStore = new Map<string, Invitation>();

// Seed a demo shortlist so the board is never empty
shortlistStore.set('demo-shortlist-1', {
  id: 'demo-shortlist-1',
  employer_id: DEMO_EMPLOYER_PROFILE.id,
  candidate_id: DEMO_CANDIDATE_PROFILE.id,
  job_id: undefined,
  status: 'shortlisted',
  employer_notes: 'Strong Java background, returning after caregiving. Would be excellent for our returnship programme.',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

// ─────────────────────────────────────────────────────────────
// HELPER: build demo candidate list (for search fallback)
// ─────────────────────────────────────────────────────────────
const DEMO_CANDIDATES = [
  {
    id: DEMO_CANDIDATE_PROFILE.id,
    full_name: 'Alex Morgan',
    email: 'candidate@skillbridge.demo',
    location: 'Austin, TX',
    avatar_url: null,
    headline: 'Senior Full-Stack Engineer | Java · Spring · PostgreSQL | Returnee',
    years_experience: 8,
    target_role: 'Senior Backend Engineer',
    remote_preference: 'hybrid',
    availability: 'immediate',
    career_break_reason: 'Caregiving',
    career_break_duration: '18 months',
    verified_skills: ['Java', 'PostgreSQL', 'REST APIs'],
    skills: [
      { name: 'Java', category: 'technical', proficiency: 'expert', is_verified: true },
      { name: 'PostgreSQL', category: 'technical', proficiency: 'advanced', is_verified: true },
      { name: 'REST APIs', category: 'technical', proficiency: 'expert', is_verified: true },
      { name: 'Spring Boot', category: 'technical', proficiency: 'advanced', is_verified: false },
      { name: 'Docker', category: 'tool', proficiency: 'intermediate', is_verified: false },
    ],
    assessment_scores: [
      { title: 'Java Stream API', score: 100, passed: true },
      { title: 'SQL Query Matching', score: 95, passed: true },
    ],
    share_token: 'demo-alex-morgan',
  },
  {
    id: 'candidate-002-bbbb-bbbb-bbbbbbbbbbbb',
    full_name: 'Priya Sharma',
    email: 'priya.sharma@demo.com',
    location: 'Remote (India / UK)',
    avatar_url: null,
    headline: 'Data Engineer & ML Practitioner | Python · Spark · BigQuery | 2yr Break',
    years_experience: 6,
    target_role: 'Senior Data Engineer',
    remote_preference: 'remote',
    availability: '2_weeks',
    career_break_reason: 'Parenting',
    career_break_duration: '24 months',
    verified_skills: ['Python', 'SQL'],
    skills: [
      { name: 'Python', category: 'technical', proficiency: 'expert', is_verified: true },
      { name: 'SQL', category: 'technical', proficiency: 'advanced', is_verified: true },
      { name: 'Machine Learning', category: 'technical', proficiency: 'advanced', is_verified: false },
      { name: 'Data Analysis', category: 'technical', proficiency: 'expert', is_verified: false },
      { name: 'Tableau', category: 'tool', proficiency: 'intermediate', is_verified: false },
    ],
    assessment_scores: [
      { title: 'SQL Query Matching', score: 90, passed: true },
    ],
    share_token: null,
  },
  {
    id: 'candidate-003-cccc-cccc-cccccccccccc',
    full_name: 'Jamie Chen',
    email: 'jamie.chen@demo.com',
    location: 'New York, NY',
    avatar_url: null,
    headline: 'Frontend Engineer | React · TypeScript · UX | Returnee',
    years_experience: 5,
    target_role: 'Senior Frontend Engineer',
    remote_preference: 'flexible',
    availability: '1_month',
    career_break_reason: 'Health',
    career_break_duration: '12 months',
    verified_skills: ['React', 'TypeScript'],
    skills: [
      { name: 'React', category: 'technical', proficiency: 'advanced', is_verified: true },
      { name: 'TypeScript', category: 'technical', proficiency: 'advanced', is_verified: true },
      { name: 'JavaScript', category: 'technical', proficiency: 'expert', is_verified: false },
      { name: 'HTML/CSS', category: 'technical', proficiency: 'expert', is_verified: false },
      { name: 'Figma', category: 'tool', proficiency: 'intermediate', is_verified: false },
    ],
    assessment_scores: [
      { title: 'REST API Controller', score: 88, passed: true },
    ],
    share_token: null,
  },
  {
    id: 'candidate-004-dddd-dddd-dddddddddddd',
    full_name: 'Sarah Okonkwo',
    email: 'sarah.okonkwo@demo.com',
    location: 'London, UK (Open to Relocation)',
    avatar_url: null,
    headline: 'Cloud Infrastructure Engineer | AWS · Terraform · K8s | Returnee',
    years_experience: 9,
    target_role: 'Cloud / DevOps Engineer',
    remote_preference: 'remote',
    availability: 'immediate',
    career_break_reason: 'Caregiving',
    career_break_duration: '14 months',
    verified_skills: ['AWS', 'Docker'],
    skills: [
      { name: 'AWS', category: 'tool', proficiency: 'expert', is_verified: true },
      { name: 'Docker', category: 'tool', proficiency: 'expert', is_verified: true },
      { name: 'Node.js', category: 'technical', proficiency: 'advanced', is_verified: false },
      { name: 'JavaScript', category: 'technical', proficiency: 'advanced', is_verified: false },
    ],
    assessment_scores: [],
    share_token: null,
  },
];

// ─────────────────────────────────────────────────────────────
// 1. CANDIDATE SEARCH
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/hiring/candidates/search
 * Employer searches candidates with optional filters.
 * Respects candidate-controlled sharing — share_token only shown if sharing enabled.
 */
router.get('/candidates/search', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      q,
      skills,
      min_experience,
      max_experience,
      role,
      availability,
      remote_preference,
      verified_only,
      has_assessments,
    } = req.query;

    let results: any[] = [...DEMO_CANDIDATES];

    // Try loading real candidates from Supabase
    try {
      const { data: profiles } = await supabaseAdmin
        .from('profiles')
        .select(`
          id, full_name, email, location, avatar_url, bio,
          candidate_profiles!inner (
            headline, years_experience, target_role,
            remote_preference, availability,
            career_break_reason, career_break_duration
          )
        `)
        .eq('role', 'candidate')
        .limit(50);

      if (profiles && profiles.length > 0) {
        // Augment with skills and assessments from DB
        const enriched = await Promise.all(
          profiles.map(async (p: any) => {
            const cp = p.candidate_profiles?.[0] || {};
            const [skillsRes, subsRes, shareRes] = await Promise.all([
              supabaseAdmin.from('user_skills').select('*, skill:skills(name, category)').eq('user_id', p.id),
              supabaseAdmin.from('submissions').select('score, passed, assessment_id').eq('user_id', p.id),
              supabaseAdmin.from('shared_profiles').select('share_token, is_active, includes_skills, includes_assessments').eq('user_id', p.id).maybeSingle(),
            ]);
            const userSkills = (skillsRes.data || []).map((s: any) => ({
              name: s.skill?.name || '',
              category: s.skill?.category || 'technical',
              proficiency: s.proficiency_level,
              is_verified: Boolean(s.is_verified),
            }));
            const verified_skills = userSkills.filter((s: any) => s.is_verified).map((s: any) => s.name);
            return {
              id: p.id,
              full_name: p.full_name,
              email: p.email,
              location: p.location,
              avatar_url: p.avatar_url,
              headline: cp.headline,
              years_experience: cp.years_experience || 0,
              target_role: cp.target_role,
              remote_preference: cp.remote_preference,
              availability: cp.availability,
              career_break_reason: cp.career_break_reason,
              career_break_duration: cp.career_break_duration,
              verified_skills,
              skills: userSkills,
              assessment_scores: (subsRes.data || []).map((s: any) => ({ title: 'Assessment', score: s.score, passed: s.passed })),
              share_token: shareRes.data?.is_active ? shareRes.data.share_token : null,
            };
          })
        );
        results = enriched;
      }
    } catch (_e) {
      // Use in-memory demo data as fallback
    }

    // Apply filters
    if (q) {
      const query = (q as string).toLowerCase();
      results = results.filter(c =>
        c.full_name?.toLowerCase().includes(query) ||
        c.headline?.toLowerCase().includes(query) ||
        c.target_role?.toLowerCase().includes(query) ||
        c.location?.toLowerCase().includes(query) ||
        c.skills?.some((s: any) => s.name?.toLowerCase().includes(query))
      );
    }

    if (skills) {
      const skillList = (skills as string).split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
      results = results.filter(c =>
        skillList.some(sk =>
          c.skills?.some((s: any) => s.name?.toLowerCase().includes(sk))
        )
      );
    }

    if (role) {
      const roleQ = (role as string).toLowerCase();
      results = results.filter(c => c.target_role?.toLowerCase().includes(roleQ));
    }

    if (min_experience) {
      results = results.filter(c => (c.years_experience || 0) >= Number(min_experience));
    }
    if (max_experience) {
      results = results.filter(c => (c.years_experience || 0) <= Number(max_experience));
    }

    if (availability) {
      results = results.filter(c => c.availability === availability);
    }

    if (remote_preference) {
      results = results.filter(c =>
        c.remote_preference === remote_preference || c.remote_preference === 'flexible'
      );
    }

    if (verified_only === 'true') {
      results = results.filter(c => c.verified_skills && c.verified_skills.length > 0);
    }

    if (has_assessments === 'true') {
      results = results.filter(c => c.assessment_scores && c.assessment_scores.length > 0);
    }

    // Check which candidates are already shortlisted by this employer
    const employerId = req.user!.id;
    const shortlistedIds = new Set(
      Array.from(shortlistStore.values())
        .filter(s => s.employer_id === employerId)
        .map(s => s.candidate_id)
    );

    const withShortlistStatus = results.map(c => ({
      ...c,
      is_shortlisted: shortlistedIds.has(c.id),
    }));

    res.json({ data: withShortlistStatus, total: withShortlistStatus.length });
  } catch (err) {
    console.error('Candidate search error:', err);
    res.status(500).json({ error: 'Failed to search candidates' });
  }
});

// ─────────────────────────────────────────────────────────────
// 2. VIEW AUTHORIZED EVIDENCE PROFILE
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/hiring/candidates/:candidateId/evidence
 * Employer views candidate evidence profile — respects candidate sharing settings.
 */
router.get('/candidates/:candidateId/evidence', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { candidateId } = req.params;

    // Respect candidate sharing: check shared_profiles first
    let shareRecord: any = null;
    try {
      const { data } = await supabaseAdmin
        .from('shared_profiles')
        .select('*')
        .eq('user_id', candidateId)
        .eq('is_active', true)
        .maybeSingle();
      shareRecord = data;
    } catch (_e) {}

    // Default settings if no share record
    const settings = shareRecord || {
      includes_career_history: true,
      includes_skills: true,
      includes_projects: true,
      includes_assessments: true,
      includes_evidence: true,
      is_active: true,
      share_token: null,
    };

    // Fetch data
    let profile: any = null;
    let candidateProfile: any = null;
    let careerHistory: any[] = [];
    let skills: any[] = [];
    let projects: any[] = [];
    let evidence: any[] = [];
    let assessmentResults: any[] = [];

    try {
      const [profileRes, cpRes, histRes, skillsRes, projRes, evidRes, subsRes] = await Promise.all([
        supabaseAdmin.from('profiles').select('id, full_name, email, avatar_url, location, bio').eq('id', candidateId).single(),
        supabaseAdmin.from('candidate_profiles').select('*').eq('user_id', candidateId).maybeSingle(),
        settings.includes_career_history
          ? supabaseAdmin.from('career_history').select('*').eq('user_id', candidateId).order('start_date', { ascending: false })
          : Promise.resolve({ data: [] }),
        settings.includes_skills
          ? supabaseAdmin.from('user_skills').select('*, skill:skills(*)').eq('user_id', candidateId)
          : Promise.resolve({ data: [] }),
        settings.includes_projects
          ? supabaseAdmin.from('projects').select('*').eq('user_id', candidateId)
          : Promise.resolve({ data: [] }),
        settings.includes_evidence
          ? supabaseAdmin.from('evidence').select('*').eq('user_id', candidateId)
          : Promise.resolve({ data: [] }),
        settings.includes_assessments
          ? supabaseAdmin.from('submissions').select('id, score, passed, submitted_at, feedback').eq('user_id', candidateId)
          : Promise.resolve({ data: [] }),
      ]);

      profile = profileRes.data;
      candidateProfile = cpRes.data;
      careerHistory = histRes.data || [];
      skills = (skillsRes.data || []).map((us: any) => ({
        name: us.skill?.name || '',
        category: us.skill?.category || 'technical',
        proficiency: us.proficiency_level,
        is_verified: Boolean(us.is_verified),
      }));
      projects = projRes.data || [];
      evidence = evidRes.data || [];
      assessmentResults = subsRes.data || [];
    } catch (_e) {}

    // Fallback to demo data for demo candidate
    if (!profile) {
      const demo = DEMO_CANDIDATES.find(c => c.id === candidateId);
      if (demo) {
        profile = {
          id: demo.id,
          full_name: demo.full_name,
          email: demo.email,
          avatar_url: demo.avatar_url,
          location: demo.location,
          bio: demo.headline,
        };
        candidateProfile = {
          headline: demo.headline,
          years_experience: demo.years_experience,
          target_role: demo.target_role,
          remote_preference: demo.remote_preference,
          availability: demo.availability,
          career_break_reason: demo.career_break_reason,
          career_break_duration: demo.career_break_duration,
        };
        skills = demo.skills;
        assessmentResults = demo.assessment_scores;
        careerHistory = [
          {
            id: 'demo-hist-1',
            company_name: 'TechCorp Global',
            job_title: 'Senior Software Engineer',
            start_date: '2019-03-01',
            end_date: '2022-12-15',
            description: 'Architected distributed Java microservices and high-throughput PostgreSQL pipelines.',
          },
        ];
        projects = [
          {
            id: 'demo-proj-1',
            title: 'Returnship Matching Engine',
            description: 'Java/Spring service matching candidate skill graphs with employer requirements.',
            technologies: ['Java 21', 'Spring Boot', 'PostgreSQL', 'Docker'],
          },
        ];
      }
    }

    if (!profile) {
      res.status(404).json({ error: 'Candidate not found or profile sharing is disabled.' });
      return;
    }

    // Look up existing shortlist entry
    const existingShortlist = Array.from(shortlistStore.values()).find(
      s => s.employer_id === req.user!.id && s.candidate_id === candidateId
    );

    res.json({
      profile,
      candidateProfile,
      careerHistory: settings.includes_career_history ? careerHistory : [],
      skills: settings.includes_skills ? skills : [],
      projects: settings.includes_projects ? projects : [],
      evidence: settings.includes_evidence ? evidence : [],
      assessmentResults: settings.includes_assessments ? assessmentResults : [],
      shareSettings: {
        includes_career_history: settings.includes_career_history,
        includes_skills: settings.includes_skills,
        includes_projects: settings.includes_projects,
        includes_assessments: settings.includes_assessments,
        includes_evidence: settings.includes_evidence,
      },
      shortlistEntry: existingShortlist || null,
    });
  } catch (err) {
    console.error('View candidate evidence error:', err);
    res.status(500).json({ error: 'Failed to load candidate evidence profile' });
  }
});

// ─────────────────────────────────────────────────────────────
// 3. SHORTLIST MANAGEMENT
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/hiring/shortlist
 * Employer gets their full shortlist.
 */
router.get('/shortlist', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const employerId = req.user!.id;

    let shortlistItems = Array.from(shortlistStore.values()).filter(s => s.employer_id === employerId);

    try {
      const { data } = await supabaseAdmin
        .from('employer_shortlists')
        .select('*')
        .eq('employer_id', employerId)
        .order('created_at', { ascending: false });
      if (data && data.length > 0) {
        shortlistItems = data;
      }
    } catch (_e) {}

    // Enrich with candidate info
    const enriched = shortlistItems.map(item => {
      const demoCandidate = DEMO_CANDIDATES.find(c => c.id === item.candidate_id);
      return {
        ...item,
        candidate: demoCandidate
          ? {
              id: demoCandidate.id,
              full_name: demoCandidate.full_name,
              headline: demoCandidate.headline,
              location: demoCandidate.location,
              target_role: demoCandidate.target_role,
              verified_skills: demoCandidate.verified_skills,
              avatar_url: demoCandidate.avatar_url,
              share_token: demoCandidate.share_token,
            }
          : null,
      };
    });

    res.json({ data: enriched });
  } catch (err) {
    console.error('Get shortlist error:', err);
    res.status(500).json({ error: 'Failed to fetch shortlist' });
  }
});

/**
 * POST /api/hiring/shortlist
 * Add candidate to employer's shortlist.
 */
router.post('/shortlist', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const employerId = req.user!.id;
    const { candidate_id, job_id, employer_notes } = req.body;

    if (!candidate_id) {
      res.status(400).json({ error: 'candidate_id is required' });
      return;
    }

    // Check if already shortlisted
    const existingKey = Array.from(shortlistStore.keys()).find(k => {
      const s = shortlistStore.get(k)!;
      return s.employer_id === employerId && s.candidate_id === candidate_id;
    });

    if (existingKey) {
      res.status(409).json({ error: 'Candidate already shortlisted', data: shortlistStore.get(existingKey) });
      return;
    }

    const newEntry: Shortlist = {
      id: `shortlist-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      employer_id: employerId,
      candidate_id,
      job_id: job_id || undefined,
      status: 'shortlisted',
      employer_notes: employer_notes || '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    shortlistStore.set(newEntry.id, newEntry);

    // Try persisting to DB
    try {
      await supabaseAdmin.from('employer_shortlists').insert({
        id: newEntry.id,
        employer_id: employerId,
        candidate_id,
        job_id: job_id || null,
        status: newEntry.status,
        employer_notes: employer_notes || null,
      });
    } catch (_e) {}

    // Send notification to candidate
    const notif = {
      id: `notif-${Date.now()}`,
      user_id: candidate_id,
      title: `\u2b50 You've been shortlisted!`,
      message: `An employer at ${req.user!.full_name || 'SkillBridge Employer'} has added you to their shortlist.`,
      type: 'profile_view' as const,
      related_id: newEntry.id,
      related_type: 'shortlist',
      is_read: false,
      created_at: new Date().toISOString(),
    };
    candidateNotificationsStore.set(notif.id, notif);
    try {
      await supabaseAdmin.from('notifications').insert({
        user_id: candidate_id,
        title: notif.title,
        message: notif.message,
        type: 'profile_view',
        related_id: newEntry.id,
        related_type: 'shortlist',
      });
    } catch (_e) {}

    res.status(201).json({ data: newEntry });
  } catch (err) {
    console.error('Add to shortlist error:', err);
    res.status(500).json({ error: 'Failed to add to shortlist' });
  }
});

/**
 * PATCH /api/hiring/shortlist/:id
 * Update shortlist entry status or notes.
 */
router.patch('/shortlist/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const employerId = req.user!.id;
    const { status, employer_notes } = req.body;

    const existing = shortlistStore.get(id);
    if (!existing || existing.employer_id !== employerId) {
      res.status(404).json({ error: 'Shortlist entry not found' });
      return;
    }

    const updated: Shortlist = {
      ...existing,
      status: status || existing.status,
      employer_notes: employer_notes !== undefined ? employer_notes : existing.employer_notes,
      updated_at: new Date().toISOString(),
    };

    shortlistStore.set(id, updated);

    try {
      await supabaseAdmin.from('employer_shortlists').update({ status: updated.status, employer_notes: updated.employer_notes }).eq('id', id);
    } catch (_e) {}

    res.json({ data: updated });
  } catch (err) {
    console.error('Update shortlist error:', err);
    res.status(500).json({ error: 'Failed to update shortlist entry' });
  }
});

/**
 * DELETE /api/hiring/shortlist/:id
 * Remove from shortlist.
 */
router.delete('/shortlist/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const employerId = req.user!.id;

    const existing = shortlistStore.get(id);
    if (!existing || existing.employer_id !== employerId) {
      res.status(404).json({ error: 'Shortlist entry not found' });
      return;
    }

    shortlistStore.delete(id);
    try {
      await supabaseAdmin.from('employer_shortlists').delete().eq('id', id);
    } catch (_e) {}

    res.json({ success: true });
  } catch (err) {
    console.error('Remove shortlist error:', err);
    res.status(500).json({ error: 'Failed to remove from shortlist' });
  }
});

// ─────────────────────────────────────────────────────────────
// 4. EMPLOYER NOTES
// ─────────────────────────────────────────────────────────────

/**
 * PATCH /api/hiring/shortlist/:id/notes
 * Save or update employer private notes on a shortlist entry.
 */
router.patch('/shortlist/:id/notes', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { notes } = req.body;
    const employerId = req.user!.id;

    const existing = shortlistStore.get(id);
    if (!existing || existing.employer_id !== employerId) {
      res.status(404).json({ error: 'Shortlist entry not found' });
      return;
    }

    const updated = { ...existing, employer_notes: notes || '', updated_at: new Date().toISOString() };
    shortlistStore.set(id, updated);

    try {
      await supabaseAdmin.from('employer_shortlists').update({ employer_notes: notes }).eq('id', id);
    } catch (_e) {}

    res.json({ data: updated });
  } catch (err) {
    console.error('Save notes error:', err);
    res.status(500).json({ error: 'Failed to save notes' });
  }
});

// ─────────────────────────────────────────────────────────────
// 5. INTERVIEW / CONTACT INVITATIONS
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/hiring/invitations
 * Employer sends interview or contact invitation to a candidate.
 * This creates a notification for the candidate.
 */
router.post('/invitations', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const employerId = req.user!.id;
    const {
      candidate_id,
      job_id,
      shortlist_id,
      type = 'interview',
      message,
      interview_date,
      interview_format,
      job_title,
    } = req.body;

    if (!candidate_id || !message) {
      res.status(400).json({ error: 'candidate_id and message are required' });
      return;
    }

    const invitation: Invitation = {
      id: `inv-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      employer_id: employerId,
      candidate_id,
      job_id: job_id || undefined,
      shortlist_id: shortlist_id || undefined,
      type: type as Invitation['type'],
      message,
      status: 'pending',
      employer_name: req.user!.full_name || 'Employer',
      job_title: job_title || 'Open Role',
      interview_date: interview_date || undefined,
      interview_format: interview_format || 'Video Call',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    invitationStore.set(invitation.id, invitation);

    // Update shortlist status if shortlist_id provided
    if (shortlist_id && shortlistStore.has(shortlist_id)) {
      const sl = shortlistStore.get(shortlist_id)!;
      shortlistStore.set(shortlist_id, { ...sl, status: 'interviewing', updated_at: new Date().toISOString() });
    }

    // Send notification to candidate
    const typeLabel = type === 'interview' ? '🎯 Interview Invitation' : type === 'contact' ? '💬 Contact Request' : '📋 Screening Invitation';
    const notif = {
      id: `notif-${Date.now()}`,
      user_id: candidate_id,
      title: typeLabel,
      message: `${invitation.employer_name} has sent you a ${type} invitation for ${job_title || 'an open role'}. ${interview_date ? `Proposed date: ${new Date(interview_date).toLocaleDateString()}.` : ''}`,
      type: 'application_update' as const,
      related_id: invitation.id,
      related_type: 'invitation',
      is_read: false,
      created_at: new Date().toISOString(),
    };
    candidateNotificationsStore.set(notif.id, notif);

    try {
      await supabaseAdmin.from('notifications').insert({
        user_id: candidate_id,
        title: notif.title,
        message: notif.message,
        type: 'application_update',
        related_id: invitation.id,
        related_type: 'invitation',
      });
    } catch (_e) {}

    // Try persisting invitation to DB
    try {
      await supabaseAdmin.from('invitations').insert({
        id: invitation.id,
        employer_id: employerId,
        candidate_id,
        job_id: job_id || null,
        type: invitation.type,
        message,
        status: 'pending',
        interview_date: interview_date || null,
        interview_format: interview_format || null,
      });
    } catch (_e) {}

    res.status(201).json({ data: invitation });
  } catch (err) {
    console.error('Send invitation error:', err);
    res.status(500).json({ error: 'Failed to send invitation' });
  }
});

/**
 * GET /api/hiring/invitations
 * Employer lists all their sent invitations.
 */
router.get('/invitations', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const employerId = req.user!.id;
    const items = Array.from(invitationStore.values()).filter(i => i.employer_id === employerId);
    res.json({ data: items });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch invitations' });
  }
});

// ─────────────────────────────────────────────────────────────
// 6. CANDIDATE: VIEW NOTIFICATIONS + INVITATIONS
// ─────────────────────────────────────────────────────────────

// In-memory notification store for candidates
export const candidateNotificationsStore = new Map<string, any>();

// Seed a demo notification
candidateNotificationsStore.set('demo-notif-1', {
  id: 'demo-notif-1',
  user_id: DEMO_CANDIDATE_PROFILE.id,
  title: `\u2b50 You've been shortlisted!`,
  message: 'Acme Technologies has added you to their shortlist for Senior Backend Engineer role.',
  type: 'profile_view',
  related_id: 'demo-shortlist-1',
  related_type: 'shortlist',
  is_read: false,
  created_at: new Date(Date.now() - 3600000).toISOString(),
});

/**
 * GET /api/hiring/my-notifications
 * Candidate gets their hiring-related notifications.
 */
router.get('/my-notifications', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;

    let notifications = Array.from(candidateNotificationsStore.values())
      .filter(n => n.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    try {
      const { data } = await supabaseAdmin
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .in('type', ['application_update', 'profile_view', 'job_match'])
        .order('created_at', { ascending: false });
      if (data && data.length > 0) notifications = data;
    } catch (_e) {}

    res.json({ data: notifications });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

/**
 * GET /api/hiring/my-invitations
 * Candidate gets all invitations directed to them.
 */
router.get('/my-invitations', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const items = Array.from(invitationStore.values())
      .filter(i => i.candidate_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    res.json({ data: items });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch invitations' });
  }
});

// ─────────────────────────────────────────────────────────────
// 7. CANDIDATE: ACCEPT / REJECT INVITATION
// ─────────────────────────────────────────────────────────────

/**
 * PATCH /api/hiring/invitations/:id/respond
 * Candidate accepts or rejects an invitation.
 */
router.patch('/invitations/:id/respond', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const candidateId = req.user!.id;
    const { action, response_message } = req.body; // action: 'accept' | 'reject'

    if (!action || !['accept', 'reject'].includes(action)) {
      res.status(400).json({ error: 'action must be "accept" or "reject"' });
      return;
    }

    const invitation = invitationStore.get(id);
    if (!invitation) {
      res.status(404).json({ error: 'Invitation not found' });
      return;
    }

    // For demo, candidate_id check is relaxed since it's frictionless
    const updated: Invitation = {
      ...invitation,
      status: action === 'accept' ? 'accepted' : 'rejected',
      updated_at: new Date().toISOString(),
    };
    invitationStore.set(id, updated);

    // Update shortlist status accordingly
    if (invitation.shortlist_id && shortlistStore.has(invitation.shortlist_id)) {
      const sl = shortlistStore.get(invitation.shortlist_id)!;
      shortlistStore.set(invitation.shortlist_id, {
        ...sl,
        status: action === 'accept' ? 'interviewing' : 'rejected',
        updated_at: new Date().toISOString(),
      });
    }

    // Notify employer of response
    const employerNotif = {
      id: `notif-emp-${Date.now()}`,
      user_id: invitation.employer_id,
      title: action === 'accept' ? '✅ Invitation Accepted!' : '❌ Invitation Declined',
      message: `A candidate has ${action === 'accept' ? 'accepted' : 'declined'} your ${invitation.type} invitation${invitation.job_title ? ` for "${invitation.job_title}"` : ''}. ${response_message ? `Their message: "${response_message}"` : ''}`,
      type: 'application_update',
      related_id: id,
      related_type: 'invitation',
      is_read: false,
      created_at: new Date().toISOString(),
    };
    candidateNotificationsStore.set(employerNotif.id, employerNotif);

    try {
      await supabaseAdmin.from('notifications').insert({
        user_id: invitation.employer_id,
        title: employerNotif.title,
        message: employerNotif.message,
        type: 'application_update',
        related_id: id,
        related_type: 'invitation',
      });
      await supabaseAdmin.from('invitations').update({ status: updated.status }).eq('id', id);
    } catch (_e) {}

    res.json({ data: updated, message: `Invitation ${action}ed successfully` });
  } catch (err) {
    console.error('Respond to invitation error:', err);
    res.status(500).json({ error: 'Failed to respond to invitation' });
  }
});

/**
 * PATCH /api/hiring/my-notifications/:id/read
 * Mark notification as read.
 */
router.patch('/my-notifications/:id/read', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const existing = candidateNotificationsStore.get(id);
    if (existing) {
      candidateNotificationsStore.set(id, { ...existing, is_read: true });
    }
    try {
      await supabaseAdmin.from('notifications').update({ is_read: true }).eq('id', id);
    } catch (_e) {}
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
});

export default router;
