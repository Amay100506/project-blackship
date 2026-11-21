import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { useRideStore } from '../store/useRideStore';

export const ActiveJourneyScreen = ({ navigation }: any) => {
  const { triggerSos } = useRideStore();
  const [sosActive, setSosActive] = useState(false);

  const handleSos = () => {
    Alert.alert(
      'Trigger Emergency SOS?',
      'This will instantly broadcast your live GPS location to your trusted emergency contacts and local dispatch.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'ACTIVATE SOS',
          style: 'destructive',
          onPress: async () => {
            await triggerSos('EMERGENCY SOS: Passenger requested emergency assistance on Wakad corridor');
            setSosActive(true);
            Alert.alert('SOS Triggered', 'Emergency alerts have been broadcasted.');
          },
        },
      ]
    );
  };

  const handleComplete = () => {
    navigation.navigate('FareSummary');
  };

  return (
    <View style={styles.container}>
      <Header
        title="Live Commute"
        subtitle="Journey In Progress"
        rightAction={
          <Badge label="LIVE GPS ACTIVE" variant="success" />
        }
      />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Live Tracking Map Card */}
        <Card variant={sosActive ? 'danger' : 'highlight'} style={styles.mapCard}>
          <View style={styles.mapVisual}>
            <View style={styles.routeTraceLine} />
            <View style={styles.movingCabIcon}>
              <Text style={{ fontSize: 24 }}>🚕</Text>
            </View>
          </View>

          <View style={styles.metricsGrid}>
            <View style={styles.metric}>
              <Text style={styles.metricVal}>12 mins</Text>
              <Text style={styles.metricLbl}>REMAINING TIME</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricVal}>4.2 km</Text>
              <Text style={styles.metricLbl}>DISTANCE LEFT</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricVal}>38 km/h</Text>
              <Text style={styles.metricLbl}>CORRIDOR SPEED</Text>
            </View>
          </View>
        </Card>

        {/* SOS Emergency Callout */}
        <Card style={styles.sosCard}>
          <View style={styles.sosRow}>
            <View style={styles.sosIconBox}>
              <Text style={{ fontSize: 28 }}>🚨</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.sosHeading}>Safety & Emergency SOS</Text>
              <Text style={styles.sosSub}>
                1-tap broadcast to 2 trusted contacts with live tracking link.
              </Text>
            </View>
          </View>
          <Button
            title={sosActive ? 'SOS BROADCASTING ACTIVE' : 'EMERGENCY SOS'}
            variant="danger"
            onPress={handleSos}
            size="lg"
            style={{ marginTop: SPACING.md }}
          />
        </Card>

        {/* Passenger Coordination */}
        <Card>
          <Text style={styles.cardTitle}>CO-COMMUTER IN RIDE</Text>
          <View style={styles.coRiderRow}>
            <View style={styles.avatar}>
              <Text style={{ fontSize: 18 }}>👩‍💼</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.riderName}>Ananya Deshmukh</Text>
              <Text style={styles.riderDrop}>Drop: Hinjewadi Phase 1 Wipro Circle</Text>
            </View>
            <TouchableOpacity
              style={styles.chatShortcut}
              onPress={() => navigation.navigate('Chat')}
            >
              <Text style={{ fontSize: 16 }}>💬</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Complete Journey */}
        <Button
          title="Complete Journey & Split Fare"
          variant="primary"
          onPress={handleComplete}
          size="lg"
          style={{ marginTop: SPACING.md, marginBottom: SPACING.xl }}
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
  mapCard: {
    padding: 0,
    overflow: 'hidden',
  },
  mapVisual: {
    height: 180,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  routeTraceLine: {
    width: '80%',
    height: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  movingCabIcon: {
    position: 'absolute',
    top: 60,
    backgroundColor: COLORS.surface,
    padding: 6,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: COLORS.primaryLight,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
  },
  metric: {
    alignItems: 'center',
  },
  metricVal: {
    ...FONTS.bold,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  metricLbl: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  sosCard: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderColor: 'rgba(239, 68, 68, 0.4)',
    marginTop: SPACING.md,
  },
  sosRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sosIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosHeading: {
    ...FONTS.semiBold,
    fontSize: 16,
    color: COLORS.danger,
  },
  sosSub: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  cardTitle: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: SPACING.sm,
  },
  coRiderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  riderName: {
    ...FONTS.semiBold,
    fontSize: 14,
  },
  riderDrop: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  chatShortcut: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
