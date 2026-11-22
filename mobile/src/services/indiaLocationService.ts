import { api } from './api';

// Pan-India Location Intelligence and Routing Matrix for Black Ship Mobility

export interface LocationItem {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  category: 'office' | 'transit' | 'residential' | 'airport' | 'popular';
  latitude: number;
  longitude: number;
}

export interface CityOption {
  id: string;
  name: string;
  state: string;
  tagline: string;
  center: { latitude: number; longitude: number };
}

export const SUPPORTED_INDIAN_CITIES: CityOption[] = [
  {
    id: 'pan_india',
    name: 'Pan-India',
    state: 'All India',
    tagline: '🇮🇳 Nationwide Mobility • Inter-City & Intra-City Corridors',
    center: { latitude: 21.7679, longitude: 78.8718 },
  },
  { id: 'pune', name: 'Pune', state: 'Maharashtra', tagline: 'Hinjewadi • Kharadi • Baner • Kothrud', center: { latitude: 18.5204, longitude: 73.8567 } },
  { id: 'mumbai', name: 'Mumbai', state: 'Maharashtra', tagline: 'BKC • Andheri • Lower Parel • Powai • Navi Mumbai', center: { latitude: 19.0760, longitude: 72.8777 } },
  { id: 'bengaluru', name: 'Bengaluru', state: 'Karnataka', tagline: 'Koramangala • Whitefield • Indiranagar • HSR', center: { latitude: 12.9716, longitude: 77.5946 } },
  { id: 'delhi_ncr', name: 'Delhi NCR', state: 'Delhi/NCR', tagline: 'Gurgaon Cyber Hub • Noida • CP • Aerocity', center: { latitude: 28.6139, longitude: 77.2090 } },
  { id: 'hyderabad', name: 'Hyderabad', state: 'Telangana', tagline: 'Hitec City • Gachibowli • Madhapur • Financial Dist', center: { latitude: 17.3850, longitude: 78.4867 } },
  { id: 'chennai', name: 'Chennai', state: 'Tamil Nadu', tagline: 'OMR • Guindy • Velachery • T. Nagar', center: { latitude: 13.0827, longitude: 80.2707 } },
  { id: 'kolkata', name: 'Kolkata', state: 'West Bengal', tagline: 'Salt Lake Sector V • New Town • Park Street', center: { latitude: 22.5726, longitude: 88.3639 } },
  { id: 'ahmedabad', name: 'Ahmedabad', state: 'Gujarat', tagline: 'SG Highway • GIFT City • Prahlad Nagar', center: { latitude: 23.0225, longitude: 72.5714 } },
  { id: 'jaipur', name: 'Jaipur', state: 'Rajasthan', tagline: 'Malviya Nagar • C-Scheme • Mansarovar', center: { latitude: 26.9124, longitude: 75.7873 } },
  { id: 'chandigarh', name: 'Chandigarh', state: 'Punjab/Haryana', tagline: 'IT Park • Sector 17 • Mohali Ph 8', center: { latitude: 30.7333, longitude: 76.7794 } },
  { id: 'kochi', name: 'Kochi', state: 'Kerala', tagline: 'Infopark Kakkanad • Edappally • Marine Drive', center: { latitude: 9.9312, longitude: 76.2673 } },
  { id: 'lucknow', name: 'Lucknow', state: 'Uttar Pradesh', tagline: 'Gomti Nagar • Hazratganj • Alambagh', center: { latitude: 26.8467, longitude: 80.9462 } },
  { id: 'indore', name: 'Indore', state: 'Madhya Pradesh', tagline: 'Vijay Nagar • Palasia • Super Corridor', center: { latitude: 22.7196, longitude: 75.8577 } },
  { id: 'goa', name: 'Goa', state: 'Goa', tagline: 'Panaji • Candolim • Margao • Dabolim', center: { latitude: 15.2993, longitude: 74.1240 } },
];

export const PAN_INDIA_LOCATIONS: LocationItem[] = [
  // ── PAN-INDIA MAJOR AIRPORTS ──
  { id: 'air-del', name: 'Indira Gandhi International Airport (DEL) T3', address: 'Terminal 3, Palam, New Delhi', city: 'Delhi NCR', state: 'Delhi', category: 'airport', latitude: 28.5562, longitude: 77.1000 },
  { id: 'air-bom', name: 'Chhatrapati Shivaji Maharaj Airport (BOM) T2', address: 'Sahar Road, Andheri East, Mumbai', city: 'Mumbai', state: 'Maharashtra', category: 'airport', latitude: 19.0902, longitude: 72.8628 },
  { id: 'air-blr', name: 'Kempegowda International Airport (BLR) T1 & T2', address: 'KIAL Road, Devanahalli, Bengaluru', city: 'Bengaluru', state: 'Karnataka', category: 'airport', latitude: 13.1986, longitude: 77.7066 },
  { id: 'air-pnq', name: 'Pune International Airport (PNQ) New Terminal', address: 'New Airport Rd, Lohegaon, Pune', city: 'Pune', state: 'Maharashtra', category: 'airport', latitude: 18.5822, longitude: 73.9197 },
  { id: 'air-hyd', name: 'Rajiv Gandhi International Airport (HYD)', address: 'Shamshabad, Hyderabad', city: 'Hyderabad', state: 'Telangana', category: 'airport', latitude: 17.2403, longitude: 78.4294 },
  { id: 'air-maa', name: 'Chennai International Airport (MAA)', address: 'GST Road, Meenambakkam, Chennai', city: 'Chennai', state: 'Tamil Nadu', category: 'airport', latitude: 12.9941, longitude: 80.1709 },
  { id: 'air-ccu', name: 'Netaji Subhash Chandra Bose Airport (CCU)', address: 'Dum Dum, Kolkata', city: 'Kolkata', state: 'West Bengal', category: 'airport', latitude: 22.6547, longitude: 88.4467 },
  { id: 'air-amd', name: 'Sardar Vallabhbhai Patel Airport (AMD)', address: 'Hansol, Ahmedabad', city: 'Ahmedabad', state: 'Gujarat', category: 'airport', latitude: 23.0734, longitude: 72.6347 },
  { id: 'air-goa', name: 'Manohar International Airport (GOX) Mopa', address: 'Mopa, North Goa', city: 'Goa', state: 'Goa', category: 'airport', latitude: 15.7667, longitude: 73.8667 },

  // ── PAN-INDIA MAJOR RAILWAY & TRANSIT HUBS ──
  { id: 'trn-ndls', name: 'New Delhi Railway Station (NDLS)', address: 'Bhavbhuti Marg, Paharganj, New Delhi', city: 'Delhi NCR', state: 'Delhi', category: 'transit', latitude: 28.6430, longitude: 77.2194 },
  { id: 'trn-csmt', name: 'Chhatrapati Shivaji Maharaj Terminus (CSMT)', address: 'Fort, Mumbai', city: 'Mumbai', state: 'Maharashtra', category: 'transit', latitude: 18.9401, longitude: 72.8354 },
  { id: 'trn-pnq', name: 'Pune Junction Railway Station', address: 'Agarkar Nagar, Pune', city: 'Pune', state: 'Maharashtra', category: 'transit', latitude: 18.5289, longitude: 73.8744 },
  { id: 'trn-ksr', name: 'KSR Bengaluru City Railway Station', address: 'Majestic, Bengaluru', city: 'Bengaluru', state: 'Karnataka', category: 'transit', latitude: 12.9781, longitude: 77.5694 },
  { id: 'trn-sec', name: 'Secunderabad Junction Railway Station', address: 'Station Road, Secunderabad', city: 'Hyderabad', state: 'Telangana', category: 'transit', latitude: 17.4339, longitude: 78.5044 },
  { id: 'trn-mas', name: 'Puratchi Thalaivar Dr. MGR Central (MAS)', address: 'Kannappar Thidal, Periyamet, Chennai', city: 'Chennai', state: 'Tamil Nadu', category: 'transit', latitude: 13.0822, longitude: 80.2755 },
  { id: 'trn-hwh', name: 'Howrah Junction Railway Station', address: 'Station Approach, Howrah, Kolkata', city: 'Kolkata', state: 'West Bengal', category: 'transit', latitude: 22.5839, longitude: 88.3426 },

  // ── PUNE COMMUTE HUBS ──
  { id: 'pn-1', name: 'Wakad Bridge / Datta Mandir Chowk', address: 'Wakad, Pimpri-Chinchwad', city: 'Pune', state: 'Maharashtra', category: 'residential', latitude: 18.5987, longitude: 73.7684 },
  { id: 'pn-2', name: 'Infosys Phase 2 Campus Hinjewadi', address: 'Rajiv Gandhi Infotech Park, Hinjewadi Phase 2', city: 'Pune', state: 'Maharashtra', category: 'office', latitude: 18.5913, longitude: 73.7189 },
  { id: 'pn-3', name: 'Wipro Circle Hinjewadi Phase 1', address: 'Hinjewadi Phase 1, Pune', city: 'Pune', state: 'Maharashtra', category: 'office', latitude: 18.5936, longitude: 73.7389 },
  { id: 'pn-4', name: 'EON Free Zone Kharadi', address: 'Kharadi IT Park, Pune', city: 'Pune', state: 'Maharashtra', category: 'office', latitude: 18.5516, longitude: 73.9515 },
  { id: 'pn-5', name: 'Baner High Street', address: 'Main Baner Road, Pune', city: 'Pune', state: 'Maharashtra', category: 'popular', latitude: 18.5590, longitude: 73.7868 },
  { id: 'pn-6', name: 'Magarpatta Cybercity Tower 1-12', address: 'Hadapsar, Pune', city: 'Pune', state: 'Maharashtra', category: 'office', latitude: 18.5147, longitude: 73.9281 },
  { id: 'pn-7', name: 'Balewadi High Street / Cummins Office', address: 'Balewadi, Pune', city: 'Pune', state: 'Maharashtra', category: 'popular', latitude: 18.5724, longitude: 73.7749 },
  { id: 'pn-8', name: 'Aundh Parihar Chowk', address: 'Parihar Chowk, Aundh, Pune', city: 'Pune', state: 'Maharashtra', category: 'popular', latitude: 18.5602, longitude: 73.8078 },
  { id: 'pn-9', name: 'Kothrud Stand / Karve Road', address: 'Kothrud, Pune', city: 'Pune', state: 'Maharashtra', category: 'residential', latitude: 18.5074, longitude: 73.8068 },
  { id: 'pn-10', name: 'Viman Nagar / Phoenix Marketcity', address: 'Viman Nagar, Pune', city: 'Pune', state: 'Maharashtra', category: 'popular', latitude: 18.5689, longitude: 73.9167 },
  { id: 'pn-11', name: 'Koregaon Park North Main Road', address: 'Koregaon Park, Pune', city: 'Pune', state: 'Maharashtra', category: 'popular', latitude: 18.5362, longitude: 73.8940 },
  { id: 'pn-12', name: 'Shivajinagar Station & Metro', address: 'Shivajinagar, Pune', city: 'Pune', state: 'Maharashtra', category: 'transit', latitude: 18.5314, longitude: 73.8523 },

  // ── MUMBAI COMMUTE HUBS ──
  { id: 'mum-1', name: 'BKC - Bandra Kurla Complex G Block', address: 'BKC, Bandra East, Mumbai', city: 'Mumbai', state: 'Maharashtra', category: 'office', latitude: 19.0657, longitude: 72.8687 },
  { id: 'mum-2', name: 'Andheri East SEEPZ / Chakala Metro', address: 'MIDC Andheri East, Mumbai', city: 'Mumbai', state: 'Maharashtra', category: 'office', latitude: 19.1176, longitude: 72.8710 },
  { id: 'mum-3', name: 'Lower Parel One World Center / Palladium', address: 'Senapati Bapat Marg, Lower Parel', city: 'Mumbai', state: 'Maharashtra', category: 'office', latitude: 18.9953, longitude: 72.8302 },
  { id: 'mum-4', name: 'Powai Hiranandani Gardens', address: 'Central Avenue, Powai, Mumbai', city: 'Mumbai', state: 'Maharashtra', category: 'residential', latitude: 19.1197, longitude: 72.9051 },
  { id: 'mum-5', name: 'Bandra Linking Road & Turner Rd', address: 'Bandra West, Mumbai', city: 'Mumbai', state: 'Maharashtra', category: 'popular', latitude: 19.0607, longitude: 72.8362 },
  { id: 'mum-6', name: 'Vashi Toll Plaza & Railway Station', address: 'Sector 30A, Vashi, Navi Mumbai', city: 'Mumbai', state: 'Maharashtra', category: 'transit', latitude: 19.0645, longitude: 72.9982 },

  // ── BENGALURU COMMUTE HUBS ──
  { id: 'blr-1', name: 'Koramangala Sony World Signal', address: '80 Feet Road, 6th Block Koramangala', city: 'Bengaluru', state: 'Karnataka', category: 'popular', latitude: 12.9345, longitude: 77.6265 },
  { id: 'blr-2', name: 'Indiranagar 100 Feet Road / Metro', address: 'HAL 2nd Stage, Indiranagar', city: 'Bengaluru', state: 'Karnataka', category: 'popular', latitude: 12.9719, longitude: 77.6412 },
  { id: 'blr-3', name: 'Whitefield ITPL Main Gate', address: 'International Tech Park, Whitefield', city: 'Bengaluru', state: 'Karnataka', category: 'office', latitude: 12.9863, longitude: 77.7311 },
  { id: 'blr-4', name: 'Electronic City Phase 1 Toll Gate', address: 'Hosur Road, Electronic City', city: 'Bengaluru', state: 'Karnataka', category: 'office', latitude: 12.8452, longitude: 77.6602 },
  { id: 'blr-5', name: 'HSR Layout BDA Complex', address: '14th Main Rd, Sector 6, HSR Layout', city: 'Bengaluru', state: 'Karnataka', category: 'residential', latitude: 12.9116, longitude: 77.6389 },
  { id: 'blr-6', name: 'Bellandur EcoSpace Tech Park ORR', address: 'Outer Ring Road, Bellandur', city: 'Bengaluru', state: 'Karnataka', category: 'office', latitude: 12.9260, longitude: 77.6836 },
  { id: 'blr-7', name: 'Manyata Embassy Business Park', address: 'Nagavara, Hebbal Ring Road', city: 'Bengaluru', state: 'Karnataka', category: 'office', latitude: 13.0475, longitude: 77.6200 },
  { id: 'blr-8', name: 'Silk Board Junction Metro', address: 'Hosur Main Road, BTM Layout', city: 'Bengaluru', state: 'Karnataka', category: 'transit', latitude: 12.9174, longitude: 77.6228 },

  // ── DELHI NCR COMMUTE HUBS ──
  { id: 'del-1', name: 'DLF Cyber Hub / Cyber City Gate 1', address: 'DLF Phase 2, Sector 24, Gurugram', city: 'Delhi NCR', state: 'Haryana', category: 'office', latitude: 28.4952, longitude: 77.0894 },
  { id: 'del-2', name: 'Connaught Place Inner Circle (Rajiv Chowk)', address: 'Rajiv Chowk, Connaught Place, New Delhi', city: 'Delhi NCR', state: 'Delhi', category: 'popular', latitude: 28.6315, longitude: 77.2167 },
  { id: 'del-3', name: 'Noida Sector 62 Electronic City Metro', address: 'Sector 62, Noida', city: 'Delhi NCR', state: 'Uttar Pradesh', category: 'office', latitude: 28.6280, longitude: 77.3649 },
  { id: 'del-4', name: 'Noida Sector 18 Mall of India', address: 'Sector 18, Noida', city: 'Delhi NCR', state: 'Uttar Pradesh', category: 'popular', latitude: 28.5677, longitude: 77.3211 },
  { id: 'del-5', name: 'Aerocity Worldmark Towers 1-3', address: 'Hospitality District, IGI Airport, New Delhi', city: 'Delhi NCR', state: 'Delhi', category: 'office', latitude: 28.5501, longitude: 77.1215 },
  { id: 'del-6', name: 'Gurgaon Golf Course Road One Horizon', address: 'Sector 43, Gurugram', city: 'Delhi NCR', state: 'Haryana', category: 'residential', latitude: 28.4601, longitude: 77.0989 },

  // ── HYDERABAD COMMUTE HUBS ──
  { id: 'hyd-1', name: 'Hitec City Cyber Towers', address: 'Madhapur, Hitec City, Hyderabad', city: 'Hyderabad', state: 'Telangana', category: 'office', latitude: 17.4504, longitude: 78.3808 },
  { id: 'hyd-2', name: 'Gachibowli Financial District Waverock', address: 'Nanakramguda, Gachibowli, Hyderabad', city: 'Hyderabad', state: 'Telangana', category: 'office', latitude: 17.4172, longitude: 78.3489 },
  { id: 'hyd-3', name: 'Jubilee Hills Road No. 36 Metro', address: 'Jubilee Hills, Hyderabad', city: 'Hyderabad', state: 'Telangana', category: 'popular', latitude: 17.4348, longitude: 78.4067 },
  { id: 'hyd-4', name: 'Banjara Hills City Center', address: 'Road No. 1, Banjara Hills, Hyderabad', city: 'Hyderabad', state: 'Telangana', category: 'popular', latitude: 17.4156, longitude: 78.4487 },

  // ── CHENNAI COMMUTE HUBS ──
  { id: 'chn-1', name: 'OMR Tidel Park / Ascendas IT Park', address: 'Rajiv Gandhi Salai, Taramani, Chennai', city: 'Chennai', state: 'Tamil Nadu', category: 'office', latitude: 12.9897, longitude: 80.2478 },
  { id: 'chn-2', name: 'Guindy Olympia Tech Park', address: 'SIDCO Industrial Estate, Guindy, Chennai', city: 'Chennai', state: 'Tamil Nadu', category: 'office', latitude: 13.0102, longitude: 80.2079 },
  { id: 'chn-3', name: 'T. Nagar Panagal Park', address: 'Prakasam Road, T. Nagar, Chennai', city: 'Chennai', state: 'Tamil Nadu', category: 'popular', latitude: 13.0418, longitude: 80.2341 },

  // ── KOLKATA COMMUTE HUBS ──
  { id: 'kol-1', name: 'Salt Lake Sector V IT Hub', address: 'Salt Lake, Bidhannagar, Kolkata', city: 'Kolkata', state: 'West Bengal', category: 'office', latitude: 22.5804, longitude: 88.4326 },
  { id: 'kol-2', name: 'New Town Eco Park Gateway', address: 'Major Arterial Road, New Town, Kolkata', city: 'Kolkata', state: 'West Bengal', category: 'popular', latitude: 22.6074, longitude: 88.4649 },
  { id: 'kol-3', name: 'Park Street Metro & Dining', address: 'Park Street, Kolkata', city: 'Kolkata', state: 'West Bengal', category: 'popular', latitude: 22.5517, longitude: 88.3524 },

  // ── AHMEDABAD & GUJARAT ──
  { id: 'ahm-1', name: 'GIFT City Tower One Gandhinagar', address: 'GIFT City, Gandhinagar / Ahmedabad', city: 'Ahmedabad', state: 'Gujarat', category: 'office', latitude: 23.1611, longitude: 72.6842 },
  { id: 'ahm-2', name: 'SG Highway Prahlad Nagar', address: 'Prahlad Nagar Road, Ahmedabad', city: 'Ahmedabad', state: 'Gujarat', category: 'popular', latitude: 23.0135, longitude: 72.5113 },

  // ── INTER-CITY EXPRESSWAY CORRIDORS ──
  { id: 'cor-1', name: 'Mumbai-Pune Expressway Toll Plaza', address: 'Khalapur Toll Plaza, Expressway', city: 'Maharashtra', state: 'Maharashtra', category: 'popular', latitude: 18.7906, longitude: 73.2985 },
  { id: 'cor-2', name: 'Delhi-Jaipur Highway (NH 48)', address: 'Kherki Daula Toll, Gurugram', city: 'Delhi NCR', state: 'Haryana', category: 'popular', latitude: 28.4067, longitude: 76.9789 },
  { id: 'cor-3', name: 'Yamuna Expressway Pari Chowk', address: 'Greater Noida, Uttar Pradesh', city: 'Delhi NCR', state: 'Uttar Pradesh', category: 'popular', latitude: 28.4649, longitude: 77.5108 },
];

// Great-circle Haversine distance in kilometers
export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const directDistance = R * c;
  // Apply Indian urban arterial road winding factor (approx 1.25x direct distance)
  return Math.max(1.2, Number((directDistance * 1.25).toFixed(1)));
}

// Estimate ETA in minutes considering average city traffic
export function calculateEtaMinutes(distanceKm: number): number {
  // Average Indian city transit speed: ~24 km/h (0.4 km/min) + 3 min buffer
  const minutes = Math.round((distanceKm / 24) * 60) + 3;
  return Math.max(4, minutes);
}

export interface VehicleEstimate {
  id: string;
  name: string;
  icon: string;
  capacity: string;
  etaMins: number;
  fareRupees: number;
  originalFareRupees: number;
  savingsRupees: number;
  badge?: string;
  description: string;
}

// Dynamic transparent Indian fare calculation
export function calculateFares(distanceKm: number): VehicleEstimate[] {
  // 1. BlackShip Cab (Clean Sedan / Hatchback, AC)
  const cabBase = 50;
  const cabPerKm = 14;
  const cabFare = Math.round(cabBase + distanceKm * cabPerKm);

  // 2. Shared Auto Rickshaw (High-density corridors, affordable)
  const autoBase = 25;
  const autoPerKm = 7.5;
  const autoFare = Math.round(autoBase + distanceKm * autoPerKm);
  const autoOriginal = Math.round(autoFare * 1.45);

  // 3. Women-Only Carpool (Verified women drivers and passengers)
  const womenFare = Math.round(cabFare * 0.95);

  // 4. City Carpool (Shared corporate ride with colleagues)
  const carpoolBase = 35;
  const carpoolPerKm = 7.0;
  const carpoolFare = Math.round(carpoolBase + distanceKm * carpoolPerKm);
  const carpoolOriginal = Math.round(carpoolFare * 1.4);

  // 5. BlackShip Moto (Quick single-commuter bike taxi)
  const motoBase = 18;
  const motoPerKm = 5.2;
  const motoFare = Math.round(motoBase + distanceKm * motoPerKm);

  return [
    {
      id: 'cab',
      name: 'BlackShip Cab',
      icon: '🚗',
      capacity: '4 seats',
      etaMins: 3,
      fareRupees: cabFare,
      originalFareRupees: cabFare,
      savingsRupees: 0,
      description: 'Private AC hatchback/sedan, top rated drivers',
    },
    {
      id: 'shared_auto',
      name: 'Shared Auto',
      icon: '🛺',
      capacity: '3 seats',
      etaMins: 2,
      fareRupees: autoFare,
      originalFareRupees: autoOriginal,
      savingsRupees: autoOriginal - autoFare,
      badge: 'Save 45%',
      description: 'Budget point-to-point corridor auto pooling',
    },
    {
      id: 'women_only',
      name: 'Women-Only Pool',
      icon: '🌸',
      capacity: '3 seats',
      etaMins: 4,
      fareRupees: womenFare,
      originalFareRupees: cabFare,
      savingsRupees: cabFare - womenFare,
      badge: 'Verified Only',
      description: 'Exclusive women drivers & co-riders with SOS lock',
    },
    {
      id: 'carpool',
      name: 'City Carpool',
      icon: '🚙',
      capacity: '3 seats',
      etaMins: 5,
      fareRupees: carpoolFare,
      originalFareRupees: carpoolOriginal,
      savingsRupees: carpoolOriginal - carpoolFare,
      badge: 'Eco Friendly',
      description: 'Route-matched corporate tech park carpooling',
    },
    {
      id: 'moto',
      name: 'BlackShip Moto',
      icon: '🛵',
      capacity: '1 seat',
      etaMins: 2,
      fareRupees: motoFare,
      originalFareRupees: Math.round(motoFare * 1.2),
      savingsRupees: Math.round(motoFare * 0.2),
      badge: 'Fastest',
      description: 'Beat traffic jams with helmet-provided bike taxi',
    },
  ];
}

// Smart predictive search across places (Synchronous instant recommendations)
export function searchPanIndiaPlaces(query: string, cityFilter?: string): LocationItem[] {
  const trimmed = query.trim().toLowerCase();
  let pool = PAN_INDIA_LOCATIONS;

  const isPanIndia =
    !cityFilter ||
    cityFilter.toLowerCase() === 'pan-india' ||
    cityFilter.toLowerCase() === 'pan_india' ||
    cityFilter.toLowerCase() === 'all' ||
    cityFilter.toLowerCase() === 'all india';

  if (!trimmed) {
    if (isPanIndia) {
      return pool;
    }
    const cityFiltered = pool.filter((loc) => loc.city.toLowerCase() === cityFilter.toLowerCase());
    return cityFiltered.length > 0 ? cityFiltered : pool;
  }

  // Token-based matching so queries like "delhi air", "mumbai bkc", "hinjewadi infosys" match reliably
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const allMatches = pool.filter((loc) => {
    const fullText = `${loc.name} ${loc.address} ${loc.city} ${loc.state} ${loc.category}`.toLowerCase();
    return tokens.every((tok) => fullText.includes(tok));
  });

  // If a specific city filter was chosen, prioritize matches in that city first, but keep other Pan-India matches!
  if (!isPanIndia && cityFilter) {
    const cityLower = cityFilter.toLowerCase();
    const cityMatches = allMatches.filter((loc) => loc.city.toLowerCase() === cityLower);
    const otherMatches = allMatches.filter((loc) => loc.city.toLowerCase() !== cityLower);
    return [...cityMatches, ...otherMatches];
  }

  return allMatches;
}

// Live Online Search powered by Ola Maps Places Autocomplete API
export async function searchPanIndiaPlacesAsync(
  query: string,
  cityOrOption?: CityOption | string
): Promise<LocationItem[]> {
  const cityName = typeof cityOrOption === 'string' ? cityOrOption : cityOrOption?.name || 'Pan-India';
  const isPanIndia =
    !cityOrOption ||
    (typeof cityOrOption === 'object' && cityOrOption.id === 'pan_india') ||
    cityName.toLowerCase() === 'pan-india' ||
    cityName.toLowerCase() === 'pan_india' ||
    cityName.toLowerCase() === 'all';

  const cityObj =
    typeof cityOrOption === 'object'
      ? cityOrOption
      : SUPPORTED_INDIAN_CITIES.find((c) => c.name.toLowerCase() === cityName.toLowerCase()) ||
        SUPPORTED_INDIAN_CITIES[0];

  const local = searchPanIndiaPlaces(query, isPanIndia ? 'pan_india' : cityName);
  const trimmed = query.trim();
  if (!trimmed || trimmed.length < 2) {
    return local;
  }

  try {
    // For Pan-India, do NOT pass lat/lng location bias so Ola Maps searches nationwide
    const centerLat = isPanIndia ? undefined : cityObj.center.latitude;
    const centerLng = isPanIndia ? undefined : cityObj.center.longitude;
    const olaResults = await api.searchPlacesOlaMaps(trimmed, centerLat, centerLng);

    if (olaResults && olaResults.length > 0) {
      const converted: LocationItem[] = olaResults.map((p: any, idx: number) => {
        const desc = (p.description || '').toLowerCase();
        const types = p.types || [];
        const isAirport = types.some((t: string) => t.includes('airport')) || desc.includes('airport');
        const isTransit = types.some((t: string) => t.includes('station') || t.includes('transit') || t.includes('metro')) || desc.includes('station') || desc.includes('metro') || desc.includes('terminus');
        const isOffice = types.some((t: string) => t.includes('establishment') || t.includes('company') || t.includes('business')) || desc.includes('tech park') || desc.includes('cyber');

        // Extract real city & state from Ola Maps terms and secondary_text
        let itemCity = isPanIndia ? 'India' : cityName;
        let itemState = isPanIndia ? 'India' : cityObj.state;

        if (p.terms && Array.isArray(p.terms) && p.terms.length >= 2) {
          const nonCountry = p.terms.filter((t: any) => t.value !== 'India');
          if (nonCountry.length >= 2) {
            itemCity = nonCountry[nonCountry.length - 2].value;
            itemState = nonCountry[nonCountry.length - 1].value;
          } else if (nonCountry.length === 1) {
            itemCity = nonCountry[0].value;
          }
        } else if (p.secondary_text) {
          const parts = p.secondary_text.split(',').map((s: string) => s.trim());
          if (parts.length >= 2) {
            itemCity = parts[parts.length - 2];
            itemState = parts[parts.length - 1].replace(/\d+/g, '').trim();
          }
        }

        const latVal = typeof p.latitude === 'number' && !isNaN(p.latitude)
          ? p.latitude
          : (cityObj.center.latitude + (idx * 0.003 - 0.006));
        const lngVal = typeof p.longitude === 'number' && !isNaN(p.longitude)
          ? p.longitude
          : (cityObj.center.longitude + (idx * 0.003 - 0.006));

        return {
          id: p.place_id || `ola-${idx}-${Date.now()}`,
          name: p.main_text || p.description.split(',')[0] || p.description,
          address: p.secondary_text || p.description,
          city: itemCity || 'India',
          state: itemState || 'India',
          category: isAirport ? 'airport' : isTransit ? 'transit' : isOffice ? 'office' : 'popular',
          latitude: Number(latVal.toFixed(6)),
          longitude: Number(lngVal.toFixed(6)),
        };
      });

      // Merge local curated results with live Ola Maps predictions
      const merged: LocationItem[] = [];
      const seen = new Set<string>();

      // First add local exact matches (they have verified campus gate coordinates)
      for (const item of local) {
        const key = `${item.name}-${item.city}`.toLowerCase().trim();
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(item);
        }
      }

      // Then append Ola Maps live database results
      for (const item of converted) {
        const key = `${item.name}-${item.city}`.toLowerCase().trim();
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(item);
        }
      }

      return merged.length > 0 ? merged : local;
    }
  } catch {
    // Graceful fallback to local instant recommendations
  }

  return local;
}

// Generate realistic intermediate coordinates for smooth map polylines
export function generateRoutePoints(
  start: { latitude: number; longitude: number },
  end: { latitude: number; longitude: number },
  steps = 14
): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  const dist = calculateDistanceKm(start.latitude, start.longitude, end.latitude, end.longitude);
  const effectiveSteps = Math.min(32, Math.max(8, Math.round(dist / 5)));
  for (let i = 0; i <= effectiveSteps; i++) {
    const t = i / effectiveSteps;
    // Add subtle curvature to simulate real road navigation
    const curvature = Math.sin(t * Math.PI) * (dist > 40 ? 0.025 : 0.0035);
    const lat = start.latitude + (end.latitude - start.latitude) * t + curvature;
    const lon = start.longitude + (end.longitude - start.longitude) * t - curvature * 0.5;
    points.push([Number(lat.toFixed(6)), Number(lon.toFixed(6))]);
  }
  return points;
}
