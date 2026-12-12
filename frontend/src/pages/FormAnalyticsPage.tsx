import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, AlertIcon, Box, Heading, SimpleGrid, Spinner, Text, VStack } from '@chakra-ui/react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { GlassCard } from '../components/ui/GlassCard';
import { PageWrapper } from '../components/ui/PageWrapper';
import { StatCard } from '../components/dashboard/StatCard';
import { SentimentChart } from '../components/dashboard/SentimentChart';
import { RatingDistributionChart } from '../components/dashboard/RatingDistributionChart';
import { ResponsesOverTimeChart } from '../components/dashboard/ResponsesOverTimeChart';
import { ThemesCard } from '../components/sentiment/ThemesCard';
import { getFormAnalytics, type FormAnalyticsData } from '../services/analyticsService';

export default function FormAnalyticsPage() {
  const { id } = useParams<{ id: string }>();
  const formId = Number(id);
  const [data, setData] = useState<FormAnalyticsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!Number.isFinite(formId)) {
      setError('Invalid form.');
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    getFormAnalytics(formId)
      .then((d) => {
        if (active) setData(d);
      })
      .catch(() => {
        if (active) setError('Could not load analytics for this form.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [formId]);

  return (
    <PageWrapper>
      <VStack align="stretch" spacing={6} p={{ base: 4, md: 8 }}>
        <Heading as="h1" size="lg">
          {data ? `Analytics: ${data.form_title}` : 'Form analytics'}
        </Heading>
        {loading ? <Spinner aria-label="Loading analytics" /> : null}
        {error ? (
          <Alert status="error" role="alert">
            <AlertIcon />
            {error}
          </Alert>
        ) : null}
        {data ? (
          <>
            <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={4}>
              <StatCard label="Responses" value={data.total_responses} />
              <StatCard label="Average rating" value={data.average_rating !== null ? data.average_rating.toFixed(1) : 'N/A'} helpText="out of 5" />
            </SimpleGrid>
            <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={4}>
              <GlassCard whileHover={undefined}>
                <Heading as="h2" size="md" mb={4}>
                  Responses over time
                </Heading>
                <ResponsesOverTimeChart data={data.responses_per_day} />
              </GlassCard>
              <GlassCard whileHover={undefined}>
                <Heading as="h2" size="md" mb={4}>
                  Rating distribution
                </Heading>
                <RatingDistributionChart data={data.rating_distribution} />
              </GlassCard>
              <GlassCard whileHover={undefined}>
                <Heading as="h2" size="md" mb={4}>
                  Sentiment split
                </Heading>
                <SentimentChart split={data.sentiment_split} />
              </GlassCard>
              <GlassCard whileHover={undefined}>
                <Heading as="h2" size="md" mb={4}>
                  Sentiment trend
                </Heading>
                {data.sentiment_trend.length === 0 ? (
                  <Text color="gray.600">No sentiment data yet.</Text>
                ) : (
                  <Box h="260px" role="img" aria-label="Sentiment trend over time by positive, neutral and negative counts">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={data.sentiment_trend}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="positive" name="Positive" stroke="#1B7F5C" strokeWidth={2} />
                        <Line type="monotone" dataKey="neutral" name="Neutral" stroke="#8A6D00" strokeWidth={2} strokeDasharray="6 3" />
                        <Line type="monotone" dataKey="negative" name="Negative" stroke="#B3261E" strokeWidth={2} strokeDasharray="2 3" />
                      </LineChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </GlassCard>
            </SimpleGrid>
            <ThemesCard formId={formId} />
          </>
        ) : null}
      </VStack>
    </PageWrapper>
  );
}
