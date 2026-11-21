import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { useRideStore } from '../store/useRideStore';

const LIFECYCLE_STEPS = [
  'MATCHED',
  'REQUESTED',
  'ACCEPTED',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
];

export const GroupManagementScreen = ({ navigation }: any) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(3); // CONFIRMED
  const [capacity, setCapacity] = useState({ filled: 2, total: 4 });

  const MEMBERS = [
    { id: '1', name: 'Rahul Sharma (You)', role: 'Lead Rider', status: 'Confirmed', phone: '+919820011001' },
    { id: '2', name: 'Ananya Deshmukh', role: 'Co-rider', status: 'Confirmed', phone: '+919820011002' },
  ];

  const handleStartRide = () => {
    navigation.navigate('ActiveJourney');
  };

  return (
    <View style={styles.container}>
      <Header
        title="Ride Group Coordination"
        subtitle="Pune Hinjewadi Pool • Cab"
        onBack={() => navigation.goBack()}
        rightAction={
          <TouchableOpacity
            style={styles.chatIconBtn}
            onPress={() => navigation.navigate('Chat')}
          >
            <Text style={{ fontSize: 18 }}>💬</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Lifecycle Stepper */}
        <Card style={styles.stepperCard}>
          <Text style={styles.sectionTitle}>JOURNEY LIFECYCLE</Text>
          <View style={styles.stepperRow}>
            {LIFECYCLE_STEPS.map((step, idx) => {
              const isPast = idx <= currentStepIndex;
              const isCurrent = idx === currentStepIndex;
              return (
                <View key={step} style={styles.stepItem}>
                  <View
                    style={[
                      styles.stepCircle,
                      isPast && styles.stepCircleActive,
                      isCurrent && styles.stepCircleCurrent,
                    ]}
                  >
                    <Text style={styles.stepNum}>{idx + 1}</Text>
                  </View>
                  <Text
                    style={[styles.stepText, isPast && styles.stepTextActive]}
                    numberOfLines={1}
                  >
                    {step}
                  </Text>
                </View>
              );
            })}
          </View>
        </Card>

        {/* Capacity Indicator */}
        <Card>
          <View style={styles.rowBetween}>
            <View>
              <Text style={styles.capTitle}>Group Capacity</Text>
              <Text style={styles.capSub}>
                {capacity.filled} of {capacity.total} seats filled (Wakad-Hinjewadi)
              </Text>
            </View>
            <Badge
              label={capacity.filled === capacity.total ? 'LOCKED' : `${capacity.total - capacity.filled} SEATS OPEN`}
              variant={capacity.filled === capacity.total ? 'danger' : 'success'}
            />
          </View>
          <View style={styles.capBarBg}>
            <View
              style={[
                styles.capBarFill,
                { width: `${(capacity.filled / capacity.total) * 100}%` },
              ]}
            />
          </View>
        </Card>

        {/* Confirmed Co-Commuters */}
        <Text style={styles.sectionHeading}>CONFIRMED PASSENGERS</Text>
        {MEMBERS.map((m) => (
          <Card key={m.id}>
            <View style={styles.rowBetween}>
              <View style={styles.memberRow}>
                <View style={styles.memberAvatar}>
                  <Text style={{ fontSize: 16 }}>👤</Text>
                </View>
                <View>
                  <Text style={styles.memberName}>{m.name}</Text>
                  <Text style={styles.memberRole}>{m.role} • {m.phone}</Text>
                </View>
              </View>
              <Badge label={m.status} variant="success" />
            </View>
          </Card>
        ))}

        {/* Fare Splitting Preview */}
        <Card variant="highlight">
          <View style={styles.rowBetween}>
            <Text style={styles.fareTitle}>Transparent 2-Way Split</Text>
            <TouchableOpacity onPress={() => navigation.navigate('FareSummary')}>
              <Text style={styles.linkText}>View Details ›</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.fareSub}>Total cab fare ~₹260 (Uber/Ola/Direct)</Text>
          <View style={styles.splitRow}>
            <View style={styles.splitBox}>
              <Text style={styles.splitPerson}>You</Text>
              <Text style={styles.splitAmount}>₹130</Text>
            </View>
            <Text style={styles.splitPlus}>+</Text>
            <View style={styles.splitBox}>
              <Text style={styles.splitPerson}>Ananya</Text>
              <Text style={styles.splitAmount}>₹130</Text>
            </View>
          </View>
        </Card>

        {/* Actions */}
        <View style={styles.actions}>
          <Button
            title="Open Ride Chat"
            onPress={() => navigation.navigate('Chat')}
            size="lg"
            style={{ marginBottom: SPACING.sm }}
          />
          <Button
            title="Start Journey & Track Live"
            variant="success"
            onPress={handleStartRide}
            size="lg"
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  chatIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  content: {
    padding: SPACING.md,
  },
  stepperCard: {
    paddingVertical: SPACING.md,
  },
  sectionTitle: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: SPACING.sm,
  },
  sectionHeading: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
  },
  stepCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepCircleActive: {
    backgroundColor: COLORS.primary,
  },
  stepCircleCurrent: {
    backgroundColor: COLORS.success,
  },
  stepNum: {
    ...FONTS.caption,
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },
  stepText: {
    ...FONTS.caption,
    fontSize: 9,
    color: COLORS.textMuted,
  },
  stepTextActive: {
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  capTitle: {
    ...FONTS.semiBold,
    fontSize: 15,
  },
  capSub: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  capBarBg: {
    height: 8,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 4,
    marginTop: SPACING.sm,
    overflow: 'hidden',
  },
  capBarFill: {
    height: '100%',
    backgroundColor: COLORS.success,
    borderRadius: 4,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  memberAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  memberName: {
    ...FONTS.semiBold,
    fontSize: 14,
  },
  memberRole: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  fareTitle: {
    ...FONTS.semiBold,
    fontSize: 15,
  },
  linkText: {
    ...FONTS.caption,
    color: COLORS.primaryLight,
    fontWeight: '700',
  },
  fareSub: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: SPACING.sm,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    backgroundColor: COLORS.surfaceLight,
    padding: SPACING.sm,
    borderRadius: RADIUS.sm,
  },
  splitBox: {
    alignItems: 'center',
  },
  splitPerson: {
    ...FONTS.caption,
    color: COLORS.textMuted,
  },
  splitAmount: {
    ...FONTS.bold,
    fontSize: 16,
    color: COLORS.success,
  },
  splitPlus: {
    color: COLORS.textMuted,
    fontSize: 18,
    fontWeight: '700',
  },
  actions: {
    marginTop: SPACING.lg,
    marginBottom: SPACING.xxl,
  },
});
