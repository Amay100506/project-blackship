import React, { useMemo, useRef, useEffect } from 'react';
import { StyleSheet, View, Text, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';

export interface MapCoordinate {
  latitude: number;
  longitude: number;
  label?: string;
  bearing?: number;
  speed?: number;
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

  // High-performance real-time telemetry injection without webview refresh
  useEffect(() => {
    if (driverLocation && webViewRef.current) {
      const lat = driverLocation.latitude;
      const lng = driverLocation.longitude;
      const bearing = driverLocation.bearing || 0;
      const jsCode = `
        if (window.updateDriverPosition) {
          window.updateDriverPosition(${lat}, ${lng}, ${bearing});
        }
        true;
      `;
      webViewRef.current.injectJavaScript(jsCode);
    }
  }, [driverLocation?.latitude, driverLocation?.longitude, driverLocation?.bearing]);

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
    const initialDriverLat = driverLocation ? driverLocation.latitude : pickupLat - 0.004;
    const initialDriverLon = driverLocation ? driverLocation.longitude : pickupLon - 0.003;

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
            width: 42px;
            height: 42px;
            background: #FFFFFF;
            border: 2.5px solid #5426C9;
            border-radius: 50%;
            box-shadow: 0 6px 18px rgba(84, 38, 201, 0.4);
            font-size: 22px;
            transition: transform 0.4s ease-out, box-shadow 0.3s ease;
          }
          .driver-pin:after {
            content: '';
            position: absolute;
            top: -4px;
            left: 50%;
            transform: translateX(-50%);
            width: 0;
            height: 0;
            border-left: 5px solid transparent;
            border-right: 5px solid transparent;
            border-bottom: 6px solid #5426C9;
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
            transition: all 0.5s ease-out;
          }

          @keyframes pulse-ring {
            0% { box-shadow: 0 0 0 0 rgba(84, 38, 201, 0.6); }
            70% { box-shadow: 0 0 0 14px rgba(84, 38, 201, 0); }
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
          const nearbyMarkers = [];
          nearby.forEach(veh => {
            const nearIcon = L.divIcon({
              className: 'custom-icon',
              html: '<div class="nearby-pin">' + veh.icon + '</div>',
              iconSize: [28, 28],
              iconAnchor: [14, 14]
            });
            const m = L.marker([veh.lat, veh.lon], { icon: nearIcon }).addTo(map);
            nearbyMarkers.push(m);
          });

          // Driver Vehicle Marker (Live tracking mode)
          let driverMarker = null;
          if (${isTracking} || ${!!driverLocation}) {
            const driverIcon = L.divIcon({
              className: 'custom-icon',
              html: '<div id="driver-pin-el" class="driver-pin">${vehicleEmoji}</div>',
              iconSize: [42, 42],
              iconAnchor: [21, 21]
            });
            driverMarker = L.marker([${initialDriverLat}, ${initialDriverLon}], { icon: driverIcon }).addTo(map);
          }

          // Real-time telemetry receiver
          window.updateDriverPosition = function(lat, lon, bearing) {
            if (!driverMarker) {
              const driverIcon = L.divIcon({
                className: 'custom-icon',
                html: '<div id="driver-pin-el" class="driver-pin">${vehicleEmoji}</div>',
                iconSize: [42, 42],
                iconAnchor: [21, 21]
              });
              driverMarker = L.marker([lat, lon], { icon: driverIcon }).addTo(map);
            } else {
              driverMarker.setLatLng([lat, lon]);
            }

            const pinEl = document.getElementById('driver-pin-el');
            if (pinEl && typeof bearing === 'number') {
              pinEl.style.transform = 'rotate(' + bearing + 'deg)';
            }
          };

          // Subtle real-time jitter for nearby vehicles to simulate active traffic
          setInterval(() => {
            nearbyMarkers.forEach(m => {
              const pos = m.getLatLng();
              const deltaLat = (Math.random() - 0.5) * 0.0003;
              const deltaLon = (Math.random() - 0.5) * 0.0003;
              m.setLatLng([pos.lat + deltaLat, pos.lng + deltaLon]);
            });
          }, 3000);
        </script>
      </body>
      </html>
    `;
  }, [pickup, dropoff, vehicleType, showNearbyDrivers, vehicleEmoji]);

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
            <Text style={styles.loadingText}>Connecting Real-Time Telemetry...</Text>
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
