import { Children, type ReactNode } from 'react';
import { MotionBox } from './motion';

export function AnimatedList({ children }: { children: ReactNode }) {
  return (
    <MotionBox initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.1 } } }}>
      {Children.toArray(children).map((child, i) => (
        <MotionBox key={i} variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
          {child}
        </MotionBox>
      ))}
    </MotionBox>
  );
}
