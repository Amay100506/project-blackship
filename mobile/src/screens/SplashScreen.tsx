import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, StatusBar, Image } from 'react-native';
import { RADIUS, SPACING } from '../theme';
import { useRideStore } from '../store/useRideStore';

const { width } = Dimensions.get('window');

export const SplashScreen = ({ navigation }: any) => {
  const currentUser = useRideStore((s) => s.currentUser);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentUser?.name && currentUser?.phone) {
        navigation.replace('MainTabs');
      } else {
        navigation.replace('Auth');
      }
    }, 1800);
    return () => clearTimeout(timer);
  }, [navigation, currentUser]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#5426C9" />

      {/* Main Brand Logo & Emblem */}
      <View style={styles.centerContent}>
        <View style={styles.logoBadge}>
          <Image
            source={require('../../assets/icon.png')}
            style={styles.logoImage}
            resizeMode="cover"
          />
        </View>
        <Text style={styles.title}>White Ship</Text>
      </View>

      {/* Visual Car & Highway Illusion at Bottom */}
      <View style={styles.bottomGraphic}>
        <View style={styles.headlightsGlow} />
        <View style={styles.carEmblem}>
          <Text style={styles.carEmoji}>🚗</Text>
        </View>
        <Text style={styles.nationwideBadge}>INDIA'S PREMIUM INTRA-CITY RIDE SHARING</Text>
      </View>
    </View>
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
  },
  centerContent: {
    alignItems: 'center',
    marginTop: 120,
  },
  logoBadge: {
    width: 96,
    height: 96,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 18,
    elevation: 10,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: '#FFFFFF',
    marginBottom: 8,
  },
  tagline: {
    fontSize: 16,
    fontWeight: '500',
    color: '#E0D4FC',
    letterSpacing: 0.2,
  },
  bottomGraphic: {
    alignItems: 'center',
    width: '100%',
  },
  headlightsGlow: {
    width: width * 0.7,
    height: 2,
    backgroundColor: '#8255F5',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.8,
    shadowRadius: 12,
  },
  carEmblem: {
    marginTop: 12,
    marginBottom: 16,
  },
  carEmoji: {
    fontSize: 32,
  },
  nationwideBadge: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: '#C7B5F8',
  },
});
