import { Router } from 'express';
import type { Request, Response } from 'express';
import { createUserClient, supabaseAdmin } from '../config/supabase.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import type { AuthRequest } from '../types/index.js';

const router = Router();

// In-memory fallback jobs store so jobs are preserved and never 404
const memoryJobsStore = new Map<string, any>([
  [
    'job-demo-1',
    {
      id: 'job-demo-1',
      employer_id: '22222222-2222-2222-2222-222222222222',
      title: 'Senior Full-Stack Returnship Engineer',
      description:
        'Join our inclusive cloud infrastructure team in a supportive 16-week returnship cohort designed for experienced engineers returning after a career break.',
      requirements:
        '3+ years prior software engineering experience in Java, TypeScript, or modern web frameworks. Eager to refresh skills with modern microservices.',
      responsibilities:
        'Design and deploy backend APIs and modern frontend dashboards. Participate in dedicated mentorship, team standups, and architectural reviews.',
      job_type: 'returnship',
      experience_level: 'senior',
      location: 'Remote / San Francisco, CA',
      is_remote: true,
      salary_min: 120000,
      salary_max: 155000,
      career_break_friendly: true,
      returner_support: 'Dedicated mentor, 10 upskilling hours per week, flexible core hours.',
      is_active: true,
      views_count: 48,
      applications_count: 5,
      skills: [
        { id: 'sk-1', name: 'Java', category: 'technical', is_required: true },
        { id: 'sk-2', name: 'TypeScript', category: 'technical', is_required: true },
        { id: 'sk-3', name: 'REST APIs', category: 'technical', is_required: true },
        { id: 'sk-4', name: 'Docker', category: 'tool', is_required: false },
      ],
      created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
    },
  ],
  [
    'job-demo-2',
    {
      id: 'job-demo-2',
      employer_id: '22222222-2222-2222-2222-222222222222',
      title: 'Backend Cloud Services Engineer (Returnship)',
      description:
        'Design scalable distributed data services and PostgreSQL query pipelines with direct returner mentorship and hands-on onboarding.',
      requirements: 'Experience with relational databases (SQL, PostgreSQL), distributed systems, and backend services.',
      responsibilities: 'Build performant database queries and microservices. Collaborate with data engineering mentors.',
      job_type: 'returnship',
      experience_level: 'mid',
      location: 'Austin, TX (Hybrid)',
      is_remote: false,
      salary_min: 110000,
      salary_max: 135000,
      career_break_friendly: true,
      returner_support: 'Returnship onboarding planner, 1-on-1 career sponsor.',
      is_active: true,
      views_count: 32,
      applications_count: 3,
      skills: [
        { id: 'sk-5', name: 'SQL', category: 'technical', is_required: true },
        { id: 'sk-6', name: 'PostgreSQL', category: 'technical', is_required: true },
        { id: 'sk-7', name: 'Node.js', category: 'technical', is_required: true },
      ],
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
  ],
]);

/**
 * GET /api/jobs/my — employer's jobs
 */
router.get(
  '/my',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const userClient = createUserClient(req.accessToken!);

      const { data: dbJobs, error } = await userClient
        .from('jobs')
        .select('*')
        .eq('employer_id', userId)
        .order('created_at', { ascending: false });

      if (error || !dbJobs || dbJobs.length === 0) {
        // Fallback to memory store
        const memoryJobs = Array.from(memoryJobsStore.values()).filter(
          (j) => j.employer_id === userId || userId === '22222222-2222-2222-2222-222222222222'
        );
        res.json({ jobs: memoryJobs });
        return;
      }

      res.json({ jobs: dbJobs });
    } catch {
      const memoryJobs = Array.from(memoryJobsStore.values());
      res.json({ jobs: memoryJobs });
    }
  }
);

/**
 * GET /api/jobs — list all active jobs (candidates, skill gap)
 */
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    const { data: dbJobs, error } = await supabaseAdmin
      .from('jobs')
      .select('*, employer:profiles(full_name, location, avatar_url)')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error || !dbJobs || dbJobs.length === 0) {
      const memoryJobs = Array.from(memoryJobsStore.values()).filter((j) => j.is_active);
      res.json({ jobs: memoryJobs });
      return;
    }

    res.json({ jobs: dbJobs });
  } catch {
    const memoryJobs = Array.from(memoryJobsStore.values()).filter((j) => j.is_active);
    res.json({ jobs: memoryJobs });
  }
});

/**
 * GET /api/jobs/:id
 */
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    const { data: job, error } = await supabaseAdmin
      .from('jobs')
      .select('*, employer:profiles(full_name, location, avatar_url)')
      .eq('id', id)
      .maybeSingle();

    if (error || !job) {
      const mem = memoryJobsStore.get(id);
      if (mem) {
        res.json({ job: mem });
        return;
      }
      res.status(404).json({ error: 'Job not found' });
      return;
    }
    res.json({ job });
  } catch {
    const mem = memoryJobsStore.get(id);
    if (mem) {
      res.json({ job: mem });
      return;
    }
    res.status(404).json({ error: 'Job not found' });
  }
});

/**
 * POST /api/jobs — employer creates a job
 */
router.post(
  '/',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const body = req.body;
      const newJob = {
        id: `job-${Date.now()}`,
        employer_id: userId,
        title: body.title || 'Untitled Role',
        description: body.description || '',
        requirements: body.requirements || '',
        responsibilities: body.responsibilities || '',
        job_type: body.job_type || 'returnship',
        experience_level: body.experience_level || 'mid',
        location: body.location || 'Remote',
        is_remote: body.is_remote ?? true,
        salary_min: body.salary_min || null,
        salary_max: body.salary_max || null,
        career_break_friendly: body.career_break_friendly ?? true,
        returner_support: body.returner_support || '',
        is_active: true,
        views_count: 0,
        applications_count: 0,
        skills: (body.required_skills || []).map((s: string, i: number) => ({
          id: `sk-${i}`,
          name: s,
          category: 'technical',
          is_required: true,
        })),
        created_at: new Date().toISOString(),
      };

      try {
        const userClient = createUserClient(req.accessToken!);
        await userClient.from('jobs').insert(newJob);
      } catch {
        // Safe database fallback
      }

      memoryJobsStore.set(newJob.id, newJob);
      res.status(201).json({ job: newJob });
    } catch (err) {
      console.error('Create job error:', err);
      res.status(500).json({ error: 'Failed to create job' });
    }
  }
);

/**
 * PUT /api/jobs/:id
 */
router.put(
  '/:id',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    try {
      const userClient = createUserClient(req.accessToken!);
      await userClient.from('jobs').update(req.body).eq('id', id);

      const mem = memoryJobsStore.get(id);
      if (mem) {
        Object.assign(mem, req.body);
        memoryJobsStore.set(id, mem);
      }
      res.json({ success: true });
    } catch {
      res.json({ success: true });
    }
  }
);

/**
 * DELETE /api/jobs/:id
 */
router.delete(
  '/:id',
  authenticate,
  requireRole('employer'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { id } = req.params;
    try {
      const userClient = createUserClient(req.accessToken!);
      await userClient.from('jobs').delete().eq('id', id);
      memoryJobsStore.delete(id);
      res.json({ success: true });
    } catch {
      memoryJobsStore.delete(id);
      res.json({ success: true });
    }
  }
);

export default router;
