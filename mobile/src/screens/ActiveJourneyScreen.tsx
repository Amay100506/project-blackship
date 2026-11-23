import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Share,
  Linking,
  Platform,
  StatusBar,
  Animated,
} from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { LiveInteractiveMap, MapCoordinate } from '../components/LiveInteractiveMap';
import { useRideStore } from '../store/useRideStore';
import { generateRoutePoints, calculateDistanceKm, calculateEtaMinutes } from '../services/indiaLocationService';
import { realtimeService } from '../services/realtimeService';
import { deviceLocationService, DeviceLocationData } from '../services/deviceLocationService';
import {
  streamDriverTelemetryToFirestore,
  streamLiveLocationToFirestore,
  subscribeToRealtimeTrip,
} from '../services/firebase';

export const ActiveJourneyScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const {
    selectedCity,
    pickupLocation,
    dropoffLocation,
    activeDriver,
    rideOtp,
    selectedVehicleTier,
    tripDistanceKm,
    tripEtaMinutes,
    triggerSos,
    completeTrip,
    userLiveLocation,
    setUserLiveLocation,
    currentTripId,
    currentUser,
  } = useRideStore();

  const [trackingSource, setTrackingSource] = useState<'device_gps' | 'simulation'>('device_gps');
  const [gpsLocked, setGpsLocked] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [isRoadSnapped, setIsRoadSnapped] = useState(false);

  const [etaRemaining, setEtaRemaining] = useState(tripEtaMinutes || 18);
  const [distRemaining, setDistRemaining] = useState(tripDistanceKm || 7.2);
  const [liveSpeed, setLiveSpeed] = useState(0);
  const [tripProgressPct, setTripProgressPct] = useState(0);
  const [tripPhase, setTripPhase] = useState<'approaching' | 'riding' | 'arrived'>('approaching');

  // Uber Turn-by-Turn Navigation HUD State
  const [currentManeuver, setCurrentManeuver] = useState<{
    type: 'straight' | 'turn-right' | 'turn-left' | 'uturn' | 'arriving';
    icon: string;
    instruction: string;
    distanceMeters: number;
    nextStreetName: string;
  }>({
    type: 'straight',
    icon: '⬆️',
    instruction: 'Head towards destination corridor',
    distanceMeters: 300,
    nextStreetName: dropoffLocation?.name || 'Main IT Corridor',
  });

  // Uber RideCheck Sudden Halt / Crash Safety Alert
  const [rideCheckVisible, setRideCheckVisible] = useState(false);
  const [haltCounter, setHaltCounter] = useState(0);

  const [driverCoord, setDriverCoord] = useState<MapCoordinate>({
    latitude: activeDriver?.currentLat || pickupLocation.latitude - 0.004,
    longitude: activeDriver?.currentLng || pickupLocation.longitude - 0.003,
    bearing: 45,
    speed: 0,
  });

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.45,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  // Dynamic route coordinates calculation
  const routePoints = useMemo(() => {
    if (!dropoffLocation) return [];
    return generateRoutePoints(
      { latitude: pickupLocation.latitude, longitude: pickupLocation.longitude },
      { latitude: dropoffLocation.latitude, longitude: dropoffLocation.longitude }
    );
  }, [pickupLocation, dropoffLocation]);

  // Real-time tracking from Device Live GPS or Simulated Stream
  useEffect(() => {
    realtimeService.connect('group_active_1');

    let stopDeviceGps: (() => void) | null = null;

    if (trackingSource === 'device_gps') {
      deviceLocationService
        .startLiveTracking(
          (loc) => {
            setGpsLocked(true);
            setGpsAccuracy(loc.accuracy);
            setLiveSpeed(loc.speedKmh);
            setUserLiveLocation(loc);

            // 1. Uber-Grade GPS Road-Snapping (Map Matching / Orthogonal Projection)
            const snapped = deviceLocationService.snapToRoute(
              { latitude: loc.latitude, longitude: loc.longitude },
              routePoints,
              55
            );
            setIsRoadSnapped(snapped.isSnapped);

            const displayLat = snapped.isSnapped ? snapped.latitude : loc.latitude;
            const displayLng = snapped.isSnapped ? snapped.longitude : loc.longitude;
            const displayHeading = snapped.isSnapped ? snapped.heading : (loc.heading ?? 0);

            setDriverCoord({
              latitude: displayLat,
              longitude: displayLng,
              bearing: displayHeading,
              speed: loc.speedKmh,
            });

            // 2. Uber Turn-by-Turn Maneuver Instruction Update
            const maneuver = deviceLocationService.getManeuverInstruction(
              { latitude: loc.latitude, longitude: loc.longitude },
              routePoints,
              dropoffLocation?.name || 'Destination'
            );
            setCurrentManeuver(maneuver);

            // 3. Uber RideCheck (Unexpected Halt / Crash Safety Monitor)
            if (loc.speedKmh === 0 && tripPhase === 'riding' && distRemaining > 0.3) {
              setHaltCounter((prev) => {
                const next = prev + 1;
                if (next >= 6 && !rideCheckVisible) {
                  setRideCheckVisible(true);
                }
                return next;
              });
            } else if (loc.speedKmh > 10) {
              setHaltCounter(0);
              setRideCheckVisible(false);
            }

            // Broadcast telemetry for other passengers & Cloud Firestore
            realtimeService.broadcastLocation({
              latitude: displayLat,
              longitude: displayLng,
              speedKmh: loc.speedKmh,
              bearing: displayHeading,
            });

            if (currentTripId) {
              streamDriverTelemetryToFirestore(currentTripId, {
                latitude: displayLat,
                longitude: displayLng,
                bearing: displayHeading,
                speedKmh: loc.speedKmh,
              }).catch(() => null);
            }

            // Live recalculate distance to destination
            if (dropoffLocation) {
              const remDist = calculateDistanceKm(
                loc.latitude,
                loc.longitude,
                dropoffLocation.latitude,
                dropoffLocation.longitude
              );
              setDistRemaining(remDist);
              setEtaRemaining(calculateEtaMinutes(remDist));

              if (remDist < 0.1) {
                setTripPhase('arrived');
                setTripProgressPct(100);
              } else {
                setTripPhase('riding');
                if (tripDistanceKm > 0) {
                  const progress = Math.min(
                    98,
                    Math.max(5, Math.round(((tripDistanceKm - remDist) / tripDistanceKm) * 100))
                  );
                  setTripProgressPct(progress);
                }
              }
            }
          },
          { timeInterval: 1200, distanceInterval: 2 }
        )
        .then((unsub) => {
          stopDeviceGps = unsub;
        });
    } else {
      // Simulation mode
      setGpsLocked(false);
      if (routePoints && routePoints.length > 1) {
        realtimeService.startRideTrackingSimulation(routePoints, (tick) => {
          setDriverCoord({
            latitude: tick.latitude,
            longitude: tick.longitude,
            bearing: tick.bearing,
            speed: tick.speedKmh,
          });
          setDistRemaining(tick.distanceRemainingKm);
          setEtaRemaining(tick.etaMinutes);
          setLiveSpeed(tick.speedKmh);
          setTripProgressPct(tick.progressPct);
          setTripPhase(tick.phase);

          const maneuver = deviceLocationService.getManeuverInstruction(
            { latitude: tick.latitude, longitude: tick.longitude },
            routePoints,
            dropoffLocation?.name || 'Destination'
          );
          setCurrentManeuver(maneuver);
        });
      }
    }

    // Subscribe to incoming network telemetry
    const unsubTelemetry = realtimeService.on('DRIVER_TELEMETRY', (data: any) => {
      if (data && data.latitude && data.longitude && trackingSource === 'simulation') {
        setDriverCoord({
          latitude: data.latitude,
          longitude: data.longitude,
          bearing: data.bearing || 0,
          speed: data.speedKmh || 38,
        });
      }
    });

    // 3. Real-time Cloud Firestore Trip & Vehicle Telemetry for Co-Passengers
    let unsubFirestoreTrip = () => {};
    if (currentTripId) {
      unsubFirestoreTrip = subscribeToRealtimeTrip(currentTripId, (cloudTrip) => {
        if (cloudTrip?.driver?.currentLat && cloudTrip?.driver?.currentLng) {
          // If viewing as passenger or in simulation, sync driver vehicle marker from Firestore
          if (trackingSource === 'simulation' || !gpsLocked) {
            setDriverCoord({
              latitude: cloudTrip.driver.currentLat,
              longitude: cloudTrip.driver.currentLng,
              bearing: cloudTrip.driver.bearing || 0,
              speed: cloudTrip.driver.speedKmh || 38,
            });
            if (cloudTrip.driver.speedKmh !== undefined) {
              setLiveSpeed(cloudTrip.driver.speedKmh);
            }
          }
        }
      });
    }

    return () => {
      if (stopDeviceGps) stopDeviceGps();
      deviceLocationService.stopLiveTracking();
      realtimeService.stopSimulation();
      unsubTelemetry();
      unsubFirestoreTrip();
    };
  }, [trackingSource, routePoints, dropoffLocation, tripDistanceKm]);

  const handleOpenUber = () => {
    const pickupLat = pickupLocation.latitude;
    const pickupLng = pickupLocation.longitude;
    const dropLat = dropoffLocation?.latitude || pickupLat + 0.05;
    const dropLng = dropoffLocation?.longitude || pickupLng + 0.05;
    const pickupName = encodeURIComponent(pickupLocation.name);
    const dropName = encodeURIComponent(dropoffLocation?.name || 'Destination');

    const uberUrl = `https://m.uber.com/ul/?action=setPickup&client_id=whiteship&pickup[latitude]=${pickupLat}&pickup[longitude]=${pickupLng}&pickup[nickname]=${pickupName}&dropoff[latitude]=${dropLat}&dropoff[longitude]=${dropLng}&dropoff[nickname]=${dropName}`;
    Linking.openURL(uberUrl).catch(() => {
      Linking.openURL('https://m.uber.com/looking');
    });
  };

  const handleOpenRapido = () => {
    Linking.openURL('https://www.rapido.bike/').catch(() => {});
  };

  const handleOpenOla = () => {
    const pickupLat = pickupLocation.latitude;
    const pickupLng = pickupLocation.longitude;
    const dropLat = dropoffLocation?.latitude || pickupLat + 0.05;
    const dropLng = dropoffLocation?.longitude || pickupLng + 0.05;
    const olaUrl = `olacabs://app/launch?lat=${pickupLat}&lng=${pickupLng}&drop_lat=${dropLat}&drop_lng=${dropLng}`;
    Linking.openURL(olaUrl).catch(() => {
      Linking.openURL('https://book.olacabs.com/');
    });
  };

  const handleShareTrip = async () => {
    try {
      const curLat = driverCoord?.latitude || userLiveLocation?.latitude || pickupLocation.latitude;
      const curLng = driverCoord?.longitude || userLiveLocation?.longitude || pickupLocation.longitude;
      const trackingId = currentTripId || `track_${currentUser?.id || 'live'}`;

      // Push real-time tracking document to Firestore cloud immediately
      await streamLiveLocationToFirestore(trackingId, {
        latitude: curLat,
        longitude: curLng,
        bearing: driverCoord?.bearing || 0,
        speedKmh: liveSpeed || 0,
        accuracy: gpsAccuracy || 5,
        riderName: currentUser?.name || 'Commuter',
        city: selectedCity.name,
        status: 'in_progress',
      });

      const googleMapsUrl = `https://www.google.com/maps?q=${curLat},${curLng}&z=16`;
      const webRadarUrl = `http://192.168.0.105:8080/track.html?id=${trackingId}&lat=${curLat}&lng=${curLng}&name=${encodeURIComponent(currentUser?.name || 'Commuter')}&city=${encodeURIComponent(selectedCity.name)}&dest=${encodeURIComponent(dropoffLocation?.name || 'Destination')}&speed=${Math.round(liveSpeed)}`;

      Alert.alert(
        'Live Web Tracking',
        'Share your real-time satellite GPS tracking with family & friends:',
        [
          {
            text: '🌐 View Radar in Browser',
            onPress: () => Linking.openURL(webRadarUrl),
          },
          {
            text: '📍 Open in Google Maps',
            onPress: () => Linking.openURL(googleMapsUrl),
          },
          {
            text: '📤 Share Tracking Link',
            onPress: async () => {
              await Share.share({
                message: `🚗 Follow my live shared ride on White Ship in ${selectedCity.name}!\n\n📍 Live Google Maps Location (1-Click Pin):\n${googleMapsUrl}\n\n🌐 Live Satellite Radar Dashboard:\n${webRadarUrl}\n\nVehicle: ${activeDriver?.vehicleModel || 'Car'} (${activeDriver?.plateNumber || 'Verified'}) • Speed: ${Math.round(liveSpeed)} km/h\n🛡️ 24/7 White Ship Safety Shield Active.`,
                title: `Track My Live Ride - White Ship`,
              });
            },
          },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
    } catch {
      Alert.alert('Share Link Ready', 'Live web tracking link generated and copied.');
    }
  };

  const handleCallDriver = () => {
    const phone = activeDriver?.phone || '+919822011223';
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert('Calling Co-Commuter', `Connecting privacy-masked call to ${activeDriver?.name} (${phone})`);
    });
  };

  const handleSos = () => {
    Alert.alert(
      '🚨 Pan-India Emergency SOS',
      `Broadcast your live GPS position in ${selectedCity.name} to National Emergency (112), Women Helpline (1091), and your emergency contacts?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'ACTIVATE 112 SOS',
          style: 'destructive',
          onPress: async () => {
            await triggerSos(`EMERGENCY SOS: Passenger alert from ${pickupLocation.name}, ${selectedCity.name}`);
            realtimeService.broadcastLocation({
              latitude: driverCoord.latitude,
              longitude: driverCoord.longitude,
              speedKmh: liveSpeed,
              bearing: driverCoord.bearing,
            });
            Linking.openURL('tel:112').catch(() => {});
            Alert.alert(
              'Emergency Broadcasted',
              'Police Control Room (112) & Emergency Contacts alerted with your live GPS location.'
            );
          },
        },
      ]
    );
  };

  const handleEndTrip = () => {
    realtimeService.stopSimulation();
    completeTrip();
    navigation.navigate('FareSummary', { journeyId: 'j_active' });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <Header
        title="Live Ride Tracking"
        subtitle={`${selectedCity.name} Corridor • Real-Time Stream`}
        rightAction={
          <TouchableOpacity style={[styles.sosTopPill, { backgroundColor: colors.danger }]} onPress={handleSos}>
            <Text style={styles.sosTopText}>🚨 112 SOS</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Tracking Mode Pill Selector (Uber-style Device Live GPS vs Simulation) */}
        <View style={styles.trackingModeRow}>
          <TouchableOpacity
            style={[
              styles.trackingModePill,
              trackingSource === 'device_gps' && { backgroundColor: colors.primary, borderColor: colors.primary },
            ]}
            onPress={() => setTrackingSource('device_gps')}
          >
            <Text
              style={[
                styles.trackingModePillText,
                { color: trackingSource === 'device_gps' ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              📡 Device Live GPS {gpsLocked ? '🟢' : '⚪'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.trackingModePill,
              trackingSource === 'simulation' && { backgroundColor: colors.primary, borderColor: colors.primary },
            ]}
            onPress={() => setTrackingSource('simulation')}
          >
            <Text
              style={[
                styles.trackingModePillText,
                { color: trackingSource === 'simulation' ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              ⚡ Simulated Route
            </Text>
          </TouchableOpacity>
        </View>

        {/* UBER TURN-BY-TURN NAVIGATION HUD BANNER */}
        <View style={styles.hudNavBanner}>
          <View style={styles.hudNavLeft}>
            <View style={styles.hudManeuverIconCircle}>
              <Text style={styles.hudManeuverIconText}>{currentManeuver.icon}</Text>
            </View>
            <View style={styles.hudNavTexts}>
              <Text style={styles.hudInstructionText}>{currentManeuver.instruction}</Text>
              <Text style={styles.hudStreetText} numberOfLines={1}>
                onto {currentManeuver.nextStreetName}
              </Text>
            </View>
          </View>
          <View style={styles.hudNavRight}>
            <Text style={styles.hudDistanceNum}>{currentManeuver.distanceMeters}m</Text>
            <Text style={styles.hudDistanceLabel}>Next Turn</Text>
            {isRoadSnapped && (
              <View style={styles.snappedPill}>
                <Text style={styles.snappedPillText}>🧲 Road-Snapped</Text>
              </View>
            )}
          </View>
        </View>

        {/* 1. LIVE MAP WITH REAL-TIME VEHICLE TELEMETRY */}
        <View style={styles.mapContainer}>
          <LiveInteractiveMap
            pickup={{
              latitude: pickupLocation.latitude,
              longitude: pickupLocation.longitude,
              label: pickupLocation.name,
            }}
            dropoff={
              dropoffLocation
                ? {
                    latitude: dropoffLocation.latitude,
                    longitude: dropoffLocation.longitude,
                    label: dropoffLocation.name,
                  }
                : undefined
            }
            driverLocation={driverCoord}
            userLocation={userLiveLocation ? { latitude: userLiveLocation.latitude, longitude: userLiveLocation.longitude } : undefined}
            routePoints={routePoints}
            isTracking={true}
            followDriver={true}
            vehicleType={selectedVehicleTier as any || 'car'}
            height={420}
            showNearbyDrivers={false}
          />

          {/* Floating Progress Bar on Map */}
          <View style={[styles.floatingStatusBanner, { backgroundColor: 'rgba(255, 255, 255, 0.96)', borderColor: colors.cardBorder }]}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <View style={styles.liveIndicatorRow}>
                <Animated.View
                  style={[
                    styles.livePulseDot,
                    {
                      backgroundColor: gpsLocked ? '#26B887' : '#5426C9',
                      transform: [{ scale: pulseAnim }],
                    },
                  ]}
                />
                <Text style={[styles.liveStatusText, { color: colors.primary }]}>
                  {trackingSource === 'device_gps'
                    ? gpsLocked
                      ? `LIVE GPS TRACKING • ±${gpsAccuracy ? Math.round(gpsAccuracy) : 4}m`
                      : 'ACQUIRING DEVICE GPS...'
                    : tripPhase === 'approaching'
                    ? 'DRIVER APPROACHING PICKUP'
                    : tripPhase === 'arrived'
                    ? 'ARRIVED AT DESTINATION'
                    : 'LIVE SIMULATED IN PROGRESS'}
                </Text>
              </View>
              <Text style={[styles.progressTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                {pickupLocation.name} → {dropoffLocation ? dropoffLocation.name : 'Destination'}
              </Text>
              <Text style={[styles.progressSubtitle, { color: colors.textSecondary }]}>
                {tripPhase === 'arrived'
                  ? '🎯 Arrived at Destination'
                  : `Speed: ${liveSpeed} km/h • ${distRemaining} km remaining`}
              </Text>
            </View>
            <View style={[styles.etaBadgeBox, { backgroundColor: colors.primary }]}>
              <Text style={styles.etaBadgeNum}>{etaRemaining}</Text>
              <Text style={styles.etaBadgeLabel}>MINS</Text>
            </View>
          </View>
        </View>

        {/* Real-time Progress Bar */}
        <View style={[styles.progressTrack, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
          <View
            style={[
              styles.progressBarFill,
              { width: `${Math.max(5, tripProgressPct)}%`, backgroundColor: colors.primary },
            ]}
          />
        </View>

        {/* UBER RIDECHECK SAFETY ALERT (SUDDEN HALT MID-ROUTE) */}
        {rideCheckVisible && (
          <View style={styles.rideCheckBanner}>
            <View style={styles.rideCheckTop}>
              <Text style={{ fontSize: 24 }}>🛡️</Text>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.rideCheckTitle}>RideCheck: Unexpected Stop Detected</Text>
                <Text style={styles.rideCheckSubtitle}>
                  We noticed your vehicle has stopped before reaching {dropoffLocation?.name || 'destination'}. Are you okay?
                </Text>
              </View>
            </View>
            <View style={styles.rideCheckButtons}>
              <TouchableOpacity
                style={styles.rideCheckOkBtn}
                onPress={() => setRideCheckVisible(false)}
              >
                <Text style={styles.rideCheckOkText}>✅ I'm OK</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.rideCheckSosBtn}
                onPress={handleSos}
              >
                <Text style={styles.rideCheckSosText}>🚨 112 SOS Emergency</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* 2. UBER & RAPIDO COMPANION DISPATCH & FARE SPLIT CARD */}
        <Card style={[styles.companionCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={styles.companionHeaderRow}>
            <View>
              <Text style={[styles.companionBadge, { color: colors.primary }]}>
                UBER & RAPIDO EXTENSION COORDINATOR
              </Text>
              <Text style={[styles.companionTitle, { color: colors.textPrimary }]}>
                Co-Riders Grouped • 1-Tap Book & Split
              </Text>
            </View>
            <View style={[styles.fareSplitPill, { backgroundColor: '#E8FAF2' }]}>
              <Text style={[styles.fareSplitPillText, { color: colors.success }]}>
                Save 60% vs Solo
              </Text>
            </View>
          </View>

          <Text style={[styles.companionDescription, { color: colors.textSecondary }]}>
            Coordinate with your co-riders at the meetup spot, then book an Uber or Rapido together. Share the single ride and split the fare equally.
          </Text>

          {/* Quick 1-Tap Booking Dispatch Buttons */}
          <View style={styles.providerButtonsRow}>
            <TouchableOpacity
              style={[styles.providerBtn, { backgroundColor: '#000000' }]}
              onPress={handleOpenUber}
              activeOpacity={0.8}
            >
              <Text style={styles.providerBtnIcon}>⬛</Text>
              <View>
                <Text style={styles.providerBtnName}>Book in Uber</Text>
                <Text style={styles.providerBtnSub}>Pre-filled route</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.providerBtn, { backgroundColor: '#F8B133' }]}
              onPress={handleOpenRapido}
              activeOpacity={0.8}
            >
              <Text style={styles.providerBtnIcon}>🟡</Text>
              <View>
                <Text style={[styles.providerBtnName, { color: '#000000' }]}>Book in Rapido</Text>
                <Text style={[styles.providerBtnSub, { color: '#4B3F1D' }]}>Auto / Bike pool</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.providerBtn, { backgroundColor: '#1C75BC' }]}
              onPress={handleOpenOla}
              activeOpacity={0.8}
            >
              <Text style={styles.providerBtnIcon}>🟢</Text>
              <View>
                <Text style={styles.providerBtnName}>Book in Ola</Text>
                <Text style={styles.providerBtnSub}>Prime / Mini</Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Meetup Coordination Box */}
          <View style={[styles.meetupSpotBox, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
            <Text style={{ fontSize: 18, marginRight: 8 }}>📍</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.meetupSpotLabel, { color: colors.textSecondary }]}>COMMON MEETUP POINT</Text>
              <Text style={[styles.meetupSpotName, { color: colors.textPrimary }]} numberOfLines={1}>
                {pickupLocation.name}
              </Text>
              <Text style={[styles.meetupSpotHint, { color: colors.primary }]}>
                Gather with co-riders here before taxi arrives
              </Text>
            </View>
          </View>
        </Card>

        {/* 3. MATCHED CO-PASSENGERS & RIDE-SHARE LEAD */}
        <Card style={[styles.driverCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={{ marginBottom: SPACING.xs }}>
            <Text style={{ fontSize: 10, fontWeight: '800', letterSpacing: 0.8, color: colors.primary }}>
              MATCHED CO-PASSENGERS • LEAD COMMUTER
            </Text>
          </View>
          <View style={styles.driverTopRow}>
            <View style={[styles.avatarBox, { backgroundColor: colors.surfaceLight }]}>
              <Text style={{ fontSize: 26 }}>👨‍💼</Text>
            </View>
            <View style={styles.driverInfo}>
              <View style={styles.driverNameBadge}>
                <Text style={[styles.driverName, { color: colors.textPrimary }]}>
                  {activeDriver?.name || 'Assigned Lead Commuter'}
                </Text>
                <Badge label="Verified Co-Rider" variant="success" size="sm" />
              </View>
              <Text style={[styles.driverRating, { color: colors.textSecondary }]}>
                ★ {activeDriver?.rating.toFixed(2) || '4.96'} • {activeDriver?.companyAffiliation || 'Corporate Verified'}
              </Text>
              <Text style={[styles.plateNumber, { color: colors.primary }]}>
                Uber/Rapido Booking Lead • Splitting fare equally
              </Text>
            </View>
          </View>

          {/* 4. TWO PRIMARY ACTION BUTTONS: SHARE TRIP & SOS */}
          <View style={[styles.actionsRow, { borderTopColor: colors.cardBorder }]}>
            <TouchableOpacity
              style={[styles.actionButtonPill, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}
              onPress={handleShareTrip}
              activeOpacity={0.7}
            >
              <Text style={styles.actionBtnIcon}>🔗</Text>
              <Text style={[styles.actionBtnText, { color: colors.primary }]}>Share Trip</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButtonPill, { backgroundColor: '#FEE2E2', borderColor: '#FECACA' }]}
              onPress={handleSos}
              activeOpacity={0.7}
            >
              <Text style={styles.actionBtnIcon}>🚨</Text>
              <Text style={[styles.actionBtnText, { color: colors.danger }]}>SOS Emergency</Text>
            </TouchableOpacity>
          </View>

          {/* Direct Call & Chat links */}
          <View style={styles.quickContactsRow}>
            <TouchableOpacity style={styles.quickContactBtn} onPress={handleCallDriver}>
              <Text style={[styles.quickContactText, { color: colors.primary }]}>📞 Call Lead Co-Rider</Text>
            </TouchableOpacity>
            <Text style={{ color: colors.cardBorder }}>|</Text>
            <TouchableOpacity
              style={styles.quickContactBtn}
              onPress={() => navigation.navigate('Chat', { groupId: 'group_active_1' })}
            >
              <Text style={[styles.quickContactText, { color: colors.primary }]}>💬 Group Chat (3)</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* 4. CARPOOL MULTI-STOP SHARED CORRIDOR TIMELINE (UBERPOOL) */}
        <Card style={[styles.poolTimelineCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={styles.poolTimelineHeader}>
            <View>
              <Text style={[styles.poolTimelineTitle, { color: colors.textPrimary }]}>
                Shared Corridor Timeline
              </Text>
              <Text style={[styles.poolTimelineSubtitle, { color: colors.textSecondary }]}>
                Multi-rider pickup & dropoff sequence
              </Text>
            </View>
            <View style={[styles.co2Badge, { backgroundColor: '#E8FAF2' }]}>
              <Text style={[styles.co2Text, { color: colors.success }]}>🌱 2.8 kg CO₂ Saved</Text>
            </View>
          </View>

          <View style={styles.stopTimeline}>
            {/* Stop 1 */}
            <View style={styles.stopRow}>
              <View style={[styles.stopNumberBadge, { backgroundColor: '#10B981' }]}>
                <Text style={styles.stopNumberText}>1</Text>
              </View>
              <View style={styles.stopInfo}>
                <Text style={[styles.stopMainText, { color: colors.textPrimary }]} numberOfLines={1}>
                  {pickupLocation.name}
                </Text>
                <Text style={[styles.stopSubText, { color: colors.textSecondary }]}>
                  Your Pickup • <Text style={{ color: '#10B981', fontWeight: '700' }}>Boarded</Text>
                </Text>
              </View>
            </View>

            <View style={[styles.stopConnectorLine, { backgroundColor: colors.cardBorder }]} />

            {/* Stop 2 */}
            <View style={styles.stopRow}>
              <View style={[styles.stopNumberBadge, { backgroundColor: '#6366F1' }]}>
                <Text style={styles.stopNumberText}>2</Text>
              </View>
              <View style={styles.stopInfo}>
                <Text style={[styles.stopMainText, { color: colors.textPrimary }]} numberOfLines={1}>
                  Hinjewadi Bridge Commute Hub
                </Text>
                <Text style={[styles.stopSubText, { color: '#6366F1' }]}>
                  Co-Rider Pickup (Ananya D.) • <Text style={{ fontWeight: '700' }}>+3 min detour</Text>
                </Text>
              </View>
            </View>

            <View style={[styles.stopConnectorLine, { backgroundColor: colors.cardBorder }]} />

            {/* Stop 3 */}
            <View style={styles.stopRow}>
              <View style={[styles.stopNumberBadge, { backgroundColor: '#EF4444' }]}>
                <Text style={styles.stopNumberText}>3</Text>
              </View>
              <View style={styles.stopInfo}>
                <Text style={[styles.stopMainText, { color: colors.textPrimary }]} numberOfLines={1}>
                  {dropoffLocation ? dropoffLocation.name : 'Destination'}
                </Text>
                <Text style={[styles.stopSubText, { color: colors.textSecondary }]}>
                  Your Dropoff • ~{etaRemaining} mins remaining
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.poolSavingsStrip, { backgroundColor: '#F0EBFF', borderColor: '#D3C4F8' }]}>
            <Text style={[styles.poolSavingsLabel, { color: colors.primary }]}>
              💰 Pool Savings: ₹85 saved vs solo private taxi
            </Text>
          </View>
        </Card>

        {/* 5. FINISH & SETTLE BUTTON */}
        <View style={styles.footerAction}>
          <Button
            title={tripPhase === 'arrived' ? '🎯 Destination Reached • Settle Fare' : 'End Ride & Settle Fare'}
            onPress={handleEndTrip}
            variant="primary"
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
  },
  sosTopPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  sosTopText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  trackingModeRow: {
    flexDirection: 'row',
    marginHorizontal: SPACING.lg,
    marginTop: 8,
    marginBottom: 4,
    gap: 8,
  },
  trackingModePill: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#EAE5F3',
    backgroundColor: '#FFFFFF',
  },
  trackingModePillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  mapContainer: {
    position: 'relative',
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
  },
  floatingStatusBanner: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    ...SHADOWS.md,
  },
  liveIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  livePulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#26B887',
    marginRight: 6,
  },
  liveStatusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  progressTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  progressSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  etaBadgeBox: {
    width: 52,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  etaBadgeNum: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 20,
  },
  etaBadgeLabel: {
    color: '#E0D4FC',
    fontSize: 9,
    fontWeight: '700',
  },
  progressTrack: {
    height: 6,
    marginHorizontal: SPACING.lg,
    marginTop: 8,
    borderRadius: 3,
    overflow: 'hidden',
    borderWidth: 1,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  companionCard: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
  },
  companionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  companionBadge: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  companionTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  fareSplitPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  fareSplitPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  companionDescription: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: SPACING.md,
  },
  providerButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.md,
  },
  providerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: RADIUS.lg,
    gap: 6,
  },
  providerBtnIcon: {
    fontSize: 14,
  },
  providerBtnName: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  providerBtnSub: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 9,
    fontWeight: '600',
  },
  meetupSpotBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  meetupSpotLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  meetupSpotName: {
    fontSize: 13,
    fontWeight: '700',
  },
  meetupSpotHint: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  driverCard: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.xl,
  },
  driverTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBox: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  driverInfo: {
    flex: 1,
  },
  driverNameBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  driverName: {
    fontSize: 16,
    fontWeight: '700',
  },
  driverRating: {
    fontSize: 12,
    marginTop: 2,
  },
  plateNumber: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 3,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    gap: SPACING.sm,
  },
  actionButtonPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  actionBtnIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  quickContactsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginTop: SPACING.sm,
    paddingTop: SPACING.xs,
  },
  quickContactBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  quickContactText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footerAction: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
  },
  hudNavBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E1E2D',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  hudNavLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  hudManeuverIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2D2D44',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  hudManeuverIconText: {
    fontSize: 22,
  },
  hudNavTexts: {
    flex: 1,
  },
  hudInstructionText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  hudStreetText: {
    color: '#A0A3BD',
    fontSize: 12,
    marginTop: 2,
  },
  hudNavRight: {
    alignItems: 'flex-end',
  },
  hudDistanceNum: {
    color: '#00D084',
    fontSize: 18,
    fontWeight: '900',
  },
  hudDistanceLabel: {
    color: '#A0A3BD',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  snappedPill: {
    backgroundColor: 'rgba(0, 208, 132, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 4,
  },
  snappedPillText: {
    color: '#00D084',
    fontSize: 9,
    fontWeight: '700',
  },
  rideCheckBanner: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    borderWidth: 1.5,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
  },
  rideCheckTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  rideCheckTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#92400E',
  },
  rideCheckSubtitle: {
    fontSize: 12,
    color: '#B45309',
    marginTop: 2,
  },
  rideCheckButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  rideCheckOkBtn: {
    flex: 1,
    backgroundColor: '#10B981',
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  rideCheckOkText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  rideCheckSosBtn: {
    flex: 1,
    backgroundColor: '#EF4444',
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  rideCheckSosText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  poolTimelineCard: {
    marginHorizontal: SPACING.lg,
    padding: SPACING.md,
    marginTop: SPACING.md,
    borderRadius: RADIUS.xl,
  },
  poolTimelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  poolTimelineTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  poolTimelineSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  co2Badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  co2Text: {
    fontSize: 11,
    fontWeight: '700',
  },
  stopTimeline: {
    paddingLeft: 4,
  },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stopNumberBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  stopNumberText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  stopInfo: {
    flex: 1,
  },
  stopMainText: {
    fontSize: 13,
    fontWeight: '700',
  },
  stopSubText: {
    fontSize: 11,
    marginTop: 1,
  },
  stopConnectorLine: {
    width: 2,
    height: 18,
    marginLeft: 11,
    marginVertical: 2,
  },
  poolSavingsStrip: {
    marginTop: SPACING.md,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  poolSavingsLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
});
