import React, { createContext, useContext, useMemo, useState, useEffect, useCallback } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dark, light, spacing, radius, typography, shadows } from './tokens';

const THEME_STORAGE_KEY = '@agrismart_theme_preference';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [preference, setPreference] = useState('system'); // 'system' | 'light' | 'dark'

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY).then((val) => {
      if (val === 'light' || val === 'dark' || val === 'system') {
        setPreference(val);
      }
    }).catch(() => {});
  }, []);

  const setTheme = useCallback(async (mode) => {
    setPreference(mode);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {}
  }, []);

  const resolvedScheme = preference === 'system' ? systemScheme : preference;
  const isDark = resolvedScheme === 'dark';

  const value = useMemo(() => ({
    colors: isDark ? dark : light,
    spacing,
    radius,
    typography,
    shadows,
    isDark,
    themePreference: preference,
    setTheme,
  }), [isDark, preference, setTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('ThemeProvider missing');
  return ctx;
}
