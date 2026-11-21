import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { useRideStore } from '../store/useRideStore';

export const SafetyCentreScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const { triggerSos } = useRideStore();
  const [contacts, setContacts] = useState([
    { id: '1', name: 'Sunil Sharma (Father)', phone: '+91 98200 99881', relation: 'Family' },
    { id: '2', name: 'Neha Sharma (Sister)', phone: '+91 98200 99882', relation: 'Family' },
  ]);

  const handleSos = () => {
    Alert.alert(
      '🚨 EMERGENCY SOS ALERT',
      'Are you sure you want to trigger SOS? This will immediately broadcast your live GPS coordinates to your registered emergency contacts and local authorities.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'BROADCAST SOS',
          style: 'destructive',
          onPress: async () => {
            await triggerSos('EMERGENCY SOS: User reported distress on Pune corridor.');
            Alert.alert('SOS Broadcasted', 'Location details and live telemetry sent to emergency contacts.');
          },
        },
      ]
    );
  };

  const handleReport = () => {
    Alert.alert(
      'Report an Incident',
      'Please select report reason: Unsafe driving, route deviation, harassment, or no-show.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Submit Report', onPress: () => Alert.alert('Report Received', 'Incident team will review within 15 minutes.') },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Safety Centre"
        subtitle="24/7 Protection & Emergency SOS"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Emergency SOS Banner */}
        <Card variant="danger" style={[styles.sosCard, { backgroundColor: 'rgba(239, 68, 68, 0.12)', borderColor: colors.danger }]}>
          <View style={styles.sosRow}>
            <View style={[styles.sosIconBox, { backgroundColor: 'rgba(239, 68, 68, 0.25)' }]}>
              <Text style={{ fontSize: 32 }}>🚨</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.sosTitle, { color: colors.danger }]}>Instant Emergency SOS</Text>
              <Text style={[styles.sosText, { color: colors.textSecondary }]}>
                Triggers SMS and live GPS coordinates to your registered emergency contacts and local dispatch monitors.
              </Text>
            </View>
          </View>
          <Button
            title="TRIGGER SOS NOW"
            variant="danger"
            size="lg"
            onPress={handleSos}
            style={{ marginTop: SPACING.md }}
          />
        </Card>

        {/* Trusted Contacts */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            TRUSTED EMERGENCY CONTACTS
          </Text>
          <TouchableOpacity onPress={() => Alert.alert('Add Contact', 'Choose contact from phonebook')}>
            <Text style={[styles.addText, { color: colors.primaryLight }]}>+ Add Contact</Text>
          </TouchableOpacity>
        </View>

        {contacts.map((c) => (
          <Card key={c.id} style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
            <View style={styles.contactRow}>
              <View>
                <Text style={[styles.contactName, { color: colors.textPrimary }]}>{c.name}</Text>
                <Text style={[styles.contactPhone, { color: colors.textSecondary }]}>
                  {c.phone} • {c.relation}
                </Text>
              </View>
              <Badge label="ACTIVE SOS" variant="success" />
            </View>
          </Card>
        ))}

        {/* Incident Reporting & Block */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
          REPORT & INCIDENT MANAGEMENT
        </Text>
        <Card style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
          <View style={styles.actionRow}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={[styles.actionHeading, { color: colors.textPrimary }]}>
                Report a Safety Concern
              </Text>
              <Text style={[styles.actionSub, { color: colors.textSecondary }]}>
                Report reckless driving, harassment or policy violations to operations.
              </Text>
            </View>
            <Button title="Report" variant="outline" size="sm" onPress={handleReport} />
          </View>
        </Card>

        {/* Safety Guidelines for Urban Commuting */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
          COMMUTER SAFETY PROTOCOLS
        </Text>
        <Card style={[styles.tipsCard, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
          <Text style={[styles.tipText, { color: colors.textSecondary }]}>
            • Always verify co-rider identity badge before boarding.
          </Text>
          <Text style={[styles.tipText, { color: colors.textSecondary }]}>
            • Cross-check vehicle number on Uber/Ola/Direct before trip begins.
          </Text>
          <Text style={[styles.tipText, { color: colors.textSecondary }]}>
            • Keep phone location turned ON throughout the journey.
          </Text>
          <Text style={[styles.tipText, { color: colors.textSecondary }]}>
            • Sit in rear seat during carpools whenever possible.
          </Text>
        </Card>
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
    paddingBottom: SPACING.xxl,
  },
  sosCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
  },
  sosRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sosIconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosTitle: {
    ...FONTS.bold,
    fontSize: 18,
  },
  sosText: {
    ...FONTS.caption,
    fontSize: 11,
    marginTop: 4,
    lineHeight: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  sectionTitle: {
    ...FONTS.caption,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  addText: {
    ...FONTS.caption,
    fontWeight: '700',
  },
  contactRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contactName: {
    ...FONTS.semiBold,
    fontSize: 14,
  },
  contactPhone: {
    ...FONTS.caption,
    fontSize: 11,
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionHeading: {
    ...FONTS.semiBold,
    fontSize: 14,
  },
  actionSub: {
    ...FONTS.caption,
    fontSize: 11,
    marginTop: 2,
  },
  tipsCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: 6,
  },
  tipText: {
    ...FONTS.caption,
    fontSize: 11,
    lineHeight: 16,
  },
});
