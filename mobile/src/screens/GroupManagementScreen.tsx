import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity, StatusBar } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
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
  'IN PROGRESS',
  'COMPLETED',
];

export const GroupManagementScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const { activeDriver, currentUser } = useRideStore();
  const [currentStepIndex, setCurrentStepIndex] = useState(3); // CONFIRMED

  const MEMBERS = [
    { id: '1', name: `${currentUser?.name || 'You'} (Lead Commuter)`, role: 'Lead Rider', status: 'Confirmed', verified: true, avatar: '🧑‍💼' },
    { id: '2', name: 'Matched Co-Passenger', role: 'Co-rider', status: 'Confirmed', verified: true, avatar: '👩‍💼' },
    { id: '3', name: activeDriver?.name || 'Assigned Lead Commuter', role: 'Ride Lead', status: 'Assigned', verified: true, avatar: '👨‍💼' },
  ];

  const handleStartRide = () => {
    navigation.navigate('ActiveJourney');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <Header
        title="Group Coordination"
        subtitle="Hinjewadi IT Corridor • 3 Members"
        onBack={() => navigation.goBack()}
        rightAction={
          <TouchableOpacity
            style={[styles.chatIconBtn, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
            onPress={() => navigation.navigate('Chat')}
          >
            <Text style={{ fontSize: 16 }}>💬</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Lifecycle Stepper */}
        <Card style={[styles.stepperCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>JOURNEY PROGRESSION</Text>
          <View style={styles.stepperRow}>
            {LIFECYCLE_STEPS.map((step, idx) => {
              const isPast = idx <= currentStepIndex;
              const isCurrent = idx === currentStepIndex;
              return (
                <View key={step} style={styles.stepItem}>
                  <View
                    style={[
                      styles.stepCircle,
                      {
                        backgroundColor: isCurrent ? colors.primary : isPast ? colors.success : colors.surfaceLight,
                        borderColor: isCurrent ? colors.primaryLight : colors.cardBorder,
                      },
                    ]}
                  >
                    <Text style={{ color: isPast ? '#FFFFFF' : colors.textSecondary, fontSize: 10, fontWeight: '700' }}>
                      {idx + 1}
                    </Text>
                  </View>
                  <Text style={[styles.stepText, { color: isCurrent ? colors.primary : colors.textSecondary }]}>
                    {step}
                  </Text>
                </View>
              );
            })}
          </View>
        </Card>

        {/* Group Members List */}
        <Card style={[styles.membersCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={styles.membersHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>CONFIRMED COMMUTERS</Text>
            <Badge label="Full Pool" variant="success" size="sm" />
          </View>

          {MEMBERS.map((member) => (
            <View key={member.id} style={[styles.memberRow, { borderBottomColor: colors.cardBorder }]}>
              <View style={[styles.memberAvatarWrap, { backgroundColor: colors.surfaceLight }]}>
                <Text style={{ fontSize: 20 }}>{member.avatar}</Text>
              </View>
              <View style={styles.memberInfo}>
                <View style={styles.nameRow}>
                  <Text style={[styles.memberName, { color: colors.textPrimary }]}>{member.name}</Text>
                  <Badge label={member.role} variant={member.role === 'Driver' ? 'primary' : 'neutral'} size="sm" />
                </View>
                <Text style={[styles.memberStatus, { color: colors.success }]}>✓ {member.status}</Text>
              </View>
            </View>
          ))}
        </Card>

        {/* Start Journey Trigger */}
        <Button
          title="Proceed to Live Ride Tracking"
          variant="primary"
          size="lg"
          onPress={handleStartRide}
          style={{ marginTop: SPACING.md }}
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
  chatIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  stepText: {
    fontSize: 8,
    fontWeight: '700',
    textAlign: 'center',
  },
  membersCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    marginBottom: SPACING.md,
  },
  membersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  memberAvatarWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  memberInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  memberName: {
    fontSize: 14,
    fontWeight: '700',
  },
  memberStatus: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
});
