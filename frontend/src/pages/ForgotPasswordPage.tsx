import { useState, type FormEvent } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, AlertIcon, Box, Link, Stack, Text } from '@chakra-ui/react';
import { AuthShell } from '../components/auth/AuthShell';
import { AnimatedInput } from '../components/ui/AnimatedInput';
import { GradientButton } from '../components/ui/GradientButton';
import { EMAIL_PATTERN } from '../services/authService';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [submitted, setSubmitted] = useState<boolean>(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!EMAIL_PATTERN.test(email)) {
      setError('Enter a valid email address');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  return (
    <AuthShell title="Reset your password" subtitle="We will help you get back in">
      <Stack spacing={5}>
        {submitted ? (
          <Alert status="info" rounded="lg">
            <AlertIcon />
            Email password reset is coming soon. For now, please contact support to reset your password.
          </Alert>
        ) : (
          <Box as="form" onSubmit={handleSubmit} noValidate>
            <Stack spacing={4}>
              <AnimatedInput
                label="Email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={error}
              />
              <GradientButton type="submit" w="full">
                Send reset link
              </GradientButton>
            </Stack>
          </Box>
        )}
        <Text fontSize="sm" textAlign="center">
          <Link as={RouterLink} to="/login" color="brand.500" fontWeight="semibold">
            Back to sign in
          </Link>
        </Text>
      </Stack>
    </AuthShell>
  );
}
