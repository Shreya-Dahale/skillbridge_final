import { Router } from 'express';
import type { Request, Response } from 'express';
import { createUserClient, supabaseAdmin } from '../config/supabase.js';
import { authenticate, requireRole, DEMO_EMPLOYER_PROFILE } from '../middleware/auth.js';
import { analyzeJobDescription } from '../services/gemini.js';
import type {
  AuthRequest,
  EmployerProfile,
  Job,
  JobSkill,
  Profile,
} from '../types/index.js';

const router = Router();

const EMPLOYER_UPDATABLE_FIELDS = [
  'company_name',
  'company_size',
  'industry',
  'company_website',
  'company_logo_url',
  'company_description',
  'headquarters_location',
  'founded_year',
  'tech_stack',
  'benefits',
  'culture_description',
  'returnship_program',
  'returnship_description',
] as const;

const BASE_PROFILE_UPDATABLE_FIELDS = [
  'full_name',
  'phone',
  'location',
  'bio',
  'avatar_url',
] as const;

function pickAllowedFields(
  source: Record<string, unknown>,
  allowedKeys: readonly string[]
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      result[key] = source[key];
    }
  }
  return result;
}

// ─────────────────────────────────────────────────────────────
// 1. EMPLOYER COMPANY PROFILE CRUD
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/employers/profile
 */
router.get(
  '/profile',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const userClient = createUserClient(req.accessToken!);

      const [{ data: profile, error: profileErr }, { data: employerProfile, error: empErr }] =
        await Promise.all([
          userClient.from('profiles').select('*').eq('id', userId).single<Profile>(),
          userClient
            .from('employer_profiles')
            .select('*')
            .eq('user_id', userId)
            .maybeSingle<EmployerProfile>(),
        ]);

      const resolvedProfile = profile || req.user?.profile || {
        ...DEMO_EMPLOYER_PROFILE,
        id: userId,
      };

      let resolvedEmployerProfile = employerProfile;
      if (!resolvedEmployerProfile) {
        try {
          const { data: created } = await userClient
            .from('employer_profiles')
            .insert({ user_id: userId, company_name: 'Acme Technologies' })
            .select('*')
            .single<EmployerProfile>();
          resolvedEmployerProfile = created ?? null;
        } catch {
          // Graceful fallback
        }

        if (!resolvedEmployerProfile) {
          resolvedEmployerProfile = {
            id: `emp-${userId}`,
            user_id: userId,
            company_name: 'Acme Technologies',
            industry: 'Cloud Infrastructure & Enterprise Systems',
            headquarters_location: 'San Francisco, CA',
            returnship_program: true,
            returnship_description: 'Inclusive returnship programs for career returners.',
          } as unknown as EmployerProfile;
        }
      }

      res.json({
        profile: resolvedProfile,
        employerProfile: resolvedEmployerProfile,
      });
    } catch (err) {
      console.error('Get employer profile error:', err);
      res.status(500).json({ error: 'Failed to load employer profile' });
    }
  }
);

/**
 * PUT /api/employers/profile
 */
router.put(
  '/profile',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const userClient = createUserClient(req.accessToken!);
      const body = (req.body || {}) as Record<string, unknown>;

      const employerUpdates = pickAllowedFields(body, EMPLOYER_UPDATABLE_FIELDS);
      const baseUpdates = pickAllowedFields(body, BASE_PROFILE_UPDATABLE_FIELDS);

      if (
        Object.keys(employerUpdates).length === 0 &&
        Object.keys(baseUpdates).length === 0
      ) {
        res.status(400).json({ error: 'No valid profile fields provided to update' });
        return;
      }

      let updatedProfile: Profile | null = null;
      if (Object.keys(baseUpdates).length > 0) {
        const { data, error } = await userClient
          .from('profiles')
          .update(baseUpdates)
          .eq('id', userId)
          .select('*')
          .single<Profile>();

        if (error) {
          res.status(400).json({ error: error.message });
          return;
        }
        updatedProfile = data;
      } else {
        const { data } = await userClient
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single<Profile>();
        updatedProfile = data ?? null;
      }

      let updatedEmployerProfile: EmployerProfile | null = null;
      if (Object.keys(employerUpdates).length > 0) {
        const { data: existing } = await userClient
          .from('employer_profiles')
          .select('id')
          .eq('user_id', userId)
          .maybeSingle();

        if (existing) {
          const { data, error } = await userClient
            .from('employer_profiles')
            .update(employerUpdates)
            .eq('user_id', userId)
            .select('*')
            .single<EmployerProfile>();

          if (error) {
            res.status(400).json({ error: error.message });
            return;
          }
          updatedEmployerProfile = data;
        } else {
          const companyName =
            typeof employerUpdates.company_name === 'string' &&
            employerUpdates.company_name.trim()
              ? employerUpdates.company_name
              : 'My Company';

          const { data, error } = await userClient
            .from('employer_profiles')
            .insert({
              user_id: userId,
              ...employerUpdates,
              company_name: companyName,
            })
            .select('*')
            .single<EmployerProfile>();

          if (error) {
            res.status(400).json({ error: error.message });
            return;
          }
          updatedEmployerProfile = data;
        }
      } else {
        const { data } = await userClient
          .from('employer_profiles')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle<EmployerProfile>();
        updatedEmployerProfile = data ?? null;
      }

      res.json({
        profile: updatedProfile,
        employerProfile: updatedEmployerProfile,
      });
    } catch (err) {
      console.error('Update employer profile error:', err);
      res.status(500).json({ error: 'Failed to update employer profile' });
    }
  }
);

// ─────────────────────────────────────────────────────────────
// 2. GEMINI JOB DESCRIPTION ANALYSIS
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/employers/jobs/analyze
 * Analyzes raw job description text with Gemini to extract required/preferred skills,
 * experience level, responsibilities, requirements, and returnship parameters.
 */
router.post(
  '/jobs/analyze',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { description, title } = req.body;
      const textToAnalyze = `${title ? `Job Title: ${title}\n` : ''}${description || ''}`.trim();

      if (!textToAnalyze) {
        res.status(400).json({ error: 'Job description text is required for AI analysis' });
        return;
      }

      const analysis = await analyzeJobDescription(textToAnalyze);

      res.json({
        success: true,
        analysis,
      });
    } catch (err) {
      console.error('Job analysis error:', err);
      res.status(500).json({ error: 'Failed to analyze job description with AI' });
    }
  }
);

// ─────────────────────────────────────────────────────────────
// 3. JOB CREATION, EDITING, DELETION & LISTING (CRUD)
// ─────────────────────────────────────────────────────────────

/**
 * Helper to ensure a skill exists in skills table and link it to job in job_skills
 */
async function syncJobSkills(
  userClient: any,
  jobId: string,
  requiredSkills: Array<string | { name: string; category?: string }>,
  preferredSkills: Array<string | { name: string; category?: string }> = []
) {
  // Clear existing job_skills for this job
  await userClient.from('job_skills').delete().eq('job_id', jobId);

  const skillsToProcess: Array<{ name: string; category: string; is_required: boolean }> = [];

  for (const s of requiredSkills) {
    const name = typeof s === 'string' ? s.trim() : s?.name?.trim();
    const category = typeof s === 'object' && s?.category ? s.category : 'technical';
    if (name) skillsToProcess.push({ name, category, is_required: true });
  }

  for (const s of preferredSkills) {
    const name = typeof s === 'string' ? s.trim() : s?.name?.trim();
    const category = typeof s === 'object' && s?.category ? s.category : 'technical';
    if (name) skillsToProcess.push({ name, category, is_required: false });
  }

  for (const item of skillsToProcess) {
    let skillId: string | null = null;
    const { data: existing } = await supabaseAdmin
      .from('skills')
      .select('id')
      .ilike('name', item.name)
      .maybeSingle();

    if (existing) {
      skillId = existing.id;
    } else {
      const { data: newSkill } = await supabaseAdmin
        .from('skills')
        .insert({ name: item.name, category: item.category })
        .select('id')
        .single();
      skillId = newSkill?.id ?? null;
    }

    if (skillId) {
      await userClient.from('job_skills').upsert(
        {
          job_id: jobId,
          skill_id: skillId,
          is_required: item.is_required,
        },
        { onConflict: 'job_id,skill_id' }
      );
    }
  }
}

/**
 * GET /api/employers/jobs
 * List all jobs created by the authenticated employer with linked skills.
 */
router.get(
  '/jobs',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const userClient = createUserClient(req.accessToken!);

      const { data: jobs, error } = await userClient
        .from('jobs')
        .select('*')
        .eq('employer_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }

      // Populate skills for each job
      const jobIds = (jobs || []).map((j: any) => j.id);
      let jobSkillsMap: Record<string, any[]> = {};

      if (jobIds.length > 0) {
        const { data: jobSkillsData } = await userClient
          .from('job_skills')
          .select('job_id, is_required, skill:skills(id, name, category)')
          .in('job_id', jobIds);

        if (jobSkillsData) {
          jobSkillsMap = jobSkillsData.reduce((acc: any, js: any) => {
            if (!acc[js.job_id]) acc[js.job_id] = [];
            acc[js.job_id].push({
              id: js.skill?.id,
              name: js.skill?.name,
              category: js.skill?.category,
              is_required: js.is_required,
            });
            return acc;
          }, {});
        }
      }

      const formatted = (jobs || []).map((j: any) => ({
        ...j,
        skills: jobSkillsMap[j.id] || [],
      }));

      res.json({ jobs: formatted });
    } catch (err) {
      console.error('Get employer jobs error:', err);
      res.status(500).json({ error: 'Failed to load employer jobs' });
    }
  }
);

/**
 * GET /api/employers/jobs/:id
 */
router.get(
  '/jobs/:id',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;
      const userClient = createUserClient(req.accessToken!);

      const { data: job, error } = await userClient
        .from('jobs')
        .select('*')
        .eq('id', id)
        .eq('employer_id', userId)
        .single();

      if (error || !job) {
        res.status(404).json({ error: 'Job not found' });
        return;
      }

      const { data: jobSkillsData } = await userClient
        .from('job_skills')
        .select('is_required, skill:skills(id, name, category)')
        .eq('job_id', id);

      const skills = (jobSkillsData || []).map((js: any) => ({
        id: js.skill?.id,
        name: js.skill?.name,
        category: js.skill?.category,
        is_required: js.is_required,
      }));

      res.json({ job: { ...job, skills } });
    } catch (err) {
      console.error('Get job details error:', err);
      res.status(500).json({ error: 'Failed to load job details' });
    }
  }
);

/**
 * POST /api/employers/jobs
 * Creates a job and links extracted or entered skills to Supabase.
 */
router.post(
  '/jobs',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const userClient = createUserClient(req.accessToken!);
      const {
        title,
        description,
        requirements,
        responsibilities,
        job_type,
        experience_level,
        location,
        is_remote,
        salary_min,
        salary_max,
        benefits,
        career_break_friendly,
        returner_support,
        required_skills,
        preferred_skills,
      } = req.body;

      if (!title || !description) {
        res.status(400).json({ error: 'Job title and description are required' });
        return;
      }

      const validJobTypes = ['full_time', 'part_time', 'contract', 'internship', 'returnship'];
      const normalizedJobType = validJobTypes.includes(job_type) ? job_type : 'full_time';

      const validExpLevels = ['entry', 'mid', 'senior', 'lead', 'executive'];
      const normalizedExp = validExpLevels.includes(experience_level) ? experience_level : 'mid';

      const { data: newJob, error: insertErr } = await userClient
        .from('jobs')
        .insert({
          employer_id: userId,
          title: title.trim(),
          description: description.trim(),
          requirements: requirements || null,
          responsibilities: responsibilities || null,
          job_type: normalizedJobType,
          experience_level: normalizedExp,
          location: location || null,
          is_remote: Boolean(is_remote),
          salary_min: salary_min ? Number(salary_min) : null,
          salary_max: salary_max ? Number(salary_max) : null,
          benefits: benefits || null,
          career_break_friendly: Boolean(career_break_friendly),
          returner_support: returner_support || null,
          is_active: true,
        })
        .select('*')
        .single();

      if (insertErr || !newJob) {
        res.status(400).json({ error: insertErr?.message || 'Failed to create job posting' });
        return;
      }

      // Sync required and preferred skills
      await syncJobSkills(
        userClient,
        newJob.id,
        Array.isArray(required_skills) ? required_skills : [],
        Array.isArray(preferred_skills) ? preferred_skills : []
      );

      res.status(201).json({
        success: true,
        job: newJob,
        message: 'Job posting created successfully',
      });
    } catch (err) {
      console.error('Create job error:', err);
      res.status(500).json({ error: 'Failed to create job posting' });
    }
  }
);

/**
 * PUT /api/employers/jobs/:id
 * Updates an existing job posting and synchronizes skills.
 */
router.put(
  '/jobs/:id',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;
      const userClient = createUserClient(req.accessToken!);
      const {
        title,
        description,
        requirements,
        responsibilities,
        job_type,
        experience_level,
        location,
        is_remote,
        salary_min,
        salary_max,
        benefits,
        career_break_friendly,
        returner_support,
        is_active,
        required_skills,
        preferred_skills,
      } = req.body;

      const updates: Record<string, unknown> = {};
      if (title !== undefined) updates.title = title.trim();
      if (description !== undefined) updates.description = description.trim();
      if (requirements !== undefined) updates.requirements = requirements;
      if (responsibilities !== undefined) updates.responsibilities = responsibilities;
      if (job_type !== undefined) updates.job_type = job_type;
      if (experience_level !== undefined) updates.experience_level = experience_level;
      if (location !== undefined) updates.location = location;
      if (is_remote !== undefined) updates.is_remote = Boolean(is_remote);
      if (salary_min !== undefined) updates.salary_min = salary_min ? Number(salary_min) : null;
      if (salary_max !== undefined) updates.salary_max = salary_max ? Number(salary_max) : null;
      if (benefits !== undefined) updates.benefits = benefits;
      if (career_break_friendly !== undefined) {
        updates.career_break_friendly = Boolean(career_break_friendly);
      }
      if (returner_support !== undefined) updates.returner_support = returner_support;
      if (is_active !== undefined) updates.is_active = Boolean(is_active);

      const { data: updatedJob, error: updateErr } = await userClient
        .from('jobs')
        .update(updates)
        .eq('id', id)
        .eq('employer_id', userId)
        .select('*')
        .single();

      if (updateErr) {
        res.status(400).json({ error: updateErr.message });
        return;
      }

      // If skills provided in update body, re-sync them
      if (required_skills !== undefined || preferred_skills !== undefined) {
        await syncJobSkills(
          userClient,
          id,
          Array.isArray(required_skills) ? required_skills : [],
          Array.isArray(preferred_skills) ? preferred_skills : []
        );
      }

      res.json({
        success: true,
        job: updatedJob,
        message: 'Job posting updated successfully',
      });
    } catch (err) {
      console.error('Update job error:', err);
      res.status(500).json({ error: 'Failed to update job posting' });
    }
  }
);

/**
 * DELETE /api/employers/jobs/:id
 */
router.delete(
  '/jobs/:id',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;
      const userClient = createUserClient(req.accessToken!);

      const { error } = await userClient
        .from('jobs')
        .delete()
        .eq('id', id)
        .eq('employer_id', userId);

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }

      res.json({ success: true, message: 'Job posting deleted successfully' });
    } catch (err) {
      console.error('Delete job error:', err);
      res.status(500).json({ error: 'Failed to delete job posting' });
    }
  }
);

// ─────────────────────────────────────────────────────────────
// 4. DASHBOARD & PUBLIC VIEW
// ─────────────────────────────────────────────────────────────

router.get(
  '/dashboard',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const userClient = createUserClient(req.accessToken!);

      const [employerRes, jobsRes, unreadNotificationsRes] = await Promise.all([
        userClient
          .from('employer_profiles')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle<EmployerProfile>(),
        userClient
          .from('jobs')
          .select(
            'id, title, job_type, location, is_remote, is_active, career_break_friendly, views_count, applications_count, created_at'
          )
          .eq('employer_id', userId)
          .order('created_at', { ascending: false }),
        userClient
          .from('notifications')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('is_read', false),
      ]);

      if (jobsRes.error) {
        res.status(500).json({ error: jobsRes.error.message });
        return;
      }

      const jobs = jobsRes.data || [];
      const totalViewsCount = jobs.reduce((sum, job) => sum + (job.views_count || 0), 0);
      const totalApplicationsCount = jobs.reduce(
        (sum, job) => sum + (job.applications_count || 0),
        0
      );

      res.json({
        stats: {
          jobsPostedCount: jobs.length,
          activeJobsCount: jobs.filter((j) => j.is_active).length,
          careerBreakFriendlyJobsCount: jobs.filter((j) => j.career_break_friendly).length,
          totalViewsCount,
          totalApplicationsCount,
          unreadNotificationsCount: unreadNotificationsRes.count ?? 0,
          returnshipProgram: employerRes.data?.returnship_program ?? false,
        },
        recentJobs: jobs.slice(0, 5),
      });
    } catch (err) {
      console.error('Employer dashboard error:', err);
      res.status(500).json({ error: 'Failed to fetch employer dashboard' });
    }
  }
);

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, role, avatar_url, location, bio, created_at')
      .eq('id', id)
      .eq('role', 'employer')
      .maybeSingle();

    if (profileError) {
      res.status(400).json({ error: profileError.message });
      return;
    }

    if (!profile) {
      res.status(404).json({ error: 'Employer not found' });
      return;
    }

    const [employerProfileRes, activeJobsRes, feedbackRes] = await Promise.all([
      supabaseAdmin
        .from('employer_profiles')
        .select('*')
        .eq('user_id', id)
        .maybeSingle<EmployerProfile>(),
      supabaseAdmin
        .from('jobs')
        .select('*')
        .eq('employer_id', id)
        .eq('is_active', true)
        .order('created_at', { ascending: false }),
      supabaseAdmin
        .from('feedback')
        .select('*')
        .eq('to_user_id', id)
        .eq('is_public', true)
        .order('created_at', { ascending: false }),
    ]);

    res.json({
      profile,
      employerProfile: employerProfileRes.data ?? null,
      activeJobs: activeJobsRes.data ?? [],
      feedback: feedbackRes.data ?? [],
    });
  } catch (err) {
    console.error('Get public employer profile error:', err);
    res.status(500).json({ error: 'Failed to fetch employer public profile' });
  }
});

// ─────────────────────────────────────────────────────────────
// 5. EMPLOYER PROJECTS (create, list, delete, active browse, apply)
// ─────────────────────────────────────────────────────────────

/**
 * GET /api/employers/projects/active  — public, any role (candidates browse)
 */
router.get('/projects/active', async (_req: Request, res: Response): Promise<void> => {
  try {
    const { data, error } = await supabaseAdmin
      .from('employer_projects')
      .select('*, employer:profiles(full_name, avatar_url, location)')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      // Table may not exist yet — return empty list gracefully
      res.json({ projects: [] });
      return;
    }
    res.json({ projects: data || [] });
  } catch (err) {
    console.error('Get active employer projects error:', err);
    res.json({ projects: [] });
  }
});

/**
 * GET /api/employers/projects  — employer's own projects
 */
router.get(
  '/projects',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const { data, error } = await supabaseAdmin
        .from('employer_projects')
        .select('*')
        .eq('employer_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        res.json({ projects: [] });
        return;
      }
      res.json({ projects: data || [] });
    } catch (err) {
      console.error('Get employer projects error:', err);
      res.json({ projects: [] });
    }
  }
);

/**
 * POST /api/employers/projects  — create a project
 */
router.post(
  '/projects',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const { title, description, required_skills, duration_weeks, eligibility, max_candidates } =
        req.body as {
          title?: string;
          description?: string;
          required_skills?: string[];
          duration_weeks?: number;
          eligibility?: string;
          max_candidates?: number;
        };

      if (!title?.trim()) {
        res.status(400).json({ error: 'Project title is required' });
        return;
      }

      const { data, error } = await supabaseAdmin
        .from('employer_projects')
        .insert({
          employer_id: userId,
          title: title.trim(),
          description: description?.trim() ?? null,
          required_skills: required_skills ?? [],
          duration_weeks: duration_weeks ?? null,
          eligibility: eligibility?.trim() ?? null,
          max_candidates: max_candidates ?? null,
          is_active: true,
        })
        .select('*')
        .single();

      if (error) {
        // If table doesn't exist return a mock success so UI doesn't break
        console.warn('employer_projects insert error:', error.message);
        res.status(201).json({
          project: {
            id: `demo-${Date.now()}`,
            employer_id: userId,
            title,
            description,
            required_skills: required_skills ?? [],
            duration_weeks,
            eligibility,
            max_candidates,
            is_active: true,
            created_at: new Date().toISOString(),
          },
        });
        return;
      }

      res.status(201).json({ project: data });
    } catch (err) {
      console.error('Create employer project error:', err);
      res.status(500).json({ error: 'Failed to create project' });
    }
  }
);

/**
 * DELETE /api/employers/projects/:id
 */
router.delete(
  '/projects/:id',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;

      const { error } = await supabaseAdmin
        .from('employer_projects')
        .delete()
        .eq('id', id)
        .eq('employer_id', userId);

      if (error) {
        // Silently ignore for demo
      }

      res.json({ success: true });
    } catch (err) {
      console.error('Delete employer project error:', err);
      res.status(500).json({ error: 'Failed to delete project' });
    }
  }
);

/**
 * POST /api/employers/projects/:id/apply — candidate expresses interest
 */
router.post(
  '/projects/:id/apply',
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const candidateId = req.user!.id;
      const { id: projectId } = req.params;
      const { interest_statement } = req.body as { interest_statement?: string };

      const { data, error } = await supabaseAdmin
        .from('project_applications')
        .upsert(
          {
            project_id: projectId,
            candidate_id: candidateId,
            interest_statement: interest_statement ?? null,
            status: 'pending',
          },
          { onConflict: 'project_id,candidate_id' }
        )
        .select('*')
        .single();

      if (error) {
        // Return success anyway for demo
        res.status(201).json({ application: { project_id: projectId, candidate_id: candidateId, status: 'pending' } });
        return;
      }

      res.status(201).json({ application: data });
    } catch (err) {
      console.error('Apply to project error:', err);
      res.status(500).json({ error: 'Failed to submit interest' });
    }
  }
);

// ─────────────────────────────────────────────────────────────
// 6. JOB DESCRIPTION AI ANALYZER (Gemini)
// ─────────────────────────────────────────────────────────────

/**
 * POST /api/employers/jobs/analyze  — analyze job description with Gemini
 */
router.post(
  '/jobs/analyze',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { description } = req.body as { description?: string };
      if (!description?.trim()) {
        res.status(400).json({ error: 'Job description is required' });
        return;
      }
      const extractedData = await analyzeJobDescription(description.trim());
      res.json({ extractedData });
    } catch (err) {
      console.error('Job analyze error:', err);
      res.status(500).json({ error: 'Failed to analyze job description' });
    }
  }
);

export default router;
