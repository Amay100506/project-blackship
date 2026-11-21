export const COLORS = {
  background: "#0A1628",
  surface: "#111F36",
  surfaceLight: "#1E293B",
  cardBorder: "#27354E",
  primary: "#2563EB",
  primaryLight: "#3B82F6",
  accent: "#06B6D4",
  success: "#10B981",
  successLight: "rgba(16, 185, 129, 0.15)",
  warning: "#F59E0B",
  warningLight: "rgba(245, 158, 11, 0.15)",
  danger: "#EF4444",
  dangerLight: "rgba(239, 68, 68, 0.15)",
  textPrimary: "#F8FAFC",
  textSecondary: "#94A3B8",
  textMuted: "#64748B",
  white: "#FFFFFF",
  overlay: "rgba(10, 22, 40, 0.75)",
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const FONTS = {
  regular: { fontSize: 14, color: COLORS.textPrimary },
  medium: { fontSize: 14, fontWeight: "500" as const, color: COLORS.textPrimary },
  semiBold: { fontSize: 16, fontWeight: "600" as const, color: COLORS.textPrimary },
  bold: { fontSize: 18, fontWeight: "700" as const, color: COLORS.textPrimary },
  heading: { fontSize: 24, fontWeight: "700" as const, color: COLORS.textPrimary },
  subheading: { fontSize: 13, color: COLORS.textSecondary },
  caption: { fontSize: 11, color: COLORS.textMuted },
};
