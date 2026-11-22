import * as Location from 'expo-location';
import { api } from './api';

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
   * Reverse geocode device GPS coordinates into a readable address
   */
  async reverseGeocode(
    lat: number,
    lng: number
  ): Promise<{ name: string; address: string; city: string; state: string }> {
    try {
      const olaRes = await api.reverseGeocodeOlaMaps(lat, lng);
      if (olaRes && olaRes.results && olaRes.results.length > 0) {
        const first = olaRes.results[0];
        return {
          name: first.name || first.formatted_address?.split(',')[0] || 'Current Location',
          address: first.formatted_address || 'Current GPS Location',
          city: first.city || 'Pan-India',
          state: first.state || 'India',
        };
      }
    } catch {
      // Fall through to expo reverse geocode
    }

    try {
      const expoRes = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      if (expoRes && expoRes.length > 0) {
        const item = expoRes[0];
        const name = item.name || item.street || `${item.district || ''} ${item.subregion || ''}`.trim() || 'Current Location';
        const address = `${item.streetNumber ? item.streetNumber + ' ' : ''}${item.street || ''}, ${item.subregion || item.city || ''}`.trim();
        return {
          name: name,
          address: address.length > 2 ? address : 'Live GPS Pin',
          city: item.city || item.subregion || 'India',
          state: item.region || 'India',
        };
      }
    } catch {
      // Fallback
    }

    return {
      name: 'Current Location',
      address: `GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      city: 'India',
      state: 'India',
    };
  }
}

export const deviceLocationService = new DeviceLocationService();
