import { useState } from 'react';
import { Box, HStack, IconButton } from '@chakra-ui/react';

interface RatingInputProps {
  value: number | null;
  onChange: (value: number) => void;
  label: string;
  max?: number;
}

function Star({ filled }: { filled: boolean }) {
  return (
    <Box
      as="svg"
      viewBox="0 0 24 24"
      boxSize={{ base: 9, md: 10 }}
      fill={filled ? 'yellow.400' : 'gray.200'}
      transition="fill 0.15s"
      aria-hidden="true"
    >
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </Box>
  );
}

export function RatingInput({ value, onChange, label, max = 5 }: RatingInputProps) {
  const [hover, setHover] = useState<number | null>(null);
  const active = hover ?? value ?? 0;
  const stars = Array.from({ length: max }, (_, i) => i + 1);

  return (
    <HStack spacing={1} role="radiogroup" aria-label={label} onMouseLeave={() => setHover(null)}>
      {stars.map((n) => (
        <IconButton
          key={n}
          variant="ghost"
          size="lg"
          p={0}
          minW={0}
          h="auto"
          rounded="full"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} of ${max} stars`}
          icon={<Star filled={n <= active} />}
          onMouseEnter={() => setHover(n)}
          onFocus={() => setHover(n)}
          onBlur={() => setHover(null)}
          onClick={() => onChange(n)}
        />
      ))}
    </HStack>
  );
}

export default RatingInput;
