import React from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { useRideStore } from '../store/useRideStore';

export const CommunitiesScreen = ({ navigation }: any) => {
  const { communities } = useRideStore();

  const handleJoin = (comm: any) => {
    Alert.alert('Joined Community', `You are now a member of ${comm.name}!`);
  };

  return (
    <View style={styles.container}>
      <Header
        title="Trust Circles & Communities"
        subtitle="Exclusive IT Park & Society Carpools"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Coordinate Within Your Network</Text>
          <Text style={styles.bannerSub}>
            Join verified corporate hubs or residential societies to share rides exclusively with known colleagues and neighbours.
          </Text>
        </View>

        <Text style={styles.sectionTitle}>FEATURED PUNE COMMUNITIES</Text>
        {communities.map((c) => (
          <Card key={c.id}>
            <View style={styles.commHeader}>
              <View style={styles.iconBox}>
                <Text style={{ fontSize: 22 }}>
                  {c.community_type === 'corporate' ? '🏢' : c.community_type === 'educational' ? '🎓' : '🏡'}
                </Text>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.commName}>{c.name}</Text>
                <Text style={styles.commMembers}>{c.member_count} Commuters Active</Text>
              </View>
              <Badge
                label={c.community_type.toUpperCase()}
                variant={c.community_type === 'corporate' ? 'primary' : 'success'}
              />
            </View>

            <Text style={styles.commDesc}>{c.description}</Text>

            <View style={styles.cardFooter}>
              <Text style={styles.trustTag}>🔒 Verified Badge Required</Text>
              <Button title="Join Circle" size="sm" onPress={() => handleJoin(c)} />
            </View>
          </Card>
        ))}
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
  banner: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  bannerTitle: {
    ...FONTS.bold,
    fontSize: 16,
  },
  bannerSub: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  sectionTitle: {
    ...FONTS.caption,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: SPACING.xs,
  },
  commHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commName: {
    ...FONTS.semiBold,
    fontSize: 15,
  },
  commMembers: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  commDesc: {
    ...FONTS.caption,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    lineHeight: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm,
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
  },
  trustTag: {
    ...FONTS.caption,
    fontSize: 10,
    color: COLORS.textMuted,
  },
});
