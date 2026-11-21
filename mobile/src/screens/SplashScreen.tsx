import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, FONTS, SPACING } from '../theme';

export const SplashScreen = ({ navigation }: any) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace('MainTabs');
    }, 1500);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <View style={styles.logoBadge}>
        <Text style={styles.logoSymbol}>⚓</Text>
      </View>
      <Text style={styles.title}>BLACK SHIP</Text>
      <Text style={styles.tagline}>Your route. Your people. Your shared ride.</Text>
      <View style={styles.footer}>
        <Text style={styles.badgeText}>PUNE PILOT CORRIDOR • HINJEWADI</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  logoBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 8,
  },
  logoSymbol: {
    fontSize: 38,
    color: COLORS.white,
  },
  title: {
    ...FONTS.heading,
    fontSize: 28,
    letterSpacing: 2,
    color: COLORS.white,
  },
  tagline: {
    ...FONTS.subheading,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    bottom: 40,
  },
  badgeText: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    letterSpacing: 1,
  },
});
