import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';

interface InteractiveMapProps {
  height?: number;
  showCorridors?: boolean;
  selectedRoute?: {
    pickup: string;
    destination: string;
    distanceKm: number;
    durationMin: number;
  };
  onSelectPin?: (pin: any) => void;
}

const PUNE_PINS = [
  { id: 'p1', name: 'Wakad Chowk', type: 'pickup', x: 28, y: 38, activeRiders: 48, label: '📍 Wakad' },
  { id: 'p2', name: 'Hinjewadi Ph 1 (Wipro)', type: 'drop', x: 62, y: 44, activeRiders: 64, label: '🏢 Ph 1' },
  { id: 'p3', name: 'Infosys Ph 2', type: 'drop', x: 80, y: 62, activeRiders: 30, label: '🏢 Ph 2' },
  { id: 'p4', name: 'Baner High St', type: 'pickup', x: 22, y: 74, activeRiders: 22, label: '🛍️ Baner' },
];

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  height = 280,
  showCorridors = true,
  selectedRoute,
  onSelectPin,
}) => {
  const { colors, isDark } = useTheme();
  const [selectedPin, setSelectedPin] = useState<any>(PUNE_PINS[0]);
  const [zoomLevel, setZoomLevel] = useState(1);

  const handlePinPress = (pin: any) => {
    setSelectedPin(pin);
    if (onSelectPin) onSelectPin(pin);
  };

  return (
    <View style={[styles.container, { height, backgroundColor: colors.mapLand }]}>
      {/* Gridlines simulating styled vector map */}
      <View style={styles.gridContainer}>
        {/* Horizontal road arteries */}
        <View style={[styles.arteryH, { top: '30%', backgroundColor: colors.mapRoad }]} />
        <View style={[styles.arteryH, { top: '45%', height: 5, backgroundColor: colors.mapRoad }]} />
        <View style={[styles.arteryH, { top: '65%', backgroundColor: colors.mapRoad }]} />

        {/* Vertical road arteries */}
        <View style={[styles.arteryV, { left: '25%', backgroundColor: colors.mapRoad }]} />
        <View style={[styles.arteryV, { left: '55%', height: '100%', width: 6, backgroundColor: colors.mapRoad }]} />
        <View style={[styles.arteryV, { left: '80%', backgroundColor: colors.mapRoad }]} />

        {/* Highway Overpass (Wakad-Hinjewadi Flyover) */}
        <View
          style={[
            styles.expresswayLine,
            {
              borderColor: colors.primary,
              shadowColor: colors.primary,
            },
          ]}
        />
      </View>

      {/* Radar pulse around active area */}
      <View style={[styles.radarCenter, { left: `${selectedPin.x}%`, top: `${selectedPin.y}%` }]}>
        <View style={[styles.pulseRing, styles.pulseRing1, { borderColor: colors.primary }]} />
        <View style={[styles.pulseRing, styles.pulseRing2, { borderColor: colors.primary }]} />
      </View>

      {/* Interactive Map Pins */}
      {PUNE_PINS.map((pin) => {
        const isSelected = selectedPin.id === pin.id;
        return (
          <TouchableOpacity
            key={pin.id}
            activeOpacity={0.8}
            onPress={() => handlePinPress(pin)}
            style={[
              styles.pinContainer,
              { left: `${pin.x}%`, top: `${pin.y}%` },
              isSelected && styles.selectedPinContainer,
            ]}
          >
            <View
              style={[
                styles.pinPill,
                {
                  backgroundColor: isSelected ? colors.primary : colors.surface,
                  borderColor: isSelected ? colors.white : colors.cardBorder,
                },
                SHADOWS.md,
              ]}
            >
              <Text style={[styles.pinText, { color: isSelected ? colors.white : colors.textPrimary }]}>
                {pin.label}
              </Text>
            </View>
            <View
              style={[
                styles.pinDot,
                {
                  backgroundColor: pin.type === 'pickup' ? colors.success : colors.primary,
                  borderColor: colors.white,
                },
              ]}
            />
          </TouchableOpacity>
        );
      })}

      {/* Route Trajectory Polyline Simulation */}
      {selectedRoute && (
        <View style={styles.routeOverlay}>
          <View style={[styles.routeBadge, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.routeBadgeLeft}>
              <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.routeBadgeTitle, { color: colors.textPrimary }]}>
                {selectedRoute.distanceKm} km Corridor
              </Text>
            </View>
            <Text style={[styles.routeBadgeEta, { color: colors.primaryLight }]}>
              ~{selectedRoute.durationMin} mins
            </Text>
          </View>
        </View>
      )}

      {/* Floating Map Controls */}
      <View style={styles.floatingControls}>
        <TouchableOpacity
          style={[styles.mapActionBtn, { backgroundColor: colors.surface, borderColor: colors.cardBorder }, SHADOWS.sm]}
          onPress={() => setSelectedPin(PUNE_PINS[0])}
        >
          <Text style={{ fontSize: 16 }}>🎯</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.mapActionBtn, { backgroundColor: colors.surface, borderColor: colors.cardBorder, marginTop: 8 }, SHADOWS.sm]}
          onPress={() => setZoomLevel(zoomLevel === 1 ? 1.2 : 1)}
        >
          <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary }}>
            {zoomLevel === 1 ? '＋' : '－'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Live Corridor Status Indicator */}
      <View
        style={[
          styles.corridorStatusChip,
          { backgroundColor: isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)', borderColor: colors.cardBorder },
          SHADOWS.md,
        ]}
      >
        <View style={[styles.livePulseDot, { backgroundColor: colors.success }]} />
        <Text style={[styles.corridorStatusText, { color: colors.textPrimary }]}>
          WAKAD - HINJEWADI • <Text style={{ color: colors.success }}>142 Commuters Active</Text>
        </Text>
      </View>

      {/* Open-Source Attribution */}
      <View style={styles.osmAttribution}>
        <Text style={[styles.osmText, { color: colors.textMuted }]}>
          © OpenStreetMap • OSRM Routing
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  gridContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  arteryH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 3,
    opacity: 0.8,
  },
  arteryV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 3,
    opacity: 0.8,
  },
  expresswayLine: {
    position: 'absolute',
    top: '35%',
    left: '20%',
    width: '65%',
    height: 48,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 36,
    opacity: 0.85,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 8,
    elevation: 4,
  },
  radarCenter: {
    position: 'absolute',
    width: 1,
    height: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    borderRadius: 9999,
    borderWidth: 1.5,
  },
  pulseRing1: {
    width: 60,
    height: 60,
    opacity: 0.4,
  },
  pulseRing2: {
    width: 120,
    height: 120,
    opacity: 0.2,
  },
  pinContainer: {
    position: 'absolute',
    alignItems: 'center',
    transform: [{ translateX: -30 }, { translateY: -28 }],
    zIndex: 10,
  },
  selectedPinContainer: {
    zIndex: 20,
    transform: [{ translateX: -30 }, { translateY: -32 }, { scale: 1.08 }],
  },
  pinPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    marginBottom: 2,
  },
  pinText: {
    ...FONTS.caption,
    fontSize: 10,
    fontWeight: '700',
  },
  pinDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  routeOverlay: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
    zIndex: 30,
  },
  routeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    gap: 12,
  },
  routeBadgeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  routeBadgeTitle: {
    ...FONTS.caption,
    fontWeight: '700',
    fontSize: 11,
  },
  routeBadgeEta: {
    ...FONTS.bold,
    fontSize: 12,
  },
  floatingControls: {
    position: 'absolute',
    right: SPACING.md,
    top: SPACING.md,
    zIndex: 30,
  },
  mapActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corridorStatusChip: {
    position: 'absolute',
    bottom: SPACING.sm,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    gap: 6,
    zIndex: 30,
  },
  livePulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  corridorStatusText: {
    ...FONTS.caption,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  osmAttribution: {
    position: 'absolute',
    bottom: 4,
    right: 8,
    zIndex: 25,
  },
  osmText: {
    fontSize: 9,
    fontWeight: '600',
    opacity: 0.75,
  },
});
