import { Box, Text } from '@chakra-ui/react';
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { RatingCount } from '../../services/analyticsService';

interface RatingDistributionChartProps {
  data: RatingCount[];
}

export function RatingDistributionChart({ data }: RatingDistributionChartProps) {
  if (data.length === 0 || data.every((d) => d.count === 0)) {
    return <Text color="gray.600">No ratings yet.</Text>;
  }
  const summary = data.map((d) => `${d.rating} stars: ${d.count}`).join(', ');

  return (
    <Box h="260px" role="img" aria-label={`Rating distribution. ${summary}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="rating" tickFormatter={(v: number) => `${v}★`} />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Bar dataKey="count" name="Responses" fill="#3B5BDB">
            <LabelList dataKey="count" position="top" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Box>
  );
}
