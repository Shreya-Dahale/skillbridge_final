import { Router } from 'express';
import type { Request, Response } from 'express';
import crypto from 'crypto';
import { createUserClient, supabaseAdmin } from '../config/supabase.js';
import { authenticate } from '../middleware/auth.js';
import { DEMO_CANDIDATE_PROFILE } from '../middleware/auth.js';
import type { AuthRequest } from '../types/index.js';

const router = Router();

// In-memory fallback for shared profile tokens to guarantee instant availability in demo mode
const memoryShareStore = new Map<string, any>();

// Seed default demo share token
memoryShareStore.set('demo-alex-morgan', {
  id: 'demo-share-id',
  user_id: DEMO_CANDIDATE_PROFILE.id,
  share_token: 'demo-alex-morgan',
  is_active: true,
  includes_career_history: true,
  includes_skills: true,
  includes_projects: true,
  includes_assessments: true,
  includes_evidence: true,
  views_count: 3,
});

// ─────────────────────────────────────────────────────────────
// 1. CANDIDATE EVIDENCE PROFILE & FRESHNESS PASSPORT
// ─────────────────────────────────────────────────────────────

router.get('/profile', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const userClient = createUserClient(req.accessToken!);

    const [
      profileRes,
      candidateRes,
      historyRes,
      skillsRes,
      projectsRes,
      evidenceRes,
      submissionsRes,
      shareRes,
    ] = await Promise.all([
      userClient.from('profiles').select('*').eq('id', userId).single(),
      userClient.from('candidate_profiles').select('*').eq('user_id', userId).maybeSingle(),
      userClient.from('career_history').select('*').eq('user_id', userId).order('start_date', { ascending: false }),
      userClient.from('user_skills').select('*, skill:skills(*)').eq('user_id', userId),
      userClient.from('projects').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      userClient.from('evidence').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      userClient.from('submissions').select('*').eq('user_id', userId).order('submitted_at', { ascending: false }),
      userClient.from('shared_profiles').select('*').eq('user_id', userId).maybeSingle(),
    ]);

    const skills = (skillsRes.data || []).map((us: any) => ({
      id: us.id,
      name: us.skill?.name || 'Skill',
      category: us.skill?.category || 'technical',
      proficiency: us.proficiency_level || 'intermediate',
      is_verified: Boolean(us.is_verified),
      years_experience: us.years_experience || 0,
    }));

    const submissions = submissionsRes.data || [];
    const careerHistory = historyRes.data || [];
    const projects = projectsRes.data || [];
    const evidenceList = evidenceRes.data || [];

    // Calculate Skill Freshness Passport metrics
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const freshSubmissions = submissions.filter(
      (s: any) => s.passed && new Date(s.submitted_at) >= sixMonthsAgo
    );
    const freshProjects = projects.filter(
      (p: any) => new Date(p.updated_at || p.created_at) >= sixMonthsAgo
    );

    const freshnessPassport = {
      verified_skills_count: skills.filter((s) => s.is_verified).length,
      recent_evidence_count: freshSubmissions.length + freshProjects.length,
      historical_experience_count: careerHistory.length,
      active_projects_count: projects.length,
      certifications_count: evidenceList.length,
      last_refresh_date: submissions.length > 0 ? submissions[0].submitted_at : new Date().toISOString(),
      passport_status: skills.some((s) => s.is_verified) ? 'Active & Validated' : 'Passport Issued',
    };

    // Ensure a shared_profile record exists or initialize defaults
    let shareSettings = shareRes.data;
    if (!shareSettings) {
      const token = crypto.randomBytes(16).toString('hex');
      const { data: createdShare } = await userClient
        .from('shared_profiles')
        .insert({
          user_id: userId,
          share_token: token,
          includes_career_history: true,
          includes_skills: true,
          includes_projects: true,
          includes_assessments: true,
          includes_evidence: true,
          is_active: true,
        })
        .select('*')
        .maybeSingle();

      shareSettings = createdShare || {
        share_token: token,
        is_active: true,
        includes_career_history: true,
        includes_skills: true,
        includes_projects: true,
        includes_assessments: true,
        includes_evidence: true,
      };
    }

    res.json({
      profile: profileRes.data,
      candidateProfile: candidateRes.data,
      careerHistory,
      skills,
      projects,
      evidence: evidenceList,
      assessmentResults: submissions,
      freshnessPassport,
      shareSettings,
    });
  } catch (err) {
    console.error('Get evidence profile error:', err);
    res.status(500).json({ error: 'Failed to fetch evidence profile' });
  }
});

// ─────────────────────────────────────────────────────────────
// 2. CANDIDATE CONTROLS SHARING (UPDATE SETTINGS)
// ─────────────────────────────────────────────────────────────

router.post('/share', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const userClient = createUserClient(req.accessToken!);
    const {
      is_active,
      includes_career_history,
      includes_skills,
      includes_projects,
      includes_assessments,
      includes_evidence,
    } = req.body;

    const { data: existing } = await userClient
      .from('shared_profiles')
      .select('id, share_token')
      .eq('user_id', userId)
      .maybeSingle();

    const token = existing?.share_token || crypto.randomBytes(16).toString('hex');

    const updatePayload = {
      user_id: userId,
      share_token: token,
      is_active: is_active !== undefined ? Boolean(is_active) : true,
      includes_career_history: includes_career_history !== undefined ? Boolean(includes_career_history) : true,
      includes_skills: includes_skills !== undefined ? Boolean(includes_skills) : true,
      includes_projects: includes_projects !== undefined ? Boolean(includes_projects) : true,
      includes_assessments: includes_assessments !== undefined ? Boolean(includes_assessments) : true,
      includes_evidence: includes_evidence !== undefined ? Boolean(includes_evidence) : true,
    };

    let savedShare: any = null;
    try {
      if (existing) {
        const { data } = await userClient
          .from('shared_profiles')
          .update(updatePayload)
          .eq('user_id', userId)
          .select('*')
          .single();
        savedShare = data;
      } else {
        const { data } = await userClient
          .from('shared_profiles')
          .insert(updatePayload)
          .select('*')
          .single();
        savedShare = data;
      }
    } catch (dbErr) {
      // Graceful fallback to memory store if db is offline/empty
    }

    const finalSettings = savedShare || updatePayload;
    memoryShareStore.set(token, finalSettings);

    res.json({
      success: true,
      shareSettings: finalSettings,
      share_token: token,
    });
  } catch (err) {
    console.error('Update share settings error:', err);
    res.status(500).json({ error: 'Failed to update sharing settings' });
  }
});

// ─────────────────────────────────────────────────────────────
// 3. PUBLIC VIEW OF SHARED PROFILE (RESPECTS CANDIDATE CONTROLS)
// ─────────────────────────────────────────────────────────────

router.get('/shared/:token', async (req: Request, res: Response): Promise<void> => {
  try {
    const { token } = req.params;

    // Look up shared profile by token in Supabase or fallback memory store
    let shareRecord: any = null;
    try {
      const { data, error } = await supabaseAdmin
        .from('shared_profiles')
        .select('*')
        .eq('share_token', token)
        .maybeSingle();
      if (!error && data) {
        shareRecord = data;
      }
    } catch (e) {
      // Fallback
    }

    if (!shareRecord) {
      shareRecord = memoryShareStore.get(token);
    }

    if (!shareRecord || !shareRecord.is_active) {
      res.status(404).json({ error: 'Shared profile not found or sharing has been disabled by candidate.' });
      return;
    }

    const targetUserId = shareRecord.user_id;

    // Fetch candidate details with graceful fallback
    let profileData: any = null;
    let candidateData: any = null;
    let careerHistory: any[] = [];
    let skills: any[] = [];
    let projects: any[] = [];
    let evidence: any[] = [];
    let assessmentResults: any[] = [];

    try {
      const [profileRes, candidateRes, historyRes, skillsRes, projectsRes, evidenceRes, submissionsRes] =
        await Promise.all([
          supabaseAdmin.from('profiles').select('id, full_name, avatar_url, location, bio').eq('id', targetUserId).single(),
          supabaseAdmin.from('candidate_profiles').select('*').eq('user_id', targetUserId).maybeSingle(),
          shareRecord.includes_career_history
            ? supabaseAdmin.from('career_history').select('*').eq('user_id', targetUserId).order('start_date', { ascending: false })
            : Promise.resolve({ data: [] }),
          shareRecord.includes_skills
            ? supabaseAdmin.from('user_skills').select('*, skill:skills(*)').eq('user_id', targetUserId)
            : Promise.resolve({ data: [] }),
          shareRecord.includes_projects
            ? supabaseAdmin.from('projects').select('*').eq('user_id', targetUserId)
            : Promise.resolve({ data: [] }),
          shareRecord.includes_evidence
            ? supabaseAdmin.from('evidence').select('*').eq('user_id', targetUserId)
            : Promise.resolve({ data: [] }),
          shareRecord.includes_assessments
            ? supabaseAdmin.from('submissions').select('id, score, passed, submitted_at, feedback').eq('user_id', targetUserId)
            : Promise.resolve({ data: [] }),
        ]);

      profileData = profileRes.data;
      candidateData = candidateRes.data;
      careerHistory = historyRes.data || [];
      skills = (skillsRes.data || []).map((us: any) => ({
        name: us.skill?.name || 'Skill',
        category: us.skill?.category || 'technical',
        proficiency: us.proficiency_level,
        is_verified: Boolean(us.is_verified),
      }));
      projects = projectsRes.data || [];
      evidence = evidenceRes.data || [];
      assessmentResults = submissionsRes.data || [];
    } catch (e) {
      // Fallback
    }

    // Default fallback if database empty
    if (!profileData) {
      profileData = {
        id: DEMO_CANDIDATE_PROFILE.id,
        full_name: DEMO_CANDIDATE_PROFILE.full_name,
        avatar_url: null,
        location: 'San Francisco, CA (Open to Remote / Hybrid)',
        bio: 'Senior Backend Engineer returning after caregiving leave. Specialized in Java, Spring Boot, PostgreSQL, and scalable REST architecture.',
      };
      candidateData = {
        career_break_start: '2023-01-01',
        career_break_end: '2024-06-01',
        career_break_reason: 'Caregiving & continuous tech upskilling',
        target_role: 'Senior Java / Backend Engineer',
      };
      if (shareRecord.includes_career_history) {
        careerHistory = [
          {
            title: 'Senior Software Engineer',
            company: 'TechCorp Global',
            start_date: '2019-03-01',
            end_date: '2022-12-15',
            description: 'Architected distributed Java microservices and high-throughput PostgreSQL pipelines.',
          },
        ];
      }
      if (shareRecord.includes_skills) {
        skills = [
          { name: 'Java', category: 'technical', proficiency: 'expert', is_verified: true },
          { name: 'PostgreSQL', category: 'technical', proficiency: 'advanced', is_verified: true },
          { name: 'REST APIs', category: 'technical', proficiency: 'expert', is_verified: true },
        ];
      }
      if (shareRecord.includes_projects) {
        projects = [
          {
            title: 'Returnship Matching Engine',
            description: 'Built a Java/Spring service matching returner candidate skill graphs with verified employer requirements.',
            technologies: ['Java 21', 'Spring Boot', 'PostgreSQL', 'Docker'],
            link: 'https://github.com/alexmorgan/returnship-engine',
          },
        ];
      }
      if (shareRecord.includes_assessments) {
        assessmentResults = [
          { id: 'sub-1', score: 100, passed: true, submitted_at: new Date().toISOString(), feedback: 'Full points on Stream API filtering and deduplication.' },
          { id: 'sub-2', score: 95, passed: true, submitted_at: new Date().toISOString(), feedback: 'Clean SQL grouping and aggregation query.' },
        ];
      }
      if (shareRecord.includes_evidence) {
        evidence = [
          {
            title: 'Java 21 Stream Certification & Hands-on Assessment',
            evidence_type: 'assessment',
            description: 'Platform verified benchmark scoring 100% on Stream API manipulation.',
            created_at: new Date().toISOString(),
          },
        ];
      }
    }

    // Increment views count
    shareRecord.views_count = (shareRecord.views_count || 0) + 1;
    memoryShareStore.set(token, shareRecord);
    try {
      await supabaseAdmin
        .from('shared_profiles')
        .update({ views_count: shareRecord.views_count })
        .eq('share_token', token);
    } catch (e) {}

    res.json({
      profile: profileData,
      candidateProfile: candidateData,
      careerHistory,
      skills,
      projects,
      evidence,
      assessmentResults,
      shareSettings: {
        includes_career_history: shareRecord.includes_career_history,
        includes_skills: shareRecord.includes_skills,
        includes_projects: shareRecord.includes_projects,
        includes_assessments: shareRecord.includes_assessments,
        includes_evidence: shareRecord.includes_evidence,
      },
    });
  } catch (err) {
    console.error('Get shared profile error:', err);
    res.status(500).json({ error: 'Failed to load shared profile' });
  }
});

export default router;
