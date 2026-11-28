import { Router } from 'express';
import type { Request, Response } from 'express';
import { createUserClient, supabase, supabaseAdmin } from '../config/supabase.js';
import { authenticate } from '../middleware/auth.js';
import type {
  AuthRequest,
  CandidateProfile,
  EmployerProfile,
  Profile,
  UserRole,
} from '../types/index.js';

const router = Router();

async function getRoleProfile(userId: string, role: UserRole) {
  if (role === 'candidate') {
    const { data } = await supabaseAdmin
      .from('candidate_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle<CandidateProfile>();
    return data ?? null;
  }

  const { data } = await supabaseAdmin
    .from('employer_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle<EmployerProfile>();
  return data ?? null;
}

/**
 * POST /api/auth/register
 * Register a new user with email, password, full_name, role, and optional company_name.
 */
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, full_name, role, company_name } = req.body as {
      email?: string;
      password?: string;
      full_name?: string;
      role?: UserRole;
      company_name?: string;
    };

    if (!email || !password || !full_name || !role) {
      res.status(400).json({
        error: 'email, password, full_name, and role are required',
      });
      return;
    }

    if (role !== 'candidate' && role !== 'employer') {
      res.status(400).json({
        error: "role must be either 'candidate' or 'employer'",
      });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({
        error: 'Password must be at least 6 characters long',
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = full_name.trim();
    const trimmedCompany = company_name?.trim();

    const { data: created, error: createError } =
      await supabaseAdmin.auth.admin.createUser({
        email: normalizedEmail,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: trimmedName,
          role,
          ...(trimmedCompany ? { company_name: trimmedCompany } : {}),
        },
      });

    if (createError || !created.user) {
      const status = createError?.message?.toLowerCase().includes('already')
        ? 409
        : 400;
      res.status(status).json({
        error: createError?.message || 'Failed to create user',
      });
      return;
    }

    const userId = created.user.id;

    // Ensure profile & role-specific record exist even if DB trigger wasn't installed
    let { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle<Profile>();

    if (!profile) {
      const { data: insertedProfile, error: profileInsertError } =
        await supabaseAdmin
          .from('profiles')
          .insert({
            id: userId,
            email: normalizedEmail,
            full_name: trimmedName,
            role,
          })
          .select('*')
          .single<Profile>();

      if (profileInsertError) {
        res.status(500).json({ error: profileInsertError.message });
        return;
      }
      profile = insertedProfile;
    }

    let roleProfile = await getRoleProfile(userId, role);
    if (!roleProfile) {
      if (role === 'candidate') {
        const { data: cand } = await supabaseAdmin
          .from('candidate_profiles')
          .insert({ user_id: userId })
          .select('*')
          .single<CandidateProfile>();
        roleProfile = cand ?? null;
      } else {
        const { data: emp } = await supabaseAdmin
          .from('employer_profiles')
          .insert({
            user_id: userId,
            company_name: trimmedCompany || 'My Company',
          })
          .select('*')
          .single<EmployerProfile>();
        roleProfile = emp ?? null;
      }
    }

    const { data: signInData, error: signInError } =
      await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

    if (signInError) {
      res.status(201).json({
        user: created.user,
        profile,
        roleProfile,
        session: null,
        message: 'User registered, but automatic sign-in failed. Please log in.',
      });
      return;
    }

    res.status(201).json({
      user: signInData.user,
      profile,
      roleProfile,
      session: signInData.session,
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Internal server error during registration' });
  }
});

/**
 * POST /api/auth/login
 * Authenticate with email and password, returning user profile and session.
 */
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body as {
      email?: string;
      password?: string;
    };

    if (!email || !password) {
      res.status(400).json({ error: 'email and password are required' });
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.user || !data.session) {
      res.status(401).json({
        error: error?.message || 'Invalid email or password',
      });
      return;
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single<Profile>();

    if (profileError || !profile) {
      res.status(404).json({ error: 'User profile not found' });
      return;
    }

    const roleProfile = await getRoleProfile(profile.id, profile.role);

    res.json({
      user: data.user,
      profile,
      roleProfile,
      session: data.session,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

/**
 * POST /api/auth/logout
 * Sign out the current user session.
 */
router.post('/logout', async (req: Request, res: Response): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : null;

    if (token) {
      const userClient = createUserClient(token);
      const { error } = await userClient.auth.signOut();
      if (error) {
        console.warn('Supabase signOut warning:', error.message);
      }
    }

    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json({ error: 'Internal server error during logout' });
  }
});

/**
 * GET /api/auth/me
 * Get the currently authenticated user's profile and role-specific profile.
 */
router.get(
  '/me',
  authenticate,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const user = req.user!;
      const userClient = createUserClient(req.accessToken!);

      const { data: profile, error: profileError } = await userClient
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single<Profile>();

      if (profileError || !profile) {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }

      const roleProfile = await getRoleProfile(profile.id, profile.role);

      res.json({
        user: {
          id: profile.id,
          email: profile.email,
          role: profile.role,
          full_name: profile.full_name,
          avatar_url: profile.avatar_url,
        },
        profile,
        roleProfile,
      });
    } catch (err) {
      console.error('Get current user error:', err);
      res.status(500).json({ error: 'Failed to fetch current user' });
    }
  }
);

export default router;
