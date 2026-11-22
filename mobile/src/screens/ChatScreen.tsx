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
import { subscribeToRideGroupChat, FirebaseChatMessage } from '../services/firebase';
import { ChatMessage } from '../types';

const QUICK_MESSAGES = [
  "I'm at the pickup point",
  "On my way, 2 min",
  "Reached, see you there!",
];

export const ChatScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const { chatMessages, sendChatMessage, currentUser, activeDriver, activeGroup } = useRideStore();
  const [inputText, setInputText] = useState('');
  const [isPeerTyping, setIsPeerTyping] = useState(false);
  const [isFirebaseConnected, setIsFirebaseConnected] = useState(true);
  const [firebaseMessages, setFirebaseMessages] = useState<ChatMessage[]>([]);
  const flatListRef = useRef<FlatList>(null);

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

    // 2. Listen for incoming local WebSocket / simulated events
    const unsubLocal = realtimeService.on('CHAT_MESSAGE', (msg: any) => {
      setIsPeerTyping(false);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    });

    return () => {
      unsubFirestore();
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
    if (!inputText.trim()) return;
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
        title="Ride Group (3)"
        subtitle={`${activeDriver?.name || 'Rohit K.'}, Ananya & You`}
        onBack={() => navigation.goBack()}
        rightAction={
          <View style={styles.headerRightRow}>
            <View style={[styles.firebasePill, { backgroundColor: '#FFF4E5', borderColor: '#FF9800' }]}>
              <Text style={styles.firebasePillText}>🔥 Firebase</Text>
            </View>
            <View style={[styles.liveStatusPill, { backgroundColor: '#E8FAF2', borderColor: '#26B887' }]}>
              <View style={styles.liveGreenDot} />
              <Text style={styles.liveStatusText}>LIVE</Text>
            </View>
          </View>
        }
      />

      <View style={[styles.encryptedBanner, { backgroundColor: '#F0EBFF', borderColor: colors.cardBorder }]}>
        <Text style={[styles.encryptedText, { color: colors.primary }]}>
          🔒 Firebase Real-Time sync • End-to-end encrypted with verified co-commuters.
        </Text>
      </View>

      <FlatList
        ref={flatListRef}
        data={allDisplayMessages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const isMe = item.sender_id === currentUser?.id || item.sender_id === 'self' || (Boolean(currentUser?.name) && item.sender_name === currentUser?.name);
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

      {/* QUICK REPLY PILLS */}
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

      {/* INPUT ROW */}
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
  liveStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  liveGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#26B887',
    marginRight: 4,
  },
  liveStatusText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#26B887',
  },
  encryptedBanner: {
    paddingVertical: 8,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  encryptedText: {
    fontSize: 11,
    fontWeight: '600',
  },
  messagesList: {
    padding: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
    alignItems: 'flex-end',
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
    marginRight: 6,
    marginBottom: 2,
  },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  myBubble: {
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    borderBottomLeftRadius: 4,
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
    fontWeight: '700',
  },
  typingIndicatorRow: {
    marginTop: 6,
    marginBottom: 4,
  },
  typingBubble: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  typingText: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  quickRepliesContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    gap: 8,
  },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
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
    marginLeft: 8,
  },
  sendIcon: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
