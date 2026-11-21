import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { InteractiveMap } from '../components/InteractiveMap';
import { JourneyCard, JourneyCardData } from '../components/JourneyCard';
import { Badge } from '../components/Badge';

const RADAR_JOURNEYS: JourneyCardData[] = [
  {
    id: 'radar_1',
    userName: 'Pooja Kulkarni',
    userRating: 4.88,
    userVerified: true,
    userOrg: 'TCS Hinjewadi',
    vehicleCategory: 'auto',
    seatsOpen: 1,
    departureTimeText: 'Leaves in 8 mins',
    pickupAddress: 'Wakad Bridge / Datta Mandir',
    destinationAddress: 'Hinjewadi Phase 1 (Infosys Circle)',
    distanceKm: 7.2,
    durationMin: 17,
    detourMin: 1.5,
    matchScore: 94,
    sharedFareInr: 60,
    soloFareInr: 120,
  },
  {
    id: 'radar_2',
    userName: 'Amit Joshi',
    userRating: 4.90,
    userVerified: true,
    userOrg: 'Wipro Hinjewadi',
    vehicleCategory: 'cab',
    seatsOpen: 2,
    departureTimeText: 'Leaves in 15 mins',
    pickupAddress: 'Wakad Chowk Bus Stand',
    destinationAddress: 'Hinjewadi Phase 2 (Wipro)',
    distanceKm: 7.8,
    durationMin: 20,
    detourMin: 3.0,
    matchScore: 90,
    sharedFareInr: 110,
    soloFareInr: 220,
  },
  {
    id: 'radar_3',
    userName: 'Sneha Patil',
    userRating: 5.0,
    userVerified: true,
    userOrg: 'Tech Mahindra',
    vehicleCategory: 'car',
    seatsOpen: 3,
    departureTimeText: 'Leaves in 22 mins',
    pickupAddress: 'Baner High Street',
    destinationAddress: 'Hinjewadi Phase 3 (Megapolis)',
    distanceKm: 11.2,
    durationMin: 24,
    detourMin: 4.0,
    matchScore: 85,
    sharedFareInr: 85,
    soloFareInr: 200,
  },
];

const TIME_FILTERS = ['All', 'Leaving Now (10m)', 'Within 20m', 'Within 30m'];
const VEHICLE_FILTERS = ['All', '🚕 Cab', '🛺 Auto', '🛵 Bike', '🚗 Car'];

export const RideRadarScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const [activeTime, setActiveTime] = useState('All');
  const [activeVehicle, setActiveVehicle] = useState('All');

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Ride Radar"
        subtitle="Live Pune Commute Corridors"
        onBack={() => navigation.goBack()}
      />

      {/* Map Radar Live Visualizer */}
      <InteractiveMap
        height={220}
        selectedRoute={{
          pickup: 'Wakad Chowk',
          destination: 'Hinjewadi Phase 1',
          distanceKm: 7.5,
          durationMin: 18,
        }}
      />

      {/* Filter Horizontal Bars */}
      <View style={[styles.filterBar, { backgroundColor: colors.surface, borderBottomColor: colors.cardBorder }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {TIME_FILTERS.map((t) => (
            <TouchableOpacity
              key={t}
              activeOpacity={0.75}
              onPress={() => setActiveTime(t)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: activeTime === t ? colors.primary : colors.surfaceLight,
                  borderColor: activeTime === t ? colors.primary : colors.cardBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: activeTime === t ? colors.white : colors.textSecondary },
                ]}
              >
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Privacy Notice Banner */}
      <View style={[styles.privacyBanner, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
        <Text style={[styles.privacyText, { color: colors.textSecondary }]}>
          🔒 <Text style={{ fontWeight: '700' }}>Privacy-First Radar:</Text> Approximate pickup radiuses (300–500m) are shown until mutual match acceptance.
        </Text>
      </View>

      {/* Discovered Journey Cards */}
      <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
        {RADAR_JOURNEYS.map((item) => (
          <JourneyCard
            key={item.id}
            data={item}
            onPress={() => navigation.navigate('MatchingDetails', { matchId: item.id })}
            onCoordinatePress={() => navigation.navigate('JoinRequest', { item })}
          />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filterBar: {
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  filterText: {
    ...FONTS.caption,
    fontSize: 11,
    fontWeight: '700',
  },
  privacyBanner: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  privacyText: {
    ...FONTS.caption,
    fontSize: 10,
    lineHeight: 14,
  },
  listContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
});
