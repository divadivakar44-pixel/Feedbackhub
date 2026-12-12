import { Select } from '@chakra-ui/react';
import type { QuestionType } from '../../types';

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  rating: 'Rating (1-5)',
  text: 'Free text',
  multiple_choice: 'Multiple choice',
  yes_no: 'Yes / No',
};

const TYPES: QuestionType[] = ['rating', 'text', 'multiple_choice', 'yes_no'];

interface QuestionTypePickerProps {
  value: QuestionType;
  onChange: (type: QuestionType) => void;
}

export function QuestionTypePicker({ value, onChange }: QuestionTypePickerProps) {
  return (
    <Select
      aria-label="Question type"
      value={value}
      onChange={(e) => onChange(e.target.value as QuestionType)}
      bg="white"
      rounded="xl"
    >
      {TYPES.map((t) => (
        <option key={t} value={t}>
          {QUESTION_TYPE_LABELS[t]}
        </option>
      ))}
    </Select>
  );
}
