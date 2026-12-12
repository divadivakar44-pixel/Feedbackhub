import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, AlertIcon, Box, Container, Heading, Spinner, Stack, Text, VStack } from '@chakra-ui/react';
import { GlassCard } from '../components/ui/GlassCard';
import { GradientButton } from '../components/ui/GradientButton';
import { AnimatedInput } from '../components/ui/AnimatedInput';
import { QuestionRenderer } from '../components/reviews/QuestionRenderer';
import {
  getPublicForm,
  httpStatus,
  submitPublicResponse,
  type PublicForm,
  type SubmitAnswer,
  type SubmitValue,
} from '../services/responseService';

type LoadState = 'loading' | 'ready' | 'notfound' | 'inactive' | 'error';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isEmpty(value: SubmitValue | undefined): boolean {
  return value === undefined || value === null || value === '';
}

export default function PublicFormPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [form, setForm] = useState<PublicForm | null>(null);
  const [state, setState] = useState<LoadState>('loading');
  const [values, setValues] = useState<Record<number, SubmitValue>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setState('loading');
    getPublicForm(slug)
      .then((data) => {
        if (cancelled) return;
        setForm(data);
        setState('ready');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const status = httpStatus(err);
        if (status === 404) setState('notfound');
        else if (status === 410 || status === 403) setState('inactive');
        else setState('error');
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const questions = useMemo(
    () => (form ? [...form.questions].sort((a, b) => a.position - b.position) : []),
    [form],
  );

  const setValue = (id: number, value: SubmitValue): void => {
    setValues((prev) => ({ ...prev, [id]: value }));
    setErrors((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setSubmitError('');
    const nextErrors: Record<number, string> = {};
    for (const q of questions) {
      if (q.required && isEmpty(values[q.id])) nextErrors[q.id] = 'This question is required';
    }
    const trimmedEmail = email.trim();
    const badEmail = trimmedEmail !== '' && !EMAIL_RE.test(trimmedEmail);
    setErrors(nextErrors);
    setEmailError(badEmail ? 'Enter a valid email address' : '');
    if (Object.keys(nextErrors).length > 0 || badEmail) return;

    const answers: SubmitAnswer[] = questions
      .filter((q) => !isEmpty(values[q.id]))
      .map((q) => ({ question_id: q.id, value: values[q.id] ?? null }));

    setSubmitting(true);
    try {
      await submitPublicResponse(slug, {
        respondent_name: name.trim() || null,
        respondent_email: trimmedEmail || null,
        answers,
      });
      navigate(`/f/${encodeURIComponent(slug)}/thanks`);
    } catch (err: unknown) {
      const status = httpStatus(err);
      if (status === 429) setSubmitError('You are submitting too quickly. Please wait a minute and try again.');
      else if (status === 410) setSubmitError('This form is no longer accepting responses.');
      else if (status === 422) setSubmitError('Some answers are invalid. Please review and try again.');
      else setSubmitError('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const shell = (children: JSX.Element): JSX.Element => (
    <Box minH="100vh" bgGradient="linear(to-br, brand.50, accent.50)" py={{ base: 6, md: 12 }} px={4}>
      <Container maxW="2xl" p={0}>
        {children}
      </Container>
    </Box>
  );

  if (state === 'loading') {
    return shell(
      <VStack py={20}>
        <Spinner size="xl" color="brand.500" />
      </VStack>,
    );
  }

  if (state !== 'ready' || !form) {
    const message: Record<Exclude<LoadState, 'ready' | 'loading'>, { title: string; body: string }> = {
      notfound: { title: 'Form not found', body: 'This link may be incorrect or the form was removed.' },
      inactive: { title: 'Form closed', body: 'This form is no longer accepting responses.' },
      error: { title: 'Something went wrong', body: 'We could not load this form. Please try again later.' },
    };
    const m = message[state === 'ready' || state === 'loading' ? 'error' : state];
    return shell(
      <GlassCard textAlign="center" whileHover={{}}>
        <Heading size="md" mb={2}>
          {m.title}
        </Heading>
        <Text color="gray.600">{m.body}</Text>
      </GlassCard>,
    );
  }

  return shell(
    <GlassCard whileHover={{}} p={{ base: 5, md: 8 }}>
      <form onSubmit={handleSubmit} noValidate>
        <Stack spacing={8}>
          <Box>
            <Heading size="lg" mb={2}>
              {form.title}
            </Heading>
            {form.description && (
              <Text color="gray.600" whiteSpace="pre-wrap">
                {form.description}
              </Text>
            )}
          </Box>

          {questions.map((q) => (
            <QuestionRenderer
              key={q.id}
              question={q}
              value={values[q.id] ?? null}
              error={errors[q.id]}
              onChange={(v) => setValue(q.id, v)}
            />
          ))}

          <Stack spacing={4}>
            <Text fontSize="sm" color="gray.500">
              Optional: leave your details if you would like us to follow up.
            </Text>
            <AnimatedInput
              label="Name"
              value={name}
              maxLength={100}
              autoComplete="name"
              onChange={(e) => setName(e.target.value)}
            />
            <AnimatedInput
              label="Email"
              type="email"
              value={email}
              autoComplete="email"
              error={emailError}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Stack>

          {submitError && (
            <Alert status="error" rounded="xl">
              <AlertIcon />
              {submitError}
            </Alert>
          )}

          <GradientButton type="submit" isLoading={submitting} w="full" py={6}>
            Submit feedback
          </GradientButton>
        </Stack>
      </form>
    </GlassCard>,
  );
}
