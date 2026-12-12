import { useEffect, useState } from 'react';
import { Box, Button, Flex, FormControl, FormLabel, Heading, Input, Spinner, Text, Textarea, VStack, useToast } from '@chakra-ui/react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageWrapper } from '../components/ui/PageWrapper';
import { GlassCard } from '../components/ui/GlassCard';
import { GradientButton } from '../components/ui/GradientButton';
import { QuestionEditor } from '../components/forms/QuestionEditor';
import { useForm } from '../hooks/useForms';
import { formService, getErrorMessage } from '../services/formService';
import type { QuestionInput } from '../types';

const MAX_QUESTIONS = 50;

function blankQuestion(position: number): QuestionInput {
  return { text: '', type: 'rating', options: null, required: true, position };
}

function reindex(questions: QuestionInput[]): QuestionInput[] {
  return questions.map((q, i) => ({ ...q, position: i }));
}

function validate(title: string, questions: QuestionInput[]): string | null {
  if (!title.trim()) return 'Title is required';
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (!q.text.trim()) return `Question ${i + 1} needs text`;
    if (q.type === 'multiple_choice') {
      const opts = (q.options ?? []).map((o) => o.trim()).filter((o) => o !== '');
      if (opts.length < 2) return `Question ${i + 1} needs at least 2 options`;
      if (new Set(opts).size !== opts.length) return `Question ${i + 1} has duplicate options`;
    }
  }
  return null;
}

export default function FormBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const formId = id !== undefined && Number.isFinite(Number(id)) ? Number(id) : null;
  const isEdit = formId !== null;
  const { form, loading, error } = useForm(formId);
  const navigate = useNavigate();
  const toast = useToast();

  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [questions, setQuestions] = useState<QuestionInput[]>([blankQuestion(0)]);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    if (!form) return;
    setTitle(form.title);
    setDescription(form.description ?? '');
    setQuestions(
      [...form.questions]
        .sort((a, b) => a.position - b.position)
        .map((q) => ({ id: q.id, text: q.text, type: q.type, options: q.options, required: q.required, position: q.position })),
    );
  }, [form]);

  const updateQuestion = (i: number, q: QuestionInput): void =>
    setQuestions((prev) => prev.map((p, idx) => (idx === i ? q : p)));

  const move = (i: number, dir: -1 | 1): void =>
    setQuestions((prev) => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return reindex(next);
    });

  const handleSave = async (): Promise<void> => {
    const problem = validate(title, questions);
    if (problem) {
      toast({ title: problem, status: 'warning' });
      return;
    }
    const payload = {
      title: title.trim(),
      description: description.trim() ? description.trim() : null,
      questions: reindex(questions).map((q) => ({
        id: q.id, // keep existing questions (and their answers) on edit; undefined for new ones
        text: q.text.trim(),
        type: q.type,
        options: q.type === 'multiple_choice' ? (q.options ?? []).map((o) => o.trim()).filter((o) => o !== '') : null,
        required: q.required,
        position: q.position,
      })),
    };
    setSaving(true);
    try {
      const saved = formId !== null ? await formService.update(formId, payload) : await formService.create(payload);
      toast({ title: 'Form saved', status: 'success', duration: 3000 });
      navigate(isEdit ? '/forms' : `/forms/${saved.id}/share`);
    } catch (e: unknown) {
      toast({ title: getErrorMessage(e, 'Failed to save form'), status: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (isEdit && loading) return <Spinner color="brand.500" />;
  if (isEdit && error) return <Text color="red.500">{error}</Text>;

  return (
    <PageWrapper>
      <Heading size="lg" mb={6}>{isEdit ? 'Edit form' : 'New form'}</Heading>
      <VStack align="stretch" spacing={6} maxW="3xl">
        <GlassCard whileHover={{ scale: 1 }}>
          <VStack align="stretch" spacing={4}>
            <FormControl isRequired>
              <FormLabel>Title</FormLabel>
              <Input value={title} maxLength={200} bg="white" rounded="xl" onChange={(e) => setTitle(e.target.value)} />
            </FormControl>
            <FormControl>
              <FormLabel>Description</FormLabel>
              <Textarea value={description} maxLength={2000} bg="white" rounded="xl" onChange={(e) => setDescription(e.target.value)} />
            </FormControl>
          </VStack>
        </GlassCard>

        <Box>
          <Heading size="md" mb={3}>Questions</Heading>
          <VStack align="stretch" spacing={3}>
            {questions.map((q, i) => (
              <QuestionEditor
                key={q.id ?? `new-${i}`}
                question={q}
                index={i}
                total={questions.length}
                onChange={(next) => updateQuestion(i, next)}
                onMoveUp={() => move(i, -1)}
                onMoveDown={() => move(i, 1)}
                onRemove={() => setQuestions((prev) => reindex(prev.filter((_, idx) => idx !== i)))}
              />
            ))}
          </VStack>
          <Button mt={3} variant="outline" rounded="full" isDisabled={questions.length >= MAX_QUESTIONS} onClick={() => setQuestions((prev) => [...prev, blankQuestion(prev.length)])}>
            + Add question
          </Button>
        </Box>

        <Flex gap={3} justify="flex-end">
          <Button variant="ghost" onClick={() => navigate('/forms')}>Cancel</Button>
          <GradientButton isLoading={saving} onClick={() => void handleSave()}>
            {isEdit ? 'Save changes' : 'Create form'}
          </GradientButton>
        </Flex>
      </VStack>
    </PageWrapper>
  );
}
