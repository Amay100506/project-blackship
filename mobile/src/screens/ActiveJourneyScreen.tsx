import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Share,
  Platform,
} from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { InteractiveMap } from '../components/InteractiveMap';
import { useRideStore } from '../store/useRideStore';

export const ActiveJourneyScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const { triggerSos } = useRideStore();
  const [etaMinutes, setEtaMinutes] = useState(14);
  const [distanceKm, setDistanceKm] = useState(5.8);
  const [tripPhase, setTripPhase] = useState<'on_the_way' | 'arriving' | 'completed'>('on_the_way');

  useEffect(() => {
    const timer = setInterval(() => {
      setEtaMinutes((prev) => Math.max(1, prev - 1));
      setDistanceKm((prev) => Math.max(0.2, Number((prev - 0.4).toFixed(1))));
    }, 8000);
    return () => clearInterval(timer);
  }, []);

  const handleShareTrip = async () => {
    try {
      await Share.share({
        message:
          '🚗 Track my live Black Ship shared ride in Pune: https://blackship.mobility/track/live-demo-token-999 • Co-riding with verified commuter Ananya D.',
        title: 'Track My Live Black Ship Ride',
      });
    } catch {
      Alert.alert('Live Link Ready', 'Live web tracking link generated and copied to clipboard.');
    }
  };

  const handleSos = () => {
    Alert.alert(
      '🚨 Trigger Emergency SOS?',
      'This broadcasts your live GPS position to Pune Police (112 / 1091 Women Helpline) and your emergency contacts.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'ACTIVATE EMERGENCY SOS',
          style: 'destructive',
          onPress: async () => {
            await triggerSos('EMERGENCY SOS: Passenger requested emergency assistance on Wakad corridor');
            Alert.alert('Emergency Broadcasted', 'Police control room & emergency contacts notified with your live GPS location.');
          },
        },
      ]
    );
  };

  const handleCompleteTrip = () => {
    navigation.navigate('FareSummary');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── Top Header ──────────────────────────────────────────────────────── */}
      <View style={[styles.topHeader, { backgroundColor: colors.surface, borderBottomColor: colors.cardBorder }, SHADOWS.sm]}>
        <TouchableOpacity onPress={() => navigation.navigate('Ride')}>
          <Text style={[styles.backIcon, { color: colors.textPrimary }]}>‹</Text>
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Live Shared Commute</Text>
          <Text style={[styles.headerSubtitle, { color: colors.success }]}>● GPS Live • Wakad Corridor</Text>
        </View>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleSos}
          style={[styles.sosPill, { backgroundColor: colors.danger }]}
        >
          <Text style={styles.sosText}>SOS</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── Uber In-Trip Live Map ───────────────────────────────────────────── */}
        <View style={styles.mapBox}>
          <InteractiveMap
            height={260}
            selectedRoute={{
              pickup: 'Wakad Datta Mandir',
              destination: 'Hinjewadi Phase 1 (Wipro Circle)',
              distanceKm: distanceKm,
              durationMin: etaMinutes,
            }}
          />
          {/* Live Status Overlay Banner */}
          <View style={[styles.etaBanner, { backgroundColor: colors.surface, borderColor: colors.cardBorder }, SHADOWS.md]}>
            <View>
              <Text style={[styles.etaTime, { color: colors.textPrimary }]}>{etaMinutes} mins</Text>
              <Text style={[styles.etaSub, { color: colors.textSecondary }]}>
                {distanceKm} km away • On schedule
              </Text>
            </View>
            <Badge label="IN TRANSIT" variant="success" />
          </View>
        </View>

        <View style={styles.detailsContent}>
          {/* ── Driver / Co-Rider Uber Profile Card ────────────────────────────── */}
          <Card style={[styles.driverCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }, SHADOWS.sm]}>
            <View style={styles.driverRow}>
              <View style={[styles.driverAvatar, { backgroundColor: '#0EA5E9' }]}>
                <Text style={styles.driverAvatarText}>A</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <View style={styles.driverNameRow}>
                  <Text style={[styles.driverName, { color: colors.textPrimary }]}>Ananya Deshmukh</Text>
                  <Text style={[styles.verifiedBadge, { color: colors.success }]}>✓ Verified</Text>
                </View>
                <Text style={[styles.driverCar, { color: colors.textSecondary }]}>
                  White WagonR • MH 14 GH 7821
                </Text>
                <Text style={[styles.driverOrg, { color: colors.textMuted }]}>
                  ★ 4.95 • Senior Engineer at Infosys
                </Text>
              </View>
              <View style={styles.carGraphicBox}>
                <Text style={{ fontSize: 32 }}>🚕</Text>
              </View>
            </View>

            {/* 4 Action Buttons: Call, Chat, Share, SOS */}
            <View style={styles.actionButtonsRow}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
                onPress={() => Alert.alert('Calling Co-Rider', 'Connecting via BlackShip privacy masked call (+91 20 6712 XXXX)...')}
              >
                <Text style={styles.actionBtnIcon}>📞</Text>
                <Text style={[styles.actionBtnText, { color: colors.textPrimary }]}>Call</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
                onPress={() => navigation.navigate('Chat')}
              >
                <Text style={styles.actionBtnIcon}>💬</Text>
                <Text style={[styles.actionBtnText, { color: colors.textPrimary }]}>Chat</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
                onPress={handleShareTrip}
              >
                <Text style={styles.actionBtnIcon}>🔗</Text>
                <Text style={[styles.actionBtnText, { color: colors.textPrimary }]}>Share Trip</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: 'rgba(239, 68, 68, 0.12)', borderColor: colors.danger }]}
                onPress={handleSos}
              >
                <Text style={styles.actionBtnIcon}>🚨</Text>
                <Text style={[styles.actionBtnText, { color: colors.danger }]}>SOS</Text>
              </TouchableOpacity>
            </View>
          </Card>

          {/* ── Trip Route Progression ────────────────────────────────────────── */}
          <Card style={[styles.routeCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.routeItem}>
              <View style={[styles.dotCircle, { backgroundColor: colors.success }]} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.routeLabel, { color: colors.textMuted }]}>PICKED UP</Text>
                <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>
                  Wakad Datta Mandir (08:45 AM)
                </Text>
              </View>
            </View>

            <View style={[styles.routeLine, { backgroundColor: colors.cardBorder }]} />

            <View style={styles.routeItem}>
              <View style={[styles.squareBox, { backgroundColor: colors.primary }]} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.routeLabel, { color: colors.textMuted }]}>DESTINATION</Text>
                <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>
                  Hinjewadi Phase 1 • Wipro Circle
                </Text>
              </View>
            </View>
          </Card>

          {/* ── Fare & Cost Split Summary ──────────────────────────────────────── */}
          <Card style={[styles.fareCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.fareRow}>
              <View>
                <Text style={[styles.fareHeading, { color: colors.textSecondary }]}>Your Fare Share</Text>
                <Text style={[styles.fareAmount, { color: colors.textPrimary }]}>₹120</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Badge label="50% SAVED" variant="success" />
                <Text style={[styles.fareSub, { color: colors.textMuted }]}>Solo cab was ₹240</Text>
              </View>
            </View>
          </Card>

          {/* ── Complete Trip CTA ─────────────────────────────────────────────── */}
          <Button
            title="Arrived at Destination • End Trip & Pay"
            onPress={handleCompleteTrip}
            variant="success"
            size="lg"
            style={styles.completeBtn}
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
  topHeader: {
    paddingTop: Platform.OS === 'ios' ? 48 : 36,
    paddingBottom: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  backIcon: {
    fontSize: 28,
    fontWeight: '300',
    width: 32,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  sosPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  sosText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  mapBox: {
    position: 'relative',
  },
  etaBanner: {
    position: 'absolute',
    bottom: 12,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  etaTime: {
    fontSize: 20,
    fontWeight: '800',
  },
  etaSub: {
    fontSize: 12,
    marginTop: 1,
  },
  detailsContent: {
    paddingHorizontal: 16,
    marginTop: 14,
    gap: 12,
  },
  driverCard: {
    padding: 16,
    borderRadius: RADIUS.lg,
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  driverAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverAvatarText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  driverNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  driverName: {
    fontSize: 16,
    fontWeight: '700',
  },
  verifiedBadge: {
    fontSize: 11,
    fontWeight: '700',
  },
  driverCar: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  driverOrg: {
    fontSize: 11,
    marginTop: 2,
  },
  carGraphicBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    gap: 4,
  },
  actionBtnIcon: {
    fontSize: 18,
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  routeCard: {
    padding: 16,
    borderRadius: RADIUS.lg,
  },
  routeItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dotCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  squareBox: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
  routeLine: {
    width: 2,
    height: 20,
    marginLeft: 5,
    marginVertical: 4,
  },
  routeLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  routeAddress: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 1,
  },
  fareCard: {
    padding: 16,
    borderRadius: RADIUS.lg,
  },
  fareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fareHeading: {
    fontSize: 12,
    fontWeight: '600',
  },
  fareAmount: {
    fontSize: 24,
    fontWeight: '800',
    marginTop: 2,
  },
  fareSub: {
    fontSize: 11,
    marginTop: 2,
  },
  completeBtn: {
    borderRadius: RADIUS.lg,
    marginTop: 6,
  },
});
