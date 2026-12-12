import type { ReactNode } from 'react';
import { Box, Heading, Text } from '@chakra-ui/react';
import { GlassCard } from '../ui/GlassCard';
import { PageWrapper } from '../ui/PageWrapper';

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <PageWrapper>
      <Box minH="100vh" display="flex" alignItems="center" justifyContent="center" px={4} py={10}>
        <GlassCard w="full" maxW="md" whileHover={{ scale: 1, y: 0 }}>
          <Heading size="lg" mb={1} textAlign="center">
            {title}
          </Heading>
          {subtitle && (
            <Text color="gray.600" mb={6} textAlign="center">
              {subtitle}
            </Text>
          )}
          {children}
        </GlassCard>
      </Box>
    </PageWrapper>
  );
}
