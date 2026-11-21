import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Switch,
  Share,
  Linking,
} from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { useRideStore } from '../store/useRideStore';

export const SafetyCentreScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const { triggerSos } = useRideStore();
  const [womenOnlyEnabled, setWomenOnlyEnabled] = useState(true);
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

  const handleDialPolice = () => {
    Linking.openURL('tel:112');
  };

  const handleDialWomenHelpline = () => {
    Linking.openURL('tel:1091');
  };

  const handleShareTrackingLink = async () => {
    try {
      await Share.share({
        message:
          '🚗 Follow my live trip on Black Ship: https://blackship.mobility/track/live-trip-demo-token • Real-time GPS tracking with Pune corridor safety shield.',
        title: 'Track My Live Trip',
      });
    } catch {
      Alert.alert('Link Copied', 'Your live tracking web link is ready to share with friends and family.');
    }
  };

  const handleReport = () => {
    Alert.alert(
      'Report a Safety Incident',
      'Select issue category: Reckless driving, route deviation, harassment, or vehicle mismatch.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Submit Report', onPress: () => Alert.alert('Report Received', 'Our safety operations team will review within 10 minutes.') },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Safety Centre"
        subtitle="24/7 Shield & Emergency Support"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* ── 1-Tap Emergency Dials ─────────────────────────────────────────── */}
        <View style={styles.emergencyRow}>
          <TouchableOpacity
            style={[styles.dialBtn, { backgroundColor: '#DC2626' }]}
            onPress={handleDialPolice}
            activeOpacity={0.8}
          >
            <Text style={styles.dialIcon}>🚨</Text>
            <Text style={styles.dialTitle}>Police (112)</Text>
            <Text style={styles.dialSub}>Immediate Dispatch</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.dialBtn, { backgroundColor: '#DB2777' }]}
            onPress={handleDialWomenHelpline}
            activeOpacity={0.8}
          >
            <Text style={styles.dialIcon}>🌸</Text>
            <Text style={styles.dialTitle}>Women (1091)</Text>
            <Text style={styles.dialSub}>Women Helpline</Text>
          </TouchableOpacity>
        </View>

        {/* ── Women-Only Commute Mode Toggle ─────────────────────────────────── */}
        <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={styles.toggleRow}>
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(219, 39, 119, 0.15)' }]}>
              <Text style={{ fontSize: 22 }}>🌸</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.cardHeading, { color: colors.textPrimary }]}>Women-Only Commute Mode</Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                Only match with verified female commuters & drivers along your corridor.
              </Text>
            </View>
            <Switch
              value={womenOnlyEnabled}
              onValueChange={setWomenOnlyEnabled}
              trackColor={{ false: colors.cardBorder, true: '#DB2777' }}
              thumbColor="#FFFFFF"
            />
          </View>
        </Card>

        {/* ── Emergency SOS Broadcast ───────────────────────────────────────── */}
        <Card style={[styles.card, { backgroundColor: 'rgba(239, 68, 68, 0.12)', borderColor: colors.danger }]}>
          <View style={styles.sosRow}>
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(239, 68, 68, 0.25)' }]}>
              <Text style={{ fontSize: 26 }}>🚨</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.cardHeading, { color: colors.danger }]}>Instant Emergency SOS</Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                Triggers SMS and live GPS coordinates to your registered emergency contacts and local dispatch.
              </Text>
            </View>
          </View>
          <Button
            title="TRIGGER EMERGENCY SOS NOW"
            variant="danger"
            size="lg"
            onPress={handleSos}
            style={{ marginTop: 14 }}
          />
        </Card>

        {/* ── Live Trip Web Sharing ─────────────────────────────────────────── */}
        <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={styles.toggleRow}>
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(56, 189, 248, 0.15)' }]}>
              <Text style={{ fontSize: 22 }}>🔗</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.cardHeading, { color: colors.textPrimary }]}>Live Web Tracking Link</Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                Share a live browser tracking link with family—no app installation needed for them.
              </Text>
            </View>
          </View>
          <Button
            title="Share Live Trip Link"
            variant="outline"
            size="md"
            onPress={handleShareTrackingLink}
            style={{ marginTop: 12 }}
          />
        </Card>

        {/* ── Trusted Emergency Contacts ────────────────────────────────────── */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            TRUSTED EMERGENCY CONTACTS
          </Text>
          <TouchableOpacity onPress={() => Alert.alert('Add Contact', 'Select contact from phonebook')}>
            <Text style={[styles.addText, { color: colors.primary }]}>+ Add Contact</Text>
          </TouchableOpacity>
        </View>

        {contacts.map((c) => (
          <Card key={c.id} style={[styles.contactCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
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

        {/* ── Report an Incident ────────────────────────────────────────────── */}
        <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardHeading, { color: colors.textPrimary }]}>Report a Safety Concern</Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                Report route deviation, policy violations, or unsafe driving directly to operations.
              </Text>
            </View>
            <Button title="Report" variant="outline" size="sm" onPress={handleReport} />
          </View>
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
    padding: 16,
    gap: 12,
  },
  emergencyRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dialBtn: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    gap: 4,
  },
  dialIcon: {
    fontSize: 24,
  },
  dialTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  dialSub: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 11,
    fontWeight: '600',
  },
  card: {
    padding: 16,
    borderRadius: RADIUS.lg,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sosRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeading: {
    fontSize: 15,
    fontWeight: '700',
  },
  cardSub: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  addText: {
    fontSize: 13,
    fontWeight: '700',
  },
  contactCard: {
    padding: 14,
    borderRadius: RADIUS.md,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  contactName: {
    fontSize: 14,
    fontWeight: '700',
  },
  contactPhone: {
    fontSize: 12,
    marginTop: 2,
  },
});
