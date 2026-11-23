import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, StatusBar } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { LiveInteractiveMap } from '../components/LiveInteractiveMap';
import { useRideStore } from '../store/useRideStore';
import { generateRoutePoints } from '../services/indiaLocationService';
import { sendRideJoinRequestToCloud } from '../services/firebase';

export const MatchingDetailsScreen = ({ navigation, route }: any) => {
  const { colors, isDark } = useTheme();
  const {
    selectedCity,
    pickupLocation,
    dropoffLocation,
    currentUser,
    confirmSharedRideBooking,
  } = useRideStore();

  const [loading, setLoading] = useState(false);

  const isLiveCloud = route?.params?.isLiveCloud;
  const hostUserId = route?.params?.hostUserId;
  const rideId = route?.params?.rideId || `ride_${Date.now()}`;

  const rideInfo = {
    userName: route?.params?.userName || 'Corporate Commuter',
    userRating: route?.params?.userRating || 4.96,
    userOrg: route?.params?.userOrg || 'Verified Commuter',
    vehicleModel: route?.params?.vehicleModel || 'Maruti Baleno (Petrol)',
    seatsOpen: route?.params?.seatsOpen || 2,
    sharedFareInr: route?.params?.sharedFareInr || 95,
    departureTimeText: route?.params?.departureTimeText || 'Today, 8:30 AM',
    pickupAddress: route?.params?.pickupAddress || pickupLocation.name,
    destinationAddress: route?.params?.destinationAddress || (dropoffLocation ? dropoffLocation.name : 'Destination'),
  };

  const routePoints = useMemo(() => {
    if (!dropoffLocation) return [];
    return generateRoutePoints(
      { latitude: pickupLocation.latitude, longitude: pickupLocation.longitude },
      { latitude: dropoffLocation.latitude, longitude: dropoffLocation.longitude }
    );
  }, [pickupLocation, dropoffLocation]);

  const handleRequestToJoin = async () => {
    setLoading(true);
    const tripId = `trip_${rideId}`;

    if (isLiveCloud && hostUserId) {
      // 1. Send live join request to host via Firebase Firestore
      const reqId = `join_${Date.now()}`;
      await sendRideJoinRequestToCloud({
        id: reqId,
        rideId,
        hostUserId,
        hostName: rideInfo.userName,
        passengerUserId: currentUser?.id || `user_${Date.now()}`,
        passengerName: currentUser?.name || 'Verified Commuter',
        passengerPhone: currentUser?.phone || '+91 98220 14567',
        passengerGender: currentUser?.gender || 'prefer_not_to_say',
        passengerRating: currentUser?.avg_rating || 4.96,
        pickupAddress: rideInfo.pickupAddress,
        destinationAddress: rideInfo.destinationAddress,
        seatsRequested: 1,
        sharedFareInr: rideInfo.sharedFareInr,
        tripId,
        status: 'pending',
      });

      setLoading(false);
      Alert.alert(
        '📨 Join Request Sent to Host!',
        `Your request has been sent to ${rideInfo.userName} in real time.\n\nOnce approved by the host, your shared Uber/Rapido trip and temporary coordination chat will activate.`,
        [
          {
            text: 'Proceed to Live Trip',
            onPress: () => {
              confirmSharedRideBooking({
                tripId,
                hostName: rideInfo.userName,
                hostPhone: '+91 98220 14567',
                vehicleModel: rideInfo.vehicleModel,
                fare: rideInfo.sharedFareInr,
              });
              navigation.navigate('ActiveJourney');
            },
          },
        ]
      );
    } else {
      // Direct sample ride
      setLoading(false);
      confirmSharedRideBooking({
        tripId,
        hostName: rideInfo.userName,
        hostPhone: '+91 98220 14567',
        vehicleModel: rideInfo.vehicleModel,
        fare: rideInfo.sharedFareInr,
      });

      Alert.alert(
        '🚗 Uber / Rapido Share Confirmed!',
        `You are sharing this ride with ${rideInfo.userName}.\n\nNote: The primary booking runs on Uber/Rapido. No separate 4-digit PIN is needed—simply meet at the pickup point and share the journey!`,
        [
          {
            text: 'Track Live Ride',
            onPress: () => navigation.navigate('ActiveJourney'),
          },
        ]
      );
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <Header
        title="Ride Details"
        subtitle={`${selectedCity.name} Commuter Match`}
        onBack={() => navigation.goBack()}
        rightAction={
          <View style={[styles.verifiedPill, { backgroundColor: colors.successLight }]}>
            <Text style={[styles.verifiedPillText, { color: colors.success }]}>✓ Verified</Text>
          </View>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. ROUTE INTERACTIVE MAP */}
        <View style={styles.mapWrap}>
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
            routePoints={routePoints}
            vehicleType="car"
            height={300}
            showNearbyDrivers={false}
          />
        </View>

        {/* 2. DRIVER / PUBLISHER CARD */}
        <Card style={[styles.profileCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={styles.profileRow}>
            <View style={[styles.avatarWrap, { backgroundColor: colors.surfaceLight }]}>
              <Text style={{ fontSize: 28 }}>👨‍💼</Text>
            </View>
            <View style={styles.profileDetails}>
              <View style={styles.nameBadgeRow}>
                <Text style={[styles.profileName, { color: colors.textPrimary }]}>
                  {rideInfo.userName}
                </Text>
                <Badge label="ID Verified" variant="success" size="sm" />
              </View>
              <Text style={[styles.profileMeta, { color: colors.textSecondary }]}>
                ★ {rideInfo.userRating.toFixed(2)} (142 shared rides)
              </Text>
              <Text style={[styles.profileOrg, { color: colors.primary }]}>
                🏢 {rideInfo.userOrg}
              </Text>
            </View>
          </View>
        </Card>

        {/* 3. TRIP ROUTE CHECKPOINTS & DETOUR */}
        <Card style={[styles.itineraryCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: colors.textSecondary }]}>COMMUTE ITINERARY</Text>

          <View style={styles.stopRow}>
            <View style={styles.timelineIndicators}>
              <View style={[styles.stopDot, { backgroundColor: colors.primary }]} />
              <View style={[styles.timelineLine, { backgroundColor: colors.cardBorder }]} />
            </View>
            <View style={styles.stopTexts}>
              <Text style={[styles.stopLabel, { color: colors.textSecondary }]}>
                PICKUP • {rideInfo.departureTimeText}
              </Text>
              <Text style={[styles.stopAddress, { color: colors.textPrimary }]}>
                {rideInfo.pickupAddress}
              </Text>
            </View>
          </View>

          <View style={styles.stopRow}>
            <View style={styles.timelineIndicators}>
              <View style={[styles.stopSquare, { backgroundColor: colors.danger }]} />
            </View>
            <View style={styles.stopTexts}>
              <Text style={[styles.stopLabel, { color: colors.textSecondary }]}>
                DROP-OFF • ~22 mins travel time
              </Text>
              <Text style={[styles.stopAddress, { color: colors.textPrimary }]}>
                {rideInfo.destinationAddress}
              </Text>
            </View>
          </View>

          <View style={[styles.detourBanner, { backgroundColor: colors.surfaceLight }]}>
            <Text style={styles.detourEmoji}>⚡</Text>
            <Text style={[styles.detourText, { color: colors.primary }]}>
              Optimal route matching with minimal +2.5 mins corridor detour
            </Text>
          </View>
        </Card>

        {/* 4. VEHICLE & SEAT INFORMATION */}
        <Card style={[styles.vehicleCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: colors.textSecondary }]}>VEHICLE & SEATING</Text>
          <View style={styles.vehicleDetailsRow}>
            <View style={styles.vehicleIconCircle}>
              <Text style={{ fontSize: 24 }}>🚙</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.vehicleName, { color: colors.textPrimary }]}>
                {rideInfo.vehicleModel}
              </Text>
              <Text style={[styles.vehicleSeats, { color: colors.textSecondary }]}>
                {rideInfo.seatsOpen} seats available • AC Commute • Sanitized
              </Text>
            </View>
          </View>
        </Card>

        {/* 5. FARE CONTRIBUTION & SAVINGS */}
        <Card style={[styles.fareCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={styles.fareHeaderRow}>
            <View>
              <Text style={[styles.cardTitle, { color: colors.textSecondary }]}>ESTIMATED CONTRIBUTION</Text>
              <Text style={[styles.fareLarge, { color: colors.primary }]}>
                ₹{rideInfo.sharedFareInr}
                <Text style={[styles.perPerson, { color: colors.textSecondary }]}> / person</Text>
              </Text>
            </View>
            <View style={[styles.savingsChip, { backgroundColor: colors.successLight }]}>
              <Text style={[styles.savingsChipText, { color: colors.success }]}>
                Save ₹125 vs Solo Cab
              </Text>
            </View>
          </View>
        </Card>

        {/* 6. SAFETY ASSURANCE */}
        <View style={[styles.safetyCard, { backgroundColor: '#F0EBFF', borderColor: colors.primaryLight }]}>
          <Text style={styles.safetyShieldIcon}>🛡️</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.safetyTitle, { color: colors.primary }]}>
              White Ship Safety Shield
            </Text>
            <Text style={[styles.safetyDesc, { color: colors.textSecondary }]}>
              Verified corporate identities, privacy-masked phone numbers, and direct 112 emergency escalation.
            </Text>
          </View>
        </View>

        {/* 7. PROMINENT REQUEST TO JOIN ACTION BUTTON */}
        <View style={styles.actionWrap}>
          <Button
            title={loading ? 'Confirming Ride...' : `Request to Join • ₹${rideInfo.sharedFareInr}`}
            onPress={handleRequestToJoin}
            variant="primary"
            size="lg"
            disabled={loading}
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
  verifiedPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  verifiedPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 40,
  },
  mapWrap: {
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    marginBottom: SPACING.md,
  },
  profileCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    marginBottom: SPACING.md,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  profileDetails: {
    flex: 1,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profileName: {
    fontSize: 17,
    fontWeight: '800',
  },
  profileMeta: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  profileOrg: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  itineraryCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    marginBottom: SPACING.md,
  },
  cardTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  stopRow: {
    flexDirection: 'row',
    minHeight: 44,
  },
  timelineIndicators: {
    width: 24,
    alignItems: 'center',
  },
  stopDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    marginVertical: 4,
  },
  stopSquare: {
    width: 12,
    height: 12,
    borderRadius: 2,
    marginTop: 4,
  },
  stopTexts: {
    flex: 1,
    paddingLeft: 8,
  },
  stopLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  stopAddress: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  detourBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: RADIUS.md,
    marginTop: 8,
  },
  detourEmoji: {
    fontSize: 16,
    marginRight: 8,
  },
  detourText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  vehicleCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    marginBottom: SPACING.md,
  },
  vehicleDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vehicleIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F5F1FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  vehicleName: {
    fontSize: 15,
    fontWeight: '700',
  },
  vehicleSeats: {
    fontSize: 12,
    marginTop: 2,
  },
  fareCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    marginBottom: SPACING.md,
  },
  fareHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fareLarge: {
    fontSize: 26,
    fontWeight: '900',
    marginTop: 2,
  },
  perPerson: {
    fontSize: 13,
    fontWeight: '500',
  },
  savingsChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  savingsChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  safetyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginBottom: SPACING.md,
  },
  safetyShieldIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  safetyTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  safetyDesc: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },
  actionWrap: {
    marginTop: SPACING.xs,
  },
});
