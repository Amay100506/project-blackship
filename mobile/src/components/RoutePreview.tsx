import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS, FONTS } from '../theme';
import { Badge } from './Badge';

interface RoutePreviewProps {
  pickupAddress: string;
  destinationAddress: string;
  distanceKm?: number;
  durationMin?: number;
  detourMin?: number;
  score?: number;
  savingsInr?: number;
}

export const RoutePreview: React.FC<RoutePreviewProps> = ({
  pickupAddress,
  destinationAddress,
  distanceKm,
  durationMin,
  detourMin,
  score,
  savingsInr,
}) => {
  return (
    <View style={styles.container}>
      {score !== undefined && (
        <View style={styles.scoreRow}>
          <Badge
            label={`${Math.round(score)}% Compatibility`}
            variant={score >= 80 ? 'success' : score >= 60 ? 'warning' : 'neutral'}
          />
          {savingsInr !== undefined && (
            <Text style={styles.savingsText}>Save ~₹{Math.round(savingsInr)}</Text>
          )}
        </View>
      )}

      <View style={styles.timeline}>
        {/* Pickup */}
        <View style={styles.stopRow}>
          <View style={[styles.dot, { backgroundColor: COLORS.success }]} />
          <View style={styles.addressContainer}>
            <Text style={styles.label}>PICKUP</Text>
            <Text style={styles.addressText} numberOfLines={1}>
              {pickupAddress || 'Current Location'}
            </Text>
          </View>
        </View>

        {/* Corridor line with metrics */}
        <View style={styles.lineSegment}>
          <View style={styles.dashedLine} />
          {(distanceKm || durationMin || detourMin) && (
            <View style={styles.metricsPill}>
              {distanceKm && <Text style={styles.metricText}>{distanceKm} km</Text>}
              {detourMin !== undefined && (
                <Text style={[styles.metricText, { color: COLORS.warning }]}>
                  +{detourMin}m detour
                </Text>
              )}
            </View>
          )}
        </View>

        {/* Destination */}
        <View style={styles.stopRow}>
          <View style={[styles.dot, { backgroundColor: COLORS.primary }]} />
          <View style={styles.addressContainer}>
            <Text style={styles.label}>DESTINATION</Text>
            <Text style={styles.addressText} numberOfLines={1}>
              {destinationAddress || 'Drop Location'}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginVertical: SPACING.sm,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
    paddingBottom: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  savingsText: {
    color: COLORS.success,
    fontWeight: '700',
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
    marginRight: SPACING.sm,
  },
  addressContainer: {
    flex: 1,
  },
  label: {
    fontSize: 10,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  addressText: {
    ...FONTS.medium,
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  lineSegment: {
    marginLeft: 4,
    height: 28,
    borderLeftWidth: 2,
    borderLeftColor: COLORS.cardBorder,
    borderStyle: 'dashed',
    justifyContent: 'center',
    paddingLeft: 16,
  },
  dashedLine: {},
  metricsPill: {
    flexDirection: 'row',
    gap: 8,
  },
  metricText: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
});
