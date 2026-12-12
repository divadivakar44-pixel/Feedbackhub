import { Button, FormControl, FormLabel, Input, Select, SimpleGrid } from '@chakra-ui/react';
import { EMPTY_FILTERS, type ResponseFilterValues } from '../../services/responseService';

interface FilterBarProps {
  value: ResponseFilterValues;
  onChange: (value: ResponseFilterValues) => void;
}

export function FilterBar({ value, onChange }: FilterBarProps) {
  const set = (key: keyof ResponseFilterValues, v: string): void => onChange({ ...value, [key]: v });

  return (
    <SimpleGrid columns={{ base: 1, sm: 2, lg: 5 }} spacing={3} alignItems="end">
      <FormControl>
        <FormLabel fontSize="sm">Rating</FormLabel>
        <Select value={value.rating} onChange={(e) => set('rating', e.target.value)} bg="white" rounded="xl">
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={String(n)}>
              {n} star{n > 1 ? 's' : ''}
            </option>
          ))}
        </Select>
      </FormControl>
      <FormControl>
        <FormLabel fontSize="sm">Sentiment</FormLabel>
        <Select value={value.sentiment} onChange={(e) => set('sentiment', e.target.value)} bg="white" rounded="xl">
          <option value="">All sentiments</option>
          <option value="positive">Positive</option>
          <option value="neutral">Neutral</option>
          <option value="negative">Negative</option>
        </Select>
      </FormControl>
      <FormControl>
        <FormLabel fontSize="sm">From</FormLabel>
        <Input type="date" value={value.date_from} max={value.date_to || undefined} onChange={(e) => set('date_from', e.target.value)} bg="white" rounded="xl" />
      </FormControl>
      <FormControl>
        <FormLabel fontSize="sm">To</FormLabel>
        <Input type="date" value={value.date_to} min={value.date_from || undefined} onChange={(e) => set('date_to', e.target.value)} bg="white" rounded="xl" />
      </FormControl>
      <Button variant="ghost" rounded="xl" onClick={() => onChange(EMPTY_FILTERS)}>
        Clear filters
      </Button>
    </SimpleGrid>
  );
}

export default FilterBar;
