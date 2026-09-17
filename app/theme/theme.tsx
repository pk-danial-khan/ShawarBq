// theme/theme.ts
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Color Palettes ──────────────────────────────────────────────────────────

// Primary Brand Colors from ShawarBQ Official Identity:
// Golden Yellow (#FFB800 / #D97706 for text contrast) + "Order Now" Red (#DC2626) + Charcoal (#111827)
export const lightColors = {
  gold: '#D97706', // Rich appetizing ShawarBQ golden-amber with high contrast on white
  brandYellow: '#FFB800', // Signature ShawarBQ golden yellow from the logo
  black: '#111827',
  pureBlack: '#000000',
  red: '#DC2626', // ShawarBQ "ORDER NOW" signature red
  gray: '#6B7280',
  white: '#FFFFFF',

  // Minimalist Light Palette
  bg: '#F8F9FA',
  cardBg: '#FFFFFF',
  cardBorder: '#EEEEEE',
  text: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#9CA3AF',
  inputBg: '#F3F4F6',
  goldDim: '#B45309',
  redDark: '#B91C1C',
  chipActive: '#FFB800', // Signature golden-yellow active category pill
  chipInactive: '#F3F4F6',
  chipActiveText: '#111827', // Crisp bold charcoal text on golden-yellow
  chipInactiveText: '#4B5563',
} as const;

export const colors = {
  ...lightColors,
  // Dark mode fallback if user explicitly toggles
  bg: '#121214',
  cardBg: '#1C1C1E',
  cardBorder: '#2C2C2E',
  text: '#F9FAFB',
  textSecondary: '#D1D5DB',
  textMuted: '#9CA3AF',
  inputBg: '#252528',
  chipInactive: '#2C2C2E',
  chipInactiveText: '#9CA3AF',
} as const;

export type ColorScheme = {
  gold: string;
  brandYellow?: string;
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
  theme: { colors: lightColors, isDark: false },
  themeMode: 'light',
  setThemeMode: () => {},
});

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

// ─── Provider ────────────────────────────────────────────────────────────────

const STORAGE_KEY = '@shawarbq_theme_mode';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('light');

  // Load persisted preference
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved === 'light' || saved === 'dark') {
        setThemeModeState(saved);
      }
    });
  }, []);

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    AsyncStorage.setItem(STORAGE_KEY, mode);
  };

  const isDark = themeMode === 'dark';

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
