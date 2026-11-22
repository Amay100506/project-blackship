import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  StatusBar,
  Image,
  Animated,
  Easing,
} from 'react-native';
import { RADIUS, SPACING } from '../theme';
import { useRideStore } from '../store/useRideStore';

const { width } = Dimensions.get('window');

export const SplashScreen = ({ navigation }: any) => {
  const currentUser = useRideStore((s) => s.currentUser);

  // Animation drivers
  const logoScale = useRef(new Animated.Value(0.6)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoGlow = useRef(new Animated.Value(0.85)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateY = useRef(new Animated.Value(24)).current;
  const carTranslateX = useRef(new Animated.Value(- width * 0.4)).current;
  const bottomOpacity = useRef(new Animated.Value(0)).current;
  const screenFade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // 1. Entrance Staggered Choreography
    Animated.parallel([
      // Logo bounce in
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 50,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      // Title slide up
      Animated.timing(titleTranslateY, {
        toValue: 0,
        duration: 650,
        delay: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(titleOpacity, {
        toValue: 1,
        duration: 600,
        delay: 200,
        useNativeDriver: true,
      }),
      // Car glide along highway
      Animated.spring(carTranslateX, {
        toValue: 0,
        friction: 7,
        tension: 40,
        delay: 350,
        useNativeDriver: true,
      }),
      // Bottom nationwide badge fade in
      Animated.timing(bottomOpacity, {
        toValue: 1,
        duration: 700,
        delay: 450,
        useNativeDriver: true,
      }),
    ]).start();

    // 2. Continuous breathing pulse on logo glow
    Animated.loop(
      Animated.sequence([
        Animated.timing(logoGlow, {
          toValue: 1.15,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(logoGlow, {
          toValue: 0.9,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // 3. Smooth exit transition
    const timer = setTimeout(() => {
      Animated.timing(screenFade, {
        toValue: 0,
        duration: 350,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        if (currentUser?.name && currentUser?.phone) {
          navigation.replace('MainTabs');
        } else {
          navigation.replace('Auth');
        }
      });
    }, 2200);

    return () => clearTimeout(timer);
  }, [navigation, currentUser]);

  return (
    <Animated.View style={[styles.container, { opacity: screenFade }]}>
      <StatusBar barStyle="light-content" backgroundColor="#5426C9" />

      {/* Decorative ambient blurred glow rings */}
      <View style={styles.ambientCircleTop} />
      <View style={styles.ambientCircleBottom} />

      {/* Main Brand Logo & Emblem */}
      <View style={styles.centerContent}>
        {/* Pulsing glow aura */}
        <Animated.View
          style={[
            styles.glowRing,
            {
              transform: [{ scale: logoGlow }],
            },
          ]}
        />

        <Animated.View
          style={[
            styles.logoBadge,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <Image
            source={require('../../assets/icon.png')}
            style={styles.logoImage}
            resizeMode="cover"
          />
        </Animated.View>

        <Animated.View
          style={{
            opacity: titleOpacity,
            transform: [{ translateY: titleTranslateY }],
            alignItems: 'center',
          }}
        >
          <Text style={styles.title}>White Ship</Text>
          <Text style={styles.tagline}>Smart Intra-City Ride Sharing</Text>
        </Animated.View>
      </View>

      {/* Visual Car & Highway Illusion at Bottom */}
      <Animated.View style={[styles.bottomGraphic, { opacity: bottomOpacity }]}>
        <View style={styles.highwayTrack}>
          <View style={styles.highwayDashes} />
        </View>

        <Animated.View
          style={[
            styles.carEmblemWrapper,
            {
              transform: [{ translateX: carTranslateX }],
            },
          ]}
        >
          <View style={styles.headlightsGlow} />
          <View style={styles.carEmblem}>
            <Text style={styles.carEmoji}>🚗</Text>
          </View>
        </Animated.View>

        <View style={styles.badgePill}>
          <Text style={styles.nationwideBadge}>INDIA'S COMMUTER TRUST SHIELD • 24/7 LIVE GPS</Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#5426C9',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 60,
    paddingHorizontal: SPACING.xl,
    overflow: 'hidden',
  },
  ambientCircleTop: {
    position: 'absolute',
    top: -80,
    right: -80,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(130, 85, 245, 0.22)',
  },
  ambientCircleBottom: {
    position: 'absolute',
    bottom: -60,
    left: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(38, 184, 135, 0.15)',
  },
  centerContent: {
    alignItems: 'center',
    marginTop: 120,
    position: 'relative',
  },
  glowRing: {
    position: 'absolute',
    top: -16,
    width: 148,
    height: 148,
    borderRadius: 74,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  logoBadge: {
    width: 116,
    height: 116,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 16,
    marginBottom: 24,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.6,
  },
  tagline: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E0D4FC',
    marginTop: 6,
    letterSpacing: 0.2,
  },
  bottomGraphic: {
    alignItems: 'center',
    width: '100%',
    position: 'relative',
    marginBottom: 10,
  },
  highwayTrack: {
    width: '100%',
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginBottom: 16,
    position: 'relative',
    justifyContent: 'center',
  },
  highwayDashes: {
    width: '100%',
    height: 2,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  carEmblemWrapper: {
    position: 'relative',
    marginBottom: 18,
    alignItems: 'center',
  },
  headlightsGlow: {
    position: 'absolute',
    right: -24,
    top: 14,
    width: 48,
    height: 20,
    backgroundColor: 'rgba(255, 230, 0, 0.35)',
    borderRadius: 10,
    transform: [{ rotate: '15deg' }],
  },
  carEmblem: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  carEmoji: {
    fontSize: 26,
  },
  badgePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  nationwideBadge: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
});
