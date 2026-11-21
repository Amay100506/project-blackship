import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';

export const VerificationScreen = ({ navigation }: any) => {
  const [aadhaarVerified, setAadhaarVerified] = useState(true);
  const [corporateVerified, setCorporateVerified] = useState(true);

  return (
    <View style={styles.container}>
      <Header
        title="Trust & Verification"
        subtitle="Multi-Tier Passenger Identity"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.introBox}>
          <Text style={styles.introTitle}>Tiered Trust Verification</Text>
          <Text style={styles.introText}>
            Black Ship never assigns an "Identity Verified" badge simply for phone OTP. We verify government documents and corporate domains to ensure safe urban commuting.
          </Text>
        </View>

        {/* Tier 1: Phone */}
        <Card>
          <View style={styles.tierHeader}>
            <View style={styles.tierInfo}>
              <Text style={styles.tierTitle}>Tier 1: Mobile OTP</Text>
              <Text style={styles.tierDesc}>+91 98200 11001 • Verified</Text>
            </View>
            <Badge label="VERIFIED" variant="success" />
          </View>
        </Card>

        {/* Tier 2: Government ID */}
        <Card variant={aadhaarVerified ? 'highlight' : 'default'}>
          <View style={styles.tierHeader}>
            <View style={styles.tierInfo}>
              <Text style={styles.tierTitle}>Tier 2: Government ID Verification</Text>
              <Text style={styles.tierDesc}>Aadhaar / Driving License OCR check</Text>
            </View>
            <Badge
              label={aadhaarVerified ? 'IDENTITY VERIFIED' : 'PENDING'}
              variant={aadhaarVerified ? 'success' : 'warning'}
            />
          </View>
          <Text style={styles.tierDetail}>
            ✓ DigiLocker / Aadhaar verification completed on 15 Oct 2026.
          </Text>
        </Card>

        {/* Tier 3: Corporate / University Trust */}
        <Card>
          <View style={styles.tierHeader}>
            <View style={styles.tierInfo}>
              <Text style={styles.tierTitle}>Tier 3: Corporate Trust Circle</Text>
              <Text style={styles.tierDesc}>Workplace domain: rahul.sharma@tcs.com</Text>
            </View>
            <Badge
              label={corporateVerified ? 'TCS VERIFIED' : 'NOT LINKED'}
              variant={corporateVerified ? 'primary' : 'neutral'}
            />
          </View>
          <Text style={styles.tierDetail}>
            ✓ Eligible for Hinjewadi IT Park verified-only commuter pools.
          </Text>
        </Card>

        {/* Safety standards info */}
        <Card style={styles.ruleCard}>
          <Text style={styles.ruleTitle}>Our Passenger Safety Pledge</Text>
          <Text style={styles.ruleText}>
            • Zero-tolerance policy for harassment or fraudulent coordinates.
          </Text>
          <Text style={styles.ruleText}>
            • High-reputation co-riders (4.8+ rating) are prioritized in matching.
          </Text>
          <Text style={styles.ruleText}>
            • Real-time trip status shared with emergency contacts on departure.
          </Text>
        </Card>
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
  introBox: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  introTitle: {
    ...FONTS.bold,
    fontSize: 16,
  },
  introText: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  tierHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tierInfo: {
    flex: 1,
  },
  tierTitle: {
    ...FONTS.semiBold,
    fontSize: 14,
  },
  tierDesc: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  tierDetail: {
    ...FONTS.caption,
    color: COLORS.success,
    marginTop: SPACING.sm,
  },
  ruleCard: {
    backgroundColor: COLORS.surfaceLight,
    marginTop: SPACING.sm,
  },
  ruleTitle: {
    ...FONTS.bold,
    fontSize: 14,
    marginBottom: 4,
  },
  ruleText: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 16,
  },
});
