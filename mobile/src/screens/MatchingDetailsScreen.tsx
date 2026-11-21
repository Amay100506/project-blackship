import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { RoutePreview } from '../components/RoutePreview';
import { useRideStore } from '../store/useRideStore';
import { api } from '../services/api';

export const MatchingDetailsScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const { selectedMatch, formGroupFromMatch } = useRideStore();
  const [loading, setLoading] = useState(false);
  const [explainData, setExplainData] = useState<any>(null);

  const match = selectedMatch || {
    id: 'demo_match',
    match_score: 92,
    score_pickup: 88,
    score_destination: 92,
    score_route: 90,
    score_time: 94,
    score_savings: 86,
    pickup_distance_km: 0.3,
    destination_distance_km: 0.2,
    shared_distance_km: 7.2,
    time_gap_minutes: 5,
    estimated_detour_minutes: 3.5,
    shared_fare_per_person_inr: 120,
    counterpart_name: 'Ananya Deshmukh',
    counterpart_rating: 4.95,
    counterpart_verified: true,
  };

  useEffect(() => {
    if (match?.id && match.id !== 'demo_match') {
      api.getMatchExplainability(match.id)
        .then(data => {
          if (data && data.factors) {
            setExplainData(data);
          }
        })
        .catch(() => {
          // Fallback gracefully to default match data
        });
    }
  }, [match?.id]);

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

  const pickupScore = explainData?.factors?.pickup_proximity?.score ?? match.score_pickup;
  const destScore = explainData?.factors?.destination_proximity?.score ?? match.score_destination;
  const routeScore = explainData?.factors?.route_overlap?.score ?? match.score_route;
  const timeScore = explainData?.factors?.departure_time?.score ?? match.score_time;
  const savingsScore = explainData?.factors?.savings?.score ?? match.score_savings;

  const FACTORS = [
    {
      name: 'Route Overlap (25%)',
      score: routeScore,
      detail: explainData?.factors?.route_overlap?.explanation || `${match.shared_distance_km} km shared path along Hinjewadi corridor`,
      color: colors.primary,
    },
    {
      name: 'Pickup Proximity (20%)',
      score: pickupScore,
      detail: explainData?.factors?.pickup_proximity?.explanation || `${match.pickup_distance_km} km walking distance from your spot`,
      color: colors.success,
    },
    {
      name: 'Destination Proximity (20%)',
      score: destScore,
      detail: explainData?.factors?.destination_proximity?.explanation || `${match.destination_distance_km} km from destination gate`,
      color: colors.accent,
    },
    {
      name: 'Departure Time (15%)',
      score: timeScore,
      detail: explainData?.factors?.departure_time?.explanation || `${match.time_gap_minutes} min departure tolerance gap`,
      color: colors.warning,
    },
    {
      name: 'Estimated Savings (20%)',
      score: savingsScore,
      detail: explainData?.factors?.savings?.explanation || '50% fare reduction vs solo cab booking',
      color: colors.success,
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Matching Analysis"
        subtitle="5-Factor Geospatial Scoring"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Overall Compatibility Hero Card */}
        <Card variant="highlight" style={[styles.heroCard, { backgroundColor: colors.surface }]}>
          <View style={styles.scoreRow}>
            <View>
              <Text style={[styles.overallScore, { color: colors.primaryLight }]}>
                {match.match_score}%
              </Text>
              <Text style={[styles.scoreLabel, { color: colors.textMuted }]}>
                OVERALL COMPATIBILITY
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Badge label="HIGH MATCH" variant="success" />
              <Text style={[styles.savingsTag, { color: colors.success }]}>
                Save ~₹120 Each
              </Text>
            </View>
          </View>

          {/* Explainability Plain-Language Points */}
          <View style={[styles.explainBox, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
            {explainData?.summary ? (
              <Text style={[styles.explainLine, { color: colors.textPrimary, fontWeight: '600' }]}>
                {explainData.summary}
              </Text>
            ) : null}
            <Text style={[styles.explainLine, { color: colors.textPrimary }]}>
              • <Text style={{ fontWeight: '700' }}>{Math.round(routeScore)}% route overlap</Text> along Pune IT corridor.
            </Text>
            <Text style={[styles.explainLine, { color: colors.textPrimary }]}>
              • Only <Text style={{ fontWeight: '700' }}>+{match.estimated_detour_minutes} minutes</Text> detour to coordinate.
            </Text>
            <Text style={[styles.explainLine, { color: colors.textPrimary }]}>
              • Departures aligned within <Text style={{ fontWeight: '700' }}>{match.time_gap_minutes} minutes</Text> of each other.
            </Text>
            {explainData?.fare_breakdown ? (
              <Text style={[styles.explainLine, { color: colors.success, marginTop: 4 }]}>
                • Exact fair split: ₹{explainData.fare_breakdown.passenger_a_contribution_inr} + ₹{explainData.fare_breakdown.passenger_b_contribution_inr} = ₹{explainData.fare_breakdown.shared_total_fare_inr} total
              </Text>
            ) : null}
          </View>
        </Card>

        {/* Route Preview */}
        <RoutePreview
          pickupAddress="Wakad Datta Mandir (300m away)"
          destinationAddress="Hinjewadi Phase 1 Circle"
          distanceKm={match.shared_distance_km}
          detourMin={match.estimated_detour_minutes}
          interactive={true}
        />

        {/* 5-Factor Score Breakdown */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
          5-FACTOR ALGORITHM BREAKDOWN
        </Text>
        <Card style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
          {FACTORS.map((f, idx) => (
            <View key={idx} style={styles.factorRow}>
              <View style={styles.factorTop}>
                <Text style={[styles.factorName, { color: colors.textPrimary }]}>{f.name}</Text>
                <Text style={[styles.factorScore, { color: colors.primaryLight }]}>{f.score}/100</Text>
              </View>
              <View style={[styles.progressBarBg, { backgroundColor: colors.surfaceLight }]}>
                <View style={[styles.progressBarFill, { width: `${f.score}%`, backgroundColor: f.color }]} />
              </View>
              <Text style={[styles.factorDetail, { color: colors.textSecondary }]}>{f.detail}</Text>
            </View>
          ))}
        </Card>

        {/* Co-Commuter Profile & Trust Circle */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>CO-COMMUTER DOSSIER</Text>
        <Card style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
          <View style={styles.userRow}>
            <View style={[styles.avatarBox, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
              <Text style={{ fontSize: 24 }}>👩‍💼</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={[styles.userName, { color: colors.textPrimary }]}>{match.counterpart_name}</Text>
                {match.counterpart_verified && (
                  <Text style={[styles.verifiedCheck, { color: colors.success }]}> ✓</Text>
                )}
              </View>
              <Text style={[styles.userOrg, { color: colors.textSecondary }]}>
                Verified Corporate • Infosys Hinjewadi Ph 1
              </Text>
              <Text style={[styles.userRating, { color: colors.warning }]}>
                ★ {match.counterpart_rating} • 38 Completed Rides
              </Text>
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
            title="Send Join Request"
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
  },
  content: {
    padding: SPACING.md,
  },
  heroCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  overallScore: {
    ...FONTS.heading,
    fontSize: 42,
    letterSpacing: -1,
  },
  scoreLabel: {
    ...FONTS.caption,
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 1,
  },
  savingsTag: {
    ...FONTS.bold,
    fontSize: 15,
    marginTop: 4,
  },
  explainBox: {
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginTop: SPACING.md,
    gap: 6,
  },
  explainLine: {
    ...FONTS.caption,
    fontSize: 12,
    lineHeight: 18,
  },
  sectionTitle: {
    ...FONTS.caption,
    fontWeight: '800',
    letterSpacing: 1,
    fontSize: 11,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  factorRow: {
    marginBottom: SPACING.md,
  },
  factorTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  factorName: {
    ...FONTS.medium,
    fontSize: 13,
  },
  factorScore: {
    ...FONTS.bold,
    fontSize: 13,
  },
  progressBarBg: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  factorDetail: {
    ...FONTS.caption,
    fontSize: 11,
    marginTop: 4,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBox: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userName: {
    ...FONTS.semiBold,
    fontSize: 16,
  },
  verifiedCheck: {
    fontWeight: '800',
  },
  userOrg: {
    ...FONTS.caption,
    fontSize: 12,
    marginTop: 2,
  },
  userRating: {
    ...FONTS.caption,
    fontWeight: '700',
    fontSize: 11,
    marginTop: 2,
  },
  actions: {
    marginTop: SPACING.md,
    marginBottom: SPACING.xxl,
  },
});
