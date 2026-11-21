import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, FONTS, SPACING } from '../theme';
import { Button } from '../components/Button';

const STEPS = [
  {
    title: 'Cut Daily Commute Costs by Up to 50%',
    desc: 'Share rides with verified IT professionals, students and daily commuters travelling along your route.',
    icon: '💸',
  },
  {
    title: 'Intelligent Route & Proximity Matching',
    desc: 'Our 5-factor geospatial engine matches journeys with minimal detour and compatible departure times.',
    icon: '🧭',
  },
  {
    title: 'Safety First & Verified Trust Circles',
    desc: 'Verified phone numbers, corporate trust circles, SOS emergency broadcast, and 24/7 journey sharing.',
    icon: '🛡️',
  },
];

export const OnboardingScreen = ({ navigation }: any) => {
  const [index, setIndex] = useState(0);

  const handleNext = () => {
    if (index < STEPS.length - 1) {
      setIndex(index + 1);
    } else {
      navigation.replace('Auth');
    }
  };

  const current = STEPS[index];

  return (
    <View style={styles.container}>
      <View style={styles.slideContent}>
        <Text style={styles.icon}>{current.icon}</Text>
        <Text style={styles.title}>{current.title}</Text>
        <Text style={styles.desc}>{current.desc}</Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {STEPS.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                { backgroundColor: i === index ? COLORS.primary : COLORS.cardBorder },
              ]}
            />
          ))}
        </View>
        <Button
          title={index === STEPS.length - 1 ? 'Get Started' : 'Next'}
          onPress={handleNext}
          size="lg"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: SPACING.xl,
    justifyContent: 'space-between',
  },
  slideContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    fontSize: 72,
    marginBottom: SPACING.xl,
  },
  title: {
    ...FONTS.heading,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  desc: {
    ...FONTS.regular,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: SPACING.md,
  },
  footer: {
    paddingBottom: SPACING.lg,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
