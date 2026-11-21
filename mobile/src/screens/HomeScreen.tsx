import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { RoutePreview } from '../components/RoutePreview';
import { useRideStore } from '../store/useRideStore';

export const HomeScreen = ({ navigation }: any) => {
  const { currentUser, myJourneys, discoveredMatches, selectMatch } = useRideStore();

  const handleSelectMatch = (match: any) => {
    selectMatch(match);
    navigation.navigate('MatchingDetails', { matchId: match.id });
  };

  return (
    <View style={styles.container}>
      {/* Top Welcome Bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.greeting}>Good morning, {currentUser?.name || 'Commuter'}</Text>
          <View style={styles.statusPill}>
            <View style={styles.liveDot} />
            <Text style={styles.pilotText}>PUNE PILOT • WAKAD - HINJEWADI CORRIDOR</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.sosButton}
          onPress={() => navigation.navigate('SafetyCentre')}
        >
          <Text style={styles.sosText}>SOS</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Quick Route Discovery Banner */}
        <Card variant="highlight" style={styles.discoveryCard}>
          <Text style={styles.bannerTitle}>Share Your Next Urban Ride</Text>
          <Text style={styles.bannerSubtitle}>
            Cut daily Hinjewadi cab/auto fares by up to 50% with co-commuters.
          </Text>
          <View style={styles.bannerActions}>
            <Button
              title="Create Journey"
              onPress={() => navigation.navigate('Create')}
              size="md"
              style={{ flex: 1, marginRight: 8 }}
            />
            <Button
              title="Ride Radar"
              variant="outline"
              onPress={() => navigation.navigate('RideRadar')}
              size="md"
              style={{ flex: 1 }}
            />
          </View>
        </Card>

        {/* Active Journey Preview */}
        {myJourneys.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>YOUR ACTIVE JOURNEY</Text>
              <Badge label="LOOKING FOR MATCHES" variant="warning" />
            </View>
            <Card>
              <RoutePreview
                pickupAddress={myJourneys[0].pickup_address || 'Wakad Chowk'}
                destinationAddress={myJourneys[0].destination_address || 'Hinjewadi Phase 1'}
                distanceKm={7.5}
                durationMin={18}
              />
              <View style={styles.cardFooter}>
                <Text style={styles.vehicleInfo}>
                  Cab • {myJourneys[0].seats_available} seats open
                </Text>
                <TouchableOpacity onPress={() => navigation.navigate('SearchResults')}>
                  <Text style={styles.linkText}>View 3 Matches ›</Text>
                </TouchableOpacity>
              </View>
            </Card>
          </View>
        )}

        {/* High Compatibility Matches */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>TOP COMPATIBILITY MATCHES</Text>
            <TouchableOpacity onPress={() => navigation.navigate('SearchResults')}>
              <Text style={styles.linkText}>See all</Text>
            </TouchableOpacity>
          </View>

          {discoveredMatches.map((m) => (
            <Card key={m.id} onPress={() => handleSelectMatch(m)}>
              <View style={styles.matchHeader}>
                <View style={styles.counterpartRow}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{m.counterpart_name?.[0] || 'C'}</Text>
                  </View>
                  <View>
                    <View style={styles.nameVerifiedRow}>
                      <Text style={styles.counterpartName}>{m.counterpart_name}</Text>
                      {m.counterpart_verified && (
                        <Text style={styles.verifiedCheck}> ✓</Text>
                      )}
                    </View>
                    <Text style={styles.ratingText}>★ {m.counterpart_rating || '4.9'} • IT Professional</Text>
                  </View>
                </View>
                <Badge label={`${m.match_score}% Match`} variant="success" />
              </View>

              <RoutePreview
                pickupAddress="Wakad Datta Mandir"
                destinationAddress="Hinjewadi Phase 1 Circle"
                distanceKm={m.shared_distance_km || 7.2}
                detourMin={m.estimated_detour_minutes || 3}
                score={m.match_score}
                savingsInr={120}
              />

              <View style={styles.matchFooter}>
                <Text style={styles.fareShared}>₹{m.shared_fare_per_person_inr || 120} / person</Text>
                <Button
                  title="View & Coordinate"
                  onPress={() => handleSelectMatch(m)}
                  size="sm"
                />
              </View>
            </Card>
          ))}
        </View>

        {/* Communities Shortcut */}
        <Card
          style={styles.communityCard}
          onPress={() => navigation.navigate('Communities')}
        >
          <View style={styles.commIconBadge}>
            <Text style={{ fontSize: 20 }}>🏢</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.commTitle}>Explore Verified IT Communities</Text>
            <Text style={styles.commDesc}>Join Rajiv Gandhi Infotech Park & EON Free Zone</Text>
          </View>
          <Text style={styles.arrowIcon}>›</Text>
        </Card>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  greeting: {
    ...FONTS.bold,
    fontSize: 18,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.success,
    marginRight: 6,
  },
  pilotText: {
    ...FONTS.caption,
    color: COLORS.success,
    fontWeight: '700',
  },
  sosButton: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  sosText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 12,
  },
  scrollContent: {
    padding: SPACING.md,
  },
  discoveryCard: {
    backgroundColor: COLORS.surface,
  },
  bannerTitle: {
    ...FONTS.heading,
    fontSize: 20,
    marginBottom: 4,
  },
  bannerSubtitle: {
    ...FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  bannerActions: {
    flexDirection: 'row',
  },
  section: {
    marginTop: SPACING.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
  },
  linkText: {
    color: COLORS.primaryLight,
    fontWeight: '600',
    fontSize: 13,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  vehicleInfo: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
  },
  matchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  counterpartRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  avatarText: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  nameVerifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  counterpartName: {
    ...FONTS.semiBold,
    fontSize: 15,
  },
  verifiedCheck: {
    color: COLORS.success,
    fontWeight: '700',
  },
  ratingText: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
  },
  matchFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  fareShared: {
    ...FONTS.bold,
    fontSize: 16,
    color: COLORS.success,
  },
  communityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  commIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commTitle: {
    ...FONTS.semiBold,
    fontSize: 14,
  },
  commDesc: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  arrowIcon: {
    color: COLORS.textMuted,
    fontSize: 22,
  },
});
