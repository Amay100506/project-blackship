import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { FareBreakdown } from '../components/FareBreakdown';

export const FareSummaryScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const [rating, setRating] = useState(5);
  const [settled, setSettled] = useState(false);

  const handleSettle = () => {
    setSettled(true);
    Alert.alert(
      'Fare Confirmed & Settled',
      'You saved ₹130 on this trip! Settle directly with co-rider or driver via UPI. Added to your savings dashboard.',
      [{ text: 'View Savings Dashboard', onPress: () => navigation.navigate('SavingsDashboard') }]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Fare Summary & Split"
        subtitle="Transparent Urban Ride Sharing"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Interactive Smart Fare Engine Component */}
        <FareBreakdown
          totalFare={260}
          riderADistanceKm={7.5}
          riderBDistanceKm={7.2}
          riderAName="You (Rahul Sharma)"
          riderBName="Ananya Deshmukh"
          vehicleCategory="AC Prime Cab"
        />

        {/* Corridor Journey Details Card */}
        <Card style={[styles.detailCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: colors.textMuted }]}>CORRIDOR TELEMETRY</Text>
          <View style={styles.telemetryRow}>
            <View style={styles.telemetryItem}>
              <Text style={[styles.telemetryVal, { color: colors.textPrimary }]}>7.5 km</Text>
              <Text style={[styles.telemetryLbl, { color: colors.textSecondary }]}>Total Shared Route</Text>
            </View>
            <View style={[styles.vertLine, { backgroundColor: colors.cardBorder }]} />
            <View style={styles.telemetryItem}>
              <Text style={[styles.telemetryVal, { color: colors.textPrimary }]}>18 mins</Text>
              <Text style={[styles.telemetryLbl, { color: colors.textSecondary }]}>Travel Duration</Text>
            </View>
            <View style={[styles.vertLine, { backgroundColor: colors.cardBorder }]} />
            <View style={styles.telemetryItem}>
              <Text style={[styles.telemetryVal, { color: colors.success }]}>+3.5m</Text>
              <Text style={[styles.telemetryLbl, { color: colors.textSecondary }]}>Pickup Detour</Text>
            </View>
          </View>
        </Card>

        {/* Post-Ride Rating & Safety Feedback */}
        <Card style={[styles.ratingCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Text style={[styles.rateTitle, { color: colors.textPrimary }]}>
            How was your shared ride with Ananya?
          </Text>
          <Text style={[styles.rateSubtitle, { color: colors.textSecondary }]}>
            Verified Co-Commuter • Infosys Hinjewadi Phase 1
          </Text>

          <View style={styles.starsContainer}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity
                key={star}
                onPress={() => setRating(star)}
                activeOpacity={0.7}
                style={styles.starTouch}
              >
                <Text style={[styles.starSymbol, { color: star <= rating ? colors.warning : colors.surfaceLight }]}>
                  ★
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Direct Settlement Action */}
        <Button
          title={settled ? 'Fare Confirmed ✓' : 'Confirm Split & Settle (₹130)'}
          variant={settled ? 'secondary' : 'success'}
          size="lg"
          disabled={settled}
          onPress={handleSettle}
          style={{ marginTop: SPACING.sm, marginBottom: SPACING.xxl }}
        />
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
  detailCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    marginTop: SPACING.xs,
  },
  cardTitle: {
    ...FONTS.caption,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: SPACING.sm,
  },
  telemetryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  telemetryItem: {
    alignItems: 'center',
  },
  telemetryVal: {
    ...FONTS.bold,
    fontSize: 16,
  },
  telemetryLbl: {
    ...FONTS.caption,
    fontSize: 10,
    marginTop: 2,
  },
  vertLine: {
    width: 1,
    height: 28,
  },
  ratingCard: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
    borderRadius: RADIUS.xl,
    marginTop: SPACING.md,
  },
  rateTitle: {
    ...FONTS.semiBold,
    fontSize: 15,
    textAlign: 'center',
  },
  rateSubtitle: {
    ...FONTS.caption,
    fontSize: 11,
    marginTop: 3,
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: SPACING.md,
  },
  starTouch: {
    padding: 4,
  },
  starSymbol: {
    fontSize: 34,
  },
});
