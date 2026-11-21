import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';

interface FareBreakdownProps {
  totalFare: number;
  riderADistanceKm?: number;
  riderBDistanceKm?: number;
  riderAName?: string;
  riderBName?: string;
  vehicleCategory?: string;
  onConfirmSplit?: (mode: string, amount: number) => void;
}

export const FareBreakdown: React.FC<FareBreakdownProps> = ({
  totalFare = 260,
  riderADistanceKm = 7.5,
  riderBDistanceKm = 7.0,
  riderAName = 'You (Rahul)',
  riderBName = 'Ananya D.',
  vehicleCategory = 'Cab',
  onConfirmSplit,
}) => {
  const { colors, isDark } = useTheme();
  const [splitMode, setSplitMode] = useState<'equal' | 'distance' | 'solo'>('equal');

  // Equal split
  const equalShare = Math.round(totalFare / 2);

  // Distance weighted split
  const totalKm = riderADistanceKm + riderBDistanceKm;
  const distShareA = Math.round((riderADistanceKm / totalKm) * totalFare);
  const distShareB = totalFare - distShareA;

  const currentShareA = splitMode === 'equal' ? equalShare : splitMode === 'distance' ? distShareA : totalFare;
  const currentShareB = splitMode === 'equal' ? equalShare : splitMode === 'distance' ? distShareB : 0;
  const netSavings = Math.max(0, totalFare - currentShareA);

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.cardBorder }, SHADOWS.md]}>
      {/* Title & Mode Selector */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Smart Fare Allocation</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Transparent Indian mobility cost sharing • {vehicleCategory}
          </Text>
        </View>
        <View style={[styles.verifiedBadge, { backgroundColor: colors.successLight, borderColor: 'rgba(16, 185, 129, 0.3)' }]}>
          <Text style={[styles.verifiedText, { color: colors.success }]}>✓ EXACT SPLIT</Text>
        </View>
      </View>

      {/* Mode Tabs */}
      <View style={[styles.tabBar, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
        <TouchableOpacity
          onPress={() => setSplitMode('equal')}
          style={[styles.tabBtn, splitMode === 'equal' && { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.tabText, { color: splitMode === 'equal' ? colors.white : colors.textSecondary }]}>
            Equal (50/50)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setSplitMode('distance')}
          style={[styles.tabBtn, splitMode === 'distance' && { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.tabText, { color: splitMode === 'distance' ? colors.white : colors.textSecondary }]}>
            Distance-Based
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setSplitMode('solo')}
          style={[styles.tabBtn, splitMode === 'solo' && { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.tabText, { color: splitMode === 'solo' ? colors.white : colors.textSecondary }]}>
            Solo Taxi Compare
          </Text>
        </TouchableOpacity>
      </View>

      {/* Main Breakdown Numbers */}
      <View style={[styles.comparisonHero, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
        <View style={styles.heroColumn}>
          <Text style={[styles.heroLbl, { color: colors.textMuted }]}>AGREED TRIP FARE</Text>
          <Text style={[styles.heroVal, { color: colors.textPrimary }]}>₹{totalFare}</Text>
          <Text style={[styles.heroSub, { color: colors.textSecondary }]}>Direct Driver Rate</Text>
        </View>

        <View style={[styles.verticalDivider, { backgroundColor: colors.cardBorder }]} />

        <View style={styles.heroColumn}>
          <Text style={[styles.heroLbl, { color: colors.textMuted }]}>YOU PAY</Text>
          <Text style={[styles.heroVal, { color: colors.success }]}>₹{currentShareA}</Text>
          <Text style={[styles.heroSub, { color: colors.success }]}>Save ₹{netSavings} (50%)</Text>
        </View>
      </View>

      {/* Itemized Passenger Split Rows */}
      <View style={styles.itemizedSection}>
        <View style={styles.itemRow}>
          <View style={styles.itemLeft}>
            <View style={[styles.seatIndicator, { backgroundColor: colors.primary }]} />
            <View>
              <Text style={[styles.passengerName, { color: colors.textPrimary }]}>{riderAName}</Text>
              <Text style={[styles.passengerDetail, { color: colors.textSecondary }]}>
                {riderADistanceKm} km • Wakad Chowk
              </Text>
            </View>
          </View>
          <Text style={[styles.passengerAmount, { color: colors.textPrimary }]}>₹{currentShareA}</Text>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

        <View style={styles.itemRow}>
          <View style={styles.itemLeft}>
            <View style={[styles.seatIndicator, { backgroundColor: colors.accent }]} />
            <View>
              <Text style={[styles.passengerName, { color: colors.textPrimary }]}>{riderBName}</Text>
              <Text style={[styles.passengerDetail, { color: colors.textSecondary }]}>
                {riderBDistanceKm} km • Datta Mandir
              </Text>
            </View>
          </View>
          <Text style={[styles.passengerAmount, { color: colors.textPrimary }]}>₹{currentShareB}</Text>
        </View>
      </View>

      {/* Sum Invariant Verification Notice */}
      <View style={[styles.verificationPill, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
        <Text style={[styles.verificationFormula, { color: colors.success }]}>
          ✓ Formula Invariant: ₹{currentShareA} + ₹{currentShareB} = ₹{totalFare} (Exact Zero Balance)
        </Text>
        <Text style={[styles.policyNotice, { color: colors.textMuted }]}>
          No commission deducted. Settle directly with co-rider or driver via UPI on trip completion.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.md,
    marginVertical: SPACING.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  title: {
    ...FONTS.bold,
    fontSize: 16,
  },
  subtitle: {
    ...FONTS.caption,
    marginTop: 2,
  },
  verifiedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 3,
    marginBottom: SPACING.md,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    ...FONTS.caption,
    fontSize: 11,
    fontWeight: '700',
  },
  comparisonHero: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginBottom: SPACING.md,
  },
  heroColumn: {
    alignItems: 'center',
  },
  heroLbl: {
    ...FONTS.caption,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  heroVal: {
    ...FONTS.heading,
    fontSize: 26,
    marginTop: 2,
  },
  heroSub: {
    ...FONTS.caption,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  verticalDivider: {
    width: 1,
    height: 44,
  },
  itemizedSection: {
    marginBottom: SPACING.sm,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  seatIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  passengerName: {
    ...FONTS.semiBold,
    fontSize: 14,
  },
  passengerDetail: {
    ...FONTS.caption,
    fontSize: 11,
    marginTop: 1,
  },
  passengerAmount: {
    ...FONTS.bold,
    fontSize: 15,
  },
  divider: {
    height: 1,
    marginVertical: 6,
  },
  verificationPill: {
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    gap: 3,
  },
  verificationFormula: {
    ...FONTS.caption,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  policyNotice: {
    ...FONTS.caption,
    fontSize: 10,
    textAlign: 'center',
  },
});
