import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { auth } from '../../config/firebase';
import { COLORS } from '../../constants/theme';
import {
  subscribeToMessages,
  sendChatMessage
} from '../../services/chatService';

function formatMessageTime(timestamp) {
  if (!timestamp?.toDate) return '';
  return timestamp
    .toDate()
    .toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatRoomScreen() {
  const { chatId, peerName } = useLocalSearchParams();
  const currentUser = auth.currentUser;

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const listRef = useRef(null);

  useEffect(() => {
    if (!chatId) {
      setLoading(false);
      return;
    }

    const unsubscribe = subscribeToMessages(
      String(chatId),
      (msgs) => {
        setMessages(msgs);
        setLoading(false);
      },
      (error) => {
        console.log('Messages subscribe error:', error.code, error.message);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [chatId]);

  useEffect(() => {
    if (messages.length > 0 && listRef.current) {
      listRef.current.scrollToEnd({ animated: true });
    }
  }, [messages]);

  async function handleSend() {
    const cleanText = text.trim();
    if (!cleanText || !chatId || sending) return;

    const activeUser = auth.currentUser || currentUser;
    if (!activeUser) {
      Alert.alert('Not Logged In', 'Please login again to send messages.');
      return;
    }

    setSending(true);
    setText('');

    try {
      await sendChatMessage(String(chatId), activeUser, cleanText);
    } catch (error) {
      console.log('Send message error:', error.code, error.message);
      setText(cleanText);
      Alert.alert('Send Failed', 'Message send nahi ho saka.');
    } finally {
      setSending(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}
    >
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.roomTitle} numberOfLines={1}>
          {peerName || 'Chat Room'}
        </Text>
        <View style={styles.rightSpacer} />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              Koi message nahi hai abhi. Pehla message bhej kar baat shuru karo!
            </Text>
          }
          renderItem={({ item }) => {
            const isMine = item.senderId === currentUser?.uid;
            return (
              <View
                style={[
                  styles.bubble,
                  isMine ? styles.myBubble : styles.peerBubble
                ]}
              >
                {!isMine && (
                  <Text style={styles.senderLabel}>
                    {item.senderName || 'User'}
                  </Text>
                )}
                <Text
                  style={[
                    styles.messageText,
                    isMine ? styles.myMessageText : styles.peerMessageText
                  ]}
                >
                  {item.text}
                </Text>
                <Text style={styles.timeText}>
                  {formatMessageTime(item.createdAt)}
                </Text>
              </View>
            );
          }}
        />
      )}

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor={COLORS.muted}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={1000}
        />
        <Pressable
          style={[styles.sendBtn, (!text.trim() || sending) && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!text.trim() || sending}
        >
          <Text style={styles.sendText}>{sending ? '...' : 'Send'}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingTop: 48,
    paddingBottom: 14,
    paddingHorizontal: 14
  },
  backBtn: {
    paddingVertical: 4,
    paddingRight: 8
  },
  backText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600'
  },
  roomTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center'
  },
  rightSpacer: {
    width: 50
  },
  messagesList: {
    padding: 14,
    paddingBottom: 20,
    gap: 10
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  myBubble: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primary
  },
  peerBubble: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  senderLabel: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 2
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20
  },
  myMessageText: {
    color: COLORS.background,
    fontWeight: '500'
  },
  peerMessageText: {
    color: COLORS.white
  },
  timeText: {
    fontSize: 10,
    color: COLORS.muted,
    alignSelf: 'flex-end',
    marginTop: 4
  },
  emptyText: {
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 40,
    fontSize: 13
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.background,
    color: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    maxHeight: 110,
    fontSize: 14
  },
  sendBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center'
  },
  sendBtnDisabled: {
    opacity: 0.5
  },
  sendText: {
    color: COLORS.background,
    fontWeight: 'bold',
    fontSize: 14
  }
});