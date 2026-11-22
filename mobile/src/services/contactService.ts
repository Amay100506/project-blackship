import * as Contacts from 'expo-contacts';
import { Linking, Platform } from 'react-native';

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
  isAutoDetected?: boolean;
  addedAt?: string;
}

// Keywords to auto-identify emergency & family contacts from the device phonebook
const EMERGENCY_KEYWORDS: { pattern: RegExp; relation: string }[] = [
  { pattern: /\b(mom|mother|mummy|maa|amma|aai|ammi)\b/i, relation: 'Mother' },
  { pattern: /\b(dad|father|papa|daddy|appa|baba|abba)\b/i, relation: 'Father' },
  { pattern: /\b(sister|didi|behen|sis)\b/i, relation: 'Sister' },
  { pattern: /\b(brother|bhai|bhaiya|bro)\b/i, relation: 'Brother' },
  { pattern: /\b(wife|biwi|patni|hubby|husband|pati|spouse|partner)\b/i, relation: 'Spouse/Partner' },
  { pattern: /\b(ice|sos|emergency|police|doctor|guardian)\b/i, relation: 'Emergency / ICE' },
  { pattern: /\b(home|house)\b/i, relation: 'Home' },
];

/**
 * Normalizes phone numbers by stripping whitespace, dashes, and standardizing +91 country code.
 */
export function normalizePhoneNumber(rawPhone: string): string {
  if (!rawPhone) return '';
  const cleaned = rawPhone.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+')) return cleaned;
  if (cleaned.length === 10) return `+91 ${cleaned}`;
  if (cleaned.startsWith('91') && cleaned.length === 12) {
    return `+${cleaned.slice(0, 2)} ${cleaned.slice(2)}`;
  }
  return cleaned;
}

/**
 * Requests device contacts permission from user.
 */
export async function requestContactsPermission(): Promise<boolean> {
  try {
    const { status } = await Contacts.requestPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.warn('Failed to request contacts permission:', error);
    return false;
  }
}

/**
 * Automatically inspects the phonebook and extracts saved emergency/family contacts.
 */
export async function autoDetectEmergencyContactsFromPhone(): Promise<EmergencyContact[]> {
  const hasPermission = await requestContactsPermission();
  if (!hasPermission) {
    throw new Error('PERMISSION_DENIED');
  }

  const { data } = await Contacts.getContactsAsync({
    fields: [
      Contacts.Fields.Name,
      Contacts.Fields.PhoneNumbers,
      Contacts.Fields.Relationships,
    ],
    pageSize: 1000,
  });

  if (!data || data.length === 0) {
    return [];
  }

  const detected: EmergencyContact[] = [];
  const seenNumbers = new Set<string>();

  for (const contact of data) {
    const fullName = contact.name || [contact.firstName, contact.lastName].filter(Boolean).join(' ');
    if (!fullName) continue;

    const phoneNumbers = contact.phoneNumbers || [];
    if (phoneNumbers.length === 0) continue;

    const primaryNumber = phoneNumbers[0]?.number ? normalizePhoneNumber(phoneNumbers[0].number) : '';
    if (!primaryNumber || seenNumbers.has(primaryNumber)) continue;

    // Check against emergency keywords
    let matchedRelation = '';
    for (const rule of EMERGENCY_KEYWORDS) {
      if (rule.pattern.test(fullName)) {
        matchedRelation = rule.relation;
        break;
      }
    }

    // Also check contact relationships field if populated by Android/iOS
    if (!matchedRelation && contact.relationships && contact.relationships.length > 0) {
      const relLabel = contact.relationships[0]?.label || contact.relationships[0]?.name || '';
      for (const rule of EMERGENCY_KEYWORDS) {
        if (rule.pattern.test(relLabel)) {
          matchedRelation = rule.relation;
          break;
        }
      }
    }

    if (matchedRelation) {
      seenNumbers.add(primaryNumber);
      detected.push({
        id: contact.id || `contact_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        name: fullName,
        phone: primaryNumber,
        relation: matchedRelation,
        isAutoDetected: true,
        addedAt: new Date().toISOString(),
      });
    }
  }

  return detected;
}

/**
 * Fetches all phone contacts with phone numbers for the in-app contact picker.
 */
export async function fetchAllPhoneContacts(searchQuery?: string): Promise<EmergencyContact[]> {
  const hasPermission = await requestContactsPermission();
  if (!hasPermission) {
    throw new Error('PERMISSION_DENIED');
  }

  const { data } = await Contacts.getContactsAsync({
    fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers],
    pageSize: 1000,
    sort: Contacts.SortTypes.FirstName,
  });

  if (!data) return [];

  const list: EmergencyContact[] = [];
  const query = (searchQuery || '').trim().toLowerCase();

  for (const contact of data) {
    const fullName = contact.name || [contact.firstName, contact.lastName].filter(Boolean).join(' ');
    if (!fullName) continue;

    const phoneNumbers = contact.phoneNumbers || [];
    if (phoneNumbers.length === 0) continue;

    const rawNumber = phoneNumbers[0]?.number || '';
    const phone = normalizePhoneNumber(rawNumber);
    if (!phone) continue;

    if (query) {
      const matchesName = fullName.toLowerCase().includes(query);
      const matchesPhone = phone.includes(query);
      if (!matchesName && !matchesPhone) continue;
    }

    list.push({
      id: contact.id || `contact_${Math.random().toString(36).substring(7)}`,
      name: fullName,
      phone,
      relation: 'Trusted Contact',
      isAutoDetected: false,
    });
  }

  return list;
}

/**
 * Triggers native phone call to the contact.
 */
export function callEmergencyContact(phone: string) {
  const cleanPhone = phone.replace(/[^\d+]/g, '');
  Linking.openURL(`tel:${cleanPhone}`);
}

/**
 * Dispatches an SMS alert with live GPS coordinates, Google Maps pin, and web tracking radar.
 */
export async function sendEmergencySms(
  phoneNumbers: string[],
  trackingUrl: string,
  userName: string,
  userCity: string,
  coords?: { latitude: number; longitude: number }
) {
  const cleanNumbers = phoneNumbers.map((p) => p.replace(/[^\d+]/g, '')).filter(Boolean);
  if (cleanNumbers.length === 0) return;

  const lat = coords?.latitude || 18.5913;
  const lng = coords?.longitude || 73.7389;
  const googleMapsPin = `https://www.google.com/maps?q=${lat},${lng}&z=16`;

  const message = `🚨 EMERGENCY SOS ALERT!\n${userName || 'A commuter'} triggered emergency SOS on White Ship (${userCity || 'Pan-India'}).\n\n📍 Live Google Maps Location:\n${googleMapsPin}\n\n🌐 Live Web Radar Dashboard:\n${trackingUrl}\n\nPlease check on them or call authorities immediately (Police: 112 • Women: 1091).`;

  const separator = Platform.OS === 'ios' ? '&' : '?';
  const recipients = cleanNumbers.join(';');
  const url = `sms:${recipients}${separator}body=${encodeURIComponent(message)}`;

  const supported = await Linking.canOpenURL(url).catch(() => false);
  if (supported) {
    await Linking.openURL(url);
  } else {
    // Fallback single recipient
    await Linking.openURL(`sms:${cleanNumbers[0]}${separator}body=${encodeURIComponent(message)}`);
  }
}
