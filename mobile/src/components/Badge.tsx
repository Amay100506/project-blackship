import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../theme';

interface BadgeProps {
  label: string;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'primary',
  style,
  textStyle,
  icon,
}) => {
  const getColors = () => {
    switch (variant) {
      case 'success':
        return { bg: COLORS.successLight, text: COLORS.success, border: 'rgba(16, 185, 129, 0.3)' };
      case 'warning':
        return { bg: COLORS.warningLight, text: COLORS.warning, border: 'rgba(245, 158, 11, 0.3)' };
      case 'danger':
        return { bg: COLORS.dangerLight, text: COLORS.danger, border: 'rgba(239, 68, 68, 0.3)' };
      case 'neutral':
        return { bg: COLORS.surfaceLight, text: COLORS.textSecondary, border: COLORS.cardBorder };
      default:
        return { bg: 'rgba(37, 99, 235, 0.15)', text: COLORS.primaryLight, border: 'rgba(37, 99, 235, 0.3)' };
    }
  };

  const { bg, text, border } = getColors();

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: border }, style]}>
      {icon}
      <Text style={[styles.text, { color: text }, icon ? { marginLeft: 4 } : {}, textStyle]}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
