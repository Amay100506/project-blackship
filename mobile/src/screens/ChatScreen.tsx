import React, { useState } from 'react';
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

const QUICK_MESSAGES = [
  "I'm at the pickup point",
  "On my way, 2 min",
  "Reached, see you there!",
];

export const ChatScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const { chatMessages, sendChatMessage, currentUser, activeDriver } = useRideStore();
  const [inputText, setInputText] = useState('');

  const handleSend = () => {
    if (!inputText.trim()) return;
    sendChatMessage(inputText.trim());
    setInputText('');
  };

  const handleQuickSend = (text: string) => {
    sendChatMessage(text);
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
      />

      <View style={[styles.encryptedBanner, { backgroundColor: '#F0EBFF', borderColor: colors.cardBorder }]}>
        <Text style={[styles.encryptedText, { color: colors.primary }]}>
          🔒 End-to-end encrypted session with verified co-commuters.
        </Text>
      </View>

      <FlatList
        data={chatMessages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        renderItem={({ item }) => {
          const isMe = item.sender_id === currentUser?.id || item.sender_id === 'self';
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
                <Text
                  style={[
                    styles.timeText,
                    { color: isMe ? '#E0D4FC' : colors.textSecondary },
                  ]}
                >
                  {new Date(item.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            </View>
          );
        }}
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
          placeholder="Type a message..."
          placeholderTextColor={colors.textMuted}
          value={inputText}
          onChangeText={setInputText}
        />
        <TouchableOpacity
          style={[styles.sendButton, { backgroundColor: colors.primary }]}
          onPress={handleSend}
          activeOpacity={0.8}
        >
          <Text style={styles.sendIcon}>➤</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    paddingBottom: 20,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 12,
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
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
    marginBottom: 4,
  },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
  },
  myBubble: {
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    borderBottomLeftRadius: 4,
    borderWidth: 1.5,
  },
  senderName: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  timeText: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
    fontWeight: '500',
  },
  quickRepliesContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    gap: 8,
  },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
  },
  quickChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderTopWidth: 1.5,
    gap: 10,
  },
  textInput: {
    flex: 1,
    height: 44,
    borderRadius: RADIUS.full,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    fontSize: 14,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendIcon: {
    color: '#FFFFFF',
    fontSize: 18,
    marginLeft: 2,
  },
});
