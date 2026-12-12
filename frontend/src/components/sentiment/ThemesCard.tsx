import { useCallback, useEffect, useState } from 'react';
import { Alert, AlertIcon, Badge, Box, Button, HStack, Heading, Skeleton, Stack, Tag, Text, Wrap, WrapItem } from '@chakra-ui/react';
import { GlassCard } from '../ui/GlassCard';
import { SentimentBadge } from './SentimentBadge';
import { getSentimentSummary, type FormSentimentSummary } from '../../services/responseService';

interface ThemesCardProps {
  formId: number;
}

export function ThemesCard({ formId }: ThemesCardProps) {
  const [data, setData] = useState<FormSentimentSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(false);
    try {
      setData(await getSentimentSummary(formId));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [formId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <GlassCard whileHover={{}}>
      <HStack justify="space-between" mb={3}>
        <Heading size="md">AI themes</Heading>
        <Button size="sm" variant="ghost" onClick={() => void load()} isDisabled={loading}>
          Refresh
        </Button>
      </HStack>

      {loading && (
        <Stack>
          <Skeleton h="16px" />
          <Skeleton h="16px" />
          <Skeleton h="16px" w="60%" />
        </Stack>
      )}

      {!loading && error && (
        <Alert status="error" rounded="xl">
          <AlertIcon />
          Could not load sentiment summary.
        </Alert>
      )}

      {!loading && data && (
        <Stack spacing={4}>
          <HStack spacing={2} wrap="wrap">
            <Badge colorScheme="green">{data.counts.positive} positive</Badge>
            <Badge colorScheme="gray">{data.counts.neutral} neutral</Badge>
            <Badge colorScheme="red">{data.counts.negative} negative</Badge>
            {data.counts.unanalyzed > 0 && <Badge colorScheme="purple">{data.counts.unanalyzed} pending</Badge>}
          </HStack>

          {!data.ai_available && (
            <Text color="gray.500" fontSize="sm">
              AI themes are not available yet. They appear once enough text feedback has been analyzed.
            </Text>
          )}

          {data.overview && <Text>{data.overview}</Text>}

          {data.themes.length > 0 && (
            <Stack spacing={2}>
              {data.themes.map((t) => (
                <Box key={t.name} p={3} rounded="xl" bg="whiteAlpha.800">
                  <HStack justify="space-between">
                    <Text fontWeight="semibold">{t.name}</Text>
                    <SentimentBadge label={t.sentiment} />
                  </HStack>
                  {t.description && (
                    <Text fontSize="sm" color="gray.600">
                      {t.description}
                    </Text>
                  )}
                </Box>
              ))}
            </Stack>
          )}

          {data.keywords.length > 0 && (
            <Wrap>
              {data.keywords.map((k) => (
                <WrapItem key={k}>
                  <Tag size="sm" colorScheme="purple" rounded="full">
                    {k}
                  </Tag>
                </WrapItem>
              ))}
            </Wrap>
          )}
        </Stack>
      )}
    </GlassCard>
  );
}

export default ThemesCard;
