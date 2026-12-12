import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, AlertIcon, Box } from '@chakra-ui/react';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage, loginWithGoogle } from '../../services/authService';

interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleIdApi {
  initialize: (config: { client_id: string; callback: (response: GoogleCredentialResponse) => void }) => void;
  renderButton: (parent: HTMLElement, options: { theme: string; size: string; width: number; text: string }) => void;
}

interface GoogleWindow extends Window {
  google?: { accounts: { id: GoogleIdApi } };
}

const GSI_SRC = 'https://accounts.google.com/gsi/client';
const CLIENT_ID: string | undefined = import.meta.env.VITE_GOOGLE_CLIENT_ID;

function loadGsiScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if ((window as GoogleWindow).google?.accounts) {
      resolve();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`);
    const script = existing ?? document.createElement('script');
    script.addEventListener('load', () => resolve());
    script.addEventListener('error', () => reject(new Error('Failed to load Google sign-in')));
    if (!existing) {
      script.src = GSI_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
  });
}

export function GoogleLoginButton() {
  const { loginWithTokens } = useAuth();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!CLIENT_ID) return undefined;
    let cancelled = false;
    loadGsiScript()
      .then(() => {
        const google = (window as GoogleWindow).google;
        if (cancelled || !google || !containerRef.current) return;
        google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (response: GoogleCredentialResponse) => {
            loginWithGoogle(response.credential)
              .then((result) => loginWithTokens(result))
              .then(() => navigate('/dashboard', { replace: true }))
              .catch((err: unknown) => setError(getErrorMessage(err, 'Google sign-in failed')));
          },
        });
        google.accounts.id.renderButton(containerRef.current, {
          theme: 'outline',
          size: 'large',
          width: 320,
          text: 'continue_with',
        });
      })
      .catch(() => setError('Google sign-in is unavailable right now'));
    return () => {
      cancelled = true;
    };
  }, [loginWithTokens, navigate]);

  if (!CLIENT_ID) return null;

  return (
    <Box w="full">
      {error && (
        <Alert status="error" rounded="lg" mb={3}>
          <AlertIcon />
          {error}
        </Alert>
      )}
      <Box ref={containerRef} display="flex" justifyContent="center" />
    </Box>
  );
}
