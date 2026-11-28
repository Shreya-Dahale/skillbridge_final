import { Router } from 'express';
import type { Response } from 'express';
import { createUserClient } from '../config/supabase.js';
import { authenticate } from '../middleware/auth.js';
import type { AuthRequest } from '../types/index.js';

const router = Router();
router.use(authenticate);

export type SkillGapStatus =
  | 'Demonstrated'
  | 'Needs Refresh'
  | 'Developing'
  | 'Not Yet Demonstrated';

export interface SkillGapItem {
  skill: string;
  category: string;
  historical_evidence: string;
  current_evidence: string;
  status: SkillGapStatus;
  is_required: boolean;
}

/**
 * POST /api/skillgap/analyze
 * Compares candidate skills and evidence against a specified job posting.
 * STRICT: Does NOT compute or return an overall readiness score.
 */
router.post('/analyze', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const userClient = createUserClient(req.accessToken!);
    const { job_id } = req.body;

    // 1. Fetch candidate's complete profile, skills, career history, evidence, projects, submissions
    const [skillsRes, historyRes, projectsRes, evidenceRes, submissionsRes, jobRes, jobSkillsRes] =
      await Promise.all([
        userClient.from('user_skills').select('*, skill:skills(*)').eq('user_id', userId),
        userClient.from('career_history').select('*').eq('user_id', userId).order('start_date', { ascending: false }),
        userClient.from('projects').select('*').eq('user_id', userId),
        userClient.from('evidence').select('*').eq('user_id', userId),
        userClient.from('submissions').select('*').eq('user_id', userId),
        job_id ? userClient.from('jobs').select('*').eq('id', job_id).maybeSingle() : Promise.resolve({ data: null }),
        job_id ? userClient.from('job_skills').select('*, skill:skills(*)').eq('job_id', job_id) : Promise.resolve({ data: null }),
      ]);

    const userSkills = (skillsRes.data || []).map((us: any) => ({
      name: us.skill?.name || '',
      category: us.skill?.category || 'technical',
      proficiency: us.proficiency_level || 'intermediate',
      is_verified: Boolean(us.is_verified),
      years: us.years_experience || 0,
    }));

    const careerHistory = historyRes.data || [];
    const projects = projectsRes.data || [];
    const evidenceList = evidenceRes.data || [];
    const submissions = submissionsRes.data || [];

    // 2. Determine target job requirements
    let targetJob = jobRes?.data;
    let requiredSkillsList: Array<{ name: string; category: string; is_required: boolean }> = [];

    if (jobSkillsRes?.data && jobSkillsRes.data.length > 0) {
      requiredSkillsList = jobSkillsRes.data.map((js: any) => ({
        name: js.skill?.name || 'Skill',
        category: js.skill?.category || 'technical',
        is_required: Boolean(js.is_required),
      }));
    } else {
      // Default standard job requirement benchmark if no specific job selected
      requiredSkillsList = [
        { name: 'TypeScript', category: 'technical', is_required: true },
        { name: 'React', category: 'technical', is_required: true },
        { name: 'Java', category: 'technical', is_required: true },
        { name: 'SQL', category: 'technical', is_required: true },
        { name: 'REST APIs', category: 'technical', is_required: true },
        { name: 'PostgreSQL', category: 'technical', is_required: false },
        { name: 'Docker', category: 'tool', is_required: false },
        { name: 'Agile & Scrum', category: 'soft', is_required: false },
      ];
    }

    // 3. For each skill, evaluate Historical Evidence, Current Evidence, and Status
    const breakdown: SkillGapItem[] = requiredSkillsList.map((target) => {
      const skillName = target.name.toLowerCase();

      // Check user_skills match
      const matchingUserSkill = userSkills.find((us: any) => us.name.toLowerCase() === skillName);

      // Check historical career evidence
      const matchingHistory = careerHistory.filter((h: any) => {
        const text = `${h.job_title} ${h.company_name} ${h.description || ''} ${h.achievements || ''}`.toLowerCase();
        return text.includes(skillName);
      });

      let historicalEvidence = 'Not documented in prior roles';
      if (matchingHistory.length > 0) {
        const first = matchingHistory[0];
        historicalEvidence = `${first.job_title} at ${first.company_name} (${first.start_date.slice(0, 4)}–${first.is_current ? 'Present' : (first.end_date ? first.end_date.slice(0, 4) : 'Completed')})`;
      } else if (matchingUserSkill && matchingUserSkill.years > 0) {
        historicalEvidence = `${matchingUserSkill.years}+ years documented industry practice`;
      }

      // Check current evidence (submissions, projects, certificates)
      const matchingSubmission = submissions.find((sub: any) => {
        const text = JSON.stringify(sub).toLowerCase();
        return (
          text.includes(skillName) ||
          (skillName === 'java' && text.includes('processskills')) ||
          (skillName === 'sql' && text.includes('select')) ||
          (skillName.includes('rest') && text.includes('endpoint'))
        );
      });

      const matchingProject = projects.find((p: any) => {
        const techStr = (p.technologies || []).join(' ').toLowerCase();
        const descStr = `${p.title} ${p.description || ''}`.toLowerCase();
        return techStr.includes(skillName) || descStr.includes(skillName);
      });

      const matchingEvidence = evidenceList.find((ev: any) => {
        const evStr = `${ev.title} ${ev.description || ''}`.toLowerCase();
        return evStr.includes(skillName);
      });

      let currentEvidence = 'None currently';
      let hasCurrentProof = false;

      if (matchingSubmission && matchingSubmission.passed) {
        currentEvidence = `Verified Assessment (${matchingSubmission.score}%) on ${new Date(matchingSubmission.submitted_at).toLocaleDateString()}`;
        hasCurrentProof = true;
      } else if (matchingEvidence) {
        currentEvidence = `${matchingEvidence.title} (${matchingEvidence.issued_by || 'Verified'})`;
        hasCurrentProof = true;
      } else if (matchingProject) {
        currentEvidence = `Applied in portfolio project: ${matchingProject.title}`;
        hasCurrentProof = true;
      } else if (matchingUserSkill && matchingUserSkill.is_verified) {
        currentEvidence = 'Verified badge via platform hands-on validation';
        hasCurrentProof = true;
      }

      // 4. Assign Status: Demonstrated | Needs Refresh | Developing | Not Yet Demonstrated
      let status: SkillGapStatus = 'Not Yet Demonstrated';

      if (hasCurrentProof || (matchingUserSkill && matchingUserSkill.is_verified)) {
        status = 'Demonstrated';
      } else if (matchingHistory.length > 0) {
        status = 'Needs Refresh';
      } else if (matchingUserSkill) {
        status = 'Developing';
      } else {
        status = 'Not Yet Demonstrated';
      }

      return {
        skill: target.name,
        category: target.category,
        historical_evidence: historicalEvidence,
        current_evidence: currentEvidence,
        status,
        is_required: target.is_required,
      };
    });

    res.json({
      job: targetJob,
      breakdown,
    });
  } catch (err) {
    console.error('Skill gap analysis error:', err);
    res.status(500).json({ error: 'Failed to analyze skill gap' });
  }
});

export default router;
