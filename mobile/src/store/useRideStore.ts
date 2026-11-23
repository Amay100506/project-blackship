import { create } from 'zustand';
import {
  User,
  Journey,
  MatchResult,
  RideGroup,
  GroupMember,
  FareSummary,
  ChatMessage,
  SavingsData,
  Community,
} from '../types';
import { api } from '../services/api';
import { realtimeService } from '../services/realtimeService';
import {
  sendFirestoreChatMessage,
  syncRealtimeTrip,
  streamDriverTelemetryToFirestore,
  saveCloudUserProfile,
  fetchCloudUserProfile,
  closeTemporaryRideGroup,
} from '../services/firebase';
import { deviceLocationService, DeviceLocationData } from '../services/deviceLocationService';
import {
  CityOption,
  SUPPORTED_INDIAN_CITIES,
  PAN_INDIA_LOCATIONS,
  LocationItem,
  calculateDistanceKm,
  calculateEtaMinutes,
} from '../services/indiaLocationService';
import {
  EmergencyContact,
  autoDetectEmergencyContactsFromPhone,
  sendEmergencySms,
} from '../services/contactService';

export interface ActiveDriverInfo {
  name: string;
  avatar: string;
  rating: number;
  vehicleModel: string;
  plateNumber: string;
  companyAffiliation: string;
  phone: string;
  startOtp: string;
  currentLat: number;
  currentLng: number;
}

interface RideState {
  currentUser: User | null;
  activeJourney: Journey | null;
  myJourneys: Journey[];
  discoveredMatches: MatchResult[];
  selectedMatch: MatchResult | null;
  activeGroup: RideGroup | null;
  groupMembers: GroupMember[];
  chatMessages: ChatMessage[];
  fareSummary: FareSummary | null;
  savingsData: SavingsData | null;
  communities: Community[];
  isLoading: boolean;
  error: string | null;

  // Pan-India Location State
  selectedCity: CityOption;
  pickupLocation: LocationItem;
  dropoffLocation: LocationItem | null;
  selectedVehicleTier: string;
  activeDriver: ActiveDriverInfo | null;
  rideStatus: 'idle' | 'searching' | 'driver_assigned' | 'in_progress' | 'completed';
  tripDistanceKm: number;
  tripEtaMinutes: number;
  rideOtp: string;
  currentTripId: string | null;

  // Uber-like Live Device Telemetry
  userLiveLocation: DeviceLocationData | null;
  trackingMode: 'device_gps' | 'simulation';
  setUserLiveLocation: (loc: DeviceLocationData | null) => void;
  setTrackingMode: (mode: 'device_gps' | 'simulation') => void;
  setCurrentTripId: (id: string | null) => void;
  useDeviceLocationAsPickup: () => Promise<boolean>;
  isDetectingCity: boolean;
  detectedCityName: string | null;
  detectCurrentCityAndLocation: () => Promise<{ city: string; state: string; name: string } | null>;

  // Actions
  setSelectedCity: (city: CityOption) => void;
  setPickupLocation: (loc: LocationItem) => void;
  setDropoffLocation: (loc: LocationItem | null) => void;
  setSelectedVehicleTier: (tier: string) => void;
  confirmBooking: (tierId: string, fare: number) => void;
  confirmSharedRideBooking: (ride: {
    tripId: string;
    hostName: string;
    hostPhone?: string;
    vehicleModel?: string;
    fare: number;
  }) => void;
  startTrip: () => void;
  completeTrip: () => void;
  resetRideBooking: () => void;

  loginWithPhone: (phone: string, name?: string) => Promise<void>;
  registerUserProfile: (profile: {
    phone: string;
    name: string;
    email?: string;
    age?: number;
    profession?: string;
    gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  }) => Promise<void>;
  logout: () => void;
  loginDemoUser: (name?: string) => Promise<void>;
  fetchProfile: () => Promise<void>;
  createJourney: (data: any) => Promise<Journey>;
  fetchMyJourneys: () => Promise<void>;
  searchMatches: (journeyId: string) => Promise<void>;
  selectMatch: (match: MatchResult | null) => void;
  formGroupFromMatch: (match: MatchResult) => Promise<RideGroup>;
  loadGroupDetails: (groupId: string) => Promise<void>;
  sendChatMessage: (content: string) => Promise<void>;
  triggerSos: (message?: string) => Promise<void>;
  emergencyContacts: EmergencyContact[];
  setEmergencyContacts: (contacts: EmergencyContact[]) => void;
  addEmergencyContact: (contact: EmergencyContact) => void;
  removeEmergencyContact: (contactId: string) => void;
  detectAndSyncPhoneContacts: () => Promise<EmergencyContact[]>;
  fetchSavings: () => Promise<void>;
  fetchCommunities: () => Promise<void>;
}

export const useRideStore = create<RideState>((set, get) => ({
  currentUser: {
    id: '',
    phone: '',
    name: '',
    email: '',
    age: undefined,
    profession: '',
    gender: 'prefer_not_to_say',
    avg_rating: 5.0,
    total_rides: 0,
    is_verified: false,
    preferred_vehicle: 'cab',
  },
  activeJourney: null,
  myJourneys: [],
  discoveredMatches: [],
  selectedMatch: null,
  activeGroup: null,
  groupMembers: [],
  chatMessages: [
    {
      id: 'msg_1',
      group_id: 'corridor_group',
      sender_id: 'matched_lead',
      sender_name: 'Lead Commuter',
      message_type: 'text',
      content: 'Hey! I am at the common meetup landmark. Ready to share the ride.',
      sent_at: new Date(Date.now() - 4 * 60000).toISOString(),
    },
  ],
  fareSummary: {
    group_id: 'demo_group',
    total_distance_km: 8.4,
    solo_fare_inr: 280,
    shared_fare_per_person_inr: 135,
    num_members: 2,
    savings_per_person_inr: 145,
    savings_pct: 51.7,
  },
  savingsData: {
    user_id: 'in_user_1',
    total_rides: 48,
    total_savings_inr: 5840,
    avg_savings_per_ride_inr: 122,
    total_distance_shared_km: 412.0,
    co2_saved_kg: 68.4,
  },
  communities: [
    {
      id: 'c1',
      name: 'All-India Tech Corridors',
      description: 'Verified corporate tech commute network across Bangalore, Pune, Hyderabad, Gurgaon & Noida.',
      community_type: 'corporate',
      is_public: true,
      member_count: 8940,
      created_at: new Date().toISOString(),
    },
  ],
  isLoading: false,
  error: null,

  // Pan-India initial state (Pune as default initial anchor before live GPS resolution)
  selectedCity: SUPPORTED_INDIAN_CITIES[1] || SUPPORTED_INDIAN_CITIES[0], // Pune
  pickupLocation: PAN_INDIA_LOCATIONS.find((p) => p.id === 'pn-1') || PAN_INDIA_LOCATIONS[0], // Wakad Datta Mandir
  dropoffLocation: PAN_INDIA_LOCATIONS.find((p) => p.id === 'pn-2') || PAN_INDIA_LOCATIONS[1], // Hinjawadi Phase 3
  selectedVehicleTier: 'cab',
  activeDriver: {
    name: 'Booking Lead Commuter',
    avatar: '👨‍💼',
    rating: 4.96,
    vehicleModel: 'Maruti Suzuki Dzire',
    plateNumber: 'MH 14 Corridor',
    companyAffiliation: 'Corporate Verified Commuter',
    phone: '+91 98200 00000',
    startOtp: '4821',
    currentLat: 18.595,
    currentLng: 73.755,
  },
  rideStatus: 'idle',
  tripDistanceKm: 6.8,
  tripEtaMinutes: 16,
  rideOtp: '4821',
  currentTripId: null,

  // Emergency SOS Contacts
  emergencyContacts: [
    {
      id: 'demo_1',
      name: 'Maa (Emergency)',
      phone: '+91 98200 99881',
      relation: 'Mother',
      isAutoDetected: true,
      addedAt: new Date().toISOString(),
    },
  ],
  setEmergencyContacts: (contacts) => set({ emergencyContacts: contacts }),
  addEmergencyContact: (contact) => {
    const existing = get().emergencyContacts;
    const exists = existing.some((c) => c.phone.replace(/[^\d+]/g, '') === contact.phone.replace(/[^\d+]/g, ''));
    if (!exists) {
      set({ emergencyContacts: [...existing, contact] });
    }
  },
  removeEmergencyContact: (contactId) => {
    set({ emergencyContacts: get().emergencyContacts.filter((c) => c.id !== contactId) });
  },
  detectAndSyncPhoneContacts: async () => {
    const detected = await autoDetectEmergencyContactsFromPhone();
    if (detected.length > 0) {
      const existing = get().emergencyContacts;
      const existingPhones = new Set(existing.map((c) => c.phone.replace(/[^\d+]/g, '')));
      const newContacts = detected.filter((c) => !existingPhones.has(c.phone.replace(/[^\d+]/g, '')));
      if (newContacts.length > 0) {
        set({ emergencyContacts: [...existing, ...newContacts] });
      }
      return newContacts;
    }
    return [];
  },

  // Uber-like Live Device GPS State
  userLiveLocation: null,
  trackingMode: 'device_gps',
  isDetectingCity: false,
  detectedCityName: null,
  setUserLiveLocation: (loc) => set({ userLiveLocation: loc }),
  setTrackingMode: (mode) => set({ trackingMode: mode }),
  setCurrentTripId: (id) => set({ currentTripId: id }),

  detectCurrentCityAndLocation: async () => {
    try {
      set({ isDetectingCity: true });
      const loc = await deviceLocationService.getCurrentLocation();
      if (!loc) {
        set({ isDetectingCity: false });
        return null;
      }

      set({ userLiveLocation: loc });
      const geocoded = await deviceLocationService.reverseGeocode(loc.latitude, loc.longitude);
      const rawCity = geocoded.city || 'Pune';
      const rawState = geocoded.state || 'Maharashtra';

      // Match against known supported cities
      let matchedCity = SUPPORTED_INDIAN_CITIES.find(
        (c) =>
          c.id !== 'pan_india' &&
          (c.name.toLowerCase() === rawCity.toLowerCase() ||
            rawCity.toLowerCase().includes(c.name.toLowerCase()) ||
            c.name.toLowerCase().includes(rawCity.toLowerCase()))
      );

      // Geometric proximity fallback
      if (!matchedCity) {
        let minDistance = Infinity;
        let closestCity: CityOption | null = null;
        for (const city of SUPPORTED_INDIAN_CITIES) {
          if (city.id === 'pan_india') continue;
          const dist = calculateDistanceKm(loc.latitude, loc.longitude, city.center.latitude, city.center.longitude);
          if (dist < minDistance && dist <= 75) {
            minDistance = dist;
            closestCity = city;
          }
        }
        if (closestCity) {
          matchedCity = closestCity;
        }
      }

      const activeCity: CityOption = matchedCity || {
        id: (rawCity || 'my_city').toLowerCase().replace(/[^a-z0-9]/g, '_'),
        name: rawCity || 'Pune',
        state: rawState || 'Maharashtra',
        tagline: `${geocoded.name || rawCity} • Live GPS Area`,
        center: { latitude: loc.latitude, longitude: loc.longitude },
      };

      const newPickup: LocationItem = {
        id: `gps-pickup-${Date.now()}`,
        name: geocoded.name || `${activeCity.name} Current Location`,
        address: geocoded.address || `GPS: ${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}`,
        city: activeCity.name,
        state: activeCity.state,
        category: 'popular',
        latitude: loc.latitude,
        longitude: loc.longitude,
      };

      // Set dropoff to a realistic hub in that city if available
      const cityPlaces = PAN_INDIA_LOCATIONS.filter(
        (p) => p.city.toLowerCase() === activeCity.name.toLowerCase()
      );
      const drop = cityPlaces[1] || cityPlaces[0] || {
        id: `${activeCity.id}-hub`,
        name: `${activeCity.name} Tech & Commute Hub`,
        address: `Central Hub, ${activeCity.name}`,
        city: activeCity.name,
        state: activeCity.state,
        category: 'office',
        latitude: loc.latitude + 0.045,
        longitude: loc.longitude + 0.045,
      };

      const dist = calculateDistanceKm(loc.latitude, loc.longitude, drop.latitude, drop.longitude);
      const eta = calculateEtaMinutes(dist);

      set({
        selectedCity: activeCity,
        pickupLocation: newPickup,
        dropoffLocation: drop,
        tripDistanceKm: dist,
        tripEtaMinutes: eta,
        isDetectingCity: false,
        detectedCityName: activeCity.name,
      });

      return { city: activeCity.name, state: activeCity.state, name: geocoded.name };
    } catch (err) {
      console.warn('Auto city detection error:', err);
      set({ isDetectingCity: false });
      return null;
    }
  },

  useDeviceLocationAsPickup: async () => {
    try {
      const loc = await deviceLocationService.getCurrentLocation();
      if (!loc) return false;

      set({ userLiveLocation: loc });
      const geocoded = await deviceLocationService.reverseGeocode(loc.latitude, loc.longitude);
      const newPickup: LocationItem = {
        id: `gps-pickup-${Date.now()}`,
        name: geocoded.name || 'Current Device Location',
        address: geocoded.address || `GPS: ${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}`,
        city: geocoded.city || get().selectedCity.name,
        state: geocoded.state || get().selectedCity.state,
        category: 'popular',
        latitude: loc.latitude,
        longitude: loc.longitude,
      };

      const drop = get().dropoffLocation;
      const dist = drop ? calculateDistanceKm(loc.latitude, loc.longitude, drop.latitude, drop.longitude) : 6.0;
      const eta = calculateEtaMinutes(dist);

      set({
        pickupLocation: newPickup,
        tripDistanceKm: dist,
        tripEtaMinutes: eta,
      });

      return true;
    } catch (e) {
      console.warn('Failed to use device location as pickup:', e);
      return false;
    }
  },

  setSelectedCity: (city: CityOption) => {
    if (city.id === 'pan_india') {
      const pickup = PAN_INDIA_LOCATIONS[0];
      const dropoff = PAN_INDIA_LOCATIONS[1];
      const dist = calculateDistanceKm(pickup.latitude, pickup.longitude, dropoff.latitude, dropoff.longitude);
      const eta = calculateEtaMinutes(dist);
      set({
        selectedCity: city,
        pickupLocation: pickup,
        dropoffLocation: dropoff,
        tripDistanceKm: dist,
        tripEtaMinutes: eta,
      });
      return;
    }

    // Find default pickup and dropoff in that city
    const cityPlaces = PAN_INDIA_LOCATIONS.filter(
      (p) => p.city.toLowerCase() === city.name.toLowerCase()
    );
    const pickup = cityPlaces[0] || {
      id: city.id + '-center',
      name: city.name + ' City Center',
      address: city.tagline,
      city: city.name,
      state: city.state,
      category: 'popular',
      latitude: city.center.latitude,
      longitude: city.center.longitude,
    };
    const dropoff = cityPlaces[1] || null;
    const dist = dropoff ? calculateDistanceKm(pickup.latitude, pickup.longitude, dropoff.latitude, dropoff.longitude) : 6.0;
    const eta = calculateEtaMinutes(dist);

    set({
      selectedCity: city,
      pickupLocation: pickup,
      dropoffLocation: dropoff,
      tripDistanceKm: dist,
      tripEtaMinutes: eta,
    });
  },

  setPickupLocation: (loc: LocationItem) => {
    const drop = get().dropoffLocation;
    const dist = drop ? calculateDistanceKm(loc.latitude, loc.longitude, drop.latitude, drop.longitude) : 6.0;
    const eta = calculateEtaMinutes(dist);
    set({
      pickupLocation: loc,
      tripDistanceKm: dist,
      tripEtaMinutes: eta,
    });
  },

  setDropoffLocation: (loc: LocationItem | null) => {
    const pickup = get().pickupLocation;
    const dist = loc ? calculateDistanceKm(pickup.latitude, pickup.longitude, loc.latitude, loc.longitude) : 6.0;
    const eta = calculateEtaMinutes(dist);
    set({
      dropoffLocation: loc,
      tripDistanceKm: dist,
      tripEtaMinutes: eta,
    });
  },

  setSelectedVehicleTier: (tier: string) => {
    set({ selectedVehicleTier: tier });
  },

  confirmBooking: (tierId: string, fare: number) => {
    // Generate fresh 4-digit OTP
    const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
    const city = get().selectedCity.name;
    const pickup = get().pickupLocation;
    const dropoff = get().dropoffLocation;
    const user = get().currentUser;
    const tripId = `trip_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;

    const driverInfo: ActiveDriverInfo = {
      name: tierId === 'women_only' ? 'Pooja K. (Women-Only Lead)' : 'Assigned Lead Commuter',
      avatar: tierId === 'women_only' ? '👩‍💼' : '👨‍💼',
      rating: 4.96,
      vehicleModel: tierId === 'shared_auto' ? 'Bajaj Compact Auto (CNG)' : tierId === 'moto' ? 'Hero Splendor Plus' : 'White Maruti WagonR VXi',
      plateNumber: city === 'Bengaluru' ? 'KA 03 MN 9284' : city === 'Delhi NCR' ? 'DL 1C AA 3042' : city === 'Mumbai' ? 'MH 02 CR 6120' : 'MH 14 GH 7821',
      companyAffiliation: 'Verified Corporate Commuter',
      phone: '+91 98220 ' + Math.floor(10000 + Math.random() * 90000),
      startOtp: generatedOtp,
      currentLat: pickup.latitude - 0.003,
      currentLng: pickup.longitude - 0.002,
    };

    set({
      currentTripId: tripId,
      rideStatus: 'driver_assigned',
      selectedVehicleTier: tierId,
      rideOtp: generatedOtp,
      activeDriver: driverInfo,
    });

    // 100% Real-time Cloud Firestore Trip Synchronization
    syncRealtimeTrip({
      tripId,
      riderId: user?.id || 'rider_' + Date.now(),
      riderName: user?.name || 'Rider',
      riderPhone: user?.phone || '+91 98200 11001',
      pickup: {
        name: pickup.name,
        address: pickup.address,
        latitude: pickup.latitude,
        longitude: pickup.longitude,
      },
      dropoff: {
        name: dropoff?.name || 'Dropoff Point',
        address: dropoff?.address || '',
        latitude: dropoff?.latitude || pickup.latitude + 0.05,
        longitude: dropoff?.longitude || pickup.longitude + 0.05,
      },
      status: 'driver_assigned',
      tierId,
      fareInr: fare,
      otp: generatedOtp,
      distanceKm: get().tripDistanceKm,
      etaMinutes: get().tripEtaMinutes,
      driver: {
        name: driverInfo.name,
        avatar: driverInfo.avatar,
        rating: driverInfo.rating,
        vehicleModel: driverInfo.vehicleModel,
        plateNumber: driverInfo.plateNumber,
        phone: driverInfo.phone,
        currentLat: driverInfo.currentLat,
        currentLng: driverInfo.currentLng,
        bearing: 0,
        speedKmh: 0,
      },
    }).catch(() => null);
  },

  confirmSharedRideBooking: (ride: {
    tripId: string;
    hostName: string;
    hostPhone?: string;
    vehicleModel?: string;
    fare: number;
  }) => {
    const pickup = get().pickupLocation;
    const user = get().currentUser;
    const driverInfo: ActiveDriverInfo = {
      name: ride.hostName || 'Verified Co-Commuter',
      avatar: '👩‍💼',
      rating: 4.96,
      vehicleModel: ride.vehicleModel || 'White Dzire (Uber)',
      plateNumber: 'Uber / Rapido Shared Ride',
      companyAffiliation: 'Uber & Rapido Shared Commute',
      phone: ride.hostPhone || '+91 98220 14567',
      startOtp: 'UBER',
      currentLat: pickup.latitude - 0.003,
      currentLng: pickup.longitude - 0.002,
    };

    set({
      currentTripId: ride.tripId,
      rideStatus: 'driver_assigned',
      activeDriver: driverInfo,
      activeGroup: {
        id: ride.tripId,
        name: `${ride.hostName}'s Uber Share`,
        status: 'active',
      } as any,
    });

    syncRealtimeTrip({
      tripId: ride.tripId,
      riderId: user?.id || 'rider_' + Date.now(),
      riderName: user?.name || 'Rider',
      riderPhone: user?.phone || '+91 98200 11001',
      pickup: {
        name: pickup.name,
        address: pickup.address,
        latitude: pickup.latitude,
        longitude: pickup.longitude,
      },
      dropoff: {
        name: get().dropoffLocation?.name || 'Dropoff Point',
        address: get().dropoffLocation?.address || '',
        latitude: get().dropoffLocation?.latitude || pickup.latitude + 0.05,
        longitude: get().dropoffLocation?.longitude || pickup.longitude + 0.05,
      },
      status: 'driver_assigned',
      tierId: 'shared_uber',
      fareInr: ride.fare,
      otp: 'UBER',
      distanceKm: get().tripDistanceKm,
      etaMinutes: get().tripEtaMinutes,
      driver: {
        name: driverInfo.name,
        avatar: driverInfo.avatar,
        rating: driverInfo.rating,
        vehicleModel: driverInfo.vehicleModel,
        plateNumber: driverInfo.plateNumber,
        phone: driverInfo.phone,
        currentLat: driverInfo.currentLat,
        currentLng: driverInfo.currentLng,
        bearing: 0,
        speedKmh: 0,
      },
    } as any).catch(() => null);
  },

  startTrip: () => {
    set({ rideStatus: 'in_progress' });
    const tripId = get().currentTripId;
    if (tripId) {
      syncRealtimeTrip({
        tripId,
        status: 'in_progress',
      } as any).catch(() => null);
    }
  },

  completeTrip: () => {
    set({ rideStatus: 'completed' });
    const tripId = get().currentTripId;
    if (tripId) {
      syncRealtimeTrip({
        tripId,
        status: 'completed',
      } as any).catch(() => null);
    }
    // Automatically disable and close the temporary ride group upon ride completion
    const currentGroup = get().activeGroup;
    if (currentGroup) {
      set({
        activeGroup: {
          ...currentGroup,
          status: 'completed',
          is_temporary_closed: true,
          closed_at: new Date().toISOString(),
        },
      });
      closeTemporaryRideGroup(currentGroup.id).catch(() => null);
    }
  },

  resetRideBooking: () => {
    set({ rideStatus: 'idle', currentTripId: null });
  },

  loginWithPhone: async (phone: string, name = 'White Ship Commuter') => {
    set({ isLoading: true });
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const userId = `user_${cleanPhone || 'guest'}`;

    // Read profile from Firestore Cloud if exists
    const existing = await fetchCloudUserProfile(userId);
    const profileUser: User = {
      id: userId,
      phone: `+91 ${cleanPhone}`,
      name: existing?.name || name,
      email: existing?.email || `${cleanPhone}@whiteship.commute`,
      gender: (existing?.gender as any) || 'prefer_not_to_say',
      age: existing?.age,
      profession: existing?.profession || 'Verified Commuter',
      avg_rating: existing?.avgRating || 4.95,
      total_rides: existing?.totalRides || 1,
      is_verified: true,
      preferred_vehicle: 'cab',
    };

    // Save to Firestore Cloud in real time
    await saveCloudUserProfile({
      id: userId,
      phone: `+91 ${cleanPhone}`,
      name: profileUser.name,
      email: profileUser.email,
      age: profileUser.age,
      profession: profileUser.profession,
      gender: profileUser.gender,
      avgRating: profileUser.avg_rating,
      totalRides: profileUser.total_rides,
      isVerified: true,
      preferredVehicle: 'cab',
    });

    set({
      currentUser: profileUser,
      isLoading: false,
    });
  },

  registerUserProfile: async (profile: {
    phone: string;
    name: string;
    email?: string;
    age?: number;
    profession?: string;
    gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  }) => {
    set({ isLoading: true, error: null });
    const cleanPhone = profile.phone.replace(/[^0-9]/g, '');
    const userId = `in_user_${cleanPhone || Date.now()}`;

    const newUser: User = {
      id: userId,
      phone: `+91 ${cleanPhone}`,
      name: profile.name.trim(),
      email: profile.email?.trim() || `${cleanPhone}@whiteship.commute`,
      age: profile.age,
      profession: profile.profession?.trim() || 'Verified Commuter',
      gender: profile.gender || 'prefer_not_to_say',
      avg_rating: 5.0,
      total_rides: 1,
      is_verified: true,
      preferred_vehicle: 'cab',
    };

    try {
      await saveCloudUserProfile({
        id: userId,
        phone: newUser.phone,
        name: newUser.name,
        email: newUser.email,
        age: newUser.age,
        profession: newUser.profession,
        gender: newUser.gender,
        preferredVehicle: 'cab',
        avgRating: newUser.avg_rating,
        totalRides: newUser.total_rides,
        isVerified: true,
      });
    } catch (err) {
      console.warn('Could not save user profile to cloud Firestore:', err);
    }

    set({
      currentUser: newUser,
      isLoading: false,
    });
  },

  logout: () => {
    set({
      currentUser: {
        id: '',
        phone: '',
        name: '',
        email: '',
        age: undefined,
        profession: '',
        gender: 'prefer_not_to_say',
        avg_rating: 5.0,
        total_rides: 0,
        is_verified: false,
        preferred_vehicle: 'cab',
      },
    });
  },

  loginDemoUser: async (name = 'Verified Commuter') => {
    await get().loginWithPhone('9820011001', name);
  },

  fetchProfile: async () => {
    try {
      const user = await api.getProfile();
      set({ currentUser: user });
    } catch (e: any) {
      console.log('Using local profile fallback:', e.message);
    }
  },

  createJourney: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const journey = await api.createJourney(data);
      set((state) => ({
        activeJourney: journey,
        myJourneys: [journey, ...state.myJourneys],
        isLoading: false,
      }));
      get().searchMatches(journey.id);
      return journey;
    } catch (e: any) {
      const mockJourney: Journey = {
        id: 'journey_' + Date.now(),
        user_id: get().currentUser?.id || 'demo_user',
        ...data,
        status: 'pending',
        solo_fare_estimate_inr: 220,
        created_at: new Date().toISOString(),
      };
      set((state) => ({
        activeJourney: mockJourney,
        myJourneys: [mockJourney, ...state.myJourneys],
        isLoading: false,
      }));
      return mockJourney;
    }
  },

  fetchMyJourneys: async () => {
    try {
      const list = await api.listMyJourneys();
      if (list && list.length > 0) {
        set({ myJourneys: list });
      }
    } catch (e: any) {
      console.log('Using fallback journeys:', e.message);
    }
  },

  searchMatches: async (journeyId: string) => {
    set({ isLoading: true });
    try {
      const matches = await api.discoverMatches(journeyId);
      set({ discoveredMatches: matches, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  selectMatch: (match) => {
    set({ selectedMatch: match });
  },

  formGroupFromMatch: async (match: MatchResult) => {
    set({ isLoading: true });
    try {
      const group = await api.createGroup({ match_id: match.id, name: 'Pan-India Corporate Pool' });
      set({ activeGroup: group, isLoading: false });
      return group;
    } catch {
      const mockGroup: RideGroup = {
        id: 'group_' + Date.now(),
        name: 'Corporate Commute Pool',
        match_id: match.id,
        status: 'forming',
        max_members: 4,
        created_at: new Date().toISOString(),
      };
      set({ activeGroup: mockGroup, isLoading: false });
      return mockGroup;
    }
  },

  loadGroupDetails: async (groupId: string) => {
    try {
      const [members, messages, fare] = await Promise.all([
        api.getGroupMembers(groupId).catch(() => []),
        api.getChatMessages(groupId).catch(() => []),
        api.getFareEstimate(groupId).catch(() => null),
      ]);
      set({
        groupMembers: members,
        chatMessages: messages.length ? messages : get().chatMessages,
        fareSummary: fare || get().fareSummary,
      });
    } catch (e: any) {
      console.log('Using cached group details:', e.message);
    }
  },

  sendChatMessage: async (content: string) => {
    // Ephemeral check: Temporary groups automatically disable messaging once the ride is completed
    const isCompleted =
      get().rideStatus === 'completed' ||
      get().activeGroup?.status === 'completed' ||
      Boolean(get().activeGroup?.is_temporary_closed);
    if (isCompleted) {
      console.warn('Temporary ride group is closed. Messaging is disabled after ride completion.');
      return;
    }
    const currentGroup = get().activeGroup;
    const user = get().currentUser;
    const newMsg: ChatMessage = {
      id: 'msg_' + Date.now(),
      group_id: currentGroup?.id || 'demo_group',
      sender_id: user?.id || 'self',
      sender_name: user?.name || 'Verified Commuter',
      message_type: 'text',
      content,
      sent_at: new Date().toISOString(),
    };
    set((state) => ({
      chatMessages: [...state.chatMessages, newMsg],
    }));
    realtimeService.broadcastChat(newMsg);

    // Sync to Firebase Firestore real-time collection (free tier)
    sendFirestoreChatMessage(currentGroup?.id || 'white_ship_corridor', {
      senderId: user?.id || 'self',
      senderName: user?.name || 'Verified Commuter',
      text: content,
    }).catch(() => null);
    if (currentGroup?.id) {
      try {
        await api.sendChatMessage(currentGroup.id, content);
      } catch (e) {
        // optimistically kept
      }
    }
  },

  triggerSos: async (message?: string) => {
    try {
      const loc = get().pickupLocation;
      realtimeService.broadcastLocation({
        latitude: loc.latitude,
        longitude: loc.longitude,
        speedKmh: 0,
        bearing: 0,
      });
      await api.triggerSos({
        group_id: get().activeGroup?.id,
        lat: loc.latitude,
        lng: loc.longitude,
        message: message || 'EMERGENCY SOS: Panic signal from White Ship Pan-India Mobility App',
      });

      // Automatically dispatch live tracking emergency alert to all saved emergency contacts
      const contacts = get().emergencyContacts;
      if (contacts && contacts.length > 0) {
        const phoneNumbers = contacts.map((c) => c.phone);
        const liveCoords = get().userLiveLocation || loc;
        const trackingUrl = `http://192.168.0.105:8080/track.html?tripId=sos-${Date.now()}&lat=${liveCoords.latitude}&lng=${liveCoords.longitude}&name=${encodeURIComponent(get().currentUser?.name || 'Commuter')}&city=${encodeURIComponent(get().selectedCity?.name || 'Pan-India')}&speed=0`;
        const userName = get().currentUser?.name || 'Commuter';
        const userCity = get().selectedCity?.name || 'Pan-India';
        await sendEmergencySms(phoneNumbers, trackingUrl, userName, userCity, liveCoords);
      }
    } catch (e) {
      console.log('Local SOS triggered:', e);
    }
  },

  fetchSavings: async () => {
    try {
      const savings = await api.getSavingsSummary();
      set({ savingsData: savings });
    } catch (e) {
      // keep default
    }
  },

  fetchCommunities: async () => {
    try {
      const list = await api.listCommunities();
      if (list && list.length > 0) {
        set({ communities: list });
      }
    } catch (e) {
      // keep default
    }
  },
}));
