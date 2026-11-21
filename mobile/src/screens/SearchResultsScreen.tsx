import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { JourneyCard, JourneyCardData } from '../components/JourneyCard';
import { useRideStore } from '../store/useRideStore';

const SEARCH_RESULTS: JourneyCardData[] = [
  {
    id: 'res_1',
    userName: 'Ananya Deshmukh',
    userRating: 4.95,
    userVerified: true,
    userOrg: 'Infosys Pune',
    vehicleCategory: 'cab',
    seatsOpen: 2,
    departureTimeText: 'Leaves in 12 mins',
    pickupAddress: 'Wakad Datta Mandir',
    destinationAddress: 'Hinjewadi Phase 1 (Infosys/Wipro Circle)',
    distanceKm: 7.2,
    durationMin: 18,
    detourMin: 3.5,
    matchScore: 92,
    sharedFareInr: 120,
    soloFareInr: 240,
  },
  {
    id: 'res_2',
    userName: 'Pooja Kulkarni',
    userRating: 4.88,
    userVerified: true,
    userOrg: 'TCS Hinjewadi',
    vehicleCategory: 'auto',
    seatsOpen: 1,
    departureTimeText: 'Leaves in 18 mins',
    pickupAddress: 'Wakad Chowk Bus Stand',
    destinationAddress: 'Hinjewadi Phase 2 (Infosys Circle)',
    distanceKm: 7.8,
    durationMin: 22,
    detourMin: 2.0,
    matchScore: 88,
    sharedFareInr: 65,
    soloFareInr: 130,
  },
  {
    id: 'res_3',
    userName: 'Vikram Mehta',
    userRating: 4.92,
    userVerified: true,
    userOrg: 'Barclays EON',
    vehicleCategory: 'car',
    seatsOpen: 3,
    departureTimeText: 'Leaves in 25 mins',
    pickupAddress: 'Baner High Street',
    destinationAddress: 'Hinjewadi Phase 3 (Megapolis)',
    distanceKm: 11.5,
    durationMin: 26,
    detourMin: 4.0,
    matchScore: 84,
    sharedFareInr: 90,
    soloFareInr: 220,
  },
];

export const SearchResultsScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const { selectMatch } = useRideStore();
  const [filterMode, setFilterMode] = useState<'highest' | 'detour' | 'savings'>('highest');

  const handleSelect = (item: JourneyCardData) => {
    selectMatch({
      id: item.id,
      journey_a_id: 'j1',
      journey_b_id: 'j2',
      score_pickup: 88,
      score_destination: 92,
      score_route: 90,
      score_time: 94,
      score_savings: 86,
      match_score: item.matchScore,
      pickup_distance_km: 0.3,
      destination_distance_km: 0.2,
      shared_distance_km: item.distanceKm,
      time_gap_minutes: 6,
      estimated_detour_minutes: item.detourMin,
      shared_fare_per_person_inr: item.sharedFareInr,
      status: 'suggested',
      counterpart_name: item.userName,
      counterpart_rating: item.userRating,
      counterpart_verified: item.userVerified,
      created_at: new Date().toISOString(),
    });
    navigation.navigate('MatchingDetails', { matchId: item.id });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Matching Journeys"
        subtitle="Ranked by 5-Factor Geospatial Compatibility"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Formula Explanation Banner */}
        <View style={[styles.infoBanner, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            💡 <Text style={{ fontWeight: '700', color: colors.textPrimary }}>Scoring Weight:</Text> Route Overlap (25%), Proximity (40%), Time Gap (15%), Net Savings (20%).
          </Text>
        </View>

        {/* Sort Filter Tabs */}
        <View style={styles.sortRow}>
          <TouchableOpacity
            onPress={() => setFilterMode('highest')}
            style={[
              styles.sortChip,
              {
                backgroundColor: filterMode === 'highest' ? colors.primary : colors.surface,
                borderColor: filterMode === 'highest' ? colors.primary : colors.cardBorder,
              },
            ]}
          >
            <Text style={[styles.sortText, { color: filterMode === 'highest' ? colors.white : colors.textSecondary }]}>
              Highest Match
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setFilterMode('detour')}
            style={[
              styles.sortChip,
              {
                backgroundColor: filterMode === 'detour' ? colors.primary : colors.surface,
                borderColor: filterMode === 'detour' ? colors.primary : colors.cardBorder,
              },
            ]}
          >
            <Text style={[styles.sortText, { color: filterMode === 'detour' ? colors.white : colors.textSecondary }]}>
              Lowest Detour
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setFilterMode('savings')}
            style={[
              styles.sortChip,
              {
                backgroundColor: filterMode === 'savings' ? colors.primary : colors.surface,
                borderColor: filterMode === 'savings' ? colors.primary : colors.cardBorder,
              },
            ]}
          >
            <Text style={[styles.sortText, { color: filterMode === 'savings' ? colors.white : colors.textSecondary }]}>
              Max Savings
            </Text>
          </TouchableOpacity>
        </View>

        {/* Results List */}
        {SEARCH_RESULTS.map((item) => (
          <JourneyCard
            key={item.id}
            data={item}
            onPress={() => handleSelect(item)}
            onCoordinatePress={() => handleSelect(item)}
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
  content: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  infoBanner: {
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginBottom: SPACING.sm,
  },
  infoText: {
    ...FONTS.caption,
    fontSize: 11,
    lineHeight: 16,
  },
  sortRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.md,
  },
  sortChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
  },
  sortText: {
    ...FONTS.caption,
    fontSize: 11,
    fontWeight: '700',
  },
});
