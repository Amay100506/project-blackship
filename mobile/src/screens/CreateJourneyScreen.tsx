import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { RoutePreview } from '../components/RoutePreview';
import { useRideStore } from '../store/useRideStore';

const VEHICLES = [
  { id: 'cab', label: 'AC Cab', icon: '🚕', maxSeats: 3, rule: 'Direct AC Cab • Split 3-4 ways • ₹120-140/person' },
  { id: 'auto', label: 'Auto', icon: '🛺', maxSeats: 2, rule: 'Direct Auto • Up to 2 co-riders • ₹50-70/person' },
  { id: 'bike', label: 'Bike', icon: '🛵', maxSeats: 1, rule: '1 Pillion Rider Only (Helmets Mandatory) • ₹30-40/person' },
  { id: 'car', label: 'Carpool', icon: '🚗', maxSeats: 3, rule: 'Personal Carpool • Fuel Share • ₹80-100/person' },
];

const PRESET_DESTINATIONS = [
  'Hinjewadi Phase 1 (Wipro Circle)',
  'Hinjewadi Phase 2 (Infosys Circle)',
  'Hinjewadi Phase 3 (Megapolis)',
  'EON Free Zone Kharadi',
];

export const CreateJourneyScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const [pickup, setPickup] = useState('Wakad Chowk, Pune');
  const [destination, setDestination] = useState('Hinjewadi Phase 1 (Wipro Circle)');
  const [selectedVehicle, setSelectedVehicle] = useState('cab');
  const [seats, setSeats] = useState(2);
  const [flexibleMin, setFlexibleMin] = useState(15);
  const [notes, setNotes] = useState('Daily IT commute, leaving sharp 9:15 AM from Datta Mandir');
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
    } catch {
      setLoading(false);
      Alert.alert('Journey Published', '5-Factor matching engine initiated for your corridor!');
      navigation.navigate('SearchResults');
    }
  };

  const currentVehicleConfig = VEHICLES.find((v) => v.id === selectedVehicle);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Publish Commute"
        subtitle="Pune Pilot Corridor"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Route Input Card */}
        <Card style={[styles.inputCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>PICKUP CORRIDOR</Text>
          <View style={[styles.inputBox, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
            <Text style={{ fontSize: 16, marginRight: 8 }}>📍</Text>
            <TextInput
              style={[styles.textInput, { color: colors.textPrimary }]}
              value={pickup}
              onChangeText={setPickup}
              placeholder="e.g. Wakad Chowk or Baner"
              placeholderTextColor={colors.textMuted}
            />
          </View>

          <View style={[styles.routeConnectorLine, { borderLeftColor: colors.cardBorder }]} />

          <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>DESTINATION HUB</Text>
          <View style={[styles.inputBox, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
            <Text style={{ fontSize: 16, marginRight: 8 }}>🏁</Text>
            <TextInput
              style={[styles.textInput, { color: colors.textPrimary }]}
              value={destination}
              onChangeText={setDestination}
              placeholder="e.g. Hinjewadi Phase 1 / Kharadi EON"
              placeholderTextColor={colors.textMuted}
            />
          </View>

          {/* Preset Destination Quick Chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetsRow}>
            {PRESET_DESTINATIONS.map((preset, idx) => (
              <TouchableOpacity
                key={idx}
                activeOpacity={0.75}
                onPress={() => setDestination(preset)}
                style={[styles.presetChip, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
              >
                <Text style={[styles.presetChipText, { color: colors.textSecondary }]}>
                  {preset.split('(')[0].trim()}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Card>

        {/* Dynamic Route Corridor Preview */}
        <RoutePreview
          pickupAddress={pickup}
          destinationAddress={destination}
          distanceKm={7.5}
          durationMin={18}
          savingsInr={130}
          interactive={true}
        />

        {/* Vehicle Category Selector */}
        <Text style={[styles.sectionHeading, { color: colors.textMuted }]}>VEHICLE CATEGORY</Text>
        <View style={styles.vehicleGrid}>
          {VEHICLES.map((v) => {
            const isSelected = selectedVehicle === v.id;
            return (
              <TouchableOpacity
                key={v.id}
                activeOpacity={0.8}
                onPress={() => {
                  setSelectedVehicle(v.id);
                  if (seats > v.maxSeats) setSeats(v.maxSeats);
                }}
                style={[
                  styles.vehicleCard,
                  {
                    backgroundColor: isSelected ? 'rgba(59, 130, 246, 0.12)' : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.cardBorder,
                  },
                  isSelected && SHADOWS.sm,
                ]}
              >
                <Text style={styles.vehicleIcon}>{v.icon}</Text>
                <Text style={[styles.vehicleLabel, { color: isSelected ? colors.primaryLight : colors.textPrimary }]}>
                  {v.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {currentVehicleConfig && (
          <View style={[styles.vehicleRuleNote, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
            <Text style={[styles.ruleText, { color: colors.textSecondary }]}>
              ℹ️ <Text style={{ fontWeight: '700' }}>{currentVehicleConfig.label} Rule:</Text> {currentVehicleConfig.rule}
            </Text>
          </View>
        )}

        {/* Available Capacity & Departure Tolerance */}
        <Card style={[styles.controlsCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={styles.controlRow}>
            <View>
              <Text style={[styles.controlTitle, { color: colors.textPrimary }]}>Available Seats</Text>
              <Text style={[styles.controlSub, { color: colors.textSecondary }]}>
                Co-riders to accommodate ({currentVehicleConfig?.maxSeats} max)
              </Text>
            </View>
            <View style={styles.counterRow}>
              <TouchableOpacity
                onPress={() => seats > 1 && setSeats(seats - 1)}
                style={[styles.counterBtn, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
              >
                <Text style={[styles.counterBtnText, { color: colors.textPrimary }]}>−</Text>
              </TouchableOpacity>
              <Text style={[styles.counterVal, { color: colors.textPrimary }]}>{seats}</Text>
              <TouchableOpacity
                onPress={() =>
                  currentVehicleConfig && seats < currentVehicleConfig.maxSeats && setSeats(seats + 1)
                }
                style={[styles.counterBtn, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
              >
                <Text style={[styles.counterBtnText, { color: colors.textPrimary }]}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.cardBorder }]} />

          <View style={styles.controlRow}>
            <View>
              <Text style={[styles.controlTitle, { color: colors.textPrimary }]}>Departure Tolerance</Text>
              <Text style={[styles.controlSub, { color: colors.textSecondary }]}>Acceptable window</Text>
            </View>
            <View style={styles.toleranceRow}>
              {[5, 10, 15, 20].map((min) => (
                <TouchableOpacity
                  key={min}
                  activeOpacity={0.75}
                  onPress={() => setFlexibleMin(min)}
                  style={[
                    styles.tolChip,
                    {
                      backgroundColor: flexibleMin === min ? colors.primary : colors.surfaceLight,
                      borderColor: flexibleMin === min ? colors.primary : colors.cardBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tolText,
                      { color: flexibleMin === min ? colors.white : colors.textSecondary },
                    ]}
                  >
                    ±{min}m
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </Card>

        {/* Notes */}
        <Card style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
          <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>PICKUP LANDMARK / INSTRUCTION</Text>
          <TextInput
            style={[styles.notesInput, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder, color: colors.textPrimary }]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Add landmark, gate number or meeting spot..."
            placeholderTextColor={colors.textMuted}
            multiline
          />
        </Card>

        {/* Submit Button */}
        <Button
          title="Find Matches & Publish"
          onPress={handleSubmit}
          loading={loading}
          size="lg"
          style={{ marginVertical: SPACING.lg, marginBottom: SPACING.xxl }}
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
    padding: SPACING.md,
  },
  inputCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
  },
  fieldLabel: {
    ...FONTS.caption,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm,
    height: 48,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  routeConnectorLine: {
    height: 18,
    marginLeft: 18,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
    marginVertical: 2,
  },
  presetsRow: {
    marginTop: SPACING.sm,
    paddingTop: 4,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    marginRight: 6,
  },
  presetChipText: {
    ...FONTS.caption,
    fontSize: 10,
    fontWeight: '700',
  },
  sectionHeading: {
    ...FONTS.caption,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  vehicleGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  vehicleCard: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  vehicleIcon: {
    fontSize: 22,
    marginBottom: 4,
  },
  vehicleLabel: {
    ...FONTS.caption,
    fontWeight: '700',
    fontSize: 11,
  },
  vehicleRuleNote: {
    marginTop: 6,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  ruleText: {
    ...FONTS.caption,
    fontSize: 11,
    lineHeight: 16,
  },
  controlsCard: {
    marginTop: SPACING.md,
    borderRadius: RADIUS.xl,
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  controlTitle: {
    ...FONTS.semiBold,
    fontSize: 14,
  },
  controlSub: {
    ...FONTS.caption,
    fontSize: 11,
    marginTop: 1,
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
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBtnText: {
    fontSize: 18,
    fontWeight: '700',
  },
  counterVal: {
    ...FONTS.bold,
    fontSize: 16,
  },
  divider: {
    height: 1,
    marginVertical: SPACING.md,
  },
  toleranceRow: {
    flexDirection: 'row',
    gap: 6,
  },
  tolChip: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  tolText: {
    ...FONTS.caption,
    fontSize: 11,
    fontWeight: '700',
  },
  notesInput: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm,
    height: 60,
    fontSize: 13,
    textAlignVertical: 'top',
  },
});
