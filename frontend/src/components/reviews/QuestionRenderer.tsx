import { Button, FormControl, FormErrorMessage, FormLabel, HStack, Radio, RadioGroup, Stack, Text, Textarea } from '@chakra-ui/react';
import { RatingInput } from './RatingInput';
import type { PublicQuestion, SubmitValue } from '../../services/responseService';

interface QuestionRendererProps {
  question: PublicQuestion;
  value: SubmitValue;
  error?: string;
  onChange: (value: SubmitValue) => void;
}

const MAX_TEXT = 2000;

export function QuestionRenderer({ question, value, error, onChange }: QuestionRendererProps) {
  const { text, type, options, required } = question;

  let control: JSX.Element;
  switch (type) {
    case 'rating':
      control = (
        <RatingInput
          label={text}
          value={typeof value === 'number' ? value : null}
          onChange={onChange}
        />
      );
      break;
    case 'multiple_choice':
      control = (
        <RadioGroup value={typeof value === 'string' ? value : ''} onChange={onChange}>
          <Stack spacing={2}>
            {(options ?? []).map((opt) => (
              <Radio key={opt} value={opt} colorScheme="purple">
                {opt}
              </Radio>
            ))}
          </Stack>
        </RadioGroup>
      );
      break;
    case 'yes_no':
      control = (
        <HStack spacing={3}>
          <Button
            flex={1}
            rounded="xl"
            variant={value === true ? 'solid' : 'outline'}
            colorScheme="purple"
            aria-pressed={value === true}
            onClick={() => onChange(true)}
          >
            Yes
          </Button>
          <Button
            flex={1}
            rounded="xl"
            variant={value === false ? 'solid' : 'outline'}
            colorScheme="purple"
            aria-pressed={value === false}
            onClick={() => onChange(false)}
          >
            No
          </Button>
        </HStack>
      );
      break;
    default:
      control = (
        <>
          <Textarea
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value)}
            maxLength={MAX_TEXT}
            rows={4}
            rounded="xl"
            bg="white"
            placeholder="Type your answer..."
          />
          <Text fontSize="xs" color="gray.500" textAlign="right" mt={1}>
            {typeof value === 'string' ? value.length : 0}/{MAX_TEXT}
          </Text>
        </>
      );
  }

  return (
    <FormControl isInvalid={Boolean(error)} isRequired={required} as="fieldset">
      <FormLabel as="legend" fontWeight="semibold">
        {text}
      </FormLabel>
      {control}
      {error && <FormErrorMessage>{error}</FormErrorMessage>}
    </FormControl>
  );
}

export default QuestionRenderer;
