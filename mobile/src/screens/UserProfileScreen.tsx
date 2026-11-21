import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { useRideStore } from '../store/useRideStore';

export const UserProfileScreen = ({ navigation }: any) => {
  const { currentUser } = useRideStore();

  const user = currentUser || {
    name: 'Rahul Sharma',
    phone: '+919820011001',
    email: 'rahul.sharma@tcs.com',
    avg_rating: 4.9,
    total_rides: 42,
    is_verified: true,
    preferred_vehicle: 'cab',
    home_address: 'Wakad Chowk, Pune',
    work_address: 'TCS Sahyadri Park, Hinjewadi Phase 3',
  };

  return (
    <View style={styles.container}>
      <Header
        title="Profile"
        subtitle="Manage Account & Verification"
        rightAction={
          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={() => navigation.navigate('Settings')}
          >
            <Text style={{ fontSize: 18 }}>⚙️</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Card */}
        <Card variant="highlight" style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user.name?.[0] || 'R'}</Text>
          </View>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{user.name}</Text>
            {user.is_verified && <Text style={styles.verifiedTick}> ✓</Text>}
          </View>
          <Text style={styles.phone}>{user.phone}</Text>
          <Text style={styles.email}>{user.email || 'corporate.user@tcs.com'}</Text>

          <View style={styles.badgeRow}>
            <Badge label="PHONE VERIFIED" variant="success" />
            <Badge label="IDENTITY VERIFIED" variant="primary" />
          </View>
        </Card>

        {/* Reputation Stats */}
        <View style={styles.statsRow}>
          <Card style={styles.statCard}>
            <Text style={styles.statVal}>★ {user.avg_rating || '4.9'}</Text>
            <Text style={styles.statLbl}>RATING</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={styles.statVal}>{user.total_rides || '42'}</Text>
            <Text style={styles.statLbl}>SHARED RIDES</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={[styles.statVal, { color: COLORS.success }]}>100%</Text>
            <Text style={styles.statLbl}>RELIABILITY</Text>
          </Card>
        </View>

        {/* Regular Commute Addresses */}
        <Text style={styles.sectionTitle}>SAVED COMMUTE CORRIDORS</Text>
        <Card>
          <View style={styles.addressItem}>
            <Text style={styles.addrIcon}>🏠</Text>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.addrTitle}>Home</Text>
              <Text style={styles.addrText}>{user.home_address || 'Wakad Chowk, Pune'}</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.addressItem}>
            <Text style={styles.addrIcon}>🏢</Text>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.addrTitle}>Office</Text>
              <Text style={styles.addrText}>
                {user.work_address || 'TCS Sahyadri Park, Hinjewadi Phase 3'}
              </Text>
            </View>
          </View>
        </Card>

        {/* Quick Hub Navigation */}
        <Text style={styles.sectionTitle}>SECURITY & PRIVACY</Text>
        <Card onPress={() => navigation.navigate('Verification')}>
          <View style={styles.navRow}>
            <Text style={styles.navLabel}>🛡️ Verification Center</Text>
            <Badge label="LEVEL 3" variant="success" />
          </View>
        </Card>
        <Card onPress={() => navigation.navigate('SafetyCentre')}>
          <View style={styles.navRow}>
            <Text style={styles.navLabel}>🚨 Safety Centre & Emergency SOS</Text>
            <Text style={styles.navArrow}>›</Text>
          </View>
        </Card>
        <Card onPress={() => navigation.navigate('Communities')}>
          <View style={styles.navRow}>
            <Text style={styles.navLabel}>👥 Communities & Trust Circles</Text>
            <Text style={styles.navArrow}>›</Text>
          </View>
        </Card>
        <Card onPress={() => navigation.navigate('Settings')}>
          <View style={styles.navRow}>
            <Text style={styles.navLabel}>⚙️ Settings & DPDP Data Privacy</Text>
            <Text style={styles.navArrow}>›</Text>
          </View>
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
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: SPACING.md,
  },
  profileCard: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  avatarText: {
    fontSize: 26,
    color: COLORS.white,
    fontWeight: '700',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    ...FONTS.bold,
    fontSize: 18,
  },
  verifiedTick: {
    color: COLORS.success,
    fontSize: 16,
    fontWeight: '700',
  },
  phone: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  email: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: SPACING.md,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: SPACING.xs,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  statVal: {
    ...FONTS.bold,
    fontSize: 16,
  },
  statLbl: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontSize: 9,
    marginTop: 2,
  },
  sectionTitle: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  addressItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addrIcon: {
    fontSize: 20,
  },
  addrTitle: {
    ...FONTS.semiBold,
    fontSize: 14,
  },
  addrText: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.cardBorder,
    marginVertical: SPACING.sm,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  navLabel: {
    ...FONTS.medium,
    fontSize: 14,
  },
  navArrow: {
    color: COLORS.textMuted,
    fontSize: 20,
  },
});
