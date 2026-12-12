import { Box, HStack, Text, VStack } from '@chakra-ui/react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { SentimentCounts } from '../../services/analyticsService';

interface SentimentChartProps {
  split: SentimentCounts;
}

interface Slice {
  key: string;
  name: string;
  symbol: string;
  value: number;
  color: string;
}

// Colorblind-safe palette; each slice also has a text symbol + count in the legend.
function buildSlices(split: SentimentCounts): Slice[] {
  return [
    { key: 'positive', name: 'Positive', symbol: '+', value: split.positive, color: '#1B7F5C' },
    { key: 'neutral', name: 'Neutral', symbol: '=', value: split.neutral, color: '#8A6D00' },
    { key: 'negative', name: 'Negative', symbol: '-', value: split.negative, color: '#B3261E' },
  ];
}

export function SentimentChart({ split }: SentimentChartProps) {
  const slices = buildSlices(split);
  const total = slices.reduce((sum, s) => sum + s.value, 0);

  if (total === 0) {
    return <Text color="gray.600">No analyzed reviews yet.</Text>;
  }

  const summary = slices.map((s) => `${s.name} ${s.value}`).join(', ');

  return (
    <HStack spacing={6} align="center" flexWrap="wrap">
      <Box w="200px" h="200px" role="img" aria-label={`Sentiment split: ${summary}`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices.filter((s) => s.value > 0)}
              dataKey="value"
              nameKey="name"
              innerRadius={55}
              outerRadius={90}
              paddingAngle={2}
              stroke="#ffffff"
            >
              {slices.map((s) => (
                <Cell key={s.key} fill={s.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </Box>
      <VStack align="start" spacing={2} as="ul" listStyleType="none">
        {slices.map((s) => (
          <HStack as="li" key={s.key} spacing={2}>
            <Box w={4} h={4} rounded="sm" bg={s.color} aria-hidden="true" />
            <Text fontWeight="semibold" aria-hidden="true">
              {s.symbol}
            </Text>
            <Text>
              {s.name}: {s.value} ({Math.round((s.value / total) * 100)}%)
            </Text>
          </HStack>
        ))}
      </VStack>
    </HStack>
  );
}
