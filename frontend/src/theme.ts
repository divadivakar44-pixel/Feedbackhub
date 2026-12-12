import { extendTheme, type ThemeConfig } from '@chakra-ui/react';

const config: ThemeConfig = {
  initialColorMode: 'light',
  useSystemColorMode: false,
};

const theme = extendTheme({
  config,
  fonts: {
    heading: `'Inter', system-ui, sans-serif`,
    body: `'Inter', system-ui, sans-serif`,
  },
  colors: {
    brand: {
      50: '#f5edff',
      100: '#e4d2ff',
      200: '#cfb0ff',
      300: '#b88aff',
      400: '#a066ff',
      500: '#8b46f0',
      600: '#6f33c9',
      700: '#5427a0',
      800: '#3c1b75',
      900: '#26104a',
    },
    accent: {
      500: '#ec4899',
      600: '#db2777',
    },
  },
  styles: {
    global: {
      body: { bg: 'gray.50', color: 'gray.800' },
    },
  },
});

export default theme;
