/**
 * Firebase Client Configuration and Firestore Real-time Service for White Ship.
 * Connected to Firebase project: black-ship-97637
 * Provides 100% Real-Time Cloud Synchronization for:
 * 1. Live Chat Messaging
 * 2. Active Trip Telemetry & Live Driver/Rider GPS Tracking
 * 3. Real-time Ride Requests & Match Discovery
 * 4. User Profiles & Cloud Session Persistence
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  initializeFirestore,
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  addDoc,
  serverTimestamp,
  Firestore,
  Unsubscribe,
} from 'firebase/firestore';

// Credentials extracted from mobile/google-services.json
export const firebaseConfig = {
  apiKey: 'AIzaSyCrH7BNB8-01lGWNJWZIEyAjMl5z7kCqOA',
  authDomain: 'black-ship-97637.firebaseapp.com',
  projectId: 'black-ship-97637',
  storageBucket: 'black-ship-97637.firebasestorage.app',
  messagingSenderId: '958636226925',
  appId: '1:958636226925:android:f26943445097147f28c264',
};

// Initialize Firebase App singleton
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore with long polling resilience for React Native Android / iOS networks
let db: Firestore;
try {
  db = initializeFirestore(app, {
    experimentalForceLongPolling: true,
  });
} catch {
  db = getFirestore(app);
}

export { app, db };

// ==========================================
// 1. LIVE CHAT ENGINE
// ==========================================
export interface FirebaseChatMessage {
  id?: string;
  groupId: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: any;
  avatar?: string;
}

export function subscribeToRideGroupChat(
  groupId: string,
  onMessagesReceived: (messages: FirebaseChatMessage[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  try {
    const messagesCollection = collection(db, 'ride_groups', groupId, 'messages');
    const q = query(messagesCollection, orderBy('timestamp', 'asc'), limit(100));

    return onSnapshot(
      q,
      (snapshot) => {
        const messages: FirebaseChatMessage[] = [];
        snapshot.forEach((d) => {
          const data = d.data();
          messages.push({
            id: d.id,
            groupId,
            senderId: data.senderId || data.sender_id || '',
            senderName: data.senderName || data.sender_name || 'Commuter',
            text: data.text || data.content || '',
            timestamp: data.timestamp?.toDate ? data.timestamp.toDate() : new Date(),
            avatar: data.avatar,
          });
        });
        onMessagesReceived(messages);
      },
      (error) => {
        console.warn('[Firebase Firestore] Chat subscription error:', error);
        if (onError) onError(error);
      }
    );
  } catch (err: any) {
    console.warn('[Firebase Firestore] Failed to initialize chat listener:', err);
    if (onError) onError(err);
    return () => {};
  }
}

export async function sendFirestoreChatMessage(
  groupId: string,
  message: {
    senderId: string;
    senderName: string;
    text: string;
    avatar?: string;
  }
): Promise<string | null> {
  try {
    // 1. Guard check: Reject message if temporary ride group has completed / closed
    const groupDocRef = doc(db, 'ride_groups', groupId);
    const groupSnap = await getDoc(groupDocRef);
    if (groupSnap.exists()) {
      const data = groupSnap.data();
      if (data.status === 'completed' || data.is_temporary_closed) {
        console.warn('[Firebase Firestore] Temporary group is closed. Message rejected under DPDP compliance.');
        return null;
      }
    }

    const messagesCollection = collection(db, 'ride_groups', groupId, 'messages');
    const docRef = await addDoc(messagesCollection, {
      senderId: message.senderId,
      senderName: message.senderName,
      text: message.text,
      avatar: message.avatar || '',
      timestamp: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.warn('[Firebase Firestore] Error sending chat message:', error);
    return null;
  }
}

/**
 * Automatically archives and closes a temporary ride group upon ride completion.
 * Disables any further messaging to uphold DPDP Act privacy.
 */
export async function closeTemporaryRideGroup(groupId: string): Promise<boolean> {
  try {
    const groupDocRef = doc(db, 'ride_groups', groupId);
    await setDoc(
      groupDocRef,
      {
        status: 'completed',
        is_temporary_closed: true,
        closedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (error) {
    console.warn('[Firebase Firestore] Error closing temporary ride group:', error);
    return false;
  }
}

/**
 * Listen for real-time lifecycle status of a temporary ride group.
 * Notifies all co-riders immediately when the ride completes so the group chat is auto-disabled.
 */
export function subscribeToRideGroupStatus(
  groupId: string,
  onStatusChange: (status: { status?: string; is_temporary_closed?: boolean; closedAt?: any }) => void
): Unsubscribe {
  try {
    const groupDocRef = doc(db, 'ride_groups', groupId);
    return onSnapshot(groupDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        onStatusChange({
          status: data.status,
          is_temporary_closed: data.is_temporary_closed,
          closedAt: data.closedAt,
        });
      }
    });
  } catch (err) {
    console.warn('[Firebase Firestore] Group status subscription error:', err);
    return () => {};
  }
}

// ==========================================
// 2. REAL-TIME ACTIVE TRIP & TELEMETRY STREAM
// ==========================================
export interface RealtimeTripDocument {
  tripId: string;
  riderId: string;
  riderName: string;
  riderPhone: string;
  pickup: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
  };
  dropoff: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
  };
  status: 'searching' | 'driver_assigned' | 'in_progress' | 'completed' | 'cancelled';
  tierId: string;
  fareInr: number;
  otp: string;
  distanceKm: number;
  etaMinutes: number;
  driver?: {
    name: string;
    avatar: string;
    rating: number;
    vehicleModel: string;
    plateNumber: string;
    phone: string;
    currentLat: number;
    currentLng: number;
    bearing: number;
    speedKmh: number;
  };
  updatedAt?: any;
}

/**
 * Creates or updates a live trip document in Firestore.
 */
export async function syncRealtimeTrip(trip: RealtimeTripDocument): Promise<boolean> {
  try {
    const tripRef = doc(db, 'active_trips', trip.tripId);
    await setDoc(
      tripRef,
      {
        ...trip,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('[Firebase Firestore] Error syncing realtime trip:', err);
    return false;
  }
}

/**
 * Subscribes to real-time changes on an active trip.
 */
export function subscribeToRealtimeTrip(
  tripId: string,
  onTripUpdated: (trip: RealtimeTripDocument) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  try {
    const tripRef = doc(db, 'active_trips', tripId);
    return onSnapshot(
      tripRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as RealtimeTripDocument;
          onTripUpdated(data);
        }
      },
      (error) => {
        console.warn(`[Firebase Firestore] Error listening to trip ${tripId}:`, error);
        if (onError) onError(error);
      }
    );
  } catch (err: any) {
    console.warn(`[Firebase Firestore] Failed to subscribe to trip ${tripId}:`, err);
    if (onError) onError(err);
    return () => {};
  }
}

/**
 * Streams live GPS hardware telemetry (lat, lng, speed, bearing) to Firestore trip doc.
 * Uses setDoc with merge: true so the trip document is automatically initialized if not existing.
 */
export async function streamDriverTelemetryToFirestore(
  tripId: string,
  telemetry: {
    latitude: number;
    longitude: number;
    bearing: number;
    speedKmh: number;
  }
): Promise<void> {
  try {
    const tripRef = doc(db, 'active_trips', tripId);
    await setDoc(
      tripRef,
      {
        driver: {
          currentLat: telemetry.latitude,
          currentLng: telemetry.longitude,
          bearing: telemetry.bearing,
          speedKmh: telemetry.speedKmh,
        },
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('[Firebase Firestore] Telemetry update failed:', err);
  }
}

/**
 * Streams real-time commuter live GPS telemetry to live_tracking collection.
 * Powers the web tracking radar link (track.html) opened by friends & family.
 */
export async function streamLiveLocationToFirestore(
  trackingId: string,
  telemetry: {
    latitude: number;
    longitude: number;
    bearing: number;
    speedKmh: number;
    accuracy?: number | null;
    riderName?: string;
    city?: string;
    status?: string;
  }
): Promise<void> {
  try {
    const trackRef = doc(db, 'live_tracking', trackingId);
    await setDoc(
      trackRef,
      {
        ...telemetry,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('[Firebase Firestore] Live tracking stream error:', err);
  }
}

// ==========================================
// 3. REAL-TIME USER PROFILES & CLOUD PERSISTENCE
// ==========================================
export interface CloudUserProfile {
  id: string;
  phone: string;
  name: string;
  email?: string;
  age?: number;
  profession?: string;
  gender?: string;
  preferredVehicle?: string;
  avgRating: number;
  totalRides: number;
  isVerified: boolean;
  createdAt?: any;
  lastActiveAt?: any;
}

/**
 * Saves or updates a user profile directly in Firestore Cloud.
 */
export async function saveCloudUserProfile(profile: CloudUserProfile): Promise<boolean> {
  try {
    const userRef = doc(db, 'users', profile.id);
    await setDoc(
      userRef,
      {
        ...profile,
        lastActiveAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('[Firebase Firestore] Error saving cloud user profile:', err);
    return false;
  }
}

/**
 * Fetches an existing user profile from Firestore Cloud.
 */
export async function fetchCloudUserProfile(userId: string): Promise<CloudUserProfile | null> {
  try {
    const userRef = doc(db, 'users', userId);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as CloudUserProfile;
    }
    return null;
  } catch (err) {
    console.warn('[Firebase Firestore] Error reading user profile:', err);
    return null;
  }
}

// ==========================================
// 4. REAL-TIME POOLING & RIDE REQUEST MATCHING
// ==========================================
export interface CloudRideRequest {
  id: string;
  riderId: string;
  riderName: string;
  pickupName: string;
  dropoffName: string;
  city: string;
  seats: number;
  fareInr: number;
  status: 'open' | 'matched' | 'cancelled';
  createdAt?: any;
}

export interface CloudSharedRide {
  id: string;
  hostUserId: string;
  hostName: string;
  hostPhone: string;
  hostGender: string;
  hostRating: number;
  hostOrg: string;
  city: string;
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  destinationAddress: string;
  destinationLat: number;
  destinationLng: number;
  vehicleCategory: 'car' | 'cab' | 'auto' | 'bike';
  vehicleModel: string;
  seatsOpen: number;
  totalSeats: number;
  departureTimeText: string;
  notes?: string;
  sharedFareInr: number;
  soloFareInr: number;
  detourMin: number;
  matchScore: number;
  status: 'open' | 'booked' | 'in_progress' | 'completed' | 'cancelled';
  tripId?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface CloudJoinRequest {
  id: string;
  rideId: string;
  hostUserId: string;
  hostName: string;
  passengerUserId: string;
  passengerName: string;
  passengerPhone: string;
  passengerGender: string;
  passengerRating: number;
  pickupAddress: string;
  destinationAddress: string;
  seatsRequested: number;
  sharedFareInr: number;
  status: 'pending' | 'accepted' | 'declined';
  tripId: string;
  createdAt?: any;
  respondedAt?: any;
}

export async function publishSharedRideToCloud(ride: CloudSharedRide): Promise<boolean> {
  try {
    const rideRef = doc(db, 'shared_rides', ride.id);
    await setDoc(rideRef, {
      ...ride,
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('[Firebase Firestore] Error publishing shared ride:', err);
    return false;
  }
}

export function subscribeToActiveSharedRides(
  city: string,
  isWomenOnly: boolean,
  onRidesUpdated: (rides: CloudSharedRide[]) => void
): Unsubscribe {
  try {
    const colRef = collection(db, 'shared_rides');
    const q = query(
      colRef,
      where('status', '==', 'open'),
      limit(50)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const list: CloudSharedRide[] = [];
        snapshot.forEach((d) => {
          const data = d.data() as CloudSharedRide;
          // Filter by city if matching (case-insensitive) or universal
          const cityMatches =
            !city ||
            !data.city ||
            data.city.toLowerCase() === city.toLowerCase() ||
            city.toLowerCase().includes(data.city.toLowerCase());

          // Filter for Women-Only corridor
          const genderMatches = !isWomenOnly || data.hostGender === 'female';

          if (cityMatches && genderMatches) {
            list.push({ ...data, id: d.id });
          }
        });
        onRidesUpdated(list);
      },
      (err) => {
        console.warn('[Firebase Firestore] Error listening to shared rides:', err);
      }
    );
  } catch (err) {
    console.warn('[Firebase Firestore] Failed to subscribe to shared rides:', err);
    return () => {};
  }
}

/**
 * Passenger sends a request to join an Uber/Rapido share.
 */
export async function sendRideJoinRequestToCloud(req: CloudJoinRequest): Promise<boolean> {
  try {
    const reqRef = doc(db, 'ride_join_requests', req.id);
    await setDoc(reqRef, {
      ...req,
      status: 'pending',
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('[Firebase Firestore] Error sending join request:', err);
    return false;
  }
}

/**
 * Ride Host listens for real-time incoming join requests for their Uber share.
 */
export function subscribeToIncomingJoinRequests(
  hostUserId: string,
  onRequestsUpdated: (requests: CloudJoinRequest[]) => void
): Unsubscribe {
  if (!hostUserId) return () => {};
  try {
    const colRef = collection(db, 'ride_join_requests');
    const q = query(
      colRef,
      where('hostUserId', '==', hostUserId),
      where('status', '==', 'pending'),
      limit(10)
    );
    return onSnapshot(q, (snapshot) => {
      const list: CloudJoinRequest[] = [];
      snapshot.forEach((d) => {
        list.push({ ...(d.data() as CloudJoinRequest), id: d.id });
      });
      onRequestsUpdated(list);
    });
  } catch (err) {
    console.warn('[Firebase Firestore] Failed to subscribe to incoming join requests:', err);
    return () => {};
  }
}

/**
 * Passenger listens for Host's accept/decline decision.
 */
export function subscribeToJoinRequestStatus(
  requestId: string,
  onDecision: (req: CloudJoinRequest) => void
): Unsubscribe {
  if (!requestId) return () => {};
  try {
    const reqRef = doc(db, 'ride_join_requests', requestId);
    return onSnapshot(reqRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data() as CloudJoinRequest;
        onDecision({ ...data, id: snap.id });
      }
    });
  } catch (err) {
    console.warn('[Firebase Firestore] Failed to subscribe to request status:', err);
    return () => {};
  }
}

/**
 * Ride Host responds (Accept / Decline) to a join request.
 */
export async function respondToJoinRequestInCloud(
  requestId: string,
  rideId: string,
  decision: 'accepted' | 'declined',
  seatsRequested = 1
): Promise<boolean> {
  try {
    const reqRef = doc(db, 'ride_join_requests', requestId);
    await setDoc(
      reqRef,
      {
        status: decision,
        respondedAt: serverTimestamp(),
      },
      { merge: true }
    );

    if (decision === 'accepted' && rideId) {
      const rideRef = doc(db, 'shared_rides', rideId);
      const rideSnap = await getDoc(rideRef);
      if (rideSnap.exists()) {
        const currentSeats = rideSnap.data()?.seatsOpen || 1;
        const remaining = Math.max(0, currentSeats - seatsRequested);
        await setDoc(
          rideRef,
          {
            seatsOpen: remaining,
            status: remaining <= 0 ? 'booked' : 'open',
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
    }
    return true;
  } catch (err) {
    console.warn('[Firebase Firestore] Error responding to join request:', err);
    return false;
  }
}

export async function publishRideRequestToCloud(req: CloudRideRequest): Promise<boolean> {
  try {
    const reqRef = doc(db, 'ride_requests', req.id);
    await setDoc(reqRef, {
      ...req,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('[Firebase Firestore] Error publishing ride request:', err);
    return false;
  }
}

export function subscribeToLiveRideRequests(
  city: string,
  onRequestsUpdated: (requests: CloudRideRequest[]) => void
): Unsubscribe {
  try {
    const colRef = collection(db, 'ride_requests');
    const q = query(
      colRef,
      where('city', '==', city),
      where('status', '==', 'open'),
      limit(20)
    );
    return onSnapshot(q, (snapshot) => {
      const list: CloudRideRequest[] = [];
      snapshot.forEach((d) => {
        list.push({ id: d.id, ...(d.data() as any) });
      });
      onRequestsUpdated(list);
    });
  } catch (err) {
    console.warn('[Firebase Firestore] Failed to subscribe to ride requests:', err);
    return () => {};
  }
}
