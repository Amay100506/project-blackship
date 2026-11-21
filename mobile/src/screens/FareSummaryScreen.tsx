import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';

export const FareSummaryScreen = ({ navigation }: any) => {
  const [splitMode, setSplitMode] = useState<'equal' | 'distance'>('equal');
  const [rating, setRating] = useState(5);
  const [settled, setSettled] = useState(false);

  const totalFare = 260;
  const soloFare = 260;

  // Breakdown calculation
  const yourShare = splitMode === 'equal' ? 130 : 135;
  const coRiderShare = splitMode === 'equal' ? 130 : 125;
  const yourSavings = soloFare - yourShare;

  const handleSettle = () => {
    setSettled(true);
    Alert.alert(
      'Fare Confirmed & Settled',
      `You saved ₹${yourSavings} on this trip! Added to your savings dashboard.`,
      [{ text: 'View Savings', onPress: () => navigation.navigate('SavingsDashboard') }]
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="Fare Summary"
        subtitle="Transparent Cost Allocation"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Total Cost Banner */}
        <Card variant="highlight" style={styles.summaryCard}>
          <Text style={styles.bannerLabel}>TOTAL AGREED JOURNEY FARE</Text>
          <Text style={styles.totalFareText}>₹{totalFare}</Text>
          <Text style={styles.corridorNote}>Wakad Chowk → Hinjewadi Phase 1 (7.5 km)</Text>

          <View style={styles.savingsPill}>
            <Text style={styles.savingsPillText}>🎉 You saved ₹{yourSavings} (50% OFF)</Text>
          </View>
        </Card>

        {/* Splitting Strategy Selector */}
        <Text style={styles.sectionTitle}>SPLITTING STRATEGY</Text>
        <View style={styles.modeRow}>
          <TouchableOpacity
            style={[styles.modeBtn, splitMode === 'equal' && styles.activeModeBtn]}
            onPress={() => setSplitMode('equal')}
          >
            <Text style={[styles.modeBtnText, splitMode === 'equal' && styles.activeModeText]}>
              Equal Split (50/50)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeBtn, splitMode === 'distance' && styles.activeModeBtn]}
            onPress={() => setSplitMode('distance')}
          >
            <Text style={[styles.modeBtnText, splitMode === 'distance' && styles.activeModeText]}>
              Distance-Weighted
            </Text>
          </TouchableOpacity>
        </View>

        {/* Contribution Breakdown */}
        <Text style={styles.sectionTitle}>PASSENGER CONTRIBUTIONS</Text>
        <Card>
          <View style={styles.contributionRow}>
            <View>
              <Text style={styles.contribName}>You (Rahul Sharma)</Text>
              <Text style={styles.contribDetail}>Wakad → Hinjewadi Ph 1 (7.5 km)</Text>
            </View>
            <Text style={styles.contribAmount}>₹{yourShare}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.contributionRow}>
            <View>
              <Text style={styles.contribName}>Ananya Deshmukh</Text>
              <Text style={styles.contribDetail}>Datta Mandir → Hinjewadi Ph 1 (7.1 km)</Text>
            </View>
            <Text style={styles.contribAmount}>₹{coRiderShare}</Text>
          </View>

          <View style={styles.sumCheckRow}>
            <Text style={styles.sumCheckText}>
              ✓ Verification: ₹{yourShare} + ₹{coRiderShare} = ₹{totalFare} (Exact Balance)
            </Text>
          </View>
        </Card>

        {/* Co-rider rating */}
        <Text style={styles.sectionTitle}>RATE CO-COMMUTER</Text>
        <Card>
          <Text style={styles.ratePrompt}>How was your shared ride with Ananya?</Text>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((s) => (
              <TouchableOpacity key={s} onPress={() => setRating(s)}>
                <Text style={[styles.star, s <= rating && styles.starActive]}>★</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Settle Action */}
        <Button
          title={settled ? 'Fare Settled' : 'Confirm Split & Settle'}
          variant="success"
          onPress={handleSettle}
          disabled={settled}
          size="lg"
          style={{ marginTop: SPACING.md, marginBottom: SPACING.xl }}
        />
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
  summaryCard: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
  },
  bannerLabel: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
  },
  totalFareText: {
    ...FONTS.heading,
    fontSize: 40,
    color: COLORS.primaryLight,
    marginTop: 4,
  },
  corridorNote: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  savingsPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    marginTop: SPACING.md,
  },
  savingsPillText: {
    ...FONTS.bold,
    color: COLORS.success,
    fontSize: 13,
  },
  sectionTitle: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
  },
  activeModeBtn: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  modeBtnText: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  activeModeText: {
    color: COLORS.white,
  },
  contributionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contribName: {
    ...FONTS.semiBold,
    fontSize: 14,
  },
  contribDetail: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  contribAmount: {
    ...FONTS.bold,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.cardBorder,
    marginVertical: SPACING.sm,
  },
  sumCheckRow: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    padding: SPACING.xs,
    borderRadius: RADIUS.sm,
    marginTop: SPACING.sm,
  },
  sumCheckText: {
    ...FONTS.caption,
    color: COLORS.success,
    fontSize: 11,
    textAlign: 'center',
  },
  ratePrompt: {
    ...FONTS.medium,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginTop: SPACING.sm,
  },
  star: {
    fontSize: 32,
    color: COLORS.surfaceLight,
  },
  starActive: {
    color: COLORS.warning,
  },
});
