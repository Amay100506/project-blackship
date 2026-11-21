import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, StatusBar, Image } from 'react-native';
import { useTheme, RADIUS, SPACING } from '../theme';
import { Button } from '../components/Button';

const { width } = Dimensions.get('window');

const ONBOARDING_SLIDES = [
  {
    title: 'Travel Together, Pay Less',
    desc: 'Find verified people on your route, share the ride and save up to 50% on every daily commute.',
    emoji: '👥',
    carEmoji: '🚗',
  },
  {
    title: 'Smart Route & Detour Match',
    desc: 'Intelligent geospatial engine matches you with minimum detour and accurate real-time pickup times.',
    emoji: '📍',
    carEmoji: '🚙',
  },
  {
    title: 'Verified & Safe Commuting',
    desc: 'Corporate email validation, 4-digit ride PIN, live trip sharing, and 1-tap 112 emergency assistance.',
    emoji: '🛡️',
    carEmoji: '🛺',
  },
];

export const OnboardingScreen = ({ navigation }: any) => {
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);

  const handleNext = () => {
    if (index < ONBOARDING_SLIDES.length - 1) {
      setIndex(index + 1);
    } else {
      navigation.replace('MainTabs');
    }
  };

  const handleSkip = () => {
    navigation.replace('MainTabs');
  };

  const current = ONBOARDING_SLIDES[index];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      {/* Top Header with Skip */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Image source={require('../../assets/icon.png')} style={styles.brandLogoImg} />
          <Text style={[styles.brandName, { color: colors.primary }]}>My White Ship</Text>
        </View>
        <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
          <Text style={[styles.skipText, { color: colors.textSecondary }]}>Skip</Text>
        </TouchableOpacity>
      </View>

      {/* Central Illustration Area */}
      <View style={styles.illustrationCard}>
        <View style={[styles.illustrationCircle, { backgroundColor: '#F0EBFF', borderColor: '#EAE5F3' }]}>
          <View style={styles.pinBubble}>
            <Text style={styles.pinEmoji}>{current.emoji}</Text>
          </View>
          <Text style={styles.largeCarEmoji}>{current.carEmoji}</Text>
          <View style={styles.commutersRow}>
            <Text style={styles.commuterEmoji}>🧑‍💼</Text>
            <Text style={styles.commuterEmoji}>👩‍💼</Text>
          </View>
        </View>
      </View>

      {/* Content Section */}
      <View style={styles.contentSection}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{current.title}</Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>{current.desc}</Text>

        {/* Carousel Dots */}
        <View style={styles.dotsContainer}>
          {ONBOARDING_SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor: i === index ? colors.primary : colors.cardBorder,
                  width: i === index ? 24 : 8,
                },
              ]}
            />
          ))}
        </View>

        {/* Action Button */}
        <Button
          title={index === ONBOARDING_SLIDES.length - 1 ? 'Get Started' : 'Next'}
          onPress={handleNext}
          variant="primary"
          size="lg"
          style={styles.actionBtn}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: 48,
    paddingBottom: 36,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandLogoImg: {
    width: 28,
    height: 28,
    borderRadius: 8,
    marginRight: 8,
  },
  brandName: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  skipButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  illustrationCard: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  illustrationCircle: {
    width: width * 0.75,
    height: width * 0.75,
    borderRadius: (width * 0.75) / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  pinBubble: {
    position: 'absolute',
    top: 24,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    shadowColor: '#5426C9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  pinEmoji: {
    fontSize: 20,
  },
  largeCarEmoji: {
    fontSize: 72,
    marginTop: 10,
  },
  commutersRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  commuterEmoji: {
    fontSize: 28,
  },
  contentSection: {
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.4,
    marginBottom: 10,
  },
  desc: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 28,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  actionBtn: {
    width: '100%',
  },
});
