import type { ComponentProps } from 'react';
import { MotionBox } from './motion';

type GlassCardProps = ComponentProps<typeof MotionBox>;

export function GlassCard({ children, ...props }: GlassCardProps) {
  return (
    <MotionBox
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02, y: -5 }}
      p={6}
      rounded="2xl"
      bg="whiteAlpha.700"
      backdropFilter="blur(16px)"
      border="1px solid"
      borderColor="whiteAlpha.800"
      shadow="xl"
      {...props}
    >
      {children}
    </MotionBox>
  );
}
