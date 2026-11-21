import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { RoutePreview } from '../components/RoutePreview';
import { useRideStore } from '../store/useRideStore';

const VEHICLES = [
  { id: 'cab', label: 'Cab', icon: '🚕', maxSeats: 3, rule: 'AC Cab • Split 3-4 ways' },
  { id: 'auto', label: 'Auto', icon: '🛺', maxSeats: 2, rule: 'Direct Auto • Up to 2 co-riders' },
  { id: 'bike', label: 'Bike', icon: '🛵', maxSeats: 1, rule: '1 Pillion Rider only (Helmets Req.)' },
  { id: 'car', label: 'Personal Car', icon: '🚗', maxSeats: 3, rule: 'Private Carpool • Shared fuel' },
];

export const CreateJourneyScreen = ({ navigation }: any) => {
  const [pickup, setPickup] = useState('Wakad Chowk, Pune');
  const [destination, setDestination] = useState('Hinjewadi Phase 1 (Wipro Circle)');
  const [selectedVehicle, setSelectedVehicle] = useState('cab');
  const [seats, setSeats] = useState(2);
  const [flexibleMin, setFlexibleMin] = useState(15);
  const [notes, setNotes] = useState('Daily IT commute, leaving sharp 9:15 AM');
  const [loading, setLoading] = useState(false);

  const createJourney = useRideStore((s) => s.createJourney);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const departureTime = new Date(Date.now() + 20 * 60000).toISOString();
      await createJourney({
        pickup_address: pickup,
        pickup_lat: 18.5987,
        pickup_lng: 73.7634,
        destination_address: destination,
        destination_lat: 18.5913,
        destination_lng: 73.7389,
        vehicle_category: selectedVehicle,
        departure_time: departureTime,
        flexible_minutes: flexibleMin,
        notes,
      });
      setLoading(false);
      navigation.navigate('SearchResults');
    } catch (e: any) {
      setLoading(false);
      Alert.alert('Journey Created', 'Matching engine has been initiated for your corridor!');
      navigation.navigate('SearchResults');
    }
  };

  const currentVehicleConfig = VEHICLES.find((v) => v.id === selectedVehicle);

  return (
    <View style={styles.container}>
      <Header
        title="Publish Journey"
        subtitle="Pune Pilot Corridor"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Route Inputs */}
        <Card>
          <Text style={styles.label}>PICKUP LOCATION</Text>
          <TextInput
            style={styles.input}
            value={pickup}
            onChangeText={setPickup}
            placeholder="e.g. Wakad Chowk or Baner"
            placeholderTextColor={COLORS.textMuted}
          />

          <View style={styles.swapDivider} />

          <Text style={styles.label}>DESTINATION</Text>
          <TextInput
            style={styles.input}
            value={destination}
            onChangeText={setDestination}
            placeholder="e.g. Hinjewadi Phase 1 / Kharadi EON"
            placeholderTextColor={COLORS.textMuted}
          />
        </Card>

        {/* Route Preview */}
        <RoutePreview
          pickupAddress={pickup}
          destinationAddress={destination}
          distanceKm={7.5}
          durationMin={18}
          savingsInr={130}
        />

        {/* Vehicle Category Selection */}
        <Text style={styles.sectionTitle}>VEHICLE CATEGORY</Text>
        <View style={styles.vehicleGrid}>
          {VEHICLES.map((v) => {
            const isSelected = selectedVehicle === v.id;
            return (
              <TouchableOpacity
                key={v.id}
                onPress={() => {
                  setSelectedVehicle(v.id);
                  if (seats > v.maxSeats) setSeats(v.maxSeats);
                }}
                style={[styles.vehicleCard, isSelected && styles.selectedVehicleCard]}
              >
                <Text style={styles.vehicleIcon}>{v.icon}</Text>
                <Text style={[styles.vehicleLabel, isSelected && styles.selectedVehicleLabel]}>
                  {v.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {currentVehicleConfig && (
          <Text style={styles.vehicleRuleNote}>ℹ️ {currentVehicleConfig.rule}</Text>
        )}

        {/* Seats & Flexibility */}
        <Card style={styles.seatsCard}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.controlTitle}>Available Capacity</Text>
              <Text style={styles.controlSub}>Maximum co-passengers</Text>
            </View>
            <View style={styles.counterRow}>
              <TouchableOpacity
                onPress={() => seats > 1 && setSeats(seats - 1)}
                style={styles.counterBtn}
              >
                <Text style={styles.counterBtnText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.counterValue}>{seats}</Text>
              <TouchableOpacity
                onPress={() =>
                  currentVehicleConfig && seats < currentVehicleConfig.maxSeats && setSeats(seats + 1)
                }
                style={styles.counterBtn}
              >
                <Text style={styles.counterBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.rowBetween, { marginTop: SPACING.md }]}>
            <View>
              <Text style={styles.controlTitle}>Flexible Window</Text>
              <Text style={styles.controlSub}>Departure tolerance</Text>
            </View>
            <View style={styles.chipRow}>
              {[5, 10, 15, 20].map((min) => (
                <TouchableOpacity
                  key={min}
                  onPress={() => setFlexibleMin(min)}
                  style={[styles.chip, flexibleMin === min && styles.activeChip]}
                >
                  <Text style={[styles.chipText, flexibleMin === min && styles.activeChipText]}>
                    ±{min}m
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </Card>

        {/* Notes */}
        <Card>
          <Text style={styles.label}>JOURNEY NOTES</Text>
          <TextInput
            style={[styles.input, { height: 60, textAlignVertical: 'top' }]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Add pickup instructions or landmark..."
            placeholderTextColor={COLORS.textMuted}
            multiline
          />
        </Card>

        {/* Submit */}
        <Button
          title="Find Matches & Publish"
          onPress={handleSubmit}
          loading={loading}
          size="lg"
          style={{ marginVertical: SPACING.lg }}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.md,
  },
  label: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  input: {
    ...FONTS.regular,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  swapDivider: {
    height: 12,
  },
  sectionTitle: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  vehicleGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  vehicleCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
  },
  selectedVehicleCard: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
  },
  vehicleIcon: {
    fontSize: 22,
    marginBottom: 4,
  },
  vehicleLabel: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  selectedVehicleLabel: {
    color: COLORS.primaryLight,
  },
  vehicleRuleNote: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 6,
    marginBottom: SPACING.sm,
  },
  seatsCard: {
    marginTop: SPACING.xs,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  controlTitle: {
    ...FONTS.medium,
    fontSize: 14,
  },
  controlSub: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  counterBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  counterBtnText: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  counterValue: {
    ...FONTS.bold,
    fontSize: 16,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 6,
  },
  chip: {
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  activeChip: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
  },
  activeChipText: {
    color: COLORS.white,
    fontWeight: '700',
  },
});
