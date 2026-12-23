'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';
import { useRouter } from 'next/navigation';

interface RecruiterUser {
  id: string;
  recruiter_id?: string;
  email: string;
  name: string;
  full_name?: string;
  company?: string;
  phone?: string;
  job_title?: string;
  location?: string;
  linkedin?: string;
  bio?: string;
  created_at?: string;
  is_admin: boolean;
}

interface ProfileUpdatePayload {
  name: string;
  email?: string;
  company?: string;
  phone?: string;
  job_title?: string;
  location?: string;
  linkedin?: string;
  bio?: string;
}

interface GoogleAuthPayload {
  code?: string;
  credential?: string;
  redirect_uri?: string;
  company?: string;
}

interface LoginTokenResponse {
  access_token?: string;
  refresh_token?: string;
  recruiter_id?: string;
  email?: string;
  name?: string;
  company?: string;
  phone?: string;
  job_title?: string;
  location?: string;
  linkedin?: string;
  bio?: string;
  created_at?: string;
  is_admin?: boolean;
  user?: RecruiterUser;
}

interface AuthContextType {
  user: RecruiterUser | null;
  token: string | null;
  loginUser: (tokenData: LoginTokenResponse) => void;
  loginWithEmail: (email: string, password: string) => Promise<LoginTokenResponse | undefined>;
  loginWithGoogle: (payload: GoogleAuthPayload) => Promise<LoginTokenResponse>;
  registerUser: (name: string, email: string, company: string, password: string) => Promise<unknown>;
  updateProfile: (payload: ProfileUpdatePayload) => Promise<RecruiterUser>;
  logoutUser: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  loginUser: () => {},
  loginWithEmail: async () => undefined,
  loginWithGoogle: async () => ({}),
  registerUser: async () => {},
  updateProfile: async () => ({ id: '', email: '', name: '', is_admin: false }),
  logoutUser: () => {},
  isLoading: true,
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<RecruiterUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    const hydrateAuth = async () => {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('recruiter');

      if (storedToken && storedUser) {
        if (!cancelled) {
          setToken(storedToken);
          try {
            const parsed = JSON.parse(storedUser) as RecruiterUser;
            setUser({
              ...parsed,
              full_name: parsed.full_name || parsed.name,
            });
          } catch {
            console.error('Failed to parse recruiter user');
          }
        }

        // Verify current token and fetch fresh profile from PostgreSQL backend
        try {
          const res = await api.get('/api/auth/me', {
            headers: { Authorization: `Bearer ${storedToken}` },
          });
          if (!cancelled && res.data) {
            const freshUser = {
              ...res.data,
              full_name: res.data.name || res.data.full_name,
            };
            setUser(freshUser);
            localStorage.setItem('recruiter', JSON.stringify(freshUser));
          }
        } catch {
          console.warn('Session expired or invalid');
        } finally {
          if (!cancelled) {
            setIsLoading(false);
          }
        }
      } else if (!cancelled) {
        setIsLoading(false);
      }
    };

    void hydrateAuth();
    return () => {
      cancelled = true;
    };
  }, []);

  const loginUser = (tokenData: LoginTokenResponse) => {
    if (tokenData.access_token) {
      const u = tokenData.user || {
        id: tokenData.recruiter_id || '',
        recruiter_id: tokenData.recruiter_id,
        email: tokenData.email || '',
        name: tokenData.name || 'Recruiter',
        full_name: tokenData.name || 'Recruiter',
        company: tokenData.company,
        phone: tokenData.phone || '',
        job_title: tokenData.job_title || '',
        location: tokenData.location || '',
        linkedin: tokenData.linkedin || '',
        bio: tokenData.bio || '',
        created_at: tokenData.created_at,
        is_admin: Boolean(tokenData.is_admin),
      };
      const formattedUser: RecruiterUser = {
        ...u,
        full_name: u.name || u.full_name || 'Recruiter',
      };
      localStorage.setItem('token', tokenData.access_token);
      if (tokenData.refresh_token) {
        localStorage.setItem('refresh_token', tokenData.refresh_token);
      }
      localStorage.setItem('recruiter', JSON.stringify(formattedUser));
      setToken(tokenData.access_token);
      setUser(formattedUser);
    }
    router.push('/dashboard');
  };

  const loginWithEmail = async (email: string, password: string) => {
    try {
      const response = await api.post('/api/auth/login', {
        email: email.trim(),
        password: password,
      });

      if (response.data && response.data.access_token) {
        loginUser(response.data);
        return response.data as LoginTokenResponse;
      }
    } catch (err: unknown) {
      console.error('Native JWT Login Error:', err);
      throw new Error(
        getApiErrorMessage(err, 'Invalid email address or password credentials.')
      );
    }
  };

  const loginWithGoogle = async (payload: GoogleAuthPayload) => {
    try {
      const response = await api.post('/api/auth/google', payload);
      if (response.data && response.data.access_token) {
        loginUser(response.data);
        return response.data as LoginTokenResponse;
      }
      throw new Error('Invalid authentication response from server.');
    } catch (err: unknown) {
      console.error('Google OAuth Login Error:', err);
      throw new Error(getApiErrorMessage(err, 'Google authentication failed.'));
    }
  };

  const registerUser = async (name: string, email: string, company: string, password: string) => {
    try {
      const response = await api.post('/api/auth/register', {
        name: name.trim(),
        email: email.trim(),
        company: company.trim() || 'Recruitment Agency',
        password: password,
      });

      if (response.data) {
        // Auto log in after successful registration
        await loginWithEmail(email, password);
        return response.data;
      }
    } catch (err: unknown) {
      console.error('Native JWT Register Error:', err);
      throw new Error(
        getApiErrorMessage(
          err,
          'Registration failed. Recruiter email may already be registered.'
        )
      );
    }
  };

  const updateProfile = async (payload: ProfileUpdatePayload): Promise<RecruiterUser> => {
    try {
      const response = await api.put('/api/auth/me', payload);
      const updatedUser: RecruiterUser = {
        ...response.data,
        full_name: response.data.name || response.data.full_name || 'Recruiter',
      };
      setUser(updatedUser);
      localStorage.setItem('recruiter', JSON.stringify(updatedUser));
      return updatedUser;
    } catch (err: unknown) {
      throw new Error(getApiErrorMessage(err, 'Failed to update profile.'));
    }
  };

  const logoutUser = () => {
    const activeToken = localStorage.getItem('token');
    const refreshToken = localStorage.getItem('refresh_token');
    if (activeToken) {
      api
        .post('/api/auth/logout', refreshToken ? { refresh_token: refreshToken } : {})
        .catch(() => {});
    }
    localStorage.removeItem('token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('recruiter');
    setUser(null);
    setToken(null);
    router.push('/home');
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      loginUser, 
      loginWithEmail, 
      loginWithGoogle,
      registerUser, 
      updateProfile,
      logoutUser, 
      isLoading 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
