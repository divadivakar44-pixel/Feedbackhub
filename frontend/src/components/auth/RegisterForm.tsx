import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, AlertIcon, Box, Stack } from '@chakra-ui/react';
import { AnimatedInput } from '../ui/AnimatedInput';
import { GradientButton } from '../ui/GradientButton';
import { useAuth } from '../../context/AuthContext';
import { EMAIL_PATTERN, getErrorMessage, registerUser } from '../../services/authService';

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirm?: string;
}

export function RegisterForm() {
  const { loginWithTokens } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirm, setConfirm] = useState<string>('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    const next: FieldErrors = {};
    if (fullName.length > 100) next.fullName = 'Name must be 100 characters or fewer';
    if (!EMAIL_PATTERN.test(email)) next.email = 'Enter a valid email address';
    if (password.length < 8) next.password = 'Password must be at least 8 characters';
    if (confirm !== password) next.confirm = 'Passwords do not match';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    setSubmitError('');
    try {
      const result = await registerUser({
        email: email.trim(),
        password,
        full_name: fullName.trim() || null,
      });
      await loginWithTokens(result);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setSubmitError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box as="form" onSubmit={handleSubmit} noValidate w="full">
      <Stack spacing={4}>
        {submitError && (
          <Alert status="error" rounded="lg">
            <AlertIcon />
            {submitError}
          </Alert>
        )}
        <AnimatedInput
          label="Full name"
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={errors.fullName}
        />
        <AnimatedInput
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <AnimatedInput
          label="Password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <AnimatedInput
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
        />
        <GradientButton type="submit" isLoading={loading} loadingText="Creating account" w="full">
          Create account
        </GradientButton>
      </Stack>
    </Box>
  );
}
