import { Router } from 'express';
import type { Response } from 'express';
import { createUserClient } from '../config/supabase.js';
import { authenticate } from '../middleware/auth.js';
import type {
  AuthRequest,
  CandidateProfile,
  EmployerProfile,
  Profile,
} from '../types/index.js';

const router = Router();

const BASE_UPDATABLE_FIELDS = [
  'full_name',
  'phone',
  'location',
  'bio',
  'avatar_url',
] as const;

/**
 * GET /api/profiles/me
 * Get the authenticated user's complete profile including role-specific data.
 */
router.get(
  '/me',
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const userClient = createUserClient(req.accessToken!);

      const { data: profile, error: profileError } = await userClient
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single<Profile>();

      if (profileError || !profile) {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }

      if (profile.role === 'candidate') {
        const { data: candidateProfile, error: candError } = await userClient
          .from('candidate_profiles')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle<CandidateProfile>();

        if (candError) {
          res.status(500).json({ error: candError.message });
          return;
        }

        res.json({
          profile,
          candidateProfile: candidateProfile ?? null,
          roleProfile: candidateProfile ?? null,
        });
        return;
      }

      const { data: employerProfile, error: empError } = await userClient
        .from('employer_profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle<EmployerProfile>();

      if (empError) {
        res.status(500).json({ error: empError.message });
        return;
      }

      res.json({
        profile,
        employerProfile: employerProfile ?? null,
        roleProfile: employerProfile ?? null,
      });
    } catch (err) {
      console.error('Get complete profile error:', err);
      res.status(500).json({ error: 'Failed to fetch profile' });
    }
  }
);

/**
 * PUT /api/profiles/me
 * Update the authenticated user's base profile fields.
 */
router.put(
  '/me',
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const userClient = createUserClient(req.accessToken!);
      const body = (req.body || {}) as Record<string, unknown>;

      const updates: Record<string, unknown> = {};
      for (const field of BASE_UPDATABLE_FIELDS) {
        if (Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined) {
          updates[field] = body[field];
        }
      }

      if (Object.keys(updates).length === 0) {
        res.status(400).json({
          error: 'Provide at least one updatable field: full_name, phone, location, bio, avatar_url',
        });
        return;
      }

      if (
        typeof updates.full_name === 'string' &&
        updates.full_name.trim().length === 0
      ) {
        res.status(400).json({ error: 'full_name cannot be empty' });
        return;
      }

      const { data: profile, error } = await userClient
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select('*')
        .single<Profile>();

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }

      res.json({ profile });
    } catch (err) {
      console.error('Update base profile error:', err);
      res.status(500).json({ error: 'Failed to update profile' });
    }
  }
);

export default router;
