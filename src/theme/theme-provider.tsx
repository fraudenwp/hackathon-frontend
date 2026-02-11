'use client';

import { ThemeOptions, createTheme, ThemeProvider } from '@mui/material/styles';
import { ReactNode } from 'react';

export const themeOptions: ThemeOptions = {
  palette: {
    mode: 'light',
    background: {
      default: '#f5f5f7',
      paper: '#ffffff',
    },
    primary: {
      main: '#0071e3',
      light: '#2997ff',
      dark: '#0058b0',
    },
    secondary: {
      main: '#6e6e73',
      light: '#8e8e93',
      dark: '#48484a',
    },
    text: {
      primary: '#1d1d1f',
      secondary: '#6e6e73',
    },
    divider: '#d2d2d7',
    action: {
      hover: 'rgba(0, 0, 0, 0.04)',
      selected: 'rgba(0, 113, 227, 0.08)',
    },
    error: {
      main: '#ff3b30',
    },
    success: {
      main: '#34c759',
    },
    warning: {
      main: '#ff9500',
    },
  },
  typography: {
    fontFamily: 'var(--font-jost)',
    fontSize: 15,
    allVariants: {
      color: '#1d1d1f',
    },
  },
  shape: {
    borderRadius: 0,
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 500,
          boxShadow: 'none',
          '&:hover': {
            boxShadow: 'none',
          },
        },
      },
    },
  },
};

const theme = createTheme(themeOptions);

interface CustomThemeProviderProps {
  children: ReactNode;
}

export default function CustomThemeProvider({ children }: CustomThemeProviderProps) {
  return (
    <ThemeProvider theme={theme}>
      {children}
    </ThemeProvider>
  );
}