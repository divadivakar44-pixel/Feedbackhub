import { useState, type FormEvent } from 'react';
import { Alert, AlertIcon, Box, Heading, Stack, Text } from '@chakra-ui/react';
import { AnimatedInput } from '../components/ui/AnimatedInput';
import { GlassCard } from '../components/ui/GlassCard';
import { GradientButton } from '../components/ui/GradientButton';
import { PageWrapper } from '../components/ui/PageWrapper';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, updateProfile } from '../services/authService';
import { formatDate } from '../lib/utils';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [fullName, setFullName] = useState<string>(user?.full_name ?? '');
  const [fieldError, setFieldError] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  if (!user) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setSuccess(false);
    setError('');
    if (fullName.length > 100) {
      setFieldError('Name must be 100 characters or fewer');
      return;
    }
    setFieldError('');
    setLoading(true);
    try {
      const updated = await updateProfile(fullName.trim() || null);
      updateUser(updated);
      setSuccess(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageWrapper>
      <Box maxW="xl" mx="auto" py={8} px={4}>
        <GlassCard whileHover={{ scale: 1, y: 0 }}>
          <Heading size="lg" mb={4}>
            Your profile
          </Heading>
          <Stack spacing={1} mb={6}>
            <Text>
              <Text as="span" fontWeight="semibold">
                Email:
              </Text>{' '}
              {user.email}
            </Text>
            <Text color="gray.600" fontSize="sm">
              Member since {formatDate(user.created_at)}
              {user.oauth_provider ? ` - signed in with ${user.oauth_provider}` : ''}
            </Text>
          </Stack>
          <Box as="form" onSubmit={handleSubmit} noValidate>
            <Stack spacing={4}>
              {error && (
                <Alert status="error" rounded="lg">
                  <AlertIcon />
                  {error}
                </Alert>
              )}
              {success && (
                <Alert status="success" rounded="lg">
                  <AlertIcon />
                  Profile updated
                </Alert>
              )}
              <AnimatedInput
                label="Full name"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={fieldError}
              />
              <GradientButton type="submit" isLoading={loading} loadingText="Saving" alignSelf="flex-start">
                Save changes
              </GradientButton>
            </Stack>
          </Box>
        </GlassCard>
      </Box>
    </PageWrapper>
  );
}
