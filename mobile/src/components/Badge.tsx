import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle, StyleProp } from 'react-native';
import { useTheme, RADIUS } from '../theme';

interface BadgeProps {
  label: string;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'primary',
  style,
  textStyle,
  icon,
}) => {
  const { colors } = useTheme();

  const getColors = () => {
    switch (variant) {
      case 'success':
        return { bg: colors.successLight, text: colors.success, border: 'rgba(16, 185, 129, 0.35)' };
      case 'warning':
        return { bg: colors.warningLight, text: colors.warning, border: 'rgba(245, 158, 11, 0.35)' };
      case 'danger':
        return { bg: colors.dangerLight, text: colors.danger, border: 'rgba(239, 68, 68, 0.35)' };
      case 'neutral':
        return { bg: colors.surfaceLight, text: colors.textSecondary, border: colors.cardBorder };
      case 'accent':
        return { bg: 'rgba(6, 182, 212, 0.15)', text: colors.accent, border: 'rgba(6, 182, 212, 0.35)' };
      default:
        return { bg: 'rgba(59, 130, 246, 0.15)', text: colors.primaryLight, border: 'rgba(59, 130, 246, 0.35)' };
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
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
});
