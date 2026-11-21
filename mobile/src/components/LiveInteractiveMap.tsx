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
        <link href="https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.css" rel="stylesheet" />
        <script src="https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.js"></script>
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

          .ola-badge {
            position: absolute;
            top: 10px;
            left: 10px;
            z-index: 100;
            background: rgba(255, 255, 255, 0.95);
            border: 1.5px solid #EAE5F3;
            padding: 4px 8px;
            border-radius: 12px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 10px;
            font-weight: 700;
            color: #5426C9;
            box-shadow: 0 2px 6px rgba(84, 38, 201, 0.15);
            display: flex;
            align-items: center;
            gap: 4px;
            pointer-events: none;
          }

          @keyframes pulse-ring {
            0% { box-shadow: 0 0 0 0 rgba(84, 38, 201, 0.6); }
            70% { box-shadow: 0 0 0 14px rgba(84, 38, 201, 0); }
            100% { box-shadow: 0 0 0 0 rgba(84, 38, 201, 0); }
          }
          
          .leaflet-control-attribution, .maplibregl-ctrl-attrib { display: none !important; }
          .leaflet-bar a, .maplibregl-ctrl-group button {
            background-color: #FFFFFF !important;
            color: #5426C9 !important;
            border-bottom: 1px solid #EAE5F3 !important;
          }
        </style>
      </head>
      <body>
        <div class="ola-badge">⚡ Ola Maps</div>
        <div id="map"></div>
        <script>
          const OLA_KEY = 'SU7P5QvBqSycIUR9bqt0sJ8QsofxHYcBq43BiRQf';
          const OLA_STYLE = 'https://api.olamaps.io/tiles/vector/v1/styles/default-light-standard/style.json?api_key=' + OLA_KEY;

          let useMapLibre = false;
          try {
            if (window.maplibregl && maplibregl.supported && maplibregl.supported()) {
              useMapLibre = true;
            }
          } catch (e) {
            useMapLibre = false;
          }

          if (useMapLibre) {
            // ── OLA MAPS VECTOR MAP (MapLibre GL) ──
            const map = new maplibregl.Map({
              container: 'map',
              attributionControl: false,
              style: OLA_STYLE,
              center: [${pickupLon}, ${pickupLat}],
              zoom: 14,
              transformRequest: function(url, resourceType) {
                if (url.includes('api.olamaps.io') && !url.includes('api_key=')) {
                  const sep = url.includes('?') ? '&' : '?';
                  return { url: url + sep + 'api_key=' + OLA_KEY };
                }
                return { url: url };
              }
            });

            map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

            // Pickup Marker
            const pickupEl = document.createElement('div');
            pickupEl.className = 'pickup-pin';
            pickupEl.innerHTML = '📍';
            new maplibregl.Marker({ element: pickupEl }).setLngLat([${pickupLon}, ${pickupLat}]).addTo(map);

            // Dropoff Marker
            if (${hasDrop}) {
              const dropEl = document.createElement('div');
              dropEl.className = 'drop-pin';
              dropEl.innerHTML = '🏁';
              new maplibregl.Marker({ element: dropEl }).setLngLat([${dropLon}, ${dropLat}]).addTo(map);
            }

            // Route Polyline
            map.on('load', function() {
              const rawRoute = ${polylineJson};
              if (rawRoute && rawRoute.length > 0) {
                const coordinates = rawRoute.map(function(pt) { return [pt[1], pt[0]]; });
                map.addSource('route', {
                  type: 'geojson',
                  data: {
                    type: 'Feature',
                    properties: {},
                    geometry: {
                      type: 'LineString',
                      coordinates: coordinates
                    }
                  }
                });
                map.addLayer({
                  id: 'route-line',
                  type: 'line',
                  source: 'route',
                  layout: {
                    'line-join': 'round',
                    'line-cap': 'round'
                  },
                  paint: {
                    'line-color': '#5426C9',
                    'line-width': 5,
                    'line-opacity': 0.95
                  }
                });

                const bounds = new maplibregl.LngLatBounds();
                bounds.extend([${pickupLon}, ${pickupLat}]);
                bounds.extend([${dropLon}, ${dropLat}]);
                coordinates.forEach(function(c) { bounds.extend(c); });
                map.fitBounds(bounds, { padding: 40 });
              } else if (${hasDrop}) {
                const bounds = new maplibregl.LngLatBounds();
                bounds.extend([${pickupLon}, ${pickupLat}]);
                bounds.extend([${dropLon}, ${dropLat}]);
                map.fitBounds(bounds, { padding: 40 });
              }
            });

            // Nearby Vehicles
            const nearby = ${nearbyJson};
            const nearbyMarkers = [];
            nearby.forEach(function(veh) {
              const el = document.createElement('div');
              el.className = 'nearby-pin';
              el.innerText = veh.icon;
              const m = new maplibregl.Marker({ element: el }).setLngLat([veh.lon, veh.lat]).addTo(map);
              nearbyMarkers.push(m);
            });

            // Driver Vehicle Marker
            let driverMarker = null;
            const driverEl = document.createElement('div');
            driverEl.id = 'driver-pin-el';
            driverEl.className = 'driver-pin';
            driverEl.innerText = '${vehicleEmoji}';

            if (${isTracking} || ${!!driverLocation}) {
              driverMarker = new maplibregl.Marker({ element: driverEl })
                .setLngLat([${initialDriverLon}, ${initialDriverLat}])
                .addTo(map);
            }

            window.updateDriverPosition = function(lat, lon, bearing) {
              if (!driverMarker) {
                driverMarker = new maplibregl.Marker({ element: driverEl }).setLngLat([lon, lat]).addTo(map);
              } else {
                driverMarker.setLngLat([lon, lat]);
              }
              const pinEl = document.getElementById('driver-pin-el');
              if (pinEl && typeof bearing === 'number') {
                pinEl.style.transform = 'rotate(' + bearing + 'deg)';
              }
            };

            setInterval(function() {
              nearbyMarkers.forEach(function(m) {
                const pos = m.getLngLat();
                const deltaLat = (Math.random() - 0.5) * 0.0003;
                const deltaLon = (Math.random() - 0.5) * 0.0003;
                m.setLngLat([pos.lng + deltaLon, pos.lat + deltaLat]);
              });
            }, 3000);

          } else {
            // ── LEAFLET RASTER FALLBACK ──
            const map = L.map('map', {
              zoomControl: false,
              attributionControl: false
            }).setView([${pickupLat}, ${pickupLon}], 14);

            L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
              maxZoom: 19,
              subdomains: ['a', 'b', 'c']
            }).addTo(map);

            L.control.zoom({ position: 'topright' }).addTo(map);

            const pickupIcon = L.divIcon({
              className: 'custom-icon',
              html: '<div class="pickup-pin">📍</div>',
              iconSize: [34, 34],
              iconAnchor: [17, 17]
            });
            L.marker([${pickupLat}, ${pickupLon}], { icon: pickupIcon }).addTo(map);

            if (${hasDrop}) {
              const dropIcon = L.divIcon({
                className: 'custom-icon',
                html: '<div class="drop-pin">🏁</div>',
                iconSize: [34, 34],
                iconAnchor: [17, 17]
              });
              L.marker([${dropLat}, ${dropLon}], { icon: dropIcon }).addTo(map);
            }

            const rawRoute = ${polylineJson};
            if (rawRoute && rawRoute.length > 0) {
              L.polyline(rawRoute, {
                color: '#5426C9',
                weight: 5,
                opacity: 0.95,
                lineCap: 'round',
                lineJoin: 'round'
              }).addTo(map);

              const bounds = L.latLngBounds([ [${pickupLat}, ${pickupLon}], [${dropLat}, ${dropLon}], ...rawRoute ]);
              map.fitBounds(bounds, { padding: [40, 40] });
            }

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
          }
        </script>
      </body>
      </html>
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
