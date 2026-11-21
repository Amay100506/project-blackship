import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { useRideStore } from '../store/useRideStore';

export const SafetyCentreScreen = ({ navigation }: any) => {
  const { triggerSos } = useRideStore();
  const [contacts, setContacts] = useState([
    { id: '1', name: 'Sunil Sharma (Father)', phone: '+91 98200 99881', relation: 'Family' },
    { id: '2', name: 'Neha Sharma (Sister)', phone: '+91 98200 99882', relation: 'Family' },
  ]);

  const handleSos = () => {
    Alert.alert(
      '🚨 EMERGENCY SOS ALERT',
      'Are you sure you want to trigger SOS? This will notify your trusted contacts and share live telemetry with safety monitors.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'BROADCAST SOS',
          style: 'destructive',
          onPress: async () => {
            await triggerSos('EMERGENCY SOS: User reported distress on Pune corridor.');
            Alert.alert('SOS Broadcasted', 'Location details sent to emergency contacts.');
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
    <View style={styles.container}>
      <Header
        title="Safety Centre"
        subtitle="24/7 Protection & Emergency SOS"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Emergency SOS Banner */}
        <Card variant="danger" style={styles.sosCard}>
          <View style={styles.sosRow}>
            <View style={styles.sosIconBox}>
              <Text style={{ fontSize: 32 }}>🚨</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.sosTitle}>Instant Emergency SOS</Text>
              <Text style={styles.sosText}>
                Triggers SMS and live GPS coordinates to your registered emergency contacts and local authorities.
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
          <Text style={styles.sectionTitle}>TRUSTED EMERGENCY CONTACTS</Text>
          <TouchableOpacity onPress={() => Alert.alert('Add Contact', 'Select contact from phone book')}>
            <Text style={styles.addText}>+ Add Contact</Text>
          </TouchableOpacity>
        </View>

        {contacts.map((c) => (
          <Card key={c.id}>
            <View style={styles.contactRow}>
              <View>
                <Text style={styles.contactName}>{c.name}</Text>
                <Text style={styles.contactPhone}>{c.phone} • {c.relation}</Text>
              </View>
              <Badge label="ACTIVE SOS" variant="success" />
            </View>
          </Card>
        ))}

        {/* Incident Reporting & Block */}
        <Text style={styles.sectionTitle}>REPORT & INCIDENT MANAGEMENT</Text>
        <Card>
          <View style={styles.actionRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.actionHeading}>Report a Safety Concern</Text>
              <Text style={styles.actionSub}>Report reckless driving, harassment or policy violations.</Text>
            </View>
            <Button title="Report" variant="outline" size="sm" onPress={handleReport} />
          </View>
        </Card>

        {/* Safety Tips for Indian Urban Mobility */}
        <Text style={styles.sectionTitle}>COMMUTER SAFETY GUIDELINES</Text>
        <Card style={styles.tipsCard}>
          <Text style={styles.tipText}>• Always verify co-rider identity before boarding.</Text>
          <Text style={styles.tipText}>• Cross-check vehicle number on Uber/Ola/Direct before trip.</Text>
          <Text style={styles.tipText}>• Keep phone location turned ON throughout the journey.</Text>
          <Text style={styles.tipText}>• Sit in rear seat during carpools whenever possible.</Text>
        </Card>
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
  sosCard: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: COLORS.danger,
  },
  sosRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sosIconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosTitle: {
    ...FONTS.bold,
    fontSize: 18,
    color: COLORS.danger,
  },
  sosText: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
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
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
  },
  addText: {
    ...FONTS.caption,
    color: COLORS.primaryLight,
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
    color: COLORS.textSecondary,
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
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  tipsCard: {
    backgroundColor: COLORS.surfaceLight,
    gap: 6,
  },
  tipText: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
});
