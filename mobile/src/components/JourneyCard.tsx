import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Badge } from './Badge';
import { Button } from './Button';
import { RoutePreview } from './RoutePreview';

export interface JourneyCardData {
  id: string;
  userName: string;
  userRating: number;
  userVerified: boolean;
  userOrg?: string;
  vehicleCategory: string;
  seatsOpen: number;
  departureTimeText: string;
  pickupAddress: string;
  destinationAddress: string;
  distanceKm: number;
  durationMin: number;
  detourMin?: number;
  matchScore: number;
  sharedFareInr: number;
  soloFareInr: number;
}

interface JourneyCardProps {
  data: JourneyCardData;
  onPress: () => void;
  onCoordinatePress?: () => void;
}

export const JourneyCard: React.FC<JourneyCardProps> = ({
  data,
  onPress,
  onCoordinatePress,
}) => {
  const { colors, isDark } = useTheme();

  const getVehicleIcon = (cat: string) => {
    switch (cat.toLowerCase()) {
      case 'auto':
        return '🛺 Auto';
      case 'bike':
      case 'scooter':
        return '🛵 Bike';
      case 'car':
        return '🚗 Carpool';
      default:
        return '🚕 Cab';
    }
  };

  const savings = Math.max(0, data.soloFareInr - data.sharedFareInr);

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: data.matchScore >= 85 ? colors.primary : colors.cardBorder,
        },
        SHADOWS.md,
      ]}
    >
      {/* Top Header: Rider & Reputation */}
      <View style={styles.headerRow}>
        <View style={styles.userRow}>
          <View style={[styles.avatar, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
            <Text style={[styles.avatarText, { color: colors.textPrimary }]}>
              {data.userName[0]}
            </Text>
          </View>
          <View>
            <View style={styles.nameRow}>
              <Text style={[styles.name, { color: colors.textPrimary }]}>{data.userName}</Text>
              {data.userVerified && (
                <Text style={[styles.verifiedCheck, { color: colors.success }]}> ✓</Text>
              )}
            </View>
            <View style={styles.subReputationRow}>
              <Text style={[styles.ratingText, { color: colors.warning }]}>★ {data.userRating}</Text>
              {data.userOrg && (
                <Text style={[styles.orgText, { color: colors.textSecondary }]}> • {data.userOrg}</Text>
              )}
            </View>
          </View>
        </View>

        {/* Match Compatibility Badge */}
        <Badge
          label={`${data.matchScore}% Match`}
          variant={data.matchScore >= 85 ? 'success' : 'warning'}
        />
      </View>

      {/* Meta Bar: Vehicle Category & Departure Window */}
      <View style={[styles.metaBar, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
        <View style={styles.metaItem}>
          <Text style={[styles.metaVal, { color: colors.textPrimary }]}>
            {getVehicleIcon(data.vehicleCategory)}
          </Text>
        </View>
        <View style={[styles.metaDivider, { backgroundColor: colors.cardBorder }]} />
        <View style={styles.metaItem}>
          <Text style={[styles.metaVal, { color: colors.warning }]}>
            ⏱️ {data.departureTimeText}
          </Text>
        </View>
        <View style={[styles.metaDivider, { backgroundColor: colors.cardBorder }]} />
        <View style={styles.metaItem}>
          <Text style={[styles.metaVal, { color: colors.textSecondary }]}>
            💺 {data.seatsOpen} seat{data.seatsOpen > 1 ? 's' : ''} left
          </Text>
        </View>
      </View>

      {/* Corridor Route Visual */}
      <RoutePreview
        pickupAddress={data.pickupAddress}
        destinationAddress={data.destinationAddress}
        distanceKm={data.distanceKm}
        durationMin={data.durationMin}
        detourMin={data.detourMin}
        interactive={false}
      />

      {/* Footer: Transparent Fare Breakdown & CTA */}
      <View style={[styles.footerRow, { borderTopColor: colors.cardBorder }]}>
        <View>
          <View style={styles.priceRow}>
            <Text style={[styles.sharedPrice, { color: colors.success }]}>
              ₹{data.sharedFareInr}
            </Text>
            <Text style={[styles.soloPrice, { color: colors.textMuted }]}>
              ₹{data.soloFareInr}
            </Text>
            <View style={[styles.savingsPill, { backgroundColor: colors.successLight }]}>
              <Text style={[styles.savingsPillText, { color: colors.success }]}>
                Save ₹{savings}
              </Text>
            </View>
          </View>
          <Text style={[styles.priceNote, { color: colors.textMuted }]}>
            Split equally • Pay directly
          </Text>
        </View>

        <Button
          title="Coordinate"
          onPress={onCoordinatePress || onPress}
          size="sm"
          style={styles.ctaButton}
        />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarText: {
    ...FONTS.bold,
    fontSize: 16,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    ...FONTS.semiBold,
    fontSize: 15,
  },
  verifiedCheck: {
    fontWeight: '800',
  },
  subReputationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 1,
  },
  ratingText: {
    ...FONTS.caption,
    fontWeight: '700',
  },
  orgText: {
    ...FONTS.caption,
  },
  metaBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginBottom: SPACING.xs,
  },
  metaItem: {
    alignItems: 'center',
  },
  metaVal: {
    ...FONTS.caption,
    fontWeight: '700',
    fontSize: 11,
  },
  metaDivider: {
    width: 1,
    height: 14,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sharedPrice: {
    ...FONTS.bold,
    fontSize: 20,
    letterSpacing: -0.5,
  },
  soloPrice: {
    ...FONTS.regular,
    fontSize: 13,
    textDecorationLine: 'line-through',
  },
  savingsPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
  },
  savingsPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  priceNote: {
    fontSize: 10,
    marginTop: 2,
  },
  ctaButton: {
    minWidth: 100,
  },
});
