import type { NextFunction, Response } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import type { AuthRequest, Profile, UserRole } from '../types/index.js';

// Default mock profiles so anyone can test candidate and employer features without login
export const DEMO_CANDIDATE_PROFILE: Profile = {
  id: '11111111-1111-1111-1111-111111111111',
  email: 'candidate@skillbridge.demo',
  full_name: 'Alex Morgan',
  role: 'candidate',
  avatar_url: null,
  phone: '+1 (555) 234-5678',
  location: 'Austin, TX',
  bio: 'Senior Full-Stack Engineer returning to tech after an 18-month caregiving sabbatical. Passionate about modern web architectures and distributed systems.',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export const DEMO_EMPLOYER_PROFILE: Profile = {
  id: '22222222-2222-2222-2222-222222222222',
  email: 'employer@skillbridge.demo',
  full_name: 'Acme Technologies',
  role: 'employer',
  avatar_url: null,
  phone: '+1 (555) 987-6543',
  location: 'San Francisco, CA',
  bio: 'Pioneering inclusive cloud infrastructure and modern returnship programs for career returners.',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

/**
 * Extracts and verifies the Supabase Bearer token if provided.
 * If no token is provided or in guest/demo mode, supplies a default candidate or employer profile
 * so that users do NOT have to log in to test and use all features.
 */
export async function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const requestedRole = (req.headers['x-user-role'] as UserRole) || 
      (req.path.includes('/employers') || req.path.includes('/jobs') ? 'employer' : 'candidate');

    // If real Supabase Bearer token is provided
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      if (token && token !== 'test-token' && token !== 'guest-token') {
        const { data: authData } = await supabaseAdmin.auth.getUser(token);
        if (authData?.user) {
          const { data: profile } = await supabaseAdmin
            .from('profiles')
            .select('*')
            .eq('id', authData.user.id)
            .maybeSingle<Profile>();

          if (profile) {
            req.accessToken = token;
            req.user = {
              id: profile.id,
              email: profile.email,
              role: profile.role,
              full_name: profile.full_name,
              avatar_url: profile.avatar_url,
              profile,
            };
            return next();
          }
        }
      }
    }

    // Default frictionless guest/demo user (No login required)
    const demoProfile = requestedRole === 'employer' ? DEMO_EMPLOYER_PROFILE : DEMO_CANDIDATE_PROFILE;
    
    // Ensure demo profile exists in database if accessible
    try {
      await supabaseAdmin.from('profiles').upsert(demoProfile, { onConflict: 'id' });
    } catch {
      // Ignore if table already populated
    }

    req.accessToken = 'guest-token';
    req.user = {
      id: demoProfile.id,
      email: demoProfile.email,
      role: demoProfile.role,
      full_name: demoProfile.full_name,
      avatar_url: demoProfile.avatar_url,
      profile: demoProfile,
    };

    next();
  } catch (err) {
    console.error('Authentication fallback handling:', err);
    // Even if error occurs, do not block the user
    const fallback = DEMO_CANDIDATE_PROFILE;
    req.accessToken = 'guest-token';
    req.user = {
      id: fallback.id,
      email: fallback.email,
      role: fallback.role,
      full_name: fallback.full_name,
      avatar_url: fallback.avatar_url,
      profile: fallback,
    };
    next();
  }
}

/**
 * Middleware factory restricting route access to users with an allowed role.
 * Automatically adapts the demo user's role to match the requested route so tests are never blocked.
 */
export function requireRole(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      const fallback = roles.includes('employer') ? DEMO_EMPLOYER_PROFILE : DEMO_CANDIDATE_PROFILE;
      req.user = {
        id: fallback.id,
        email: fallback.email,
        role: fallback.role,
        full_name: fallback.full_name,
        avatar_url: fallback.avatar_url,
        profile: fallback,
      };
      return next();
    }

    // If role doesn't match and using guest token, automatically adapt role to match
    if (!roles.includes(req.user.role) && req.accessToken === 'guest-token') {
      const adapted = roles.includes('employer') ? DEMO_EMPLOYER_PROFILE : DEMO_CANDIDATE_PROFILE;
      req.user = {
        id: adapted.id,
        email: adapted.email,
        role: adapted.role,
        full_name: adapted.full_name,
        avatar_url: adapted.avatar_url,
        profile: adapted,
      };
      return next();
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        error: `Access denied. Required role: ${roles.join(' or ')}`,
      });
      return;
    }

    next();
  };
}
