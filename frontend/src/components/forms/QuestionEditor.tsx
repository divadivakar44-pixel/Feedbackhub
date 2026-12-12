import { Box, Button, Flex, HStack, IconButton, Input, Switch, Text, VStack } from '@chakra-ui/react';
import type { QuestionInput, QuestionType } from '../../types';
import { QuestionTypePicker } from './QuestionTypePicker';

interface QuestionEditorProps {
  question: QuestionInput;
  index: number;
  total: number;
  onChange: (question: QuestionInput) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
}

export function QuestionEditor({ question, index, total, onChange, onMoveUp, onMoveDown, onRemove }: QuestionEditorProps) {
  const options = question.options ?? [];

  const setType = (type: QuestionType): void => {
    onChange({ ...question, type, options: type === 'multiple_choice' ? (options.length ? options : ['', '']) : null });
  };
  const setOption = (i: number, value: string): void => {
    onChange({ ...question, options: options.map((o, idx) => (idx === i ? value : o)) });
  };
  const addOption = (): void => onChange({ ...question, options: [...options, ''] });
  const removeOption = (i: number): void => onChange({ ...question, options: options.filter((_, idx) => idx !== i) });

  return (
    <Box p={4} rounded="xl" bg="whiteAlpha.800" border="1px solid" borderColor="gray.200">
      <Flex justify="space-between" align="center" mb={3} gap={2} wrap="wrap">
        <Text fontWeight="semibold" fontSize="sm" color="gray.600">
          Question {index + 1}
        </Text>
        <HStack spacing={1}>
          <IconButton aria-label="Move question up" icon={<Text as="span">&uarr;</Text>} size="sm" variant="ghost" onClick={onMoveUp} isDisabled={index === 0} />
          <IconButton aria-label="Move question down" icon={<Text as="span">&darr;</Text>} size="sm" variant="ghost" onClick={onMoveDown} isDisabled={index === total - 1} />
          <IconButton aria-label="Remove question" icon={<Text as="span">&times;</Text>} size="sm" variant="ghost" colorScheme="red" onClick={onRemove} />
        </HStack>
      </Flex>
      <VStack spacing={3} align="stretch">
        <Input
          aria-label="Question text"
          placeholder="Ask your question..."
          value={question.text}
          maxLength={500}
          bg="white"
          rounded="xl"
          onChange={(e) => onChange({ ...question, text: e.target.value })}
        />
        <Flex gap={3} align="center" wrap="wrap">
          <Box flex="1" minW="200px">
            <QuestionTypePicker value={question.type} onChange={setType} />
          </Box>
          <HStack>
            <Switch isChecked={question.required} onChange={(e) => onChange({ ...question, required: e.target.checked })} id={`req-${index}`} />
            <Text as="label" htmlFor={`req-${index}`} fontSize="sm">
              Required
            </Text>
          </HStack>
        </Flex>
        {question.type === 'multiple_choice' && (
          <VStack align="stretch" spacing={2} pl={2}>
            {options.map((opt, i) => (
              <HStack key={i}>
                <Input size="sm" aria-label={`Option ${i + 1}`} placeholder={`Option ${i + 1}`} value={opt} maxLength={200} bg="white" rounded="lg" onChange={(e) => setOption(i, e.target.value)} />
                <IconButton aria-label={`Remove option ${i + 1}`} icon={<Text as="span">&times;</Text>} size="xs" variant="ghost" onClick={() => removeOption(i)} isDisabled={options.length <= 2} />
              </HStack>
            ))}
            <Button size="xs" variant="link" colorScheme="brand" alignSelf="flex-start" onClick={addOption} isDisabled={options.length >= 20}>
              + Add option
            </Button>
          </VStack>
        )}
      </VStack>
    </Box>
  );
}
