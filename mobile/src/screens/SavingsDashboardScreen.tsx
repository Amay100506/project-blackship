import React from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { useRideStore } from '../store/useRideStore';

const MONTHLY_CHART = [
  { month: 'Jan', amount: 120, height: 35 },
  { month: 'Feb', amount: 180, height: 50 },
  { month: 'Mar', amount: 240, height: 65 },
  { month: 'Apr', amount: 200, height: 55 },
  { month: 'May', amount: 290, height: 80 },
  { month: 'Jun', amount: 340, height: 95 },
  { month: 'Jul', amount: 310, height: 85 },
  { month: 'Aug', amount: 380, height: 105 },
  { month: 'Sep', amount: 420, height: 115 },
  { month: 'Oct', amount: 490, height: 130, isCurrent: true },
];

export const SavingsDashboardScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const { selectedCity } = useRideStore();

  const totalSaved = 2430;
  const ridesCount = 28;
  const co2Saved = 98;

  const RECENT_HISTORY = [
    { id: '1', date: 'Today, 9:15 AM', route: 'Wakad → Hinjewadi Ph 1', saved: 125, vehicle: '🚙 Car' },
    { id: '2', date: 'Yesterday, 6:30 PM', route: 'Hinjewadi Ph 1 → Datta Mandir', saved: 130, vehicle: '🚗 Cab' },
    { id: '3', date: '20 Nov, 9:00 AM', route: 'Wakad Chowk → Infosys Ph 2', saved: 65, vehicle: '🛺 Auto' },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <Header
        title="Your Savings"
        subtitle={`${selectedCity.name} Commute Economy`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* 1. HERO PURPLE SAVINGS CARD */}
        <View style={[styles.heroCard, { backgroundColor: colors.primary }]}>
          <Text style={styles.heroSubLabel}>TOTAL MONEY SAVED</Text>
          <Text style={styles.heroAmount}>₹{totalSaved.toLocaleString('en-IN')}</Text>
          <Text style={styles.heroTagline}>
            By choosing shared intra-city commutes on My White Ship
          </Text>
        </View>

        {/* 2. TWO KEY STAT TILES: SHARED RIDES & CO2 REDUCED */}
        <View style={styles.statsRow}>
          <Card style={[styles.statTile, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <Text style={styles.statIcon}>🚗</Text>
            <Text style={[styles.statNumber, { color: colors.textPrimary }]}>{ridesCount}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Shared Rides</Text>
          </Card>

          <Card style={[styles.statTile, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <Text style={styles.statIcon}>🌱</Text>
            <Text style={[styles.statNumber, { color: colors.success }]}>{co2Saved} kg</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>CO₂ Reduced</Text>
          </Card>
        </View>

        {/* 3. MONTHLY SAVINGS BAR CHART */}
        <Card style={[styles.chartCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={styles.chartHeader}>
            <Text style={[styles.chartTitle, { color: colors.textPrimary }]}>Monthly Savings Trend</Text>
            <Badge label="Growing" variant="success" size="sm" />
          </View>

          <View style={styles.barsContainer}>
            {MONTHLY_CHART.map((item, idx) => (
              <View key={idx} style={styles.barCol}>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        height: item.height,
                        backgroundColor: item.isCurrent ? colors.primary : '#D5CCF5',
                      },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.barMonth,
                    {
                      color: item.isCurrent ? colors.primary : colors.textSecondary,
                      fontWeight: item.isCurrent ? '700' : '500',
                    },
                  ]}
                >
                  {item.month}
                </Text>
              </View>
            ))}
          </View>
        </Card>

        {/* 4. RECENT COMMUTE SAVINGS LIST */}
        <Card style={[styles.historyCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Text style={[styles.chartTitle, { color: colors.textPrimary, marginBottom: 12 }]}>
            Recent Shared Trips
          </Text>
          {RECENT_HISTORY.map((item) => (
            <View key={item.id} style={[styles.historyItem, { borderBottomColor: colors.cardBorder }]}>
              <View style={styles.historyLeft}>
                <Text style={[styles.historyRoute, { color: colors.textPrimary }]}>{item.route}</Text>
                <Text style={[styles.historyDate, { color: colors.textSecondary }]}>
                  {item.date} • {item.vehicle}
                </Text>
              </View>
              <Text style={[styles.historySaved, { color: colors.success }]}>+₹{item.saved}</Text>
            </View>
          ))}
        </Card>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: SPACING.lg,
    paddingBottom: 40,
  },
  heroCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.md,
    shadowColor: '#5426C9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 6,
  },
  heroSubLabel: {
    color: '#E0D4FC',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 4,
  },
  heroAmount: {
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: -1,
  },
  heroTagline: {
    color: '#F0EBFF',
    fontSize: 12,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 16,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: SPACING.md,
  },
  statTile: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  statIcon: {
    fontSize: 26,
    marginBottom: 6,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  chartCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    marginBottom: SPACING.md,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 150,
    paddingTop: 10,
    paddingHorizontal: 4,
  },
  barCol: {
    alignItems: 'center',
    flex: 1,
  },
  barTrack: {
    height: 120,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barFill: {
    width: 14,
    borderRadius: 7,
  },
  barMonth: {
    fontSize: 10,
    marginTop: 6,
  },
  historyCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  historyLeft: {
    flex: 1,
  },
  historyRoute: {
    fontSize: 13,
    fontWeight: '700',
  },
  historyDate: {
    fontSize: 11,
    marginTop: 2,
  },
  historySaved: {
    fontSize: 15,
    fontWeight: '800',
    marginLeft: 10,
  },
});
