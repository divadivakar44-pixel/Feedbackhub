import { Box, Flex, HStack, Text, VStack } from '@chakra-ui/react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { MotionBox } from '../ui/motion';

interface NavItem {
  label: string;
  to: string;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Forms', to: '/forms' },
  { label: 'Profile', to: '/profile' },
  { label: 'Settings', to: '/settings' },
  { label: 'Admin', to: '/admin', adminOnly: true },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = (): void => {
    logout();
    navigate('/login');
  };

  return (
    <Flex minH="100vh" direction={{ base: 'column', md: 'row' }}>
      <Box
        as="nav"
        w={{ base: 'full', md: '16rem' }}
        bg="white"
        borderRightWidth={{ base: 0, md: '1px' }}
        borderBottomWidth={{ base: '1px', md: 0 }}
        p={4}
      >
        <Text fontSize="xl" fontWeight="bold" bgGradient="linear(to-r, brand.500, accent.500)" bgClip="text" mb={6}>
          FeedbackHub
        </Text>
        <VStack as="ul" align="stretch" spacing={1} listStyleType="none">
          {NAV_ITEMS.filter((item) => !item.adminOnly || user?.is_admin).map((item) => (
            <li key={item.to}>
              <NavLink to={item.to}>
                {({ isActive }) => (
                  <MotionBox
                    whileHover={{ x: 4 }}
                    whileTap={{ scale: 0.98 }}
                    px={3}
                    py={2}
                    rounded="lg"
                    fontWeight="medium"
                    bg={isActive ? 'brand.50' : 'transparent'}
                    color={isActive ? 'brand.700' : 'gray.700'}
                  >
                    {item.label}
                  </MotionBox>
                )}
              </NavLink>
            </li>
          ))}
        </VStack>
        <HStack mt={8} justify="space-between">
          <Text fontSize="sm" color="gray.500" noOfLines={1}>
            {user?.email}
          </Text>
          <MotionBox
            as="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            fontSize="sm"
            color="brand.600"
            onClick={handleLogout}
          >
            Log out
          </MotionBox>
        </HStack>
      </Box>
      <Box as="main" flex={1} p={{ base: 4, md: 8 }}>
        <Outlet />
      </Box>
    </Flex>
  );
}
