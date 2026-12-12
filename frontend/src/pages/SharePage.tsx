import { Alert, AlertIcon, Box, Button, Code, Flex, Heading, Spinner, Text, VStack } from '@chakra-ui/react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { PageWrapper } from '../components/ui/PageWrapper';
import { GlassCard } from '../components/ui/GlassCard';
import { CopyLinkButton } from '../components/forms/CopyLinkButton';
import { QrCodeCard } from '../components/forms/QrCodeCard';
import { useForm } from '../hooks/useForms';
import { publicFormUrl } from '../lib/utils';

export default function SharePage() {
  const { id } = useParams<{ id: string }>();
  const formId = id !== undefined && Number.isFinite(Number(id)) ? Number(id) : null;
  const { form, loading, error } = useForm(formId);

  if (loading) return <Spinner color="brand.500" />;
  if (error || !form) return <Text color="red.500">{error ?? 'Form not found'}</Text>;

  const url = publicFormUrl(form.slug);

  return (
    <PageWrapper>
      <Flex justify="space-between" align="center" mb={6} wrap="wrap" gap={3}>
        <Heading size="lg">Share &ldquo;{form.title}&rdquo;</Heading>
        <Button as={RouterLink} to="/forms" variant="ghost">Back to forms</Button>
      </Flex>
      {!form.is_active && (
        <Alert status="warning" rounded="xl" mb={4}>
          <AlertIcon />
          This form is inactive and will not accept responses until you activate it.
        </Alert>
      )}
      <Flex gap={6} direction={{ base: 'column', md: 'row' }}>
        <GlassCard flex="1" whileHover={{ scale: 1 }}>
          <VStack align="stretch" spacing={4}>
            <Heading size="md">Public link</Heading>
            <Box overflowX="auto"><Code p={3} rounded="lg" display="block">{url}</Code></Box>
            <Flex gap={3} wrap="wrap">
              <CopyLinkButton url={url} />
              <Button as="a" href={url} target="_blank" rel="noopener noreferrer" variant="ghost">Open form</Button>
            </Flex>
          </VStack>
        </GlassCard>
        <GlassCard flex="1" whileHover={{ scale: 1 }}>
          <Heading size="md" mb={4}>QR code</Heading>
          <QrCodeCard formId={form.id} slug={form.slug} />
        </GlassCard>
      </Flex>
    </PageWrapper>
  );
}
