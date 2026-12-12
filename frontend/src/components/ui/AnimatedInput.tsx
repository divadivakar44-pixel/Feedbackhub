import { forwardRef, type ComponentProps } from 'react';
import { FormControl, FormErrorMessage, FormLabel } from '@chakra-ui/react';
import { MotionInput } from './motion';

type AnimatedInputProps = ComponentProps<typeof MotionInput> & { label?: string; error?: string };

export const AnimatedInput = forwardRef<HTMLInputElement, AnimatedInputProps>(
  ({ label, error, ...props }, ref) => (
    <FormControl isInvalid={Boolean(error)}>
      {label && <FormLabel fontSize="sm">{label}</FormLabel>}
      <MotionInput
        ref={ref}
        whileFocus={{ scale: 1.01 }}
        w="full"
        px={4}
        py={3}
        rounded="xl"
        border="2px solid"
        borderColor={error ? 'red.500' : 'gray.200'}
        outline="none"
        bg="white"
        _focus={{ borderColor: 'brand.500' }}
        {...props}
      />
      {error && <FormErrorMessage>{error}</FormErrorMessage>}
    </FormControl>
  ),
);
AnimatedInput.displayName = 'AnimatedInput';
