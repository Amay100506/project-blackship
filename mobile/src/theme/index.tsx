import React, { createContext, useContext, useState } from 'react';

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

// Canonical "My White Ship" Purple and White Design System
export const LIGHT_THEME: ThemeColors = {
  background: '#F5F1FF', // Lavender Background
  surface: '#FFFFFF', // White
  surfaceLight: '#F0EBFF', // Light lavender card/pill surface
  surfaceElevated: '#FFFFFF',
  cardBorder: '#EAE5F3', // Border
  border: '#EAE5F3',
  primary: '#5426C9', // Primary Purple
  primaryLight: '#8255F5', // Accent Purple
  accent: '#8255F5', // Accent Purple
  success: '#26B887', // Success Green
  successLight: 'rgba(38, 184, 135, 0.12)',
  warning: '#F59E0B',
  warningLight: 'rgba(245, 158, 11, 0.12)',
  danger: '#E85D75', // Alert Coral
  dangerLight: 'rgba(232, 93, 117, 0.12)',
  textPrimary: '#211936', // Dark Text
  text: '#211936',
  textSecondary: '#77718A', // Secondary Text
  textMuted: '#9E98B0',
  white: '#FFFFFF',
  overlay: 'rgba(33, 25, 54, 0.6)',
  mapRoad: '#E2DCF0',
  mapWater: '#D5CCF5',
  mapLand: '#F5F1FF',
};

// Sleek Dark Variant for Night Commuting
export const DARK_THEME: ThemeColors = {
  background: '#120A24',
  surface: '#1D1438',
  surfaceLight: '#2A1F4E',
  surfaceElevated: '#231842',
  cardBorder: '#35285D',
  border: '#35285D',
  primary: '#8255F5',
  primaryLight: '#A785FA',
  accent: '#A785FA',
  success: '#26B887',
  successLight: 'rgba(38, 184, 135, 0.18)',
  warning: '#F59E0B',
  warningLight: 'rgba(245, 158, 11, 0.18)',
  danger: '#E85D75',
  dangerLight: 'rgba(232, 93, 117, 0.18)',
  textPrimary: '#FDFBFF',
  text: '#FDFBFF',
  textSecondary: '#B2ABCE',
  textMuted: '#7F789E',
  white: '#FFFFFF',
  overlay: 'rgba(18, 10, 36, 0.8)',
  mapRoad: '#2A1F4E',
  mapWater: '#160E30',
  mapLand: '#1D1438',
};

// Default export is the canonical Lavender & Purple Light Theme
export const COLORS = LIGHT_THEME;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const RADIUS = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  xxl: 32,
  full: 9999,
};

export const FONTS = {
  regular: { fontWeight: '400' as const },
  medium: { fontWeight: '500' as const },
  semiBold: { fontWeight: '600' as const },
  bold: { fontWeight: '700' as const },
  extraBold: { fontWeight: '800' as const },
  display: { fontSize: 28, fontWeight: '800' as const, letterSpacing: -0.5 },
  heading: { fontSize: 20, fontWeight: '700' as const },
  subheading: { fontSize: 14, fontWeight: '500' as const },
  h1: { fontSize: 22, fontWeight: '700' as const, letterSpacing: -0.3 },
  h2: { fontSize: 18, fontWeight: '700' as const },
  h3: { fontSize: 16, fontWeight: '600' as const },
  body: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  bodyMedium: { fontSize: 14, fontWeight: '500' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '400' as const, lineHeight: 16 },
  captionMedium: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
  tiny: { fontSize: 10, fontWeight: '600' as const },
};

export const SHADOWS = {
  sm: {
    shadowColor: '#5426C9',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#5426C9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  lg: {
    shadowColor: '#5426C9',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 8,
  },
};

interface ThemeContextType {
  colors: ThemeColors;
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  colors: LIGHT_THEME,
  isDark: false,
  toggleTheme: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDark, setIsDark] = useState(false);

  const toggleTheme = () => {
    setIsDark((prev) => !prev);
  };

  const colors = isDark ? DARK_THEME : LIGHT_THEME;

  return (
    <ThemeContext.Provider value={{ colors, isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
