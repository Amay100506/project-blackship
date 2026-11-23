import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity, Linking, Platform } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { FareBreakdown } from '../components/FareBreakdown';
import { useRideStore } from '../store/useRideStore';
import { calculateFares } from '../services/indiaLocationService';

const UPI_APPS = [
  { id: 'gpay', name: 'Google Pay', icon: '🟢', handle: 'okhdfcbank' },
  { id: 'phonepe', name: 'PhonePe', icon: '🟣', handle: 'ybl' },
  { id: 'paytm', name: 'Paytm UPI', icon: '🔵', handle: 'paytm' },
  { id: 'bhim', name: 'BHIM UPI', icon: '🇮🇳', handle: 'upi' },
  { id: 'cash', name: 'Cash on Drop', icon: '💵', handle: 'cash' },
];

export const FareSummaryScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const { selectedCity, tripDistanceKm, selectedVehicleTier, activeDriver, currentUser, resetRideBooking } = useRideStore();
  const [rating, setRating] = useState(5);
  const [selectedUpi, setSelectedUpi] = useState('gpay');
  const [settled, setSettled] = useState(false);

  const estimates = useMemo(() => calculateFares(tripDistanceKm), [tripDistanceKm]);
  const currentEstimate = useMemo(() => {
    return estimates.find((e) => e.id === selectedVehicleTier) || estimates[0];
  }, [estimates, selectedVehicleTier]);

  const handleSettle = async () => {
    const fare = currentEstimate.fareRupees;
    const payeeName = activeDriver?.name || 'Uber Lead Commuter';
    const payeeVpa = `${(activeDriver?.name || 'commuter').replace(/\s+/g, '').toLowerCase()}@okhdfcbank`;

    if (selectedUpi === 'cash') {
      setSettled(true);
      Alert.alert(
        '💵 Cash on Drop Selected',
        `Please pay ₹${fare} in cash to ${payeeName} upon alighting.`,
        [
          {
            text: 'Complete Trip',
            onPress: () => {
              resetRideBooking();
              navigation.navigate('MainTabs');
            },
          },
        ]
      );
      return;
    }

    // Standard NPCI UPI Intent URI
    const upiUrl = `upi://pay?pa=${encodeURIComponent(payeeVpa)}&pn=${encodeURIComponent(payeeName)}&am=${fare}&cu=INR&tn=${encodeURIComponent('White Ship Uber Share')}`;

    try {
      const canOpen = await Linking.canOpenURL(upiUrl).catch(() => false);
      if (canOpen) {
        setSettled(true);
        await Linking.openURL(upiUrl);
      } else {
        // Fallback for emulator or device without default UPI app handler
        setSettled(true);
        Alert.alert(
          '📱 UPI Payment Intent Ready',
          `Payee: ${payeeName}\nUPI VPA: ${payeeVpa}\nAmount: ₹${fare}\n\nInitiated via ${UPI_APPS.find((u) => u.id === selectedUpi)?.name || 'UPI'}. Tap below to mark as paid.`,
          [
            {
              text: 'Mark as Paid & Finish',
              onPress: () => {
                resetRideBooking();
                navigation.navigate('MainTabs');
              },
            },
            { text: 'Cancel', style: 'cancel' },
          ]
        );
      }
    } catch {
      setSettled(true);
      Alert.alert(
        'Payment Recorded',
        `Split fare of ₹${fare} recorded. You saved ₹${currentEstimate.savingsRupees}!`,
        [
          {
            text: 'Finish',
            onPress: () => {
              resetRideBooking();
              navigation.navigate('MainTabs');
            },
          },
        ]
      );
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Ride Fare & Payment"
        subtitle={`${selectedCity.name} Urban Corridor`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Dynamic Fare Breakdown Component */}
        <FareBreakdown
          totalFare={currentEstimate.originalFareRupees}
          riderADistanceKm={tripDistanceKm}
          riderBDistanceKm={Math.max(1, tripDistanceKm - 0.4)}
          riderAName={`You (${currentUser?.name || 'Commuter'})`}
          riderBName={activeDriver?.name || 'Matched Co-Rider'}
          vehicleCategory={currentEstimate.name}
        />

        {/* Corridor Journey Details Card */}
        <Card style={[styles.detailCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.textSecondary }]}>COMMUTE METRICS</Text>
          <View style={styles.telemetryRow}>
            <View style={styles.telemetryItem}>
              <Text style={[styles.telemetryVal, { color: colors.text }]}>{tripDistanceKm} km</Text>
              <Text style={[styles.telemetryLbl, { color: colors.textSecondary }]}>Trip Distance</Text>
            </View>
            <View style={[styles.vertLine, { backgroundColor: colors.border }]} />
            <View style={styles.telemetryItem}>
              <Text style={[styles.telemetryVal, { color: colors.text }]}>18 mins</Text>
              <Text style={[styles.telemetryLbl, { color: colors.textSecondary }]}>Duration</Text>
            </View>
            <View style={[styles.vertLine, { backgroundColor: colors.border }]} />
            <View style={styles.telemetryItem}>
              <Text style={[styles.telemetryVal, { color: '#10B981' }]}>
                ₹{currentEstimate.savingsRupees}
              </Text>
              <Text style={[styles.telemetryLbl, { color: colors.textSecondary }]}>Commute Savings</Text>
            </View>
          </View>
        </Card>

        {/* UPI Payment Methods */}
        <Card style={[styles.upiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.textSecondary }]}>SELECT PAYMENT METHOD</Text>
          <View style={styles.upiGrid}>
            {UPI_APPS.map((app) => {
              const isSelected = selectedUpi === app.id;
              return (
                <TouchableOpacity
                  key={app.id}
                  style={[
                    styles.upiPill,
                    {
                      backgroundColor: isSelected
                        ? isDark
                          ? '#1E293B'
                          : '#EFF6FF'
                        : isDark
                        ? '#0F172A'
                        : '#F8FAFC',
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setSelectedUpi(app.id)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.upiIcon}>{app.icon}</Text>
                  <Text style={[styles.upiName, { color: colors.text }]}>{app.name}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        {/* Post-Ride Rating & Safety Feedback */}
        <Card style={[styles.ratingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.rateTitle, { color: colors.text }]}>
            Rate your ride with {activeDriver?.name || 'Driver'}
          </Text>
          <Text style={[styles.rateSubtitle, { color: colors.textSecondary }]}>
            {activeDriver?.vehicleModel} • {activeDriver?.plateNumber}
          </Text>

          <View style={styles.starsContainer}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity
                key={star}
                onPress={() => setRating(star)}
                activeOpacity={0.7}
                style={styles.starTouch}
              >
                <Text
                  style={[
                    styles.starSymbol,
                    { color: star <= rating ? '#EAB308' : isDark ? '#334155' : '#CBD5E1' },
                  ]}
                >
                  ★
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Direct Settlement Action */}
        <Button
          title={settled ? 'Payment Completed ✓' : `Pay ₹${currentEstimate.fareRupees} via UPI`}
          variant={settled ? 'secondary' : 'success'}
          size="lg"
          disabled={settled}
          onPress={handleSettle}
          style={{ marginTop: SPACING.sm, marginBottom: SPACING.xxl }}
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
  detailCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginTop: SPACING.sm,
  },
  cardTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: SPACING.sm,
  },
  telemetryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  telemetryItem: {
    alignItems: 'center',
  },
  telemetryVal: {
    fontSize: 16,
    fontWeight: '800',
  },
  telemetryLbl: {
    fontSize: 10,
    marginTop: 2,
  },
  vertLine: {
    width: 1,
    height: 28,
  },
  upiCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginTop: SPACING.sm,
  },
  upiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  upiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
  },
  upiIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  upiName: {
    fontSize: 13,
    fontWeight: '600',
  },
  ratingCard: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginTop: SPACING.sm,
  },
  rateTitle: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  rateSubtitle: {
    fontSize: 12,
    marginTop: 3,
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: SPACING.md,
  },
  starTouch: {
    padding: 4,
  },
  starSymbol: {
    fontSize: 34,
  },
});
