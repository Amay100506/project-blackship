import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { InteractiveMap } from '../components/InteractiveMap';
import { JourneyCard, JourneyCardData } from '../components/JourneyCard';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { useRideStore } from '../store/useRideStore';

const PUNE_CORRIDOR_MATCHES: JourneyCardData[] = [
  {
    id: 'match_1',
    userName: 'Ananya Deshmukh',
    userRating: 4.95,
    userVerified: true,
    userOrg: 'Infosys Pune',
    vehicleCategory: 'cab',
    seatsOpen: 2,
    departureTimeText: 'Leaves in 12 mins',
    pickupAddress: 'Wakad Datta Mandir (300m away)',
    destinationAddress: 'Hinjewadi Phase 1 (Wipro Circle)',
    distanceKm: 7.2,
    durationMin: 18,
    detourMin: 3.5,
    matchScore: 92,
    sharedFareInr: 120,
    soloFareInr: 240,
  },
  {
    id: 'match_2',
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
    id: 'match_3',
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

const QUICK_CORRIDORS = [
  { label: '🏢 Hinjewadi Ph 1', dest: 'Hinjewadi Phase 1 (Wipro Circle)' },
  { label: '🏢 Infosys Ph 2', dest: 'Hinjewadi Phase 2' },
  { label: '🏙️ Kharadi EON', dest: 'EON Free Zone Kharadi' },
  { label: '🛍️ Baner High St', dest: 'Baner High Street' },
];

export const HomeScreen = ({ navigation }: any) => {
  const { colors, isDark, toggleTheme } = useTheme();
  const { currentUser, myJourneys, selectMatch } = useRideStore();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSelectCard = (match: JourneyCardData) => {
    selectMatch({
      id: match.id,
      journey_a_id: 'j1',
      journey_b_id: 'j2',
      score_pickup: 88,
      score_destination: 92,
      score_route: 90,
      score_time: 94,
      score_savings: 86,
      match_score: match.matchScore,
      pickup_distance_km: 0.3,
      destination_distance_km: 0.2,
      shared_distance_km: match.distanceKm,
      time_gap_minutes: 6,
      estimated_detour_minutes: match.detourMin,
      shared_fare_per_person_inr: match.sharedFareInr,
      status: 'suggested',
      counterpart_name: match.userName,
      counterpart_rating: match.userRating,
      counterpart_verified: match.userVerified,
      created_at: new Date().toISOString(),
    });
    navigation.navigate('MatchingDetails', { matchId: match.id });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Floating Glass Header */}
      <View style={[styles.topHeader, { backgroundColor: colors.surface, borderBottomColor: colors.cardBorder }, SHADOWS.sm]}>
        <View style={styles.userProfileRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Profile')}
            style={[styles.avatar, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.avatarLetter}>{currentUser?.name?.[0] || 'R'}</Text>
          </TouchableOpacity>
          <View>
            <View style={styles.nameRow}>
              <Text style={[styles.userName, { color: colors.textPrimary }]}>
                {currentUser?.name || 'Rahul Sharma'}
              </Text>
              <Text style={[styles.verifiedCheck, { color: colors.success }]}> ✓</Text>
            </View>
            <Text style={[styles.reputationText, { color: colors.textSecondary }]}>
              ★ {currentUser?.avg_rating || '4.9'} • 42 Shared Rides
            </Text>
          </View>
        </View>

        <View style={styles.headerRightActions}>
          {/* Theme switcher */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={toggleTheme}
            style={[styles.iconButton, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
          >
            <Text style={{ fontSize: 16 }}>{isDark ? '☀️' : '🌙'}</Text>
          </TouchableOpacity>

          {/* Emergency SOS button */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('SafetyCentre')}
            style={[styles.sosPill, { backgroundColor: colors.danger }, SHADOWS.md]}
          >
            <Text style={styles.sosText}>SOS</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        {/* Map-First Visual Experience */}
        <InteractiveMap
          height={260}
          selectedRoute={{
            pickup: 'Wakad Datta Mandir',
            destination: 'Hinjewadi Phase 1',
            distanceKm: 7.2,
            durationMin: 18,
          }}
          onSelectPin={(pin) => {
            navigation.navigate('RideRadar');
          }}
        />

        {/* Quick Search & Where to Bar */}
        <View style={styles.searchSection}>
          <Card style={[styles.searchCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.searchRow}>
              <Text style={styles.searchPinIcon}>📍</Text>
              <TextInput
                style={[styles.searchInput, { color: colors.textPrimary }]}
                placeholder="Where are you commuting today?"
                placeholderTextColor={colors.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
                onFocus={() => navigation.navigate('Create')}
              />
              <Button
                title="Publish"
                onPress={() => navigation.navigate('Create')}
                size="sm"
                style={{ borderRadius: RADIUS.md }}
              />
            </View>

            {/* Quick Corridor Tap Chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
              {QUICK_CORRIDORS.map((c, idx) => (
                <TouchableOpacity
                  key={idx}
                  activeOpacity={0.75}
                  onPress={() => navigation.navigate('Create')}
                  style={[styles.quickChip, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
                >
                  <Text style={[styles.quickChipText, { color: colors.textSecondary }]}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Card>
        </View>

        {/* Quick Action Hub: Ride Radar & Commute Routines */}
        <View style={styles.actionHubRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('RideRadar')}
            style={[styles.hubCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }, SHADOWS.sm]}
          >
            <View style={[styles.hubIconBg, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
              <Text style={{ fontSize: 20 }}>🧭</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.hubTitle, { color: colors.textPrimary }]}>Ride Radar</Text>
              <Text style={[styles.hubSubtitle, { color: colors.textSecondary }]}>Live Corridor Discovery</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Communities')}
            style={[styles.hubCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }, SHADOWS.sm]}
          >
            <View style={[styles.hubIconBg, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <Text style={{ fontSize: 20 }}>🏢</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.hubTitle, { color: colors.textPrimary }]}>Trust Circles</Text>
              <Text style={[styles.hubSubtitle, { color: colors.textSecondary }]}>Hinjewadi IT Networks</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Top Matches Section Header */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>TOP ROUTE MATCHES</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
              Ranked by 5-Factor Geospatial Algorithm • Wakad Corridor
            </Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('SearchResults')}>
            <Text style={[styles.seeAllText, { color: colors.primaryLight }]}>See All ›</Text>
          </TouchableOpacity>
        </View>

        {/* Match Cards List */}
        {PUNE_CORRIDOR_MATCHES.map((item) => (
          <JourneyCard
            key={item.id}
            data={item}
            onPress={() => handleSelectCard(item)}
            onCoordinatePress={() => handleSelectCard(item)}
          />
        ))}

        {/* Savings Snapshot Banner */}
        <Card variant="highlight" style={[styles.savingsBanner, { backgroundColor: colors.surface }]}>
          <View style={styles.savingsRow}>
            <View>
              <Text style={[styles.savingsBannerTitle, { color: colors.success }]}>
                ₹4,620 Saved This Month
              </Text>
              <Text style={[styles.savingsBannerSub, { color: colors.textSecondary }]}>
                42 shared rides • 51.2 kg CO₂ prevented in Pune
              </Text>
            </View>
            <Button
              title="Dashboard"
              variant="outline"
              size="sm"
              onPress={() => navigation.navigate('SavingsDashboard')}
            />
          </View>
        </Card>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
  },
  userProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarLetter: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userName: {
    ...FONTS.bold,
    fontSize: 15,
  },
  verifiedCheck: {
    fontWeight: '800',
  },
  reputationText: {
    ...FONTS.caption,
    marginTop: 1,
    fontSize: 11,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  sosText: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 12,
    letterSpacing: 0.5,
  },
  scrollBody: {
    paddingBottom: SPACING.xxl,
  },
  searchSection: {
    paddingHorizontal: SPACING.md,
    marginTop: -28,
    zIndex: 40,
  },
  searchCard: {
    padding: SPACING.sm,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  searchPinIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    paddingVertical: 8,
  },
  chipsScroll: {
    marginTop: SPACING.xs,
    paddingTop: 4,
  },
  quickChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    marginRight: 6,
  },
  quickChipText: {
    ...FONTS.caption,
    fontSize: 10,
    fontWeight: '700',
  },
  actionHubRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    gap: 10,
    marginTop: SPACING.xs,
  },
  hubCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: 10,
  },
  hubIconBg: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubTitle: {
    ...FONTS.semiBold,
    fontSize: 13,
  },
  hubSubtitle: {
    ...FONTS.caption,
    fontSize: 10,
    marginTop: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.lg,
    marginBottom: SPACING.xs,
  },
  sectionTitle: {
    ...FONTS.bold,
    fontSize: 12,
    letterSpacing: 1,
  },
  sectionSubtitle: {
    ...FONTS.caption,
    fontSize: 10,
    marginTop: 2,
  },
  seeAllText: {
    ...FONTS.semiBold,
    fontSize: 12,
  },
  savingsBanner: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.xs,
  },
  savingsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  savingsBannerTitle: {
    ...FONTS.bold,
    fontSize: 15,
  },
  savingsBannerSub: {
    ...FONTS.caption,
    marginTop: 2,
  },
});
