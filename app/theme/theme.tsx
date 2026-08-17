// theme/theme.ts
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Color Palettes ──────────────────────────────────────────────────────────

export const colors = {
  gold: '#FFC000',
  black: '#0D0D0D',
  pureBlack: '#000000',
  red: '#C00000',
  gray: '#7F7F7F',
  white: '#FFFFFF',

  // Extended dark palette
  bg: '#0D0D0D',
  cardBg: '#1A1A1A',
  cardBorder: '#2A2A2A',
  text: '#FFFFFF',
  textSecondary: '#E0E0E0',
  textMuted: '#9E9E9E',
  inputBg: '#222222',
  goldDim: '#B38900',
  redDark: '#8B0000',
  chipActive: '#FFC000',
  chipInactive: '#2A2A2A',
  chipActiveText: '#000000',
  chipInactiveText: '#9E9E9E',
} as const;

export const lightColors = {
  gold: '#D97706', // Slightly deeper gold/amber for high contrast on light bg
  black: '#F8F9FA',
  pureBlack: '#000000',
  red: '#C00000',
  gray: '#6B7280',
  white: '#FFFFFF',

  // Extended light palette
  bg: '#F8F9FA',
  cardBg: '#FFFFFF',
  cardBorder: '#E5E7EB',
  text: '#111827',
  textSecondary: '#374151',
  textMuted: '#6B7280',
  inputBg: '#F3F4F6',
  goldDim: '#B45309',
  redDark: '#990000',
  chipActive: '#FFC000',
  chipInactive: '#E5E7EB',
  chipActiveText: '#000000',
  chipInactiveText: '#4B5563',
} as const;

export type ColorScheme = {
  gold: string;
  black: string;
  pureBlack: string;
  red: string;
  gray: string;
  white: string;
  bg: string;
  cardBg: string;
  cardBorder: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  inputBg: string;
  goldDim: string;
  redDark: string;
  chipActive: string;
  chipInactive: string;
  chipActiveText: string;
  chipInactiveText: string;
};

// ─── Theme Types ─────────────────────────────────────────────────────────────

export type ThemeMode = 'light' | 'dark' | 'system';

export interface Theme {
  colors: ColorScheme;
  isDark: boolean;
}

// ─── Context ─────────────────────────────────────────────────────────────────

interface ThemeContextValue {
  theme: Theme;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: { colors, isDark: true },
  themeMode: 'system',
  setThemeMode: () => {},
});

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

// ─── Provider ────────────────────────────────────────────────────────────────

const STORAGE_KEY = '@shawarbq_theme_mode';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');

  // Load persisted preference
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        setThemeModeState(saved);
      }
    });
  }, []);

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    AsyncStorage.setItem(STORAGE_KEY, mode);
  };

  const isDark =
    themeMode === 'dark' ||
    (themeMode === 'system' && systemScheme === 'dark') ||
    (themeMode === 'system' && systemScheme == null); // default dark

  const theme: Theme = {
    colors: isDark ? colors : lightColors,
    isDark,
  };

  return (
    <ThemeContext.Provider value={{ theme, themeMode, setThemeMode }}>
      {children}
    </ThemeContext.Provider>
  );
}
