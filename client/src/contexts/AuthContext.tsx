import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { api } from '../lib/api';
import type { AuthState, Profile, User, UserRole } from '../types';

interface AuthResponsePayload {
  user?: User;
  profile?: Profile;
  session?: {
    access_token: string;
    refresh_token: string;
  } | null;
  access_token?: string;
  refresh_token?: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName?: string;
  full_name?: string;
  role: UserRole;
  companyName?: string;
  company_name?: string;
}

type AuthResult = {
  user: User | null;
  profile: Profile | null;
  role: UserRole | null;
};

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<AuthResult>;
  register: {
    (
      email: string,
      password: string,
      fullName: string,
      role: UserRole,
      companyName?: string
    ): Promise<AuthResult>;
    (payload: RegisterPayload): Promise<AuthResult>;
  };
  logout: () => Promise<void>;
  refreshProfile: () => Promise<Profile | null>;
  switchRole: (newRole: UserRole) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_CANDIDATE_USER: User = {
  id: '11111111-1111-1111-1111-111111111111',
  email: 'candidate@skillbridge.demo',
  role: 'candidate',
  full_name: 'Alex Morgan',
  avatar_url: null,
};

const DEMO_CANDIDATE_PROFILE: Profile = {
  id: '11111111-1111-1111-1111-111111111111',
  email: 'candidate@skillbridge.demo',
  full_name: 'Alex Morgan',
  role: 'candidate',
  avatar_url: null,
  phone: '+1 (555) 234-5678',
  location: 'Austin, TX',
  bio: 'Senior Full-Stack Engineer returning to tech after an 18-month caregiving sabbatical.',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const DEMO_EMPLOYER_USER: User = {
  id: '22222222-2222-2222-2222-222222222222',
  email: 'employer@skillbridge.demo',
  role: 'employer',
  full_name: 'Acme Technologies',
  avatar_url: null,
};

const DEMO_EMPLOYER_PROFILE: Profile = {
  id: '22222222-2222-2222-2222-222222222222',
  email: 'employer@skillbridge.demo',
  full_name: 'Acme Technologies',
  role: 'employer',
  avatar_url: null,
  phone: '+1 (555) 987-6543',
  location: 'San Francisco, CA',
  bio: 'Pioneering inclusive cloud infrastructure and returnship programs.',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

function mapSupabaseUser(sbUser: SupabaseUser | null): User | null {
  if (!sbUser) return null;
  const metaRole = sbUser.user_metadata?.role as UserRole | undefined;
  return {
    id: sbUser.id,
    email: sbUser.email || '',
    role: metaRole,
    full_name: sbUser.user_metadata?.full_name as string | undefined,
    avatar_url: (sbUser.user_metadata?.avatar_url as string | undefined) ?? null,
    user_metadata: sbUser.user_metadata as User['user_metadata'],
    created_at: sbUser.created_at,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(DEMO_CANDIDATE_USER);
  const [profile, setProfile] = useState<Profile | null>(DEMO_CANDIDATE_PROFILE);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [role, setRole] = useState<UserRole>('candidate');

  const switchRole = useCallback((newRole: UserRole) => {
    setRole(newRole);
    if (newRole === 'employer') {
      setUser(DEMO_EMPLOYER_USER);
      setProfile(DEMO_EMPLOYER_PROFILE);
    } else {
      setUser(DEMO_CANDIDATE_USER);
      setProfile(DEMO_CANDIDATE_PROFILE);
    }
  }, []);

  const fetchCurrentProfile = useCallback(async (fallbackUser?: User | null): Promise<Profile | null> => {
    try {
      const response = await api.get<{ user?: User; profile?: Profile } | Profile>('/auth/me');
      const fetchedProfile =
        response && typeof response === 'object' && 'profile' in response
          ? response.profile ?? null
          : (response as Profile);

      if (fetchedProfile) {
        setProfile(fetchedProfile);
        setRole(fetchedProfile.role || fallbackUser?.role || 'candidate');
      }

      if (response && typeof response === 'object' && 'user' in response && response.user) {
        setUser(response.user);
        if (!fetchedProfile?.role && response.user.role) {
          setRole(response.user.role);
        }
      }

      return fetchedProfile;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession();

        if (currentSession) {
          setSession(currentSession);
          const mappedUser = mapSupabaseUser(currentSession.user);
          setUser(mappedUser);
          setRole(mappedUser?.role || 'candidate');
          await fetchCurrentProfile(mappedUser);
        } else {
          // Frictionless demo mode: no login required
          setUser(DEMO_CANDIDATE_USER);
          setProfile(DEMO_CANDIDATE_PROFILE);
          setRole('candidate');
        }
      } catch {
        setUser(DEMO_CANDIDATE_USER);
        setProfile(DEMO_CANDIDATE_PROFILE);
        setRole('candidate');
      }
    };

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      setSession(newSession);
      if (newSession) {
        const mappedUser = mapSupabaseUser(newSession.user);
        setUser(mappedUser);
        setRole(mappedUser?.role || 'candidate');
        await fetchCurrentProfile(mappedUser);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [fetchCurrentProfile]);

  const login = async (email: string, _pass: string): Promise<AuthResult> => {
    const targetRole = email.toLowerCase().includes('employer') ? 'employer' : 'candidate';
    switchRole(targetRole);
    return {
      user: targetRole === 'employer' ? DEMO_EMPLOYER_USER : DEMO_CANDIDATE_USER,
      profile: targetRole === 'employer' ? DEMO_EMPLOYER_PROFILE : DEMO_CANDIDATE_PROFILE,
      role: targetRole,
    };
  };

  const register = async (...args: any[]): Promise<AuthResult> => {
    const payload = typeof args[0] === 'object' ? args[0] : { role: args[3] };
    const targetRole = payload.role === 'employer' ? 'employer' : 'candidate';
    switchRole(targetRole);
    return {
      user: targetRole === 'employer' ? DEMO_EMPLOYER_USER : DEMO_CANDIDATE_USER,
      profile: targetRole === 'employer' ? DEMO_EMPLOYER_PROFILE : DEMO_CANDIDATE_PROFILE,
      role: targetRole,
    };
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // Ignore
    }
    switchRole('candidate');
  };

  const refreshProfile = async (): Promise<Profile | null> => {
    return profile;
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      session,
      loading,
      role,
      isAuthenticated: true, // Login removed: always authenticated
      login,
      register: register as any,
      logout,
      refreshProfile,
      switchRole,
    }),
    [user, profile, session, loading, role, switchRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
