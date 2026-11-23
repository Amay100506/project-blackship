import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, ActivityIndicator } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { useRideStore } from '../store/useRideStore';
import { subscribeToActiveSharedRides, CloudSharedRide } from '../services/firebase';

interface SharedRideItem {
  id: string;
  hostUserId?: string;
  userName: string;
  avatar: string;
  userRating: number;
  userVerified: boolean;
  userOrg: string;
  vehicleCategory: 'car' | 'auto' | 'bike' | 'cab';
  vehicleModel: string;
  seatsOpen: number;
  departureTimeText: string;
  pickupAddress: string;
  destinationAddress: string;
  sharedFareInr: number;
  soloFareInr: number;
  detourMin: number;
  matchScore: number;
  isLiveCloud?: boolean;
}

export const SearchResultsScreen = ({ navigation, route }: any) => {
  const { colors, isDark, isWomenMode } = useTheme();
  const { selectedCity, pickupLocation, dropoffLocation } = useRideStore();
  const [activeTab, setActiveTab] = useState<'Now' | 'Later' | 'Scheduled'>('Now');
  const [cloudRides, setCloudRides] = useState<SharedRideItem[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(true);

  // Real-time Firestore listener for live commuter-published shared rides
  useEffect(() => {
    setLoadingCloud(true);
    const unsub = subscribeToActiveSharedRides(
      selectedCity.name || 'Pune',
      isWomenMode,
      (incoming: CloudSharedRide[]) => {
        setLoadingCloud(false);
        if (incoming && incoming.length > 0) {
          const mapped: SharedRideItem[] = incoming.map((r) => ({
            id: r.id,
            hostUserId: r.hostUserId,
            userName: r.hostName,
            avatar: r.hostGender === 'female' ? '👩‍💼' : '👨‍💼',
            userRating: r.hostRating || 4.96,
            userVerified: true,
            userOrg: r.hostOrg || (isWomenMode ? '🌸 Verified Woman Commuter' : 'Corporate Commuter'),
            vehicleCategory: r.vehicleCategory || 'car',
            vehicleModel: r.vehicleModel || 'Maruti Baleno',
            seatsOpen: r.seatsOpen,
            departureTimeText: r.departureTimeText || 'Today, 8:45 AM',
            pickupAddress: r.pickupAddress || pickupLocation?.name || 'Pickup Point',
            destinationAddress: r.destinationAddress || dropoffLocation?.name || 'Destination',
            sharedFareInr: r.sharedFareInr || 95,
            soloFareInr: r.soloFareInr || 220,
            detourMin: r.detourMin || 2.0,
            matchScore: r.matchScore || 96,
            isLiveCloud: true,
          }));
          setCloudRides(mapped);
        } else {
          setCloudRides([]);
        }
      }
    );
    return () => unsub();
  }, [selectedCity.name, isWomenMode]);

  const fallbackRidesList: SharedRideItem[] = isWomenMode
    ? [
        {
          id: 'ride_w1',
          userName: 'Pooja M.',
          avatar: '👩‍💼',
          userRating: 4.98,
          userVerified: true,
          userOrg: '🌸 Verified Woman Commuter • Infosys',
          vehicleCategory: 'car',
          vehicleModel: 'Maruti Baleno (Petrol)',
          seatsOpen: 2,
          departureTimeText: 'Today, 8:30 AM',
          pickupAddress: pickupLocation?.name || 'Wakad Datta Mandir',
          destinationAddress: dropoffLocation?.name || 'Hinjewadi Phase 1 Campus',
          sharedFareInr: 95,
          soloFareInr: 220,
          detourMin: 2.5,
          matchScore: 97,
        },
        {
          id: 'ride_w2',
          userName: 'Sneha D.',
          avatar: '👩‍💼',
          userRating: 4.95,
          userVerified: true,
          userOrg: '🌸 Verified Woman Commuter • TCS',
          vehicleCategory: 'cab',
          vehicleModel: 'White WagonR VXi',
          seatsOpen: 1,
          departureTimeText: 'Today, 8:45 AM',
          pickupAddress: pickupLocation?.name || 'Wakad Chowk',
          destinationAddress: dropoffLocation?.name || 'Hinjewadi Phase 2 Gate',
          sharedFareInr: 120,
          soloFareInr: 240,
          detourMin: 2.0,
          matchScore: 94,
        },
        {
          id: 'ride_w3',
          userName: 'Ananya S.',
          avatar: '👩‍💼',
          userRating: 4.92,
          userVerified: true,
          userOrg: '🌸 Verified Woman Commuter • Wipro',
          vehicleCategory: 'car',
          vehicleModel: 'Honda Amaze',
          seatsOpen: 2,
          departureTimeText: 'Today, 9:00 AM',
          pickupAddress: pickupLocation?.name || 'Wakad Bridge Stop',
          destinationAddress: dropoffLocation?.name || 'Wipro Circle Ph 1',
          sharedFareInr: 65,
          soloFareInr: 130,
          detourMin: 1.5,
          matchScore: 91,
        },
      ]
    : [
        {
          id: 'ride_1',
          userName: 'Vikram S.',
          avatar: '👨‍💼',
          userRating: 4.96,
          userVerified: true,
          userOrg: 'Corporate IT Corridor',
          vehicleCategory: 'car',
          vehicleModel: 'Maruti Baleno (Petrol)',
          seatsOpen: 2,
          departureTimeText: 'Today, 8:30 AM',
          pickupAddress: pickupLocation?.name || 'Wakad Datta Mandir',
          destinationAddress: dropoffLocation?.name || 'Hinjewadi Phase 1 Campus',
          sharedFareInr: 95,
          soloFareInr: 220,
          detourMin: 3.0,
          matchScore: 94,
        },
        {
          id: 'ride_2',
          userName: 'Pooja M.',
          avatar: '👩‍💼',
          userRating: 4.92,
          userVerified: true,
          userOrg: 'Corporate Commuter',
          vehicleCategory: 'cab',
          vehicleModel: 'White WagonR VXi',
          seatsOpen: 1,
          departureTimeText: 'Today, 8:45 AM',
          pickupAddress: pickupLocation?.name || 'Wakad Chowk',
          destinationAddress: dropoffLocation?.name || 'Hinjewadi Phase 2 Gate',
          sharedFareInr: 120,
          soloFareInr: 240,
          detourMin: 2.5,
          matchScore: 91,
        },
    {
      id: 'ride_3',
      userName: 'Amit R.',
      avatar: '🛺',
      userRating: 4.88,
      userVerified: true,
      userOrg: 'Metro Auto Pool',
      vehicleCategory: 'auto',
      vehicleModel: 'Bajaj Compact Auto (CNG)',
      seatsOpen: 2,
      departureTimeText: 'Today, 9:00 AM',
      pickupAddress: pickupLocation?.name || 'Wakad Bridge Stop',
      destinationAddress: dropoffLocation?.name || 'Wipro Circle Ph 1',
      sharedFareInr: 65,
      soloFareInr: 130,
      detourMin: 1.5,
      matchScore: 89,
    },
    {
      id: 'ride_4',
      userName: 'Vikram Mehta',
      avatar: '🧑‍💻',
      userRating: 4.9,
      userVerified: true,
      userOrg: 'Barclays Tech Center',
      vehicleCategory: 'bike',
      vehicleModel: 'Honda Activa 6G',
      seatsOpen: 1,
      departureTimeText: 'Today, 9:15 AM',
      pickupAddress: pickupLocation?.name || 'Main Highway Junction',
      destinationAddress: dropoffLocation?.name || 'Tech Park Tower 3',
      sharedFareInr: 40,
      soloFareInr: 80,
      detourMin: 1.0,
      matchScore: 86,
    },
  ];

  // Prioritize real-time Firestore rides, with fallback to corridor sample rides if cloud has no published rides yet
  const ridesList: SharedRideItem[] = cloudRides.length > 0 ? cloudRides : fallbackRidesList;

  const handleSelectRide = (ride: SharedRideItem) => {
    navigation.navigate('MatchingDetails', {
      rideId: ride.id,
      hostUserId: ride.hostUserId,
      userName: ride.userName,
      userRating: ride.userRating,
      userOrg: ride.userOrg,
      vehicleModel: ride.vehicleModel,
      seatsOpen: ride.seatsOpen,
      sharedFareInr: ride.sharedFareInr,
      departureTimeText: ride.departureTimeText,
      pickupAddress: ride.pickupAddress,
      destinationAddress: ride.destinationAddress,
      isLiveCloud: ride.isLiveCloud,
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <Header
        title="Shared Rides"
        subtitle={`${selectedCity.name} Commute Corridor`}
        onBack={() => navigation.goBack()}
        rightAction={
          <TouchableOpacity
            style={[styles.fareIntelPill, { backgroundColor: '#F0EBFF', borderColor: colors.primary }]}
            onPress={() => navigation.navigate('FareIntelligence')}
          >
            <Text style={[styles.fareIntelPillText, { color: colors.primary }]}>📊 Fare Intel</Text>
          </TouchableOpacity>
        }
      />

      {/* FILTER TABS: NOW / LATER / SCHEDULED */}
      <View style={[styles.tabsRow, { backgroundColor: colors.surface, borderBottomColor: colors.cardBorder }]}>
        {(['Now', 'Later', 'Scheduled'] as const).map((tab) => {
          const isSelected = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[
                styles.tabBtn,
                isSelected && [styles.tabBtnActive, { backgroundColor: colors.primary }],
              ]}
              onPress={() => setActiveTab(tab)}
            >
              <Text
                style={[
                  styles.tabBtnText,
                  { color: isSelected ? '#FFFFFF' : colors.textSecondary },
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollList}
        showsVerticalScrollIndicator={false}
      >
        {ridesList.map((ride) => {
          const vehicleEmoji =
            ride.vehicleCategory === 'auto'
              ? '🛺'
              : ride.vehicleCategory === 'bike'
              ? '🛵'
              : ride.vehicleCategory === 'car'
              ? '🚙'
              : '🚗';

          return (
            <Card
              key={ride.id}
              style={[styles.rideCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
            >
              {/* Publisher Row */}
              <View style={styles.cardHeader}>
                <View style={styles.userWrap}>
                  <View style={[styles.avatarCircle, { backgroundColor: colors.surfaceLight }]}>
                    <Text style={{ fontSize: 20 }}>{ride.avatar}</Text>
                  </View>
                  <View>
                    <View style={styles.nameRow}>
                      <Text style={[styles.userName, { color: colors.textPrimary }]}>
                        {ride.userName}
                      </Text>
                      {ride.isLiveCloud ? (
                        <Badge label="🟢 LIVE CLOUD" variant="primary" size="sm" />
                      ) : (
                        <Badge label="Verified" variant="success" size="sm" />
                      )}
                    </View>
                    <Text style={[styles.userOrg, { color: colors.textSecondary }]}>
                      ★ {ride.userRating.toFixed(2)} • {ride.userOrg}
                    </Text>
                  </View>
                </View>
                <View style={styles.priceCol}>
                  <Text style={[styles.fareNumber, { color: colors.primary }]}>
                    ₹{ride.sharedFareInr}
                  </Text>
                  <Text style={[styles.perSeat, { color: colors.textSecondary }]}>per seat</Text>
                </View>
              </View>

              <View style={[styles.cardDivider, { backgroundColor: colors.cardBorder }]} />

              {/* Route Points */}
              <View style={styles.routeBox}>
                <View style={styles.routeRow}>
                  <View style={[styles.dotCircle, { backgroundColor: colors.primary }]} />
                  <Text style={[styles.routeText, { color: colors.textPrimary }]} numberOfLines={1}>
                    {ride.pickupAddress}
                  </Text>
                </View>
                <View style={styles.routeRow}>
                  <View style={[styles.dotCircle, { backgroundColor: colors.danger }]} />
                  <Text style={[styles.routeText, { color: colors.textPrimary }]} numberOfLines={1}>
                    {ride.destinationAddress}
                  </Text>
                </View>
              </View>

              {/* Footer Meta & Button */}
              <View style={styles.cardFooter}>
                <View style={styles.metaRow}>
                  <Text style={styles.vehiclePillEmoji}>{vehicleEmoji}</Text>
                  <Text style={[styles.seatsOpenText, { color: colors.textSecondary }]}>
                    {ride.seatsOpen} seat{ride.seatsOpen > 1 ? 's' : ''} left
                  </Text>
                  <Text style={[styles.dotSeparator, { color: colors.cardBorder }]}>•</Text>
                  <Text style={[styles.timeText, { color: colors.textPrimary }]}>
                    {ride.departureTimeText}
                  </Text>
                </View>

                <Button
                  title="Request to Join"
                  onPress={() => handleSelectRide(ride)}
                  variant="primary"
                  size="sm"
                />
              </View>
            </Card>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 10,
    borderBottomWidth: 1.5,
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    shadowColor: '#5426C9',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  tabBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  scrollList: {
    padding: SPACING.lg,
    paddingBottom: 40,
  },
  rideCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    borderWidth: 1.5,
    marginBottom: SPACING.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  userName: {
    fontSize: 15,
    fontWeight: '700',
  },
  userOrg: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
  priceCol: {
    alignItems: 'flex-end',
  },
  fareNumber: {
    fontSize: 20,
    fontWeight: '800',
  },
  perSeat: {
    fontSize: 10,
    fontWeight: '600',
  },
  cardDivider: {
    height: 1,
    marginVertical: 12,
  },
  routeBox: {
    gap: 6,
    marginBottom: 12,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dotCircle: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
  },
  routeText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vehiclePillEmoji: {
    fontSize: 16,
    marginRight: 6,
  },
  seatsOpenText: {
    fontSize: 12,
    fontWeight: '600',
  },
  dotSeparator: {
    marginHorizontal: 6,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  fareIntelPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  fareIntelPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
