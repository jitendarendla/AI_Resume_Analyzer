'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage } from '@/lib/errors';

interface GoogleCodeClient {
  requestCode: () => void;
}

interface GoogleIdentityNamespace {
  accounts?: {
    oauth2?: {
      initCodeClient: (config: {
        client_id: string;
        scope: string;
        ux_mode: string;
        callback: (response: {
          code?: string;
          error?: string;
          error_description?: string;
        }) => void | Promise<void>;
        error_callback?: (err: { type?: string }) => void;
      }) => GoogleCodeClient;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentityNamespace;
  }
}

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
let gsiLoaderPromise: Promise<void> | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google sign-in is only available in the browser.'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gsiLoaderPromise) {
    return gsiLoaderPromise;
  }

  gsiLoaderPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script.')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoaderPromise = null;
      reject(new Error('Failed to load Google Sign-In script. Check your network or content blocker.'));
    };
    document.head.appendChild(script);
  });

  return gsiLoaderPromise;
}

interface GoogleAuthButtonProps {
  label?: string;
  dividerLabel?: string;
  company?: string;
  disabled?: boolean;
  onError?: (message: string) => void;
}

export default function GoogleAuthButton({
  label = 'Continue with Google',
  dividerLabel = 'or continue with email',
  company,
  disabled = false,
  onError,
}: GoogleAuthButtonProps) {
  const { loginWithGoogle } = useAuth();
  const [connecting, setConnecting] = useState(false);

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

  useEffect(() => {
    if (clientId) {
      loadGoogleIdentityScript().catch(() => {});
    }
  }, [clientId]);

  const handleGoogleAuth = async () => {
    onError?.('');

    if (!clientId) {
      onError?.('Google authentication is not configured for this environment.');
      return;
    }

    setConnecting(true);
    try {
      await loadGoogleIdentityScript();
      const oauth2 = window.google?.accounts?.oauth2;
      if (!oauth2?.initCodeClient) {
        throw new Error('Google OAuth client did not initialize. Please refresh and try again.');
      }

      const codeClient = oauth2.initCodeClient({
        client_id: clientId,
        scope: 'openid email profile',
        ux_mode: 'popup',
        callback: async (response: { code?: string; error?: string; error_description?: string }) => {
          if (response.error) {
            if (response.error !== 'popup_closed_by_user' && response.error !== 'access_denied') {
              onError?.(response.error_description || 'Google sign-in could not be completed.');
            }
            setConnecting(false);
            return;
          }

          if (!response.code) {
            onError?.('Google did not return an authorization code.');
            setConnecting(false);
            return;
          }

          try {
            await loginWithGoogle({
              code: response.code,
              redirect_uri: 'postmessage',
              company: company?.trim() || undefined,
            });
          } catch (err: unknown) {
            onError?.(getApiErrorMessage(err, 'Google authentication failed.'));
          } finally {
            setConnecting(false);
          }
        },
        error_callback: (err: { type?: string }) => {
          if (err?.type !== 'popup_closed') {
            onError?.('Google sign-in popup was blocked or closed before completing.');
          }
          setConnecting(false);
        },
      });

      codeClient.requestCode();
    } catch (err: unknown) {
      onError?.(getApiErrorMessage(err, 'Unable to start Google sign-in.'));
      setConnecting(false);
    }
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={handleGoogleAuth}
        disabled={disabled || connecting}
        className="btn-secondary w-full h-10 text-[14px] cursor-pointer disabled:opacity-50"
      >
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        <span>{connecting ? 'Connecting to Google...' : label}</span>
      </button>

      {dividerLabel && (
        <div className="relative flex items-center">
          <div className="flex-grow border-t border-[rgba(23,23,23,0.1)]" />
          <span className="shrink-0 mx-3 text-[12px] text-[#737373]">{dividerLabel}</span>
          <div className="flex-grow border-t border-[rgba(23,23,23,0.1)]" />
        </div>
      )}
    </div>
  );
}
