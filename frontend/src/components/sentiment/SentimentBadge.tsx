import { Badge } from '@chakra-ui/react';
import type { SentimentLabel } from '../../types';

interface SentimentBadgeProps {
  label: SentimentLabel | null;
}

const COLORS: Record<SentimentLabel, string> = {
  positive: 'green',
  neutral: 'gray',
  negative: 'red',
};

export function SentimentBadge({ label }: SentimentBadgeProps) {
  if (!label) {
    return (
      <Badge rounded="full" px={2} colorScheme="purple" variant="subtle">
        Pending
      </Badge>
    );
  }
  return (
    <Badge rounded="full" px={2} colorScheme={COLORS[label]} textTransform="capitalize">
      {label}
    </Badge>
  );
}

export default SentimentBadge;
