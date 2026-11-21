import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { RoutePreview } from '../components/RoutePreview';
import { useRideStore } from '../store/useRideStore';

export const MatchingDetailsScreen = ({ navigation }: any) => {
  const { selectedMatch, formGroupFromMatch } = useRideStore();
  const [loading, setLoading] = useState(false);

  const match = selectedMatch || {
    id: 'demo_match',
    match_score: 86,
    score_pickup: 88,
    score_destination: 92,
    score_route: 85,
    score_time: 90,
    score_savings: 78,
    pickup_distance_km: 0.4,
    destination_distance_km: 0.3,
    shared_distance_km: 7.2,
    time_gap_minutes: 5,
    estimated_detour_minutes: 3.5,
    shared_fare_per_person_inr: 120,
    counterpart_name: 'Ananya Deshmukh',
    counterpart_rating: 4.95,
    counterpart_verified: true,
  };

  const handleCoordinate = async () => {
    setLoading(true);
    try {
      await formGroupFromMatch(match as any);
      setLoading(false);
      navigation.navigate('GroupManagement');
    } catch {
      setLoading(false);
      navigation.navigate('GroupManagement');
    }
  };

  const FACTORS = [
    { label: 'Route Overlap (25%)', score: match.score_route, detail: `${match.shared_distance_km} km shared path` },
    { label: 'Pickup Proximity (20%)', score: match.score_pickup, detail: `${match.pickup_distance_km} km from your spot` },
    { label: 'Destination Proximity (20%)', score: match.score_destination, detail: `${match.destination_distance_km} km to destination` },
    { label: 'Departure Time (15%)', score: match.score_time, detail: `${match.time_gap_minutes} min departure window` },
    { label: 'Potential Savings (20%)', score: match.score_savings, detail: '50% fare reduction' },
  ];

  return (
    <View style={styles.container}>
      <Header
        title="Matching Analysis"
        subtitle="Explainable Geospatial Scoring"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Overall Compatibility Summary */}
        <Card variant="highlight" style={styles.summaryCard}>
          <View style={styles.scoreRow}>
            <View>
              <Text style={styles.overallScore}>{match.match_score}%</Text>
              <Text style={styles.scoreLabel}>ROUTE COMPATIBILITY</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Badge label="HIGH COMPATIBILITY" variant="success" />
              <Text style={styles.savingsTag}>Save ~₹130 each</Text>
            </View>
          </View>

          <View style={styles.explainBox}>
            <Text style={styles.explainText}>
              • Route overlap is 85% along the Wakad-Hinjewadi corridor.
            </Text>
            <Text style={styles.explainText}>
              • Estimated additional detour is only {match.estimated_detour_minutes} minutes.
            </Text>
            <Text style={styles.explainText}>
              • Co-commuter departs within {match.time_gap_minutes} minutes of your requested time.
            </Text>
          </View>
        </Card>

        {/* Route Preview */}
        <RoutePreview
          pickupAddress="Wakad Datta Mandir (400m)"
          destinationAddress="Hinjewadi Phase 1 Circle"
          distanceKm={match.shared_distance_km}
          detourMin={match.estimated_detour_minutes}
        />

        {/* 5-Factor Score Breakdown */}
        <Text style={styles.sectionTitle}>5-FACTOR SCORE BREAKDOWN</Text>
        <Card>
          {FACTORS.map((f, idx) => (
            <View key={idx} style={styles.factorRow}>
              <View style={styles.factorHeader}>
                <Text style={styles.factorName}>{f.label}</Text>
                <Text style={styles.factorValue}>{f.score}/100</Text>
              </View>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${f.score}%` }]} />
              </View>
              <Text style={styles.factorDetail}>{f.detail}</Text>
            </View>
          ))}
        </Card>

        {/* Co-Commuter Profile */}
        <Text style={styles.sectionTitle}>CO-COMMUTER PROFILE</Text>
        <Card>
          <View style={styles.userRow}>
            <View style={styles.userAvatar}>
              <Text style={{ fontSize: 20 }}>👩‍💼</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.userName}>{match.counterpart_name}</Text>
                {match.counterpart_verified && <Text style={styles.check}> ✓</Text>}
              </View>
              <Text style={styles.userRole}>Verified Corporate • Infosys Pune</Text>
              <Text style={styles.userRating}>★ {match.counterpart_rating} (34 shared rides)</Text>
            </View>
          </View>
        </Card>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <Button
            title="Form Ride Group & Coordinate"
            onPress={handleCoordinate}
            loading={loading}
            size="lg"
            style={{ marginBottom: SPACING.sm }}
          />
          <Button
            title="Send Individual Join Request"
            variant="outline"
            onPress={() => navigation.navigate('JoinRequest', { match })}
            size="md"
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.md,
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  overallScore: {
    ...FONTS.heading,
    fontSize: 36,
    color: COLORS.primaryLight,
  },
  scoreLabel: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
  },
  savingsTag: {
    ...FONTS.bold,
    color: COLORS.success,
    marginTop: 4,
  },
  explainBox: {
    backgroundColor: COLORS.surfaceLight,
    padding: SPACING.sm,
    borderRadius: RADIUS.sm,
    marginTop: SPACING.md,
    gap: 4,
  },
  explainText: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  sectionTitle: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  factorRow: {
    marginBottom: SPACING.md,
  },
  factorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  factorName: {
    ...FONTS.medium,
    fontSize: 13,
  },
  factorValue: {
    ...FONTS.bold,
    fontSize: 13,
    color: COLORS.primaryLight,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  factorDetail: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userName: {
    ...FONTS.semiBold,
    fontSize: 16,
  },
  check: {
    color: COLORS.success,
    fontWeight: '700',
  },
  userRole: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  userRating: {
    ...FONTS.caption,
    color: COLORS.warning,
    marginTop: 2,
  },
  actions: {
    marginTop: SPACING.lg,
    marginBottom: SPACING.xl,
  },
});
