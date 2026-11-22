import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Alert, StatusBar } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';

export const JoinRequestScreen = ({ route, navigation }: any) => {
  const { colors } = useTheme();
  const item = route.params?.item || route.params?.match;
  const [note, setNote] = useState('Hey, I will be ready at the pickup point!');
  const [loading, setLoading] = useState(false);

  const handleSend = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      Alert.alert(
        'Request Sent!',
        'Your coordination request has been delivered to the ride publisher. You will be notified once confirmed.',
        [{ text: 'View Group', onPress: () => navigation.navigate('GroupManagement') }]
      );
    }, 600);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <Header
        title="Join Coordination"
        subtitle="Confirm Ride Details"
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
        <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Shared Commute Pool</Text>
            <Badge label="Seats Open" variant="success" size="sm" />
          </View>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            Lead Commuter: {item?.user || item?.userName || 'Corporate Commuter'}
          </Text>

          <View style={[styles.summaryBox, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Pickup Spot</Text>
              <Text style={[styles.metricVal, { color: colors.textPrimary }]}>Datta Mandir Junction</Text>
            </View>
            <View style={[styles.rowBetween, { marginTop: 8 }]}>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Departure</Text>
              <Text style={[styles.metricVal, { color: colors.textPrimary }]}>Today, 8:45 AM</Text>
            </View>
            <View style={[styles.rowBetween, { marginTop: 8 }]}>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Fare Contribution</Text>
              <Text style={[styles.metricVal, { color: colors.primary }]}>₹95</Text>
            </View>
          </View>
        </Card>

        <Card style={[styles.card, { marginTop: SPACING.md, backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <Text style={[styles.inputHeading, { color: colors.textSecondary }]}>MESSAGE TO LEAD COMMUTER</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.surfaceLight, color: colors.textPrimary, borderColor: colors.cardBorder }]}
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={3}
          />
        </Card>

        <Button
          title={loading ? 'Sending Request...' : 'Send Join Request'}
          variant="primary"
          size="lg"
          onPress={handleSend}
          disabled={loading}
          style={{ marginTop: SPACING.lg }}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: SPACING.lg,
  },
  card: {
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  sub: {
    fontSize: 13,
    marginTop: 4,
    fontWeight: '500',
  },
  summaryBox: {
    padding: 12,
    borderRadius: RADIUS.md,
    marginTop: 14,
    borderWidth: 1,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  metricVal: {
    fontSize: 13,
    fontWeight: '700',
  },
  inputHeading: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  input: {
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    padding: 12,
    fontSize: 14,
    textAlignVertical: 'top',
    height: 72,
  },
});
