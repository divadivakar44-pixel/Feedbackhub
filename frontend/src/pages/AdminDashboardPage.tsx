import { useEffect, useState } from 'react';
import { Alert, AlertIcon, Button, Flex, Heading, Spinner } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';
import { PageWrapper } from '../components/ui/PageWrapper';
import { AdminStatCards } from '../components/admin/AdminStatCards';
import { getAdminStats } from '../services/adminService';
import type { AdminStats } from '../types';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAdminStats()
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load platform statistics.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <PageWrapper>
      <Flex justify="space-between" align="center" mb={6} wrap="wrap" gap={3}>
        <Heading size="lg">Admin Dashboard</Heading>
        <Button as={RouterLink} to="/admin/users" colorScheme="purple" variant="outline">
          Manage users
        </Button>
      </Flex>
      {error && (
        <Alert status="error" rounded="xl">
          <AlertIcon />
          {error}
        </Alert>
      )}
      {!error && !stats && <Spinner />}
      {stats && <AdminStatCards stats={stats} />}
    </PageWrapper>
  );
}
