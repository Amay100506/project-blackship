import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { useRideStore } from '../store/useRideStore';

export const UserProfileScreen = ({ navigation }: any) => {
  const { colors, isDark, toggleTheme } = useTheme();
  const { currentUser, logout } = useRideStore();

  const user = currentUser?.name ? currentUser : {
    name: 'Verified Commuter',
    phone: '+91 98200 00000',
    email: 'commuter@whiteship.in',
    age: 26,
    profession: 'Software Engineer',
    gender: 'male' as const,
    avg_rating: 5.0,
    total_rides: 1,
    is_verified: true,
    preferred_vehicle: 'cab' as const,
    home_address: 'Wakad, Pune',
    work_address: 'Hinjewadi Phase 3, Pune',
  };

  const handleLogout = () => {
    logout();
    navigation.reset({
      index: 0,
      routes: [{ name: 'Auth' }],
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Profile & Trust"
        subtitle="Manage Account & Verification Dossier"
        rightAction={
          <TouchableOpacity
            style={[styles.settingsBtn, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
            onPress={() => navigation.navigate('Settings')}
          >
            <Text style={{ fontSize: 16 }}>⚙️</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Dossier Hero */}
        <Card variant="highlight" style={[styles.profileCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>{user.name?.[0] || 'C'}</Text>
          </View>
          <View style={styles.nameRow}>
            <Text style={[styles.name, { color: colors.textPrimary }]}>{user.name}</Text>
            {user.is_verified && <Text style={[styles.verifiedTick, { color: colors.success }]}> ✓</Text>}
          </View>
          <Text style={[styles.phone, { color: colors.textSecondary }]}>{user.phone}</Text>
          {user.email ? (
            <Text style={[styles.email, { color: colors.textMuted }]}>{user.email}</Text>
          ) : null}

          {/* Profession & Demographics Pill Box */}
          <View style={[styles.demographicsBox, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
            <Text style={[styles.demographicsText, { color: colors.textPrimary }]}>
              💼 {user.profession || 'Corporate Professional'}
            </Text>
            <Text style={[styles.demographicsSub, { color: colors.textSecondary }]}>
              🎂 {user.age ? `${user.age} yrs` : '20s'} • {user.gender === 'female' ? 'Female' : user.gender === 'male' ? 'Male' : 'Commuter'}
            </Text>
          </View>

          <View style={styles.badgeRow}>
            <Badge label="PHONE OTP VERIFIED" variant="success" />
            <Badge label="IDENTITY VERIFIED" variant="primary" />
          </View>
        </Card>

        {/* Reputation Metric Tiles */}
        <View style={styles.statsRow}>
          <Card style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <Text style={[styles.statVal, { color: colors.warning }]}>★ {user.avg_rating || '4.9'}</Text>
            <Text style={[styles.statLbl, { color: colors.textMuted }]}>REPUTATION</Text>
          </Card>
          <Card style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <Text style={[styles.statVal, { color: colors.textPrimary }]}>{user.total_rides || '42'}</Text>
            <Text style={[styles.statLbl, { color: colors.textMuted }]}>SHARED RIDES</Text>
          </Card>
          <Card style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <Text style={[styles.statVal, { color: colors.success }]}>100%</Text>
            <Text style={[styles.statLbl, { color: colors.textMuted }]}>RELIABILITY</Text>
          </Card>
        </View>

        {/* Regular Commute Corridors */}
        <Text style={[styles.sectionHeading, { color: colors.textMuted }]}>SAVED COMMUTE HUBS</Text>
        <Card style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
          <View style={styles.addressItem}>
            <Text style={styles.addrIcon}>🏠</Text>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={[styles.addrTitle, { color: colors.textPrimary }]}>Home Base</Text>
              <Text style={[styles.addrText, { color: colors.textSecondary }]}>{user.home_address || 'Wakad Chowk, Pune'}</Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

          <View style={styles.addressItem}>
            <Text style={styles.addrIcon}>🏢</Text>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={[styles.addrTitle, { color: colors.textPrimary }]}>Workplace Hub</Text>
              <Text style={[styles.addrText, { color: colors.textSecondary }]}>
                {user.work_address || 'TCS Sahyadri Park, Hinjewadi Phase 3'}
              </Text>
            </View>
          </View>
        </Card>

        {/* Quick Hub Navigation Cards */}
        <Text style={[styles.sectionHeading, { color: colors.textMuted }]}>TRUST & SECURITY</Text>
        <Card
          style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}
          onPress={() => navigation.navigate('Verification')}
        >
          <View style={styles.navRow}>
            <Text style={[styles.navLabel, { color: colors.textPrimary }]}>🛡️ Verification Center</Text>
            <Badge label="TIER 3 (GOVT + CORP)" variant="success" />
          </View>
        </Card>

        <Card
          style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}
          onPress={() => navigation.navigate('SafetyCentre')}
        >
          <View style={styles.navRow}>
            <Text style={[styles.navLabel, { color: colors.textPrimary }]}>🚨 Safety Centre & Emergency SOS</Text>
            <Text style={[styles.navArrow, { color: colors.textMuted }]}>›</Text>
          </View>
        </Card>

        <Card
          style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}
          onPress={() => navigation.navigate('Communities')}
        >
          <View style={styles.navRow}>
            <Text style={[styles.navLabel, { color: colors.textPrimary }]}>👥 Communities & Trust Circles</Text>
            <Text style={[styles.navArrow, { color: colors.textMuted }]}>›</Text>
          </View>
        </Card>

        <Card
          style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}
          onPress={() => navigation.navigate('Settings')}
        >
          <View style={styles.navRow}>
            <Text style={[styles.navLabel, { color: colors.textPrimary }]}>⚙️ Settings & DPDP Privacy</Text>
            <Text style={[styles.navArrow, { color: colors.textMuted }]}>›</Text>
          </View>
        </Card>

        {/* LOG OUT / SWITCH ACCOUNT BUTTON */}
        <TouchableOpacity
          style={[styles.logoutBtn, { backgroundColor: '#FEE2E2', borderColor: '#FECACA' }]}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Text style={styles.logoutBtnText}>🚪 Log Out / Change Profile</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  demographicsBox: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginTop: 10,
    marginBottom: 6,
  },
  demographicsText: {
    fontSize: 13,
    fontWeight: '800',
  },
  demographicsSub: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  logoutBtn: {
    marginTop: 18,
    paddingVertical: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutBtnText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '800',
  },
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  profileCard: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
    borderRadius: RADIUS.xl,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  avatarText: {
    fontSize: 28,
    color: '#FFF',
    fontWeight: '800',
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
    fontSize: 16,
    fontWeight: '800',
  },
  phone: {
    ...FONTS.caption,
    marginTop: 2,
  },
  email: {
    ...FONTS.caption,
    marginTop: 1,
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
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  statVal: {
    ...FONTS.bold,
    fontSize: 16,
  },
  statLbl: {
    ...FONTS.caption,
    fontSize: 9,
    fontWeight: '700',
    marginTop: 2,
  },
  sectionHeading: {
    ...FONTS.caption,
    fontSize: 11,
    fontWeight: '800',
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
    fontSize: 11,
    marginTop: 2,
  },
  divider: {
    height: 1,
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
    fontSize: 20,
  },
});
