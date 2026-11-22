import React, { useState, useEffect, useMemo, useRef } from 'react';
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
import { LiveInteractiveMap, MapCoordinate } from '../components/LiveInteractiveMap';
import { useRideStore } from '../store/useRideStore';
import { generateRoutePoints, calculateDistanceKm, calculateEtaMinutes } from '../services/indiaLocationService';
import { realtimeService } from '../services/realtimeService';
import { deviceLocationService, DeviceLocationData } from '../services/deviceLocationService';
import { streamDriverTelemetryToFirestore } from '../services/firebase';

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
    userLiveLocation,
    setUserLiveLocation,
    currentTripId,
  } = useRideStore();

  const [trackingSource, setTrackingSource] = useState<'device_gps' | 'simulation'>('device_gps');
  const [gpsLocked, setGpsLocked] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);

  const [etaRemaining, setEtaRemaining] = useState(tripEtaMinutes || 18);
  const [distRemaining, setDistRemaining] = useState(tripDistanceKm || 7.2);
  const [liveSpeed, setLiveSpeed] = useState(0);
  const [tripProgressPct, setTripProgressPct] = useState(0);
  const [tripPhase, setTripPhase] = useState<'approaching' | 'riding' | 'arrived'>('approaching');
  const [driverCoord, setDriverCoord] = useState<MapCoordinate>({
    latitude: activeDriver?.currentLat || pickupLocation.latitude - 0.004,
    longitude: activeDriver?.currentLng || pickupLocation.longitude - 0.003,
    bearing: 45,
    speed: 0,
  });

  // Dynamic route coordinates calculation
  const routePoints = useMemo(() => {
    if (!dropoffLocation) return [];
    return generateRoutePoints(
      { latitude: pickupLocation.latitude, longitude: pickupLocation.longitude },
      { latitude: dropoffLocation.latitude, longitude: dropoffLocation.longitude }
    );
  }, [pickupLocation, dropoffLocation]);

  // Real-time tracking from Device Live GPS or Simulated Stream
  useEffect(() => {
    realtimeService.connect('group_active_1');

    let stopDeviceGps: (() => void) | null = null;

    if (trackingSource === 'device_gps') {
      deviceLocationService
        .startLiveTracking(
          (loc) => {
            setGpsLocked(true);
            setGpsAccuracy(loc.accuracy);
            setLiveSpeed(loc.speedKmh);
            setUserLiveLocation(loc);

            setDriverCoord({
              latitude: loc.latitude,
              longitude: loc.longitude,
              bearing: loc.heading ?? 0,
              speed: loc.speedKmh,
            });

            // Broadcast telemetry for other passengers & Cloud Firestore
            realtimeService.broadcastLocation({
              latitude: loc.latitude,
              longitude: loc.longitude,
              speedKmh: loc.speedKmh,
              bearing: loc.heading ?? 0,
            });

            if (currentTripId) {
              streamDriverTelemetryToFirestore(currentTripId, {
                latitude: loc.latitude,
                longitude: loc.longitude,
                bearing: loc.heading ?? 0,
                speedKmh: loc.speedKmh,
              }).catch(() => null);
            }

            // Live recalculate distance to destination
            if (dropoffLocation) {
              const remDist = calculateDistanceKm(
                loc.latitude,
                loc.longitude,
                dropoffLocation.latitude,
                dropoffLocation.longitude
              );
              setDistRemaining(remDist);
              setEtaRemaining(calculateEtaMinutes(remDist));

              if (remDist < 0.1) {
                setTripPhase('arrived');
                setTripProgressPct(100);
              } else {
                setTripPhase('riding');
                if (tripDistanceKm > 0) {
                  const progress = Math.min(
                    98,
                    Math.max(5, Math.round(((tripDistanceKm - remDist) / tripDistanceKm) * 100))
                  );
                  setTripProgressPct(progress);
                }
              }
            }
          },
          { timeInterval: 1200, distanceInterval: 2 }
        )
        .then((unsub) => {
          stopDeviceGps = unsub;
        });
    } else {
      // Simulation mode
      setGpsLocked(false);
      if (routePoints && routePoints.length > 1) {
        realtimeService.startRideTrackingSimulation(routePoints, (tick) => {
          setDriverCoord({
            latitude: tick.latitude,
            longitude: tick.longitude,
            bearing: tick.bearing,
            speed: tick.speedKmh,
          });
          setDistRemaining(tick.distanceRemainingKm);
          setEtaRemaining(tick.etaMinutes);
          setLiveSpeed(tick.speedKmh);
          setTripProgressPct(tick.progressPct);
          setTripPhase(tick.phase);
        });
      }
    }

    // Subscribe to incoming network telemetry
    const unsubTelemetry = realtimeService.on('DRIVER_TELEMETRY', (data: any) => {
      if (data && data.latitude && data.longitude && trackingSource === 'simulation') {
        setDriverCoord({
          latitude: data.latitude,
          longitude: data.longitude,
          bearing: data.bearing || 0,
          speed: data.speedKmh || 38,
        });
      }
    });

    return () => {
      if (stopDeviceGps) stopDeviceGps();
      deviceLocationService.stopLiveTracking();
      realtimeService.stopSimulation();
      unsubTelemetry();
    };
  }, [trackingSource, routePoints, dropoffLocation, tripDistanceKm]);

  const handleShareTrip = async () => {
    try {
      await Share.share({
        message: `🚗 Follow my live shared ride on White Ship in ${selectedCity.name}: https://whiteship.app/track/live-trip-token • Vehicle: ${activeDriver?.vehicleModel} (${activeDriver?.plateNumber}) • Live Speed: ${liveSpeed} km/h`,
        title: `Track My Live Ride - White Ship`,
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
            realtimeService.broadcastLocation({
              latitude: driverCoord.latitude,
              longitude: driverCoord.longitude,
              speedKmh: liveSpeed,
              bearing: driverCoord.bearing,
            });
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
    realtimeService.stopSimulation();
    completeTrip();
    navigation.navigate('FareSummary', { journeyId: 'j_active' });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <Header
        title="Live Ride Tracking"
        subtitle={`${selectedCity.name} Corridor • Real-Time Stream`}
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
        {/* Tracking Mode Pill Selector (Uber-style Device Live GPS vs Simulation) */}
        <View style={styles.trackingModeRow}>
          <TouchableOpacity
            style={[
              styles.trackingModePill,
              trackingSource === 'device_gps' && { backgroundColor: colors.primary, borderColor: colors.primary },
            ]}
            onPress={() => setTrackingSource('device_gps')}
          >
            <Text
              style={[
                styles.trackingModePillText,
                { color: trackingSource === 'device_gps' ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              📡 Device Live GPS {gpsLocked ? '🟢' : '⚪'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.trackingModePill,
              trackingSource === 'simulation' && { backgroundColor: colors.primary, borderColor: colors.primary },
            ]}
            onPress={() => setTrackingSource('simulation')}
          >
            <Text
              style={[
                styles.trackingModePillText,
                { color: trackingSource === 'simulation' ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              ⚡ Simulated Route
            </Text>
          </TouchableOpacity>
        </View>

        {/* 1. LIVE MAP WITH REAL-TIME VEHICLE TELEMETRY */}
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
            driverLocation={driverCoord}
            userLocation={userLiveLocation ? { latitude: userLiveLocation.latitude, longitude: userLiveLocation.longitude } : undefined}
            routePoints={routePoints}
            isTracking={true}
            followDriver={true}
            vehicleType={selectedVehicleTier as any || 'car'}
            height={290}
            showNearbyDrivers={false}
          />

          {/* Floating Progress Bar on Map */}
          <View style={[styles.floatingStatusBanner, { backgroundColor: 'rgba(255, 255, 255, 0.96)', borderColor: colors.cardBorder }]}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <View style={styles.liveIndicatorRow}>
                <View style={[styles.livePulseDot, { backgroundColor: gpsLocked ? '#26B887' : '#5426C9' }]} />
                <Text style={[styles.liveStatusText, { color: colors.primary }]}>
                  {trackingSource === 'device_gps'
                    ? gpsLocked
                      ? `LIVE GPS TRACKING • ±${gpsAccuracy ? Math.round(gpsAccuracy) : 4}m`
                      : 'ACQUIRING DEVICE GPS...'
                    : tripPhase === 'approaching'
                    ? 'DRIVER APPROACHING PICKUP'
                    : tripPhase === 'arrived'
                    ? 'ARRIVED AT DESTINATION'
                    : 'LIVE SIMULATED IN PROGRESS'}
                </Text>
              </View>
              <Text style={[styles.progressTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                {pickupLocation.name} → {dropoffLocation ? dropoffLocation.name : 'Destination'}
              </Text>
              <Text style={[styles.progressSubtitle, { color: colors.textSecondary }]}>
                {tripPhase === 'arrived'
                  ? '🎯 Arrived at Destination'
                  : `Speed: ${liveSpeed} km/h • ${distRemaining} km remaining`}
              </Text>
            </View>
            <View style={[styles.etaBadgeBox, { backgroundColor: colors.primary }]}>
              <Text style={styles.etaBadgeNum}>{etaRemaining}</Text>
              <Text style={styles.etaBadgeLabel}>MINS</Text>
            </View>
          </View>
        </View>

        {/* Real-time Progress Bar */}
        <View style={[styles.progressTrack, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
          <View
            style={[
              styles.progressBarFill,
              { width: `${Math.max(5, tripProgressPct)}%`, backgroundColor: colors.primary },
            ]}
          />
        </View>

        {/* 2. 4-DIGIT RIDE START OTP */}
        <View style={[styles.otpCard, { backgroundColor: '#F0EBFF', borderColor: colors.primary }]}>
          <View style={styles.otpLeft}>
            <Text style={[styles.otpLabel, { color: colors.textSecondary }]}>START PIN</Text>
            <Text style={[styles.otpNumber, { color: colors.primary }]}>{rideOtp || '4821'}</Text>
          </View>
          <View style={styles.otpRight}>
            <Text style={[styles.otpHelpText, { color: colors.textPrimary }]}>
              Share this 4-digit PIN with your driver to verify your identity and start trip tracking.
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
              onPress={() => navigation.navigate('Chat', { groupId: 'group_active_1' })}
            >
              <Text style={[styles.quickContactText, { color: colors.primary }]}>💬 Live Chat (2)</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* 5. FINISH & SETTLE BUTTON */}
        <View style={styles.footerAction}>
          <Button
            title={tripPhase === 'arrived' ? '🎯 Destination Reached • Settle Fare' : 'End Ride & Settle Fare'}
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
  trackingModeRow: {
    flexDirection: 'row',
    marginHorizontal: SPACING.lg,
    marginTop: 8,
    marginBottom: 4,
    gap: 8,
  },
  trackingModePill: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#EAE5F3',
    backgroundColor: '#FFFFFF',
  },
  trackingModePillText: {
    fontSize: 11,
    fontWeight: '700',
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
    borderWidth: 1,
    ...SHADOWS.md,
  },
  liveIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  livePulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#26B887',
    marginRight: 6,
  },
  liveStatusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  progressTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  progressSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  etaBadgeBox: {
    width: 52,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  etaBadgeNum: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 20,
  },
  etaBadgeLabel: {
    color: '#E0D4FC',
    fontSize: 9,
    fontWeight: '700',
  },
  progressTrack: {
    height: 6,
    marginHorizontal: SPACING.lg,
    marginTop: 8,
    borderRadius: 3,
    overflow: 'hidden',
    borderWidth: 1,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  otpCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
  },
  otpLeft: {
    alignItems: 'center',
    paddingRight: SPACING.md,
    borderRightWidth: 1,
    borderRightColor: '#D3C4F8',
  },
  otpLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  otpNumber: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 2,
  },
  otpRight: {
    flex: 1,
    paddingLeft: SPACING.md,
  },
  otpHelpText: {
    fontSize: 12,
    lineHeight: 16,
  },
  driverCard: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
  },
  driverTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBox: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  driverInfo: {
    flex: 1,
  },
  driverNameBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  driverName: {
    fontSize: 16,
    fontWeight: '700',
  },
  driverRating: {
    fontSize: 12,
    marginTop: 2,
  },
  plateNumber: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 3,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    gap: SPACING.sm,
  },
  actionButtonPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  actionBtnIcon: {
    fontSize: 16,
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
    marginTop: SPACING.sm,
    paddingTop: SPACING.xs,
  },
  quickContactBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  quickContactText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footerAction: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
  },
});
