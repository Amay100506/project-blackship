/**
 * Firebase Client Configuration and Firestore Real-time Service for White Ship.
 * Connected to Firebase project: black-ship-97637
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  initializeFirestore,
  getFirestore,
  collection,
  query,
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

export interface FirebaseChatMessage {
  id?: string;
  groupId: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: any;
  avatar?: string;
}

/**
 * Real-time listener for ride group messages.
 * Automatically receives live updates whenever any co-rider sends a message.
 */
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
        snapshot.forEach((doc) => {
          const data = doc.data();
          messages.push({
            id: doc.id,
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
    console.warn('[Firebase Firestore] Failed to initialize listener:', err);
    if (onError) onError(err);
    return () => {};
  }
}

/**
 * Send an instant chat message to the ride group in Firestore.
 */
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
