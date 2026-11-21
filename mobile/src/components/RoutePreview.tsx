import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme, SPACING, RADIUS, FONTS } from '../theme';
import { Badge } from './Badge';

interface RoutePreviewProps {
  pickupAddress: string;
  destinationAddress: string;
  distanceKm?: number;
  durationMin?: number;
  detourMin?: number;
  score?: number;
  savingsInr?: number;
  interactive?: boolean;
}

export const RoutePreview: React.FC<RoutePreviewProps> = ({
  pickupAddress,
  destinationAddress,
  distanceKm,
  durationMin,
  detourMin,
  score,
  savingsInr,
  interactive = true,
}) => {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={[styles.container, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
      {score !== undefined && (
        <View style={[styles.scoreRow, { borderBottomColor: colors.cardBorder }]}>
          <Badge
            label={`${Math.round(score)}% Route Compatibility`}
            variant={score >= 80 ? 'success' : score >= 60 ? 'warning' : 'neutral'}
          />
          {savingsInr !== undefined && (
            <Text style={[styles.savingsText, { color: colors.success }]}>
              Save ~₹{Math.round(savingsInr)}
            </Text>
          )}
        </View>
      )}

      <View style={styles.timeline}>
        {/* Pickup Stop */}
        <View style={styles.stopRow}>
          <View style={[styles.dot, { backgroundColor: colors.success, borderColor: colors.white }]} />
          <View style={styles.addressContainer}>
            <Text style={[styles.label, { color: colors.textMuted }]}>PICKUP SPOT</Text>
            <Text style={[styles.addressText, { color: colors.textPrimary }]} numberOfLines={1}>
              {pickupAddress || 'Current Location'}
            </Text>
          </View>
        </View>

        {/* Corridor Line Segment */}
        <View style={[styles.lineSegment, { borderLeftColor: colors.cardBorder }]}>
          <View style={styles.metricsPill}>
            {distanceKm && (
              <View style={[styles.chip, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
                <Text style={[styles.metricText, { color: colors.textSecondary }]}>{distanceKm} km</Text>
              </View>
            )}
            {durationMin && (
              <View style={[styles.chip, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
                <Text style={[styles.metricText, { color: colors.textSecondary }]}>~{durationMin} mins</Text>
              </View>
            )}
            {detourMin !== undefined && (
              <View style={[styles.chip, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
                <Text style={[styles.metricText, { color: colors.warning }]}>+{detourMin}m detour</Text>
              </View>
            )}
          </View>
        </View>

        {/* Destination Stop */}
        <View style={styles.stopRow}>
          <View style={[styles.dot, { backgroundColor: colors.primary, borderColor: colors.white }]} />
          <View style={styles.addressContainer}>
            <Text style={[styles.label, { color: colors.textMuted }]}>DESTINATION</Text>
            <Text style={[styles.addressText, { color: colors.textPrimary }]} numberOfLines={1}>
              {destinationAddress || 'Drop Location'}
            </Text>
          </View>
        </View>
      </View>

      {/* Expandable Step-by-Step Waypoint Timeline */}
      {interactive && (
        <TouchableOpacity
          onPress={() => setExpanded(!expanded)}
          activeOpacity={0.7}
          style={[styles.expandToggle, { borderTopColor: colors.cardBorder }]}
        >
          <Text style={[styles.expandText, { color: colors.primaryLight }]}>
            {expanded ? 'Hide corridor details ▲' : 'View corridor waypoints ▼'}
          </Text>
        </TouchableOpacity>
      )}

      {expanded && (
        <View style={[styles.stepsBox, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Text style={[styles.stepLine, { color: colors.textSecondary }]}>
            1. Boarding at Wakad Datta Mandir signal (walk 200m)
          </Text>
          <Text style={[styles.stepLine, { color: colors.textSecondary }]}>
            2. Direct run via Wakad Flyover & NH-48 Bypass
          </Text>
          <Text style={[styles.stepLine, { color: colors.textSecondary }]}>
            3. Drop at Hinjewadi Phase 1 Wipro Circle Gate 2
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginVertical: SPACING.xs,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    paddingBottom: SPACING.xs,
    borderBottomWidth: 1,
  },
  savingsText: {
    fontWeight: '800',
    fontSize: 14,
  },
  timeline: {
    paddingLeft: 4,
  },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    marginRight: SPACING.sm,
  },
  addressContainer: {
    flex: 1,
  },
  label: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  addressText: {
    ...FONTS.semiBold,
    fontSize: 13,
    marginTop: 1,
  },
  lineSegment: {
    marginLeft: 4,
    height: 36,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
    justifyContent: 'center',
    paddingLeft: 14,
  },
  metricsPill: {
    flexDirection: 'row',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
  },
  metricText: {
    ...FONTS.caption,
    fontSize: 10,
    fontWeight: '700',
  },
  expandToggle: {
    marginTop: SPACING.sm,
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  expandText: {
    ...FONTS.caption,
    fontSize: 11,
    fontWeight: '700',
  },
  stepsBox: {
    marginTop: SPACING.xs,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    gap: 4,
  },
  stepLine: {
    ...FONTS.caption,
    fontSize: 11,
    lineHeight: 16,
  },
});
