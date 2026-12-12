import { Badge, Switch, Table, TableContainer, Tbody, Td, Text, Th, Thead, Tr } from '@chakra-ui/react';
import type { User } from '../../types';

export type UserToggleField = 'is_active' | 'is_admin';

interface UsersTableProps {
  users: User[];
  currentUserId: number | null;
  busyUserId: number | null;
  onToggle: (user: User, field: UserToggleField) => void;
}

export function UsersTable({ users, currentUserId, busyUserId, onToggle }: UsersTableProps) {
  if (users.length === 0) {
    return <Text color="gray.600">No users found.</Text>;
  }

  return (
    <TableContainer>
      <Table size="sm">
        <Thead>
          <Tr>
            <Th>Email</Th>
            <Th>Name</Th>
            <Th>Verified</Th>
            <Th>Joined</Th>
            <Th>Active</Th>
            <Th>Admin</Th>
          </Tr>
        </Thead>
        <Tbody>
          {users.map((user) => {
            const isSelf = user.id === currentUserId;
            const busy = busyUserId === user.id;
            return (
              <Tr key={user.id}>
                <Td>
                  {user.email}
                  {isSelf && (
                    <Badge ml={2} colorScheme="purple">
                      You
                    </Badge>
                  )}
                </Td>
                <Td>{user.full_name ?? '-'}</Td>
                <Td>
                  <Badge colorScheme={user.is_verified ? 'green' : 'gray'}>
                    {user.is_verified ? 'Yes' : 'No'}
                  </Badge>
                </Td>
                <Td>{new Date(user.created_at).toLocaleDateString()}</Td>
                <Td>
                  <Switch
                    isChecked={user.is_active}
                    isDisabled={isSelf || busy}
                    onChange={() => onToggle(user, 'is_active')}
                    aria-label={`Toggle active for ${user.email}`}
                  />
                </Td>
                <Td>
                  <Switch
                    isChecked={user.is_admin}
                    isDisabled={isSelf || busy}
                    onChange={() => onToggle(user, 'is_admin')}
                    aria-label={`Toggle admin for ${user.email}`}
                  />
                </Td>
              </Tr>
            );
          })}
        </Tbody>
      </Table>
    </TableContainer>
  );
}
