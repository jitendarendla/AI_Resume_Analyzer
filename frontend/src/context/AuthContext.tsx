'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useRouter, usePathname } from 'next/navigation';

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

interface AuthContextType {
  user: RecruiterUser | null;
  token: string | null;
  loginUser: (tokenData: any) => void;
  loginWithEmail: (email: string, password: string) => Promise<any>;
  loginWithGoogle: (payload: GoogleAuthPayload) => Promise<any>;
  registerUser: (name: string, email: string, company: string, password: string) => Promise<any>;
  updateProfile: (payload: ProfileUpdatePayload) => Promise<RecruiterUser>;
  logoutUser: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  loginUser: () => {},
  loginWithEmail: async () => {},
  loginWithGoogle: async () => {},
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
  const pathname = usePathname();

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('recruiter');

    if (storedToken && storedUser) {
      setToken(storedToken);
      try {
        const parsed = JSON.parse(storedUser);
        setUser({
          ...parsed,
          full_name: parsed.full_name || parsed.name
        });
      } catch (e) {
        console.error('Failed to parse recruiter user');
      }

      // Verify current token and fetch fresh profile from PostgreSQL backend
      api.get('/api/auth/me', { headers: { Authorization: `Bearer ${storedToken}` } })
        .then((res) => {
          if (res.data) {
            const freshUser = {
              ...res.data,
              full_name: res.data.name || res.data.full_name
            };
            setUser(freshUser);
            localStorage.setItem('recruiter', JSON.stringify(freshUser));
          }
        })
        .catch(() => {
          console.warn('Session expired or invalid');
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      setIsLoading(false);
    }
  }, []);

  const loginUser = (tokenData: any) => {
    if (tokenData.access_token) {
      const u = tokenData.user || {
        id: tokenData.recruiter_id,
        recruiter_id: tokenData.recruiter_id,
        email: tokenData.email,
        name: tokenData.name,
        full_name: tokenData.name,
        company: tokenData.company,
        phone: tokenData.phone || '',
        job_title: tokenData.job_title || '',
        location: tokenData.location || '',
        linkedin: tokenData.linkedin || '',
        bio: tokenData.bio || '',
        created_at: tokenData.created_at,
        is_admin: tokenData.is_admin,
      };
      const formattedUser = {
        ...u,
        full_name: u.name || u.full_name || 'Recruiter'
      };
      localStorage.setItem('token', tokenData.access_token);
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
        return response.data;
      }
    } catch (err: any) {
      console.error('Native JWT Login Error:', err);
      throw new Error(err.response?.data?.detail || 'Invalid email address or password credentials.');
    }
  };

  const loginWithGoogle = async (payload: GoogleAuthPayload) => {
    try {
      const response = await api.post('/api/auth/google', payload);
      if (response.data && response.data.access_token) {
        loginUser(response.data);
        return response.data;
      }
      throw new Error('Invalid authentication response from server.');
    } catch (err: any) {
      console.error('Google OAuth Login Error:', err);
      throw new Error(err.response?.data?.detail || err.message || 'Google authentication failed.');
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
    } catch (err: any) {
      console.error('Native JWT Register Error:', err);
      throw new Error(err.response?.data?.detail || 'Registration failed. Recruiter email may already be registered.');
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
    } catch (err: any) {
      throw new Error(err.response?.data?.detail || 'Failed to update profile.');
    }
  };

  const logoutUser = () => {
    const activeToken = localStorage.getItem('token');
    if (activeToken) {
      api.post('/api/auth/logout').catch(() => {});
    }
    localStorage.removeItem('token');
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
