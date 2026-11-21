import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Dimensions,
  Platform,
} from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { InteractiveMap } from '../components/InteractiveMap';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { useRideStore } from '../store/useRideStore';

const { width } = Dimensions.get('window');

interface VehicleTier {
  id: string;
  name: string;
  icon: string;
  eta: string;
  fare: number;
  soloFare: number;
  savings: number;
  badge?: string;
  badgeColor?: 'success' | 'danger' | 'primary' | 'warning';
}

const VEHICLE_TIERS: VehicleTier[] = [
  {
    id: 'cab',
    name: 'BlackShip Cab',
    icon: '🚕',
    eta: '3 mins away',
    fare: 120,
    soloFare: 240,
    savings: 120,
    badge: 'Popular • 50% Off',
    badgeColor: 'success',
  },
  {
    id: 'auto',
    name: 'Shared Auto',
    icon: '🛺',
    eta: '2 mins away',
    fare: 65,
    soloFare: 130,
    savings: 65,
    badge: 'Fastest Pickup',
    badgeColor: 'primary',
  },
  {
    id: 'women',
    name: 'Women-Only',
    icon: '🌸',
    eta: '4 mins away',
    fare: 115,
    soloFare: 230,
    savings: 115,
    badge: 'Verified Female',
    badgeColor: 'warning',
  },
  {
    id: 'carpool',
    name: 'City Carpool',
    icon: '🚗',
    eta: '6 mins away',
    fare: 85,
    soloFare: 210,
    savings: 125,
    badge: 'Fuel Split',
    badgeColor: 'primary',
  },
  {
    id: 'moto',
    name: 'BlackShip Moto',
    icon: '🛵',
    eta: '1 min away',
    fare: 35,
    soloFare: 80,
    savings: 45,
    badge: 'Quickest',
    badgeColor: 'success',
  },
];

const RECENT_DESTINATIONS = [
  { id: '1', title: 'Work', subtitle: 'Hinjewadi Phase 1 (Wipro Circle)', icon: '💼', dist: '7.2 km' },
  { id: '2', title: 'Home', subtitle: 'Wakad Datta Mandir, Pune', icon: '🏠', dist: '0.4 km' },
  { id: '3', title: 'Infosys Circle', subtitle: 'Hinjewadi Phase 2', icon: '🏢', dist: '8.4 km' },
  { id: '4', title: 'EON IT Park', subtitle: 'Kharadi World Trade Center', icon: '🏙️', dist: '18.5 km' },
];

export const HomeScreen = ({ navigation }: any) => {
  const { colors, isDark, toggleTheme } = useTheme();
  const { currentUser, selectMatch, createJourney } = useRideStore();
  const [destination, setDestination] = useState('Hinjewadi Phase 1 (Wipro Circle)');
  const [selectedTier, setSelectedTier] = useState<string>('cab');
  const [isSearching, setIsSearching] = useState(false);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);

  const activeTier = VEHICLE_TIERS.find((t) => t.id === selectedTier) || VEHICLE_TIERS[0];

  const handleBookRide = async () => {
    setIsSearching(true);
    // Instant Uber-style match discovery
    setTimeout(() => {
      setIsSearching(false);
      setBookingConfirmed(true);
      // Navigate to active trip screen
      setTimeout(() => {
        setBookingConfirmed(false);
        navigation.navigate('Activity');
      }, 900);
    }, 1200);
  };

  const handleSelectRecent = (dest: (typeof RECENT_DESTINATIONS)[0]) => {
    setDestination(dest.subtitle);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── Top Floating Uber Bar ────────────────────────────────────────────── */}
      <View style={[styles.topBar, { backgroundColor: colors.surface, borderBottomColor: colors.cardBorder }, SHADOWS.sm]}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => navigation.navigate('Account')}
          style={styles.profileTrigger}
        >
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>{currentUser?.name?.[0] || 'R'}</Text>
          </View>
          <View>
            <View style={styles.locationTitleRow}>
              <Text style={[styles.cityText, { color: colors.textPrimary }]}>Wakad, Pune</Text>
              <Text style={{ fontSize: 11, color: colors.textMuted }}> ▾</Text>
            </View>
            <Text style={[styles.ratingSubtext, { color: colors.textSecondary }]}>
              ★ {currentUser?.avg_rating || '4.95'} • Verified
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.topRightActions}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={toggleTheme}
            style={[styles.circleAction, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
          >
            <Text style={{ fontSize: 16 }}>{isDark ? '☀️' : '🌙'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Safety')}
            style={[styles.sosPill, { backgroundColor: colors.danger }, SHADOWS.sm]}
          >
            <Text style={styles.sosText}>SOS</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── Live Corridor Map View ─────────────────────────────────────────── */}
        <View style={styles.mapContainer}>
          <InteractiveMap
            height={220}
            selectedRoute={{
              pickup: 'Wakad Datta Mandir',
              destination: destination,
              distanceKm: 7.2,
              durationMin: 18,
            }}
            onSelectPin={() => navigation.navigate('RideRadar')}
          />
          {/* Map Overlay Badge */}
          <View style={[styles.mapFloatingPill, { backgroundColor: colors.surface, borderColor: colors.cardBorder }, SHADOWS.md]}>
            <View style={styles.liveGreenDot} />
            <Text style={[styles.mapPillText, { color: colors.textPrimary }]}>
              14 Shared Cabs Active on Wakad-Hinjewadi
            </Text>
          </View>
        </View>

        {/* ── Uber "Where to?" Search Card ────────────────────────────────────── */}
        <View style={styles.bookingCardSection}>
          <Card style={[styles.searchBoxCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }, SHADOWS.sm]}>
            {/* Pickup */}
            <View style={styles.addressRow}>
              <View style={[styles.routeDot, { backgroundColor: colors.success }]} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.addressLabel, { color: colors.textMuted }]}>PICKUP</Text>
                <Text style={[styles.addressValue, { color: colors.textPrimary }]} numberOfLines={1}>
                  Current Location • Wakad Datta Mandir
                </Text>
              </View>
            </View>

            <View style={[styles.dividerLine, { backgroundColor: colors.cardBorder }]} />

            {/* Destination */}
            <View style={styles.addressRow}>
              <View style={[styles.routeSquare, { backgroundColor: colors.primary }]} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.addressLabel, { color: colors.textMuted }]}>WHERE TO?</Text>
                <TextInput
                  style={[styles.destinationInput, { color: colors.textPrimary }]}
                  value={destination}
                  onChangeText={setDestination}
                  placeholder="Enter destination or IT hub..."
                  placeholderTextColor={colors.textMuted}
                />
              </View>
            </View>
          </Card>

          {/* ── Quick Saved Destinations Chips ─────────────────────────────────── */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.recentChipsScroll}>
            {RECENT_DESTINATIONS.map((dest) => (
              <TouchableOpacity
                key={dest.id}
                activeOpacity={0.75}
                onPress={() => handleSelectRecent(dest)}
                style={[
                  styles.recentChip,
                  {
                    backgroundColor: destination === dest.subtitle ? colors.primaryLight + '22' : colors.surface,
                    borderColor: destination === dest.subtitle ? colors.primary : colors.cardBorder,
                  },
                ]}
              >
                <Text style={styles.chipIcon}>{dest.icon}</Text>
                <View>
                  <Text style={[styles.chipTitle, { color: colors.textPrimary }]}>{dest.title}</Text>
                  <Text style={[styles.chipSubtitle, { color: colors.textMuted }]}>{dest.dist}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* ── Uber Vehicle Tier Selector ─────────────────────────────────────── */}
          <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>Choose a ride</Text>
          <View style={styles.tiersContainer}>
            {VEHICLE_TIERS.map((tier) => {
              const isSelected = selectedTier === tier.id;
              return (
                <TouchableOpacity
                  key={tier.id}
                  activeOpacity={0.85}
                  onPress={() => setSelectedTier(tier.id)}
                  style={[
                    styles.tierCard,
                    {
                      backgroundColor: isSelected ? (isDark ? '#16233B' : '#EBF4FF') : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.cardBorder,
                    },
                    isSelected && SHADOWS.sm,
                  ]}
                >
                  <Text style={styles.tierIcon}>{tier.icon}</Text>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={styles.tierNameRow}>
                      <Text style={[styles.tierName, { color: colors.textPrimary }]}>{tier.name}</Text>
                      {tier.badge && (
                        <Badge label={tier.badge} variant={tier.badgeColor || 'primary'} />
                      )}
                    </View>
                    <Text style={[styles.tierEta, { color: colors.textSecondary }]}>{tier.eta}</Text>
                  </View>

                  <View style={styles.tierPricing}>
                    <Text style={[styles.tierFare, { color: colors.textPrimary }]}>₹{tier.fare}</Text>
                    <Text style={[styles.tierSoloFare, { color: colors.textMuted }]}>
                      <s>₹{tier.soloFare}</s>
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* ── 1-Tap Booking CTA ─────────────────────────────────────────────── */}
          <View style={styles.bookingActionBox}>
            <Button
              title={
                isSearching
                  ? 'Connecting with Co-Riders...'
                  : bookingConfirmed
                  ? '✓ Ride Confirmed! Opening Journey...'
                  : `Request ${activeTier.name} • ₹${activeTier.fare}`
              }
              onPress={handleBookRide}
              loading={isSearching}
              variant={bookingConfirmed ? 'success' : 'primary'}
              size="lg"
              style={styles.confirmButton}
            />
            <Text style={[styles.savingsNote, { color: colors.success }]}>
              🎉 You save ₹{activeTier.savings} on this trip with verified co-riders
            </Text>
          </View>

          {/* ── Verified Co-Riders Nearby ─────────────────────────────────────── */}
          <View style={styles.coRidersHeader}>
            <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
              Verified Co-Riders Nearby
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('RideRadar')}>
              <Text style={[styles.seeAllText, { color: colors.primary }]}>See all ▾</Text>
            </TouchableOpacity>
          </View>

          <Card style={[styles.coRiderCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.coRiderRow}>
              <View style={[styles.coRiderAvatar, { backgroundColor: '#38BDF8' }]}>
                <Text style={styles.coRiderAvatarText}>A</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <View style={styles.coRiderNameRow}>
                  <Text style={[styles.coRiderName, { color: colors.textPrimary }]}>Ananya Deshmukh</Text>
                  <Text style={[styles.verifiedBadge, { color: colors.success }]}>✓ Verified</Text>
                </View>
                <Text style={[styles.coRiderSub, { color: colors.textSecondary }]}>
                  ★ 4.95 • Infosys Pune • Leaves in 8 mins
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.coRiderFare, { color: colors.textPrimary }]}>₹120</Text>
                <Text style={[styles.coRiderSave, { color: colors.success }]}>Save 50%</Text>
              </View>
            </View>
            <Button
              title="Join Ride"
              size="sm"
              variant="outline"
              onPress={() => navigation.navigate('Activity')}
              style={{ marginTop: 10 }}
            />
          </Card>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    paddingTop: Platform.OS === 'ios' ? 48 : 36,
    paddingBottom: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  profileTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  locationTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cityText: {
    fontSize: 15,
    fontWeight: '700',
  },
  ratingSubtext: {
    fontSize: 11,
    marginTop: 1,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  circleAction: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  sosPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  sosText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  mapContainer: {
    position: 'relative',
  },
  mapFloatingPill: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    gap: 8,
  },
  liveGreenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  mapPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  bookingCardSection: {
    paddingHorizontal: 16,
    marginTop: 12,
  },
  searchBoxCard: {
    padding: 14,
    borderRadius: RADIUS.lg,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  routeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  routeSquare: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  addressLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  addressValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  destinationInput: {
    fontSize: 14,
    fontWeight: '600',
    padding: 0,
    margin: 0,
  },
  dividerLine: {
    height: 1,
    marginVertical: 10,
    marginLeft: 22,
  },
  recentChipsScroll: {
    marginTop: 12,
    marginBottom: 8,
  },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginRight: 10,
    gap: 8,
  },
  chipIcon: {
    fontSize: 16,
  },
  chipTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  chipSubtitle: {
    fontSize: 10,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 16,
    marginBottom: 10,
    letterSpacing: -0.3,
  },
  tiersContainer: {
    gap: 8,
  },
  tierCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  tierIcon: {
    fontSize: 28,
  },
  tierNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tierName: {
    fontSize: 14,
    fontWeight: '700',
  },
  tierEta: {
    fontSize: 12,
    marginTop: 2,
  },
  tierPricing: {
    alignItems: 'flex-end',
  },
  tierFare: {
    fontSize: 16,
    fontWeight: '800',
  },
  tierSoloFare: {
    fontSize: 11,
  },
  bookingActionBox: {
    marginTop: 16,
    alignItems: 'center',
  },
  confirmButton: {
    width: '100%',
    borderRadius: RADIUS.lg,
  },
  savingsNote: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  coRidersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '600',
  },
  coRiderCard: {
    padding: 14,
    borderRadius: RADIUS.md,
    marginTop: 6,
  },
  coRiderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  coRiderAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coRiderAvatarText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  coRiderNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  coRiderName: {
    fontSize: 14,
    fontWeight: '700',
  },
  verifiedBadge: {
    fontSize: 11,
    fontWeight: '600',
  },
  coRiderSub: {
    fontSize: 11,
    marginTop: 2,
  },
  coRiderFare: {
    fontSize: 15,
    fontWeight: '800',
  },
  coRiderSave: {
    fontSize: 11,
    fontWeight: '600',
  },
});
