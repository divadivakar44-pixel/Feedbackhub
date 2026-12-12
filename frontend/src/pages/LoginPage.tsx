import { Link as RouterLink, Navigate } from 'react-router-dom';
import { Divider, Link, Stack, Text } from '@chakra-ui/react';
import { AuthShell } from '../components/auth/AuthShell';
import { GoogleLoginButton } from '../components/auth/GoogleLoginButton';
import { LoginForm } from '../components/auth/LoginForm';
import { useAuth } from '../context/AuthContext';

const GOOGLE_ENABLED = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

export default function LoginPage() {
  const { user, isLoading } = useAuth();
  if (!isLoading && user) return <Navigate to="/dashboard" replace />;

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to FeedbackHub">
      <Stack spacing={5}>
        <LoginForm />
        {GOOGLE_ENABLED && (
          <>
            <Divider />
            <GoogleLoginButton />
          </>
        )}
        <Text fontSize="sm" textAlign="center">
          No account?{' '}
          <Link as={RouterLink} to="/register" color="brand.500" fontWeight="semibold">
            Sign up
          </Link>
        </Text>
      </Stack>
    </AuthShell>
  );
}
