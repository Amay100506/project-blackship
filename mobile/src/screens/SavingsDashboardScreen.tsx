import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { useRideStore } from '../store/useRideStore';

export const SavingsDashboardScreen = ({ navigation }: any) => {
  const { savingsData } = useRideStore();

  const data = savingsData || {
    total_savings_inr: 4620,
    total_rides: 42,
    avg_savings_per_ride_inr: 110,
    total_distance_shared_km: 320.5,
    co2_saved_kg: 51.2,
  };

  const RECENT_SAVINGS = [
    { date: 'Today, 9:15 AM', route: 'Wakad → Hinjewadi Ph 1', saved: 130, coRiders: 2 },
    { date: 'Yesterday, 6:30 PM', route: 'Hinjewadi Ph 1 → Wakad', saved: 125, coRiders: 2 },
    { date: '19 Nov, 9:10 AM', route: 'Wakad Bridge → Infosys Circle', saved: 140, coRiders: 3 },
    { date: '18 Nov, 6:45 PM', route: 'Hinjewadi Ph 2 → Wakad Chowk', saved: 110, coRiders: 2 },
  ];

  return (
    <View style={styles.container}>
      <Header
        title="Savings & Impact"
        subtitle="Pune Pilot Corridor Impact"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Big Savings Hero Card */}
        <Card variant="highlight" style={styles.heroCard}>
          <Text style={styles.heroLabel}>LIFETIME SAVINGS</Text>
          <Text style={styles.heroAmount}>₹{data.total_savings_inr.toLocaleString('en-IN')}</Text>
          <Text style={styles.heroSub}>Saved by sharing everyday urban commutes</Text>

          <View style={styles.heroRow}>
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricVal}>{data.total_rides}</Text>
              <Text style={styles.heroMetricLbl}>RIDES SHARED</Text>
            </View>
            <View style={styles.dividerVertical} />
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricVal}>₹{data.avg_savings_per_ride_inr}</Text>
              <Text style={styles.heroMetricLbl}>AVG / RIDE</Text>
            </View>
            <View style={styles.dividerVertical} />
            <View style={styles.heroMetric}>
              <Text style={[styles.heroMetricVal, { color: COLORS.success }]}>{data.co2_saved_kg} kg</Text>
              <Text style={styles.heroMetricLbl}>CO₂ AVOIDED</Text>
            </View>
          </View>
        </Card>

        {/* Environmental & City Impact */}
        <Text style={styles.sectionTitle}>URBAN MOBILITY IMPACT</Text>
        <Card>
          <View style={styles.impactRow}>
            <Text style={{ fontSize: 24 }}>🌿</Text>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.impactTitle}>Cleaner Air in Hinjewadi</Text>
              <Text style={styles.impactSub}>
                Your {data.total_rides} shared rides prevented an estimated {data.co2_saved_kg} kg of CO₂ emissions from single-occupancy vehicles.
              </Text>
            </View>
          </View>
          <View style={[styles.impactRow, { marginTop: SPACING.md }]}>
            <Text style={{ fontSize: 24 }}>🚦</Text>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.impactTitle}>Reduced Peak Traffic</Text>
              <Text style={styles.impactSub}>
                Shared ~{data.total_distance_shared_km} km of travel along the congested Wakad-Hinjewadi IT corridor.
              </Text>
            </View>
          </View>
        </Card>

        {/* Recent Rides Savings History */}
        <Text style={styles.sectionTitle}>RECENT SHARED RIDES</Text>
        {RECENT_SAVINGS.map((item, idx) => (
          <Card key={idx}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={styles.rideRoute}>{item.route}</Text>
                <Text style={styles.rideDate}>{item.date} • {item.coRiders} Co-riders</Text>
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
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.md,
  },
  heroCard: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
  },
  heroLabel: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
  },
  heroAmount: {
    ...FONTS.heading,
    fontSize: 42,
    color: COLORS.success,
    marginTop: 4,
  },
  heroSub: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: SPACING.lg,
  },
  heroRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
  },
  heroMetric: {
    alignItems: 'center',
  },
  heroMetricVal: {
    ...FONTS.bold,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  heroMetricLbl: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  dividerVertical: {
    width: 1,
    height: 32,
    backgroundColor: COLORS.cardBorder,
  },
  sectionTitle: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  impactRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  impactTitle: {
    ...FONTS.semiBold,
    fontSize: 14,
  },
  impactSub: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 16,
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
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
