import { useRef, useState } from 'react';
import {
  AlertDialog, AlertDialogBody, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogOverlay,
  Button, Flex, Heading, SimpleGrid, Spinner, Text, useToast,
} from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';
import { PageWrapper } from '../components/ui/PageWrapper';
import { GlassCard } from '../components/ui/GlassCard';
import { GradientButton } from '../components/ui/GradientButton';
import { FormCard } from '../components/forms/FormCard';
import { useForms } from '../hooks/useForms';
import { getErrorMessage, type FormListItem } from '../services/formService';

export default function FormsListPage() {
  const { forms, loading, error, toggleActive, remove } = useForms();
  const [pendingDelete, setPendingDelete] = useState<FormListItem | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const toast = useToast();

  const handleToggle = async (form: FormListItem, isActive: boolean): Promise<void> => {
    try {
      await toggleActive(form.id, isActive);
    } catch (e: unknown) {
      toast({ title: getErrorMessage(e, 'Failed to update form'), status: 'error' });
    }
  };

  const confirmDelete = async (): Promise<void> => {
    if (!pendingDelete) return;
    try {
      await remove(pendingDelete.id);
      toast({ title: 'Form deleted', status: 'success', duration: 3000 });
    } catch (e: unknown) {
      toast({ title: getErrorMessage(e, 'Failed to delete form'), status: 'error' });
    } finally {
      setPendingDelete(null);
    }
  };

  return (
    <PageWrapper>
      <Flex justify="space-between" align="center" mb={6} wrap="wrap" gap={3}>
        <Heading size="lg">Your forms</Heading>
        <RouterLink to="/forms/new">
          <GradientButton as="span">New form</GradientButton>
        </RouterLink>
      </Flex>

      {loading && <Spinner color="brand.500" />}
      {error && <Text color="red.500">{error}</Text>}

      {!loading && !error && forms.length === 0 && (
        <GlassCard textAlign="center" py={12}>
          <Heading size="md" mb={2}>No forms yet</Heading>
          <Text color="gray.600" mb={4}>Create your first feedback form to start collecting responses.</Text>
          <Button as={RouterLink} to="/forms/new" colorScheme="brand" rounded="full">Create a form</Button>
        </GlassCard>
      )}

      <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={6}>
        {forms.map((f) => (
          <FormCard key={f.id} form={f} onToggle={(form, active) => void handleToggle(form, active)} onDelete={setPendingDelete} />
        ))}
      </SimpleGrid>

      <AlertDialog isOpen={pendingDelete !== null} leastDestructiveRef={cancelRef} onClose={() => setPendingDelete(null)} isCentered>
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader>Delete form</AlertDialogHeader>
            <AlertDialogBody>
              Delete &quot;{pendingDelete?.title}&quot; and all of its responses? This cannot be undone.
            </AlertDialogBody>
            <AlertDialogFooter gap={2}>
              <Button ref={cancelRef} onClick={() => setPendingDelete(null)}>Cancel</Button>
              <Button colorScheme="red" onClick={() => void confirmDelete()}>Delete</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </PageWrapper>
  );
}
