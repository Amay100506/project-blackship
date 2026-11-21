import React, { useMemo, useRef } from 'react';
import { StyleSheet, View, Text, ActivityIndicator } from 'react-native';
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
  vehicleType?: 'cab' | 'auto' | 'carpool' | 'moto' | 'car' | 'bike';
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
      case 'bike':
        return '🛵';
      case 'carpool':
      case 'car':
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
          html, body, #map { width: 100%; height: 100%; background: #F5F1FF; }
          
          /* Custom Marker Pins - My White Ship Purple & Clean System */
          .pickup-pin {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 34px;
            height: 34px;
            background: #5426C9;
            border: 3px solid #FFFFFF;
            border-radius: 50%;
            box-shadow: 0 4px 14px rgba(84, 38, 201, 0.45);
            color: white;
            font-size: 15px;
            animation: pulse-ring 2.2s infinite;
          }
          .drop-pin {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 34px;
            height: 34px;
            background: #E85D75;
            border: 3px solid #FFFFFF;
            border-radius: 50%;
            box-shadow: 0 4px 14px rgba(232, 93, 117, 0.45);
            color: white;
            font-size: 15px;
          }
          .driver-pin {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 38px;
            height: 38px;
            background: #FFFFFF;
            border: 2.5px solid #5426C9;
            border-radius: 50%;
            box-shadow: 0 4px 16px rgba(84, 38, 201, 0.35);
            font-size: 20px;
            transition: all 0.5s ease-in-out;
          }
          .nearby-pin {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 28px;
            height: 28px;
            background: #FFFFFF;
            border: 1.5px solid #8255F5;
            border-radius: 50%;
            box-shadow: 0 2px 8px rgba(130, 85, 245, 0.25);
            font-size: 14px;
          }

          @keyframes pulse-ring {
            0% { box-shadow: 0 0 0 0 rgba(84, 38, 201, 0.6); }
            70% { box-shadow: 0 0 0 12px rgba(84, 38, 201, 0); }
            100% { box-shadow: 0 0 0 0 rgba(84, 38, 201, 0); }
          }
          
          .leaflet-control-attribution { display: none !important; }
          .leaflet-bar a {
            background-color: #FFFFFF !important;
            color: #5426C9 !important;
            border-bottom: 1px solid #EAE5F3 !important;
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

          // Clean, modern light CartoDB Voyager basemap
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
            iconSize: [34, 34],
            iconAnchor: [17, 17]
          });
          const pickupMarker = L.marker([${pickupLat}, ${pickupLon}], { icon: pickupIcon }).addTo(map);

          // Custom Dropoff Pin
          let dropMarker = null;
          if (${hasDrop}) {
            const dropIcon = L.divIcon({
              className: 'custom-icon',
              html: '<div class="drop-pin">🏁</div>',
              iconSize: [34, 34],
              iconAnchor: [17, 17]
            });
            dropMarker = L.marker([${dropLat}, ${dropLon}], { icon: dropIcon }).addTo(map);
          }

          // Draw Route Polyline
          const rawRoute = ${polylineJson};
          let polyline = null;
          if (rawRoute && rawRoute.length > 0) {
            polyline = L.polyline(rawRoute, {
              color: '#5426C9',
              weight: 5,
              opacity: 0.95,
              lineCap: 'round',
              lineJoin: 'round'
            }).addTo(map);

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
              iconSize: [28, 28],
              iconAnchor: [14, 14]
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
              iconSize: [38, 38],
              iconAnchor: [19, 19]
            });
            driverMarker = L.marker([driverLat, driverLon], { icon: driverIcon }).addTo(map);
          }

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
            <ActivityIndicator size="small" color="#5426C9" />
            <Text style={styles.loadingText}>Loading Interactive Route Map...</Text>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#F5F1FF',
    borderWidth: 1.5,
    borderColor: '#EAE5F3',
  },
  webView: {
    flex: 1,
    backgroundColor: '#F5F1FF',
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#F5F1FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 12,
    color: '#77718A',
    fontWeight: '600',
  },
});
