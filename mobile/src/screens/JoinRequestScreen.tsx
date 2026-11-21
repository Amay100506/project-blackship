import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Alert } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';

export const JoinRequestScreen = ({ route, navigation }: any) => {
  const item = route.params?.item || route.params?.match;
  const [note, setNote] = useState('Hey, I will be ready at the Datta Mandir pickup point!');
  const [loading, setLoading] = useState(false);

  const handleSend = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      Alert.alert(
        'Request Sent',
        'Your coordination request has been delivered. You will be notified when accepted.',
        [{ text: 'View Group', onPress: () => navigation.navigate('GroupManagement') }]
      );
    }, 600);
  };

  return (
    <View style={styles.container}>
      <Header
        title="Join Coordination"
        subtitle="Confirm Ride Details"
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
        <Card variant="highlight">
          <View style={styles.rowBetween}>
            <Text style={styles.title}>Wakad - Hinjewadi Shared Ride</Text>
            <Badge label="1 Seat Left" variant="warning" />
          </View>
          <Text style={styles.sub}>
            Lead Commuter: {item?.user || item?.counterpart_name || 'Ananya Deshmukh'}
          </Text>

          <View style={styles.summaryBox}>
            <View style={styles.rowBetween}>
              <Text style={styles.metricLabel}>Pickup Spot</Text>
              <Text style={styles.metricVal}>Wakad Chowk / Datta Mandir</Text>
            </View>
            <View style={[styles.rowBetween, { marginTop: 6 }]}>
              <Text style={styles.metricLabel}>Departure</Text>
              <Text style={styles.metricVal}>09:15 AM (±10m)</Text>
            </View>
            <View style={[styles.rowBetween, { marginTop: 6 }]}>
              <Text style={styles.metricLabel}>Estimated Contribution</Text>
              <Text style={[styles.metricVal, { color: COLORS.success }]}>₹120</Text>
            </View>
          </View>
        </Card>

        <Card style={{ marginTop: SPACING.md }}>
          <Text style={styles.label}>NOTE TO CO-RIDERS (OPTIONAL)</Text>
          <TextInput
            style={styles.input}
            value={note}
            onChangeText={setNote}
            placeholder="Add specific landmark or meeting spot..."
            placeholderTextColor={COLORS.textMuted}
            multiline
          />
        </Card>

        <View style={styles.footer}>
          <Text style={styles.disclaimer}>
            🛡️ Fares are split equally among co-riders. No upfront payment held. Coordinate booking directly with co-riders.
          </Text>
          <Button
            title="Send Join Request"
            onPress={handleSend}
            loading={loading}
            size="lg"
            style={{ marginTop: SPACING.sm }}
          />
        </View>
      </View>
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
    flex: 1,
    justifyContent: 'space-between',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    ...FONTS.semiBold,
    fontSize: 16,
  },
  sub: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  summaryBox: {
    backgroundColor: COLORS.surfaceLight,
    padding: SPACING.sm,
    borderRadius: RADIUS.sm,
    marginTop: SPACING.md,
  },
  metricLabel: {
    ...FONTS.caption,
    color: COLORS.textMuted,
  },
  metricVal: {
    ...FONTS.medium,
    fontSize: 13,
  },
  label: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    height: 80,
    textAlignVertical: 'top',
  },
  footer: {
    marginBottom: SPACING.xl,
  },
  disclaimer: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 16,
  },
});
