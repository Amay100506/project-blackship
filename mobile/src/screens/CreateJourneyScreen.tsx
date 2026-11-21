import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, StatusBar } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { LiveInteractiveMap } from '../components/LiveInteractiveMap';
import { useRideStore } from '../store/useRideStore';
import { generateRoutePoints } from '../services/indiaLocationService';

const VEHICLES = [
  { id: 'bike', label: 'Bike', icon: '🛵', maxSeats: 1, fareHint: '₹35 - ₹45' },
  { id: 'auto', label: 'Auto', icon: '🛺', maxSeats: 2, fareHint: '₹60 - ₹75' },
  { id: 'car', label: 'Car', icon: '🚙', maxSeats: 4, fareHint: '₹85 - ₹110' },
  { id: 'cab', label: 'Cab', icon: '🚗', maxSeats: 3, fareHint: '₹110 - ₹140' },
];

export const CreateJourneyScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const { selectedCity, pickupLocation, dropoffLocation } = useRideStore();
  const [pickup, setPickup] = useState(pickupLocation?.name || 'Wakad Chowk');
  const [destination, setDestination] = useState(dropoffLocation?.name || 'Infosys Phase 1 Circle');
  const [selectedVehicle, setSelectedVehicle] = useState('car');
  const [seats, setSeats] = useState(2);
  const [timeText, setTimeText] = useState('Today, 8:45 AM');
  const [notes, setNotes] = useState('Daily corporate commute, AC car, smooth ride.');
  const [loading, setLoading] = useState(false);

  const routePoints = useMemo(() => {
    if (!dropoffLocation) return [];
    return generateRoutePoints(
      { latitude: pickupLocation.latitude, longitude: pickupLocation.longitude },
      { latitude: dropoffLocation.latitude, longitude: dropoffLocation.longitude }
    );
  }, [pickupLocation, dropoffLocation]);

  const handleSubmit = async () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      Alert.alert(
        'Ride Published!',
        `Your shared ride from ${pickup} to ${destination} is now visible to commuters in ${selectedCity.name}.`,
        [
          {
            text: 'View Available Matches',
            onPress: () => navigation.navigate('SearchResults'),
          },
        ]
      );
    }, 600);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <Header
        title="Offer a Ride"
        subtitle={`${selectedCity.name} Commute Corridor`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Route Map Preview */}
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
            height={180}
            showNearbyDrivers={false}
          />
        </View>

        {/* Route Details Card */}
        <Card style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: colors.textSecondary }]}>ROUTE DETAILS</Text>

          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>PICKUP LOCATION</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: colors.surfaceLight, color: colors.textPrimary, borderColor: colors.cardBorder }]}
            value={pickup}
            onChangeText={setPickup}
            placeholder="Starting Point"
            placeholderTextColor={colors.textMuted}
          />

          <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 12 }]}>DESTINATION</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: colors.surfaceLight, color: colors.textPrimary, borderColor: colors.cardBorder }]}
            value={destination}
            onChangeText={setDestination}
            placeholder="Drop-off Point"
            placeholderTextColor={colors.textMuted}
          />

          <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 12 }]}>DEPARTURE TIME</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: colors.surfaceLight, color: colors.textPrimary, borderColor: colors.cardBorder }]}
            value={timeText}
            onChangeText={setTimeText}
            placeholder="e.g. Today, 8:45 AM"
            placeholderTextColor={colors.textMuted}
          />
        </Card>

        {/* Vehicle Selection */}
        <Card style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: colors.textSecondary }]}>SELECT VEHICLE TYPE</Text>
          <View style={styles.vehicleRow}>
            {VEHICLES.map((v) => {
              const isSelected = selectedVehicle === v.id;
              return (
                <TouchableOpacity
                  key={v.id}
                  style={[
                    styles.vehiclePill,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.surfaceLight,
                      borderColor: isSelected ? colors.primary : colors.cardBorder,
                    },
                  ]}
                  onPress={() => setSelectedVehicle(v.id)}
                >
                  <Text style={styles.vehiclePillEmoji}>{v.icon}</Text>
                  <Text
                    style={[
                      styles.vehiclePillLabel,
                      { color: isSelected ? '#FFFFFF' : colors.textPrimary },
                    ]}
                  >
                    {v.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Seats Stepper */}
          <View style={styles.seatsRow}>
            <View>
              <Text style={[styles.seatsTitle, { color: colors.textPrimary }]}>Available Seats</Text>
              <Text style={[styles.seatsSub, { color: colors.textSecondary }]}>
                Maximum passenger co-riders
              </Text>
            </View>

            <View style={styles.stepperContainer}>
              <TouchableOpacity
                style={[styles.stepBtn, { backgroundColor: colors.surfaceLight }]}
                onPress={() => setSeats((prev) => Math.max(1, prev - 1))}
              >
                <Text style={[styles.stepBtnText, { color: colors.textPrimary }]}>-</Text>
              </TouchableOpacity>
              <Text style={[styles.stepNumber, { color: colors.primary }]}>{seats}</Text>
              <TouchableOpacity
                style={[styles.stepBtn, { backgroundColor: colors.surfaceLight }]}
                onPress={() => setSeats((prev) => Math.min(4, prev + 1))}
              >
                <Text style={[styles.stepBtnText, { color: colors.textPrimary }]}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        {/* Commute Notes */}
        <Card style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: colors.textSecondary }]}>COMMUTE NOTES (OPTIONAL)</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: colors.surfaceLight, color: colors.textPrimary, borderColor: colors.cardBorder }]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Notes for co-riders (e.g. AC on, non-smoking)"
            placeholderTextColor={colors.textMuted}
          />
        </Card>

        {/* Publish Action */}
        <Button
          title={loading ? 'Publishing Ride...' : 'Publish Shared Journey'}
          onPress={handleSubmit}
          variant="primary"
          size="lg"
          disabled={loading}
          style={{ marginTop: 8 }}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: SPACING.lg,
    paddingBottom: 40,
  },
  mapWrap: {
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    marginBottom: SPACING.md,
  },
  formCard: {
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
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  textInput: {
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  vehicleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  vehiclePill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehiclePillEmoji: {
    fontSize: 20,
    marginBottom: 4,
  },
  vehiclePillLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  seatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F0EBFF',
  },
  seatsTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  seatsSub: {
    fontSize: 11,
    marginTop: 2,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepBtnText: {
    fontSize: 18,
    fontWeight: '700',
  },
  stepNumber: {
    fontSize: 18,
    fontWeight: '900',
    minWidth: 20,
    textAlign: 'center',
  },
});
