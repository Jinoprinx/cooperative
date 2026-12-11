import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';
import { useColorScheme as useNativeWindColorScheme, vars } from 'nativewind';
import { useTenant } from './TenantContext';
import { storage } from '../lib/storage';

interface ThemeContextType {
  colorScheme: 'light' | 'dark';
  setColorScheme: (scheme: 'light' | 'dark') => void;
  toggleColorScheme: () => void;
  primaryColor: string;
  themeVars: any;
}

function hexToRgb(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r} ${g} ${b}`;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const DEFAULT_PRIMARY = '#F59E0B';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { setColorScheme: setNativeWindScheme } = useNativeWindColorScheme();
  const { tenantDetails } = useTenant();
  const [resolvedScheme, setResolvedScheme] = useState<'light' | 'dark'>('dark');
  const [primaryColor, setPrimaryColor] = useState(DEFAULT_PRIMARY);

  useEffect(() => {
    let mounted = true;
    const initTheme = async () => {
      const saved = await storage.getTheme();
      const initial: 'light' | 'dark' = saved === 'light' ? 'light' : 'dark';
      if (!mounted) return;
      setResolvedScheme(initial);
      setNativeWindScheme(initial);
    };
    initTheme();
    return () => {
      mounted = false;
    };
  }, [setNativeWindScheme]);

  useEffect(() => {
    if (tenantDetails?.branding?.primaryColor) {
      setPrimaryColor(tenantDetails.branding.primaryColor);
    } else {
      setPrimaryColor(DEFAULT_PRIMARY);
    }
  }, [tenantDetails]);

  const setColorScheme = useCallback(
    (scheme: 'light' | 'dark') => {
      setResolvedScheme(scheme);
      setNativeWindScheme(scheme);
      void storage.setTheme(scheme);
    },
    [setNativeWindScheme]
  );

  const toggleColorScheme = useCallback(() => {
    const next: 'light' | 'dark' = resolvedScheme === 'dark' ? 'light' : 'dark';
    setColorScheme(next);
  }, [resolvedScheme, setColorScheme]);

  const themeVars = useMemo(() => {
    return vars({
      '--primary': hexToRgb(primaryColor),
    });
  }, [primaryColor]);

  return (
    <ThemeContext.Provider
      value={{
        colorScheme: resolvedScheme,
        setColorScheme,
        toggleColorScheme,
        primaryColor,
        themeVars,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}
