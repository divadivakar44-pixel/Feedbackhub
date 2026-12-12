import { SimpleGrid, Stat, StatLabel, StatNumber, StatHelpText } from '@chakra-ui/react';
import { GlassCard } from '../ui/GlassCard';
import type { AdminStats } from '../../types';

interface AdminStatCardsProps {
  stats: AdminStats;
}

interface CardSpec {
  label: string;
  value: number;
  help?: string;
}

export function AdminStatCards({ stats }: AdminStatCardsProps) {
  const sentiment = stats.responses_by_sentiment;
  const cards: CardSpec[] = [
    { label: 'Total users', value: stats.total_users, help: `${stats.active_users} active` },
    { label: 'Total forms', value: stats.total_forms },
    { label: 'Total responses', value: stats.total_responses },
    { label: 'Positive responses', value: sentiment.positive ?? 0 },
    { label: 'Neutral responses', value: sentiment.neutral ?? 0 },
    { label: 'Negative responses', value: sentiment.negative ?? 0 },
  ];

  return (
    <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} spacing={6}>
      {cards.map((card) => (
        <GlassCard key={card.label}>
          <Stat>
            <StatLabel color="gray.600">{card.label}</StatLabel>
            <StatNumber>{card.value.toLocaleString()}</StatNumber>
            {card.help && <StatHelpText>{card.help}</StatHelpText>}
          </Stat>
        </GlassCard>
      ))}
    </SimpleGrid>
  );
}
