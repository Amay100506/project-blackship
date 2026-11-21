import React, { useState, useMemo } from 'react';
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
} from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { LiveInteractiveMap } from '../components/LiveInteractiveMap';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { useRideStore } from '../store/useRideStore';
import {
  SUPPORTED_INDIAN_CITIES,
  CityOption,
  LocationItem,
  searchPanIndiaPlaces,
  calculateFares,
  generateRoutePoints,
} from '../services/indiaLocationService';

const { width, height: screenHeight } = Dimensions.get('window');

export const HomeScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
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
  } = useRideStore();

  // Modals state
  const [cityModalVisible, setCityModalVisible] = useState(false);
  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const [activeSearchType, setActiveSearchType] = useState<'pickup' | 'dropoff'>('dropoff');
  const [searchQuery, setSearchQuery] = useState('');
  const [bookingInProgress, setBookingInProgress] = useState(false);

  // Dynamic Fares calculated from actual distance
  const vehicleEstimates = useMemo(() => {
    return calculateFares(tripDistanceKm);
  }, [tripDistanceKm]);

  const selectedTierData = useMemo(() => {
    return vehicleEstimates.find((v) => v.id === selectedVehicleTier) || vehicleEstimates[0];
  }, [vehicleEstimates, selectedVehicleTier]);

  // Route points for map polyline
  const routePoints = useMemo(() => {
    if (!dropoffLocation) return [];
    return generateRoutePoints(
      { latitude: pickupLocation.latitude, longitude: pickupLocation.longitude },
      { latitude: dropoffLocation.latitude, longitude: dropoffLocation.longitude }
    );
  }, [pickupLocation, dropoffLocation]);

  // Search results
  const searchResults = useMemo(() => {
    return searchPanIndiaPlaces(searchQuery, selectedCity.name);
  }, [searchQuery, selectedCity]);

  // Handle City Selection
  const handleSelectCity = (city: CityOption) => {
    setSelectedCity(city);
    setCityModalVisible(false);
  };

  // Handle Location Selection
  const handleSelectLocation = (loc: LocationItem) => {
    if (activeSearchType === 'pickup') {
      setPickupLocation(loc);
    } else {
      setDropoffLocation(loc);
    }
    setSearchModalVisible(false);
    setSearchQuery('');
  };

  // 1-Tap Booking Execution
  const handleConfirmRide = () => {
    if (!dropoffLocation) {
      setActiveSearchType('dropoff');
      setSearchModalVisible(true);
      return;
    }

    setBookingInProgress(true);
    setTimeout(() => {
      confirmBooking(selectedTierData.id, selectedTierData.fareRupees);
      setBookingInProgress(false);
      navigation.navigate('Activity');
    }, 1200);
  };

  const handleSosPress = () => {
    Alert.alert(
      '🚨 Pan-India Emergency SOS',
      `Trigger emergency alert in ${selectedCity.name}? This will notify your emergency contacts and police control room (112).`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'ACTIVATE SOS',
          style: 'destructive',
          onPress: () => {
            triggerSos();
            navigation.navigate('Safety');
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* 1. TOP UBER-STYLE FLOATING BAR */}
      <View style={[styles.topBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        {/* City Selector Pill */}
        <TouchableOpacity
          style={[styles.cityPill, { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' }]}
          onPress={() => setCityModalVisible(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.cityFlag}>🇮🇳</Text>
          <Text style={[styles.cityName, { color: colors.text }]}>{selectedCity.name}</Text>
          <Text style={[styles.dropdownChevron, { color: colors.textSecondary }]}>▾</Text>
        </TouchableOpacity>

        {/* User Rating & SOS Pill */}
        <View style={styles.topRightActions}>
          <View style={[styles.ratingPill, { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' }]}>
            <Text style={styles.starIcon}>★</Text>
            <Text style={[styles.ratingText, { color: colors.text }]}>
              {currentUser?.avg_rating ? currentUser.avg_rating.toFixed(2) : '4.95'}
            </Text>
          </View>

          <TouchableOpacity style={styles.sosButton} onPress={handleSosPress} activeOpacity={0.8}>
            <Text style={styles.sosText}>🚨 SOS</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={styles.scrollContentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* 2. REAL INTERACTIVE LEAFLET / OSM LIVE MAP */}
        <View style={styles.mapWrapper}>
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
            vehicleType={
              selectedTierData.id === 'shared_auto'
                ? 'auto'
                : selectedTierData.id === 'moto'
                ? 'moto'
                : selectedTierData.id === 'carpool'
                ? 'carpool'
                : 'cab'
            }
            height={260}
            showNearbyDrivers={true}
          />

          {/* Floating Density Badge */}
          <View style={styles.floatingDensityPill}>
            <View style={styles.greenPulseDot} />
            <Text style={styles.densityText}>
              {selectedCity.name} Live Commuters Active • {tripEtaMinutes} min trip
            </Text>
          </View>
        </View>

        {/* 3. UBER-STYLE "WHERE TO?" SEARCH CARD */}
        <Card style={[styles.searchCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {/* Pickup Row */}
          <TouchableOpacity
            style={styles.locationRow}
            onPress={() => {
              setActiveSearchType('pickup');
              setSearchModalVisible(true);
            }}
            activeOpacity={0.7}
          >
            <View style={styles.greenDot} />
            <View style={styles.locationInput}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>PICKUP POINT</Text>
              <Text style={[styles.inputValue, { color: colors.text }]} numberOfLines={1}>
                {pickupLocation.name}
              </Text>
            </View>
            <Text style={[styles.changeLink, { color: colors.primary }]}>Change</Text>
          </TouchableOpacity>

          <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />

          {/* Dropoff Row */}
          <TouchableOpacity
            style={styles.locationRow}
            onPress={() => {
              setActiveSearchType('dropoff');
              setSearchModalVisible(true);
            }}
            activeOpacity={0.7}
          >
            <View style={styles.redSquare} />
            <View style={styles.locationInput}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>DESTINATION</Text>
              <Text
                style={[
                  styles.inputValue,
                  { color: dropoffLocation ? colors.text : colors.textSecondary },
                ]}
                numberOfLines={1}
              >
                {dropoffLocation ? dropoffLocation.name : 'Where to in ' + selectedCity.name + '?'}
              </Text>
            </View>
            <View style={[styles.searchPillButton, { backgroundColor: colors.primary }]}>
              <Text style={styles.searchPillText}>🔍 Search</Text>
            </View>
          </TouchableOpacity>

          {/* Quick Shortcuts */}
          <View style={styles.shortcutRow}>
            <TouchableOpacity
              style={[styles.shortcutPill, { backgroundColor: isDark ? '#1E293B' : '#F8FAFC' }]}
              onPress={() => {
                const work = searchPanIndiaPlaces('Campus', selectedCity.name)[0] || searchPanIndiaPlaces('Park', selectedCity.name)[0];
                if (work) setDropoffLocation(work);
              }}
            >
              <Text style={styles.shortcutIcon}>💼</Text>
              <Text style={[styles.shortcutText, { color: colors.text }]}>Work</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.shortcutPill, { backgroundColor: isDark ? '#1E293B' : '#F8FAFC' }]}
              onPress={() => {
                const airport = searchPanIndiaPlaces('Airport', selectedCity.name)[0];
                if (airport) setDropoffLocation(airport);
              }}
            >
              <Text style={styles.shortcutIcon}>✈️</Text>
              <Text style={[styles.shortcutText, { color: colors.text }]}>Airport</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.shortcutPill, { backgroundColor: isDark ? '#1E293B' : '#F8FAFC' }]}
              onPress={() => {
                const transit = searchPanIndiaPlaces('Station', selectedCity.name)[0] || searchPanIndiaPlaces('Metro', selectedCity.name)[0];
                if (transit) setDropoffLocation(transit);
              }}
            >
              <Text style={styles.shortcutIcon}>🚆</Text>
              <Text style={[styles.shortcutText, { color: colors.text }]}>Station</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* 4. VEHICLE TIER SELECTION (UBER / LYFT CAROUSEL) */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Choose a Ride</Text>
          <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
            {tripDistanceKm} km • ~{tripEtaMinutes} mins
          </Text>
        </View>

        <View style={styles.tierContainer}>
          {vehicleEstimates.map((tier) => {
            const isSelected = selectedTierData.id === tier.id;
            return (
              <TouchableOpacity
                key={tier.id}
                style={[
                  styles.tierCard,
                  {
                    backgroundColor: isSelected
                      ? isDark
                        ? '#1E293B'
                        : '#EFF6FF'
                      : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setSelectedVehicleTier(tier.id)}
                activeOpacity={0.8}
              >
                <View style={styles.tierTopRow}>
                  <Text style={styles.tierIcon}>{tier.icon}</Text>
                  <View style={styles.tierInfo}>
                    <View style={styles.tierTitleRow}>
                      <Text style={[styles.tierName, { color: colors.text }]}>{tier.name}</Text>
                      <Text style={[styles.tierCapacity, { color: colors.textSecondary }]}>
                        {tier.capacity}
                      </Text>
                    </View>
                    <Text style={[styles.tierDescription, { color: colors.textSecondary }]}>
                      {tier.description}
                    </Text>
                  </View>
                  <View style={styles.tierPriceBox}>
                    <Text style={[styles.tierPrice, { color: colors.text }]}>
                      ₹{tier.fareRupees}
                    </Text>
                    {tier.savingsRupees > 0 && (
                      <Text style={styles.tierOriginalPrice}>₹{tier.originalFareRupees}</Text>
                    )}
                  </View>
                </View>

                {tier.badge && (
                  <View style={styles.tierBadgeRow}>
                    <Badge
                      label={tier.badge}
                      variant={tier.id === 'women_only' ? 'danger' : 'success'}
                      size="sm"
                    />
                    <Text style={[styles.tierEta, { color: colors.textSecondary }]}>
                      • {tier.etaMins} mins away
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 5. ONE-TAP INSTANT BOOKING BUTTON */}
        <View style={styles.actionSection}>
          <Button
            title={
              bookingInProgress
                ? 'Finding Best Match & Route...'
                : `Confirm ${selectedTierData.name} • ₹${selectedTierData.fareRupees}`
            }
            onPress={handleConfirmRide}
            variant="primary"
            size="lg"
            disabled={bookingInProgress}
          />
        </View>
      </ScrollView>

      {/* 6. PAN-INDIA CITY SELECTOR MODAL */}
      <Modal
        visible={cityModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCityModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.cityModalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Select City in India
              </Text>
              <TouchableOpacity onPress={() => setCityModalVisible(false)}>
                <Text style={[styles.closeIcon, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              Black Ship covers major tech and urban corridors nationwide
            </Text>

            <FlatList
              data={SUPPORTED_INDIAN_CITIES}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const isCurrent = selectedCity.id === item.id;
                return (
                  <TouchableOpacity
                    style={[
                      styles.cityListItem,
                      {
                        backgroundColor: isCurrent
                          ? isDark
                            ? '#1E293B'
                            : '#EFF6FF'
                          : 'transparent',
                        borderColor: isCurrent ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => handleSelectCity(item)}
                  >
                    <View>
                      <Text style={[styles.cityItemName, { color: colors.text }]}>
                        {item.name}, {item.state}
                      </Text>
                      <Text style={[styles.cityItemTagline, { color: colors.textSecondary }]}>
                        {item.tagline}
                      </Text>
                    </View>
                    {isCurrent && <Text style={styles.selectedCheckmark}>✓</Text>}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>

      {/* 7. PAN-INDIA LOCATION SEARCH MODAL */}
      <Modal
        visible={searchModalVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setSearchModalVisible(false)}
      >
        <View style={[styles.searchModalScreen, { backgroundColor: colors.background }]}>
          <View style={[styles.searchModalHeader, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
            <TouchableOpacity onPress={() => setSearchModalVisible(false)} style={styles.backButton}>
              <Text style={[styles.backText, { color: colors.text }]}>←</Text>
            </TouchableOpacity>
            <Text style={[styles.searchModalTitle, { color: colors.text }]}>
              {activeSearchType === 'pickup' ? 'Select Pickup Location' : 'Where To?'}
            </Text>
          </View>

          {/* Search Input Bar */}
          <View style={[styles.searchInputContainer, { backgroundColor: colors.surface }]}>
            <TextInput
              style={[styles.searchInputField, { color: colors.text, backgroundColor: isDark ? '#1E293B' : '#F1F5F9' }]}
              placeholder={`Search places, tech parks, metro stations in ${selectedCity.name}...`}
              placeholderTextColor={colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus={true}
            />
          </View>

          {/* Search Results List */}
          <FlatList
            data={searchResults}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.resultsList}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.resultItem, { borderBottomColor: colors.border }]}
                onPress={() => handleSelectLocation(item)}
              >
                <View style={styles.resultPinIcon}>
                  <Text style={styles.pinEmoji}>
                    {item.category === 'office'
                      ? '🏢'
                      : item.category === 'airport'
                      ? '✈️'
                      : item.category === 'transit'
                      ? '🚆'
                      : '📍'}
                  </Text>
                </View>
                <View style={styles.resultDetails}>
                  <Text style={[styles.resultName, { color: colors.text }]}>{item.name}</Text>
                  <Text style={[styles.resultAddress, { color: colors.textSecondary }]} numberOfLines={1}>
                    {item.address}, {item.city}
                  </Text>
                </View>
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  cityFlag: {
    fontSize: 16,
    marginRight: 6,
  },
  cityName: {
    fontSize: 15,
    fontWeight: '700',
  },
  dropdownChevron: {
    fontSize: 12,
    marginLeft: 6,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    marginRight: 8,
  },
  starIcon: {
    fontSize: 12,
    color: '#EAB308',
    marginRight: 4,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sosButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  sosText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  scrollContent: {
    flex: 1,
  },
  scrollContentContainer: {
    paddingBottom: 40,
  },
  mapWrapper: {
    position: 'relative',
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
  },
  floatingDensityPill: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  greenPulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 8,
  },
  densityText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '600',
  },
  searchCard: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  greenDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10B981',
    marginRight: 12,
  },
  redSquare: {
    width: 10,
    height: 10,
    backgroundColor: '#EF4444',
    marginRight: 12,
  },
  locationInput: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  inputValue: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 2,
  },
  changeLink: {
    fontSize: 13,
    fontWeight: '600',
  },
  searchPillButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  searchPillText: {
    color: '#000000',
    fontSize: 12,
    fontWeight: '700',
  },
  rowDivider: {
    height: 1,
    marginVertical: 10,
    marginLeft: 22,
  },
  shortcutRow: {
    flexDirection: 'row',
    marginTop: 12,
    paddingTop: 8,
  },
  shortcutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    marginRight: 8,
  },
  shortcutIcon: {
    fontSize: 13,
    marginRight: 6,
  },
  shortcutText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  sectionSubtitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  tierContainer: {
    paddingHorizontal: SPACING.md,
  },
  tierCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    marginBottom: 8,
  },
  tierTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tierIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  tierInfo: {
    flex: 1,
  },
  tierTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tierName: {
    fontSize: 16,
    fontWeight: '700',
    marginRight: 8,
  },
  tierCapacity: {
    fontSize: 12,
    fontWeight: '500',
  },
  tierDescription: {
    fontSize: 12,
    marginTop: 2,
  },
  tierPriceBox: {
    alignItems: 'flex-end',
  },
  tierPrice: {
    fontSize: 18,
    fontWeight: '800',
  },
  tierOriginalPrice: {
    fontSize: 12,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  tierBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 6,
  },
  tierEta: {
    fontSize: 12,
    marginLeft: 6,
    fontWeight: '500',
  },
  actionSection: {
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  cityModalContent: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    maxHeight: screenHeight * 0.7,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  closeIcon: {
    fontSize: 18,
    fontWeight: '700',
    padding: 4,
  },
  modalSubtitle: {
    fontSize: 13,
    marginTop: 4,
    marginBottom: 16,
  },
  cityListItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginBottom: 8,
  },
  cityItemName: {
    fontSize: 15,
    fontWeight: '700',
  },
  cityItemTagline: {
    fontSize: 12,
    marginTop: 2,
  },
  selectedCheckmark: {
    fontSize: 16,
    color: '#00E5FF',
    fontWeight: '900',
  },
  searchModalScreen: {
    flex: 1,
  },
  searchModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
  },
  backButton: {
    marginRight: 12,
    padding: 4,
  },
  backText: {
    fontSize: 24,
    fontWeight: '700',
  },
  searchModalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  searchInputContainer: {
    padding: SPACING.md,
  },
  searchInputField: {
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  resultsList: {
    paddingHorizontal: SPACING.md,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  resultPinIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(51, 65, 85, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  pinEmoji: {
    fontSize: 18,
  },
  resultDetails: {
    flex: 1,
  },
  resultName: {
    fontSize: 15,
    fontWeight: '700',
  },
  resultAddress: {
    fontSize: 12,
    marginTop: 2,
  },
});
