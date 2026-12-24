import { useMemo, useEffect } from 'react';
import type { ThemeProviderProps as MuiThemeProviderProps } from '@mui/material/styles';

import CssBaseline from '@mui/material/CssBaseline';
import { useColorScheme, ThemeProvider as ThemeVarsProvider } from '@mui/material/styles';

import { usePathname } from 'src/routes/hooks';
import {
  useAppDarkMode,
  isDashboardRoute,
  syncDocumentColorScheme,
} from 'src/utils/app-theme-mode';

import { createTheme } from './create-theme';

import type {} from './extend-theme-types';
import type { ThemeOptions } from './types';

// ----------------------------------------------------------------------

function ColorSchemeSync() {
  const pathname = usePathname();
  const { darkMode } = useAppDarkMode();
  const { setMode } = useColorScheme();

  useEffect(() => {
    const effectiveDark = darkMode && isDashboardRoute(pathname);
    setMode(effectiveDark ? 'dark' : 'light');
    syncDocumentColorScheme(darkMode, pathname);
  }, [darkMode, pathname, setMode]);

  return null;
}

export type ThemeProviderProps = Partial<MuiThemeProviderProps> & {
  themeOverrides?: ThemeOptions;
};

export function ThemeProvider({ themeOverrides, children, ...other }: ThemeProviderProps) {
  const theme = useMemo(
    () =>
      createTheme({
        themeOverrides,
      }),
    [themeOverrides]
  );

  return (
    <ThemeVarsProvider
      disableTransitionOnChange
      defaultMode="light"
      theme={theme}
      {...other}
    >
      <ColorSchemeSync />
      <CssBaseline />
      {children}
    </ThemeVarsProvider>
  );
}
