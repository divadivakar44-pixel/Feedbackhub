import { Badge, Button, Flex, HStack, Heading, Switch, Text, VStack } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';
import { GlassCard } from '../ui/GlassCard';
import { formatDate } from '../../lib/utils';
import type { FormListItem } from '../../services/formService';

interface FormCardProps {
  form: FormListItem;
  onToggle: (form: FormListItem, isActive: boolean) => void;
  onDelete: (form: FormListItem) => void;
}

export function FormCard({ form, onToggle, onDelete }: FormCardProps) {
  return (
    <GlassCard whileHover={{ y: -3 }}>
      <VStack align="stretch" spacing={3}>
        <Flex justify="space-between" align="start" gap={3}>
          <Heading size="md" noOfLines={2}>
            {form.title}
          </Heading>
          <Badge colorScheme={form.is_active ? 'green' : 'gray'}>{form.is_active ? 'Active' : 'Inactive'}</Badge>
        </Flex>
        {form.description && (
          <Text color="gray.600" fontSize="sm" noOfLines={2}>
            {form.description}
          </Text>
        )}
        <Text fontSize="xs" color="gray.500">
          {form.question_count} questions &middot; {form.response_count} responses &middot; Created {formatDate(form.created_at)}
        </Text>
        <HStack>
          <Switch
            id={`active-${form.id}`}
            isChecked={form.is_active}
            onChange={(e) => onToggle(form, e.target.checked)}
            colorScheme="brand"
          />
          <Text as="label" htmlFor={`active-${form.id}`} fontSize="sm">
            Accepting responses
          </Text>
        </HStack>
        <Flex gap={2} wrap="wrap">
          <Button as={RouterLink} to={`/forms/${form.id}/edit`} size="sm" variant="outline">
            Edit
          </Button>
          <Button as={RouterLink} to={`/forms/${form.id}/share`} size="sm" colorScheme="brand">
            Share
          </Button>
          <Button as={RouterLink} to={`/forms/${form.id}/responses`} size="sm" variant="ghost">
            Responses
          </Button>
          <Button size="sm" variant="ghost" colorScheme="red" onClick={() => onDelete(form)}>
            Delete
          </Button>
        </Flex>
      </VStack>
    </GlassCard>
  );
}
