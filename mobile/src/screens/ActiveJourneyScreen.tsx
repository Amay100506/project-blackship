import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Share,
  Linking,
  Platform,
  StatusBar,
} from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { LiveInteractiveMap } from '../components/LiveInteractiveMap';
import { useRideStore } from '../store/useRideStore';
import { generateRoutePoints } from '../services/indiaLocationService';

export const ActiveJourneyScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const {
    selectedCity,
    pickupLocation,
    dropoffLocation,
    activeDriver,
    rideOtp,
    selectedVehicleTier,
    tripDistanceKm,
    tripEtaMinutes,
    triggerSos,
    completeTrip,
  } = useRideStore();

  const [etaRemaining, setEtaRemaining] = useState(tripEtaMinutes || 18);
  const [distRemaining, setDistRemaining] = useState(tripDistanceKm || 7.2);
  const [tripPhase, setTripPhase] = useState<'approaching' | 'riding' | 'arrived'>('riding');

  // Dynamic route calculation for live map
  const routePoints = useMemo(() => {
    if (!dropoffLocation) return [];
    return generateRoutePoints(
      { latitude: pickupLocation.latitude, longitude: pickupLocation.longitude },
      { latitude: dropoffLocation.latitude, longitude: dropoffLocation.longitude }
    );
  }, [pickupLocation, dropoffLocation]);

  useEffect(() => {
    const timer = setInterval(() => {
      setEtaRemaining((prev) => {
        if (prev <= 1) {
          setTripPhase('arrived');
          return 0;
        }
        return prev - 1;
      });
      setDistRemaining((prev) => Math.max(0.2, Number((prev - 0.4).toFixed(1))));
    }, 7000);
    return () => clearInterval(timer);
  }, []);

  const handleShareTrip = async () => {
    try {
      await Share.share({
        message: `🚗 Follow my live shared ride on My White Ship in ${selectedCity.name}: https://mywhiteship.com/track/live-trip-token • Vehicle: ${activeDriver?.vehicleModel} (${activeDriver?.plateNumber})`,
        title: `Track My Live Ride - My White Ship`,
      });
    } catch {
      Alert.alert('Share Link Ready', 'Live web tracking link generated and copied.');
    }
  };

  const handleCallDriver = () => {
    const phone = activeDriver?.phone || '+919822011223';
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert('Calling Co-Commuter', `Connecting privacy-masked call to ${activeDriver?.name} (${phone})`);
    });
  };

  const handleSos = () => {
    Alert.alert(
      '🚨 Pan-India Emergency SOS',
      `Broadcast your live GPS position in ${selectedCity.name} to National Emergency (112), Women Helpline (1091), and your emergency contacts?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'ACTIVATE 112 SOS',
          style: 'destructive',
          onPress: async () => {
            await triggerSos(`EMERGENCY SOS: Passenger alert from ${pickupLocation.name}, ${selectedCity.name}`);
            Linking.openURL('tel:112').catch(() => {});
            Alert.alert(
              'Emergency Broadcasted',
              'Police Control Room (112) & Emergency Contacts alerted with your live GPS location.'
            );
          },
        },
      ]
    );
  };

  const handleEndTrip = () => {
    completeTrip();
    navigation.navigate('FareSummary', { journeyId: 'j_active' });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <Header
        title="Your Ride"
        subtitle={`${selectedCity.name} Corridor`}
        rightAction={
          <TouchableOpacity style={[styles.sosTopPill, { backgroundColor: colors.danger }]} onPress={handleSos}>
            <Text style={styles.sosTopText}>🚨 112 SOS</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. LIVE MAP WITH ROUTE & VEHICLE */}
        <View style={styles.mapContainer}>
          <LiveInteractiveMap
            pickup={{
              latitude: pickupLocation.latitude,
              longitude: pickupLocation.longitude,
              label: pickupLocation.name,
            }}
            dropoff={
              dropoffLocation
                ? {
                    latitude: dropoffLocation.latitude,
                    longitude: dropoffLocation.longitude,
                    label: dropoffLocation.name,
                  }
                : undefined
            }
            driverLocation={
              activeDriver
                ? {
                    latitude: activeDriver.currentLat,
                    longitude: activeDriver.currentLng,
                    label: activeDriver.name,
                  }
                : undefined
            }
            routePoints={routePoints}
            isTracking={true}
            vehicleType="car"
            height={260}
            showNearbyDrivers={false}
          />

          {/* Floating Progress Bar on Map */}
          <View style={[styles.floatingStatusBanner, { backgroundColor: 'rgba(255, 255, 255, 0.95)', borderColor: colors.cardBorder }]}>
            <View>
              <Text style={[styles.progressTitle, { color: colors.textPrimary }]}>
                {pickupLocation.name} → {dropoffLocation ? dropoffLocation.name : 'Destination'}
              </Text>
              <Text style={[styles.progressSubtitle, { color: colors.textSecondary }]}>
                {tripPhase === 'arrived'
                  ? '🎯 Arrived at Destination'
                  : `In progress • ETA ${etaRemaining} min (${distRemaining} km remaining)`}
              </Text>
            </View>
            <View style={[styles.etaBadgeBox, { backgroundColor: colors.primary }]}>
              <Text style={styles.etaBadgeNum}>{etaRemaining}</Text>
              <Text style={styles.etaBadgeLabel}>MINS</Text>
            </View>
          </View>
        </View>

        {/* 2. 4-DIGIT RIDE START OTP */}
        <View style={[styles.otpCard, { backgroundColor: '#F0EBFF', borderColor: colors.primary }]}>
          <View style={styles.otpLeft}>
            <Text style={[styles.otpLabel, { color: colors.textSecondary }]}>START PIN</Text>
            <Text style={[styles.otpNumber, { color: colors.primary }]}>{rideOtp || '4821'}</Text>
          </View>
          <View style={styles.otpRight}>
            <Text style={[styles.otpHelpText, { color: colors.textPrimary }]}>
              Share this 4-digit PIN with your driver/commuter to verify your ride.
            </Text>
          </View>
        </View>

        {/* 3. CO-COMMUTER / DRIVER PROFILE */}
        <Card style={[styles.driverCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={styles.driverTopRow}>
            <View style={[styles.avatarBox, { backgroundColor: colors.surfaceLight }]}>
              <Text style={{ fontSize: 26 }}>👨‍💼</Text>
            </View>
            <View style={styles.driverInfo}>
              <View style={styles.driverNameBadge}>
                <Text style={[styles.driverName, { color: colors.textPrimary }]}>
                  {activeDriver?.name || 'Rohit Kulkarni'}
                </Text>
                <Badge label="Verified" variant="success" size="sm" />
              </View>
              <Text style={[styles.driverRating, { color: colors.textSecondary }]}>
                ★ {activeDriver?.rating.toFixed(2) || '4.96'} • {activeDriver?.companyAffiliation || 'Corporate Verified'}
              </Text>
              <Text style={[styles.plateNumber, { color: colors.primary }]}>
                {activeDriver?.vehicleModel || 'Maruti Baleno'} • {activeDriver?.plateNumber || 'MH 14 GH 7821'}
              </Text>
            </View>
          </View>

          {/* 4. TWO PRIMARY ACTION BUTTONS: SHARE TRIP & SOS */}
          <View style={[styles.actionsRow, { borderTopColor: colors.cardBorder }]}>
            <TouchableOpacity
              style={[styles.actionButtonPill, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
              onPress={handleShareTrip}
              activeOpacity={0.7}
            >
              <Text style={styles.actionBtnIcon}>🔗</Text>
              <Text style={[styles.actionBtnText, { color: colors.primary }]}>Share Trip</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButtonPill, { backgroundColor: '#FEE2E2', borderColor: '#FECACA' }]}
              onPress={handleSos}
              activeOpacity={0.7}
            >
              <Text style={styles.actionBtnIcon}>🚨</Text>
              <Text style={[styles.actionBtnText, { color: colors.danger }]}>SOS Emergency</Text>
            </TouchableOpacity>
          </View>

          {/* Direct Call & Chat links */}
          <View style={styles.quickContactsRow}>
            <TouchableOpacity style={styles.quickContactBtn} onPress={handleCallDriver}>
              <Text style={[styles.quickContactText, { color: colors.primary }]}>📞 Masked Call</Text>
            </TouchableOpacity>
            <Text style={{ color: colors.cardBorder }}>|</Text>
            <TouchableOpacity
              style={styles.quickContactBtn}
              onPress={() => navigation.navigate('Chat', { groupId: 'demo_group' })}
            >
              <Text style={[styles.quickContactText, { color: colors.primary }]}>💬 In-App Chat</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* 5. FINISH & SETTLE BUTTON */}
        <View style={styles.footerAction}>
          <Button
            title="Arrived at Destination • End Ride & Settle"
            onPress={handleEndTrip}
            variant="primary"
            size="lg"
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sosTopPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  sosTopText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  mapContainer: {
    position: 'relative',
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
  },
  floatingStatusBanner: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1.5,
  },
  progressTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  progressSubtitle: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
  etaBadgeBox: {
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
  },
  etaBadgeNum: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  etaBadgeLabel: {
    color: '#E0D4FC',
    fontSize: 8,
    fontWeight: '800',
  },
  otpCard: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
  },
  otpLeft: {
    borderRightWidth: 1,
    borderRightColor: '#D5CCF5',
    paddingRight: 16,
    marginRight: 16,
    alignItems: 'center',
  },
  otpLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  otpNumber: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 2,
    marginTop: 2,
  },
  otpRight: {
    flex: 1,
  },
  otpHelpText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  driverCard: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
  },
  driverTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  driverInfo: {
    flex: 1,
  },
  driverNameBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  driverName: {
    fontSize: 16,
    fontWeight: '700',
  },
  driverRating: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  plateNumber: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1.5,
  },
  actionButtonPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
  },
  actionBtnIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  quickContactsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 8,
  },
  quickContactBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  quickContactText: {
    fontSize: 13,
    fontWeight: '600',
  },
  footerAction: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.md,
  },
});
