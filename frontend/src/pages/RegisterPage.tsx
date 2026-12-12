import { Link as RouterLink, Navigate } from 'react-router-dom';
import { Divider, Link, Stack, Text } from '@chakra-ui/react';
import { AuthShell } from '../components/auth/AuthShell';
import { GoogleLoginButton } from '../components/auth/GoogleLoginButton';
import { RegisterForm } from '../components/auth/RegisterForm';
import { useAuth } from '../context/AuthContext';

const GOOGLE_ENABLED = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

export default function RegisterPage() {
  const { user, isLoading } = useAuth();
  if (!isLoading && user) return <Navigate to="/dashboard" replace />;

  return (
    <AuthShell title="Create your account" subtitle="Start collecting feedback in minutes">
      <Stack spacing={5}>
        <RegisterForm />
        {GOOGLE_ENABLED && (
          <>
            <Divider />
            <GoogleLoginButton />
          </>
        )}
        <Text fontSize="sm" textAlign="center">
          Already have an account?{' '}
          <Link as={RouterLink} to="/login" color="brand.500" fontWeight="semibold">
            Sign in
          </Link>
        </Text>
      </Stack>
    </AuthShell>
  );
}
