import * as Location from 'expo-location';
import { api } from './api';
import { SUPPORTED_INDIAN_CITIES, calculateDistanceKm } from './indiaLocationService';

export interface DeviceLocationData {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  altitude: number | null;
  heading: number | null; // bearing 0-360
  speedKmh: number; // speed in km/h
  timestamp: number;
}

class DeviceLocationService {
  private locationSubscription: Location.LocationSubscription | null = null;
  private lastLocation: DeviceLocationData | null = null;
  private hasPermission: boolean | null = null;

  /**
   * Request foreground GPS location permissions from the user
   */
  async requestPermission(): Promise<boolean> {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      this.hasPermission = status === 'granted';
      return this.hasPermission;
    } catch (e) {
      console.warn('Location permission request failed:', e);
      return false;
    }
  }

  /**
   * Check if location permissions are already granted
   */
  async checkPermission(): Promise<boolean> {
    if (this.hasPermission !== null) return this.hasPermission;
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      this.hasPermission = status === 'granted';
      return this.hasPermission;
    } catch {
      return false;
    }
  }

  /**
   * Get the single one-time current device GPS location with high accuracy
   */
  async getCurrentLocation(): Promise<DeviceLocationData | null> {
    const granted = await this.checkPermission();
    if (!granted) {
      const requested = await this.requestPermission();
      if (!requested) return null;
    }

    try {
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const speedMps = loc.coords.speed ?? 0;
      const speedKmh = Math.max(0, Math.round(speedMps * 3.6));

      const data: DeviceLocationData = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        accuracy: loc.coords.accuracy,
        altitude: loc.coords.altitude,
        heading: loc.coords.heading ?? 0,
        speedKmh: speedKmh,
        timestamp: loc.timestamp,
      };

      this.lastLocation = data;
      return data;
    } catch (err) {
      console.warn('Error fetching current location:', err);
      return null;
    }
  }

  /**
   * Start real-time continuous GPS telemetry tracking (like Uber driver/passenger tracking)
   */
  async startLiveTracking(
    onLocationUpdate: (loc: DeviceLocationData) => void,
    options?: {
      timeInterval?: number;
      distanceInterval?: number;
    }
  ): Promise<() => void> {
    const granted = await this.checkPermission();
    if (!granted) {
      const requested = await this.requestPermission();
      if (!requested) {
        return () => {};
      }
    }

    this.stopLiveTracking();

    try {
      this.locationSubscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: options?.timeInterval ?? 1500, // 1.5 seconds high frequency updates
          distanceInterval: options?.distanceInterval ?? 3, // 3 meters
        },
        (loc) => {
          let bearing = loc.coords.heading;

          // If device doesn't provide heading or heading is -1, calculate from previous coordinates
          if ((bearing === null || bearing === undefined || bearing < 0) && this.lastLocation) {
            bearing = this.calculateBearing(
              this.lastLocation.latitude,
              this.lastLocation.longitude,
              loc.coords.latitude,
              loc.coords.longitude
            );
          }

          const speedMps = loc.coords.speed ?? 0;
          const speedKmh = Math.max(0, Math.round(speedMps * 3.6));

          const data: DeviceLocationData = {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            accuracy: loc.coords.accuracy,
            altitude: loc.coords.altitude,
            heading: bearing ?? 0,
            speedKmh: speedKmh,
            timestamp: loc.timestamp,
          };

          this.lastLocation = data;
          onLocationUpdate(data);
        }
      );
    } catch (err) {
      console.warn('Error starting live tracking:', err);
    }

    return () => this.stopLiveTracking();
  }

  /**
   * Stop active GPS telemetry tracking
   */
  stopLiveTracking(): void {
    if (this.locationSubscription) {
      this.locationSubscription.remove();
      this.locationSubscription = null;
    }
  }

  /**
   * Calculate navigation bearing (heading 0-360 degrees) between two GPS points
   */
  calculateBearing(startLat: number, startLng: number, destLat: number, destLng: number): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const toDeg = (rad: number) => (rad * 180) / Math.PI;

    const lat1 = toRad(startLat);
    const lat2 = toRad(destLat);
    const dLng = toRad(destLng - startLng);

    const y = Math.sin(dLng) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);

    let brng = toDeg(Math.atan2(y, x));
    return (brng + 360) % 360;
  }

  /**
   * GPS Road-Snapping (Map Matching / Orthogonal Projection)
   * Snaps noisy raw phone GPS coordinates onto the nearest segment of the road polyline
   * to eliminate building drift and keep the vehicle locked onto the road like Uber.
   */
  snapToRoute(
    currentCoord: { latitude: number; longitude: number },
    routePoints: Array<[number, number]>,
    maxSnapDistanceMeters: number = 60
  ): {
    latitude: number;
    longitude: number;
    heading: number;
    distanceFromRouteMeters: number;
    isSnapped: boolean;
    segmentIndex: number;
  } {
    if (!routePoints || routePoints.length < 2) {
      return {
        latitude: currentCoord.latitude,
        longitude: currentCoord.longitude,
        heading: 0,
        distanceFromRouteMeters: 0,
        isSnapped: false,
        segmentIndex: 0,
      };
    }

    let minDistance = Infinity;
    let bestPoint = { latitude: currentCoord.latitude, longitude: currentCoord.longitude };
    let bestHeading = 0;
    let bestSegmentIndex = 0;

    const pLat = currentCoord.latitude;
    const pLng = currentCoord.longitude;
    const toRad = Math.PI / 180;

    for (let i = 0; i < routePoints.length - 1; i++) {
      const aLat = routePoints[i][0];
      const aLng = routePoints[i][1];
      const bLat = routePoints[i + 1][0];
      const bLng = routePoints[i + 1][1];

      const avgLat = ((aLat + bLat) / 2) * toRad;
      const cosAvgLat = Math.cos(avgLat);

      // Convert coordinates to meters relative to A
      const dx = (bLng - aLng) * cosAvgLat * 111320;
      const dy = (bLat - aLat) * 110540;
      const segLenSq = dx * dx + dy * dy;

      if (segLenSq < 0.1) continue;

      const dpx = (pLng - aLng) * cosAvgLat * 111320;
      const dpy = (pLat - aLat) * 110540;

      // Project point P onto vector AB (t clamped to [0, 1])
      let t = (dpx * dx + dpy * dy) / segLenSq;
      t = Math.max(0, Math.min(1, t));

      const projX = t * dx;
      const projY = t * dy;
      const dist = Math.sqrt((dpx - projX) * (dpx - projX) + (dpy - projY) * (dpy - projY));

      if (dist < minDistance) {
        minDistance = dist;
        bestPoint = {
          latitude: aLat + t * (bLat - aLat),
          longitude: aLng + t * (bLng - aLng),
        };
        bestHeading = this.calculateBearing(aLat, aLng, bLat, bLng);
        bestSegmentIndex = i;
      }
    }

    const isSnapped = minDistance <= maxSnapDistanceMeters;

    return {
      latitude: isSnapped ? bestPoint.latitude : currentCoord.latitude,
      longitude: isSnapped ? bestPoint.longitude : currentCoord.longitude,
      heading: bestHeading,
      distanceFromRouteMeters: Math.round(minDistance),
      isSnapped,
      segmentIndex: bestSegmentIndex,
    };
  }

  /**
   * Generates Uber-style turn-by-turn maneuver instructions from current position along the route
   */
  getManeuverInstruction(
    currentCoord: { latitude: number; longitude: number },
    routePoints: Array<[number, number]>,
    destinationName: string = 'Destination'
  ): {
    type: 'straight' | 'turn-right' | 'turn-left' | 'uturn' | 'arriving';
    icon: string;
    instruction: string;
    distanceMeters: number;
    nextStreetName: string;
  } {
    if (!routePoints || routePoints.length < 2) {
      return {
        type: 'straight',
        icon: '⬆️',
        instruction: 'Follow route to destination',
        distanceMeters: 500,
        nextStreetName: destinationName,
      };
    }

    const snapped = this.snapToRoute(currentCoord, routePoints);
    const segIdx = snapped.segmentIndex;

    // Check if close to destination
    const lastPt = routePoints[routePoints.length - 1];
    const dLat = (lastPt[0] - currentCoord.latitude) * 110540;
    const dLng = (lastPt[1] - currentCoord.longitude) * 111320 * Math.cos(currentCoord.latitude * (Math.PI / 180));
    const distToDropoff = Math.round(Math.sqrt(dLat * dLat + dLng * dLng));

    if (distToDropoff < 120) {
      return {
        type: 'arriving',
        icon: '🏁',
        instruction: `Arriving at ${destinationName}`,
        distanceMeters: distToDropoff,
        nextStreetName: destinationName,
      };
    }

    // Look ahead to next turn
    let nextTurnIdx = segIdx + 1;
    let currentBearing = snapped.heading;
    let turnBearing = currentBearing;
    let turnAngle = 0;

    while (nextTurnIdx < routePoints.length - 1) {
      const p1 = routePoints[nextTurnIdx];
      const p2 = routePoints[nextTurnIdx + 1];
      const b = this.calculateBearing(p1[0], p1[1], p2[0], p2[1]);
      let diff = ((b - currentBearing + 540) % 360) - 180;
      if (Math.abs(diff) > 25) {
        turnBearing = b;
        turnAngle = diff;
        break;
      }
      nextTurnIdx++;
    }

    // Distance to next maneuver
    let distToTurn = 0;
    for (let j = segIdx; j < nextTurnIdx && j < routePoints.length - 1; j++) {
      const a = routePoints[j];
      const b = routePoints[j + 1];
      const sdy = (b[0] - a[0]) * 110540;
      const sdx = (b[1] - a[1]) * 111320 * Math.cos(a[0] * (Math.PI / 180));
      distToTurn += Math.sqrt(sdx * sdx + sdy * sdy);
    }
    distToTurn = Math.round(Math.max(30, distToTurn));

    if (turnAngle > 35) {
      return {
        type: 'turn-right',
        icon: '↱',
        instruction: `In ${distToTurn}m, turn right`,
        distanceMeters: distToTurn,
        nextStreetName: 'Connecting Corridor',
      };
    } else if (turnAngle < -35) {
      return {
        type: 'turn-left',
        icon: '↰',
        instruction: `In ${distToTurn}m, turn left`,
        distanceMeters: distToTurn,
        nextStreetName: 'Main Link Road',
      };
    }

    return {
      type: 'straight',
      icon: '⬆️',
      instruction: `Continue straight for ${distToTurn}m`,
      distanceMeters: distToTurn,
      nextStreetName: 'Primary Corridor',
    };
  }

  /**
   * Reverse geocode device GPS coordinates into a readable address
   */
  async reverseGeocode(
    lat: number,
    lng: number
  ): Promise<{ name: string; address: string; city: string; state: string }> {
    // 1. Try finding closest known metropolitan center within 70km radius
    let nearbyCity = '';
    let nearbyState = '';
    let minDistance = Infinity;
    for (const city of SUPPORTED_INDIAN_CITIES) {
      if (city.id === 'pan_india') continue;
      const d = calculateDistanceKm(lat, lng, city.center.latitude, city.center.longitude);
      if (d < minDistance && d <= 70) {
        minDistance = d;
        nearbyCity = city.name;
        nearbyState = city.state;
      }
    }

    try {
      const olaRes = await api.reverseGeocodeOlaMaps(lat, lng);
      if (olaRes && olaRes.results && olaRes.results.length > 0) {
        const first = olaRes.results[0];
        const detectedCity = first.city || nearbyCity || 'Pune';
        const detectedState = first.state || nearbyState || 'Maharashtra';
        return {
          name: first.name || first.formatted_address?.split(',')[0] || `${detectedCity} Current Location`,
          address: first.formatted_address || 'Current GPS Location',
          city: detectedCity,
          state: detectedState,
        };
      }
    } catch {
      // Fall through to expo reverse geocode
    }

    try {
      const expoRes = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      if (expoRes && expoRes.length > 0) {
        const item = expoRes[0];
        const name = item.name || item.street || `${item.district || ''} ${item.subregion || ''}`.trim() || `${nearbyCity || 'Current'} Location`;
        const address = `${item.streetNumber ? item.streetNumber + ' ' : ''}${item.street || ''}, ${item.subregion || item.city || ''}`.trim();
        const detectedCity = item.city || item.subregion || item.district || nearbyCity || 'Pune';
        const detectedState = item.region || nearbyState || 'Maharashtra';
        return {
          name: name,
          address: address.length > 2 ? address : 'Live GPS Pin',
          city: detectedCity,
          state: detectedState,
        };
      }
    } catch {
      // Fallback
    }

    return {
      name: nearbyCity ? `${nearbyCity} Current Location` : 'Current Location',
      address: `GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      city: nearbyCity || 'Pune',
      state: nearbyState || 'Maharashtra',
    };
  }
}

export const deviceLocationService = new DeviceLocationService();
