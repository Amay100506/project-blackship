import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';

export const VerificationScreen = ({ navigation }: any) => {
  return (
    <View style={styles.container}>
      <Header
        title="Profile & Security"
        subtitle="Account Credentials & Trust"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.introBox}>
          <Text style={styles.introTitle}>Account Security</Text>
          <Text style={styles.introText}>
            White Ship connects your work email and identity to ensure trustworthy shared commuting on Uber & Rapido.
          </Text>
        </View>

        {/* 1: Phone */}
        <Card>
          <View style={styles.tierHeader}>
            <View style={styles.tierInfo}>
              <Text style={styles.tierTitle}>Mobile Number</Text>
              <Text style={styles.tierDesc}>Connected via SMS security code</Text>
            </View>
            <Text style={{ color: COLORS.success, fontWeight: '700', fontSize: 13 }}>✓ Active</Text>
          </View>
        </Card>

        {/* 2: Identity */}
        <Card>
          <View style={styles.tierHeader}>
            <View style={styles.tierInfo}>
              <Text style={styles.tierTitle}>Identity Document</Text>
              <Text style={styles.tierDesc}>DigiLocker / Government ID check</Text>
            </View>
            <Text style={{ color: COLORS.success, fontWeight: '700', fontSize: 13 }}>✓ Connected</Text>
          </View>
        </Card>

        {/* 3: Workplace Domain */}
        <Card>
          <View style={styles.tierHeader}>
            <View style={styles.tierInfo}>
              <Text style={styles.tierTitle}>Workplace Community</Text>
              <Text style={styles.tierDesc}>Corporate email domain confirmed</Text>
            </View>
            <Text style={{ color: COLORS.primary, fontWeight: '700', fontSize: 13 }}>✓ Linked</Text>
          </View>
        </Card>

        {/* Safety standards info */}
        <Card style={styles.ruleCard}>
          <Text style={styles.ruleTitle}>Commuter Safety Pledge</Text>
          <Text style={styles.ruleText}>
            • Zero-tolerance policy for harassment or reckless behaviour.
          </Text>
          <Text style={styles.ruleText}>
            • 24/7 Safety operations and direct 112 emergency dispatch.
          </Text>
          <Text style={styles.ruleText}>
            • Real-time trip sharing with family and friends.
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
