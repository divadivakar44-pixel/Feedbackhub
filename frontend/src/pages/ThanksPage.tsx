import { Box, Container, Heading, Text } from '@chakra-ui/react';
import { GlassCard } from '../components/ui/GlassCard';

export default function ThanksPage() {
  return (
    <Box minH="100vh" bgGradient="linear(to-br, brand.50, accent.50)" py={20} px={4}>
      <Container maxW="md" p={0}>
        <GlassCard textAlign="center" whileHover={{}} p={10}>
          <Heading size="lg" mb={3}>
            Thank you!
          </Heading>
          <Text color="gray.600">Your feedback has been received. We really appreciate your time.</Text>
        </GlassCard>
      </Container>
    </Box>
  );
}
