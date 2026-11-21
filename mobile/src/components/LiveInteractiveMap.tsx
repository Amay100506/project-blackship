import React, { useMemo, useRef, useEffect } from 'react';
import { StyleSheet, View, Text, ActivityIndicator, Platform } from 'react-native';
import { WebView } from 'react-native-webview';

export interface MapCoordinate {
  latitude: number;
  longitude: number;
  label?: string;
}

export interface LiveInteractiveMapProps {
  pickup: MapCoordinate;
  dropoff?: MapCoordinate;
  driverLocation?: MapCoordinate;
  routePoints?: Array<[number, number]>;
  isTracking?: boolean;
  vehicleType?: 'cab' | 'auto' | 'carpool' | 'moto';
  height?: number;
  showNearbyDrivers?: boolean;
}

export const LiveInteractiveMap: React.FC<LiveInteractiveMapProps> = ({
  pickup,
  dropoff,
  driverLocation,
  routePoints = [],
  isTracking = false,
  vehicleType = 'cab',
  height = 280,
  showNearbyDrivers = true,
}) => {
  const webViewRef = useRef<WebView>(null);

  const vehicleEmoji = useMemo(() => {
    switch (vehicleType) {
      case 'auto':
        return '🛺';
      case 'moto':
        return '🛵';
      case 'carpool':
        return '🚙';
      default:
        return '🚗';
    }
  }, [vehicleType]);

  const mapHtml = useMemo(() => {
    const pickupLat = pickup.latitude;
    const pickupLon = pickup.longitude;
    const dropLat = dropoff ? dropoff.latitude : pickupLat + 0.02;
    const dropLon = dropoff ? dropoff.longitude : pickupLon + 0.02;
    const hasDrop = !!dropoff;

    // Nearby simulated commuter vehicles around pickup
    const nearbyVehicles = showNearbyDrivers
      ? [
          { lat: pickupLat + 0.0035, lon: pickupLon + 0.0028, icon: '🚗' },
          { lat: pickupLat - 0.0028, lon: pickupLon + 0.0041, icon: '🛺' },
          { lat: pickupLat + 0.0019, lon: pickupLon - 0.0032, icon: '🛵' },
          { lat: pickupLat - 0.0042, lon: pickupLon - 0.0021, icon: '🚙' },
        ]
      : [];

    const polylineJson = JSON.stringify(routePoints);
    const nearbyJson = JSON.stringify(nearbyVehicles);

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          html, body, #map { width: 100%; height: 100%; background: #0f141c; }
          
          /* Custom Marker Pins */
          .pickup-pin {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 32px;
            height: 32px;
            background: #10B981;
            border: 3px solid #ffffff;
            border-radius: 50%;
            box-shadow: 0 4px 12px rgba(16, 185, 129, 0.6);
            color: white;
            font-size: 14px;
            animation: pulse-ring 2s infinite;
          }
          .drop-pin {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 32px;
            height: 32px;
            background: #EF4444;
            border: 3px solid #ffffff;
            border-radius: 50%;
            box-shadow: 0 4px 12px rgba(239, 68, 68, 0.6);
            color: white;
            font-size: 14px;
          }
          .driver-pin {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 36px;
            height: 36px;
            background: #1E293B;
            border: 2px solid #00E5FF;
            border-radius: 50%;
            box-shadow: 0 4px 14px rgba(0, 229, 255, 0.5);
            font-size: 18px;
            transition: all 0.5s ease-in-out;
          }
          .nearby-pin {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 26px;
            height: 26px;
            background: rgba(30, 41, 59, 0.85);
            border: 1px solid rgba(255, 255, 255, 0.2);
            border-radius: 50%;
            font-size: 13px;
            opacity: 0.85;
          }

          @keyframes pulse-ring {
            0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
            70% { box-shadow: 0 0 0 10px rgba(16, 185, 129, 0); }
            100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
          }
          
          /* Custom Leaflet Dark Attribution & Controls */
          .leaflet-control-attribution { display: none !important; }
          .leaflet-bar a {
            background-color: #1E293B !important;
            color: #FFFFFF !important;
            border-bottom: 1px solid #334155 !important;
          }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          const map = L.map('map', {
            zoomControl: false,
            attributionControl: false
          }).setView([${pickupLat}, ${pickupLon}], 14);

          // Sleek Uber-style CartoDB Dark Matter basemap
          L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
            maxZoom: 19,
            subdomains: 'abcd'
          }).addTo(map);

          // Add Zoom control at top right
          L.control.zoom({ position: 'topright' }).addTo(map);

          // Custom Pickup Pin
          const pickupIcon = L.divIcon({
            className: 'custom-icon',
            html: '<div class="pickup-pin">📍</div>',
            iconSize: [32, 32],
            iconAnchor: [16, 16]
          });
          const pickupMarker = L.marker([${pickupLat}, ${pickupLon}], { icon: pickupIcon }).addTo(map);

          // Custom Dropoff Pin
          let dropMarker = null;
          if (${hasDrop}) {
            const dropIcon = L.divIcon({
              className: 'custom-icon',
              html: '<div class="drop-pin">🏁</div>',
              iconSize: [32, 32],
              iconAnchor: [16, 16]
            });
            dropMarker = L.marker([${dropLat}, ${dropLon}], { icon: dropIcon }).addTo(map);
          }

          // Draw Route Polyline
          const rawRoute = ${polylineJson};
          let polyline = null;
          if (rawRoute && rawRoute.length > 0) {
            polyline = L.polyline(rawRoute, {
              color: '#00E5FF',
              weight: 5,
              opacity: 0.9,
              lineCap: 'round',
              lineJoin: 'round'
            }).addTo(map);

            // Fit map to show full route
            const bounds = L.latLngBounds([ [${pickupLat}, ${pickupLon}], [${dropLat}, ${dropLon}], ...rawRoute ]);
            map.fitBounds(bounds, { padding: [40, 40] });
          } else if (${hasDrop}) {
            const bounds = L.latLngBounds([ [${pickupLat}, ${pickupLon}], [${dropLat}, ${dropLon}] ]);
            map.fitBounds(bounds, { padding: [40, 40] });
          }

          // Nearby Vehicles
          const nearby = ${nearbyJson};
          nearby.forEach(veh => {
            const nearIcon = L.divIcon({
              className: 'custom-icon',
              html: '<div class="nearby-pin">' + veh.icon + '</div>',
              iconSize: [26, 26],
              iconAnchor: [13, 13]
            });
            L.marker([veh.lat, veh.lon], { icon: nearIcon }).addTo(map);
          });

          // Driver Vehicle Marker (Live tracking mode)
          let driverMarker = null;
          if (${isTracking} || ${!!driverLocation}) {
            const driverLat = ${driverLocation ? driverLocation.latitude : pickupLat - 0.005};
            const driverLon = ${driverLocation ? driverLocation.longitude : pickupLon - 0.005};
            const driverIcon = L.divIcon({
              className: 'custom-icon',
              html: '<div class="driver-pin">${vehicleEmoji}</div>',
              iconSize: [36, 36],
              iconAnchor: [18, 18]
            });
            driverMarker = L.marker([driverLat, driverLon], { icon: driverIcon }).addTo(map);
          }

          // Expose helper to update driver position smoothly
          window.updateDriverPosition = function(lat, lon) {
            if (driverMarker) {
              driverMarker.setLatLng([lat, lon]);
            }
          };
        </script>
      </body>
      </html>
    `;
  }, [pickup, dropoff, driverLocation, routePoints, isTracking, vehicleType, showNearbyDrivers, vehicleEmoji]);

  const RNWebView = WebView as any;

  return (
    <View style={[styles.container, { height }]}>
      <RNWebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: mapHtml }}
        style={styles.webView}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        scalesPageToFit={true}
        renderLoading={() => (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#00E5FF" />
            <Text style={styles.loadingText}>Loading Pan-India Live Map...</Text>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
  },
  webView: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
});
