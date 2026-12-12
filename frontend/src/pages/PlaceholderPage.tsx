import { Heading, Text } from '@chakra-ui/react';
import { GlassCard } from '../components/ui/GlassCard';
import { PageWrapper } from '../components/ui/PageWrapper';

interface PlaceholderPageProps {
  title: string;
  description?: string;
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <PageWrapper>
      <GlassCard>
        <Heading size="lg" mb={2}>
          {title}
        </Heading>
        <Text color="gray.600">{description ?? 'Coming soon.'}</Text>
      </GlassCard>
    </PageWrapper>
  );
}
