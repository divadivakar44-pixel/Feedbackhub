import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Alert,
  AlertIcon,
  Button,
  Flex,
  Heading,
  Spinner,
  Text,
  useToast,
} from '@chakra-ui/react';
import { isAxiosError } from 'axios';
import { PageWrapper } from '../components/ui/PageWrapper';
import { GlassCard } from '../components/ui/GlassCard';
import { AnimatedInput } from '../components/ui/AnimatedInput';
import { UsersTable, type UserToggleField } from '../components/admin/UsersTable';
import { useAuth } from '../context/AuthContext';
import { listAdminUsers, updateAdminUser } from '../services/adminService';
import type { ApiErrorBody, User } from '../types';

const PAGE_SIZE = 20;

interface PendingChange {
  user: User;
  field: UserToggleField;
  value: boolean;
}

function describeChange(change: PendingChange): string {
  const { user, field, value } = change;
  if (field === 'is_active') {
    return `${value ? 'Activate' : 'Deactivate'} ${user.email}?`;
  }
  return `${value ? 'Grant admin rights to' : 'Remove admin rights from'} ${user.email}?`;
}

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [searchInput, setSearchInput] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingChange | null>(null);
  const [busyUserId, setBusyUserId] = useState<number | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listAdminUsers({ search, page, page_size: PAGE_SIZE })
      .then((data) => {
        if (cancelled) return;
        setUsers(data.items);
        setTotal(data.total);
        setError(null);
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load users.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [search, page]);

  const handleToggle = useCallback((user: User, field: UserToggleField): void => {
    setPending({ user, field, value: !user[field] });
  }, []);

  const confirmChange = async (): Promise<void> => {
    if (!pending) return;
    const { user, field, value } = pending;
    setPending(null);
    setBusyUserId(user.id);
    try {
      const updated = await updateAdminUser(user.id, { [field]: value });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      toast({ title: 'User updated', status: 'success', duration: 3000 });
    } catch (err) {
      const detail = isAxiosError<ApiErrorBody>(err) ? err.response?.data?.detail : undefined;
      toast({ title: detail ?? 'Failed to update user', status: 'error', duration: 5000 });
    } finally {
      setBusyUserId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <PageWrapper>
      <Heading size="lg" mb={6}>
        Users
      </Heading>
      <GlassCard whileHover={{}}>
        <Flex mb={4} maxW="md">
          <AnimatedInput
            placeholder="Search by email or name"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search users"
          />
        </Flex>
        {error && (
          <Alert status="error" rounded="xl" mb={4}>
            <AlertIcon />
            {error}
          </Alert>
        )}
        {loading ? (
          <Spinner />
        ) : (
          <UsersTable
            users={users}
            currentUserId={me?.id ?? null}
            busyUserId={busyUserId}
            onToggle={handleToggle}
          />
        )}
        <Flex mt={4} justify="space-between" align="center">
          <Text fontSize="sm" color="gray.600">
            {total} users - page {page} of {totalPages}
          </Text>
          <Flex gap={2}>
            <Button size="sm" onClick={() => setPage((p) => p - 1)} isDisabled={page <= 1}>
              Previous
            </Button>
            <Button size="sm" onClick={() => setPage((p) => p + 1)} isDisabled={page >= totalPages}>
              Next
            </Button>
          </Flex>
        </Flex>
      </GlassCard>

      <AlertDialog isOpen={pending !== null} leastDestructiveRef={cancelRef} onClose={() => setPending(null)} isCentered>
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader>Confirm change</AlertDialogHeader>
            <AlertDialogBody>{pending ? describeChange(pending) : ''}</AlertDialogBody>
            <AlertDialogFooter gap={2}>
              <Button ref={cancelRef} onClick={() => setPending(null)}>
                Cancel
              </Button>
              <Button colorScheme="purple" onClick={() => void confirmChange()}>
                Confirm
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </PageWrapper>
  );
}
