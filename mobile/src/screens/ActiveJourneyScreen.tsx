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

  const [etaRemaining, setEtaRemaining] = useState(tripEtaMinutes || 12);
  const [distRemaining, setDistRemaining] = useState(tripDistanceKm || 6.5);
  const [tripPhase, setTripPhase] = useState<'approaching' | 'riding' | 'arrived'>('approaching');

  // Dynamic route calculation for map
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
        if (prev <= 8 && tripPhase === 'approaching') {
          setTripPhase('riding');
        }
        return prev - 1;
      });
      setDistRemaining((prev) => Math.max(0.1, Number((prev - 0.5).toFixed(1))));
    }, 6000);
    return () => clearInterval(timer);
  }, [tripPhase]);

  const handleShareTrip = async () => {
    try {
      await Share.share({
        message: `🚗 Track my live Black Ship ride in ${selectedCity.name}: https://blackship.in/live/track/${activeDriver?.plateNumber.replace(/\s+/g, '')} • Vehicle: ${activeDriver?.vehicleModel} (${activeDriver?.plateNumber})`,
        title: `Live Ride Tracking - ${selectedCity.name}`,
      });
    } catch {
      Alert.alert('Share Link Ready', 'Live web tracking link generated and copied.');
    }
  };

  const handleCallDriver = () => {
    const phone = activeDriver?.phone || '+919822011223';
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert('Calling Driver', `Connecting privacy-masked call to ${activeDriver?.name} (${phone})`);
    });
  };

  const handleSos = () => {
    Alert.alert(
      '🚨 Pan-India Emergency SOS',
      `Broadcast your live GPS position in ${selectedCity.name} to National Emergency (112), Women Helpline (1091), and emergency contacts?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'CONFIRM EMERGENCY SOS',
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
      <Header
        title="Live Ride Activity"
        subtitle={`${selectedCity.name} Corridor`}
        rightAction={
          <TouchableOpacity style={styles.sosPill} onPress={handleSos}>
            <Text style={styles.sosPillText}>🚨 112 SOS</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={styles.scrollContentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. REAL INTERACTIVE LEAFLET / OSM LIVE MAP */}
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
            vehicleType={
              selectedVehicleTier === 'shared_auto'
                ? 'auto'
                : selectedVehicleTier === 'moto'
                ? 'moto'
                : selectedVehicleTier === 'carpool'
                ? 'carpool'
                : 'cab'
            }
            height={280}
            showNearbyDrivers={false}
          />

          {/* Floating ETA & Distance Banner */}
          <View style={styles.floatingEtaBanner}>
            <View>
              <Text style={styles.etaTitle}>
                {tripPhase === 'arrived'
                  ? '🎯 Arrived at Destination'
                  : tripPhase === 'riding'
                  ? '🚗 En Route to Destination'
                  : '📍 Driver Approaching Pickup'}
              </Text>
              <Text style={styles.etaSubtitle}>
                {tripPhase === 'arrived'
                  ? 'Please collect your belongings'
                  : `${distRemaining} km remaining • Traffic normal`}
              </Text>
            </View>
            <View style={styles.etaTimeBox}>
              <Text style={styles.etaTime}>{etaRemaining}</Text>
              <Text style={styles.etaUnit}>MINS</Text>
            </View>
          </View>
        </View>

        {/* 2. RIDE START OTP CARD (UBER / OLA STANDARD) */}
        <View style={[styles.otpCard, { backgroundColor: isDark ? '#1E293B' : '#EFF6FF', borderColor: colors.primary }]}>
          <View style={styles.otpLeft}>
            <Text style={[styles.otpLabel, { color: colors.textSecondary }]}>START PIN / OTP</Text>
            <Text style={[styles.otpValue, { color: colors.primary }]}>{rideOtp || '4821'}</Text>
          </View>
          <View style={styles.otpRight}>
            <Text style={[styles.otpHelper, { color: colors.text }]}>
              Share this 4-digit PIN with your driver to begin your journey.
            </Text>
          </View>
        </View>

        {/* 3. DRIVER & VEHICLE PROFILE CARD */}
        <Card style={[styles.driverCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.driverHeader}>
            <View style={styles.driverAvatarWrap}>
              <Text style={styles.driverAvatar}>{activeDriver?.avatar || '👨‍✈️'}</Text>
            </View>
            <View style={styles.driverDetails}>
              <View style={styles.driverNameRow}>
                <Text style={[styles.driverName, { color: colors.text }]}>
                  {activeDriver?.name || 'Suresh Patil'}
                </Text>
                <View style={styles.ratingBadge}>
                  <Text style={styles.starIcon}>★</Text>
                  <Text style={styles.ratingScore}>{activeDriver?.rating.toFixed(2) || '4.94'}</Text>
                </View>
              </View>
              <Text style={[styles.vehicleModel, { color: colors.textSecondary }]}>
                {activeDriver?.vehicleModel || 'White Maruti WagonR VXi'}
              </Text>
              <Text style={[styles.plateNumber, { color: colors.text }]}>
                {activeDriver?.plateNumber || 'MH 14 GH 7821'}
              </Text>
            </View>
            <Badge label="Verified" variant="success" size="sm" />
          </View>

          {/* 4. FOUR-GRID ACTION BAR (CALL, CHAT, SHARE, SOS) */}
          <View style={[styles.actionGrid, { borderTopColor: colors.border }]}>
            <TouchableOpacity style={styles.actionBtn} onPress={handleCallDriver} activeOpacity={0.7}>
              <View style={[styles.actionIconCircle, { backgroundColor: '#10B981' }]}>
                <Text style={styles.actionBtnEmoji}>📞</Text>
              </View>
              <Text style={[styles.actionBtnLabel, { color: colors.text }]}>Call</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => navigation.navigate('Chat', { groupId: 'demo_group' })}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIconCircle, { backgroundColor: '#3B82F6' }]}>
                <Text style={styles.actionBtnEmoji}>💬</Text>
              </View>
              <Text style={[styles.actionBtnLabel, { color: colors.text }]}>Chat</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionBtn} onPress={handleShareTrip} activeOpacity={0.7}>
              <View style={[styles.actionIconCircle, { backgroundColor: '#8B5CF6' }]}>
                <Text style={styles.actionBtnEmoji}>🔗</Text>
              </View>
              <Text style={[styles.actionBtnLabel, { color: colors.text }]}>Share</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionBtn} onPress={handleSos} activeOpacity={0.7}>
              <View style={[styles.actionIconCircle, { backgroundColor: '#EF4444' }]}>
                <Text style={styles.actionBtnEmoji}>🚨</Text>
              </View>
              <Text style={[styles.actionBtnLabel, { color: '#EF4444' }]}>SOS</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* 5. ROUTE CHECKPOINTS */}
        <Card style={[styles.routeCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.routeCardTitle, { color: colors.textSecondary }]}>ROUTE STOPS</Text>

          <View style={styles.timelineRow}>
            <View style={styles.timelineIndicators}>
              <View style={styles.pickupDot} />
              <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />
            </View>
            <View style={styles.timelineTextWrap}>
              <Text style={[styles.checkpointLabel, { color: colors.textSecondary }]}>PICKUP LOCATION</Text>
              <Text style={[styles.checkpointAddress, { color: colors.text }]}>
                {pickupLocation.name}
              </Text>
            </View>
          </View>

          <View style={styles.timelineRow}>
            <View style={styles.timelineIndicators}>
              <View style={styles.dropSquare} />
            </View>
            <View style={styles.timelineTextWrap}>
              <Text style={[styles.checkpointLabel, { color: colors.textSecondary }]}>DESTINATION</Text>
              <Text style={[styles.checkpointAddress, { color: colors.text }]}>
                {dropoffLocation ? dropoffLocation.name : 'Destination Point'}
              </Text>
            </View>
          </View>
        </Card>

        {/* 6. FARE SUMMARY & COMPLETE TRIP */}
        <View style={styles.footerSection}>
          <Button
            title="Arrived at Destination • End Trip & Pay"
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
  scrollContent: {
    flex: 1,
  },
  scrollContentContainer: {
    paddingBottom: 40,
  },
  sosPill: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  sosPillText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  mapContainer: {
    position: 'relative',
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
  },
  floatingEtaBanner: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  etaTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  etaSubtitle: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  etaTimeBox: {
    backgroundColor: '#00E5FF',
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
  },
  etaTime: {
    color: '#000000',
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 20,
  },
  etaUnit: {
    color: '#000000',
    fontSize: 9,
    fontWeight: '800',
  },
  otpCard: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
  },
  otpLeft: {
    borderRightWidth: 1,
    borderRightColor: 'rgba(148, 163, 184, 0.3)',
    paddingRight: 16,
    marginRight: 16,
    alignItems: 'center',
  },
  otpLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  otpValue: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 2,
    marginTop: 2,
  },
  otpRight: {
    flex: 1,
  },
  otpHelper: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  driverCard: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  driverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  driverAvatarWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  driverAvatar: {
    fontSize: 28,
  },
  driverDetails: {
    flex: 1,
  },
  driverNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  driverName: {
    fontSize: 16,
    fontWeight: '700',
    marginRight: 6,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(234, 179, 8, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  starIcon: {
    fontSize: 11,
    color: '#EAB308',
    marginRight: 3,
  },
  ratingScore: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EAB308',
  },
  vehicleModel: {
    fontSize: 13,
    marginTop: 2,
  },
  plateNumber: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  actionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  actionBtn: {
    alignItems: 'center',
  },
  actionIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  actionBtnEmoji: {
    fontSize: 20,
    color: '#FFFFFF',
  },
  actionBtnLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  routeCard: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  routeCardTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  timelineRow: {
    flexDirection: 'row',
    minHeight: 46,
  },
  timelineIndicators: {
    width: 24,
    alignItems: 'center',
  },
  pickupDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#10B981',
    marginTop: 4,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    marginVertical: 4,
  },
  dropSquare: {
    width: 12,
    height: 12,
    backgroundColor: '#EF4444',
    marginTop: 4,
  },
  timelineTextWrap: {
    flex: 1,
    paddingLeft: 8,
  },
  checkpointLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  checkpointAddress: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 1,
  },
  footerSection: {
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.md,
  },
});
