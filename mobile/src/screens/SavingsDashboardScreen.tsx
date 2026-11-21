import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { useRideStore } from '../store/useRideStore';

export const SavingsDashboardScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const { savingsData } = useRideStore();

  const data = savingsData || {
    total_savings_inr: 4620,
    total_rides: 42,
    avg_savings_per_ride_inr: 110,
    total_distance_shared_km: 320.5,
    co2_saved_kg: 51.2,
  };

  const RECENT_SAVINGS = [
    { date: 'Today, 9:15 AM', route: 'Wakad Chowk → Hinjewadi Ph 1', saved: 130, coRiders: 2, vehicle: '🚕 Cab' },
    { date: 'Yesterday, 6:30 PM', route: 'Hinjewadi Ph 1 → Datta Mandir', saved: 125, coRiders: 2, vehicle: '🚕 Cab' },
    { date: '19 Nov, 9:10 AM', route: 'Wakad Bridge → Infosys Circle', saved: 65, coRiders: 2, vehicle: '🛺 Auto' },
    { date: '18 Nov, 6:45 PM', route: 'Hinjewadi Ph 2 → Wakad Chowk', saved: 110, coRiders: 3, vehicle: '🚗 Car' },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Savings & Impact"
        subtitle="Pune Pilot Corridor Impact"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Big Savings Hero Card */}
        <Card variant="highlight" style={[styles.heroCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.heroLabel, { color: colors.textMuted }]}>LIFETIME PASSENGER SAVINGS</Text>
          <Text style={[styles.heroAmount, { color: colors.success }]}>
            ₹{data.total_savings_inr.toLocaleString('en-IN')}
          </Text>
          <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
            Saved by coordinating everyday urban commutes
          </Text>

          <View style={[styles.heroRow, { borderTopColor: colors.cardBorder }]}>
            <View style={styles.heroMetric}>
              <Text style={[styles.heroMetricVal, { color: colors.textPrimary }]}>{data.total_rides}</Text>
              <Text style={[styles.heroMetricLbl, { color: colors.textMuted }]}>RIDES SHARED</Text>
            </View>
            <View style={[styles.dividerVertical, { backgroundColor: colors.cardBorder }]} />
            <View style={styles.heroMetric}>
              <Text style={[styles.heroMetricVal, { color: colors.textPrimary }]}>₹{data.avg_savings_per_ride_inr}</Text>
              <Text style={[styles.heroMetricLbl, { color: colors.textMuted }]}>AVG / RIDE</Text>
            </View>
            <View style={[styles.dividerVertical, { backgroundColor: colors.cardBorder }]} />
            <View style={styles.heroMetric}>
              <Text style={[styles.heroMetricVal, { color: colors.success }]}>{data.co2_saved_kg} kg</Text>
              <Text style={[styles.heroMetricLbl, { color: colors.textMuted }]}>CO₂ AVOIDED</Text>
            </View>
          </View>
        </Card>

        {/* Environmental & City Impact */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>URBAN MOBILITY FOOTPRINT</Text>
        <Card style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
          <View style={styles.impactRow}>
            <View style={[styles.impactIconBox, { backgroundColor: colors.surfaceLight }]}>
              <Text style={{ fontSize: 24 }}>🌿</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.impactTitle, { color: colors.textPrimary }]}>Cleaner Air in Hinjewadi</Text>
              <Text style={[styles.impactSub, { color: colors.textSecondary }]}>
                Your {data.total_rides} shared rides prevented an estimated {data.co2_saved_kg} kg of carbon emissions from single-occupant vehicles.
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

          <View style={styles.impactRow}>
            <View style={[styles.impactIconBox, { backgroundColor: colors.surfaceLight }]}>
              <Text style={{ fontSize: 24 }}>🚦</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.impactTitle, { color: colors.textPrimary }]}>Decongested Peak Corridors</Text>
              <Text style={[styles.impactSub, { color: colors.textSecondary }]}>
                Pooled ~{data.total_distance_shared_km} km of travel along the congested Wakad-Hinjewadi IT route.
              </Text>
            </View>
          </View>
        </Card>

        {/* Recent Rides Savings History */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>RECENT SHARED RIDES</Text>
        {RECENT_SAVINGS.map((item, idx) => (
          <Card key={idx} style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={[styles.rideRoute, { color: colors.textPrimary }]}>{item.route}</Text>
                <Text style={[styles.rideDate, { color: colors.textSecondary }]}>
                  {item.date} • {item.vehicle} • {item.coRiders} Co-riders
                </Text>
              </View>
              <Badge label={`+₹${item.saved} Saved`} variant="success" />
            </View>
          </Card>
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
  heroCard: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
    borderRadius: RADIUS.xl,
  },
  heroLabel: {
    ...FONTS.caption,
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 1,
  },
  heroAmount: {
    ...FONTS.heading,
    fontSize: 44,
    letterSpacing: -1,
    marginTop: 4,
  },
  heroSub: {
    ...FONTS.caption,
    fontSize: 11,
    marginTop: 2,
    marginBottom: SPACING.lg,
  },
  heroRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
  },
  heroMetric: {
    alignItems: 'center',
  },
  heroMetricVal: {
    ...FONTS.bold,
    fontSize: 16,
  },
  heroMetricLbl: {
    ...FONTS.caption,
    fontSize: 9,
    fontWeight: '700',
    marginTop: 2,
  },
  dividerVertical: {
    width: 1,
    height: 32,
  },
  sectionTitle: {
    ...FONTS.caption,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  impactRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  impactIconBox: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  impactTitle: {
    ...FONTS.semiBold,
    fontSize: 14,
  },
  impactSub: {
    ...FONTS.caption,
    fontSize: 11,
    marginTop: 2,
    lineHeight: 16,
  },
  divider: {
    height: 1,
    marginVertical: SPACING.md,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rideRoute: {
    ...FONTS.semiBold,
    fontSize: 14,
  },
  rideDate: {
    ...FONTS.caption,
    fontSize: 11,
    marginTop: 2,
  },
});
