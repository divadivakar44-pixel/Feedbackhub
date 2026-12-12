import type { ComponentProps } from 'react';
import { MotionButton } from './motion';

type GradientButtonProps = ComponentProps<typeof MotionButton>;

export function GradientButton({ children, ...props }: GradientButtonProps) {
  return (
    <MotionButton
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      px={6}
      py={3}
      rounded="full"
      fontWeight="semibold"
      color="white"
      bgGradient="linear(to-r, brand.500, accent.500)"
      _hover={{ shadow: 'lg' }}
      _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
      {...props}
    >
      {children}
    </MotionButton>
  );
}
