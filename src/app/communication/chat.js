import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { COLORS } from '../../constants/theme';

const INITIAL_MESSAGES = [
  {
    id: 'm1',
    sender: 'other',
    text: 'Salam! Have you tested the network module on this device?',
    time: '02:10 PM'
  },
  {
    id: 'm2',
    sender: 'me',
    text: 'Walikum Assalam! Frontend UI is ready, backend integration next.',
    time: '02:12 PM'
  },
  {
    id: 'm3',
    sender: 'other',
    text: '4G LTE signal strength is -82 dBm near sector B.',
    time: '02:15 PM'
  }
];

export default function ChatScreen() {
  const params = useLocalSearchParams();
  const contactName = params.name || 'Contact';
  const isOnline = params.online === 'true';

  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState('');

  function handleSend() {
    const trimmed = inputText.trim();
    if (!trimmed) return;

    const newMessage = {
      id: Date.now().toString(),
      sender: 'me',
      text: trimmed,
      time: 'Now'
    };

    setMessages((prev) => [...prev, newMessage]);
    setInputText('');
  }

  function renderMessage({ item }) {
    const isMe = item.sender === 'me';

    return (
      <View
        style={[
          styles.bubble,
          isMe ? styles.myBubble : styles.otherBubble
        ]}
      >
        <Text
          style={[
            styles.messageText,
            isMe ? styles.myText : styles.otherText
          ]}
        >
          {item.text}
        </Text>
        <Text
          style={[
            styles.timeText,
            isMe ? styles.myTime : styles.otherTime
          ]}
        >
          {item.time}
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.container}>
        <View style={styles.topBar}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backText}>←</Text>
          </Pressable>

          <View style={styles.headerAvatar}>
            <Text style={styles.headerAvatarText}>
              {contactName.charAt(0)}
            </Text>
          </View>

          <View>
            <Text style={styles.headerName}>{contactName}</Text>
            <Text
              style={[
                styles.statusText,
                { color: isOnline ? COLORS.success : COLORS.muted }
              ]}
            >
              {isOnline ? 'Online' : 'Offline'}
            </Text>
          </View>
        </View>

        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
        />

        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Type a message..."
            placeholderTextColor={COLORS.muted}
            value={inputText}
            onChangeText={setInputText}
            multiline
          />
          <Pressable
            style={styles.sendButton}
            onPress={handleSend}
          >
            <Text style={styles.sendText}>Send</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORS.background
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop: 40
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border
  },
  backButton: {
    marginRight: 10,
    paddingHorizontal: 6,
    paddingVertical: 4
  },
  backText: {
    color: COLORS.primary,
    fontSize: 22,
    fontWeight: 'bold'
  },
  headerAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12
  },
  headerAvatarText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 15
  },
  headerName: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold'
  },
  statusText: {
    fontSize: 12,
    marginTop: 2
  },
  messagesList: {
    padding: 16,
    paddingBottom: 24
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10
  },
  myBubble: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primary
  },
  otherBubble: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  messageText: {
    fontSize: 15,
    lineHeight: 21
  },
  myText: {
    color: COLORS.background,
    fontWeight: '500'
  },
  otherText: {
    color: COLORS.white
  },
  timeText: {
    fontSize: 11,
    marginTop: 5,
    alignSelf: 'flex-end'
  },
  myTime: {
    color: COLORS.background
  },
  otherTime: {
    color: COLORS.muted
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: COLORS.white,
    fontSize: 15,
    maxHeight: 100,
    marginRight: 10
  },
  sendButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 11,
    justifyContent: 'center',
    alignItems: 'center'
  },
  sendText: {
    color: COLORS.background,
    fontWeight: 'bold',
    fontSize: 14
  }
});