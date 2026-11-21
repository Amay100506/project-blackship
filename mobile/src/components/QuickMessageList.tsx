import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { COLORS, SPACING, RADIUS } from '../theme';

interface QuickMessageListProps {
  onSelect: (msg: string) => void;
}

const QUICK_MESSAGES = [
  "I'm arriving.",
  "Please wait 2 minutes.",
  "I'm at the pickup point.",
  "Where are you?",
  "Boarded cab / auto.",
  "At destination gate.",
];

export const QuickMessageList: React.FC<QuickMessageListProps> = ({ onSelect }) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {QUICK_MESSAGES.map((msg, index) => (
        <TouchableOpacity
          key={index}
          activeOpacity={0.7}
          onPress={() => onSelect(msg)}
          style={styles.chip}
        >
          <Text style={styles.chipText}>{msg}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    gap: 8,
  },
  chip: {
    backgroundColor: COLORS.surfaceLight,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  chipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
});
