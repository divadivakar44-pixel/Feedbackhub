import { Box, Text } from '@chakra-ui/react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface ResponsesOverTimeChartProps {
  data: { date: string; count: number }[];
}

export function ResponsesOverTimeChart({ data }: ResponsesOverTimeChartProps) {
  if (data.length === 0) {
    return <Text color="gray.600">No responses in this period.</Text>;
  }
  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <Box h="260px" role="img" aria-label={`Responses over time: ${total} responses across ${data.length} days`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="count" name="Responses" stroke="#3B5BDB" strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
}
