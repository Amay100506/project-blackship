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
} from 'react-native';
import { COLORS, FONTS, SPACING, RADIUS } from '../theme';
import { Header } from '../components/Header';
import { QuickMessageList } from '../components/QuickMessageList';
import { useRideStore } from '../store/useRideStore';

export const ChatScreen = ({ navigation }: any) => {
  const { chatMessages, sendChatMessage, currentUser } = useRideStore();
  const [input, setInput] = useState('');

  const handleSend = () => {
    if (!input.trim()) return;
    sendChatMessage(input.trim());
    setInput('');
  };

  const handleQuickSelect = (msg: string) => {
    sendChatMessage(msg);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Header
        title="Ride Coordination Chat"
        subtitle="Wakad - Hinjewadi Pool • 2 Members"
        onBack={() => navigation.goBack()}
      />

      <View style={styles.securityNotice}>
        <Text style={styles.securityText}>
          🔒 End-to-end encrypted session. Only verified ride group members have access.
        </Text>
      </View>

      <FlatList
        data={chatMessages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const isMe = item.sender_id === currentUser?.id || item.sender_id === 'self';
          return (
            <View style={[styles.msgRow, isMe ? styles.myMsgRow : styles.otherMsgRow]}>
              <View style={[styles.msgBubble, isMe ? styles.myBubble : styles.otherBubble]}>
                {!isMe && <Text style={styles.senderName}>{item.sender_name || 'Co-rider'}</Text>}
                <Text style={[styles.msgContent, isMe && styles.myMsgContent]}>{item.content}</Text>
                <Text style={[styles.timestamp, isMe && styles.myTimestamp]}>
                  {new Date(item.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            </View>
          );
        }}
      />

      {/* Quick Coordination Pills */}
      <View style={styles.quickMessagesSection}>
        <QuickMessageList onSelect={handleQuickSelect} />
      </View>

      {/* Input bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Type message or pickup instruction..."
          placeholderTextColor={COLORS.textMuted}
          value={input}
          onChangeText={setInput}
        />
        <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
          <Text style={styles.sendIcon}>➤</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  securityNotice: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    paddingVertical: 6,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  securityText: {
    ...FONTS.caption,
    color: COLORS.success,
    fontSize: 11,
    textAlign: 'center',
  },
  listContent: {
    padding: SPACING.md,
    gap: 8,
  },
  msgRow: {
    flexDirection: 'row',
  },
  myMsgRow: {
    justifyContent: 'flex-end',
  },
  otherMsgRow: {
    justifyContent: 'flex-start',
  },
  msgBubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
  },
  myBubble: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 2,
  },
  otherBubble: {
    backgroundColor: COLORS.surface,
    borderBottomLeftRadius: 2,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  senderName: {
    ...FONTS.caption,
    color: COLORS.primaryLight,
    fontWeight: '700',
    marginBottom: 2,
  },
  msgContent: {
    ...FONTS.regular,
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  myMsgContent: {
    color: COLORS.white,
  },
  timestamp: {
    ...FONTS.caption,
    fontSize: 10,
    color: COLORS.textMuted,
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  myTimestamp: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  quickMessagesSection: {
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
    backgroundColor: COLORS.surface,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginRight: SPACING.sm,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendIcon: {
    color: COLORS.white,
    fontSize: 16,
    marginLeft: 2,
  },
});
