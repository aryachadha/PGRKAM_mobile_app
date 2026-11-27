import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { LIGHT_COLORS, DARK_COLORS } from './colors';
import { TYPOGRAPHY, FONT_FAMILIES } from './typography';
import { SPACING, RADII, createShadows } from './spacing';
import { useThemeStore } from '../store/themeStore';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const themePreference = useThemeStore((state) => state.themePreference);

  const resolvedMode =
    themePreference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : themePreference;

  const theme = useMemo(() => {
    const colors = resolvedMode === 'dark' ? DARK_COLORS : LIGHT_COLORS;
    return {
      colors,
      typography: TYPOGRAPHY,
      fonts: FONT_FAMILIES,
      spacing: SPACING,
      radii: RADII,
      shadows: createShadows(colors.shadowColor),
      isDark: resolvedMode === 'dark',
    };
  }, [resolvedMode]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    // Safe fallback for isolated tests if ThemeProvider is omitted
    const colors = LIGHT_COLORS;
    return {
      colors,
      typography: TYPOGRAPHY,
      fonts: FONT_FAMILIES,
      spacing: SPACING,
      radii: RADII,
      shadows: createShadows(colors.shadowColor),
      isDark: false,
    };
  }
  return context;
}
