import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import { useTheme, RADIUS, SPACING, FONTS, SHADOWS } from '../theme';
import { Header } from '../components/Header';
import { useRideStore } from '../store/useRideStore';
import { realtimeService } from '../services/realtimeService';
import {
  subscribeToRideGroupChat,
  subscribeToRideGroupStatus,
  FirebaseChatMessage,
} from '../services/firebase';
import { ChatMessage } from '../types';

const QUICK_MESSAGES = [
  "I'm at the pickup point",
  "On my way, 2 min",
  "Reached, see you there!",
];

export const ChatScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const {
    chatMessages,
    sendChatMessage,
    currentUser,
    activeDriver,
    activeGroup,
    rideStatus,
  } = useRideStore();

  const [inputText, setInputText] = useState('');
  const [isPeerTyping, setIsPeerTyping] = useState(false);
  const [isFirebaseConnected, setIsFirebaseConnected] = useState(true);
  const [firebaseMessages, setFirebaseMessages] = useState<ChatMessage[]>([]);
  const [remoteGroupClosed, setRemoteGroupClosed] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  // Ephemeral Group check: temporary groups automatically close once the ride finishes
  const isGroupClosed =
    remoteGroupClosed ||
    rideStatus === 'completed' ||
    activeGroup?.status === 'completed' ||
    Boolean(activeGroup?.is_temporary_closed);

  useEffect(() => {
    // 1. Subscribe to Firebase Firestore real-time collection (free tier)
    const groupId = activeGroup?.id || 'white_ship_corridor';
    const unsubFirestore = subscribeToRideGroupChat(
      groupId,
      (incoming: FirebaseChatMessage[]) => {
        setIsFirebaseConnected(true);
        if (incoming && incoming.length > 0) {
          const mapped: ChatMessage[] = incoming.map((m) => ({
            id: m.id || 'fb_' + Date.now(),
            group_id: groupId,
            sender_id: m.senderId,
            sender_name: m.senderName,
            message_type: 'text',
            content: m.text,
            sent_at: m.timestamp instanceof Date ? m.timestamp.toISOString() : new Date().toISOString(),
          }));
          setFirebaseMessages(mapped);
          setTimeout(() => {
            flatListRef.current?.scrollToEnd({ animated: true });
          }, 100);
        }
      },
      () => {
        setIsFirebaseConnected(false);
      }
    );

    // 2. Subscribe to Group Lifecycle Status (Auto-closes when ride completes)
    const unsubGroupStatus = subscribeToRideGroupStatus(groupId, (statusData) => {
      if (statusData?.status === 'completed' || statusData?.is_temporary_closed) {
        setRemoteGroupClosed(true);
      }
    });

    // 3. Listen for incoming local WebSocket / simulated events
    const unsubLocal = realtimeService.on('CHAT_MESSAGE', (msg: any) => {
      setIsPeerTyping(false);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    });

    return () => {
      unsubFirestore();
      unsubGroupStatus();
      unsubLocal();
    };
  }, [activeGroup?.id]);

  // Combine store messages with real-time Firebase messages (deduplicated by id or content+timestamp)
  const allDisplayMessages = React.useMemo(() => {
    if (firebaseMessages.length === 0) return chatMessages;
    const combined = [...chatMessages];
    for (const fbMsg of firebaseMessages) {
      const exists = combined.some(
        (m) => m.id === fbMsg.id || (m.content === fbMsg.content && m.sender_name === fbMsg.sender_name)
      );
      if (!exists) {
        combined.push(fbMsg);
      }
    }
    return combined;
  }, [chatMessages, firebaseMessages]);

  const handleSend = () => {
    if (isGroupClosed || !inputText.trim()) return;
    const text = inputText.trim();
    sendChatMessage(text);
    setInputText('');

    // Trigger typing simulation for peer response
    setTimeout(() => {
      setIsPeerTyping(true);
      setTimeout(() => {
        setIsPeerTyping(false);
      }, 2000);
    }, 600);

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 150);
  };

  const handleQuickSend = (text: string) => {
    if (isGroupClosed) return;
    sendChatMessage(text);
    setTimeout(() => {
      setIsPeerTyping(true);
      setTimeout(() => {
        setIsPeerTyping(false);
      }, 2000);
    }, 600);

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 150);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <Header
        title={isGroupClosed ? 'Ride Group (Closed)' : 'Ride Group (Active)'}
        subtitle={
          isGroupClosed
            ? 'Temporary group automatically closed'
            : activeDriver?.name
              ? `${activeDriver.name} & Co-riders`
              : 'Temporary Commute Coordination'
        }
        onBack={() => navigation.goBack()}
        rightAction={
          <View style={styles.headerRightRow}>
            {isGroupClosed ? (
              <View style={[styles.closedPill, { backgroundColor: '#FEE2E2', borderColor: '#EF4444' }]}>
                <Text style={styles.closedPillText}>🔒 CLOSED</Text>
              </View>
            ) : (
              <View style={[styles.ephemeralPill, { backgroundColor: '#FEF3C7', borderColor: '#F59E0B' }]}>
                <Text style={styles.ephemeralPillText}>⏱️ TEMPORARY</Text>
              </View>
            )}
            <View style={[styles.firebasePill, { backgroundColor: '#FFF4E5', borderColor: '#FF9800' }]}>
              <Text style={styles.firebasePillText}>🔥 Firebase</Text>
            </View>
          </View>
        }
      />

      {/* EPHEMERAL PRIVACY BANNER */}
      {isGroupClosed ? (
        <View style={[styles.closedBanner, { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' }]}>
          <Text style={{ fontSize: 20 }}>🔒</Text>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={[styles.closedBannerTitle, { color: '#B91C1C' }]}>
              Ride Completed • Group Automatically Disabled
            </Text>
            <Text style={[styles.closedBannerSub, { color: '#7F1D1D' }]}>
              In accordance with DPDP Act privacy rules, this temporary coordination group was automatically closed when the ride finished. No further messages can be sent.
            </Text>
          </View>
        </View>
      ) : (
        <View style={[styles.temporaryBanner, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
          <Text style={{ fontSize: 16 }}>⏱️</Text>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={[styles.temporaryBannerTitle, { color: colors.textPrimary }]}>
              Temporary Ride Coordination Group
            </Text>
            <Text style={[styles.temporaryBannerSub, { color: colors.textSecondary }]}>
              Created for meetup and route coordination only. Automatically dissolves upon ride completion.
            </Text>
          </View>
        </View>
      )}

      <FlatList
        ref={flatListRef}
        data={allDisplayMessages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const isMe =
            item.sender_id === currentUser?.id ||
            item.sender_id === 'self' ||
            (Boolean(currentUser?.name) && item.sender_name === currentUser?.name);
          return (
            <View style={[styles.messageRow, isMe ? styles.myMessageRow : styles.otherMessageRow]}>
              {!isMe && (
                <View style={[styles.avatarBox, { backgroundColor: colors.surfaceLight }]}>
                  <Text style={{ fontSize: 14 }}>👩‍💼</Text>
                </View>
              )}
              <View
                style={[
                  styles.bubble,
                  isMe
                    ? [styles.myBubble, { backgroundColor: colors.primary }]
                    : [styles.otherBubble, { backgroundColor: colors.surface, borderColor: colors.cardBorder }],
                ]}
              >
                {!isMe && (
                  <Text style={[styles.senderName, { color: colors.primary }]}>
                    {item.sender_name || 'Co-rider'}
                  </Text>
                )}
                <Text
                  style={[
                    styles.messageText,
                    { color: isMe ? '#FFFFFF' : colors.textPrimary },
                  ]}
                >
                  {item.content}
                </Text>
                <View style={styles.timeRow}>
                  <Text
                    style={[
                      styles.timeText,
                      { color: isMe ? '#E0D4FC' : colors.textSecondary },
                    ]}
                  >
                    {new Date(item.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                  {isMe && <Text style={styles.checkMark}> ✓✓</Text>}
                </View>
              </View>
            </View>
          );
        }}
        ListFooterComponent={
          isPeerTyping ? (
            <View style={styles.typingIndicatorRow}>
              <View style={[styles.typingBubble, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
                <Text style={[styles.typingText, { color: colors.textSecondary }]}>
                  ✍️ Co-commuter is typing...
                </Text>
              </View>
            </View>
          ) : null
        }
      />

      {/* QUICK REPLY PILLS & INPUT ROW (Only active while ride is ongoing) */}
      {!isGroupClosed ? (
        <>
          <View style={styles.quickRepliesContainer}>
            {QUICK_MESSAGES.map((msg, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.quickChip, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
                onPress={() => handleQuickSend(msg)}
              >
                <Text style={[styles.quickChipText, { color: colors.primary }]}>{msg}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderTopColor: colors.cardBorder }]}>
            <TextInput
              style={[styles.textInput, { backgroundColor: colors.surfaceLight, color: colors.textPrimary, borderColor: colors.cardBorder }]}
              placeholder="Message ride group..."
              placeholderTextColor={colors.textSecondary}
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={handleSend}
              returnKeyType="send"
            />
            <TouchableOpacity
              style={[styles.sendButton, { backgroundColor: colors.primary }]}
              onPress={handleSend}
            >
              <Text style={styles.sendIcon}>➔</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <View style={[styles.closedInputContainer, { backgroundColor: colors.surface, borderTopColor: colors.cardBorder }]}>
          <View style={[styles.closedInputInner, { backgroundColor: colors.surfaceLight, borderColor: colors.cardBorder }]}>
            <Text style={{ fontSize: 22 }}>🔒</Text>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={[styles.closedInputTitle, { color: colors.textPrimary }]}>
                Temporary Chat Disabled
              </Text>
              <Text style={[styles.closedInputSub, { color: colors.textSecondary }]}>
                This ride has concluded. Group messaging is automatically disabled to protect privacy.
              </Text>
            </View>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ephemeralPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  ephemeralPillText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#D97706',
  },
  closedPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  closedPillText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#DC2626',
  },
  firebasePill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  firebasePillText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#D97706',
  },
  temporaryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  temporaryBannerTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  temporaryBannerSub: {
    fontSize: 11,
    marginTop: 1,
  },
  closedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  closedBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  closedBannerSub: {
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
  },
  messagesList: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  myMessageRow: {
    justifyContent: 'flex-end',
  },
  otherMessageRow: {
    justifyContent: 'flex-start',
  },
  avatarBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
  },
  myBubble: {
    borderBottomRightRadius: 2,
  },
  otherBubble: {
    borderBottomLeftRadius: 2,
    borderWidth: 1,
  },
  senderName: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  timeText: {
    fontSize: 10,
  },
  checkMark: {
    fontSize: 10,
    color: '#E0D4FC',
  },
  typingIndicatorRow: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  typingBubble: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  typingText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  quickRepliesContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  textInput: {
    flex: 1,
    height: 42,
    borderRadius: RADIUS.full,
    paddingHorizontal: 16,
    fontSize: 14,
    borderWidth: 1,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendIcon: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  closedInputContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  closedInputInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  closedInputTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  closedInputSub: {
    fontSize: 11,
    marginTop: 1,
  },
});
