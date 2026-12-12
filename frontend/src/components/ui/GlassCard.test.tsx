import { render, screen } from '@testing-library/react';
import { ChakraProvider } from '@chakra-ui/react';
import { GlassCard } from './GlassCard';
import theme from '../../theme';

describe('GlassCard', () => {
  it('renders its children', () => {
    render(
      <ChakraProvider theme={theme}>
        <GlassCard>Hello</GlassCard>
      </ChakraProvider>,
    );
    expect(screen.getByText('Hello')).toBeInTheDocument();
  });
});
