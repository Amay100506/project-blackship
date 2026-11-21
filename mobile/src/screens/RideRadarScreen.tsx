import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';

const RADAR_ITEMS = [
  {
    id: 'radar_1',
    user: 'Pooja Kulkarni',
    rating: 4.85,
    verified: true,
    pickup: 'Wakad Bridge / Datta Mandir',
    destination: 'Hinjewadi Phase 1 (Infosys Circle)',
    departure: 'Leaving in 12 mins',
    vehicle: 'Auto',
    seats: 1,
    estFare: 60,
    overlap: '94% Route Overlap',
    detour: '2m detour',
  },
  {
    id: 'radar_2',
    user: 'Amit Joshi',
    rating: 4.9,
    verified: true,
    pickup: 'Wakad Chowk Bus Stand',
    destination: 'Hinjewadi Phase 2 (Wipro)',
    departure: 'Leaving in 18 mins',
    vehicle: 'Cab',
    seats: 2,
    estFare: 110,
    overlap: '89% Route Overlap',
    detour: '4m detour',
  },
  {
    id: 'radar_3',
    user: 'Sneha Patil',
    rating: 5.0,
    verified: true,
    pickup: 'Baner High Street',
    destination: 'Hinjewadi Phase 3 (Megapolis)',
    departure: 'Leaving in 25 mins',
    vehicle: 'Car',
    seats: 3,
    estFare: 90,
    overlap: '82% Route Overlap',
    detour: '5m detour',
  },
];

const TIME_FILTERS = ['All', 'Departing Now', 'Within 15m', 'Within 30m'];
const VEHICLE_FILTERS = ['All', 'Cab', 'Auto', 'Bike', 'Car'];

export const RideRadarScreen = ({ navigation }: any) => {
  const [activeTime, setActiveTime] = useState('All');
  const [activeVehicle, setActiveVehicle] = useState('All');

  return (
    <View style={styles.container}>
      <Header
        title="Ride Radar"
        subtitle="Live Commuter Corridors in Pune"
        onBack={() => navigation.goBack()}
      />

      {/* Map Radar Visual Container */}
      <View style={styles.radarMapBox}>
        <View style={styles.radarPulseCircle3} />
        <View style={styles.radarPulseCircle2} />
        <View style={styles.radarPulseCircle1} />
        <View style={styles.centerRadarDot}>
          <Text style={{ fontSize: 16 }}>📍</Text>
        </View>

        {/* Nearby Pins */}
        <View style={[styles.radarPin, { top: 40, left: 60 }]}>
          <Text style={styles.pinLabel}>🛺 Pooja (12m)</Text>
        </View>
        <View style={[styles.radarPin, { bottom: 50, right: 70 }]}>
          <Text style={styles.pinLabel}>🚕 Amit (18m)</Text>
        </View>
        <View style={[styles.radarPin, { top: 70, right: 40 }]}>
          <Text style={styles.pinLabel}>🚗 Sneha (25m)</Text>
        </View>

        <View style={styles.privacyNotice}>
          <Text style={styles.privacyText}>
            🔒 Approximate pickup radius shown for co-commuter privacy
          </Text>
        </View>
      </View>

      {/* Filters */}
      <View style={styles.filterSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
          {TIME_FILTERS.map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setActiveTime(t)}
              style={[styles.filterChip, activeTime === t && styles.activeFilterChip]}
            >
              <Text
                style={[styles.filterText, activeTime === t && styles.activeFilterText]}
              >
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Results List */}
      <ScrollView contentContainerStyle={styles.listContent}>
        {RADAR_ITEMS.map((item) => (
          <Card key={item.id}>
            <View style={styles.cardHeader}>
              <View>
                <View style={styles.row}>
                  <Text style={styles.userName}>{item.user}</Text>
                  {item.verified && <Text style={styles.check}> ✓</Text>}
                </View>
                <Text style={styles.userSub}>★ {item.rating} • {item.vehicle}</Text>
              </View>
              <Badge label={item.departure} variant="warning" />
            </View>

            <View style={styles.routeBox}>
              <Text style={styles.pickupText}>📍 From: {item.pickup}</Text>
              <Text style={styles.destText}>🏁 To: {item.destination}</Text>
            </View>

            <View style={styles.metaRow}>
              <Badge label={item.overlap} variant="success" />
              <Text style={styles.detourText}>{item.detour}</Text>
              <Text style={styles.fareHighlight}>₹{item.estFare} / person</Text>
            </View>

            <Button
              title="Request to Coordinate"
              onPress={() => navigation.navigate('JoinRequest', { item })}
              size="sm"
              style={{ marginTop: SPACING.sm }}
            />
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
  radarMapBox: {
    height: 180,
    backgroundColor: COLORS.surface,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  radarPulseCircle1: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.4)',
  },
  radarPulseCircle2: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.25)',
  },
  radarPulseCircle3: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.12)',
  },
  centerRadarDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarPin: {
    position: 'absolute',
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
  },
  pinLabel: {
    ...FONTS.caption,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  privacyNotice: {
    position: 'absolute',
    bottom: 6,
  },
  privacyText: {
    ...FONTS.caption,
    fontSize: 10,
    color: COLORS.textMuted,
  },
  filterSection: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  filterRow: {
    flexDirection: 'row',
  },
  filterChip: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginRight: 8,
  },
  activeFilterChip: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  activeFilterText: {
    color: COLORS.white,
  },
  listContent: {
    padding: SPACING.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userName: {
    ...FONTS.semiBold,
    fontSize: 15,
  },
  check: {
    color: COLORS.success,
    fontWeight: '700',
  },
  userSub: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  routeBox: {
    backgroundColor: COLORS.surfaceLight,
    padding: SPACING.sm,
    borderRadius: RADIUS.sm,
    marginVertical: SPACING.xs,
  },
  pickupText: {
    ...FONTS.regular,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  destText: {
    ...FONTS.regular,
    fontSize: 13,
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  detourText: {
    ...FONTS.caption,
    color: COLORS.warning,
  },
  fareHighlight: {
    ...FONTS.bold,
    color: COLORS.success,
    fontSize: 15,
  },
});
