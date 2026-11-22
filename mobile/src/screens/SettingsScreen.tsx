import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, Alert, TouchableOpacity } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';

export const SettingsScreen = ({ navigation }: any) => {
  const { colors, isDark, isWomenMode, toggleTheme, toggleWomenMode } = useTheme();
  const [notifications, setNotifications] = useState(true);
  const [exactLocation, setExactLocation] = useState(true);
  const [corporateSharing, setCorporateSharing] = useState(true);

  const handleDeleteAccount = () => {
    Alert.alert(
      'Erase Data & Delete Account (DPDP Act)?',
      'This will permanently delete your identity, saved commute corridors, and rating history from Black Ship in compliance with the Digital Personal Data Protection Act, 2023. This action is irreversible.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Permanently Erase',
          style: 'destructive',
          onPress: () => {
            Alert.alert('Account Erased', 'Your profile and travel telemetry have been wiped.');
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
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Settings & Privacy"
        subtitle="Preferences & India DPDP Act Compliance"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Appearance & Theme Selector */}
        <Text style={[styles.sectionHeading, { color: colors.textMuted }]}>APPEARANCE & THEME</Text>
        <Card style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>Dark Mode</Text>
              <Text style={[styles.settingSub, { color: colors.textSecondary }]}>
                {isDark
                  ? isWomenMode
                    ? '🌙 Pink Neon Night Theme Active'
                    : '🌙 Cosmic Dark Navy Active'
                  : isWomenMode
                    ? '☀️ Pink Neon Day Theme Active'
                    : '☀️ Clean Lavender Light Active'}
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.surfaceLight, true: colors.primary }}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>🌸 Dedicated Women Section</Text>
              <Text style={[styles.settingSub, { color: colors.textSecondary }]}>
                {isWomenMode
                  ? 'Pink Neon Theme & Verified Female Pools Active'
                  : 'Disabled (Standard Commute Theme)'}
              </Text>
            </View>
            <Switch
              value={isWomenMode}
              onValueChange={toggleWomenMode}
              trackColor={{ false: colors.surfaceLight, true: '#FF2680' }}
            />
          </View>
        </Card>

        {/* Commute Preferences */}
        <Text style={[styles.sectionHeading, { color: colors.textMuted }]}>COMMUTE PREFERENCES</Text>
        <Card style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>Corridor Match Alerts</Text>
              <Text style={[styles.settingSub, { color: colors.textSecondary }]}>
                Push notifications when high-overlap co-riders publish trips
              </Text>
            </View>
            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{ false: colors.surfaceLight, true: colors.primary }}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>High Precision Telemetry</Text>
              <Text style={[styles.settingSub, { color: colors.textSecondary }]}>
                Turn off to use privacy-preserving approximate 500m pickup spots
              </Text>
            </View>
            <Switch
              value={exactLocation}
              onValueChange={setExactLocation}
              trackColor={{ false: colors.surfaceLight, true: colors.primary }}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingLabel, { color: colors.textPrimary }]}>Corporate Trust Circles</Text>
              <Text style={[styles.settingSub, { color: colors.textSecondary }]}>
                Share trips with verified coworkers across Hinjewadi Phase 1, 2, 3
              </Text>
            </View>
            <Switch
              value={corporateSharing}
              onValueChange={setCorporateSharing}
              trackColor={{ false: colors.surfaceLight, true: colors.primary }}
            />
          </View>
        </Card>

        {/* DPDP Act 2023 Compliance */}
        <Text style={[styles.sectionHeading, { color: colors.textMuted }]}>
          DATA PRIVACY (INDIA DPDP ACT 2023)
        </Text>
        <Card style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
          <Text style={[styles.dpdpNotice, { color: colors.textSecondary }]}>
            In compliance with India's Digital Personal Data Protection Act, 2023, you hold the legal right to access, rectify, and permanently erase your personal telemetry and identity data.
          </Text>
          <Button
            title="Download Personal Travel Data (JSON)"
            variant="outline"
            size="sm"
            onPress={() => Alert.alert('Data Export Initiated', 'An encrypted export has been queued.')}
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
            title="Delete Account & Erase All Data"
            variant="danger"
            onPress={handleDeleteAccount}
          />
        </View>

        <Text style={[styles.versionText, { color: colors.textMuted }]}>
          White Ship Platform • v1.0.0 Production Release (Pan-India)
        </Text>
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
  sectionHeading: {
    ...FONTS.caption,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  settingLabel: {
    ...FONTS.semiBold,
    fontSize: 14,
  },
  settingSub: {
    ...FONTS.caption,
    fontSize: 11,
    marginTop: 2,
    paddingRight: 10,
  },
  divider: {
    height: 1,
    marginVertical: SPACING.sm,
  },
  dpdpNotice: {
    ...FONTS.caption,
    fontSize: 11,
    lineHeight: 18,
  },
  actions: {
    marginTop: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  versionText: {
    ...FONTS.caption,
    textAlign: 'center',
    fontSize: 11,
    marginBottom: SPACING.xxl,
  },
});
