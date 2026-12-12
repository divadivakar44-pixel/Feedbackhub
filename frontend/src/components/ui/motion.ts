import { chakra, shouldForwardProp } from '@chakra-ui/react';
import { isValidMotionProp, motion } from 'framer-motion';

const options = {
  shouldForwardProp: (prop: string): boolean => isValidMotionProp(prop) || shouldForwardProp(prop),
};

export const MotionBox = chakra(motion.div, options);
export const MotionButton = chakra(motion.button, options);
export const MotionInput = chakra(motion.input, options);
