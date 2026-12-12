import { Badge, Box, HStack, Text, VStack } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';
import type { RecentReviewItem } from '../../services/analyticsService';

interface RecentReviewsProps {
  reviews: RecentReviewItem[];
}

const SENTIMENT_STYLE: Record<string, { scheme: string; symbol: string }> = {
  positive: { scheme: 'green', symbol: '+' },
  neutral: { scheme: 'yellow', symbol: '=' },
  negative: { scheme: 'red', symbol: '-' },
};

export function RecentReviews({ reviews }: RecentReviewsProps) {
  if (reviews.length === 0) {
    return <Text color="gray.600">No reviews yet. Share a form to start collecting feedback.</Text>;
  }

  return (
    <VStack as="ul" align="stretch" spacing={3} listStyleType="none">
      {reviews.map((r) => {
        const style = r.sentiment_label ? SENTIMENT_STYLE[r.sentiment_label] : undefined;
        return (
          <Box as="li" key={r.id} p={3} rounded="lg" bg="whiteAlpha.600">
            <HStack justify="space-between" flexWrap="wrap">
              <Text
                as={RouterLink}
                to={`/forms/${r.form_id}/responses`}
                fontWeight="semibold"
                color="blue.700"
                textDecoration="underline"
              >
                {r.form_title}
              </Text>
              <HStack spacing={2}>
                {r.overall_rating !== null ? <Text aria-label={`Rating ${r.overall_rating} out of 5`}>{r.overall_rating}★</Text> : null}
                {style && r.sentiment_label ? (
                  <Badge colorScheme={style.scheme}>
                    {style.symbol} {r.sentiment_label}
                  </Badge>
                ) : null}
              </HStack>
            </HStack>
            <Text fontSize="sm" color="gray.700">
              {r.respondent_name ?? 'Anonymous'} · {new Date(r.submitted_at).toLocaleDateString()}
            </Text>
            {r.sentiment_summary ? <Text fontSize="sm">{r.sentiment_summary}</Text> : null}
          </Box>
        );
      })}
    </VStack>
  );
}
