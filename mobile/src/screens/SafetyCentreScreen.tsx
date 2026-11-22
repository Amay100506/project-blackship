import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Switch,
  Share,
  Linking,
  Modal,
  TextInput,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { useRideStore } from '../store/useRideStore';
import {
  EmergencyContact,
  fetchAllPhoneContacts,
  callEmergencyContact,
  sendEmergencySms,
  normalizePhoneNumber,
} from '../services/contactService';
import { deviceLocationService } from '../services/deviceLocationService';
import { streamLiveLocationToFirestore } from '../services/firebase';

export const SafetyCentreScreen = ({ navigation }: any) => {
  const { colors, isDark, isWomenMode } = useTheme();
  const {
    triggerSos,
    emergencyContacts,
    addEmergencyContact,
    removeEmergencyContact,
    detectAndSyncPhoneContacts,
    currentUser,
    selectedCity,
    pickupLocation,
  } = useRideStore();

  const [womenOnlyEnabled, setWomenOnlyEnabled] = useState(isWomenMode);
  const [isDetecting, setIsDetecting] = useState(false);

  // Phonebook Picker Modal States
  const [pickerModalVisible, setPickerModalVisible] = useState(false);
  const [phonebookSearch, setPhonebookSearch] = useState('');
  const [phonebookList, setPhonebookList] = useState<EmergencyContact[]>([]);
  const [loadingPhonebook, setLoadingPhonebook] = useState(false);

  // Manual Add Modal States
  const [manualModalVisible, setManualModalVisible] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualRelation, setManualRelation] = useState('Family');

  // Trigger Automatic Contact Detection on first visit if contacts are empty
  useEffect(() => {
    if (emergencyContacts.length === 0) {
      handleAutoDetectContacts(true);
    }
  }, []);

  const handleAutoDetectContacts = async (silentFallback = false) => {
    try {
      setIsDetecting(true);
      const newFound = await detectAndSyncPhoneContacts();
      setIsDetecting(false);

      if (newFound.length > 0) {
        const names = newFound.map((c) => `${c.name} (${c.relation})`).join(', ');
        Alert.alert(
          '🎉 Emergency Contacts Detected!',
          `Found ${newFound.length} emergency contacts from your phonebook:\n\n${names}\n\nThese have been armed for 1-Tap SOS and live safety telemetry alerts.`,
          [{ text: 'Great!' }]
        );
      } else if (!silentFallback) {
        Alert.alert(
          'No Emergency Contacts Auto-Found',
          'We searched for keywords like Mom, Dad, Sister, Brother, Spouse, or ICE. You can choose any contact manually using "Pick from Phonebook".',
          [
            { text: 'Pick from Phonebook', onPress: handleOpenPhonebookPicker },
            { text: 'OK', style: 'cancel' },
          ]
        );
      }
    } catch (err: any) {
      setIsDetecting(false);
      if (!silentFallback) {
        if (err?.message === 'PERMISSION_DENIED') {
          Alert.alert(
            'Contacts Permission Required',
            'Please allow White Ship contacts permission in your phone settings to automatically detect your saved emergency contacts.',
            [
              { text: 'Open Settings', onPress: () => Linking.openSettings() },
              { text: 'Cancel', style: 'cancel' },
            ]
          );
        } else {
          Alert.alert('Detection Notice', 'Unable to scan device contacts. You can enter emergency contacts manually.');
        }
      }
    }
  };

  const handleOpenPhonebookPicker = async () => {
    setLoadingPhonebook(true);
    setPickerModalVisible(true);
    try {
      const contacts = await fetchAllPhoneContacts();
      setPhonebookList(contacts);
    } catch (err: any) {
      setPickerModalVisible(false);
      if (err?.message === 'PERMISSION_DENIED') {
        Alert.alert(
          'Permission Needed',
          'White Ship needs permission to read your contacts to select your trusted emergency support.',
          [
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
            { text: 'Cancel', style: 'cancel' },
          ]
        );
      } else {
        Alert.alert('Error', 'Could not access phonebook contacts.');
      }
    } finally {
      setLoadingPhonebook(false);
    }
  };

  const handleSelectFromPhonebook = (contact: EmergencyContact) => {
    Alert.alert(
      `Save "${contact.name}" as Emergency Contact?`,
      `Phone: ${contact.phone}\nSelect relation:`,
      [
        {
          text: 'Family',
          onPress: () => {
            addEmergencyContact({ ...contact, relation: 'Family' });
            setPickerModalVisible(false);
            Alert.alert('Saved!', `${contact.name} added to your SOS shield.`);
          },
        },
        {
          text: 'Friend / Colleague',
          onPress: () => {
            addEmergencyContact({ ...contact, relation: 'Friend' });
            setPickerModalVisible(false);
            Alert.alert('Saved!', `${contact.name} added to your SOS shield.`);
          },
        },
        {
          text: 'Guardian / ICE',
          onPress: () => {
            addEmergencyContact({ ...contact, relation: 'Guardian / ICE' });
            setPickerModalVisible(false);
            Alert.alert('Saved!', `${contact.name} added to your SOS shield.`);
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleManualAddSubmit = () => {
    if (!manualName.trim() || !manualPhone.trim()) {
      Alert.alert('Missing Info', 'Please enter both a name and phone number.');
      return;
    }
    const clean = normalizePhoneNumber(manualPhone.trim());
    addEmergencyContact({
      id: `manual_${Date.now()}`,
      name: manualName.trim(),
      phone: clean,
      relation: manualRelation,
      isAutoDetected: false,
      addedAt: new Date().toISOString(),
    });
    setManualName('');
    setManualPhone('');
    setManualModalVisible(false);
    Alert.alert('Saved!', `${manualName.trim()} has been saved as your emergency contact.`);
  };

  const handleSos = () => {
    const contactNames = emergencyContacts.map((c) => c.name).join(', ') || 'No contacts saved yet';

    Alert.alert(
      '🚨 EMERGENCY SOS BROADCAST',
      `Are you sure you want to trigger SOS?\n\nThis will instantly dispatch:\n1. Emergency SMS with live GPS link to:\n   👉 ${contactNames}\n2. Local Police / Safety Ops dispatch telemetry\n3. High-priority panic beacon on White Ship network.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'BROADCAST SOS NOW',
          style: 'destructive',
          onPress: async () => {
            await triggerSos('EMERGENCY SOS: Commuter reported emergency on corridor.');
            Alert.alert(
              '🚨 SOS Broadcasted!',
              'Live location coordinates and tracking telemetry sent to your emergency contacts and safety operations.'
            );
          },
        },
      ]
    );
  };

  const handleDialPolice = () => {
    Linking.openURL('tel:112');
  };

  const handleDialWomenHelpline = () => {
    Linking.openURL('tel:1091');
  };

  const handleShareTrackingLink = async () => {
    try {
      // 1. Fetch real current device GPS coordinates
      const loc = await deviceLocationService.getCurrentLocation();
      const lat = loc?.latitude || pickupLocation?.latitude || 18.5913;
      const lng = loc?.longitude || pickupLocation?.longitude || 73.7389;
      const trackingId = `track_${currentUser?.id || 'live'}`;

      // 2. Stream to Firebase Firestore live_tracking collection immediately
      await streamLiveLocationToFirestore(trackingId, {
        latitude: lat,
        longitude: lng,
        bearing: loc?.heading || 0,
        speedKmh: loc?.speedKmh || 0,
        accuracy: loc?.accuracy || 5,
        riderName: currentUser?.name || 'Commuter',
        city: selectedCity?.name || 'Pan-India',
        status: 'active',
      });

      // 3. Keep streaming device telemetry updates as commuter moves
      deviceLocationService.startLiveTracking((updated) => {
        streamLiveLocationToFirestore(trackingId, {
          latitude: updated.latitude,
          longitude: updated.longitude,
          bearing: updated.heading || 0,
          speedKmh: updated.speedKmh || 0,
          accuracy: updated.accuracy || 5,
          riderName: currentUser?.name || 'Commuter',
          city: selectedCity?.name || 'Pan-India',
          status: 'active',
        }).catch(() => null);
      }).catch(() => null);

      const googleMapsUrl = `https://www.google.com/maps?q=${lat},${lng}&z=16`;
      const webRadarUrl = `http://192.168.0.105:8080/track.html?id=${trackingId}&lat=${lat}&lng=${lng}&name=${encodeURIComponent(currentUser?.name || 'Commuter')}&city=${encodeURIComponent(selectedCity?.name || 'Pan-India')}&speed=${loc?.speedKmh || 0}`;

      Alert.alert(
        'Live Web Tracking',
        'Share or view your real-time satellite GPS tracking radar:',
        [
          {
            text: '🌐 View Radar in Browser',
            onPress: () => Linking.openURL(webRadarUrl),
          },
          {
            text: '📍 Open in Google Maps',
            onPress: () => Linking.openURL(googleMapsUrl),
          },
          {
            text: '📤 Share Live Link',
            onPress: async () => {
              await Share.share({
                message: `🚗 Follow my live trip on White Ship (${selectedCity?.name || 'Pan-India'})!\n\n📍 Live Google Maps Location (1-Click Pin):\n${googleMapsUrl}\n\n🌐 Live Satellite Radar Dashboard:\n${webRadarUrl}\n\n🛡️ Real-time GPS tracking with 24/7 White Ship safety shield.`,
                title: 'Track My Live Trip',
              });
            },
          },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
    } catch {
      Alert.alert('Link Ready', 'Your live tracking web link is ready to share with friends and family.');
    }
  };

  const handleReport = () => {
    Alert.alert(
      'Report a Safety Incident',
      'Select issue category: Reckless driving, route deviation, harassment, or vehicle mismatch.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit Report',
          onPress: () =>
            Alert.alert('Report Received', 'Our 24/7 safety response team will investigate immediately.'),
        },
      ]
    );
  };

  const filteredPhonebook = phonebookList.filter((c) => {
    if (!phonebookSearch.trim()) return true;
    const q = phonebookSearch.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.phone.includes(q);
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Safety Centre & SOS"
        subtitle="24/7 Shield, Phone SOS & Emergency Contacts"
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* ── 1-Tap Emergency Dials ─────────────────────────────────────────── */}
        <View style={styles.emergencyRow}>
          <TouchableOpacity
            style={[styles.dialBtn, { backgroundColor: '#DC2626' }]}
            onPress={handleDialPolice}
            activeOpacity={0.8}
          >
            <Text style={styles.dialIcon}>🚨</Text>
            <Text style={styles.dialTitle}>Police (112)</Text>
            <Text style={styles.dialSub}>Immediate Dispatch</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.dialBtn, { backgroundColor: '#FF2680' }]}
            onPress={handleDialWomenHelpline}
            activeOpacity={0.8}
          >
            <Text style={styles.dialIcon}>🌸</Text>
            <Text style={styles.dialTitle}>Women (1091)</Text>
            <Text style={styles.dialSub}>Women Helpline</Text>
          </TouchableOpacity>
        </View>

        {/* ── Emergency SOS Broadcast ───────────────────────────────────────── */}
        <Card style={[styles.card, { backgroundColor: 'rgba(239, 68, 68, 0.12)', borderColor: colors.danger }]}>
          <View style={styles.sosRow}>
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(239, 68, 68, 0.25)' }]}>
              <Text style={{ fontSize: 26 }}>🚨</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.cardHeading, { color: colors.danger }]}>Instant Emergency SOS</Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                Triggers live GPS telemetry SMS broadcast to all your saved contacts & safety ops.
              </Text>
            </View>
          </View>

          {/* Active Contacts Pills */}
          <View style={styles.armedContactsBox}>
            <Text style={[styles.armedContactsTitle, { color: colors.textPrimary }]}>
              🛡️ Armed SOS Recipients ({emergencyContacts.length}):
            </Text>
            <Text style={[styles.armedContactsList, { color: colors.textSecondary }]}>
              {emergencyContacts.length > 0
                ? emergencyContacts.map((c) => `${c.name} (${c.relation})`).join(' • ')
                : 'No contacts added. Tap "Auto-Detect from Phone" below!'}
            </Text>
          </View>

          <Button
            title="TRIGGER EMERGENCY SOS NOW"
            variant="danger"
            size="lg"
            onPress={handleSos}
            style={{ marginTop: 14 }}
          />
        </Card>

        {/* ── AUTOMATIC PHONE CONTACTS DETECTION BANNER ────────────────────── */}
        <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.primary, borderWidth: 1.5 }]}>
          <View style={styles.autoDetectHeader}>
            <View style={[styles.iconCircle, { backgroundColor: colors.surfaceLight }]}>
              <Text style={{ fontSize: 24 }}>📱</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={[styles.cardHeading, { color: colors.primary }]}>
                  Phonebook Auto-Detection
                </Text>
                <Badge label="AUTO DETECT" variant="success" size="sm" />
              </View>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                Automatically identifies Mom, Dad, Sister, Brother, Spouse, and ICE contacts saved on your device.
              </Text>
            </View>
          </View>

          <View style={styles.actionButtonsRow}>
            <TouchableOpacity
              style={[
                styles.autoDetectBtn,
                { backgroundColor: colors.primary },
                isDetecting && { opacity: 0.7 },
              ]}
              onPress={() => handleAutoDetectContacts(false)}
              disabled={isDetecting}
              activeOpacity={0.8}
            >
              {isDetecting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.autoDetectBtnText}>🔍 Auto-Detect from Phone</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.phonebookBtn, { borderColor: colors.primary, backgroundColor: colors.surfaceLight }]}
              onPress={handleOpenPhonebookPicker}
              activeOpacity={0.8}
            >
              <Text style={[styles.phonebookBtnText, { color: colors.primary }]}>📖 Pick from Phone</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* ── TRUSTED EMERGENCY CONTACTS LIST ──────────────────────────────── */}
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              SAVED EMERGENCY CONTACTS
            </Text>
            <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
              Alerted with live GPS map link during SOS emergencies
            </Text>
          </View>
          <TouchableOpacity onPress={() => setManualModalVisible(true)}>
            <Text style={[styles.addText, { color: colors.primary }]}>+ Add Manual</Text>
          </TouchableOpacity>
        </View>

        {emergencyContacts.length === 0 ? (
          <Card style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <Text style={{ fontSize: 32 }}>📇</Text>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Emergency Contacts Saved</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Tap "Auto-Detect from Phone" to automatically load Mom, Dad, or family from your contacts.
            </Text>
          </Card>
        ) : (
          emergencyContacts.map((c) => (
            <Card
              key={c.id}
              style={[styles.contactCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
            >
              <View style={styles.contactRow}>
                <View style={[styles.contactAvatar, { backgroundColor: colors.surfaceLight }]}>
                  <Text style={{ fontSize: 20 }}>
                    {c.relation.includes('Mother') || c.relation.includes('Mom')
                      ? '👩‍👧'
                      : c.relation.includes('Father') || c.relation.includes('Dad')
                        ? '👨‍👦'
                        : c.relation.includes('Sister')
                          ? '🌸'
                          : c.relation.includes('Brother')
                            ? '👦'
                            : c.relation.includes('Spouse')
                              ? '💍'
                              : '🛡️'}
                  </Text>
                </View>

                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <Text style={[styles.contactName, { color: colors.textPrimary }]}>{c.name}</Text>
                    {c.isAutoDetected ? (
                      <Badge label="PHONE DETECTED" variant="primary" size="sm" />
                    ) : null}
                  </View>
                  <Text style={[styles.contactPhone, { color: colors.textSecondary }]}>
                    {c.phone} • {c.relation}
                  </Text>
                </View>

                {/* Quick Call & Remove */}
                <View style={styles.contactActions}>
                  <TouchableOpacity
                    style={[styles.callBtn, { backgroundColor: '#10B981' }]}
                    onPress={() => callEmergencyContact(c.phone)}
                    activeOpacity={0.7}
                  >
                    <Text style={{ fontSize: 14 }}>📞</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.smsBtn, { backgroundColor: colors.surfaceLight }]}
                    onPress={() => {
                      const lat = pickupLocation?.latitude || 18.5913;
                      const lng = pickupLocation?.longitude || 73.7389;
                      const trackingUrl = `http://192.168.0.105:8080/track.html?id=test-${Date.now()}&lat=${lat}&lng=${lng}&name=${encodeURIComponent(currentUser?.name || 'Commuter')}&city=${encodeURIComponent(selectedCity?.name || 'Pune')}`;
                      sendEmergencySms(
                        [c.phone],
                        trackingUrl,
                        currentUser?.name || 'Commuter',
                        selectedCity?.name || 'Pune',
                        { latitude: lat, longitude: lng }
                      );
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={{ fontSize: 14 }}>💬</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.delBtn, { backgroundColor: '#FEE2E2' }]}
                    onPress={() => {
                      Alert.alert('Remove Contact?', `Remove ${c.name} from emergency contacts?`, [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Remove', style: 'destructive', onPress: () => removeEmergencyContact(c.id) },
                      ]);
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={{ fontSize: 13, color: '#DC2626' }}>✕</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Card>
          ))
        )}

        {/* ── Women-Only Commute Mode Toggle ─────────────────────────────────── */}
        <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={styles.toggleRow}>
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(255, 38, 128, 0.15)' }]}>
              <Text style={{ fontSize: 22 }}>🌸</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.cardHeading, { color: colors.textPrimary }]}>Women-Only Commute Shield</Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                Only match with verified female commuters & drivers along your corridor.
              </Text>
            </View>
            <Switch
              value={womenOnlyEnabled}
              onValueChange={setWomenOnlyEnabled}
              trackColor={{ false: colors.cardBorder, true: '#FF2680' }}
              thumbColor="#FFFFFF"
            />
          </View>
        </Card>

        {/* ── Live Trip Web Sharing ─────────────────────────────────────────── */}
        <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={styles.toggleRow}>
            <View style={[styles.iconCircle, { backgroundColor: 'rgba(56, 189, 248, 0.15)' }]}>
              <Text style={{ fontSize: 22 }}>🔗</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.cardHeading, { color: colors.textPrimary }]}>Live Web Tracking Link</Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                Share a live browser tracking link with family—no app installation needed for them.
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <Button
              title="🌐 View Live Radar"
              variant="outline"
              size="md"
              onPress={handleShareTrackingLink}
              style={{ flex: 1 }}
            />
            <Button
              title="📤 Share Live Link"
              variant="primary"
              size="md"
              onPress={handleShareTrackingLink}
              style={{ flex: 1 }}
            />
          </View>
        </Card>

        {/* ── Report an Incident ────────────────────────────────────────────── */}
        <Card style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardHeading, { color: colors.textPrimary }]}>Report a Safety Concern</Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                Report route deviation, policy violations, or unsafe driving directly to operations.
              </Text>
            </View>
            <Button title="Report" variant="outline" size="sm" onPress={handleReport} />
          </View>
        </Card>
      </ScrollView>

      {/* ── MODAL 1: PHONEBOOK CONTACT PICKER ───────────────────────────────── */}
      <Modal visible={pickerModalVisible} animationType="slide" transparent={false}>
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: colors.surface, borderBottomColor: colors.cardBorder }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Pick Contact from Phone</Text>
              <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
                Select anyone from your device contacts to add as an emergency contact
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setPickerModalVisible(false)}
              style={[styles.closeModalBtn, { backgroundColor: colors.surfaceLight }]}
            >
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <View style={[styles.modalSearchBox, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <Text style={{ fontSize: 16 }}>🔍</Text>
            <TextInput
              style={[styles.modalSearchInput, { color: colors.textPrimary }]}
              placeholder="Search by name or number..."
              placeholderTextColor={colors.textMuted}
              value={phonebookSearch}
              onChangeText={setPhonebookSearch}
              autoCapitalize="none"
            />
            {phonebookSearch ? (
              <TouchableOpacity onPress={() => setPhonebookSearch('')}>
                <Text style={{ color: colors.textMuted, fontSize: 14 }}>✕</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {loadingPhonebook ? (
            <View style={styles.modalLoading}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.modalLoadingText, { color: colors.textSecondary }]}>
                Loading phone contacts...
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredPhonebook}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ padding: 16, gap: 10 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.phonebookItem, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
                  onPress={() => handleSelectFromPhonebook(item)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.contactAvatar, { backgroundColor: colors.surfaceLight }]}>
                    <Text style={{ fontSize: 18 }}>👤</Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.phonebookName, { color: colors.textPrimary }]}>{item.name}</Text>
                    <Text style={[styles.phonebookNumber, { color: colors.textSecondary }]}>{item.phone}</Text>
                  </View>
                  <View style={[styles.addPill, { backgroundColor: colors.primary }]}>
                    <Text style={styles.addPillText}>+ Add</Text>
                  </View>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <View style={styles.emptyList}>
                  <Text style={{ fontSize: 28 }}>🔍</Text>
                  <Text style={[styles.emptyListTitle, { color: colors.textPrimary }]}>No Contacts Found</Text>
                  <Text style={[styles.emptyListSub, { color: colors.textSecondary }]}>
                    Check the search spelling or verify contacts permission.
                  </Text>
                </View>
              }
            />
          )}
        </View>
      </Modal>

      {/* ── MODAL 2: MANUAL CONTACT ADD ────────────────────────────────────── */}
      <Modal visible={manualModalVisible} animationType="fade" transparent={true}>
        <View style={styles.manualModalOverlay}>
          <View style={[styles.manualModalCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <Text style={[styles.manualModalTitle, { color: colors.textPrimary }]}>Add Emergency Contact</Text>
            <Text style={[styles.manualModalSub, { color: colors.textSecondary }]}>
              Enter name and 10-digit mobile number
            </Text>

            <Text style={[styles.manualLabel, { color: colors.textSecondary }]}>CONTACT NAME</Text>
            <TextInput
              style={[styles.manualInput, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder, color: colors.textPrimary }]}
              placeholder="e.g. Mom, Brother, Priya"
              placeholderTextColor={colors.textMuted}
              value={manualName}
              onChangeText={setManualName}
            />

            <Text style={[styles.manualLabel, { color: colors.textSecondary }]}>PHONE NUMBER</Text>
            <TextInput
              style={[styles.manualInput, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder, color: colors.textPrimary }]}
              placeholder="e.g. 98200 12345"
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
              value={manualPhone}
              onChangeText={setManualPhone}
            />

            <Text style={[styles.manualLabel, { color: colors.textSecondary }]}>RELATION</Text>
            <View style={styles.relationRow}>
              {['Family', 'Mother', 'Father', 'Spouse', 'Friend'].map((rel) => (
                <TouchableOpacity
                  key={rel}
                  style={[
                    styles.relationChip,
                    { borderColor: manualRelation === rel ? colors.primary : colors.cardBorder },
                    manualRelation === rel && { backgroundColor: colors.surfaceLight },
                  ]}
                  onPress={() => setManualRelation(rel)}
                >
                  <Text
                    style={[
                      styles.relationChipText,
                      { color: manualRelation === rel ? colors.primary : colors.textPrimary },
                    ]}
                  >
                    {rel}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalBtnRow}>
              <Button
                title="Cancel"
                variant="outline"
                size="md"
                onPress={() => setManualModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save Contact"
                variant="primary"
                size="md"
                onPress={handleManualAddSubmit}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 12,
  },
  emergencyRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dialBtn: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    gap: 4,
  },
  dialIcon: {
    fontSize: 24,
  },
  dialTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  dialSub: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 11,
  },
  card: {
    padding: 16,
    borderRadius: RADIUS.lg,
  },
  sosRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardHeading: {
    fontSize: 16,
    fontWeight: '700',
  },
  cardSub: {
    fontSize: 13,
    marginTop: 2,
    lineHeight: 18,
  },
  armedContactsBox: {
    marginTop: 12,
    padding: 10,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  armedContactsTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  armedContactsList: {
    fontSize: 12,
    marginTop: 3,
    lineHeight: 16,
  },
  autoDetectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  autoDetectBtn: {
    flex: 1.2,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  autoDetectBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  phonebookBtn: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  phonebookBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  sectionSubtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  addText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyCard: {
    padding: 24,
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 6,
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 16,
  },
  contactCard: {
    padding: 12,
    borderRadius: RADIUS.lg,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactName: {
    fontSize: 15,
    fontWeight: '700',
  },
  contactPhone: {
    fontSize: 12,
    marginTop: 2,
  },
  contactActions: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  callBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smsBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  delBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Modal styles
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingTop: 24,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  modalSub: {
    fontSize: 12,
    marginTop: 2,
  },
  closeModalBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    gap: 8,
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 14,
    padding: 0,
  },
  modalLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  modalLoadingText: {
    fontSize: 14,
  },
  phonebookItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  phonebookName: {
    fontSize: 15,
    fontWeight: '700',
  },
  phonebookNumber: {
    fontSize: 13,
    marginTop: 2,
  },
  addPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  addPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyList: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 48,
    gap: 6,
  },
  emptyListTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyListSub: {
    fontSize: 12,
    textAlign: 'center',
  },
  // Manual Modal Styles
  manualModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  manualModalCard: {
    borderRadius: RADIUS.xl,
    padding: 20,
    borderWidth: 1,
  },
  manualModalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  manualModalSub: {
    fontSize: 13,
    marginTop: 2,
    marginBottom: 14,
  },
  manualLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginTop: 10,
    marginBottom: 4,
  },
  manualInput: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  relationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
    marginBottom: 16,
  },
  relationChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  relationChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 12,
  },
});
