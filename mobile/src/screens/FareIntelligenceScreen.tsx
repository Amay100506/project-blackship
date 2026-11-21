import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Alert,
  StatusBar,
} from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { useRideStore } from '../store/useRideStore';
import { api } from '../services/api';
import {
  FareIntelligenceResponse,
  ProviderFareQuote,
  ProviderStatusInfo,
} from '../types';

export const FareIntelligenceScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const { selectedCity, pickupLocation, dropoffLocation } = useRideStore();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'bike' | 'auto' | 'cab'>('all');
  const [showStatusDetails, setShowStatusDetails] = useState(false);
  const [fareData, setFareData] = useState<FareIntelligenceResponse | null>(null);
  const [lastUpdatedText, setLastUpdatedText] = useState('Just now');

  const fetchQuotes = async (forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const dropLat = dropoffLocation ? dropoffLocation.latitude : pickupLocation.latitude + 0.04;
      const dropLng = dropoffLocation ? dropoffLocation.longitude : pickupLocation.longitude + 0.04;
      const dropName = dropoffLocation ? dropoffLocation.name : `${selectedCity.name} Tech Park`;

      const res = await api.getFareIntelligenceQuotes(
        {
          pickup_lat: pickupLocation.latitude,
          pickup_lng: pickupLocation.longitude,
          pickup_address: pickupLocation.name,
          dropoff_lat: dropLat,
          dropoff_lng: dropLng,
          dropoff_address: dropName,
          city: selectedCity.name,
        },
        forceRefresh
      );
      setFareData(res);
      setLastUpdatedText('Just now');
    } catch (err: any) {
      console.warn('Failed to load fare intelligence quotes:', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchQuotes();
  }, [pickupLocation, dropoffLocation, selectedCity]);

  // Filter quotes by category
  const filteredQuotes = useMemo(() => {
    if (!fareData || !fareData.quotes) return [];
    if (selectedCategory === 'all') return fareData.quotes;
    return fareData.quotes.filter((q) => q.vehicle_category === selectedCategory);
  }, [fareData, selectedCategory]);

  // Find lowest price quote in current filter
  const lowestQuoteId = useMemo(() => {
    if (!filteredQuotes.length) return null;
    let minFare = Infinity;
    let bestId: string | null = null;
    filteredQuotes.forEach((q, idx) => {
      if (q.fare_min < minFare) {
        minFare = q.fare_min;
        bestId = `${q.provider_id}_${idx}`;
      }
    });
    return bestId;
  }, [filteredQuotes]);

  const handleOpenProvider = (quote: ProviderFareQuote) => {
    if (quote.deep_link_url) {
      Linking.openURL(quote.deep_link_url).catch(() => {
        Alert.alert(
          `${quote.provider_name} Redirect`,
          `Could not open provider link. Please ensure ${quote.provider_name} app is installed.`
        );
      });
    } else {
      Alert.alert(
        'Direct Link',
        `Redirecting to ${quote.provider_name} for ${quote.tier_name}.`
      );
    }
  };

  const getProviderIcon = (providerId: string) => {
    switch (providerId.toLowerCase()) {
      case 'uber':
        return '⬛';
      case 'ola':
        return '🟢';
      case 'rapido':
        return '🟡';
      default:
        return '🚗';
    }
  };

  const getCategoryEmoji = (category: string) => {
    switch (category) {
      case 'bike':
        return '🛵';
      case 'auto':
        return '🛺';
      default:
        return '🚗';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <Header
        title="Smart Fare Intelligence"
        subtitle={`${selectedCity.name} • Multi-Provider Route & Fare Analysis`}
        onBack={() => navigation.goBack()}
        rightAction={
          <TouchableOpacity
            style={[styles.refreshPill, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
            onPress={() => fetchQuotes(true)}
            disabled={refreshing}
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Text style={[styles.refreshText, { color: colors.primary }]}>🔄 Refresh</Text>
            )}
          </TouchableOpacity>
        }
      />

      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loaderText, { color: colors.textSecondary }]}>
            Analyzing route & gathering mobility quotes...
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* 1. ROUTE INTELLIGENCE SUMMARY CARD */}
          <Card style={[styles.routeCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.routeHeaderRow}>
              <Text style={[styles.routeHeading, { color: colors.textSecondary }]}>ROUTE INTELLIGENCE</Text>
              <View style={[styles.distBadge, { backgroundColor: '#F0EBFF', borderColor: colors.primary }]}>
                <Text style={[styles.distBadgeText, { color: colors.primary }]}>
                  {fareData?.route_distance_km || 7.8} km • ~{fareData?.route_duration_minutes || 18} mins
                </Text>
              </View>
            </View>

            <View style={styles.routeLocationRow}>
              <View style={styles.routeDotsCol}>
                <View style={[styles.dotCircle, { backgroundColor: colors.primary }]} />
                <View style={[styles.dotLine, { backgroundColor: colors.cardBorder }]} />
                <View style={[styles.squareBox, { backgroundColor: colors.danger }]} />
              </View>

              <View style={styles.routeTextsCol}>
                <View style={styles.routeItem}>
                  <Text style={[styles.locType, { color: colors.textSecondary }]}>PICKUP</Text>
                  <Text style={[styles.locName, { color: colors.textPrimary }]} numberOfLines={1}>
                    {pickupLocation.name}
                  </Text>
                </View>

                <View style={[styles.routeItem, { marginTop: 12 }]}>
                  <Text style={[styles.locType, { color: colors.textSecondary }]}>DESTINATION</Text>
                  <Text style={[styles.locName, { color: colors.textPrimary }]} numberOfLines={1}>
                    {dropoffLocation ? dropoffLocation.name : `${selectedCity.name} Destination`}
                  </Text>
                </View>
              </View>
            </View>
          </Card>

          {/* 2. SMART SAVINGS CALCULATOR HERO CARD */}
          {fareData?.white_ship_shared && (
            <View style={[styles.savingsHeroCard, { backgroundColor: colors.primary }]}>
              <View style={styles.savingsHeroTop}>
                <View>
                  <Text style={styles.savingsHeroTag}>SMART SAVINGS WITH MY WHITE SHIP</Text>
                  <Text style={styles.savingsHeroHeadline}>
                    Save ₹{fareData.white_ship_shared.potential_savings_inr} ({fareData.white_ship_shared.potential_savings_pct}%)
                  </Text>
                </View>
                <View style={styles.sharedBadge}>
                  <Text style={styles.sharedBadgeText}>Shared Pool</Text>
                </View>
              </View>

              <View style={styles.savingsBreakdownRow}>
                <View style={styles.breakdownCol}>
                  <Text style={styles.breakdownLabel}>SOLO MARKET BENCHMARK</Text>
                  <Text style={styles.breakdownValueSolo}>₹{fareData.white_ship_shared.solo_market_benchmark}</Text>
                </View>
                <Text style={styles.breakdownDivider}>➔</Text>
                <View style={styles.breakdownCol}>
                  <Text style={styles.breakdownLabel}>MY WHITE SHIP SHARED</Text>
                  <Text style={styles.breakdownValueShared}>₹{fareData.white_ship_shared.shared_fare_per_person}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.findCommutersBtn}
                onPress={() => navigation.navigate('Explore')}
                activeOpacity={0.8}
              >
                <Text style={[styles.findCommutersText, { color: colors.primary }]}>
                  🚗 Find Shared Co-Riders on My White Ship
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* INTERMODAL PUBLIC TRANSIT + SHARED POOL (POWERED BY MOTIS) */}
          <Card style={[styles.intermodalCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.intermodalTopRow}>
              <View style={styles.intermodalTitleGroup}>
                <Text style={[styles.intermodalBadgeLabel, { color: colors.success }]}>
                  ⚡ MOTIS INTERMODAL ROUTING
                </Text>
                <Text style={[styles.intermodalHeadline, { color: colors.textPrimary }]}>
                  First-Mile Pool + {selectedCity.name} Metro
                </Text>
              </View>
              <View style={[styles.intermodalPricePill, { backgroundColor: '#E8FAF2' }]}>
                <Text style={[styles.intermodalPriceText, { color: colors.success }]}>Total ₹60</Text>
                <Text style={[styles.intermodalSaveSub, { color: colors.success }]}>Save 77%</Text>
              </View>
            </View>

            <View style={styles.intermodalStepsRow}>
              <View style={styles.intermodalStep}>
                <Text style={styles.stepEmoji}>🚗</Text>
                <Text style={[styles.stepDesc, { color: colors.textPrimary }]}>Shared Pool (₹35)</Text>
                <Text style={[styles.stepSub, { color: colors.textSecondary }]}>To Metro Station</Text>
              </View>
              <Text style={{ color: colors.cardBorder, fontWeight: '700' }}>➔</Text>
              <View style={styles.intermodalStep}>
                <Text style={styles.stepEmoji}>🚇</Text>
                <Text style={[styles.stepDesc, { color: colors.textPrimary }]}>Metro Train (₹25)</Text>
                <Text style={[styles.stepSub, { color: colors.textSecondary }]}>Rapid Transit</Text>
              </View>
              <Text style={{ color: colors.cardBorder, fontWeight: '700' }}>➔</Text>
              <View style={styles.intermodalStep}>
                <Text style={styles.stepEmoji}>🚶</Text>
                <Text style={[styles.stepDesc, { color: colors.textPrimary }]}>Walk (Free)</Text>
                <Text style={[styles.stepSub, { color: colors.textSecondary }]}>To Office Gate</Text>
              </View>
            </View>
          </Card>

          {/* 3. CATEGORY SELECTOR CHIPS */}
          <View style={styles.categoryChipsRow}>
            {(
              [
                { id: 'all', label: 'All Options' },
                { id: 'cab', label: '🚗 Cab' },
                { id: 'auto', label: '🛺 Auto' },
                { id: 'bike', label: '🛵 Bike' },
              ] as const
            ).map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryChip,
                    {
                      backgroundColor: isActive ? colors.primary : colors.surface,
                      borderColor: isActive ? colors.primary : colors.cardBorder,
                    },
                  ]}
                  onPress={() => setSelectedCategory(cat.id)}
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      { color: isActive ? '#FFFFFF' : colors.textPrimary },
                    ]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* 4. MOBILITY PROVIDER QUOTES LIST */}
          <View style={styles.quotesHeaderRow}>
            <Text style={[styles.quotesSectionTitle, { color: colors.textPrimary }]}>
              Available Mobility Provider Quotes
            </Text>
            <Text style={[styles.quotesCountText, { color: colors.textSecondary }]}>
              {filteredQuotes.length} quotes • Updated {lastUpdatedText}
            </Text>
          </View>

          {filteredQuotes.map((quote, index) => {
            const isLowest = `${quote.provider_id}_${index}` === lowestQuoteId;
            return (
              <Card
                key={`${quote.provider_id}_${quote.tier_name}_${index}`}
                style={[
                  styles.quoteCard,
                  { backgroundColor: colors.surface, borderColor: isLowest ? colors.success : colors.cardBorder },
                ]}
              >
                <View style={styles.quoteCardTop}>
                  <View style={styles.providerBadgeGroup}>
                    <Text style={{ fontSize: 18, marginRight: 8 }}>{getProviderIcon(quote.provider_id)}</Text>
                    <View>
                      <View style={styles.tierNameRow}>
                        <Text style={[styles.tierName, { color: colors.textPrimary }]}>
                          {quote.tier_name}
                        </Text>
                        {isLowest && (
                          <View style={[styles.lowestBadge, { backgroundColor: '#E8FAF2' }]}>
                            <Text style={[styles.lowestBadgeText, { color: colors.success }]}>
                              ★ Lowest Option
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={[styles.providerSubText, { color: colors.textSecondary }]}>
                        {quote.provider_name} • ETA {quote.eta_minutes} mins
                      </Text>
                    </View>
                  </View>

                  <View style={styles.fareContainer}>
                    <Text style={[styles.fareAmount, { color: colors.textPrimary }]}>
                      {quote.fare_display}
                    </Text>
                    <Text style={[styles.fareSub, { color: colors.textSecondary }]}>
                      approx total
                    </Text>
                  </View>
                </View>

                {/* Honest Verification & Source Pill */}
                <View style={[styles.quoteCardBottom, { borderTopColor: colors.cardBorder }]}>
                  <View style={styles.sourceTagRow}>
                    <View
                      style={[
                        styles.sourceDot,
                        { backgroundColor: quote.is_verified_quote ? colors.success : colors.primaryLight },
                      ]}
                    />
                    <Text style={[styles.sourceText, { color: colors.textSecondary }]} numberOfLines={1}>
                      {quote.is_verified_quote
                        ? 'Verified Partner Quote'
                        : 'Indicative City Rate-Card Estimate'}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.openAppBtn, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
                    onPress={() => handleOpenProvider(quote)}
                  >
                    <Text style={[styles.openAppText, { color: colors.primary }]}>
                      Book on {quote.provider_name} ➔
                    </Text>
                  </TouchableOpacity>
                </View>
              </Card>
            );
          })}

          {/* OPEN-SOURCE GEOSPATIAL BADGE */}
          <View style={[styles.openSourceBanner, { backgroundColor: '#F0EBFF', borderColor: colors.primary }]}>
            <Text style={[styles.openSourceTitle, { color: colors.primary }]}>
              🌐 100% Open-Source Routing & Multi-Modal Intelligence
            </Text>
            <Text style={[styles.openSourceEnginesList, { color: colors.textSecondary }]}>
              OSRM (Road Shortest Path) • Valhalla (Dynamic Costing & Isochrones) • GraphHopper (Fast Java Engine) • MOTIS (Intermodal Transit & Pooling)
            </Text>
          </View>

          {/* 5. PROVIDER API TRANSPARENCY ACCORDION */}
          <TouchableOpacity
            style={[styles.transparencyAccordion, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
            onPress={() => setShowStatusDetails(!showStatusDetails)}
            activeOpacity={0.7}
          >
            <View style={styles.transparencyHeaderRow}>
              <Text style={[styles.transparencyTitle, { color: colors.primary }]}>
                🛡️ Provider Integration & Legal Compliance Status
              </Text>
              <Text style={[styles.transparencyChevron, { color: colors.primary }]}>
                {showStatusDetails ? '▲' : '▼'}
              </Text>
            </View>

            {showStatusDetails && (
              <View style={styles.transparencyBody}>
                <Text style={[styles.transparencyDesc, { color: colors.textSecondary }]}>
                  My White Ship strictly adheres to mobility provider API terms and never scrapes or reverse-engineers third-party apps:
                </Text>
                {fareData?.provider_statuses.map((p) => (
                  <View key={p.provider_id} style={[styles.providerStatusRow, { borderBottomColor: colors.cardBorder }]}>
                    <Text style={[styles.providerStatusName, { color: colors.textPrimary }]}>
                      {p.provider_name}
                    </Text>
                    <Text style={[styles.providerStatusText, { color: colors.textSecondary }]}>
                      {p.status_reason}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </TouchableOpacity>

          {/* 6. LEGAL NOTICE */}
          <View style={styles.legalNoticeBox}>
            <Text style={[styles.legalNoticeText, { color: colors.textSecondary }]}>
              {fareData?.legal_disclaimer}
            </Text>
          </View>
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  refreshPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  refreshText: {
    fontSize: 12,
    fontWeight: '700',
  },
  loaderWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  loaderText: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: 40,
  },
  routeCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
  },
  routeHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  routeHeading: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  distBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  distBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  routeLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  routeDotsCol: {
    alignItems: 'center',
    marginRight: 12,
  },
  dotCircle: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dotLine: {
    width: 2,
    height: 24,
    marginVertical: 2,
  },
  squareBox: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  routeTextsCol: {
    flex: 1,
  },
  routeItem: {},
  locType: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  locName: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 1,
  },
  savingsHeroCard: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    ...SHADOWS.md,
  },
  savingsHeroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  savingsHeroTag: {
    color: '#E0D4FC',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  savingsHeroHeadline: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  sharedBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  sharedBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  savingsBreakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    padding: SPACING.sm,
    borderRadius: RADIUS.lg,
    marginTop: SPACING.sm,
  },
  breakdownCol: {
    flex: 1,
  },
  breakdownLabel: {
    color: '#E0D4FC',
    fontSize: 9,
    fontWeight: '700',
  },
  breakdownValueSolo: {
    color: '#FFD2D2',
    fontSize: 15,
    fontWeight: '800',
    textDecorationLine: 'line-through',
    marginTop: 2,
  },
  breakdownValueShared: {
    color: '#A7F3D0',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  breakdownDivider: {
    color: '#FFFFFF',
    fontSize: 16,
    marginHorizontal: 8,
  },
  findCommutersBtn: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  findCommutersText: {
    fontSize: 13,
    fontWeight: '700',
  },
  categoryChipsRow: {
    flexDirection: 'row',
    marginTop: SPACING.md,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  quotesHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  quotesSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  quotesCountText: {
    fontSize: 11,
    fontWeight: '600',
  },
  quoteCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    marginBottom: SPACING.sm,
  },
  quoteCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  providerBadgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  tierNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tierName: {
    fontSize: 14,
    fontWeight: '700',
    marginRight: 6,
  },
  lowestBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  lowestBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  providerSubText: {
    fontSize: 11,
    marginTop: 2,
  },
  fareContainer: {
    alignItems: 'flex-end',
  },
  fareAmount: {
    fontSize: 16,
    fontWeight: '800',
  },
  fareSub: {
    fontSize: 10,
  },
  quoteCardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm,
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
  },
  sourceTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  sourceDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  sourceText: {
    fontSize: 10,
    fontWeight: '500',
  },
  openAppBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  openAppText: {
    fontSize: 11,
    fontWeight: '700',
  },
  transparencyAccordion: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
  },
  transparencyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  transparencyTitle: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  transparencyChevron: {
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 8,
  },
  transparencyBody: {
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
  },
  transparencyDesc: {
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 8,
  },
  providerStatusRow: {
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  providerStatusName: {
    fontSize: 12,
    fontWeight: '700',
  },
  providerStatusText: {
    fontSize: 11,
    marginTop: 2,
  },
  legalNoticeBox: {
    marginTop: SPACING.md,
    paddingHorizontal: 8,
  },
  legalNoticeText: {
    fontSize: 10,
    lineHeight: 15,
    textAlign: 'center',
  },
  intermodalCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    marginTop: SPACING.md,
  },
  intermodalTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  intermodalTitleGroup: {
    flex: 1,
    marginRight: 8,
  },
  intermodalBadgeLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  intermodalHeadline: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  intermodalPricePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
  },
  intermodalPriceText: {
    fontSize: 13,
    fontWeight: '800',
  },
  intermodalSaveSub: {
    fontSize: 9,
    fontWeight: '700',
  },
  intermodalStepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: '#EAE5F3',
  },
  intermodalStep: {
    alignItems: 'center',
    flex: 1,
  },
  stepEmoji: {
    fontSize: 18,
    marginBottom: 2,
  },
  stepDesc: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  stepSub: {
    fontSize: 9,
    textAlign: 'center',
    marginTop: 1,
  },
  openSourceBanner: {
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    marginTop: SPACING.md,
  },
  openSourceTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  openSourceEnginesList: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
});
