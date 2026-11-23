import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  FlatList,
  Alert,
  Dimensions,
  Platform,
  StatusBar,
  Image,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { LiveInteractiveMap } from '../components/LiveInteractiveMap';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { useRideStore } from '../store/useRideStore';
import {
  publishRideRequestToCloud,
  subscribeToIncomingJoinRequests,
  respondToJoinRequestInCloud,
} from '../services/firebase';
import {
  SUPPORTED_INDIAN_CITIES,
  CityOption,
  LocationItem,
  searchPanIndiaPlaces,
  searchPanIndiaPlacesAsync,
  calculateFares,
  generateRoutePoints,
} from '../services/indiaLocationService';

const { width, height: screenHeight } = Dimensions.get('window');

interface VehicleCategory {
  id: 'bike' | 'auto' | 'car' | 'cab';
  name: string;
  icon: string;
  savingsBadge: string;
  eta: string;
  fare: number;
}

export const HomeScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors, isDark, isWomenMode, toggleTheme, toggleWomenMode } = useTheme();
  const insets = useSafeAreaInsets();
  const topSafeInset = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 44) + 8;
  const {
    currentUser,
    selectedCity,
    setSelectedCity,
    pickupLocation,
    setPickupLocation,
    dropoffLocation,
    setDropoffLocation,
    selectedVehicleTier,
    setSelectedVehicleTier,
    confirmBooking,
    tripDistanceKm,
    tripEtaMinutes,
    triggerSos,
    userLiveLocation,
    useDeviceLocationAsPickup,
    isDetectingCity,
    detectedCityName,
    detectCurrentCityAndLocation,
  } = useRideStore();

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.5,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  React.useEffect(() => {
    // Automatically detect user's city and GPS location on launch
    detectCurrentCityAndLocation();
  }, []);

  // Listen for real-time incoming join requests if current user is hosting an Uber/Rapido share
  React.useEffect(() => {
    if (!currentUser?.id) return;
    const unsub = subscribeToIncomingJoinRequests(currentUser.id, (incoming) => {
      if (incoming && incoming.length > 0) {
        const req = incoming[0];
        Alert.alert(
          '🔔 New Co-Rider Join Request!',
          `${req.passengerName} (★ ${req.passengerRating}) wants to join your Uber share!\n\nPickup: ${req.pickupAddress}\nDrop: ${req.destinationAddress}\nSplit Fare: ₹${req.sharedFareInr}`,
          [
            {
              text: '❌ Decline',
              style: 'cancel',
              onPress: () => respondToJoinRequestInCloud(req.id, req.rideId, 'declined', 0),
            },
            {
              text: '✅ Accept Co-Passenger',
              onPress: async () => {
                await respondToJoinRequestInCloud(req.id, req.rideId, 'accepted', req.seatsRequested || 1);
                Alert.alert(
                  'Co-Passenger Accepted!',
                  `${req.passengerName} has been added to your Uber share corridor. You can coordinate pickup in the temporary group chat.`
                );
              },
            },
          ]
        );
      }
    });
    return () => unsub();
  }, [currentUser?.id]);

  const [activeMode, setActiveMode] = useState<'find' | 'offer'>('find');
  const [selectedVehicle, setSelectedVehicle] = useState<'bike' | 'auto' | 'car' | 'cab'>('car');
  const [cityModalVisible, setCityModalVisible] = useState(false);
  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const [activeSearchType, setActiveSearchType] = useState<'pickup' | 'dropoff'>('dropoff');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchingRides, setIsSearchingRides] = useState(false);

  // Dynamic Fares based on distance
  const vehicleCategories: VehicleCategory[] = useMemo(() => {
    const estimates = calculateFares(tripDistanceKm);
    const cab = estimates.find((e) => e.id === 'cab') || estimates[0];
    const auto = estimates.find((e) => e.id === 'shared_auto') || estimates[1];
    const car = estimates.find((e) => e.id === 'carpool') || estimates[3];
    const moto = estimates.find((e) => e.id === 'moto') || estimates[4];

    return [
      {
        id: 'bike',
        name: 'Bike / Scooter',
        icon: '🛵',
        savingsBadge: 'Save 45%',
        eta: '2 min',
        fare: moto.fareRupees,
      },
      {
        id: 'auto',
        name: 'Auto',
        icon: '🛺',
        savingsBadge: 'Save 40%',
        eta: '3 min',
        fare: auto.fareRupees,
      },
      {
        id: 'car',
        name: isWomenMode ? 'Women-Only Car' : 'Car',
        icon: isWomenMode ? '🌸' : '🚙',
        savingsBadge: isWomenMode ? 'Women Pool' : 'Save 60%',
        eta: '4 min',
        fare: car.fareRupees,
      },
      {
        id: 'cab',
        name: isWomenMode ? 'Women-Only Cab' : 'Cab',
        icon: isWomenMode ? '🚖' : '🚗',
        savingsBadge: 'Save 35%',
        eta: '3 min',
        fare: cab.fareRupees,
      },
    ];
  }, [tripDistanceKm, isWomenMode]);

  const activeVehicleData = useMemo(() => {
    return vehicleCategories.find((v) => v.id === selectedVehicle) || vehicleCategories[2];
  }, [vehicleCategories, selectedVehicle]);

  // Route coordinates for interactive map
  const routePoints = useMemo(() => {
    if (!dropoffLocation) return [];
    return generateRoutePoints(
      { latitude: pickupLocation.latitude, longitude: pickupLocation.longitude },
      { latitude: dropoffLocation.latitude, longitude: dropoffLocation.longitude }
    );
  }, [pickupLocation, dropoffLocation]);

  // Search Results with live Ola Maps Places Autocomplete & Debounce
  const [onlineResults, setOnlineResults] = useState<LocationItem[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [searchCategoryFilter, setSearchCategoryFilter] = useState<'all' | 'office' | 'transit' | 'airport' | 'popular'>('all');

  // Debounce search input to avoid race conditions and network flooding
  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 250);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  React.useEffect(() => {
    let active = true;
    const trimmed = debouncedQuery.trim();
    if (trimmed.length >= 2) {
      setIsSearchingOnline(true);
      searchPanIndiaPlacesAsync(trimmed, selectedCity)
        .then((res) => {
          if (active) {
            setOnlineResults(res);
            setIsSearchingOnline(false);
          }
        })
        .catch(() => {
          if (active) setIsSearchingOnline(false);
        });
    } else {
      setOnlineResults([]);
      setIsSearchingOnline(false);
    }
    return () => {
      active = false;
    };
  }, [debouncedQuery, selectedCity]);

  // Merge and prioritize local recommendations + Ola Maps live results
  const searchResults = useMemo(() => {
    const isPan = selectedCity.id === 'pan_india';
    const local = searchPanIndiaPlaces(searchQuery, isPan ? 'pan_india' : selectedCity.name);
    let combined: LocationItem[] = [];

    if (searchQuery.trim().length >= 2 && onlineResults.length > 0) {
      combined = [...onlineResults];
      for (const loc of local) {
        if (!combined.some((c) => c.name.toLowerCase() === loc.name.toLowerCase())) {
          combined.push(loc);
        }
      }
    } else {
      combined = local;
    }

    if (searchCategoryFilter !== 'all') {
      return combined.filter((item) => item.category === searchCategoryFilter);
    }
    return combined;
  }, [onlineResults, searchQuery, selectedCity, searchCategoryFilter]);

  const handleSelectLocation = (loc: LocationItem) => {
    if (activeSearchType === 'pickup') {
      setPickupLocation(loc);
    } else {
      setDropoffLocation(loc);
    }
    setSearchModalVisible(false);
    setSearchQuery('');
    setSearchCategoryFilter('all');
  };

  const handleSearchSharedRides = () => {
    if (!dropoffLocation) {
      setActiveSearchType('dropoff');
      setSearchModalVisible(true);
      return;
    }
    setIsSearchingRides(true);

    // Broadcast live ride request to Firebase Firestore Cloud
    publishRideRequestToCloud({
      id: `req_${Date.now()}`,
      riderId: currentUser?.id || 'rider_' + Date.now(),
      riderName: currentUser?.name || 'White Ship Rider',
      pickupName: pickupLocation.name,
      dropoffName: dropoffLocation.name,
      city: selectedCity.name,
      seats: 1,
      fareInr: activeVehicleData.fare,
      status: 'open',
    }).catch(() => null);

    setTimeout(() => {
      setIsSearchingRides(false);
      navigation.navigate('SearchResults', {
        pickup: pickupLocation,
        dropoff: dropoffLocation,
        vehicle: selectedVehicle,
      });
    }, 400);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />

      {/* 1. TOP HEADER: BRAND LOGO + PROFILE + NOTIFICATION */}
      <View
        style={[
          styles.topHeader,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.cardBorder,
            paddingTop: topSafeInset,
          },
        ]}
      >
        <View style={styles.brandContainer}>
          <View style={styles.logoIconBox}>
            <Image source={require('../../assets/icon.png')} style={styles.logoIconImage} resizeMode="cover" />
          </View>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[styles.brandTitle, { color: colors.primary }]}>White Ship</Text>
              {isWomenMode && (
                <TouchableOpacity
                  style={[styles.womenPillTag, { backgroundColor: colors.surfaceLight, borderColor: colors.primary }]}
                  onPress={() =>
                    Alert.alert(
                      '🌸 Dedicated Women Section',
                      `Theme: Pink Neon (${isDark ? '🌙 Night Mode' : '☀️ Day Mode'})\n\nAll co-riders, shared rides, and matches are strictly filtered for verified women commuters.`
                    )
                  }
                  activeOpacity={0.7}
                >
                  <Text style={[styles.womenPillTagText, { color: colors.primary }]}>🌸 Women-Only</Text>
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity
              style={[
                styles.autoDetectedLocationPill,
                {
                  backgroundColor: colors.surfaceLight,
                  borderColor: isDetectingCity ? colors.primary : colors.cardBorder,
                },
              ]}
              onPress={async () => {
                const res = await detectCurrentCityAndLocation();
                if (res) {
                  Alert.alert(
                    '📍 Live GPS Location',
                    `Detected City: ${res.city}, ${res.state}\nArea: ${res.name || res.city}\n\nYour commute corridor and pickup pin are automatically locked to your live location.`
                  );
                }
              }}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.gpsPulseDot,
                  { backgroundColor: isDetectingCity ? '#F59E0B' : colors.success },
                ]}
              />
              <Text
                style={[styles.autoDetectedCityText, { color: colors.textPrimary }]}
                numberOfLines={1}
              >
                {isDetectingCity
                  ? 'Detecting City...'
                  : (detectedCityName || selectedCity.name || 'Pune')}
              </Text>
              <View style={[styles.autoGpsBadge, { backgroundColor: '#E8FAF2' }]}>
                <Text style={[styles.autoGpsBadgeText, { color: colors.success }]}>GPS</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.headerRightActions}>
          <TouchableOpacity
            style={[styles.headerIconButton, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
            onPress={toggleTheme}
            activeOpacity={0.7}
            accessibilityLabel="Toggle Day/Night Theme"
          >
            <Text style={styles.headerIconEmoji}>{isDark ? '☀️' : '🌙'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.headerIconButton, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
            onPress={() => navigation.navigate('SafetyCentre')}
          >
            <Text style={styles.headerIconEmoji}>🛡️</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.headerIconButton, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
            onPress={() => navigation.navigate('Profile')}
          >
            <Text style={styles.headerIconEmoji}>👤</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollAreaContent}
        showsVerticalScrollIndicator={false}
      >
        {/* DEDICATED WOMEN COMMUTE & SAFETY SECTION */}
        {isWomenMode && (
          <View style={styles.womenBannerWrapper}>
            <View style={[styles.womenBannerCard, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
              <View style={styles.womenBannerHeader}>
                <View style={[styles.womenEmblemBadge, { backgroundColor: colors.surfaceLight }]}>
                  <Text style={{ fontSize: 24 }}>🌸</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={[styles.womenBannerTitle, { color: colors.primary }]}>
                      Dedicated Women Section
                    </Text>
                    <Badge label="100% Female Verified" variant="success" size="sm" />
                  </View>
                  <Text style={[styles.womenBannerSubtitle, { color: colors.textSecondary }]}>
                    All co-riders, leads and carpools on Uber & Rapido are matched exclusively with verified women commuters.
                  </Text>
                </View>
              </View>

              <View style={[styles.womenPillsRow, { borderTopColor: colors.cardBorder }]}>
                <View style={[styles.womenPillItem, { backgroundColor: colors.surfaceLight }]}>
                  <Text style={[styles.womenPillText, { color: colors.textPrimary }]}>👩 Female Leads Only</Text>
                </View>
                <View style={[styles.womenPillItem, { backgroundColor: colors.surfaceLight }]}>
                  <Text style={[styles.womenPillText, { color: colors.textPrimary }]}>🚨 1091 Women Helpline</Text>
                </View>
                <View style={[styles.womenPillItem, { backgroundColor: colors.surfaceLight }]}>
                  <Text style={[styles.womenPillText, { color: colors.textPrimary }]}>🛡️ Safe Meetups</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* 2. DUAL MODE TABS: FIND A SHARED RIDE vs OFFER A RIDE */}
        <View style={styles.modeTabsWrapper}>
          <View style={[styles.modeTabsContainer, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <TouchableOpacity
              style={[
                styles.modeTab,
                activeMode === 'find' && [styles.modeTabActive, { backgroundColor: colors.primary }],
              ]}
              onPress={() => setActiveMode('find')}
            >
              <Text
                style={[
                  styles.modeTabText,
                  { color: activeMode === 'find' ? '#FFFFFF' : colors.textSecondary },
                ]}
              >
                🔍 Find a Shared Ride
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.modeTab,
                activeMode === 'offer' && [styles.modeTabActive, { backgroundColor: colors.primary }],
              ]}
              onPress={() => {
                setActiveMode('offer');
                navigation.navigate('CreateJourney');
              }}
            >
              <Text
                style={[
                  styles.modeTabText,
                  { color: activeMode === 'offer' ? '#FFFFFF' : colors.textSecondary },
                ]}
              >
                🚗 Offer a Ride
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 3. INTERACTIVE MAP SECTION */}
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
            userLocation={userLiveLocation ? { latitude: userLiveLocation.latitude, longitude: userLiveLocation.longitude } : undefined}
            routePoints={routePoints}
            vehicleType={selectedVehicle}
            height={360}
            showNearbyDrivers={true}
            isPanIndia={selectedCity.id === 'pan_india'}
          />

          <View style={styles.liveIndicatorBadge}>
            <Animated.View
              style={[
                styles.liveGreenPulse,
                { transform: [{ scale: pulseAnim }] },
              ]}
            />
            <Text style={styles.liveIndicatorText}>
              {selectedCity.id === 'pan_india'
                ? `Live Commuters across Pan-India • ${tripEtaMinutes} mins route`
                : `Live Commuters in ${selectedCity.name} • ${tripEtaMinutes} mins route`}
            </Text>
          </View>
        </View>

        {/* 4. BOTTOM FLOATING SEARCH PANEL */}
        <Card style={[styles.searchPanelCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Text style={[styles.searchPanelTitle, { color: colors.textPrimary }]}>
            Where are you going?
          </Text>

          {/* Pickup Row with GPS Auto-Detect */}
          <TouchableOpacity
            style={styles.locationInputRow}
            onPress={() => {
              setActiveSearchType('pickup');
              setSearchModalVisible(true);
            }}
          >
            <View style={[styles.dotMarker, { backgroundColor: colors.primary }]} />
            <View style={styles.locationInputTexts}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>FROM (PICKUP)</Text>
              <Text style={[styles.inputValue, { color: colors.textPrimary }]} numberOfLines={1}>
                {pickupLocation.name}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.useCurrentGpsChip, { backgroundColor: colors.surfaceLight, borderColor: colors.primary }]}
              onPress={async () => {
                const ok = await useDeviceLocationAsPickup();
                if (!ok) {
                  Alert.alert('GPS Location', 'Please enable location permissions to use live GPS position.');
                }
              }}
            >
              <Text style={styles.gpsChipIcon}>🎯</Text>
              <Text style={[styles.gpsChipLabel, { color: colors.primary }]}>GPS</Text>
            </TouchableOpacity>
            <Text style={[styles.editPrompt, { color: colors.primary, marginLeft: 8 }]}>Change</Text>
          </TouchableOpacity>

          <View style={[styles.inputSeparator, { backgroundColor: colors.cardBorder }]} />

          {/* Destination Row */}
          <TouchableOpacity
            style={styles.locationInputRow}
            onPress={() => {
              setActiveSearchType('dropoff');
              setSearchModalVisible(true);
            }}
          >
            <View style={[styles.dotMarker, { backgroundColor: colors.danger }]} />
            <View style={styles.locationInputTexts}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>TO</Text>
              <Text
                style={[
                  styles.inputValue,
                  { color: dropoffLocation ? colors.textPrimary : colors.textMuted },
                ]}
                numberOfLines={1}
              >
                {dropoffLocation ? dropoffLocation.name : 'Enter destination...'}
              </Text>
            </View>
            <View style={[styles.searchIconPill, { backgroundColor: colors.surfaceLight }]}>
              <Text style={{ fontSize: 13 }}>🔍</Text>
            </View>
          </TouchableOpacity>

          {/* Quick Shortcuts: Home, Work, Airport */}
          <View style={styles.shortcutsRow}>
            <TouchableOpacity
              style={[styles.shortcutChip, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
              onPress={() => {
                const isPan = selectedCity.id === 'pan_india';
                const work = searchPanIndiaPlaces('Park', isPan ? 'pan_india' : selectedCity.name)[0] || searchPanIndiaPlaces('Campus', isPan ? 'pan_india' : selectedCity.name)[0];
                if (work) setDropoffLocation(work);
              }}
            >
              <Text style={styles.shortcutEmoji}>💼</Text>
              <Text style={[styles.shortcutLabel, { color: colors.textPrimary }]}>Work</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.shortcutChip, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
              onPress={() => {
                const isPan = selectedCity.id === 'pan_india';
                const airport = searchPanIndiaPlaces('Airport', isPan ? 'pan_india' : selectedCity.name)[0];
                if (airport) setDropoffLocation(airport);
              }}
            >
              <Text style={styles.shortcutEmoji}>✈️</Text>
              <Text style={[styles.shortcutLabel, { color: colors.textPrimary }]}>Airport</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.shortcutChip, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
              onPress={() => {
                const isPan = selectedCity.id === 'pan_india';
                const metro = searchPanIndiaPlaces('Station', isPan ? 'pan_india' : selectedCity.name)[0] || searchPanIndiaPlaces('Metro', isPan ? 'pan_india' : selectedCity.name)[0];
                if (metro) setDropoffLocation(metro);
              }}
            >
              <Text style={styles.shortcutEmoji}>🚆</Text>
              <Text style={[styles.shortcutLabel, { color: colors.textPrimary }]}>Station</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* 5. VEHICLE SELECTION CAROUSEL (BIKE, AUTO, CAR, CAB) */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Choose Ride Type
          </Text>
          <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
            {tripDistanceKm} km • ~{tripEtaMinutes} mins
          </Text>
        </View>

        <View style={styles.vehicleGrid}>
          {vehicleCategories.map((cat) => {
            const isSelected = selectedVehicle === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.vehicleCard,
                  {
                    backgroundColor: isSelected ? '#FFFFFF' : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.cardBorder,
                    borderWidth: isSelected ? 2 : 1.5,
                  },
                ]}
                onPress={() => setSelectedVehicle(cat.id)}
                activeOpacity={0.8}
              >
                <View style={styles.vehicleHeaderRow}>
                  <Text style={styles.vehicleEmoji}>{cat.icon}</Text>
                  <View style={[styles.savingsBadge, { backgroundColor: colors.successLight }]}>
                    <Text style={[styles.savingsBadgeText, { color: colors.success }]}>
                      {cat.savingsBadge}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.vehicleName, { color: colors.textPrimary }]}>
                  {cat.name}
                </Text>

                <View style={styles.vehicleBottomRow}>
                  <Text style={[styles.vehicleFare, { color: colors.primary }]}>
                    ₹{cat.fare}
                  </Text>
                  <Text style={[styles.vehicleEta, { color: colors.textSecondary }]}>
                    {cat.eta}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* SMART FARE INTELLIGENCE BANNER */}
        <TouchableOpacity
          style={[styles.fareIntelBanner, { backgroundColor: '#F0EBFF', borderColor: '#D3C4F8' }]}
          onPress={() => navigation.navigate('FareIntelligence')}
          activeOpacity={0.8}
        >
          <View style={styles.fareIntelLeftGroup}>
            <View style={[styles.fareIntelIconWrap, { backgroundColor: colors.primary }]}>
              <Text style={{ fontSize: 16 }}>📊</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.fareIntelTitleRow}>
                <Text style={[styles.fareIntelTitleText, { color: colors.primary }]}>
                  Smart Fare Intelligence
                </Text>
                <View style={[styles.intelPill, { backgroundColor: '#E8FAF2' }]}>
                  <Text style={[styles.intelPillText, { color: colors.success }]}>Uber • Ola • Rapido</Text>
                </View>
              </View>
              <Text style={[styles.fareIntelSubText, { color: colors.textSecondary }]}>
                Compare multi-provider market fares against White Ship savings
              </Text>
            </View>
          </View>
          <Text style={[styles.fareIntelChevron, { color: colors.primary }]}>➔</Text>
        </TouchableOpacity>

        {/* 6. PRIMARY SEARCH / BOOK ACTION BUTTON */}
        <View style={styles.bottomActionBox}>
          <Button
            title={
              isSearchingRides
                ? 'Matching Shared Commuters...'
                : `Find Shared ${activeVehicleData.name} • ₹${activeVehicleData.fare}`
            }
            onPress={handleSearchSharedRides}
            variant="primary"
            size="lg"
            disabled={isSearchingRides}
          />
        </View>
      </ScrollView>

      {/* CITY SELECTOR MODAL */}
      <Modal
        visible={cityModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCityModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.cityModalSheet, { backgroundColor: colors.surface }]}>
            <View style={styles.modalSheetHeader}>
              <Text style={[styles.modalSheetTitle, { color: colors.textPrimary }]}>
                Select City
              </Text>
              <TouchableOpacity onPress={() => setCityModalVisible(false)}>
                <Text style={[styles.modalCloseText, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalSheetSubtitle, { color: colors.textSecondary }]}>
              White Ship covers major metropolitan and IT commute corridors
            </Text>

            <FlatList
              data={SUPPORTED_INDIAN_CITIES}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => {
                const isCurrent = selectedCity.id === item.id;
                const isPan = item.id === 'pan_india';
                return (
                  <TouchableOpacity
                    style={[
                      styles.cityRowItem,
                      {
                        backgroundColor: isCurrent ? colors.surfaceLight : 'transparent',
                        borderColor: isCurrent ? colors.primary : colors.cardBorder,
                      },
                    ]}
                    onPress={() => {
                      setSelectedCity(item);
                      setCityModalVisible(false);
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cityRowName, { color: isPan ? colors.primary : colors.textPrimary, fontWeight: isPan ? '800' : '700' }]}>
                        {isPan ? '🇮🇳 ' : '🏙️ '}{item.name}{isPan ? '' : `, ${item.state}`}
                      </Text>
                      <Text style={[styles.cityRowTagline, { color: colors.textSecondary }]}>
                        {item.tagline}
                      </Text>
                    </View>
                    {isCurrent && <Text style={[styles.checkMark, { color: colors.primary }]}>✓</Text>}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>

      {/* LOCATION SEARCH MODAL */}
      <Modal
        visible={searchModalVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setSearchModalVisible(false)}
      >
        <View style={[styles.searchModalScreen, { backgroundColor: colors.background }]}>
          <View
            style={[
              styles.searchModalTopBar,
              {
                backgroundColor: colors.surface,
                borderBottomColor: colors.cardBorder,
                paddingTop: topSafeInset,
              },
            ]}
          >
            <TouchableOpacity onPress={() => setSearchModalVisible(false)} style={styles.backTouch}>
              <Text style={[styles.backArrow, { color: colors.textPrimary }]}>←</Text>
            </TouchableOpacity>
            <Text style={[styles.searchModalHeadText, { color: colors.textPrimary }]}>
              {activeSearchType === 'pickup' ? 'Choose Pickup Point' : 'Where are you going?'}
            </Text>
          </View>

          <View style={[styles.searchFieldBox, { backgroundColor: colors.surface }]}>
            <View style={[styles.searchInputContainer, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
              <Text style={styles.searchLeadingIcon}>🔍</Text>
              <TextInput
                style={[styles.searchTextInput, { color: colors.textPrimary }]}
                placeholder={
                  selectedCity.id === 'pan_india'
                    ? 'Search any city, airport, tech park, station in India...'
                    : `Search any place, tech park, metro in ${selectedCity.name}...`
                }
                placeholderTextColor={colors.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoFocus={true}
                returnKeyType="search"
                clearButtonMode="while-editing"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearchBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Text style={[styles.clearSearchText, { color: colors.textSecondary }]}>✕</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Uber-Style Use Current Device Location Button */}
            <TouchableOpacity
              style={[styles.useCurrentGpsRow, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
              onPress={async () => {
                const ok = await useDeviceLocationAsPickup();
                if (ok) {
                  setSearchModalVisible(false);
                  setSearchQuery('');
                } else {
                  Alert.alert('GPS Location', 'Unable to retrieve device GPS. Please enable location permissions in settings.');
                }
              }}
            >
              <View style={[styles.useGpsIconWrap, { backgroundColor: colors.primary }]}>
                <Text style={{ fontSize: 15, color: '#FFFFFF' }}>🎯</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={[styles.useGpsTitle, { color: colors.primary }]}>
                  Use Current Device Location (GPS)
                </Text>
                <Text style={[styles.useGpsSubtitle, { color: colors.textSecondary }]}>
                  Live high-accuracy GPS fix with automatic road reverse geocoding
                </Text>
              </View>
              <Text style={[styles.useGpsArrow, { color: colors.primary }]}>➔</Text>
            </TouchableOpacity>

            {/* Quick Category Filter Pills */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.searchCategoryScroll} contentContainerStyle={styles.searchCategoryRow}>
              {[
                { key: 'all', label: 'All Places', icon: '📍' },
                { key: 'office', label: 'Tech Parks', icon: '🏢' },
                { key: 'transit', label: 'Stations', icon: '🚆' },
                { key: 'airport', label: 'Airports', icon: '✈️' },
                { key: 'popular', label: 'Hubs', icon: '⭐' },
              ].map((cat) => {
                const isActive = searchCategoryFilter === cat.key;
                return (
                  <TouchableOpacity
                    key={cat.key}
                    style={[
                      styles.searchCategoryChip,
                      {
                        backgroundColor: isActive ? colors.primary : colors.surfaceLight,
                        borderColor: isActive ? colors.primary : colors.cardBorder,
                      },
                    ]}
                    onPress={() => setSearchCategoryFilter(cat.key as any)}
                  >
                    <Text style={styles.searchCategoryIcon}>{cat.icon}</Text>
                    <Text style={[styles.searchCategoryText, { color: isActive ? '#FFFFFF' : colors.textPrimary, fontWeight: isActive ? '700' : '500' }]}>
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.searchStatusRow}>
              {isSearchingOnline ? (
                <Text style={{ fontSize: 11, color: colors.primary, fontWeight: '600' }}>
                  ⚡ Live Ola Maps recommendations matching across India...
                </Text>
              ) : (
                <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                  {searchQuery.trim().length >= 2
                    ? `Found ${searchResults.length} places across ${selectedCity.id === 'pan_india' ? 'Pan-India' : selectedCity.name}`
                    : `⚡ Recommended commute hubs across ${selectedCity.id === 'pan_india' ? 'Pan-India' : selectedCity.name}`}
                </Text>
              )}
            </View>
          </View>

          <FlatList
            data={searchResults}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.searchResultList}
            ListEmptyComponent={
              <View style={styles.emptySearchContainer}>
                <Text style={styles.emptySearchEmoji}>🔍</Text>
                <Text style={[styles.emptySearchTitle, { color: colors.textPrimary }]}>
                  No places found for "{searchQuery}"
                </Text>
                <Text style={[styles.emptySearchSubtitle, { color: colors.textSecondary }]}>
                  Try searching for cities like Mumbai, Delhi, Bengaluru, Pune, or corridors like Hinjewadi, Cyber City, BKC, or Airport.
                </Text>
                {searchCategoryFilter !== 'all' && (
                  <TouchableOpacity
                    style={[styles.resetFilterBtn, { backgroundColor: colors.primary }]}
                    onPress={() => setSearchCategoryFilter('all')}
                  >
                    <Text style={styles.resetFilterText}>Show All Categories</Text>
                  </TouchableOpacity>
                )}
              </View>
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.searchResultRow, { borderBottomColor: colors.cardBorder }]}
                onPress={() => handleSelectLocation(item)}
              >
                <View style={[styles.categoryIconWrap, { backgroundColor: colors.surfaceLight }]}>
                  <Text style={{ fontSize: 16 }}>
                    {item.category === 'office'
                      ? '🏢'
                      : item.category === 'airport'
                      ? '✈️'
                      : item.category === 'transit'
                      ? '🚆'
                      : '📍'}
                  </Text>
                </View>
                <View style={styles.searchResultTexts}>
                  <Text style={[styles.resultPlaceName, { color: colors.textPrimary }]}>
                    {item.name}
                  </Text>
                  <Text style={[styles.resultPlaceAddr, { color: colors.textSecondary }]} numberOfLines={1}>
                    {item.address}, {item.city}
                  </Text>
                </View>
                <Text style={[styles.selectPlaceChevron, { color: colors.primary }]}>➔</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1.5,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    shadowColor: '#5426C9',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  logoIconImage: {
    width: '100%',
    height: '100%',
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  womenPillTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  womenPillTagText: {
    fontSize: 10,
    fontWeight: '800',
  },
  womenBannerWrapper: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  womenBannerCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    padding: SPACING.md,
    shadowColor: '#FF2680',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
  },
  womenBannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  womenEmblemBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  womenBannerTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  womenBannerSubtitle: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  womenPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  womenPillItem: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  womenPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  autoDetectedLocationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    marginTop: 2,
    gap: 5,
    maxWidth: 200,
  },
  gpsPulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  autoDetectedCityText: {
    fontSize: 12,
    fontWeight: '700',
    maxWidth: 125,
  },
  autoGpsBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  autoGpsBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  citySelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 1,
  },
  cityText: {
    fontSize: 12,
    fontWeight: '600',
  },
  cityDropdownChevron: {
    fontSize: 12,
    fontWeight: '800',
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerIconEmoji: {
    fontSize: 16,
  },
  scrollArea: {
    flex: 1,
  },
  scrollAreaContent: {
    paddingBottom: 40,
  },
  modeTabsWrapper: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
  },
  modeTabsContainer: {
    flexDirection: 'row',
    borderRadius: RADIUS.full,
    padding: 4,
    borderWidth: 1.5,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeTabActive: {
    shadowColor: '#5426C9',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  modeTabText: {
    fontSize: 13,
    fontWeight: '700',
  },
  mapContainer: {
    position: 'relative',
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
  },
  liveIndicatorBadge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: '#EAE5F3',
  },
  liveGreenPulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#26B887',
    marginRight: 8,
  },
  liveIndicatorText: {
    color: '#211936',
    fontSize: 12,
    fontWeight: '700',
  },
  searchPanelCard: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
  },
  searchPanelTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
  },
  locationInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  dotMarker: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 12,
  },
  locationInputTexts: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  inputValue: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  editPrompt: {
    fontSize: 12,
    fontWeight: '700',
  },
  searchIconPill: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputSeparator: {
    height: 1,
    marginVertical: 10,
    marginLeft: 22,
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0EBFF',
  },
  shortcutChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  shortcutEmoji: {
    fontSize: 13,
    marginRight: 5,
  },
  shortcutLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  sectionSub: {
    fontSize: 12,
    fontWeight: '600',
  },
  vehicleGrid: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    gap: 8,
  },
  vehicleCard: {
    flex: 1,
    padding: 10,
    borderRadius: RADIUS.md,
    alignItems: 'flex-start',
  },
  vehicleHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    alignItems: 'center',
    marginBottom: 6,
  },
  vehicleEmoji: {
    fontSize: 22,
  },
  savingsBadge: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
  },
  savingsBadgeText: {
    fontSize: 8,
    fontWeight: '800',
  },
  vehicleName: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
  },
  vehicleBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    alignItems: 'flex-end',
  },
  vehicleFare: {
    fontSize: 14,
    fontWeight: '800',
  },
  vehicleEta: {
    fontSize: 10,
    fontWeight: '500',
  },
  bottomActionBox: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.md,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(33, 25, 54, 0.5)',
    justifyContent: 'flex-end',
  },
  cityModalSheet: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    maxHeight: screenHeight * 0.75,
  },
  modalSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalSheetTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  modalCloseText: {
    fontSize: 18,
    fontWeight: '700',
    padding: 4,
  },
  modalSheetSubtitle: {
    fontSize: 13,
    marginTop: 4,
    marginBottom: 16,
  },
  cityRowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    marginBottom: 8,
  },
  cityRowName: {
    fontSize: 15,
    fontWeight: '700',
  },
  cityRowTagline: {
    fontSize: 12,
    marginTop: 2,
  },
  checkMark: {
    fontSize: 16,
    fontWeight: '900',
  },
  searchModalScreen: {
    flex: 1,
  },
  searchModalTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1.5,
  },
  backTouch: {
    marginRight: 14,
    padding: 4,
  },
  backArrow: {
    fontSize: 24,
    fontWeight: '700',
  },
  searchModalHeadText: {
    fontSize: 18,
    fontWeight: '700',
  },
  searchFieldBox: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#ECEBFA',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    paddingHorizontal: 12,
  },
  searchLeadingIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchTextInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
  },
  clearSearchBtn: {
    padding: 6,
  },
  clearSearchText: {
    fontSize: 14,
    fontWeight: '700',
  },
  searchCategoryScroll: {
    marginTop: 10,
  },
  searchCategoryRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  searchCategoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  searchCategoryIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  searchCategoryText: {
    fontSize: 12,
  },
  searchStatusRow: {
    marginTop: 8,
  },
  emptySearchContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptySearchEmoji: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptySearchTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySearchSubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  resetFilterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  resetFilterText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  selectPlaceChevron: {
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 8,
  },
  searchResultList: {
    paddingHorizontal: SPACING.lg,
  },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  categoryIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  searchResultTexts: {
    flex: 1,
  },
  resultPlaceName: {
    fontSize: 15,
    fontWeight: '700',
  },
  resultPlaceAddr: {
    fontSize: 12,
    marginTop: 2,
  },
  fareIntelBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    marginTop: SPACING.md,
  },
  fareIntelLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  fareIntelIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  fareIntelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fareIntelTitleText: {
    fontSize: 13,
    fontWeight: '800',
    marginRight: 6,
  },
  intelPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  intelPillText: {
    fontSize: 9,
    fontWeight: '700',
  },
  fareIntelSubText: {
    fontSize: 11,
    marginTop: 2,
  },
  fareIntelChevron: {
    fontSize: 16,
    fontWeight: '700',
  },
  useCurrentGpsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    marginLeft: 8,
  },
  gpsChipIcon: {
    fontSize: 12,
    marginRight: 3,
  },
  gpsChipLabel: {
    fontSize: 11,
    fontWeight: '800',
  },
  useCurrentGpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    marginTop: 10,
    marginBottom: 6,
  },
  useGpsIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  useGpsTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  useGpsSubtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  useGpsArrow: {
    fontSize: 15,
    fontWeight: '800',
    marginLeft: 8,
  },
});
