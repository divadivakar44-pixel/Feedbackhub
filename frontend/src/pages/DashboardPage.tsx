import { useEffect, useState } from 'react';
import { Alert, AlertIcon, Heading, SimpleGrid, Spinner, VStack } from '@chakra-ui/react';
import { GlassCard } from '../components/ui/GlassCard';
import { PageWrapper } from '../components/ui/PageWrapper';
import { StatCard } from '../components/dashboard/StatCard';
import { SentimentChart } from '../components/dashboard/SentimentChart';
import { RecentReviews } from '../components/dashboard/RecentReviews';
import { getDashboardOverview, type DashboardData } from '../services/analyticsService';

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    getDashboardOverview()
      .then((d) => {
        if (active) setData(d);
      })
      .catch(() => {
        if (active) setError('Could not load dashboard data. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PageWrapper>
      <VStack align="stretch" spacing={6} p={{ base: 4, md: 8 }}>
        <Heading as="h1" size="lg">
          Dashboard
        </Heading>
        {loading ? <Spinner aria-label="Loading dashboard" /> : null}
        {error ? (
          <Alert status="error" role="alert">
            <AlertIcon />
            {error}
          </Alert>
        ) : null}
        {data ? (
          <>
            <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={4}>
              <StatCard label="Total responses" value={data.total_responses} helpText={`${data.responses_last_7_days} in last 7 days`} />
              <StatCard label="Average rating" value={data.average_rating !== null ? data.average_rating.toFixed(1) : 'N/A'} helpText="out of 5" />
              <StatCard label="Forms" value={data.total_forms} />
              <StatCard label="Last 30 days" value={data.responses_last_30_days} helpText="responses" />
            </SimpleGrid>
            <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={4}>
              <GlassCard whileHover={undefined}>
                <Heading as="h2" size="md" mb={4}>
                  Sentiment
                </Heading>
                <SentimentChart split={data.sentiment_split} />
              </GlassCard>
              <GlassCard whileHover={undefined}>
                <Heading as="h2" size="md" mb={4}>
                  Recent reviews
                </Heading>
                <RecentReviews reviews={data.recent_reviews} />
              </GlassCard>
            </SimpleGrid>
          </>
        ) : null}
      </VStack>
    </PageWrapper>
  );
}
