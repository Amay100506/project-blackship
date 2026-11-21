import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { COLORS, FONTS, SPACING } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { RoutePreview } from '../components/RoutePreview';
import { useRideStore } from '../store/useRideStore';

export const SearchResultsScreen = ({ navigation }: any) => {
  const { discoveredMatches, selectMatch } = useRideStore();

  const handleSelect = (match: any) => {
    selectMatch(match);
    navigation.navigate('MatchingDetails', { matchId: match.id });
  };

  return (
    <View style={styles.container}>
      <Header
        title="Matching Journeys"
        subtitle="Ranked by 5-Factor Geospatial Compatibility"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.infoBanner}>
          <Text style={styles.infoText}>
            💡 Scores weighted: Route Overlap (25%), Proximity (40%), Time (15%), Savings (20%).
          </Text>
        </View>

        {discoveredMatches.map((m, idx) => (
          <Card key={m.id} onPress={() => handleSelect(m)}>
            <View style={styles.headerRow}>
              <View>
                <View style={styles.nameRow}>
                  <Text style={styles.name}>{m.counterpart_name || 'Verified Commuter'}</Text>
                  {m.counterpart_verified && <Text style={styles.check}> ✓</Text>}
                </View>
                <Text style={styles.rating}>★ {m.counterpart_rating || '4.9'} • IT Professional</Text>
              </View>
              <Badge
                label={`#${idx + 1} • ${m.match_score}% Match`}
                variant={m.match_score >= 80 ? 'success' : 'warning'}
              />
            </View>

            <RoutePreview
              pickupAddress="Wakad Datta Mandir"
              destinationAddress="Hinjewadi Phase 1 (Infosys/Wipro Circle)"
              distanceKm={m.shared_distance_km || 7.2}
              detourMin={m.estimated_detour_minutes || 3}
              score={m.match_score}
              savingsInr={120}
            />

            <View style={styles.factorsRow}>
              <View style={styles.factorItem}>
                <Text style={styles.factorLabel}>Pickup</Text>
                <Text style={styles.factorVal}>{m.pickup_distance_km || 0.4} km</Text>
              </View>
              <View style={styles.factorItem}>
                <Text style={styles.factorLabel}>Detour</Text>
                <Text style={styles.factorVal}>+{m.estimated_detour_minutes || 3.5}m</Text>
              </View>
              <View style={styles.factorItem}>
                <Text style={styles.factorLabel}>Time Gap</Text>
                <Text style={styles.factorVal}>±{m.time_gap_minutes || 5}m</Text>
              </View>
              <View style={styles.factorItem}>
                <Text style={styles.factorLabel}>You Pay</Text>
                <Text style={[styles.factorVal, { color: COLORS.success }]}>
                  ₹{m.shared_fare_per_person_inr || 120}
                </Text>
              </View>
            </View>

            <Button
              title="View Match Breakdown"
              onPress={() => handleSelect(m)}
              size="sm"
              style={{ marginTop: SPACING.sm }}
            />
          </Card>
        ))}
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
  infoBanner: {
    backgroundColor: COLORS.surfaceLight,
    padding: SPACING.sm,
    borderRadius: 8,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  infoText: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    ...FONTS.semiBold,
    fontSize: 15,
  },
  check: {
    color: COLORS.success,
    fontWeight: '700',
  },
  rating: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
  },
  factorsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceLight,
    padding: SPACING.sm,
    borderRadius: 8,
    marginTop: SPACING.xs,
  },
  factorItem: {
    alignItems: 'center',
  },
  factorLabel: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontSize: 10,
  },
  factorVal: {
    ...FONTS.bold,
    fontSize: 12,
    marginTop: 2,
  },
});
