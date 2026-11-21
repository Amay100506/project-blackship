import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, Alert } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';

export const SettingsScreen = ({ navigation }: any) => {
  const [notifications, setNotifications] = useState(true);
  const [exactLocation, setExactLocation] = useState(true);
  const [corporateSharing, setCorporateSharing] = useState(true);

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account (India DPDP Act)?',
      'This will permanently erase your profile, travel history, and personal data from our systems in accordance with the Digital Personal Data Protection Act, 2023. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Permanently Delete',
          style: 'destructive',
          onPress: () => {
            Alert.alert('Account Deleted', 'Your data has been wiped.');
            navigation.replace('Auth');
          },
        },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', onPress: () => navigation.replace('Auth') },
    ]);
  };

  return (
    <View style={styles.container}>
      <Header
        title="Settings & Privacy"
        subtitle="Preferences & DPDP Compliance"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Commute Preferences */}
        <Text style={styles.sectionTitle}>PREFERENCES</Text>
        <Card>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>Ride Match Notifications</Text>
              <Text style={styles.settingSub}>Alert when high-overlap co-commuters publish trips</Text>
            </View>
            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{ false: COLORS.surfaceLight, true: COLORS.primary }}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>Precise GPS Telemetry</Text>
              <Text style={styles.settingSub}>Turn off to use approximate 500m fuzzy pickup zones</Text>
            </View>
            <Switch
              value={exactLocation}
              onValueChange={setExactLocation}
              trackColor={{ false: COLORS.surfaceLight, true: COLORS.primary }}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>Corporate Trust Circles</Text>
              <Text style={styles.settingSub}>Show profile to verified colleagues in Hinjewadi IT Park</Text>
            </View>
            <Switch
              value={corporateSharing}
              onValueChange={setCorporateSharing}
              trackColor={{ false: COLORS.surfaceLight, true: COLORS.primary }}
            />
          </View>
        </Card>

        {/* DPDP Act 2023 Compliance */}
        <Text style={styles.sectionTitle}>DATA PRIVACY & DPDP ACT COMPLIANCE</Text>
        <Card>
          <Text style={styles.dpdpNotice}>
            In compliance with India's Digital Personal Data Protection Act, 2023, you hold the right to access, rectify, and erase your personal telemetry and identity data.
          </Text>
          <Button
            title="Download My Personal Travel Data"
            variant="outline"
            size="sm"
            onPress={() => Alert.alert('Data Export', 'An encrypted JSON export will be emailed.')}
            style={{ marginTop: SPACING.sm }}
          />
        </Card>

        {/* Account actions */}
        <View style={styles.actions}>
          <Button
            title="Log Out"
            variant="secondary"
            onPress={handleLogout}
            style={{ marginBottom: SPACING.sm }}
          />
          <Button
            title="Delete Account & Erase Data"
            variant="danger"
            onPress={handleDeleteAccount}
          />
        </View>

        <Text style={styles.versionText}>Black Ship Platform v1.0.0 (Pune Build 2026)</Text>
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
  sectionTitle: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingLabel: {
    ...FONTS.semiBold,
    fontSize: 14,
  },
  settingSub: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
    paddingRight: 8,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.cardBorder,
    marginVertical: SPACING.sm,
  },
  dpdpNotice: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  actions: {
    marginTop: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  versionText: {
    ...FONTS.caption,
    textAlign: 'center',
    color: COLORS.textMuted,
    marginBottom: SPACING.xl,
  },
});
