import React, { createContext, useContext, useState, useEffect } from 'react';

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceLight: string;
  surfaceElevated: string;
  cardBorder: string;
  border: string;
  primary: string;
  primaryLight: string;
  accent: string;
  success: string;
  successLight: string;
  warning: string;
  warningLight: string;
  danger: string;
  dangerLight: string;
  textPrimary: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  white: string;
  overlay: string;
  mapRoad: string;
  mapWater: string;
  mapLand: string;
}

export const DARK_THEME: ThemeColors = {
  background: "#080D18",
  surface: "#0F172A",
  surfaceLight: "#1E293B",
  surfaceElevated: "#17233D",
  cardBorder: "#1E293D",
  border: "#1E293D",
  primary: "#3B82F6",
  primaryLight: "#60A5FA",
  accent: "#06B6D4",
  success: "#10B981",
  successLight: "rgba(16, 185, 129, 0.15)",
  warning: "#F59E0B",
  warningLight: "rgba(245, 158, 11, 0.15)",
  danger: "#EF4444",
  dangerLight: "rgba(239, 68, 68, 0.15)",
  textPrimary: "#F8FAFC",
  text: "#F8FAFC",
  textSecondary: "#94A3B8",
  textMuted: "#64748B",
  white: "#FFFFFF",
  overlay: "rgba(8, 13, 24, 0.8)",
  mapRoad: "#1E293B",
  mapWater: "#0E2439",
  mapLand: "#0B1322",
};

export const LIGHT_THEME: ThemeColors = {
  background: "#F8FAFC",
  surface: "#FFFFFF",
  surfaceLight: "#F1F5F9",
  surfaceElevated: "#FFFFFF",
  cardBorder: "#E2E8F0",
  border: "#E2E8F0",
  primary: "#2563EB",
  primaryLight: "#3B82F6",
  accent: "#0284C7",
  success: "#059669",
  successLight: "rgba(5, 150, 105, 0.12)",
  warning: "#D97706",
  warningLight: "rgba(217, 119, 6, 0.12)",
  danger: "#DC2626",
  dangerLight: "rgba(220, 38, 38, 0.12)",
  textPrimary: "#0F172A",
  text: "#0F172A",
  textSecondary: "#475569",
  textMuted: "#94A3B8",
  white: "#FFFFFF",
  overlay: "rgba(15, 23, 42, 0.6)",
  mapRoad: "#CBD5E1",
  mapWater: "#BAE6FD",
  mapLand: "#F1F5F9",
};

// Default export for backwards-compatibility
export const COLORS = DARK_THEME;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const RADIUS = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 9999,
};

export const FONTS = {
  regular: { fontSize: 14, letterSpacing: 0.1 },
  medium: { fontSize: 14, fontWeight: "500" as const, letterSpacing: 0.1 },
  semiBold: { fontSize: 15, fontWeight: "600" as const, letterSpacing: 0.2 },
  bold: { fontSize: 18, fontWeight: "700" as const, letterSpacing: -0.2 },
  heading: { fontSize: 24, fontWeight: "800" as const, letterSpacing: -0.5 },
  subheading: { fontSize: 13, letterSpacing: 0.2 },
  caption: { fontSize: 11, fontWeight: "600" as const, letterSpacing: 0.5 },
};

export const SHADOWS = {
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 8,
  },
};

interface ThemeContextType {
  isDark: boolean;
  colors: ThemeColors;
  toggleTheme: () => void;
  setThemeMode: (mode: 'dark' | 'light') => void;
}

const ThemeContext = createContext<ThemeContextType>({
  isDark: true,
  colors: DARK_THEME,
  toggleTheme: () => {},
  setThemeMode: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDark, setIsDark] = useState(true);

  const toggleTheme = () => setIsDark((prev) => !prev);
  const setThemeMode = (mode: 'dark' | 'light') => setIsDark(mode === 'dark');

  const colors = isDark ? DARK_THEME : LIGHT_THEME;

  return (
    <ThemeContext.Provider value={{ isDark, colors, toggleTheme, setThemeMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
