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
  userLocation?: MapCoordinate;
  routePoints?: Array<[number, number]>;
  isTracking?: boolean;
  vehicleType?: 'cab' | 'auto' | 'carpool' | 'moto' | 'car' | 'bike';
  height?: number;
  showNearbyDrivers?: boolean;
  isPanIndia?: boolean;
  followDriver?: boolean;
}

export const LiveInteractiveMap: React.FC<LiveInteractiveMapProps> = ({
  pickup,
  dropoff,
  driverLocation,
  userLocation,
  routePoints = [],
  isTracking = false,
  vehicleType = 'cab',
  height = 280,
  showNearbyDrivers = true,
  isPanIndia = false,
  followDriver = false,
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

  // High-performance real-time driver telemetry injection without webview refresh
  useEffect(() => {
    if (driverLocation && webViewRef.current) {
      const lat = driverLocation.latitude;
      const lng = driverLocation.longitude;
      const bearing = driverLocation.bearing || 0;
      const speed = driverLocation.speed || 0;
      const jsCode = `
        if (window.updateDriverPosition) {
          window.updateDriverPosition(${lat}, ${lng}, ${bearing}, ${speed});
        }
        true;
      `;
      webViewRef.current.injectJavaScript(jsCode);
    }
  }, [driverLocation?.latitude, driverLocation?.longitude, driverLocation?.bearing, driverLocation?.speed]);

  // Real-time user device GPS position injection
  useEffect(() => {
    if (userLocation && webViewRef.current) {
      const lat = userLocation.latitude;
      const lng = userLocation.longitude;
      const jsCode = `
        if (window.updateUserPosition) {
          window.updateUserPosition(${lat}, ${lng});
        }
        true;
      `;
      webViewRef.current.injectJavaScript(jsCode);
    }
  }, [userLocation?.latitude, userLocation?.longitude]);

  const mapHtml = useMemo(() => {
    const pickupLat = pickup.latitude;
    const pickupLon = pickup.longitude;
    const dropLat = dropoff ? dropoff.latitude : pickupLat + 0.02;
    const dropLon = dropoff ? dropoff.longitude : pickupLon + 0.02;
    const hasDrop = !!dropoff;
    const hasUser = !!userLocation;
    const initialUserLat = userLocation ? userLocation.latitude : pickupLat;
    const initialUserLon = userLocation ? userLocation.longitude : pickupLon;

    // Simulated nearby commuter vehicles
    const nearbyVehicles = showNearbyDrivers
      ? [
          { lat: pickupLat + 0.0035, lon: pickupLon + 0.0028, icon: '🚗' },
          { lat: pickupLat - 0.0028, lon: pickupLon + 0.0041, icon: '🛺' },
          { lat: pickupLat + 0.0019, lon: pickupLon - 0.0032, icon: '🛵' },
          { lat: pickupLat - 0.0042, lon: pickupLon - 0.0021, icon: '🚙' },
        ]
      : [];

    // Major Pan-India mobility nodes with active commuter network counts
    const panIndiaHubs = [
      { name: 'Delhi NCR', lat: 28.6139, lon: 77.2090, count: '142' },
      { name: 'Mumbai', lat: 19.0760, lon: 72.8777, count: '188' },
      { name: 'Pune', lat: 18.5204, lon: 73.8567, count: '96' },
      { name: 'Bengaluru', lat: 12.9716, lon: 77.5946, count: '210' },
      { name: 'Hyderabad', lat: 17.3850, lon: 78.4867, count: '115' },
      { name: 'Chennai', lat: 13.0827, lon: 80.2707, count: '84' },
      { name: 'Kolkata', lat: 22.5726, lon: 88.3639, count: '72' },
      { name: 'Ahmedabad', lat: 23.0225, lon: 72.5714, count: '65' },
      { name: 'Jaipur', lat: 26.9124, lon: 75.7873, count: '48' },
      { name: 'Chandigarh', lat: 30.7333, lon: 76.7794, count: '39' },
      { name: 'Kochi', lat: 9.9312, lon: 76.2673, count: '44' },
    ];

    const polylineJson = JSON.stringify(routePoints);
    const nearbyJson = JSON.stringify(nearbyVehicles);
    const hubsJson = JSON.stringify(panIndiaHubs);
    const initialDriverLat = driverLocation ? driverLocation.latitude : pickupLat - 0.004;
    const initialDriverLon = driverLocation ? driverLocation.longitude : pickupLon - 0.003;
    const initialSpeed = driverLocation?.speed || 0;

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
          
          /* Custom Marker Pins - White Ship Uber-Style Telemetry */
          .pickup-pin {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 32px;
            height: 32px;
            background: #5426C9;
            border: 3px solid #FFFFFF;
            border-radius: 50%;
            box-shadow: 0 4px 14px rgba(84, 38, 201, 0.45);
            color: white;
            font-size: 14px;
            animation: pulse-ring 2.2s infinite;
          }
          .drop-pin {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 32px;
            height: 32px;
            background: #E85D75;
            border: 3px solid #FFFFFF;
            border-radius: 50%;
            box-shadow: 0 4px 14px rgba(232, 93, 117, 0.45);
            color: white;
            font-size: 14px;
          }
          .leaflet-marker-icon {
            transition: transform 0.65s cubic-bezier(0.25, 0.1, 0.25, 1.0);
          }
          .driver-pin {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 44px;
            height: 44px;
            background: #FFFFFF;
            border: 2.5px solid #5426C9;
            border-radius: 50%;
            box-shadow: 0 6px 18px rgba(84, 38, 201, 0.4);
            font-size: 23px;
            transition: transform 0.6s cubic-bezier(0.25, 0.1, 0.25, 1.0), box-shadow 0.3s ease;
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
          
          /* Uber-style live device GPS blue dot with radar pulse */
          .user-live-pin {
            width: 20px;
            height: 20px;
            background: #007AFF;
            border: 3.5px solid #FFFFFF;
            border-radius: 50%;
            box-shadow: 0 0 0 4px rgba(0, 122, 255, 0.35);
            animation: user-radar 2.2s infinite;
          }
          @keyframes user-radar {
            0% { box-shadow: 0 0 0 0 rgba(0, 122, 255, 0.65); }
            70% { box-shadow: 0 0 0 16px rgba(0, 122, 255, 0); }
            100% { box-shadow: 0 0 0 0 rgba(0, 122, 255, 0); }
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

          .hub-pin {
            display: flex;
            flex-direction: column;
            align-items: center;
            background: rgba(84, 38, 201, 0.92);
            color: #FFFFFF;
            padding: 3px 6px;
            border-radius: 12px;
            border: 2px solid #FFFFFF;
            box-shadow: 0 2px 10px rgba(84, 38, 201, 0.5);
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 10px;
            font-weight: 700;
            white-space: nowrap;
            cursor: pointer;
          }
          .hub-count {
            font-size: 8px;
            color: #E0D3FF;
            font-weight: 600;
          }

          .ola-badge {
            position: absolute;
            top: 10px;
            left: 10px;
            z-index: 100;
            background: rgba(255, 255, 255, 0.95);
            border: 1.5px solid #EAE5F3;
            padding: 4px 10px;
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

          .map-toggle-bar {
            position: absolute;
            top: 10px;
            right: 10px;
            z-index: 100;
            display: flex;
            gap: 6px;
          }

          .map-btn {
            background: rgba(255, 255, 255, 0.96);
            border: 1.5px solid #5426C9;
            color: #5426C9;
            padding: 4px 8px;
            border-radius: 14px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 10px;
            font-weight: 700;
            box-shadow: 0 2px 8px rgba(84, 38, 201, 0.2);
            cursor: pointer;
          }
          .map-btn:active {
            background: #5426C9;
            color: #FFFFFF;
          }

          /* Floating Live Speedometer (Uber-Style) */
          .speedometer-badge {
            position: absolute;
            bottom: 12px;
            right: 12px;
            z-index: 100;
            background: rgba(33, 25, 54, 0.92);
            color: #FFFFFF;
            padding: 4px 9px;
            border-radius: 12px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 11px;
            font-weight: 800;
            border: 1px solid rgba(255, 255, 255, 0.2);
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
            display: flex;
            align-items: center;
            gap: 4px;
          }

          @keyframes pulse-ring {
            0% { box-shadow: 0 0 0 0 rgba(84, 38, 201, 0.6); }
            70% { box-shadow: 0 0 0 14px rgba(84, 38, 201, 0); }
            100% { box-shadow: 0 0 0 0 rgba(84, 38, 201, 0); }
          }
          
          .leaflet-control-attribution, .maplibregl-ctrl-attrib { display: none !important; }
        </style>
      </head>
      <body>
        <div class="ola-badge">⚡ Ola Maps • Live GPS Tracking</div>
        <div class="map-toggle-bar">
          <button class="map-btn" id="btn-recenter" title="Follow Live Telemetry">🎯 Follow</button>
          <button class="map-btn" id="btn-route">📍 Route</button>
          <button class="map-btn" id="btn-pan">🇮🇳 India</button>
        </div>
        <div class="speedometer-badge">
          🏎️ <span id="speed-val">${initialSpeed}</span> km/h
        </div>
        <div id="map"></div>
        <script>
          const OLA_KEY = 'SU7P5QvBqSycIUR9bqt0sJ8QsofxHYcBq43BiRQf';
          const OLA_STYLE = 'https://api.olamaps.io/tiles/vector/v1/styles/default-light-standard/style.json?api_key=' + OLA_KEY;
          const isPanMode = ${isPanIndia};
          let isFollowActive = ${followDriver || isTracking};

          let currentDriverLat = ${initialDriverLat};
          let currentDriverLon = ${initialDriverLon};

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
              center: isPanMode ? [78.9629, 21.7679] : [${pickupLon}, ${pickupLat}],
              zoom: isPanMode ? 4.3 : 14,
              transformRequest: function(url, resourceType) {
                if (url.includes('api.olamaps.io') && !url.includes('api_key=')) {
                  const sep = url.includes('?') ? '&' : '?';
                  return { url: url + sep + 'api_key=' + OLA_KEY };
                }
                return { url: url };
              }
            });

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

            // User Live Device GPS Marker
            let userMarker = null;
            if (${hasUser}) {
              const userEl = document.createElement('div');
              userEl.className = 'user-live-pin';
              userMarker = new maplibregl.Marker({ element: userEl }).setLngLat([${initialUserLon}, ${initialUserLat}]).addTo(map);
            }

            window.updateUserPosition = function(lat, lon) {
              if (!userMarker) {
                const userEl = document.createElement('div');
                userEl.className = 'user-live-pin';
                userMarker = new maplibregl.Marker({ element: userEl }).setLngLat([lon, lat]).addTo(map);
              } else {
                userMarker.setLngLat([lon, lat]);
              }
            };

            // Pan-India Hub Markers
            const hubs = ${hubsJson};
            hubs.forEach(function(h) {
              const el = document.createElement('div');
              el.className = 'hub-pin';
              el.innerHTML = '<span>' + h.name + '</span><span class="hub-count">' + h.count + ' rides</span>';
              el.onclick = function() {
                map.flyTo({ center: [h.lon, h.lat], zoom: 12 });
              };
              new maplibregl.Marker({ element: el }).setLngLat([h.lon, h.lat]).addTo(map);
            });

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

                if (!isPanMode) {
                  const bounds = new maplibregl.LngLatBounds();
                  bounds.extend([${pickupLon}, ${pickupLat}]);
                  bounds.extend([${dropLon}, ${dropLat}]);
                  coordinates.forEach(function(c) { bounds.extend(c); });
                  map.fitBounds(bounds, { padding: 40, maxZoom: 15 });
                }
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

            window.updateDriverPosition = function(lat, lon, bearing, speed) {
              currentDriverLat = lat;
              currentDriverLon = lon;
              if (!driverMarker) {
                driverMarker = new maplibregl.Marker({ element: driverEl }).setLngLat([lon, lat]).addTo(map);
              } else {
                driverMarker.setLngLat([lon, lat]);
              }
              const pinEl = document.getElementById('driver-pin-el');
              if (pinEl && typeof bearing === 'number') {
                pinEl.style.transform = 'rotate(' + bearing + 'deg)';
              }
              if (typeof speed === 'number') {
                const spdEl = document.getElementById('speed-val');
                if (spdEl) spdEl.innerText = Math.round(speed);
              }
              if (isFollowActive) {
                map.easeTo({ center: [lon, lat], duration: 800 });
              }
            };

            // Toggle view buttons
            document.getElementById('btn-pan').onclick = function() {
              isFollowActive = false;
              map.flyTo({ center: [78.9629, 21.7679], zoom: 4.3 });
            };
            document.getElementById('btn-route').onclick = function() {
              isFollowActive = false;
              const bounds = new maplibregl.LngLatBounds();
              bounds.extend([${pickupLon}, ${pickupLat}]);
              if (${hasDrop}) bounds.extend([${dropLon}, ${dropLat}]);
              map.fitBounds(bounds, { padding: 40, maxZoom: 14 });
            };
            document.getElementById('btn-recenter').onclick = function() {
              isFollowActive = true;
              map.flyTo({ center: [currentDriverLon, currentDriverLat], zoom: 16 });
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
            // ── LEAFLET RASTER FALLBACK (Pure OSM Clean Tiles) ──
            const startCenter = isPanMode ? [21.7679, 78.9629] : [${pickupLat}, ${pickupLon}];
            const startZoom = isPanMode ? 4 : 14;
            const map = L.map('map', {
              zoomControl: false,
              attributionControl: false
            }).setView(startCenter, startZoom);

            L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
              maxZoom: 19
            }).addTo(map);

            const pickupIcon = L.divIcon({
              className: 'custom-icon',
              html: '<div class="pickup-pin">📍</div>',
              iconSize: [32, 32],
              iconAnchor: [16, 16]
            });
            L.marker([${pickupLat}, ${pickupLon}], { icon: pickupIcon }).addTo(map);

            if (${hasDrop}) {
              const dropIcon = L.divIcon({
                className: 'custom-icon',
                html: '<div class="drop-pin">🏁</div>',
                iconSize: [32, 32],
                iconAnchor: [16, 16]
              });
              L.marker([${dropLat}, ${dropLon}], { icon: dropIcon }).addTo(map);
            }

            // User Live Device GPS Marker (Leaflet)
            let userMarker = null;
            if (${hasUser}) {
              const userIcon = L.divIcon({
                className: 'custom-icon',
                html: '<div class="user-live-pin"></div>',
                iconSize: [20, 20],
                iconAnchor: [10, 10]
              });
              userMarker = L.marker([${initialUserLat}, ${initialUserLon}], { icon: userIcon }).addTo(map);
            }

            window.updateUserPosition = function(lat, lon) {
              if (!userMarker) {
                const userIcon = L.divIcon({
                  className: 'custom-icon',
                  html: '<div class="user-live-pin"></div>',
                  iconSize: [20, 20],
                  iconAnchor: [10, 10]
                });
                userMarker = L.marker([lat, lon], { icon: userIcon }).addTo(map);
              } else {
                userMarker.setLatLng([lat, lon]);
              }
            };

            // Pan-India Hub Markers
            const hubs = ${hubsJson};
            hubs.forEach(function(h) {
              const hubIcon = L.divIcon({
                className: 'custom-icon',
                html: '<div class="hub-pin"><span>' + h.name + '</span><span class="hub-count">' + h.count + ' rides</span></div>',
                iconSize: [80, 32],
                iconAnchor: [40, 16]
              });
              const m = L.marker([h.lat, h.lon], { icon: hubIcon }).addTo(map);
              m.on('click', function() {
                map.setView([h.lat, h.lon], 12);
              });
            });

            const rawRoute = ${polylineJson};
            if (rawRoute && rawRoute.length > 0) {
              L.polyline(rawRoute, {
                color: '#5426C9',
                weight: 5,
                opacity: 0.95,
                lineCap: 'round',
                lineJoin: 'round'
              }).addTo(map);

              if (!isPanMode) {
                const bounds = L.latLngBounds([ [${pickupLat}, ${pickupLon}], [${dropLat}, ${dropLon}], ...rawRoute ]);
                map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
              }
            }

            // Toggle view buttons
            document.getElementById('btn-pan').onclick = function() {
              isFollowActive = false;
              map.setView([21.7679, 78.9629], 4);
            };
            document.getElementById('btn-route').onclick = function() {
              isFollowActive = false;
              const bounds = L.latLngBounds([ [${pickupLat}, ${pickupLon}], [${dropLat}, ${dropLon}] ]);
              map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
            };
            document.getElementById('btn-recenter').onclick = function() {
              isFollowActive = true;
              map.setView([currentDriverLat, currentDriverLon], 16);
            };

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
                iconSize: [44, 44],
                iconAnchor: [22, 22]
              });
              driverMarker = L.marker([${initialDriverLat}, ${initialDriverLon}], { icon: driverIcon }).addTo(map);
            }

            window.updateDriverPosition = function(lat, lon, bearing, speed) {
              currentDriverLat = lat;
              currentDriverLon = lon;
              if (!driverMarker) {
                const driverIcon = L.divIcon({
                  className: 'custom-icon',
                  html: '<div id="driver-pin-el" class="driver-pin">${vehicleEmoji}</div>',
                  iconSize: [44, 44],
                  iconAnchor: [22, 22]
                });
                driverMarker = L.marker([lat, lon], { icon: driverIcon }).addTo(map);
              } else {
                driverMarker.setLatLng([lat, lon]);
              }
              const pinEl = document.getElementById('driver-pin-el');
              if (pinEl && typeof bearing === 'number') {
                pinEl.style.transform = 'rotate(' + bearing + 'deg)';
              }
              if (typeof speed === 'number') {
                const spdEl = document.getElementById('speed-val');
                if (spdEl) spdEl.innerText = Math.round(speed);
              }
              if (isFollowActive) {
                map.panTo([lat, lon], { animate: true, duration: 0.8 });
              }
            };
          }
        </script>
      </body>
      </html>
    `;
  }, [pickup, dropoff, driverLocation, userLocation, vehicleType, showNearbyDrivers, vehicleEmoji, isPanIndia, followDriver]);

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
